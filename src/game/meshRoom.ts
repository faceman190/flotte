import * as THREE from 'three';
import { SHIPS, type ShipId } from '../data/ships';
import { modelFrame, nahBereit, nahLaden } from '../models/gltfShips';
import { renderer } from '../core/engine';

// =====================================================================================
// Begehbare Innenräume aus echten Modellen (z. B. Pfeil): Das Schiffsmodell enthält seinen Innenraum selbst (volles Modell),
// dazu kommt eine Laufkarte aus scripts/build-walkmap.mjs. Beim Betreten bleibt das Schiffsmodell stehen; dieser Raum
// bringt nur Licht, Spiegelungen und die Laufkarte mit.
// Die Laufkarte kennt je 20-cm-Zelle die begehbaren Böden (mehrere Decks); Treppen und Rampen ergeben sich aus den Höhen.
// =====================================================================================
declare global { interface Window { SHIPINT?: Record<string, string>; WALKMAP?: Record<string, string> } }
interface WalkData {
  cell: number; x0: number; z0: number; nx: number; nz: number; step: number;
  floors: Map<number, number[]>;   // je Zelle Paare: Bodenhöhe, Kopfhöhe darüber (Meter)
  spawn: { x: number; y: number; z: number; yaw: number };
  spots: { kind: string; x: number; y: number; z: number; r: number }[];
  lamps: number[][]; areas: { name: string; z1: number; box?: number[] }[];      // box (Krake, mehrere Decks): x0, x1, y0, y1, z0, z1; der erste passende gilt
}
interface Loaded { walk: WalkData }
const cache: Record<string, Promise<Loaded | null>> = {}, ready: Record<string, Loaded | null> = {}, failed: Record<string, boolean> = {};
const modelOf = (cls: string) => SHIPS[cls as ShipId]?.model || '';
// Scheitert das Laden beim Einsteigen (zwei Versuche), gilt die Laufkarte für diese Sitzung als nicht vorhanden: das Schiff bekommt den Standardraum
export const hasMeshRoom = (cls: string) => { const m = modelOf(cls); return !!(m && window.WALKMAP?.[m] && !failed[m]); };

async function loadOnce(m: string): Promise<Loaded> {
  const wj = await fetch(window.WALKMAP![m]).then(r => { if (!r.ok) throw new Error('Laufkarte: ' + r.status); return r.json(); });
  // Laufkarte entpacken: je Zelle die Bodenhöhen (Meter)
  const b64 = (s: string) => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer;
  const cells = new Int32Array(b64(wj.cells)), ys = new Int16Array(b64(wj.ys)), hs = wj.hs ? new Uint8Array(b64(wj.hs)) : null, floors = new Map<number, number[]>();
  for (let i = 0; i < cells.length; i++) { const l = floors.get(cells[i]) || []; l.push(ys[i] / 100, hs ? hs[i] / 10 : 2.4); floors.set(cells[i], l); }
  // Böden ohne Kopffreiheit weglassen (seit 2026-11-26): Unter der Wisent-Treppe stand der Laderaumboden in der Karte, weil die Treppe keine
  // Unterseite hat. Wer schnell auf die Treppe lief, nahm den näheren unteren Boden und lief durch die Stufen. Liegt der nächste Boden weniger als
  // 1,9 m darüber, kann dort niemand stehen; sonst gilt als Kopfhöhe höchstens der Abstand zum nächsten Boden (auch in Kormoran und Hangar-Schiffen).
  for (const [k, l] of floors) {
    const p: number[][] = []; for (let i = 0; i < l.length; i += 2) p.push([l[i], l[i + 1]]);
    p.sort((a, b) => a[0] - b[0]);
    const out: number[] = [];
    for (let i = 0; i < p.length; i++) { const gap = i + 1 < p.length ? p[i + 1][0] - p[i][0] : Infinity; if (gap < 1.9) continue; out.push(p[i][0], Math.min(p[i][1], gap)); }
    if (out.length) floors.set(k, out); else floors.delete(k);
  }
  return { walk: { ...wj, floors } };
}
export function loadMeshRoom(cls: string, preload = false): Promise<Loaded | null> {
  const m = modelOf(cls);
  if (!hasMeshRoom(cls)) return Promise.resolve(null);
  // Krake: der Innenraum steckt im Nahmodell, das erst bei Bedarf geladen wird (nicht beim Vorladen aller Laufkarten)
  if (!preload && !nahBereit(m)) return Promise.all([loadMeshRoom(cls, true), nahLaden(m)]).then(([L, ok]) => { if (!ok || !L) { failed[m] = true; return null; } return L; });
  if (ready[m]) return Promise.resolve(ready[m]);
  return (cache[m] = cache[m] || (async (): Promise<Loaded | null> => {
    // zwei Versuche mit kurzer Pause; ein Fehlschlag wird nicht behalten, der nächste Aufruf versucht es neu
    for (let i = 0; i < 2; i++) {
      try { return (ready[m] = await loadOnce(m)); }
      catch (e) { console.warn('Laufkarte nicht geladen:', m, e); if (!i) await new Promise(r => setTimeout(r, 1200)); }
    }
    if (!preload) failed[m] = true;   // Vorladen im Hintergrund darf scheitern, ohne dass der Innenraum verloren geht
    delete cache[m];
    return null;
  })());
}
// sofort verfügbar? (für den synchronen Einstieg)
export function meshRoomReady(cls: string) { const m = modelOf(cls); return (nahBereit(m) && ready[m]) || null; }
export function preloadMeshRooms() { return Promise.all(Object.keys(SHIPS).filter(hasMeshRoom).map(cls => loadMeshRoom(cls, true).catch(() => null))); }

// Spiegelungen im Innenraum: kühles Blau von oben, warmes Orange von unten, helle Leuchtbänder (statt des dunklen Weltraums)
let env: THREE.Texture | null = null;
// neutral (Krake): graue Umgebung; ihre Flächen sind dunkel und halb metallisch und färbten sich sonst am Boden blau und an der Decke orange
let envN: THREE.Texture | null = null;
export function interiorEnv(neutral = false) {
  if (neutral ? envN : env) return (neutral ? envN : env)!;
  const c = document.createElement('canvas'); c.width = 512; c.height = 256;
  const g = c.getContext('2d')!, gr = g.createLinearGradient(0, 0, 0, 256);
  if (neutral) { gr.addColorStop(0, '#a9b2bd'); gr.addColorStop(0.38, '#5b626c'); gr.addColorStop(0.55, '#2c2e33'); gr.addColorStop(0.78, '#3d3a38'); gr.addColorStop(1, '#6e6861'); }
  else { gr.addColorStop(0, '#5aa6e8'); gr.addColorStop(0.38, '#27456e'); gr.addColorStop(0.55, '#1a1c24'); gr.addColorStop(0.78, '#7a4416'); gr.addColorStop(1, '#d9801e'); }
  g.fillStyle = gr; g.fillRect(0, 0, 512, 256);
  g.fillStyle = 'rgba(235,245,255,.95)'; for (const x of [40, 190, 330, 450]) g.fillRect(x, 58, 46, 9);       // Deckenleuchten
  if (!neutral) { g.fillStyle = 'rgba(255,170,60,.95)'; for (const x of [0, 128, 256, 384]) g.fillRect(x + 20, 176, 88, 5); }     // orange Leuchtbänder
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.mapping = THREE.EquirectangularReflectionMapping;
  const pm = new THREE.PMREMGenerator(renderer); const e = pm.fromEquirectangular(t).texture; pm.dispose(); t.dispose();
  if (neutral) envN = e; else env = e;
  return e;
}

// Raum bauen: Gruppe in Schiffskoordinaten (wie das Schiffsmodell) mit Licht, dazu Punkte und Laufkarten-Abfrage
export function buildMeshRoom(cls: string) {
  const L = meshRoomReady(cls), m = modelOf(cls), fr = modelFrame(m);
  if (!L || !fr) return null;
  const k = fr.s * SHIPS[cls as ShipId].len;   // Maßstab Laufkarte → Schiff (1, wenn die Länge stimmt)
  const g = new THREE.Group();
  // Grundlicht: kühl von oben, warm von unten
  const gross = L.walk.lamps.length > 12;      // Krake: viele Räume auf drei Decks, neutrales helleres Grundlicht (ihre Werkstoffe sind dunkel und nahmen den Farbstich stark an)
  g.add(gross ? new THREE.HemisphereLight(0xdce4ee, 0x8c847c, 0.85) : new THREE.HemisphereLight(0xa8c8f0, 0x4a3018, 0.5));
  const W = L.walk;
  // Deckenlampen mit natürlichem Abfall, über die begehbare Fläche verteilt (aus der Laufkarte); jede dritte warm-orange
  // Seit 2026-11-18 (Spieler: „sehr hell, blendet“): Stärke 8 statt 24 und einen halben Meter unter der Leuchte. Direkt an der Decke strahlte das
  // Punktlicht die eigene Leuchtenabdeckung und die Träger daneben gleißend an (die Helligkeit wächst zur Lampe hin ohne Grenze).
  // Mehr als zwölf Lampen (Krake, 78 echte Deckenleuchten): ein fester Vorrat von acht Punktlichtern wandert zu den Leuchten, die der Figur auf ihrem Deck
  // am nächsten sind (weich ab- und aufgeblendet). Die Zahl der Lichter bleibt gleich, also kein neuer Shader.
  const vorrat = gross ? Array.from({ length: 8 }, () => { const p = new THREE.PointLight(0xe9f0fa, 0, 15 * k, 2); g.add(p); return { p, i: -1, h: 0 }; }) : [];
  const licht = (x: number, y: number, z: number, dt: number) => {
    if (!gross) return;
    const nah: [number, number][] = [];
    W.lamps.forEach((l, i) => { const dy = l[1] * k - y; if (dy < 0.6 || dy > 4.2) return; const d = Math.hypot(l[0] * k - x, l[2] * k - z); if (d < 22) nah.push([d, i]); });
    nah.sort((a, b) => a[0] - b[0]); const soll = nah.slice(0, vorrat.length).map(q => q[1]), frei2 = soll.filter(i => !vorrat.some(v => v.i === i)), t = Math.min(1, dt * 5);
    for (const v of vorrat) {
      const an = v.i >= 0 && soll.includes(v.i); v.h = Math.max(0, Math.min(1, v.h + (an ? t : -t)));
      if (!an && v.h === 0) { const n = frei2.shift(); v.i = n ?? -1; if (n !== undefined) { const l = W.lamps[n]; v.p.position.set(l[0] * k, l[1] * k - 0.25, l[2] * k); } }
      v.p.intensity = v.i < 0 ? 0 : 9 * W.lamps[v.i][3] * v.h;
    }
  };
  licht(W.spawn.x * k, W.spawn.y * k, W.spawn.z * k, 1);
  if (!gross) W.lamps.forEach((l, i) => { const p = new THREE.PointLight(i % 3 === 2 ? 0xffa050 : 0xe6f0ff, 8 * l[3], 18 * k, 2); p.position.set(l[0] * k, l[1] * k - 0.5, l[2] * k); g.add(p); });
  // Boden an (x, z) in Schrittweite zur aktuellen Höhe y (Schiffskoordinaten); null = nicht begehbar.
  // air (im Sprung): der höchste Boden unter den Füßen, höchstens 1,3 m tiefer (kein Sturz auf ein anderes Deck).
  let lastHead = 2.4;   // Kopfhöhe über dem zuletzt gefundenen Boden
  // Heckrampe als eigene schiefe Bodenfläche (seit 2026-11-26): Die Laufkarten von Kormoran und Dohle enden an der Rampenkante, die Spitze liegt sogar
  // außerhalb ihres Rasters. Maße wie für das Fahrzeug (laderaum.ts): von der Innenkante z0 (Höhe y0) bis zur Spitze z1 (Höhe y1), halbe Breite hw.
  // dazu auf Planeten die Trittfläche vor einer Rampenspitze, die über dem Gelände endet (interior.ts vorfeldLokal)
  // x: Mitte der Rampe quer (Krake). frei: eigene Bodenflächen (Aufzugsbühne, absenkbare Bodenrampe), Höhe an (x, z) oder null
  const frei: ((x: number, z: number) => number | null)[] = [];
  const rampen: { x?: number; hw: number; z0: number; z1: number; y0: number; y1: number; offen: () => boolean }[] = [];
  const floorAt = (x: number, z: number, y: number, air = false): number | null => {
    let best: number | null = null;
    const nimm = (fy: number, head: number) => {
      if (air ? fy <= y + 0.05 && y - fy <= 1.3 && (best === null || fy > best) : Math.abs(fy - y) <= W.step * k + 0.05 && (best === null || Math.abs(fy - y) < Math.abs(best - y))) { best = fy; lastHead = head; }
    };
    const ix = Math.floor((x / k - W.x0) / W.cell), iz = Math.floor((z / k - W.z0) / W.cell);
    const fl = ix < 0 || iz < 0 || ix >= W.nx || iz >= W.nz ? null : W.floors.get(ix * W.nz + iz);
    if (fl) for (let i = 0; i < fl.length; i += 2) nimm(fl[i] * k, fl[i + 1] * k);
    for (const f of frei) { const fy = f(x, z); if (fy !== null) nimm(fy, 2.3); }
    for (const rampe of rampen) if (Math.abs(x - (rampe.x || 0)) < rampe.hw && (z - rampe.z0) * Math.sign(rampe.z1 - rampe.z0) >= -0.25 && (rampe.z1 - z) * Math.sign(rampe.z1 - rampe.z0) >= 0 && rampe.offen()) {      // Heckrampe (z1 > z0) oder Bugrampe (z1 < z0)
      const t = Math.max(0, Math.min(1, (z - rampe.z0) / (rampe.z1 - rampe.z0))); nimm(rampe.y0 + (rampe.y1 - rampe.y0) * t, 2.4);
    }
    return best;
  };
  const area = (x: number, z: number, y = 0) => (W.areas.find(a => a.box ? x / k >= a.box[0] && x / k < a.box[1] && y / k >= a.box[2] && y / k < a.box[3] && z / k >= a.box[4] && z / k < a.box[5] : z / k < a.z1) || W.areas[W.areas.length - 1]).name;
  return {
    g, k, floorAt, area, licht, neutral: gross, head: () => lastHead,
    spawn: { x: W.spawn.x * k, y: W.spawn.y * k, z: W.spawn.z * k, yaw: W.spawn.yaw },
    spots: W.spots.map(s => ({ kind: s.kind, x: s.x * k, y: s.y * k, z: s.z * k, r: s.r, label: '' })),
    lamps: W.lamps.map(l => [l[0] * k, l[1] * k, l[2] * k, l[3]] as [number, number, number, number]),
    /** Heckrampe begehbar machen (Schiffskoordinaten, siehe floorAt); offen: nur bei ganz geöffneter Rampe */
    boden(f: (x: number, z: number) => number | null) { frei.push(f); },
    rampe(r: { x?: number; hw: number; z0: number; z1: number; y0: number; y1: number }, offen: () => boolean) { rampen.push({ ...r, offen }); },
    /** Boden in einem Rechteck (Schiffskoordinaten) begehbar machen, wo die Laufkarte keinen in dieser Höhe hat (z. B. unter ausgeblendeten Frachtstücken) */
    fuellen(x0: number, x1: number, z0: number, z1: number, y: number, head: number) {
      for (let x = x0; x <= x1; x += W.cell * k * 0.5) for (let z = z0; z <= z1; z += W.cell * k * 0.5) {
        const ix = Math.floor((x / k - W.x0) / W.cell), iz = Math.floor((z / k - W.z0) / W.cell);
        if (ix < 0 || iz < 0 || ix >= W.nx || iz >= W.nz) continue;
        const id = ix * W.nz + iz, fl = W.floors.get(id) || [];
        let hat = false; for (let i = 0; i < fl.length; i += 2) { const d = fl[i] - y / k; if (Math.abs(d) < 0.3 || (d > 0 && d < 1.9 / k)) hat = true; }      // schon Boden da, oder kein Platz für den Kopf (unter der Wisent-Treppe)
        if (!hat) { fl.push(y / k, head / k); W.floors.set(id, fl); }
      }
    },
  };
}
