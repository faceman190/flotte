// =====================================================================================
// Spieldaten-Paket: wandelt die Quellpakete aus asset-src/legacy/*.js (erzeugt von build-ships, build-stations,
// build-textures, build-sounds) und neue Modelle aus asset-src/glb/<Art>/*.glb (Art: ship, station, char, deco)
// in einzelne, komprimierte Dateien unter public/assets/ um und schreibt die Paketliste public/assets/manifest.json.
//  - Modelle (GLB): Geometrie mit Meshopt komprimiert, Texturen als WebP (höchstens 1024 px)
//  - Bilder: WebP, wenn das kleiner ist als das Original
//  - Klänge: unverändert als Datei
// Jede Datei trägt eine Prüfsumme im Namen (z. B. ship/Striker.3f2a9c01de.glb). So darf der Browser sie für immer
// behalten; nach einer Änderung bekommt sie einen neuen Namen und wird neu geladen.
// Aufruf: npm run assets
// =====================================================================================
import fs from 'fs';
import path from 'path';
import vm from 'vm';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import sharp from 'sharp';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { dedup, prune, textureCompress, meshopt, reorder, quantize, getBounds } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
import { packLazy, lazyOpts } from './lazy-pack.mjs';
import { packRecast } from './recast-pack.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'asset-src', 'legacy'), OUT = path.join(ROOT, 'public', 'assets');

// Quellpakete lesen (window.X = {...})
function bundle(file) {
  const p = path.join(SRC, file);
  if (!fs.existsSync(p)) return {};
  const window = {};
  vm.runInNewContext(fs.readFileSync(p, 'utf8'), { window });
  return window;
}
const dataUri = s => { const m = /^data:([^;]+);base64,(.*)$/s.exec(s); return m ? { mime: m[1], buf: Buffer.from(m[2], 'base64') } : null; };
const hash = buf => crypto.createHash('sha1').update(buf).digest('hex').slice(0, 10);

await MeshoptEncoder.ready; await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });

fs.rmSync(OUT, { recursive: true, force: true });
const files = {};
let before = 0, after = 0;
function put(key, ext, buf, pack, orig) {
  if (files[key]) { fs.rmSync(path.join(OUT, files[key].url.slice('assets/'.length)), { force: true }); before -= files[key].orig || 0; after -= files[key].size; }   // ersetzt eine frühere Fassung
  const rel = `${key}.${hash(buf)}.${ext}`, full = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, buf);
  files[key] = { url: 'assets/' + rel.replace(/\\/g, '/'), size: buf.length, pack, orig };
  before += orig; after += buf.length;
}
async function image(key, uri, pack, q = 85) {
  const d = dataUri(uri); if (!d) return;
  const webp = await sharp(d.buf).webp({ quality: q, effort: 5 }).toBuffer();
  const ext = d.mime.includes('png') ? 'png' : 'jpg';
  if (webp.length < d.buf.length) put(key, 'webp', webp, pack, d.buf.length);
  else put(key, ext, d.buf, pack, d.buf.length);
}
async function model(key, data, pack) {
  const src = Buffer.isBuffer(data) ? data : Buffer.from(data, 'base64');
  const doc = await io.readBinary(new Uint8Array(src));
  // Modelle mit zweitem Satz Texturkoordinaten (vorberechnetes Licht, das Bild dazu liegt in asset-src/tex) behalten ihn:
  // Sonst entfernt prune() ihn, weil kein Material der Datei darauf verweist.
  const uv2 = doc.getRoot().listMeshes().some(m => m.listPrimitives().some(p => p.getAttribute('TEXCOORD_1')));
  // Baukasten-Modelle (Materialnamen kit_*, siehe src/models/kit.ts) tragen keine Bilder, aber Texturkoordinaten ins gemeinsame Texturblatt und
  // Eckfarben. Beides muss erhalten bleiben; die Texturkoordinaten kacheln (Werte über 1) und werden deshalb nicht auf Ganzzahlen gepackt.
  // Dasselbe gilt für ext_*: Modelle, deren Bilder in asset-src/tex liegen und im Spiel zugewiesen werden (Minenfelsen, Waffe im Bild).
  const kit = doc.getRoot().listMaterials().some(m => /^(kit|ext)_/.test(m.getName()));
  if (kit) {
    // Genauigkeit der Eckpunkte: Beim Packen werden Positionen auf ein Raster gerundet. Mit der Voreinstellung (14 Bit) war das Raster einer
    // 500 m großen Stadt 3 cm grob: Fahrbahn (21,6 cm), Pflaster (20,7 cm) und Gehweg (20 cm) landeten auf derselben Höhe und flackerten
    // gegeneinander. Deshalb 16 Bit (Raster höchstens 1 mm bis 60 m Größe); größere Modelle (Städte, Hangars, Werke) behalten ihre Positionen ungerundet.
    const sc = doc.getRoot().getDefaultScene() || doc.getRoot().listScenes()[0], bb = sc ? getBounds(sc) : null;
    // Bastion-Baukasten (ext_bk_…): Lage immer mit 16 Bit je Netz (bei 184 m Hallenbreite knapp 3 mm, das genügt)
    const bk = doc.getRoot().listMaterials().some(m => /^ext_bk_/.test(m.getName()));
    const ext = bb ? Math.max(bb.max[0] - bb.min[0], bb.max[1] - bb.min[1], bb.max[2] - bb.min[2]) : 0, big = !(ext <= 60) && !bk;
    await doc.transform(dedup({ keepUniqueNames: true }), prune({ keepAttributes: true }),
      reorder({ encoder: MeshoptEncoder, target: 'size' }), quantize({ pattern: big ? /^(NORMAL|COLOR)(_\d+)?$/ : /^(POSITION|NORMAL|COLOR)(_\d+)?$/, quantizePosition: 16 }));
    doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
  } else await doc.transform(
    dedup(), prune({ keepAttributes: uv2 }),
    textureCompress({ encoder: sharp, targetFormat: 'webp', quality: 85, resize: [1024, 1024] }),
    meshopt({ encoder: MeshoptEncoder, level: 'medium' }),
  );
  put(key, 'glb', Buffer.from(await io.writeBinary(doc)), pack, src.length);
}

// ---- Texturen, Nebel, Planeten ----
const { TEXDATA = {} } = bundle('textures.js'), { NEBDATA = {} } = bundle('nebulae.js'), { PLANETDATA = { map: {}, ground: {} } } = bundle('planets.js');
for (const [k, v] of Object.entries(TEXDATA)) await image('tex/' + k, v, 'core');
for (const [k, v] of Object.entries(NEBDATA)) await image('neb/' + k, v, k === 'heimat' ? 'core' : 'world', k === 'heimat' ? 86 : 82);   // heimat: Heimstatt und Hauptmenü
for (const [k, v] of Object.entries(PLANETDATA.map || {})) await image('planet/map/' + k, v, 'world');
for (const [k, v] of Object.entries(PLANETDATA.ground || {})) await image('planet/ground/' + k, v, 'world');
// Planetenböden von Poly Haven (asset-src/tex-src/polyhaven/ground.json: Planetentyp → Ordner mit col.jpg, nor.jpg, rough.jpg).
// Ersetzen die früheren Bodenbilder gleichen Namens; Relief (OpenGL-Ausrichtung) und Rauheit kommen als eigene Bilder dazu.
const PH = path.join(ROOT, 'asset-src', 'tex-src', 'polyhaven');
if (fs.existsSync(path.join(PH, 'ground.json'))) {
  const map = JSON.parse(fs.readFileSync(path.join(PH, 'ground.json'), 'utf8'));
  for (const [typ, id] of Object.entries(map)) {
    if (typ.startsWith('_')) continue;
    for (const [part, key, q, grey] of [['col', 'ground', 86, false], ['nor', 'groundn', 92, false], ['rough', 'groundr', 82, true]]) {
      const f = path.join(PH, id, part + '.jpg');
      if (!fs.existsSync(f)) { console.warn('Bodenbild fehlt:', f); continue; }
      const src = fs.readFileSync(f);
      let img = sharp(src).resize(1024, 1024, { fit: 'inside', withoutEnlargement: true });
      if (grey) img = img.greyscale();
      // Höhenkarte (disp.jpg, falls vorhanden) in den Alphakanal des Farbbilds: Der Geländeshader mischt Böden eines Materialsatzes danach.
      // Auf 24 bis 255 gestaucht, weil WebP die Farbe unter Alpha 0 verwirft (im Shader zurückgerechnet).
      const dispF = path.join(PH, id, 'disp.jpg');
      if (part === 'col' && fs.existsSync(dispF)) {
        const a = await sharp(dispF).resize(1024, 1024, { fit: 'fill' }).greyscale().linear(231 / 255, 24).raw().toBuffer();
        img = sharp(await img.removeAlpha().resize(1024, 1024, { fit: 'fill' }).raw().toBuffer(), { raw: { width: 1024, height: 1024, channels: 3 } }).joinChannel(a, { raw: { width: 1024, height: 1024, channels: 1 } });
      }
      put(`planet/${key}/${typ}`, 'webp', await img.webp({ quality: q, alphaQuality: 88, effort: 5 }).toBuffer(), 'world', src.length);
    }
  }
}
// ---- Modelle ----
// ships.js (Quaternius-Gratis-Paket) ist seit 2026-11-18 entfernt; fehlt die Datei, bleibt die Liste leer
const { SHIPDATA = { models: {}, paints: {} } } = bundle('ships.js'), { STATIONDATA = {} } = bundle('stations.js'), { CHARDATA = {} } = bundle('chars.js');
for (const [k, v] of Object.entries(SHIPDATA.models)) await model('ship/' + k, v, 'core');
for (const [k, v] of Object.entries(SHIPDATA.paints)) await image('paint/' + k, v, 'core', 88);
for (const [k, v] of Object.entries(STATIONDATA)) await model('station/' + k, v, 'core');
for (const [k, v] of Object.entries(CHARDATA)) await model('char/' + k, v, 'core');
// ---- Neue Modelle direkt als GLB (asset-src/glb/<Art>/<Name>.glb); ersetzen gleichnamige aus den Quellpaketen ----
const GLB = path.join(ROOT, 'asset-src', 'glb');
for (const kind of ['ship', 'station', 'char', 'deco', 'city', 'base']) {   // city: Städte, base: Planetenbasen mit eigenem Modell (nur auf ihrem Planeten nötig) → Hintergrund-Paket
  const dir = path.join(GLB, kind);
  if (!fs.existsSync(dir)) continue;
  for (const n of fs.readdirSync(dir).filter(x => x.toLowerCase().endsWith('.glb'))) {
    await model(`${kind}/${path.basename(n, path.extname(n))}`, fs.readFileSync(path.join(dir, n)), kind === 'deco' || kind === 'city' || kind === 'base' ? 'world' : 'core');
  }
}
// ---- Figuren mit vielen Bewegungen, nur auf Anforderung (asset-src/glb/lazy/<Name>.glb → lazy/<Name>, Paket „lazy“) ----
// Weder vor dem Menü noch im Hintergrund geladen; das Spiel holt die Datei erst, wenn es sie braucht (Manny: ?manny=1, src/game/mannyAvatar.ts).
// Einzeln neu packen ohne den Rest: node scripts/build-manny.mjs
const LAZY = path.join(GLB, 'lazy');
if (fs.existsSync(LAZY)) for (const n of fs.readdirSync(LAZY).filter(x => x.toLowerCase().endsWith('.glb'))) {
  const src = fs.readFileSync(path.join(LAZY, n));
  const name = path.basename(n, path.extname(n));
  put('lazy/' + name, 'glb', await packLazy(src, lazyOpts(name)), 'lazy', src.length);
}
// Fertig gepackte Dateien für das Paket „lazy“ (asset-src/lazy/<Name>.lca → lazy/<Name>): der Bewegungssatz der Spielerfigur,
// geschrieben von scripts/build-clips.mjs
const LCA = path.join(ROOT, 'asset-src', 'lazy');
if (fs.existsSync(LCA)) for (const n of fs.readdirSync(LCA).filter(x => x.endsWith('.lca'))) { const b = fs.readFileSync(path.join(LCA, n)); put('lazy/' + path.basename(n, '.lca'), 'bin', b, 'lazy', b.length); }
// Fertig gepackte, sehr große Schiffsmodelle (asset-src/fertig/nah/<Name>.glb → nah/<Name>, Paket „lazy“): das Nahmodell der Krake (43 MB, gepackt von
// expedition-tern/krake/skripte/k_klein.mjs). Unverändert übernommen; das Spiel lädt es erst, wenn das Schiff in Sicht kommt (gltfShips.ts nahLaden).
const NAH = path.join(ROOT, 'asset-src', 'fertig', 'nah');
if (fs.existsSync(NAH)) for (const n of fs.readdirSync(NAH).filter(x => x.endsWith('.glb'))) { const b = fs.readFileSync(path.join(NAH, n)); put('nah/' + path.basename(n, '.glb'), 'glb', b, 'lazy', b.length); }
// Fertig gepackte Bilder und Modelle der Stationen (asset-src/fertig/tex/<name>.webp → tex/<name>, asset-src/fertig/base/<Name>.glb → base/<Name>, Paket „world“):
// der Bastion-Hangar der dritten Runde, geschrieben von scripts/pack-hangar3.mjs. Unverändert übernommen.
for (const [dir, art, ext] of [['tex', 'tex', 'webp'], ['base', 'base', 'glb']]) {
  const D = path.join(ROOT, 'asset-src', 'fertig', dir);
  if (fs.existsSync(D)) for (const n of fs.readdirSync(D).filter(x => x.endsWith('.' + ext))) { const b = fs.readFileSync(path.join(D, n)); put(art + '/' + path.basename(n, '.' + ext), ext, b, 'world', b.length); }
}
// Farbwelten der Handwaffen (asset-src/lazy/<Satz>_<Farbe>.webp → lazy/<Satz>_<Farbe>), schon in Zielgröße; einzeln: node scripts/build-handwaffen.mjs
if (fs.existsSync(LCA)) for (const n of fs.readdirSync(LCA).filter(x => x.endsWith('.webp'))) { const b = fs.readFileSync(path.join(LCA, n)); put('lazy/' + path.basename(n, '.webp'), 'webp', b, 'lazy', b.length); }
// Wegfindung der Gegner (recast-navigation-js, src/game/ki/navi.ts): ein ES-Modul, erst bei Bedarf geladen. Einzeln: node scripts/build-recast.mjs
{ const b = await packRecast(); put('lazy/Recast', 'js', b, 'lazy', b.length); }
// ---- Begehbare Schiffsinnenräume: Innenmodell (asset-src/glb/interior/<Name>.glb) und Laufkarte (asset-src/walk/<Name>.json) ----
// Beides im Hintergrund-Paket: wird erst beim Betreten des Schiffs gebraucht.
const INT = path.join(ROOT, 'asset-src', 'glb', 'interior'), WALK = path.join(ROOT, 'asset-src', 'walk');
if (fs.existsSync(INT)) for (const n of fs.readdirSync(INT).filter(x => x.toLowerCase().endsWith('.glb'))) await model('shipint/' + path.basename(n, path.extname(n)), fs.readFileSync(path.join(INT, n)), 'world');
if (fs.existsSync(WALK)) for (const n of fs.readdirSync(WALK).filter(x => x.endsWith('.json'))) { const b = fs.readFileSync(path.join(WALK, n)); put('walk/' + path.basename(n, '.json'), 'json', b, 'world', b.length); }
// ---- Klänge ----
const { SOUNDDATA = {} } = bundle('sounds.js');
for (const [k, v] of Object.entries(SOUNDDATA)) { const d = dataUri(v); if (d) put('sound/' + k, d.mime.includes('ogg') ? 'ogg' : 'mp3', d.buf, 'core', d.buf.length); }

// ---- Kleine Datendateien (asset-src/data/<name>.json), z. B. das Felsmodell der Asteroiden ----
const DATADIR = path.join(ROOT, 'asset-src', 'data');
if (fs.existsSync(DATADIR)) {
  // Bewegungen der Figuren (anim_<figur>_<art>.json) gehen gebündelt in EINE Datei „anims“: Es sind über dreißig, und das claude.ai-Artifact
  // fasst höchstens 511 Dateien je Fassung. Der Lader (loadExtraClips in charModels.ts) liest das Bündel und einzelne Dateien.
  const anims = {};
  for (const n of fs.readdirSync(DATADIR).filter(x => x.endsWith('.json'))) {
    const b = fs.readFileSync(path.join(DATADIR, n)), k = path.basename(n, '.json');
    if (k.startsWith('anim_')) { anims[k.slice(5)] = JSON.parse(b.toString('utf8')); continue; }
    put('data/' + k, 'json', b, 'core', b.length);
  }
  const ab = Buffer.from(JSON.stringify(anims));
  if (Object.keys(anims).length) put('data/anims', 'json', ab, 'core', ab.length);
}
// ---- Einzelne Texturen (asset-src/tex/<name>.png|jpg): höchstens 1024 px, WebP. Mit "@2048" im Namen (name@2048.png) bis zu dieser Größe ----
const TEXDIR = path.join(ROOT, 'asset-src', 'tex');
if (fs.existsSync(TEXDIR)) for (const n of fs.readdirSync(TEXDIR).filter(x => /\.(png|jpe?g)$/i.test(x))) { const src = fs.readFileSync(path.join(TEXDIR, n)); const base = path.basename(n, path.extname(n)), at = base.match(/^(.*)@(\d+)$/), max = at ? Math.min(4096, +at[2]) : 1024; const b = await sharp(src).resize(max, max, { fit: 'inside', withoutEnlargement: true }).webp({ quality: at ? 92 : 86, effort: 5 }).toBuffer(); put('tex/' + (at ? at[1] : base), 'webp', b, 'core', src.length); }
// ---- Texturen fürs Hintergrund-Paket (asset-src/tex-world, z. B. Stadtfassaden und Straßenbeläge aus scripts/sync-city-tex.mjs): gleiche Regeln, Paket world ----
const TEXW = path.join(ROOT, 'asset-src', 'tex-world');
if (fs.existsSync(TEXW)) for (const n of fs.readdirSync(TEXW).filter(x => /\.(png|jpe?g)$/i.test(x))) { const src = fs.readFileSync(path.join(TEXW, n)); const base = path.basename(n, path.extname(n)), at = base.match(/^(.*)@(\d+)$/), max = at ? Math.min(4096, +at[2]) : 1024; const data = /_(nrm|orm)$/.test(at ? at[1] : base); const w = await sharp(src).resize(max, max, { fit: 'inside', withoutEnlargement: true }).webp({ quality: data ? 90 : at ? 90 : 86, effort: 5 }).toBuffer(); put('tex/' + (at ? at[1] : base), 'webp', w, 'world', src.length); }
// ---- Einzelne Aufnahmen (asset-src/sound/<name>.ogg|mp3), z. B. Schritte, Klicks, Türen ----
const SND = path.join(ROOT, 'asset-src', 'sound');
if (fs.existsSync(SND)) for (const n of fs.readdirSync(SND).filter(x => /.(ogg|mp3)$/i.test(x))) { const b = fs.readFileSync(path.join(SND, n)); put('sound/' + path.basename(n, path.extname(n)), path.extname(n).slice(1).toLowerCase(), b, 'core', b.length); }

// ---- Aufnahmen, die erst bei Bedarf geladen werden (asset-src/sound-lazy/<name>.ogg|mp3): Paket world, im Spiel wie die anderen Klänge.
//      Handwaffen w_… (audio.ts gunShot). Einzeln nachtragen ohne ganzen Lauf: node scripts/build-lyra.mjs ----
const SNDL = path.join(ROOT, 'asset-src', 'sound-lazy');
if (fs.existsSync(SNDL)) for (const n of fs.readdirSync(SNDL).filter(x => /\.(ogg|mp3)$/i.test(x))) { const b = fs.readFileSync(path.join(SNDL, n)); put('sound/' + path.basename(n, path.extname(n)), path.extname(n).slice(1).toLowerCase(), b, 'world', b.length); }

// ---- Stimmen (asset-src/voice/<Ordner>/<Kennung>.mp3|ogg): im Hintergrund-Paket, im Spiel als Klang v_<Kennung> ----
const VOX = path.join(ROOT, 'asset-src', 'voice');
if (fs.existsSync(VOX)) for (const dir of fs.readdirSync(VOX)) { const d = path.join(VOX, dir); if (!fs.statSync(d).isDirectory()) continue; for (const n of fs.readdirSync(d).filter(x => /\.(ogg|mp3)$/i.test(x))) { const b = fs.readFileSync(path.join(d, n)); put('sound/v_' + path.basename(n, path.extname(n)), path.extname(n).slice(1).toLowerCase(), b, 'world', b.length); } }

// ---- Paketliste ----
const packs = {};
for (const f of Object.values(files)) { const p = (packs[f.pack] = packs[f.pack] || { files: 0, size: 0 }); p.files++; p.size += f.size; }
for (const f of Object.values(files)) delete f.orig;   // nur für die Statistik
const v = hash(Buffer.from(JSON.stringify(files)));
fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify({ v, packs, files }, null, 0));
const mb = n => (n / 1048576).toFixed(1) + ' MB';
console.log(`${Object.keys(files).length} Dateien · vorher ${mb(before)} · jetzt ${mb(after)} · Pakete: ${Object.entries(packs).map(([k, p]) => `${k} ${p.files} (${mb(p.size)})`).join(', ')} · Version ${v}`);
