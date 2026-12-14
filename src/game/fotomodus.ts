// Fotomodus (seit 2026-12-14, für Pressebilder, Trailer und Spieler): Das Spiel steht still (Pause), alle Anzeigen sind weg,
// eine freie Kamera fliegt durch die eingefrorene Szene. Enter speichert ein Bild in 3840 × 2160.
// Steuerung: Klick fängt die Maus (umsehen), W A S D fliegen, R/F hoch/runter, Q/E neigen, Umschalt schneller,
// Mausrad Brennweite, G Drittelraster, H Hilfe aus, Esc oder F2 zurück ins Spiel.
//
// Kamerafahrt (seit 2026-12-14, für Videoaufnahmen mit OBS): P setzt einen Kamerapunkt, Rück löscht den letzten, C alle.
// Leertaste spielt die Fahrt ab: weich durch alle Punkte (Catmull-Rom auf Lage, Blickrichtung, Oben und Brennweite),
// gleichmäßiges Tempo, sanftes Anfahren und Abbremsen. + / − ändern die Dauer.
//  - B: Bezug Welt oder Schiff. Am Schiff hängen die Punkte am eigenen Schiff und fahren mit, wenn es sich bewegt.
//  - L: Welt läuft beim Abspielen. Dann geht das Spiel weiter und bekommt Tasten und Maus zurück (man kann selbst fliegen,
//       während die Kamera ihre Fahrt macht); Esc beendet die Fahrt, F2 den Fotomodus.
// Während der Fahrt sind Hilfeleiste und Bahnlinie aus, damit die Aufnahme sauber bleibt.
import * as THREE from 'three';
import { camera, gl, scene, renderFoto } from '../core/engine';
import { sperre, releaseAll } from '../core/input';
import { SHIP } from './player';

type Punkt = { p: THREE.Vector3; f: THREE.Vector3; u: THREE.Vector3; fov: number };
export const FOTO = {
  an: false, yaw: 0, pitch: 0, roll: 0, fov: 60, raster: false, hilfe: true, tempo: 6, busy: false,
  punkte: [] as Punkt[], bezug: 'welt' as 'welt' | 'schiff', dauer: 10, welt: false, fahrt: false, t: 0,
};
const pos = new THREE.Vector3();
const eul = new THREE.Euler(0, 0, 0, 'YXZ');
let bar: HTMLDivElement | null = null, rasterEl: HTMLDivElement | null = null;
let weltHook: ((an: boolean) => void) | null = null;      // main.ts: Spiel weiterlaufen lassen bzw. wieder anhalten

function ui() {
  if (bar) return;
  const st = document.createElement('style');
  st.textContent = `
body.foto > *:not(#gl):not(#fotoBar):not(#fotoRaster):not(#fotoBlitz){visibility:hidden!important}
#fotoBar{position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:60;display:none;gap:16px;align-items:center;flex-wrap:wrap;justify-content:center;
 max-width:calc(100vw - 40px);padding:9px 18px;border-radius:10px;background:rgba(8,14,20,.62);backdrop-filter:blur(6px);border:1px solid rgba(140,200,230,.25);
 font:600 14px/1.35 Rajdhani,sans-serif;letter-spacing:.04em;color:#d7e9f2;white-space:nowrap}
body.foto #fotoBar{display:flex}
#fotoBar b{color:#7fd3f5;font-weight:700}
#fotoBar .t{color:#9fb6c2;font-family:'Share Tech Mono',monospace;font-size:13px}
#fotoBar .z{flex-basis:100%;height:0}
#fotoBar.weg{display:none!important}
#fotoRaster{position:fixed;inset:0;z-index:59;pointer-events:none;display:none;
 background:
  linear-gradient(90deg,transparent calc(33.333% - .5px),rgba(255,255,255,.28) calc(33.333% - .5px),rgba(255,255,255,.28) calc(33.333% + .5px),transparent calc(33.333% + .5px),
   transparent calc(66.666% - .5px),rgba(255,255,255,.28) calc(66.666% - .5px),rgba(255,255,255,.28) calc(66.666% + .5px),transparent calc(66.666% + .5px)),
  linear-gradient(0deg,transparent calc(33.333% - .5px),rgba(255,255,255,.28) calc(33.333% - .5px),rgba(255,255,255,.28) calc(33.333% + .5px),transparent calc(33.333% + .5px),
   transparent calc(66.666% - .5px),rgba(255,255,255,.28) calc(66.666% - .5px),rgba(255,255,255,.28) calc(66.666% + .5px),transparent calc(66.666% + .5px))}
body.foto #fotoRaster.an{display:block}
#fotoBlitz{position:fixed;inset:0;z-index:61;background:#fff;opacity:0;pointer-events:none;transition:opacity .35s}`;
  document.head.appendChild(st);
  bar = document.createElement('div'); bar.id = 'fotoBar'; document.body.appendChild(bar);
  rasterEl = document.createElement('div'); rasterEl.id = 'fotoRaster'; document.body.appendChild(rasterEl);
  const bl = document.createElement('div'); bl.id = 'fotoBlitz'; document.body.appendChild(bl);
}

function hilfeZeigen(msg?: string) {
  if (!bar) return;
  bar.classList.toggle('weg', !FOTO.hilfe || FOTO.fahrt);
  const n = FOTO.punkte.length;
  bar.innerHTML = msg ? `<span>${msg}</span>` :
    `<span><b>FOTOMODUS</b></span><span>Klick: umsehen</span><span>W A S D · R F: fliegen</span><span>Q E: neigen</span>` +
    `<span>Mausrad: Brennweite <span class="t">${Math.round(FOTO.fov)}°</span></span><span>G: Raster</span><span>H: Hilfe</span>` +
    `<span><b>Enter</b>: Bild speichern</span><span>Esc: zurück</span><i class="z"></i>` +
    `<span><b>KAMERAFAHRT</b></span><span>P: Punkt setzen <span class="t">${n}</span></span><span>Rück / C: letzten / alle löschen</span>` +
    `<span>+ −: Dauer <span class="t">${FOTO.dauer} s</span></span><span>B: Bezug <span class="t">${FOTO.bezug === 'schiff' ? 'Schiff' : 'Welt'}</span></span>` +
    `<span>L: Welt beim Abspielen <span class="t">${FOTO.welt ? 'läuft' : 'steht'}</span></span>` +
    `<span><b>Leertaste</b>: ${n >= 2 ? 'abspielen' : 'abspielen (ab 2 Punkten)'}</span>`;
}

/** main.ts gibt hier an, wie das Spiel während einer Fahrt weiterläuft (true) und wieder anhält (false). */
export function fotoWeltHook(h: (an: boolean) => void) { weltHook = h; }

/** Fotomodus starten: Kamera übernimmt die aktuelle Spielkamera. innen = zu Fuß oder in Räumen (langsamer). */
export function fotoStart(innen: boolean) {
  ui();
  FOTO.an = true; FOTO.fahrt = false;
  kameraUebernehmen();
  FOTO.roll = 0;
  FOTO.tempo = innen ? 4 : 40;
  releaseAll(); sperre.an = true; sperre.dx = sperre.dy = sperre.wheel = 0;
  document.body.classList.add('foto');
  rasterEl!.classList.toggle('an', FOTO.raster);
  bahnZeigen();
  hilfeZeigen();
}

export function fotoEnde() {
  if (!FOTO.an) return;
  if (FOTO.fahrt) fahrtStopp(false);
  FOTO.an = false;
  sperre.an = false; releaseAll();
  document.body.classList.remove('foto');
  if (document.pointerLockElement === gl) document.exitPointerLock();
  sperre.dx = sperre.dy = sperre.wheel = 0;
  if (bahn) bahn.visible = false;
}

function kameraUebernehmen() {
  pos.copy(camera.position);
  eul.setFromQuaternion(camera.quaternion, 'YXZ');
  FOTO.yaw = eul.y; FOTO.pitch = eul.x; FOTO.roll = eul.z; FOTO.fov = camera.fov;
}

// Maus: Klick fängt den Zeiger (danach dreht die Bewegung die Kamera; input.ts sammelt sie in sperre)
gl.addEventListener('mousedown', () => { if (FOTO.an && sperre.an && document.pointerLockElement !== gl) gl.requestPointerLock(); });

// ---------- Kamerafahrt ----------
const _m = new THREE.Matrix4(), _mi = new THREE.Matrix4(), _q = new THREE.Quaternion();
function schiffMatrix(): THREE.Matrix4 | null {
  const g = SHIP.g as THREE.Object3D | undefined;
  if (!g || !g.parent) return null;
  g.updateWorldMatrix(true, false);
  return _m.copy(g.matrixWorld);
}
// Punkte liegen im Bezugssystem (Welt oder Schiff); für Anzeige und Fahrt in Weltlage umrechnen
function inWelt(k: Punkt): Punkt {
  const m = FOTO.bezug === 'schiff' ? schiffMatrix() : null;
  if (!m) return k;
  const r = _q.setFromRotationMatrix(m);
  return { p: k.p.clone().applyMatrix4(m), f: k.f.clone().applyQuaternion(r), u: k.u.clone().applyQuaternion(r), fov: k.fov };
}

function punktSetzen() {
  const f = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion), u = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
  const k: Punkt = { p: camera.position.clone(), f, u, fov: FOTO.fov };
  const m = FOTO.bezug === 'schiff' ? schiffMatrix() : null;
  if (FOTO.bezug === 'schiff' && !m) { hilfeZeigen('Kein Schiff in der Nähe: Bezug bleibt die Welt'); FOTO.bezug = 'welt'; setTimeout(() => FOTO.an && hilfeZeigen(), 2000); }
  if (m) {
    _mi.copy(m).invert(); const r = _q.setFromRotationMatrix(m).invert();
    k.p.applyMatrix4(_mi); k.f.applyQuaternion(r); k.u.applyQuaternion(r);
  }
  FOTO.punkte.push(k);
  bahnZeigen(); hilfeZeigen();
}

// Bahnlinie im Bearbeiten: zeigt, wo die Kamera entlangfährt (nicht im gespeicherten Bild, nicht während der Fahrt)
let bahn: THREE.Group | null = null;
function bahnZeigen() {
  if (!bahn) { bahn = new THREE.Group(); bahn.name = 'fotoBahn'; scene.add(bahn); }
  for (const c of [...bahn.children]) { bahn.remove(c); (c as any).geometry?.dispose(); (c as any).material?.dispose(); }
  const w = FOTO.punkte.map(inWelt);
  bahn.visible = FOTO.an && !FOTO.fahrt && w.length > 0;
  if (!w.length) return;
  const mat = new THREE.LineBasicMaterial({ color: 0x7fd3f5, transparent: true, opacity: 0.85, depthTest: false });
  if (w.length >= 2) {
    const kurve = new THREE.CatmullRomCurve3(w.map(k => k.p), false, 'centripetal');
    bahn.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(kurve.getSpacedPoints(Math.max(32, w.length * 24))), mat));
  }
  const pm = new THREE.PointsMaterial({ color: 0xffb347, size: 7, sizeAttenuation: false, depthTest: false });
  bahn.add(new THREE.Points(new THREE.BufferGeometry().setFromPoints(w.map(k => k.p)), pm));
  for (const k of w) bahn.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([k.p, k.p.clone().addScaledVector(k.f, Math.max(1.5, FOTO.tempo * 0.4))]), mat));
  for (const c of bahn.children) c.renderOrder = 999;
}

let kurven: { p: THREE.CatmullRomCurve3; f: THREE.CatmullRomCurve3; u: THREE.CatmullRomCurve3; fov: THREE.CatmullRomCurve3 } | null = null;
function kurvenBauen() {
  // im Bezugssystem (Schiff: lokal), umgerechnet wird je Bild – so fährt die Kamera mit, wenn das Schiff fliegt
  const P = FOTO.punkte, c = (v: THREE.Vector3[]) => new THREE.CatmullRomCurve3(v, false, 'centripetal');
  kurven = { p: c(P.map(k => k.p)), f: c(P.map(k => k.f)), u: c(P.map(k => k.u)), fov: c(P.map(k => new THREE.Vector3(k.fov, 0, 0))) };
}

function fahrtStart() {
  if (FOTO.punkte.length < 2) { hilfeZeigen('Erst mindestens zwei Punkte setzen (P)'); setTimeout(() => FOTO.an && hilfeZeigen(), 2000); return; }
  kurvenBauen();
  FOTO.fahrt = true; FOTO.t = 0;
  if (bahn) bahn.visible = false;
  hilfeZeigen();
  if (FOTO.welt) { sperre.an = false; releaseAll(); weltHook?.(true); }      // Spiel läuft weiter und bekommt Tasten und Maus
}

function fahrtStopp(neuEinlesen = true) {
  if (!FOTO.fahrt) return;
  FOTO.fahrt = false;
  if (FOTO.welt) { releaseAll(); sperre.an = true; sperre.dx = sperre.dy = sperre.wheel = 0; weltHook?.(false); }
  if (neuEinlesen) { kameraUebernehmen(); bahnZeigen(); hilfeZeigen(); }
}

const _p = new THREE.Vector3(), _f = new THREE.Vector3(), _u = new THREE.Vector3(), _v = new THREE.Vector3(), _r = new THREE.Vector3(), _bm = new THREE.Matrix4();
function fahrtBild(dt: number) {
  if (!kurven) return;
  FOTO.t = Math.min(FOTO.dauer, FOTO.t + dt);
  const x = FOTO.t / FOTO.dauer, s = x * x * (3 - 2 * x);      // sanft anfahren und abbremsen
  const t = kurven.p.getUtoTmapping(s, 0);                       // gleichmäßiges Tempo entlang der Bahn
  kurven.p.getPoint(t, _p); kurven.f.getPoint(t, _f).normalize(); kurven.u.getPoint(t, _u);
  const fov = kurven.fov.getPoint(t, _v).x;
  const m = FOTO.bezug === 'schiff' ? schiffMatrix() : null;
  if (m) { const r = _q.setFromRotationMatrix(m); _p.applyMatrix4(m); _f.applyQuaternion(r); _u.applyQuaternion(r); }
  _r.crossVectors(_f, _u).normalize(); _u.crossVectors(_r, _f).normalize();
  _bm.makeBasis(_r, _u, _f.clone().negate());
  camera.position.copy(_p);
  camera.quaternion.setFromRotationMatrix(_bm);
  if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
  // am Ende stehen bleiben (bis Esc), damit die Aufnahme einen ruhigen Schluss hat
}

/** Jedes Bild nach der Spielkamera aufrufen: setzt die Fotokamera. */
export function fotoKamera(dt: number) {
  if (!FOTO.an) return;
  if (FOTO.fahrt) { fahrtBild(dt); return; }
  const keys = sperre.keys;
  // umsehen
  const k = 0.0022 * (FOTO.fov / 60);
  FOTO.yaw -= sperre.dx * k; FOTO.pitch -= sperre.dy * k;
  sperre.dx = sperre.dy = 0;
  FOTO.pitch = Math.max(-1.55, Math.min(1.55, FOTO.pitch));
  if (keys.KeyQ) FOTO.roll += dt * 0.6;
  if (keys.KeyE) FOTO.roll -= dt * 0.6;
  if (sperre.wheel) { FOTO.fov = Math.max(12, Math.min(100, FOTO.fov * Math.pow(1.08, sperre.wheel))); sperre.wheel = 0; hilfeZeigen(); }
  eul.set(FOTO.pitch, FOTO.yaw, FOTO.roll, 'YXZ');
  // fliegen (in Blickrichtung)
  const v = FOTO.tempo * (keys.ShiftLeft || keys.ShiftRight ? 10 : 1) * dt;
  const f = new THREE.Vector3(0, 0, -1).applyEuler(eul), r = new THREE.Vector3(1, 0, 0).applyEuler(eul);
  if (keys.KeyW) pos.addScaledVector(f, v);
  if (keys.KeyS) pos.addScaledVector(f, -v);
  if (keys.KeyD) pos.addScaledVector(r, v);
  if (keys.KeyA) pos.addScaledVector(r, -v);
  if (keys.KeyR) pos.y += v;
  if (keys.KeyF) pos.y -= v;
  camera.position.copy(pos);
  camera.quaternion.setFromEuler(eul);
  if (Math.abs(camera.fov - FOTO.fov) > 0.01) { camera.fov = FOTO.fov; camera.updateProjectionMatrix(); }
}

/** Kamera gezielt setzen (Werkzeug für Pressebilder): von (x,y,z) auf (tx,ty,tz) schauen. */
export function fotoBlick(x: number, y: number, z: number, tx: number, ty: number, tz: number, fov?: number, roll = 0) {
  pos.set(x, y, z);
  const d = new THREE.Vector3(tx - x, ty - y, tz - z).normalize();
  FOTO.yaw = Math.atan2(-d.x, -d.z); FOTO.pitch = Math.asin(Math.max(-1, Math.min(1, d.y))); FOTO.roll = roll;
  if (fov) FOTO.fov = fov;
}

/** Tasten im Fotomodus. true = Taste verbraucht (das Spiel bekommt sie nicht). */
export function fotoTaste(code: string, zurueck: () => void): boolean {
  if (!FOTO.an) return false;
  if (code === 'F2') { zurueck(); return true; }
  if (FOTO.fahrt) {
    if (code === 'Escape' || (!FOTO.welt && code === 'Space')) { fahrtStopp(); return true; }
    return !FOTO.welt;      // Welt läuft: alle übrigen Tasten gehören dem Spiel (selbst fliegen während der Fahrt)
  }
  if (code === 'Escape') { zurueck(); return true; }
  if (code === 'KeyG') { FOTO.raster = !FOTO.raster; rasterEl?.classList.toggle('an', FOTO.raster); }
  else if (code === 'KeyH') { FOTO.hilfe = !FOTO.hilfe; hilfeZeigen(); }
  else if (code === 'Enter' || code === 'NumpadEnter') fotoSpeichern();
  else if (code === 'KeyP') punktSetzen();
  else if (code === 'Backspace') { FOTO.punkte.pop(); bahnZeigen(); hilfeZeigen(); }
  else if (code === 'KeyC') { FOTO.punkte.length = 0; bahnZeigen(); hilfeZeigen(); }
  else if (code === 'Equal' || code === 'NumpadAdd' || code === 'BracketRight') { FOTO.dauer = Math.min(120, FOTO.dauer + (FOTO.dauer >= 20 ? 5 : 1)); hilfeZeigen(); }
  else if (code === 'Minus' || code === 'NumpadSubtract' || code === 'Slash') { FOTO.dauer = Math.max(2, FOTO.dauer - (FOTO.dauer > 20 ? 5 : 1)); hilfeZeigen(); }
  else if (code === 'KeyB') {
    // Bezug wechseln: Punkte behalten ihre Lage in der Welt (umrechnen), damit die Bahn nicht springt
    const w = FOTO.punkte.map(inWelt);
    FOTO.bezug = FOTO.bezug === 'welt' ? 'schiff' : 'welt';
    if (FOTO.bezug === 'schiff' && !schiffMatrix()) FOTO.bezug = 'welt';
    const m = FOTO.bezug === 'schiff' ? schiffMatrix() : null;
    FOTO.punkte = w.map(k => {
      if (!m) return k;
      _mi.copy(m).invert(); const r = _q.setFromRotationMatrix(m).invert();
      return { p: k.p.clone().applyMatrix4(_mi), f: k.f.clone().applyQuaternion(r), u: k.u.clone().applyQuaternion(r), fov: k.fov };
    });
    bahnZeigen(); hilfeZeigen();
  }
  else if (code === 'KeyL') { FOTO.welt = !FOTO.welt; hilfeZeigen(); }
  else if (code === 'Space') fahrtStart();
  return true;      // alle anderen Tasten gehören der Kamera (W A S D …), nicht dem Spiel
}

function zeitstempel() {
  const d = new Date(), z = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}_${z(d.getHours())}-${z(d.getMinutes())}-${z(d.getSeconds())}`;
}

/** Bild in 3840 × 2160 rendern und herunterladen. Gibt das PNG auch zurück (Werkzeuge für Pressebilder). */
export async function fotoSpeichern(w = 3840, h = 2160, laden = true): Promise<Blob | null> {
  if (FOTO.busy) return null;
  FOTO.busy = true;
  const bv = bahn?.visible ?? false;
  if (bahn) bahn.visible = false;      // Bahnlinie gehört nicht ins Bild
  try {
    const b = await renderFoto(w, h);
    if (b && laden) {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(b); a.download = `letzte-crew_${zeitstempel()}.png`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      const bl = document.getElementById('fotoBlitz');
      if (bl) { bl.style.transition = 'none'; bl.style.opacity = '.55'; requestAnimationFrame(() => { bl.style.transition = 'opacity .35s'; bl.style.opacity = '0'; }); }
      hilfeZeigen(`Bild gespeichert: ${w} × ${h} (Downloads)`);
      setTimeout(() => FOTO.an && hilfeZeigen(), 2200);
    }
    return b;
  } finally { FOTO.busy = false; if (bahn) bahn.visible = bv; }
}
