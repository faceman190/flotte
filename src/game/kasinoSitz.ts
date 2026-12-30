import * as THREE from 'three';
import { IN } from './interior';
import { G } from './state';
import { mouse, look } from '../core/input';
import { view, ux } from '../core/engine';
import { clamp } from '../core/util';
import { KA, kasinoPflege, wunsch } from './kasino';
import { lebenOffen, lebenZu } from './kasinoLeben';
import { glasFlaeche, glasZeile, tastenkappe, randK, F_MARKE, F_TEXT, HELL } from '../ui/footHud';
import { trinkWeg } from './trinken';
import { zoomFov } from './haltezoom';
import { modelleLaden, modelleDa } from './kasinoModelle';
import { ichSitzAus } from './ichSitz';

// =====================================================================================
// Am Tisch sitzen (docs/kasino.md, seit 30.12.2026): kein Fenster mehr, man sieht den Tisch mit eigenen Augen und legt die Marken selbst.
//  - Das Spiel bleibt im Laufmodus (G.mode 'walk'), SITZ.an schaltet Laufen und Ansprechen ab. Kamera, Maus und Tasten gehören dem Platz.
//  - Je Tisch ein Spiel (kasinoKarten.ts, kasinoGrosse.ts): Es baut seine Dinge in feld auf. Raum von feld: Tischmitte, +x wie im Bauplan,
//    +y nach oben, +z zu den Gästen (Bauplan −y), Meter.
//  - Entschieden wird alles auf dem Server; hier liegt nur, was er gemeldet hat.
// =====================================================================================
export interface Schild { p: THREE.Vector3; t: string; art?: 'gut' | 'schlecht' | 'leise'; gross?: number }
export interface Strahl { o: THREE.Vector3; d: THREE.Vector3 }
export interface Spiel {
  feld: THREE.Group;
  /** Auge und erster Blickpunkt im Raum von feld */
  auge: THREE.Vector3; blick: THREE.Vector3; fov: number;
  /** gewünschter Stuhl (−1: keiner) */
  platz: number;
  /** steht am Tisch, statt zu sitzen */
  steht?: boolean;
  /** auge und blick dürfen sich im Spiel weich bewegen */
  sanft?: boolean;
  /** kein Zielpunkt im Bild (die Kugel rollt) */
  blind?: boolean;
  /** Mausrad: +1 zu sich, −1 von sich weg */
  rad?(d: number): void;
  tick(dt: number, s: Strahl): void;
  klick(): void; rechts(): void;
  /** true: Taste verbraucht */
  taste(code: string): boolean;
  schilder(): Schild[];
  /** Tastenzeile unten: [Taste, Wirkung] */
  zeile(): [string, string][];
  aus(): void;
}
export const SITZ = { an: false, tisch: '', u: 0 };
/** Bauanleitungen der Tische, je Kennung t1 … t3, r1, a3; null: Tisch steht noch nicht */
export const spiele: Record<string, (id: string) => Spiel | null> = {};
let S: Spiel | null = null, warte = '', warteT = 0, zurueck = { x: 0, z: 0, yaw: 0, pitch: 0 }, basis = 0, gefragt = 0, pflegeT = 0, meldung = { t: '', bis: 0 }, unten = false, rechts = false, ausU = -1, sperre = 0;
const jetzt = () => performance.now() / 1000;

export function hinsetzen(id: string): boolean {
  if (SITZ.an || G.mode !== 'walk' || warte) return false;
  warte = id; warteT = jetzt(); void modelleLaden(); return true;
}
function setzen(id: string) {
  const s = spiele[id]?.(id); if (!s) return false;
  trinkWeg(); S = s; SITZ.an = true; SITZ.tisch = id; SITZ.u = 0; ausU = -1; zurueck = { x: IN.x, z: IN.z, yaw: IN.yaw, pitch: IN.pitch }; unten = rechts = true; sperre = jetzt() + 0.5; gefragt = jetzt();
  kasinoPflege(); lebenOffen(id === 'r1' ? 'ka_roul' : id === 'a3' ? 'ka_blatt' : 'ka_tisch', id); wunsch({ a: 'stand' }); wunsch({ a: 'sitz', id, ...(s.platz >= 0 ? { p: s.platz } : {}) }); augeAlt.set(9, 9, 9);
  return true;
}
export function aufstehen() {
  if (!SITZ.an || ausU >= 0) return; ausU = SITZ.u; wunsch({ a: 'auf' }); lebenZu(); S?.aus(); ichSitzAus();
}
/** sofort weg (Deck verlassen, neu gebaut) */
export function sitzWeg() { warte = ''; if (!SITZ.an) return; if (ausU < 0) { wunsch({ a: 'auf' }); lebenZu(); S?.aus(); ichSitzAus(); } S?.feld.removeFromParent(); S = null; SITZ.an = false; SITZ.tisch = ''; KA.tisch = null; }
export const melde = (t: string, s = 3.2) => { meldung = { t, bis: jetzt() + s }; };
/** Meldungen des Servers, solange man sitzt */
export const sitzText = (t: string) => { if (!SITZ.an) return false; melde(t); return true; };
/** wo der Spieler gerade steht, im Raum von o */
export const ichOrt = (o: THREE.Object3D) => { const p = new THREE.Vector3(IN.x, 0, IN.z); if (raum) { raum.updateWorldMatrix(true, false); raum.localToWorld(p); } o.updateWorldMatrix(true, false); return o.worldToLocal(p); };

// ---------- je Bild ----------
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _d = new THREE.Vector3(), strahl: Strahl = { o: new THREE.Vector3(), d: new THREE.Vector3() }, _m = new THREE.Matrix4();
const weich = (x: number) => { x = clamp(x, 0, 1); return x * x * x * (x * (x * 6 - 15) + 10); };
const augeAlt = new THREE.Vector3();
let raum: THREE.Object3D | null = null, zielYaw = 0, zielPitch = 0, pitchAlt = 0;
/** vor der Kamera: Blick begrenzen, Spiel weiterführen. r = Gruppe des Innenraums */
export function sitzTick(dt: number, r: THREE.Object3D, cam: THREE.PerspectiveCamera) {
  raum = r;
  if (warte && ((modelleDa() && setzen(warte)) || jetzt() - warteT > 10)) warte = '';
  if (!S || !SITZ.an) return;
  S.feld.updateWorldMatrix(true, false);
  if (!augeAlt.equals(S.auge)) { augeAlt.copy(S.auge); const fest = SITZ.u >= 1;      // Blickrichtung zum Tisch in der Zählung des Innenraums
    r.updateWorldMatrix(true, false); _a.copy(S.auge); _b.copy(S.blick); S.feld.localToWorld(_a); S.feld.localToWorld(_b); r.worldToLocal(_a); r.worldToLocal(_b); _d.subVectors(_b, _a).normalize();
    zielYaw = Math.atan2(-_d.x, -_d.z); zielPitch = Math.asin(_d.y); const vonY = fest && S.sanft ? basis : IN.yaw, w = Math.atan2(Math.sin(zielYaw - vonY), Math.cos(zielYaw - vonY)), altP = pitchAlt; basis = vonY + w; pitchAlt = zielPitch;
    if (fest && S.sanft) { const k = Math.exp(-dt * 3.5); IN.yaw = basis + (IN.yaw - vonY) * k; IN.pitch = zielPitch + (IN.pitch - altP) * k; } else if (fest) { IN.yaw = basis; IN.pitch = zielPitch; }      // sanft: Der Blick geht mit, eigenes Umschauen klingt dabei aus
  }
  if (ausU >= 0) {
    SITZ.u = Math.max(0, SITZ.u - dt / 0.6);
    if (SITZ.u <= 0) { S.feld.removeFromParent(); S = null; SITZ.an = false; SITZ.tisch = ''; KA.tisch = null; IN.x = zurueck.x; IN.z = zurueck.z; }
    return;
  }
  const vor = SITZ.u; SITZ.u = Math.min(1, SITZ.u + dt / 0.9);
  if (vor < 1) { const k = weich(SITZ.u), k0 = weich(vor), a = (k - k0) / Math.max(1e-4, 1 - k0); IN.yaw += (basis - IN.yaw) * a; IN.pitch += (zielPitch - IN.pitch) * a; }
  IN.yaw = clamp(IN.yaw, basis - 1.5, basis + 1.5); IN.pitch = clamp(IN.pitch, -1.25, 0.55);
  if ((pflegeT -= dt) <= 0) {      // Verbindung weg oder wieder da: am selben Tisch neu hinsetzen. Kein Stand: nachfragen
    pflegeT = 0.25; const id = SITZ.tisch, neu = kasinoPflege(), sitzt = id === 'r1' ? KA.ro?.plaetze.some(p => p.ich && !p.weg) : id === 'a3' ? KA.a3?.plaetze.some(p => p.ich && !p.weg) : KA.tisch?.id === id;
    if (neu || ((!KA.stand || !sitzt) && jetzt() - gefragt > 1.5)) { gefragt = jetzt(); wunsch({ a: 'stand' }); wunsch({ a: 'sitz', id, ...(S.platz >= 0 ? { p: S.platz } : {}) }); }
  }
  // Blickstrahl: Mitte des Bildes, ohne gefangene Maus der Zeiger
  const nx = IN.locked ? 0 : mouse.x / view.W * 2 - 1, ny = IN.locked ? 0 : 1 - mouse.y / view.H * 2;
  cam.updateMatrixWorld(); strahl.o.setFromMatrixPosition(cam.matrixWorld); strahl.d.set(nx, ny, 0.5).unproject(cam).sub(strahl.o); _m.copy(S.feld.matrixWorld).invert(); strahl.o.applyMatrix4(_m); strahl.d.transformDirection(_m);
  S.tick(dt, strahl);
  const frei = SITZ.u > 0.8 && jetzt() > sperre && G.mode === 'walk'; if (look.wheel && frei) S.rad?.(look.wheel > 0 ? 1 : -1);
  if (mouse.down && !unten && frei) S.klick(); if (mouse.right && !rechts && frei) S.rechts(); unten = mouse.down; rechts = mouse.right; look.wheel = 0;
}
/** Kamera im Sitzen; false: normale Laufkamera */
export function sitzKamera(cam: THREE.PerspectiveCamera, r: THREE.Object3D, steh: THREE.Vector3): boolean {
  if (!SITZ.an || !S) return false;
  const k = weich(SITZ.u); S.feld.updateWorldMatrix(true, false); _a.copy(S.auge);
  // Der Kopf geht beim Umschauen ein wenig mit: nach vorn, wenn man auf den Tisch schaut
  const neig = clamp((-IN.pitch - 0.45) * 0.16, -0.03, 0.09) * k; S.feld.localToWorld(_a); cam.position.lerpVectors(steh, _a, k); cam.position.y -= Math.sin(k * Math.PI) * 0.02;
  cam.rotation.order = 'YXZ'; cam.rotation.set(IN.pitch, r.rotation.y + IN.yaw, 0); _d.set(0, 0, -1).applyQuaternion(cam.quaternion); _d.y *= 0.25; cam.position.addScaledVector(_d, neig);
  const f = zoomFov(72 + (S.fov - 72) * k); if (Math.abs(cam.fov - f) > 0.02) { cam.fov = f; cam.updateProjectionMatrix(); } return true;
}
/** Tasten im Sitzen; true: verbraucht */
export function sitzTaste(code: string): boolean {
  if (!SITZ.an) return false;
  if (code === 'Escape' || code === 'KeyE') { aufstehen(); return true; }
  if (S && ausU < 0 && SITZ.u > 0.8 && S.taste(code)) return true;
  return !['Enter', 'NumpadEnter', 'KeyM', 'KeyB', 'KeyI', 'F1', 'F2'].includes(code);      // Funk, Karte, Übersicht und Fotomodus gehen auch hier
}
/** Maus wurde freigegeben: Esc am Tisch heißt aufstehen, ein Fensterwechsel nicht */
export function sitzLos(): boolean { if (!SITZ.an) return false; if (document.hasFocus()) aufstehen(); return true; }

// ---------- Trefferprüfung ----------
/** kürzester Abstand des Strahls zu einer senkrechten Säule (Fuß p, Höhe h); 9 = dahinter */
export function abstandSaeule(s: Strahl, x: number, y: number, z: number, h: number) {
  const best = { d: 9 }; for (let i = 0; i <= 4; i++) { const yy = y + h * i / 4; _a.set(x - s.o.x, yy - s.o.y, z - s.o.z); const t = _a.dot(s.d); if (t < 0) continue; _b.copy(s.d).multiplyScalar(t).sub(_a); best.d = Math.min(best.d, _b.length()); } return best.d;
}
/** Schnitt mit der waagerechten Ebene in Höhe y */
export function ebene(s: Strahl, y: number, out: THREE.Vector3): boolean { if (s.d.y > -0.02) return false; out.copy(s.d).multiplyScalar((y - s.o.y) / s.d.y).add(s.o); return true; }

// ---------- Anzeige ----------
const FARBE = { gut: '#ffe2a3', schlecht: 'rgba(233,196,190,.92)', leise: 'rgba(226,214,196,.78)', '': HELL } as Record<string, string>;
/** kleine Zahlen an Karten und Marken, unten eine Tastenzeile. cam: aktuelle Kamera */
export function sitzZeichnen(cam: THREE.Camera) {
  if (!S || SITZ.u < 0.55 || ausU >= 0) return; const k = randK(), W = view.W, H = view.H, a = clamp((SITZ.u - 0.55) / 0.4, 0, 1);
  ux.save(); ux.textAlign = 'center'; ux.textBaseline = 'middle';
  for (const s of S.schilder()) {
    S.feld.localToWorld(_a.copy(s.p)).project(cam); if (_a.z > 1 || Math.abs(_a.x) > 1.1 || Math.abs(_a.y) > 1.1) continue;
    const x = (_a.x + 1) / 2 * W, y = (1 - _a.y) / 2 * H, f = Math.round((s.gross || 17) * k); ux.font = `600 ${f}px ${F_MARKE}`; const w = ux.measureText(s.t).width + 16 * k, h = f + 9 * k;
    ux.globalAlpha = a * (s.art === 'leise' ? 0.8 : 1); glasFlaeche(x - w / 2, y - h / 2, w, h, h / 2); ux.font = `600 ${f}px ${F_MARKE}`; ux.fillStyle = FARBE[s.art || '']; ux.fillText(s.t, x, y + 1);
  }
  // Fadenpunkt
  ux.globalAlpha = S.blind ? 0 : a; ux.fillStyle = 'rgba(255,255,255,.8)'; ux.beginPath(); ux.arc(IN.locked ? W / 2 : mouse.x, IN.locked ? H / 2 : mouse.y, IN.locked ? 2.3 : 4, 0, 6.283); ux.fill();
  const l = S.zeile(), y = H - 40 * k; let b = 0; ux.font = `500 ${Math.round(15 * k)}px ${F_TEXT}`;
  const breit = l.map(([t, w]) => { const kap = t ? tastenkappe(t, 0, y, k, false) : 0; ux.font = `500 ${Math.round(15 * k)}px ${F_TEXT}`; const x = kap + (kap ? 8 * k : 0) + ux.measureText(w).width; b += x; return x; }); b += (l.length - 1) * 26 * k;
  if (l.length) { glasFlaeche(W / 2 - b / 2 - 18 * k, y - 19 * k, b + 36 * k, 38 * k, 19 * k); let x = W / 2 - b / 2; ux.textAlign = 'left'; l.forEach(([t, w], i) => { let xx = x; if (t) xx += tastenkappe(t, x, y, k) + 8 * k; ux.textAlign = 'left'; ux.textBaseline = 'middle'; ux.font = `500 ${Math.round(15 * k)}px ${F_TEXT}`; ux.fillStyle = HELL; ux.fillText(w, xx, y + 1); x += breit[i] + 26 * k; }); }
  ux.restore();
  if (jetzt() < meldung.bis) { ux.globalAlpha = Math.min(1, (meldung.bis - jetzt()) * 2); glasZeile(W / 2, y - 92 * k, meldung.t, k, '', { groesse: 15 }); ux.globalAlpha = 1; }
}
/** für Tests (scripts/kasinotest.js) */
export const sitzTest = { S: () => S, klick: () => S?.klick(), rechts: () => S?.rechts() };
