import * as THREE from 'three';
import { IN } from './interior';
import { G } from './state';
import { mouse, look } from '../core/input';
import { view, ux, BODY_LAYER } from '../core/engine';
import { snd } from '../core/audio';
import { kasinoTon, kasinoKlang } from '../core/kasinoTon';
import { glasFlaeche, tastenkappe, randK, F_MARKE, F_TEXT, HELL, MATT } from '../ui/footHud';
import { DRINKS, type Trank } from './kasinoModelle';
import { ichHaltung } from './ichSitz';
import { RAUSCH, RAUSCH_GENUG, rauschSchluck } from './rausch';
import type { Akt, V3 } from './haltung';

// =====================================================================================
// Trinken an Bosses Theke (docs/kasino.md): Karte mit neun Getränken, das Glas in der eigenen Hand, jeder Klick ein Schluck.
// Das Glas ist genau das, das Bosse hingestellt hat (kasinoDinge.ts nimmDrink). Es hängt an der rechten Hand der eigenen Figur; haltung.ts führt
// den Arm. Ziel ist ein Punkt vor dem Auge, damit das Glas beim Umschauen im Bild bleibt. Wirkung: rausch.ts.
// =====================================================================================
const SCHLUECKE = 5, GRIFF: Record<string, number> = { glas_long: 0.05, glas_tumbler: 0.058, glas_kelch: 0.036, glas_kurz: 0.042, glas_krug: 0.058, glas_wasser: 0.05 };
const TIEF: Record<string, number> = { glas_kurz: -0.012 };      // so weit reicht das Glas unter die Mitte der Hand; das kleine sitzt oben in den Fingern
export const BAR = { karte: false, wahl: 0, bestelle: (_i: number) => {} };
let glas: Trank | null = null, rest = 0, zug = -1, da = 0, fort = -1, klang = 0, nochmal = false, unten = false, fest = false, ebene = -1;
const halt = new THREE.Group(), hand = { p: [0, 1, 0.3] as V3, f: [0, 0, 1] as V3, n: [1, 0, 0] as V3, g: 'glas' }, akt: Akt = { n: 'glas', d: 60, loop: true, keys: [{ t: 0, r: hand }] };
export const trinkt = () => !!glas;
export function nimmGlas(t: Trank) { trinkWeg(); glas = t; t.position.set(0, 0, 0); t.rotation.set(0, 0, 0); t.scale.setScalar(1); t.visible = true; rest = SCHLUECKE; zug = -1; da = 0; fort = -1; ebene = -1; kasinoTon('glas', 0.8); }
/** Glas abstellen */
export function glasAb() { if (glas && fort < 0) { fort = 0; zug = -1; } }
export function trinkWeg() { BAR.karte = false; if (glas) { glas.frei(); glas = null; ausklang = 0.6; } }
export function schluck() {
  if (!glas || fort >= 0 || da < 0.45) return; if (zug >= 0) { if (zug > 0.9) nochmal = true; return; } if (rest <= 0) return; zug = 0; klang = 0; nochmal = false;
}
let ausklang = 0;
const weich = (x: number) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
/** jedes Bild zu Fuß: Klicks, Ablauf des Schlucks */
export function trinkTick(dt: number, nahBar: boolean) {
  const klick = mouse.down && !unten && fest && G.mode === 'walk'; unten = mouse.down; fest = IN.locked;
  if (BAR.karte) {
    if (!nahBar || G.mode !== 'walk') BAR.karte = false;
    else { if (look.wheel) BAR.wahl = (BAR.wahl + (look.wheel > 0 ? 1 : -1) + DRINKS.length) % DRINKS.length; look.wheel = 0; if (klick) waehle(BAR.wahl); }
    return;
  }
  if (!glas) { ausklang = Math.max(0, ausklang - dt); return; }
  if (klick) schluck(); da += dt; glas.lage(dt);
  if (zug >= 0) {
    zug += dt;
    if (!klang && zug > 0.5) { klang = 1; rest--; glas.fuell = rest / SCHLUECKE; gluck(); rauschSchluck((glas.rezept.staerke || 0) / SCHLUECKE); }
    if (zug > 1.75) { zug = -1; if (rest <= 0) glasAb(); else if (nochmal) schluck(); }
  }
  if (fort >= 0 && (fort += dt) > 0.55) { kasinoTon('glas', 0.6); trinkWeg(); }
}
function gluck() { kasinoKlang('schluck', 1, 1, () => { for (const [t, f] of [[0, 300], [190, 260], [400, 235]]) setTimeout(() => snd(f + Math.random() * 25, 0.09, 'sine', 0.035, 130), t); }); }
const waehle = (i: number) => { BAR.karte = false; BAR.bestelle(i); };
/** true: Taste verbraucht */
export function trinkTaste(code: string): boolean {
  if (BAR.karte) {
    const n = /^(Digit|Numpad)([1-9])$/.exec(code); if (n && DRINKS[+n[2] - 1]) { waehle(+n[2] - 1); return true; }
    if (code === 'ArrowDown' || code === 'ArrowUp') { BAR.wahl = (BAR.wahl + (code === 'ArrowDown' ? 1 : -1) + DRINKS.length) % DRINKS.length; return true; }
    if (code === 'Enter' || code === 'NumpadEnter') { waehle(BAR.wahl); return true; }
    if (code === 'Escape' || code === 'KeyE') { BAR.karte = false; return true; } return false;
  }
  if (glas && code === 'KeyX') { glasAb(); return true; } return false;
}
/** Esc hat die Maus gelöst, während die Karte offen war: nur die Karte schließen */
export const trinkLos = () => { if (!BAR.karte) return false; BAR.karte = false; return true; };

// ---------- Hand ----------
const N = new THREE.Vector3(), Z = new THREE.Vector3(), A = new THREE.Vector3(), Q = new THREE.Quaternion(), QF = new THREE.Quaternion(), QM = new THREE.Quaternion(), QT = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), X1 = new THREE.Vector3(1, 0, 0);
/** in vorFit der eigenen Figur (avatar.ts). dreh: Drehung des Innenraums, aussen: Ansicht von hinten */
export function trinkFigur(dt: number, dreh: number, aussen: boolean) {
  if (!glas && ausklang <= 0) return; const h = ichHaltung(); if (!h) return;
  if (!glas) { if (h.laeuft === akt) h.spiele({ n: 'leer', d: 9, keys: [] }); h.nurArme(dt); return; }
  if (h.laeuft !== akt) h.spiele(akt);
  const m = h.root, hd = h.knochen('hand_r'); if (halt.parent !== hd) { hd.add(halt); halt.quaternion.copy(h.rahmen('r')); }
  const tief = TIEF[glas.rezept.glas] ?? 0.05; if (glas.parent !== halt) { halt.add(glas); glas.position.set(-0.088, -tief, GRIFF[glas.rezept.glas] ?? 0.05); }
  const l = aussen ? 0 : BODY_LAYER; if (ebene !== l) { ebene = l; glas.ebene(l); }
  // Lage des Glases vor dem Auge: Ruhe rechts unten, beim Schluck an den Mund und gekippt (je leerer, desto weiter)
  const leer = 1 - rest / SCHLUECKE, u = zug < 0 ? 0 : weich(zug / 0.5) * (1 - weich((zug - 1.2) / 0.5)), rein = weich(da / 0.5) * (1 - (fort < 0 ? 0 : weich(fort / 0.5)));
  const kipp = u * (0.62 + 0.95 * leer + 0.12 * Math.sin(Math.min(1, Math.max(0, zug - 0.5)) * Math.PI)) + (1 - rein) * -0.2; QT.setFromAxisAngle(X1, kipp);
  const up = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).applyQuaternion(QT), oben = up(0, 1, 0), F = up(-0.5, -0.02, -0.866), P = up(-0.866, 0, 0.5);
  Z.set(0.165, -0.265 - (1 - rein) * 0.3, -0.4); if (aussen) Z.set(0.2, -0.3, -0.36);
  A.set(0.005, -0.085, aussen ? -0.17 : -0.155).addScaledVector(oben, -glas.hoch * 0.97); Z.lerp(A, u); Z.addScaledVector(F, -0.088).addScaledVector(P, -(GRIFF[glas.rezept.glas] ?? 0.05)).addScaledVector(oben, tief);
  m.updateWorldMatrix(true, false); h.knochen('neck_01').getWorldPosition(N); QF.setFromEuler(E.set(aussen ? 0 : IN.pitch, dreh + IN.yaw, 0)); Q.setFromEuler(E.set(aussen ? 0 : IN.pitch * (0.62 + 0.38 * u), dreh + IN.yaw, 0));
  if (aussen) { m.getWorldQuaternion(Q); Q.multiply(QM.setFromAxisAngle(A.set(0, 1, 0), Math.PI)); QF.copy(Q); }      // die Figur blickt nach +z, die Kamera nach −z
  N.add(A.set(0, 0.165, -0.075).applyQuaternion(QF)).add(Z.applyQuaternion(Q)); m.worldToLocal(N); m.getWorldQuaternion(QM).invert().multiply(Q); F.applyQuaternion(QM); P.applyQuaternion(QM);
  hand.p[0] = N.x; hand.p[1] = N.y; hand.p[2] = N.z; F.toArray(hand.f); P.toArray(hand.n); h.nurArme(dt);
}

// ---------- Anzeige ----------
export function trinkZeichnen() {
  const k = randK(), W = view.W, H = view.H; ux.save(); ux.textBaseline = 'middle';
  if (BAR.karte) {      // Getränkekarte
    const zh = 33 * k, b = 372 * k, h = zh * DRINKS.length + 22 * k, x = W * 0.5 + 150 * k, y = H / 2 - h / 2; glasFlaeche(x, y, b, h, 14 * k);
    DRINKS.forEach((d, i) => {
      const yy = y + 11 * k + zh * (i + 0.5), zu = (d.staerke || 0) > 0 && RAUSCH.pegel > RAUSCH_GENUG; if (i === BAR.wahl) { ux.fillStyle = 'rgba(255,255,255,.09)'; ux.beginPath(); (ux as any).roundRect?.(x + 7 * k, yy - zh / 2 + 1, b - 14 * k, zh - 2, 8 * k); ux.fill(); }
      ux.globalAlpha = zu ? 0.35 : 1; tastenkappe(String(i + 1), x + 17 * k, yy, k); ux.textAlign = 'left'; ux.textBaseline = 'middle'; ux.font = `600 ${Math.round(17 * k)}px ${F_MARKE}`; ux.fillStyle = HELL; ux.fillText(d.n, x + 48 * k, yy + 1);
      ux.font = `400 ${Math.round(12.5 * k)}px ${F_TEXT}`; ux.fillStyle = MATT; ux.fillText(d.d, x + 162 * k, yy + 1);
      const n = Math.round(Math.max(0, d.staerke || 0) * 2); for (let p = 0; p < n; p++) { ux.fillStyle = d.oben; ux.beginPath(); ux.arc(x + b - 18 * k - p * 10 * k, yy, 3.2 * k, 0, 6.283); ux.fill(); } ux.globalAlpha = 1;
    });
  } else if (glas && fort < 0) {      // Tastenzeile
    const l: [string, string][] = [['Klick', 'Trinken'], ['X', 'Abstellen']], y = H - (IN.locked ? 40 : 78) * k; const f = `500 ${Math.round(15 * k)}px ${F_TEXT}`; ux.font = f; let b = 26 * k; const w = l.map(([t, s]) => { const a = tastenkappe(t, 0, y, k, false); ux.font = f; const x = a + 8 * k + ux.measureText(s).width; b += x; return x; });
    glasFlaeche(W / 2 - b / 2 - 18 * k, y - 19 * k, b + 36 * k, 38 * k, 19 * k); let x = W / 2 - b / 2; l.forEach(([t, s], i) => { const a = tastenkappe(t, x, y, k); ux.textAlign = 'left'; ux.textBaseline = 'middle'; ux.font = f; ux.fillStyle = HELL; ux.fillText(s, x + a + 8 * k, y + 1); x += w[i] + 26 * k; });
  }
  ux.restore();
}
export const trinkTest = { glas: () => glas, da: () => da, zug: () => zug };
