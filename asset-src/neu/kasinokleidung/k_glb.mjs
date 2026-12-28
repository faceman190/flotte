// Spielfassung der Hauskleidung als Teil_<id>.glb auf dem gemeinsamen Skelett (docs/kasino.md). Aufruf im Projektordner: node asset-src/neu/kasinokleidung/k_glb.mjs
// Quelle: spiel/ (aus j_backen.py). Ziel: asset-src/glb/lazy/Teil_haus_<outfit>.glb (Kleidung + Unterarme, Platz overall) und Teil_schuh_<farbe>.glb (Platz stiefel). Danach node scripts/build-figuren.mjs
import fs from 'fs'; import sharp from 'sharp'; import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { prune } from '@gltf-transform/functions';
const HIER = 'asset-src/neu/kasinokleidung/spiel/', LAZY = 'asset-src/glb/lazy/', io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const roh = async f => { const { data, info } = await sharp(f).removeAlpha().raw().toBuffer({ resolveWithObject: true }); return { d: data, w: info.width, h: info.height }; };
const webp = (d, w, h) => sharp(d, { raw: { width: w, height: h, channels: 3 } }).webp({ quality: 90 }).toBuffer();
async function bilder(n, art) {
  const c = await roh(`${HIER}${n}_${art}_c.png`), o = await roh(`${HIER}${n}_${art}_orm.png`), nn = await roh(`${HIER}${n}_${art}_n.png`), ao = fs.existsSync(`${HIER}${n}_${art}_ao.png`) ? await roh(`${HIER}${n}_${art}_ao.png`) : null, k = c.w * c.h;
  for (let i = 0; i < k; i++) { const a = ao ? ao.d[i * 3] / 255 : 1; for (let j = 0; j < 3; j++) c.d[i * 3 + j] = Math.round(c.d[i * 3 + j] * (0.72 + 0.28 * a)); o.d[i * 3] = Math.round(255 * (0.25 + 0.75 * a)); }
  return { c: await webp(c.d, c.w, c.h), o: await webp(o.d, o.w, o.h), n: await webp(nn.d, nn.w, nn.h) };
}
async function bau(ziel, teile) {
  const doc = await io.read(LAZY + 'Skelett.glb'), root = doc.getRoot(), buf = root.listBuffers()[0], skin = root.listSkins()[0], joints = skin.listJoints().map(j => j.getName()), alt = root.listNodes().find(n => n.getMesh()), eltern = alt.getParentNode() || root.listScenes()[0];
  let tri = 0;
  for (const [n, art] of teile) {
    const info = JSON.parse(fs.readFileSync(`${HIER}${n}_${art}.json`)), b = fs.readFileSync(`${HIER}${n}_${art}.bin`), ab = b.buffer.slice(b.byteOffset, b.byteOffset + b.length); let o = 0;
    const nimm = (T, anz) => { const a = new T(ab.slice(o, o + anz * T.BYTES_PER_ELEMENT)); o += anz * T.BYTES_PER_ELEMENT; return a; }, N = info.n;
    const P = nimm(Float32Array, N * 3), No = nimm(Float32Array, N * 3), U = nimm(Float32Array, N * 2), J = nimm(Uint16Array, N * 4), W = nimm(Float32Array, N * 4), I = nimm(Uint32Array, info.t * 3); tri += info.t;
    const karte = info.knochen.map(k => { const i = joints.indexOf(k); if (i < 0) console.log('fehlt:', k); return Math.max(0, i); });
    for (let i = 0; i < J.length; i++) J[i] = W[i] > 0 ? karte[J[i]] : 0;
    const acc = (t, a) => doc.createAccessor().setType(t).setArray(a).setBuffer(buf), bi = await bilder(n, art), tex = (s, d) => doc.createTexture(`${n}_${art}_${s}`).setImage(new Uint8Array(d)).setMimeType('image/webp');
    const ormT = tex('orm', bi.o), m = doc.createMaterial(art === 'haut' ? 'ka_haut' : `haus_${art}`).setBaseColorTexture(tex('c', bi.c)).setNormalTexture(tex('n', bi.n)).setMetallicRoughnessTexture(ormT).setOcclusionTexture(ormT).setMetallicFactor(1).setRoughnessFactor(1).setDoubleSided(art === 'kleid');
    const pr = doc.createPrimitive().setAttribute('POSITION', acc('VEC3', P)).setAttribute('NORMAL', acc('VEC3', No)).setAttribute('TEXCOORD_0', acc('VEC2', U)).setAttribute('JOINTS_0', acc('VEC4', J)).setAttribute('WEIGHTS_0', acc('VEC4', W)).setIndices(acc('SCALAR', I)).setMaterial(m);
    eltern.addChild(doc.createNode(art === 'haut' ? 'unterarm' : art).setMesh(doc.createMesh(art).addPrimitive(pr)).setSkin(skin));
  }
  alt.dispose(); await doc.transform(prune()); doc.createExtension(ALL_EXTENSIONS.find(e => e.EXTENSION_NAME === 'EXT_texture_webp')).setRequired(true);
  const out = Buffer.from(await io.writeBinary(doc)); fs.writeFileSync(`${LAZY}Teil_${ziel}.glb`, out); console.log(ziel, tri, 'Dreiecke', (out.length / 1048576).toFixed(2), 'MB');
}
for (const n of ['geber', 'kasse', 'bar']) await bau('haus_' + n, [[n, 'kleid'], [n, 'haut']]);
await bau('schuh_lack', [['geber', 'schuh']]); await bau('schuh_cognac', [['bar', 'schuh']]);
