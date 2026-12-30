import * as THREE from 'three';
import { Markenhaufen, MARKEN_WERT, MARKE_H, schatten, streu, type MarkeLage } from './kasinoModelle';
import { abstandSaeule, type Strahl } from './kasinoSitz';

// Marken auf den Tischen (kasinoKarten.ts, kasinoGrosse.ts): Türme, der eigene Vorrat und Marken, die über den Tisch gleiten.
export const summe = (l: number[]) => l.reduce((a, b) => a + b, 0);
const klemm = (x: number) => Math.min(1, Math.max(0, x)), weich = (x: number) => { x = klemm(x); return x * x * (3 - 2 * x); };
/** Türme zu höchstens 14 Marken, große unten */
export const lage = (l: number[], x = 0, z = 0, y = 0): MarkeLage[] => { const S = l.slice().sort((a, b) => b - a), hoch = 14; return S.map((w, i) => { const sp = Math.floor(i / hoch), n = streu(i * 3 + w); return { w, x: x + (sp % 2 ? 0.0415 : 0) + (n - 0.5) * 0.0016, y: y + (i % hoch) * MARKE_H, z: z + Math.floor(sp / 2) * 0.0415 + (streu(i * 5 + w) - 0.5) * 0.0016, r: n * 6 }; }); };
/** n Marken so auf die Werte verteilt, dass von jedem etwas zum Setzen da ist */
export function zerlegt(n: number) { const z: Record<number, number> = {}, R = [[1, 5, 25, 5], [5, 2, 12, 4], [10, 5, 20, 5], [50, 2, 8, 4], [100, 5, 20, 5], [500, 2, 8, 2]] as number[][]; let r = n; for (const [w, teil, ab, extra] of R) { const k = r % teil + (r >= ab ? extra : 0), m = Math.min(r, k); z[w] = m; r = Math.floor((r - m) / teil); } z[1000] = r; return z; }

export interface Saeule { w: number; n: number; p: THREE.Vector3 }
/** eigene Marken vor dem Spieler: eine Säule je Wert. ort(u, v): u nach rechts, v zum Tisch hin */
export class Vorrat {
  saeulen: Saeule[] = []; private h = new Markenhaufen(); private s: THREE.Object3D[] = []; private k = '';
  constructor(private feld: THREE.Object3D, private ort: (u: number, v: number) => THREE.Vector3, private spalten = 5) { feld.add(this.h); }
  /** m liegt da, gelegt ist gerade daraus entnommen (hält die Aufteilung ruhig). wo: ändert sich, wenn der Platz wechselt */
  setze(m: number, gelegt: number[], wo = '') {
    const k = m + '|' + wo + '|' + gelegt.join(); if (k === this.k) return; this.k = k;
    let z = zerlegt(m + summe(gelegt)); for (const w of gelegt) z[w]--; if (Object.values(z).some(x => x < 0)) z = zerlegt(m);
    this.saeulen = []; const l: MarkeLage[] = []; let sp = 0;
    for (const w of MARKEN_WERT) for (let n = z[w] || 0; n > 0 && sp < 14; n -= 20) { const st = Math.min(20, n), p = this.ort((sp % this.spalten) * 0.0445, Math.floor(sp / this.spalten) * 0.046); this.saeulen.push({ w, n: st, p }); for (let i = 0; i < st; i++) { const s = streu(i * 7 + w + sp); l.push({ w, x: p.x + (s - 0.5) * 0.0018, y: p.y + i * MARKE_H, z: p.z + (streu(i * 11 + w) - 0.5) * 0.0018, r: s * 6 }); } sp++; }
    this.h.setze(l); while (this.s.length < this.saeulen.length) { const s = schatten(0.056, 0.056); this.feld.add(s); this.s.push(s); } this.s.forEach((s, i) => { s.visible = i < this.saeulen.length; if (s.visible) s.position.copy(this.saeulen[i].p).setY(this.saeulen[i].p.y - 0.0001); });
  }
  /** Säule unter dem Blick, −1: keine */
  ziel(s: Strahl) { let b = 0.03, r = -1; this.saeulen.forEach((x, i) => { const d = abstandSaeule(s, x.p.x, x.p.y, x.p.z, x.n * MARKE_H); if (d < b) { b = d; r = i; } }); return r; }
  oben(i: number) { const x = this.saeulen[i]; return x.p.clone().setY(x.p.y + (x.n - 1) * MARKE_H); }
  frei() { this.h.frei(); for (const s of this.s) s.removeFromParent(); }
}

interface Zug { h: Markenhaufen; von: THREE.Vector3; nach: THREE.Vector3; t: number; d: number; hoch: number; fertig?: () => void }
/** Marken, die gerade über den Tisch gleiten */
export class Schieber {
  private l: Zug[] = []; constructor(private feld: THREE.Object3D) {}
  schiebe(l: number[], von: THREE.Vector3, nach: THREE.Vector3, d: number, hoch: number, fertig?: () => void) { const h = new Markenhaufen(); h.setze(lage(l)); this.feld.add(h); h.position.copy(von); this.l.push({ h, von: von.clone(), nach: nach.clone(), t: 0, d, hoch, fertig }); }
  tick(dt: number) { for (let i = this.l.length - 1; i >= 0; i--) { const h = this.l[i]; h.t += dt; const u = klemm(h.t / h.d); h.h.position.lerpVectors(h.von, h.nach, weich(u)); h.h.position.y += Math.sin(u * Math.PI) * h.hoch; if (u >= 1) { this.l.splice(i, 1); h.fertig?.(); h.h.frei(); } } }
  get laeuft() { return this.l.length > 0; }
  frei() { for (const h of this.l) h.h.frei(); this.l = []; }
}
