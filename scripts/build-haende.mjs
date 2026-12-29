// =====================================================================================
// Hände der Figuren (seit 2026-12-29): beide Hände mit Unterarm, dazu je Anzug ein Bündchen am Ärmel. Beschreibung: docs/haende.md.
// Quelle: asset-src/neu/haende (netze.json und Bilder, erzeugt von den Blender-Skripten dort; linke Seite, die rechte wird gespiegelt).
// Ergebnis: asset-src/glb/lazy/Haende.glb und Teil_handschuh_01.glb, gepackt als lazy/…. Aufruf: node scripts/build-haende.mjs
// Gelenke mit „_half“ gibt es im Skelett nicht: Sie sitzen auf dem Gelenk gleichen Namens und drehen halb mit (src/game/figur.ts).
// =====================================================================================
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import sharp from 'sharp';
import { Matrix4 } from 'three';
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTTextureWebP } from '@gltf-transform/extensions';
import { packLazy, lazyOpts } from './lazy-pack.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'asset-src', 'neu', 'haende'), LAZY = path.join(ROOT, 'asset-src', 'glb', 'lazy');
const OUT = path.join(ROOT, 'public', 'assets'), MAN = path.join(OUT, 'manifest.json');
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);

// Bindematrizen aus dem gemeinsamen Skelett
const sk = await io.read(path.join(LAZY, 'Skelett.glb')), skin = sk.getRoot().listSkins()[0], INV = {};
const ia = skin.getInverseBindMatrices(); skin.listJoints().forEach((j, i) => { INV[j.getName()] = ia.getElement(i, []); });

const ruhe = n => new Matrix4().fromArray(INV[n.replace('_half', '')]).invert().toArray();

async function bauen(datei, netze, name) {
  const A = JSON.parse(fs.readFileSync(path.join(SRC, datei), 'utf8')), doc = new Document(), buf = doc.createBuffer(), scene = doc.createScene();
  doc.createExtension(EXTTextureWebP).setRequired(true);
  const acc = (t, a) => doc.createAccessor().setType(t).setArray(a).setBuffer(buf);
  const tex = async (f, q) => doc.createTexture(f).setMimeType('image/webp').setImage(await sharp(path.join(SRC, f + '.png')).removeAlpha().webp({ quality: q, smartSubsample: true }).toBuffer());
  const mats = {}, wurzel = doc.createNode('gelenke'), gelenk = {}; scene.addChild(wurzel);      // ein Satz Gelenke für alle Netze: doppelte Namen würde der Lader umbenennen
  for (const [netz, T] of Object.entries(netze)) {
    const D = A[netz], nv = D.pos.length, pos = [], nor = [], uv = [], ji = [], jw = [], idx = [], namen = [];
    const jn = n => { let i = namen.indexOf(n); if (i < 0) i = namen.push(n) - 1; return i; };
    for (const s of ['l', 'r']) for (let i = 0; i < nv; i++) {
      const v = s === 'r' ? -1 : 1, p = D.pos[i], n = D.nor[i];      // Blender (Z oben) nach glTF (Y oben)
      pos.push(p[0] * v, p[2], -p[1]); nor.push(n[0] * v, n[2], -n[1]); uv.push(D.uv[i][0], 1 - D.uv[i][1]);
      for (let k = 0; k < 4; k++) { const w = D.w[i][k]; ji.push(w ? jn(w[0].replace(/_l$/, '_' + s)) : 0); jw.push(w ? w[1] : 0); }
    }
    for (let i = 0; i < D.tri.length; i++) idx.push(D.tri[i]);
    for (let i = 0; i < D.tri.length; i += 3) idx.push(D.tri[i] + nv, D.tri[i + 2] + nv, D.tri[i + 1] + nv);
    mats[T] ||= doc.createMaterial(T).setBaseColorTexture(await tex(T + '_bc', 92)).setNormalTexture(await tex(T + '_n', 94)).setMetallicRoughnessTexture(await tex(T + '_orm', 88)).setMetallicFactor(0);
    if (!mats[T].getOcclusionTexture()) mats[T].setOcclusionTexture(mats[T].getMetallicRoughnessTexture());
    const prim = doc.createPrimitive().setMaterial(mats[T]).setIndices(acc('SCALAR', new Uint32Array(idx)))
      .setAttribute('POSITION', acc('VEC3', new Float32Array(pos))).setAttribute('NORMAL', acc('VEC3', new Float32Array(nor))).setAttribute('TEXCOORD_0', acc('VEC2', new Float32Array(uv)))
      .setAttribute('JOINTS_0', acc('VEC4', new Uint8Array(ji))).setAttribute('WEIGHTS_0', acc('VEC4', new Float32Array(jw)));
    const inv = namen.flatMap(n => INV[n.replace('_half', '')]), S = doc.createSkin(netz).setInverseBindMatrices(acc('MAT4', new Float32Array(inv)));
    for (const n of namen) { if (!gelenk[n]) wurzel.addChild(gelenk[n] = doc.createNode(n).setMatrix(ruhe(n))); S.addJoint(gelenk[n]); }      // das Spiel nutzt nur Namen und Bindematrizen, andere Programme auch die Lage
    scene.addChild(doc.createNode(netz).setMesh(doc.createMesh(netz).addPrimitive(prim)).setSkin(S));
    console.log(netz, idx.length / 3, 'Dreiecke,', namen.length, 'Gelenke');
  }
  fs.writeFileSync(path.join(LAZY, name + '.glb'), await io.writeBinary(doc));
}
const m = JSON.parse(fs.readFileSync(MAN, 'utf8')), hash = b => crypto.createHash('sha1').update(b).digest('hex').slice(0, 10);
const LISTE = [['netze.json', { haende: 'haut', buendchen_a: 'bund', buendchen_b: 'bund' }, 'Haende'],
  ['netze_handschuh.json', { handschuh: 'handschuh' }, 'Teil_handschuh_01']];      // taktische Handschuhe, auf derselben Hand gebaut

for (const [datei, netze, name] of LISTE) {
  if (fs.existsSync(path.join(SRC, datei))) await bauen(datei, netze, name); else console.log(datei + ' fehlt: ' + name + ' wird nur neu gepackt.');
  const src = fs.readFileSync(path.join(LAZY, name + '.glb')), buf = await packLazy(src, lazyOpts(name)), key = 'lazy/' + name, rel = `${key}.${hash(buf)}.glb`;
  if (m.files[key]) fs.rmSync(path.join(OUT, m.files[key].url.slice('assets/'.length)), { force: true });
  fs.writeFileSync(path.join(OUT, rel), buf);
  m.files[key] = { url: 'assets/' + rel, size: buf.length, pack: 'lazy', orig: src.length };
  console.log(`${key}: ${(src.length / 1048576).toFixed(2)} → ${(buf.length / 1048576).toFixed(2)} MB`);
}
const packs = {};
for (const f of Object.values(m.files)) { const p = (packs[f.pack] = packs[f.pack] || { files: 0, size: 0 }); p.files++; p.size += f.size; }
m.packs = packs; m.v = hash(Buffer.from(JSON.stringify(m.files)));
fs.writeFileSync(MAN, JSON.stringify(m, null, 0));
