import * as THREE from 'three';

// =====================================================================================
// Schaustücke der „Feierabend“ für das eigene Quartier (docs/kasino.md): Marke im Glas, gerahmtes Blatt, kleine Schichtglocke.
// Klein und aus wenigen Grundformen; dieselben Modelle dreht der Preisschalter in der Vorschau. Maße in Metern, Standfläche bei y = 0
// (das Blatt hängt: Mitte bei 0, Rückseite bei z = 0, Bild nach +z).
// =====================================================================================
const messing = () => new THREE.MeshStandardMaterial({ color: 0xb58a45, metalness: 0.9, roughness: 0.34 });
const holz = () => new THREE.MeshStandardMaterial({ color: 0x3a2317, metalness: 0, roughness: 0.78 });
const mesh = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); return o; };

function blattBild() {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 400; const c = cv.getContext('2d')!;
  c.fillStyle = '#1d2f29'; c.fillRect(0, 0, 512, 400);
  const karte = (x: number, w: number, r: string, s: string, col: string) => {
    c.save(); c.translate(x, 205); c.rotate(w); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 14; c.shadowOffsetY = 5;
    c.fillStyle = '#e4dac2'; c.beginPath(); c.roundRect(-82, -122, 164, 244, 12); c.fill(); c.shadowColor = 'transparent';
    c.strokeStyle = 'rgba(90,60,30,.35)'; c.lineWidth = 2; c.stroke();
    c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '600 46px Rajdhani, sans-serif'; c.fillText(r, -56, -90); c.font = '34px serif'; c.fillText(s, -56, -52);
    c.font = '110px serif'; c.fillText(s, 0, 12); c.restore();
  };
  karte(178, -0.09, 'A', '\u2660\uFE0E', '#22262a'); karte(334, 0.08, 'K', '\u2665\uFE0E', '#8e2424');
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
export function buildStueck(id: string): THREE.Group | null {
  const g = new THREE.Group();
  if (id === 'q_marke') {
    g.add(mesh(new THREE.BoxGeometry(0.12, 0.022, 0.07), holz(), 0, 0.011));
    const m = messing(), rad = 0.036;
    const scheibe = mesh(new THREE.CylinderGeometry(rad, rad, 0.006, 40), m, 0, 0.066); scheibe.rotation.x = Math.PI / 2; g.add(scheibe);
    for (const z of [-0.003, 0.003]) { g.add(mesh(new THREE.TorusGeometry(rad - 0.003, 0.0022, 8, 40), m, 0, 0.066, z)); g.add(mesh(new THREE.TorusGeometry(rad * 0.55, 0.0012, 6, 32), m, 0, 0.066, z)); }
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.add(mesh(new THREE.BoxGeometry(0.003, 0.003, 0.008), m, Math.cos(a) * rad * 0.76, 0.066 + Math.sin(a) * rad * 0.76)); }
    g.add(mesh(new THREE.BoxGeometry(0.1, 0.095, 0.045), new THREE.MeshStandardMaterial({ color: 0xcfe0e2, metalness: 0, roughness: 0.05, transparent: true, opacity: 0.14, depthWrite: false }), 0, 0.0695));
    return g;
  }
  if (id === 'q_glocke') {
    const m = messing(); m.side = THREE.DoubleSide;
    const P = [[0.012, 0.118], [0.026, 0.113], [0.034, 0.1], [0.037, 0.08], [0.041, 0.06], [0.05, 0.045], [0.056, 0.04], [0.054, 0.037], [0.047, 0.041], [0.036, 0.06]].map(p => new THREE.Vector2(p[0], p[1]));
    g.add(mesh(new THREE.LatheGeometry(P, 40), m)); g.add(mesh(new THREE.SphereGeometry(0.011, 16, 12), m, 0, 0.043)); g.add(mesh(new THREE.TorusGeometry(0.009, 0.0028, 8, 20), m, 0, 0.127));
    g.add(mesh(new THREE.BoxGeometry(0.15, 0.02, 0.085), holz(), 0, 0.01));
    for (const x of [-0.064, 0.064]) g.add(mesh(new THREE.CylinderGeometry(0.0045, 0.0055, 0.125, 12), m, x, 0.0825));
    const q = mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.14, 12), m, 0, 0.14); q.rotation.z = Math.PI / 2; g.add(q);
    return g;
  }
  if (id === 'q_blatt') {
    const w = 0.42, h = 0.33, r = 0.026, H = holz();
    for (const s of [-1, 1]) { g.add(mesh(new THREE.BoxGeometry(w + r * 2, r, 0.024), H, 0, s * (h + r) / 2, 0.012)); g.add(mesh(new THREE.BoxGeometry(r, h, 0.024), H, s * (w + r) / 2, 0, 0.012)); }
    const b = messing(); for (const s of [-1, 1]) { g.add(mesh(new THREE.BoxGeometry(w, 0.003, 0.004), b, 0, s * h / 2, 0.02)); g.add(mesh(new THREE.BoxGeometry(0.003, h, 0.004), b, s * w / 2, 0, 0.02)); }
    g.add(mesh(new THREE.BoxGeometry(w + r, h + r, 0.006), H, 0, 0, 0.004));
    g.add(mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: blattBild(), metalness: 0, roughness: 0.42 }), 0, 0, 0.012));
    return g;
  }
  return null;
}
