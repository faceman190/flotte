// Fotomodus (seit 2026-12-14, für Pressebilder und Spieler): Das Spiel steht still (Pause), alle Anzeigen sind weg,
// eine freie Kamera fliegt durch die eingefrorene Szene. Enter speichert ein Bild in 3840 × 2160.
// Steuerung: Klick fängt die Maus (umsehen), W A S D fliegen, R/F hoch/runter, Q/E neigen, Umschalt schneller,
// Mausrad Brennweite, G Drittelraster, H Hilfe aus, Esc oder F2 zurück ins Spiel.
import * as THREE from 'three';
import { camera, gl, renderFoto } from '../core/engine';
import { keys, steer, look } from '../core/input';

export const FOTO = { an: false, yaw: 0, pitch: 0, roll: 0, fov: 60, raster: false, hilfe: true, tempo: 6, busy: false };
const pos = new THREE.Vector3();
const eul = new THREE.Euler(0, 0, 0, 'YXZ');
let bar: HTMLDivElement | null = null, rasterEl: HTMLDivElement | null = null;

function ui() {
  if (bar) return;
  const st = document.createElement('style');
  st.textContent = `
body.foto > *:not(#gl):not(#fotoBar):not(#fotoRaster):not(#fotoBlitz){visibility:hidden!important}
#fotoBar{position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:60;display:none;gap:18px;align-items:center;
 padding:9px 18px;border-radius:10px;background:rgba(8,14,20,.62);backdrop-filter:blur(6px);border:1px solid rgba(140,200,230,.25);
 font:600 14px/1.2 Rajdhani,sans-serif;letter-spacing:.04em;color:#d7e9f2;white-space:nowrap}
body.foto #fotoBar{display:flex}
#fotoBar b{color:#7fd3f5;font-weight:700}
#fotoBar .t{color:#9fb6c2;font-family:'Share Tech Mono',monospace;font-size:13px}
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
  bar.classList.toggle('weg', !FOTO.hilfe);
  bar.innerHTML = msg ? `<span>${msg}</span>` :
    `<span><b>FOTOMODUS</b></span><span>Klick: umsehen</span><span>W A S D · R F: fliegen</span><span>Q E: neigen</span>` +
    `<span>Mausrad: Brennweite <span class="t">${Math.round(FOTO.fov)}°</span></span><span>G: Raster</span><span>H: Hilfe</span>` +
    `<span><b>Enter</b>: Bild speichern</span><span>Esc: zurück</span>`;
}

/** Fotomodus starten: Kamera übernimmt die aktuelle Spielkamera. innen = zu Fuß oder in Räumen (langsamer). */
export function fotoStart(innen: boolean) {
  ui();
  FOTO.an = true;
  pos.copy(camera.position);
  eul.setFromQuaternion(camera.quaternion, 'YXZ');
  FOTO.yaw = eul.y; FOTO.pitch = eul.x; FOTO.roll = 0; FOTO.fov = camera.fov;
  FOTO.tempo = innen ? 4 : 40;
  look.wheel = 0;
  document.body.classList.add('foto');
  rasterEl!.classList.toggle('an', FOTO.raster);
  hilfeZeigen();
}

export function fotoEnde() {
  if (!FOTO.an) return;
  FOTO.an = false;
  document.body.classList.remove('foto');
  if (document.pointerLockElement === gl) document.exitPointerLock();
  steer.dx = steer.dy = 0; look.dx = look.dy = 0; look.wheel = 0;
}

// Maus: nur bei eingefangenem Zeiger drehen (input.ts sammelt die Bewegung in steer)
gl.addEventListener('mousedown', () => { if (FOTO.an && document.pointerLockElement !== gl) gl.requestPointerLock(); });

/** Jedes Bild nach der Spielkamera aufrufen: setzt die Fotokamera. */
export function fotoKamera(dt: number) {
  if (!FOTO.an) return;
  // umsehen
  const k = 0.0022 * (FOTO.fov / 60);
  FOTO.yaw -= steer.dx * k; FOTO.pitch -= steer.dy * k;
  steer.dx = steer.dy = 0;
  FOTO.pitch = Math.max(-1.55, Math.min(1.55, FOTO.pitch));
  if (keys.KeyQ) FOTO.roll += dt * 0.6;
  if (keys.KeyE) FOTO.roll -= dt * 0.6;
  if (look.wheel) { FOTO.fov = Math.max(12, Math.min(100, FOTO.fov * Math.pow(1.08, look.wheel))); look.wheel = 0; hilfeZeigen(); }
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

/** Tasten im Fotomodus. true = Taste verbraucht. */
export function fotoTaste(code: string, zurueck: () => void): boolean {
  if (!FOTO.an) return false;
  if (code === 'Escape' || code === 'F2') { zurueck(); return true; }
  if (code === 'KeyG') { FOTO.raster = !FOTO.raster; rasterEl?.classList.toggle('an', FOTO.raster); }
  else if (code === 'KeyH') { FOTO.hilfe = !FOTO.hilfe; hilfeZeigen(); }
  else if (code === 'Enter' || code === 'NumpadEnter') fotoSpeichern();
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
  } finally { FOTO.busy = false; }
}
