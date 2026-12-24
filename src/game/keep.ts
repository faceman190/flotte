// Freihaltezone um die Mitte eines Planeten (Basis oder Stadt): Pflanzen, Felsen und Versorgungskisten bleiben weiter weg.
// surface.ts setzt den Wert vor dem Aufbau (Basis 130 m, Stadt 360 m).
export const KEEP = { r: 130 };

// Freihaltestreifen entlang einer Rennstrecke (rennstrecke.ts): Felder von 4 m, die näher als `breit` an der Linie liegen
const FELD = 4;
let bahn: Set<number> | null = null;
const feld = (x: number, z: number) => (Math.floor(x / FELD) + 2048) * 4096 + Math.floor(z / FELD) + 2048;
export function setzeBahn(weg: number[] | null, breit: number) {
  bahn = null; if (!weg) return;
  bahn = new Set();
  const n = weg.length / 2;
  for (let i = 0; i < n; i++) {
    const ax = weg[i * 2], az = weg[i * 2 + 1], bx = weg[(i + 1) % n * 2], bz = weg[(i + 1) % n * 2 + 1], s = Math.ceil(Math.hypot(bx - ax, bz - az) / FELD);
    for (let k = 0; k < s; k++) {
      const x = ax + (bx - ax) * k / s, z = az + (bz - az) * k / s;
      for (let u = -breit; u <= breit; u += FELD) for (let v = -breit; v <= breit; v += FELD) if (u * u + v * v <= breit * breit) bahn.add(feld(x + u, z + v));
    }
  }
}
export const aufBahn = (x: number, z: number) => !!bahn && bahn.has(feld(x, z));
