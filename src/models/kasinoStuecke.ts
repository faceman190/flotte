import * as THREE from 'three';

// =====================================================================================
// Schaustücke der „Feierabend“ für das eigene Quartier (docs/kasino.md): Marke im Glas, gerahmtes Blatt, kleine Schichtglocke.
// Klein und aus wenigen Grundformen; dieselben Modelle dreht der Preisschalter in der Vorschau. Maße in Metern, Standfläche bei y = 0
// (das Blatt hängt: Mitte bei 0, Rückseite bei z = 0, Bild nach +z).
// =====================================================================================
const messing = () => new THREE.MeshStandardMaterial({ color: 0xffb84a, metalness: 1, roughness: 0.2 });      // poliertes Gold
const holz = () => new THREE.MeshPhysicalMaterial({ color: 0x1a110c, metalness: 0, roughness: 0.62, specularIntensity: 0.3 });      // dunkler Klavierlack; wenig Glanz, sonst färbt das blaue Gegenlicht der Vorschau den Sockel türkis
const licht = (c: number, k = 1.0) => new THREE.MeshStandardMaterial({ color: 0x050505, emissive: c, emissiveIntensity: k, roughness: 0.4 });
const WEIN = 0xb0141f, WARM = 0xffb060;
/** Leuchtkante rund um einen Sockel w × d in Höhe y */
function kante(g: THREE.Group, w: number, d: number, y: number, c: number) { const m = licht(c), t = 0.0028; for (const s of [-1, 1]) { g.add(mesh(new THREE.BoxGeometry(w + t, t, t), m, 0, y, s * d / 2)); g.add(mesh(new THREE.BoxGeometry(t, t, d), m, s * w / 2, y, 0)); } }
const mesh = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); return o; };

function blattBild() {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 400; const c = cv.getContext('2d')!;
  const v = c.createLinearGradient(0, 0, 512, 400); v.addColorStop(0, '#14544d'); v.addColorStop(0.5, '#0b332f'); v.addColorStop(1, '#061d1b'); c.fillStyle = v; c.fillRect(0, 0, 512, 400);
  const karte = (x: number, w: number, r: string, s: string, col: string) => {
    c.save(); c.translate(x, 205); c.rotate(w); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 14; c.shadowOffsetY = 5;
    c.fillStyle = '#fbf7ee'; c.beginPath(); c.roundRect(-82, -122, 164, 244, 12); c.fill(); c.shadowColor = 'transparent';
    c.strokeStyle = 'rgba(60,30,120,.35)'; c.lineWidth = 2; c.stroke();
    c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '600 46px Rajdhani, sans-serif'; c.fillText(r, -56, -90); c.font = '34px serif'; c.fillText(s, -56, -52);
    c.font = '110px serif'; c.fillText(s, 0, 12); c.restore();
  };
  karte(178, -0.09, 'A', '\u2660\uFE0E', '#16110f'); karte(334, 0.08, 'K', '\u2665\uFE0E', '#a5152a');
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
export function buildStueck(id: string): THREE.Group | null {
  const g = new THREE.Group();
  if (id === 'q_marke') {
    g.add(mesh(new THREE.BoxGeometry(0.12, 0.022, 0.07), holz(), 0, 0.011)); kante(g, 0.12, 0.07, 0.004, WEIN); kante(g, 0.12, 0.07, 0.02, WARM);
    const m = messing(), rad = 0.036, lr = licht(WEIN, 0.8);
    const scheibe = mesh(new THREE.CylinderGeometry(rad, rad, 0.006, 40), m, 0, 0.066); scheibe.rotation.x = Math.PI / 2; g.add(scheibe);
    for (const z of [-0.003, 0.003]) { g.add(mesh(new THREE.TorusGeometry(rad - 0.003, 0.0022, 8, 40), m, 0, 0.066, z)); g.add(mesh(new THREE.TorusGeometry(rad * 0.55, 0.0014, 6, 32), lr, 0, 0.066, z)); }
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.add(mesh(new THREE.BoxGeometry(0.003, 0.003, 0.008), m, Math.cos(a) * rad * 0.76, 0.066 + Math.sin(a) * rad * 0.76)); }
    g.add(mesh(new THREE.BoxGeometry(0.1, 0.095, 0.045), new THREE.MeshStandardMaterial({ color: 0xcfe0e2, metalness: 0, roughness: 0.05, transparent: true, opacity: 0.14, depthWrite: false }), 0, 0.0695));
    return g;
  }
  if (id === 'q_glocke') {
    const m = messing(); m.side = THREE.DoubleSide;
    const P = [[0.012, 0.118], [0.026, 0.113], [0.034, 0.1], [0.037, 0.08], [0.041, 0.06], [0.05, 0.045], [0.056, 0.04], [0.054, 0.037], [0.047, 0.041], [0.036, 0.06]].map(p => new THREE.Vector2(p[0], p[1]));
    g.add(mesh(new THREE.LatheGeometry(P, 40), m)); g.add(mesh(new THREE.SphereGeometry(0.011, 16, 12), m, 0, 0.043)); g.add(mesh(new THREE.TorusGeometry(0.009, 0.0028, 8, 20), m, 0, 0.127));
    g.add(mesh(new THREE.BoxGeometry(0.15, 0.02, 0.085), holz(), 0, 0.01)); kante(g, 0.15, 0.085, 0.004, WARM); kante(g, 0.15, 0.085, 0.018, WEIN);
    for (const x of [-0.064, 0.064]) g.add(mesh(new THREE.CylinderGeometry(0.0045, 0.0055, 0.125, 12), m, x, 0.0825));
    const q = mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.14, 12), m, 0, 0.14); q.rotation.z = Math.PI / 2; g.add(q);
    return g;
  }
  if (id === 'q_blatt') {
    const w = 0.42, h = 0.33, r = 0.026, H = holz();
    for (const s of [-1, 1]) { g.add(mesh(new THREE.BoxGeometry(w + r * 2, r, 0.024), H, 0, s * (h + r) / 2, 0.012)); g.add(mesh(new THREE.BoxGeometry(r, h, 0.024), H, s * (w + r) / 2, 0, 0.012)); }
    const b = licht(WARM), b2 = licht(WEIN); for (const s of [-1, 1]) { g.add(mesh(new THREE.BoxGeometry(w, 0.004, 0.004), b, 0, s * h / 2, 0.02)); g.add(mesh(new THREE.BoxGeometry(0.004, h, 0.004), b, s * w / 2, 0, 0.02)); g.add(mesh(new THREE.BoxGeometry(w + r * 2, 0.004, 0.004), b2, 0, s * (h / 2 + r), 0.024)); g.add(mesh(new THREE.BoxGeometry(0.004, h + r * 2, 0.004), b2, s * (w / 2 + r), 0, 0.024)); }
    g.add(mesh(new THREE.BoxGeometry(w + r, h + r, 0.006), H, 0, 0, 0.004));
    g.add(mesh(new THREE.PlaneGeometry(w, h), (() => { const t = blattBild(); return new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0.55, metalness: 0, roughness: 0.35 }); })(), 0, 0, 0.012));
    return g;
  }
  return null;
}
