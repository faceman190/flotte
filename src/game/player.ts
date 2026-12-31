import * as THREE from 'three';
import { triebwerkStellen } from './strahl';
import { ZIELE } from './orte';
import { scene, view } from '../core/engine';
import { keys, mouse, actions, look, steer } from '../core/input';
import { rand, clamp, d3 } from '../core/util';
import { snd, gunSound, sfx, boom } from '../core/audio';
import { buildShipModel, type ShipModel } from '../models/playerShips';
import type { ShipId } from '../data/ships';
import type { Paint } from '../models/gltfShips';
import { ITEMS, ITEM_IDS } from '../data/items';
import { flightMax, P, G, stats, cargoUsed, settings } from './state';
import { world, SECTOR_RADIUS, SECTOR_HEIGHT, decoNear, shatterDeco } from './world';
import { burst, puff, sparks, shieldRipple, followRipples } from './fx';
import { fireBullet, launchRocket } from './combat';
import { SHARED } from './shared';
import { playerBolt, boltStyle, BOLTS } from './bolts';
import { blitz, einschlag, rumpfTreffer, schildKraft } from './kanonen';
import { gearDef } from '../data/gear';
import { radio } from '../ui/radio';
import { updateMining, throwCharge } from './mining';
import { updateSchnellflug, SF, schnellflugHit } from './schnellflug';
import { TESTF } from './testflags';
import { istSegler, seglerSchuss, seglerRakete } from './segler';
import { hilfsduesen, HUB } from './hilfsduesen';
import { turmAuto } from './turm';

// Das Modell des aktiven Schiffs (wird beim Umsteigen ausgetauscht)
export let SHIP: ShipModel = buildShipModel('milan');
let shipKey = 'milan:Orange:proc';
SHIP.g.visible = false;
scene.add(SHIP.g);
export function setShipModel(cls: ShipId, paint: Paint = 'Orange', force = false) {
  const key = `${cls}:${paint}`;
  if (key === shipKey && !force) return;
  scene.remove(SHIP.g);
  SHIP.g.traverse((c: any) => { if (c.isMesh) c.geometry.dispose(); });
  SHIP = buildShipModel(cls, paint);
  shipKey = key;
  SHIP.g.visible = false;
  scene.add(SHIP.g);
}

const _e = new THREE.Euler(0, 0, 0, 'YXZ'), _v = new THREE.Vector3();
// Startpunkte der Raketen in Schiffskoordinaten (Harpyie: Behälter unter den vorderen Flügeln, har-gelenke.json raketen; Mauersegler: Rohre vorn in den Beinhüllen)
const RAKETEN: Partial<Record<string, number[][]>> = { harpyie: [[-6, 0.576, -7.909], [6, 0.576, -7.909]] };
export function fwd() { _e.set(P.pitch, P.yaw, 0); return new THREE.Vector3(0, 0, -1).applyEuler(_e); }
function right() { return new THREE.Vector3(Math.cos(P.yaw), 0, -Math.sin(P.yaw)); }
export const playerTargetable = () => G.mode === 'play' && !G.dead;
// Tarnung (setzt Kapitel 4): Die Ferrox wählen den Spieler nicht als Ziel und verlieren ihn. Treffer und Einsammeln bleiben, wie sie sind.
export const hidden = { on: false };
export const playerVisible = () => playerTargetable() && !hidden.on;
export const hooks = { respawn: () => {} };

export function placePlayer(x: number, y: number, z: number, yaw: number, speed = 0) {
  P.x = x; P.y = y; P.z = z; P.yaw = yaw; P.pitch = 0;
  const f = fwd();
  P.vx = f.x * speed; P.vy = f.y * speed; P.vz = f.z * speed;
  G.camInit = false;
  SHIP.g.visible = true;
}

export function hurtPlayer(d: number) {
  if (!playerTargetable() || TESTF.gott) return;
  G.sinceHit = 0;
  schnellflugHit();
  if (G.cruise) { G.cruise = false; radio('SYSTEM', 'Treffer: Navigationsflug abgebrochen.'); }
  G.shake = Math.min(1.6, G.shake + d * 0.05);
  (SHIP.shield.material as THREE.MeshBasicMaterial).opacity = P.shield > 0 ? 0.07 : 0;   // die ganze Blase nur schwach, die Welle am Einschlag trägt (impactFx)
  const hadShield = P.shield > 0, hullBefore = P.hull, crit = stats().maxHull * 0.3;
  if (P.shield > 0) { const a = Math.min(P.shield, d); P.shield -= a; d -= a; }
  P.hull -= d;
  if (hadShield && P.shield <= 0) sfx('warn_shield', 0.6);                                   // Schild zusammengebrochen
  if (hullBefore >= crit && P.hull < crit && P.hull > 0) sfx('warn_hull', 0.65);              // Hülle unter 30 %
  // Treffer: Schild knistert, blanke Hülle scheppert
  sfx(P.shield > 0 ? 'shield_hit' : 'hull_hit' + Math.floor(Math.random() * 3), P.shield > 0 ? 0.45 : 0.6, 0.9 + Math.random() * 0.2, () => snd(140, 0.12, 'sawtooth', 0.05, -60));
  if (P.hull <= 0) die();
}
// Einschlag eines Feindschusses am eigenen Schiff (seit Alpha 1.40). Mit Schild: Welle über die Blase vom Einschlagpunkt aus, heller Kern und
// der abgelenkte Schuss als Funken in der Abprallrichtung. Ohne Schild: Funken und Glut direkt aus der Hülle.
const _bs = new THREE.Vector3(), _it = new THREE.Vector3(), _in = new THREE.Vector3(), SCHILDBLAU = new THREE.Color(0.35, 0.7, 1);
export function shieldRadius() {
  const g = SHIP.shield.geometry;
  if (!g.boundingSphere) g.computeBoundingSphere();
  SHIP.shield.getWorldScale(_bs);
  return (g.boundingSphere ? g.boundingSphere.radius : stats().radius) * Math.max(_bs.x, _bs.y, _bs.z);
}
export function impactFx(b: { px: number; py: number; pz: number; vx: number; vy: number; vz: number; torp?: boolean }, shield: boolean) {
  let nx = b.px - P.x, ny = b.py - P.y, nz = b.pz - P.z;
  const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
  const big = b.torp ? 2 : 1, fahrt = { x: P.vx, y: P.vy, z: P.vz };
  if (shield) {
    const R = Math.max(stats().radius * 0.8, shieldRadius()), x = P.x + nx * R, y = P.y + ny * R, z = P.z + nz * R;
    shieldRipple(P.x, P.y, P.z, nx, ny, nz, R, big * schildKraft());
    blitz({ x, y, z }, SCHILDBLAU, 3.2 * big, 0.11, fahrt, schildKraft());
    // abgelenkt: Geschwindigkeit an der Blase gespiegelt
    const vl = Math.hypot(b.vx, b.vy, b.vz) || 1, vx = b.vx / vl, vy = b.vy / vl, vz = b.vz / vl, dn = vx * nx + vy * ny + vz * nz;
    const rx = vx - 2 * dn * nx, ry = vy - 2 * dn * ny, rz = vz - 2 * dn * nz;
    sparks(x, y, z, rx, ry, rz, '#d8a8ff', 6 * big, 150, 0.3, 0.3, 0.025, fahrt);
    sparks(x, y, z, nx, ny, nz, '#9fd4ff', 6 * big, 70, 0.35, 0.9, 0.025, fahrt);
  } else {
    rumpfTreffer(SHIP.g, b, _it, _in); einschlag('metall', _it, _in, boltStyle('e'), fahrt, big, true);
  }
}
function die() {
  G.dead = 4;
  P.hull = 0;
  SHIP.g.visible = false;
  burst(P.x, P.y, P.z, '#ffb347', 140, 90, 1.5);
  burst(P.x, P.y, P.z, '#ffffff', 60, 50, 0.8);
  G.shake = 2.5;
  boom(1, 0.75, () => snd(90, 0.8, 'sawtooth', 0.09, -60));
  const lost = cargoUsed();
  for (const k of ITEM_IDS) P.cargo[k] = 0;
  radio('SYSTEM', `Jäger zerstört! Rettungskapsel ausgestoßen.${lost ? ' Fracht verloren.' : ''} Ein neuer Jäger wartet im Heimathafen.`);
}

// Kollision mit einem Großobjekt (Kugelliste relativ zur Objektmitte)
function collideBig(o: { x: number; y: number; z: number; sph: number[][]; R: number }, rad: number) {
  if (d3(P.x, P.y, P.z, o.x, o.y, o.z) > o.R + 30 + rad) return;
  for (const s of o.sph) {
    const cx = o.x + s[0], cy = o.y + s[1], cz = o.z + s[2], dd = d3(P.x, P.y, P.z, cx, cy, cz), m = s[3] + rad;
    if (dd < m && dd > 0) {
      const nx = (P.x - cx) / dd, ny = (P.y - cy) / dd, nz = (P.z - cz) / dd;
      P.x = cx + nx * m; P.y = cy + ny * m; P.z = cz + nz * m;
      const vn = P.vx * nx + P.vy * ny + P.vz * nz;
      if (vn < 0) { P.vx -= 1.5 * vn * nx; P.vy -= 1.5 * vn * ny; P.vz -= 1.5 * vn * nz; if (-vn > 140) hurtPlayer(-vn * 0.04); }
    }
  }
}

const _up = new THREE.Vector3(), _ue = new THREE.Euler();
let boundWarn = 0, fullWarn = 0, chargeHeld = false;
// Bremsen bis zum Stillstand (Spieltest 2026-12-09: „sehr schwierig, den Flieger wirklich zum Stillstand zu bringen“ – zum Scannen und Aussteigen):
// S bremst gegen die tatsächliche Bewegung (nicht nur entlang der Nase) und hält im Stillstand; erst nach 1 s Weiterhalten geht es rückwärts.
export const HALT = { t: 0, rueck: false, steht: false };
const turnWish = { y: 0, p: 0 };   // direkte Lenkung: noch ausstehende Drehung (rad)
export function updatePlayer(dt: number) {
  const st = stats();
  if (G.dead) { updateMining(dt, false); G.dead -= dt; if (G.dead <= 0) { G.dead = 0; hooks.respawn(); } return; }
  // ---- Steuerung ----
  const hw = Math.max(1, view.W / 2), hh = Math.max(1, view.H / 2);
  let mx = view.W > 2 ? (mouse.x - hw) / hw : 0, my = view.H > 2 ? (mouse.y - hh) / hh : 0;
  const dz = 0.05, sh = (v: number) => Math.sign(v) * Math.max(0, Math.abs(v) - dz) / (1 - dz);
  mx = sh(clamp(mx, -1, 1)); my = sh(clamp(my, -1, 1));
  if (look.free) { mx = 0; my = 0; }   // freie Kamera: Maus dreht die Kamera, das Schiff hält Kurs (Pfeiltasten lenken weiter)
  if (keys.ArrowLeft) mx = -1; if (keys.ArrowRight) mx = 1; if (keys.ArrowUp) my = -1; if (keys.ArrowDown) my = 1;
  const direct = settings.steer !== 'zeiger';
  if (direct && !keys.ArrowLeft && !keys.ArrowRight && !keys.ArrowUp && !keys.ArrowDown) { mx = 0; my = 0; }   // direkt: kein Zeiger-Ausschlag
  if (settings.invertY) my = -my;
  const sens = settings.sens * (SF.phase === 'fly' ? 0.3 : G.cruise ? 0.45 : 1);   // im Navigationsflug lenkt das Schiff träge, im Schnellflug noch träger
  const maxYaw = 2.1 * sens * st.turn, maxPitch = 1.6 * sens * st.turn;
  let yawRate = -(mx * 0.5 + mx * Math.abs(mx) * 0.5) * maxYaw, pitchRate = -(my * 0.5 + my * Math.abs(my) * 0.5) * maxPitch;
  if (direct && !look.free) {
    // Direkte Lenkung: Die Mausbewegung wird zu einem Drehwunsch, dem das Schiff mit seiner Wendigkeit folgt (schwere Schiffe holen langsamer auf).
    // Der Wunsch ist begrenzt, damit sich bei einem schnellen Wisch keine ganze Kehrtwende anstaut.
    const k = 0.0021 * settings.sens;
    turnWish.y = clamp(turnWish.y - steer.dx * k, -0.9, 0.9);
    turnWish.p = clamp(turnWish.p - steer.dy * k * (settings.invertY ? -1 : 1), -0.7, 0.7);
    const cy = clamp(turnWish.y * Math.min(1, dt * 14), -maxYaw * dt, maxYaw * dt), cp = clamp(turnWish.p * Math.min(1, dt * 14), -maxPitch * dt, maxPitch * dt);
    turnWish.y -= cy; turnWish.p -= cp;
    yawRate += cy / Math.max(dt, 1e-4); pitchRate += cp / Math.max(dt, 1e-4);
  } else { turnWish.y = turnWish.p = 0; }
  if (SF.auto && SF.phase !== 'off') { yawRate = pitchRate = 0; turnWish.y = turnWish.p = 0; }   // Kurzsprung: der Autopilot lenkt
  steer.dx = steer.dy = 0;
  P.yaw += yawRate * dt;
  P.pitch = clamp(P.pitch + pitchRate * dt, -1.15, 1.15);
  G.rollOff = (G.rollOff || 0) + ((keys.KeyQ ? 1 : 0) - (keys.KeyE && !G.eBusy ? 1 : 0)) * 1.7 * dt;
  G.roll += ((yawRate * 0.42 + (keys.KeyA ? 0.35 : 0) - (keys.KeyD ? 0.35 : 0)) + G.rollOff - G.roll) * Math.min(1, dt * 5);
  const f = fwd(), r = right();
  let th = 0;
  // Flugstufen: Manöverflug fährt zügig an (Jäger: knapp 2 s bis 140 m/s, seit Alpha 1.40; vorher 4,5 s), Navigationsflug baut langsam bis 300 m/s auf
  // Schnellflug/Kurzsprung (schnellflug.ts) übernimmt das Tempo ganz
  if (updateSchnellflug(dt)) th = 1;
  else {
  const vmax = flightMax(), acc = st.acc * (G.cruise ? 0.135 : 0.19);
  if (keys.KeyW) { P.vx += f.x * acc * dt; P.vy += f.y * acc * dt; P.vz += f.z * acc * dt; th = 1; }
  const brk = st.acc * (G.cruise ? 0.135 : 0.115) * 2;   // Bremsen/Rückwärts wie bisher (sonst flöge man rückwärts so schnell wie vorwärts)
  if (keys.KeyS) {
    const sp0 = Math.hypot(P.vx, P.vy, P.vz);
    if (HALT.rueck) { P.vx -= f.x * brk * dt; P.vy -= f.y * brk * dt; P.vz -= f.z * brk * dt; }
    else if (sp0 > 0.6) { const k = Math.max(0, sp0 - brk * 1.3 * dt) / sp0; P.vx *= k; P.vy *= k; P.vz *= k; HALT.t = 0; }
    else { P.vx = P.vy = P.vz = 0; HALT.t += dt; if (HALT.t > 1) HALT.rueck = true; }
  } else { HALT.t = 0; HALT.rueck = false; }
  const sx = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0);
  if (sx) { P.vx += r.x * sx * acc * 1.2 * dt; P.vz += r.z * sx * acc * 1.2 * dt; }
  const sv = (keys.Space ? 1 : 0) - (keys.ControlLeft || keys.ControlRight || keys.KeyX ? 1 : 0);
  if (sv) { _up.set(0, 1, 0).applyEuler(_ue.set(P.pitch, P.yaw, G.roll, 'YXZ')); P.vx += _up.x * sv * acc * 1.2 * dt; P.vy += _up.y * sv * acc * 1.2 * dt; P.vz += _up.z * sv * acc * 1.2 * dt; }
  // ohne Schub rollt das Schiff aus (verliert gut 20 % je Sekunde; vorher halbierte sich das Tempo jede Sekunde), S bremst kräftig
  const drag = Math.pow(th || sx || sv ? (G.cruise ? 0.9 : 0.75) : keys.KeyS ? 0.25 : 0.78, dt);
  P.vx *= drag; P.vy *= drag; P.vz *= drag;
  // ohne jede Eingabe: Restfahrt unter 3 m/s läuft rasch ganz aus, statt minutenlang zu kriechen
  if (!th && !sx && !sv && !keys.KeyS) { const s0 = Math.hypot(P.vx, P.vy, P.vz); if (s0 < 3) { const k = s0 < 0.25 ? 0 : Math.pow(0.03, dt); P.vx *= k; P.vy *= k; P.vz *= k; } }
  const sp = Math.hypot(P.vx, P.vy, P.vz);
  HALT.steht = sp < 0.25;
  // über der Grenze (z. B. nach dem Zurückschalten aus dem Navigationsflug) weich abbremsen statt hart kappen
  if (sp > vmax) { const k = Math.max(vmax / sp, Math.pow(0.35, dt)); P.vx *= k; P.vy *= k; P.vz *= k; }
  }
  P.x += P.vx * dt; P.y += P.vy * dt; P.z += P.vz * dt;
  G.thrust += (th - G.thrust) * Math.min(1, dt * 6);
  // Hub- und Steuerdüsen (Kranich): Drehwunsch und Schieben aus den Eingaben, Bodennähe auf Planeten (hilfsduesen.ts)
  hilfsduesen(SHIP.g, P.cls, dt, yawRate, pitchRate, G.roll, { sx: (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0), sv: (keys.Space ? 1 : 0) - (keys.ControlLeft || keys.ControlRight || keys.KeyX ? 1 : 0), brems: keys.KeyS ? 1 : 0 },
    world.surface && world.ground ? P.y - st.radius * 0.6 - world.ground(P.x, P.z) : Infinity, SHIP.glows[0]);
  // ---- Sektorgrenze bzw. Boden und Rand auf Planeten ----
  const hd = world.surface ? 0 : Math.hypot(P.x, P.z);
  if (world.surface && world.ground) {
    const g = world.ground(P.x, P.z) + st.radius * 0.6;
    if (P.y < g) { if (P.vy < -70) hurtPlayer(-P.vy * 0.08); P.y = g; P.vy = Math.max(0, P.vy); }
    const lim = world.surface.limit;
    if (Math.abs(P.x) > lim) P.vx -= Math.sign(P.x) * 900 * dt;
    if (Math.abs(P.z) > lim) P.vz -= Math.sign(P.z) * 900 * dt;
    if ((Math.abs(P.x) > lim || Math.abs(P.z) > lim) && boundWarn <= 0) { radio('SYSTEM', 'Ende des kartierten Gebiets. Steig auf, um in den Orbit zurückzukehren.'); boundWarn = 10; }
  }
  boundWarn -= dt;
  if (hd > SECTOR_RADIUS) {
    P.vx -= P.x / hd * 900 * dt; P.vz -= P.z / hd * 900 * dt;
    if (boundWarn <= 0) { radio('SYSTEM', 'Sektorgrenze erreicht. Andere Sektoren erreichst du über die Sprungtore.'); boundWarn = 10; }
  }
  if (!world.surface && Math.abs(P.y) > SECTOR_HEIGHT) P.vy -= Math.sign(P.y) * 900 * dt;
  // ---- Kollisionen ----
  for (const s of world.stations) collideBig(s, st.radius);
  for (const s of world.traffic) collideBig(s, st.radius);
  for (const s of world.solids) collideBig(s, st.radius);
  for (const a of world.asteroids) {
    const dd = d3(a.x, a.y, a.z, P.x, P.y, P.z), m = a.r + st.radius;
    if (dd < m && dd > 0) {
      const nx = (P.x - a.x) / dd, ny = (P.y - a.y) / dd, nz = (P.z - a.z) / dd;
      P.x = a.x + nx * m; P.y = a.y + ny * m; P.z = a.z + nz * m;
      const vn = (P.vx - a.vx) * nx + (P.vy - a.vy) * ny + (P.vz - a.vz) * nz;
      if (vn < 0) {
        P.vx -= 1.6 * vn * nx; P.vy -= 1.6 * vn * ny; P.vz -= 1.6 * vn * nz;
        a.vx += vn * nx * 0.2; a.vy += vn * ny * 0.2; a.vz += vn * nz * 0.2;
        if (-vn > 120) hurtPlayer(-vn * 0.05);
      }
    }
  }
  // Kulisse der Felder: Geröll zerplatzt am Rumpf (bremst nur leicht), feste Brocken prallen ab wie Asteroiden
  if (world.deco.length) for (const d of decoNear(P.x, P.y, P.z, st.radius + 24)) {
    const dd = d3(d.x, d.y, d.z, P.x, P.y, P.z), m = d.r + st.radius * (d.solid ? 1 : 0.7);
    if (dd >= m || dd <= 0) continue;
    const nx = (P.x - d.x) / dd, ny = (P.y - d.y) / dd, nz = (P.z - d.z) / dd, vn = P.vx * nx + P.vy * ny + P.vz * nz;
    if (d.solid) {
      P.x = d.x + nx * m; P.y = d.y + ny * m; P.z = d.z + nz * m;
      if (vn < 0) { P.vx -= 1.6 * vn * nx; P.vy -= 1.6 * vn * ny; P.vz -= 1.6 * vn * nz; if (-vn > 120) hurtPlayer(-vn * 0.05); }
    } else {
      shatterDeco(d);
      if (vn < 0) { P.vx -= 0.12 * vn * nx; P.vy -= 0.12 * vn * ny; P.vz -= 0.12 * vn * nz; G.shake = Math.min(1.6, G.shake + 0.12); }
      snd(150 + Math.random() * 60, 0.09, 'triangle', 0.035, -90);
    }
  }
  // (Die orange Abgasspur aus Rauchwölkchen ist entfallen: Die Triebwerke zeigen nur noch den kurzen blauen Strahl.)
  // ---- Zielerfassung ----
  let best = 0.965;
  const hadLock = G.lockT;
  G.lockT = null;
  for (const e of world.enemies) {
    _v.set(e.x - P.x, e.y - P.y, e.z - P.z);
    const d = _v.length();
    if (d > 1400) continue;
    _v.divideScalar(d);
    const c = _v.dot(f);
    if (c > best) { best = c; G.lockT = e; }
  }
  for (const z of ZIELE) {                                              // Übungsziele lassen sich ebenso erfassen (Akademie)
    if (!z.alive) continue;
    _v.set(z.x - P.x, z.y - P.y, z.z - P.z);
    const d = _v.length();
    if (d > 1400) continue;
    _v.divideScalar(d);
    const c = _v.dot(f);
    if (c > best) { best = c; G.lockT = z; }
  }
  if (G.lockT && G.lockT !== hadLock) sfx('lock_tone', 0.5);   // neues Ziel erfasst
  turmAuto(dt, P.tool === 'guns' && mouse.down);      // Rückenturm: aufgeschaltet auf das erfasste Ziel (turm.ts)
  // ---- Kanonen ----
  G.cool -= dt;
  fullWarn -= dt;
  const trig = mouse.down;
  updateMining(dt, trig);
  if (P.tool === 'charge' && trig && !chargeHeld) throwCharge();
  chargeHeld = trig;
  if (P.tool === 'guns' && mouse.down && G.cool <= 0) {
    if (P.ammo <= 0) {
      if (fullWarn <= 0) { radio('SYSTEM', 'Munition leer! An einer Station nachladen.'); fullWarn = 5; }
    } else {
      G.cool = st.rate;
      // Laserbolzen nach Stärke der Kanonen oder nach Waffenmodul (bolts.ts)
      const bolt = playerBolt(st.dmg, st.cls as any, gearDef(P.shipGear?.waffe || '')?.bolt), bs = BOLTS[bolt];
      const dir = f.clone(), lk = G.lockT;
      if (lk) {
        const d = d3(lk.x, lk.y, lk.z, P.x, P.y, P.z), t = d / (1400 * (bs.speed || 1));   // Zielhilfe mit dem Tempo des Geschosses
        _v.set(lk.x + lk.vx * t - P.x, lk.y + lk.vy * t - P.y, lk.z + lk.vz * t - P.z).normalize();
        if (_v.dot(f) > 0.985) dir.copy(_v);
      }
      _e.set(P.pitch, P.yaw, G.roll);
      G.gunSide ^= 1;
      const s = G.gunSide ? 1 : -1, pts: number[][] = SHIP.gunPts.map(q => [q[0] * s, q[1], q[2]]);
      if (P.up.guns >= 2) for (const q of SHIP.extraGunPts) pts.push([q[0] * s, q[1], q[2]]);
      if (istSegler(P.cls)) seglerSchuss(s);      // Rücklauf des Rohrs, Spulen leuchten auf
      // Mündungsfeuer an jeder feuernden Kanone: fireBullet (kanonen.ts)
      for (const g of pts) {
        _v.set(g[0], g[1], g[2]).applyEuler(_e);
        const gx = P.x + _v.x, gy = P.y + _v.y, gz = P.z + _v.z;
        const b = fireBullet(world.bullets, gx, gy, gz, dir.x + rand(-0.006, 0.006), dir.y + rand(-0.006, 0.006), dir.z + rand(-0.006, 0.006), 1400 * (bs.speed || 1), 0.75 / (bs.speed || 1), st.dmg, 'p', { bolt, mv: [P.vx, P.vy, P.vz], eigen: true });   // schnellere Geschosse fliegen gleich weit
        b.vx += P.vx * 0.5; b.vy += P.vy * 0.5; b.vz += P.vz * 0.5;
        if (SHARED.online && SHARED.pshots.length < 60) SHARED.pshots.push([Math.round(gx * 10) / 10, Math.round(gy * 10) / 10, Math.round(gz * 10) / 10, Math.round(b.vx), Math.round(b.vy), Math.round(b.vz), b.life, bolt]);   // für die Mitspieler
      }
      P.ammo--;
      if (!gunSound(1, bs.pitch)) snd(150, 0.05, 'square', 0.02, -60);
    }
  }
  // ---- Rakete ----
  if (actions.rocket) {
    actions.rocket = false;
    if (!st.maxRockets) radio('SYSTEM', `Die ${st.cls.n} hat keine Raketenwerfer.`);
    else if (P.rockets <= 0) radio('SYSTEM', 'Keine Raketen mehr.');
    else if (!G.lockT) radio('SYSTEM', 'Kein Ziel erfasst. Ferrox ins Fadenkreuz nehmen.');
    else if (istSegler(P.cls)) { P.rockets--; seglerRakete(G.lockT, P.rockets); snd(140, 0.18, 'triangle', 0.05, -80); }      // Schwarmrakete: startet, sobald die Hüllnase offen ist
    else {
      sfx('rocket_fire', 0.7); P.rockets--;
      _e.set(P.pitch, P.yaw, G.roll);
      const rp = RAKETEN[P.cls];      // Schiffe mit Raketenbehältern starten sichtbar aus ihnen
      if (rp) { const q = rp[world.rockets.length % rp.length]; _v.set(q[0], q[1], q[2]).applyEuler(_e); } else _v.set(world.rockets.length % 2 ? 3.6 : -3.6, -0.6, 0).applyEuler(_e);
      launchRocket(P.x + _v.x, P.y + _v.y, P.z + _v.z, P.vx + f.x * 150, P.vy + f.y * 150, P.vz + f.z * 150, G.lockT);
    }
  }
  G.sinceHit += dt;
  if (G.sinceHit > 3) P.shield = Math.min(st.maxShield, P.shield + st.maxShield / 5 * dt);
  guardState();
}

// Sicherheitsnetz: ungültige Zahlen (NaN) nie weiterrechnen, sondern auf den letzten gültigen Zustand zurück
let good = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 }, warned = false;
function guardState() {
  const ok = [P.x, P.y, P.z, P.yaw, P.pitch, P.vx, P.vy, P.vz, G.roll].every(Number.isFinite);
  if (ok) { good = { x: P.x, y: P.y, z: P.z, yaw: P.yaw, pitch: P.pitch }; return; }
  if (!warned) { console.warn("Ungültiger Flugzustand zurückgesetzt", { ...P, cargo: undefined }); warned = true; }
  Object.assign(P, good); P.vx = P.vy = P.vz = 0; G.roll = 0;
}

// Beute einsammeln (Traktorstrahl)
export function updatePickups(dt: number) {
  const st = stats();
  for (let i = world.pickups.length - 1; i >= 0; i--) {
    const p = world.pickups[i];
    p.life -= dt;
    const dr = Math.pow(0.3, dt);
    p.vx *= dr; p.vy *= dr; p.vz *= dr;
    const d = d3(p.x, p.y, p.z, P.x, P.y, P.z), room = cargoUsed() + p.amt <= st.cargo, alive = playerTargetable();
    if (alive && d < st.magnet && room) {
      const f = 900 * (1 - d / st.magnet) + 250;
      p.vx += (P.x - p.x) / d * f * dt; p.vy += (P.y - p.y) / d * f * dt; p.vz += (P.z - p.z) / d * f * dt;
    }
    p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
    p.mesh.position.set(p.x, p.y, p.z);
    p.mesh.rotation.y += dt * 3; p.mesh.rotation.x += dt * 1.3;
    p.mesh.visible = !(p.life < 8 && Math.sin(p.life * 12) > 0);
    let gone = p.life <= 0;
    if (alive && d < 6 + st.radius) {
      if (room) { P.cargo[p.k] += p.amt; sfx('pickup', 0.4, 1, () => snd(1000, 0.05, 'sine', 0.03, 300)); gone = true; }
      else if (fullWarn <= 0) { radio('SYSTEM', `Frachtraum voll! ${ITEMS[p.k].n} kann nicht geladen werden. An einer Station verkaufen.`); fullWarn = 5; }
    }
    if (gone) { world.pickups.splice(i, 1); p.mesh.parent?.remove(p.mesh); }
  }
}

export function nearDock() {
  if (G.dead) return null;
  // Die ersten 6 s nach dem Ablegen kein Andocken (seit 2026-12-01): Der Startpunkt liegt in der Andockzone, die Leiste bot sofort wieder
  // „E · Andocken“ an, und wer E drückte, landete wieder (neuling-lauf.md Nr. 15)
  if (G.time >= G.abgelegt && G.time - G.abgelegt < 6) return null;
  for (const s of world.stations) if (d3(P.x, P.y, P.z, s.dock.x, s.dock.y, s.dock.z) < 84 + stats().radius) return s;
  return null;
}
export function gateHit() {
  if (G.dead) return null;
  for (const g of world.gates) if (d3(P.x, P.y, P.z, g.x, g.y, g.z) < 62) return g;
  return null;
}

// Modell an den Spielerzustand anpassen
export function syncShip() {
  SHIP.g.position.set(P.x, P.y, P.z);
  SHIP.g.rotation.set(P.pitch, P.yaw, G.roll);
  SHIP.extraGuns.visible = P.up.guns >= 2;
  // Triebwerke: Glühpunkt und Düsenstrahl wachsen mit dem Schub (strahl.ts); beim Schweben tragen die gekippten Gondeln des Steinbeißers mit
  SHIP.glows.forEach(g => triebwerkStellen(g, Math.max(G.thrust, P.cls === 'steinbeisser' ? HUB.k * 0.6 : 0), G.cruise, !!world.surface, true));
  followRipples(P.x, P.y, P.z);
  const sm = SHIP.shield.material as THREE.MeshBasicMaterial;
  sm.opacity = Math.max(0, sm.opacity - 0.016 * 1.5);
}
