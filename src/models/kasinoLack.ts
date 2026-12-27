import * as THREE from 'three';

// =====================================================================================
// Schiffslacke vom Preisschalter der „Feierabend“ (docs/kasino.md). Die eigenen Schiffe haben keine Farbvarianten als Bild, sondern benannte
// Materialien aus Blender. Ein Lack färbt nur, was zur Außenhaut gehört (ext_pan_…, Lack …, Rumpf …): die hellen Flächen des Schiffs in der
// Hauptfarbe, die dunklen in ihrer dunklen Fassung, die bunten Zierflächen in der Zierfarbe. Mechanik, Glas, Lampen, Schrift, Warnstreifen und
// alle Innenräume bleiben, wie sie sind.
// =====================================================================================
export interface KLack { n: string; c: string; haupt: [number, number, number]; dunkel: [number, number, number]; zier: [number, number, number] }      // Farben linear
export const KLACK: Record<string, KLack> = {
  Neonpink: { n: 'Salonrot', c: '#7a1526', haupt: [0.17, 0.010, 0.020], dunkel: [0.016, 0.012, 0.012], zier: [0.56, 0.34, 0.15] },
  Nachtblau: { n: 'Nachtschicht', c: '#1b2a4a', haupt: [0.016, 0.030, 0.085], dunkel: [0.010, 0.011, 0.015], zier: [0.50, 0.21, 0.09] },
};
KLACK.Salonrot = KLACK.Neonpink;      // Gespeichert wird der Schlüssel „Neonpink“ (Name der zweiten Fassung auf dem Testserver), davor hieß er „Salonrot“
export const istKLack = (p: string) => Object.prototype.hasOwnProperty.call(KLACK, p);
/** Krake und Steinbeißer tragen ihre Farbe in Bildern statt in Materialien: für sie gibt es diese Lacke noch nicht */
export const kLackPasst = (cls: string) => cls !== 'krake' && cls !== 'steinbeisser';

const HAUT = /^(ext_pan_(?!innen)|Lack |Rumpf |S_Haupt|N_Haupt|S_Zweit|S_Akzent|N_Gelb|V_Lack|main_mat|secondary_mat|paint_blue)/;
const passt = (m: any) => m?.color && !m.map && HAUT.test(m.name) && !/ ~/.test(m.name) && !/innen/i.test(m.name);
const hell = (c: THREE.Color) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
const bunt = (c: THREE.Color) => { const a = Math.max(c.r, c.g, c.b), b = Math.min(c.r, c.g, c.b); return a > 0.06 && (a - b) / a > 0.5; };

const fertig = new Map<string, THREE.Material>();      // je Ausgangsmaterial und Lack genau eine Kopie, geteilt von allen Schiffen
export function lackieren(obj: THREE.Object3D, paint: string) {
  const L = KLACK[paint]; if (!L) return;
  // Welche unbunten Flächen sind bei diesem Schiff die hellen? Maßstab ist die hellste, die mehr als ein Zwanzigstel der Außenhaut ausmacht.
  const n = new Map<THREE.Material, number>(); let summe = 0;
  obj.traverse((o: any) => { if (!o.isMesh) return; for (const m of [].concat(o.material) as any[]) if (passt(m)) { const c = (o.geometry.index?.count || o.geometry.attributes.position.count) / 3; n.set(m, (n.get(m) || 0) + c); summe += c; } });
  let max = 0;
  for (const [m, c] of n) if (c > summe * 0.05 && !bunt((m as any).color)) max = Math.max(max, hell((m as any).color));
  if (!max) for (const m of n.keys()) max = Math.max(max, hell((m as any).color));
  const neu = (m: any): THREE.Material => {
    if (!passt(m)) return m;
    const key = m.uuid + paint; let k = fertig.get(key) as any;
    if (!k) {
      k = m.clone(); k.onBeforeCompile = m.onBeforeCompile; k.customProgramCacheKey = m.customProgramCacheKey;      // clone() übernimmt die Plattenfugen im Shader nicht
      const t = hell(m.color) / max, f = bunt(m.color) ? L.zier : t > 0.6 ? L.haupt : L.dunkel;
      const s = bunt(m.color) ? 1 : t > 0.6 ? 0.75 + 0.35 * Math.min(1.2, t) : 1;
      k.color.setRGB(f[0] * s, f[1] * s, f[2] * s);
      fertig.set(key, k);
    }
    return k;
  };
  obj.traverse((o: any) => { if (o.isMesh) o.material = Array.isArray(o.material) ? o.material.map(neu) : neu(o.material); });
}
