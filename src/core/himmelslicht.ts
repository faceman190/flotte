import * as THREE from 'three';
import { bodyPass, renderer, scene } from './engine';
import { blankUniforms } from '../models/blankmetall';

// Umgebungslicht für Waffe und Arme in der Ich-Sicht auf Planeten (seit 30.12.2026, docs/ichsicht.md). Die Umgebung der Szene ist auch am Boden
// das Nebelbild des Sektors; nah vor dem Auge schimmerten dunkle Metalle deshalb grün oder violett wie der Weltraum. Hier entsteht je Planet ein
// kleines Bild aus Boden, Horizont und Zenit; das Körperbild (core/engine.ts, renderBody) nimmt es statt der Umgebung der Szene. Größe wie DEFAULT_ENV,
// damit keine zweite Shader-Fassung nötig ist.
const bilder = new Map<string, THREE.Texture>(), hell = (c: THREE.Color) => c.r * 0.3 + c.g * 0.59 + c.b * 0.11, _c = new THREE.Color();
/** fest: Stärke ohne Tag und Nacht (unter Tage) */
export function himmelslicht(horizont: number, zenit: number, boden: number, dunst: number, fest = 0) {
  const e = bodenhimmel(horizont, zenit, boden, dunst); bodyPass.env = e.t; bodyPass.envKraft = fest || e.tag * 0.7;
}
// Blankes Metall eines Schiffs (Mauersegler, models/blankmetall.ts) spiegelt am Boden ebenfalls Himmel und Gelände statt des Weltraumnebels
export const spiegelStoffe = new Set<THREE.MeshStandardMaterial>(); let spiegelAn: THREE.Texture | null = null;
export function schiffsSpiegel(T: { sky: number[]; ground: number[]; fog: number } | null, grund: number, innen: boolean) {
  if (!spiegelStoffe.size) return; blankUniforms.grund.value = grund; blankUniforms.himmel.value = T ? 0.35 : innen ? 0.6 : 1;
  const e = T && bodenhimmel(T.sky[0], T.sky[1], T.ground[1], T.fog), t = e ? e.t : null;
  if (!t && !spiegelAn) return;
  spiegelAn = t; for (const m of spiegelStoffe) { m.envMap = t; m.envMapIntensity = e ? e.tag : 0.8; }
}
function bodenhimmel(horizont: number, zenit: number, boden: number, dunst: number) {
  const key = horizont + '.' + zenit + '.' + boden; let t = bilder.get(key);
  if (!t) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d')!, h = '#' + _c.setHex(horizont).getHexString(), z = '#' + _c.setHex(zenit).getHexString(), b = '#' + _c.setHex(boden).multiplyScalar(0.42).getHexString(), b2 = '#' + _c.setHex(boden).multiplyScalar(0.2).getHexString();
    const v = g.createLinearGradient(0, 0, 0, 256); for (const [o, f] of [[0, z], [0.30, z], [0.47, h], [0.505, h], [0.53, b], [0.75, b], [1, b2]] as [number, string][]) v.addColorStop(o, f); g.fillStyle = v; g.fillRect(0, 0, 512, 256);
    // Bauten und Hügel am Horizont: dunkle Stücke, sonst glänzt jede Kante gleich
    g.fillStyle = 'rgba(12,14,18,.55)'; for (const [x, w, y] of [[20, 46, 104], [96, 22, 88], [170, 70, 112], [300, 34, 96], [372, 60, 110], [470, 24, 100]]) g.fillRect(x, y, w, 134 - y);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.mapping = THREE.EquirectangularReflectionMapping; const pm = new THREE.PMREMGenerator(renderer); t = pm.fromEquirectangular(tex).texture; pm.dispose(); tex.dispose(); bilder.set(key, t);
  }
  // Tag, Nacht und Wetter: Der Dunst der Szene wird mit ihnen heller und dunkler (game/wetter.ts)
  const f = scene.fog as THREE.FogExp2 | null, tag = f ? Math.min(1.15, Math.max(0.03, hell(f.color) / Math.max(0.01, hell(_c.setHex(dunst))))) : 1;
  return { t, tag };
}
