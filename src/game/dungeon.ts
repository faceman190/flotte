import { HW, HW_NEU } from '../data/handwaffen';
import { schritt } from './schritte';
import { updateLehnen, lehnKopf, lehnPunkt, lehnKamera, lehnFigur } from './lehnen';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { scene, camera, ambient, rim, sun, view, ux, gl, overlay, BODY_LAYER, bodyOnly } from '../core/engine';
import { keys, mouse, releaseAll } from '../core/input';
import { clamp, rng, hashStr } from '../core/util';
import { snd, sfx, shotSfx, gunShot, loopVol, type GunKind } from '../core/audio';
import { hwSchussTon } from './hwTon';
import { ngMuzzle, ngVmFlash } from './ngfx';
import { shotTrail, shotPending, shotFlush, impact, vmShell, makeBolt, orientBolt, droneFire, boltHit, droneDeath, updateFootFx, clearFootFx, SHELL_PORT } from './footfx';
import { texMat, std } from '../core/textures';
import { P, G, settings, saveGame } from './state';
import { world } from './world';
import { burst, flash, clearParticles, particleSize } from './fx';
import { GEAR_IDS, RARITY, beuteTopf, gearDef } from '../data/gear';
import { addItem, canAdd, gearStat, gearFactor } from './inventory';
import { SECTOR } from '../data/galaxy';
import { PLANETS, PTYPE } from '../data/planets';
import { preloadMineAlt, mineAltReady, mineAltLoading, altPart, altBox, altSurface } from './mineAlt';
import { rockSet, rockMaterial, kitPart, hasMineKit, LID_HINGE, buildDrone, buildViewModel, viewModelId, poseViewModel, type DroneVis, type ViewModel } from './mineArt';
import { droneBark } from './barks';
import { kitMaterials } from '../models/kit';
import { onCoop, coopSend, coopNow, pack, CoopGroup, coopNet } from './coop';
import { bauKoerper, koerperWeg } from './koerper';
import { zielMaus } from './zielblick';
import { haltezoom, zoomFov } from './haltezoom';
import { gunReady, gunFired, gunUpdate, GUN, AIM, aimUpdate, aimFov, aimShake, aimK, gunSpread, gunFalloff, camShake, hurtSound, noteKill, whiz, ZIEL, zielStrahl, zielWeite, spreadDir, kickView, reloadBild, gunWert } from './footgun';
import { drawFootRing, drawPrompt, drawFootCross } from '../ui/footHud';
import { throwGrenade, updateGrenades } from './granate';
import { fireLauncher, updateLauncher, launcherShot, type GwEnv } from './granatwerfer';
import { noteToss, bodyView, fpBody } from './avatar';
import { noteFoot } from './avatar';
import { VIEW, STANCE, ACT, flinch, noteShot, readNetFlags, footPace, footBrake, footAccel, setIntent, makeAvatar, driveAvatar, avatarMuzzle, tpCamPos, resetTpCam, newRemoteFig, driveRemote, dropRemote, gearFromNet, figGear, type Avatar, type RemoteFig } from './avatar';
import { TESTF } from './testflags';

// =====================================================================================
// Dungeons auf Planeten: verlassene Minen als Labyrinth.
//  - Eingänge stehen fest auf der Oberfläche (je Sektor aus einem Zufallswert), man erreicht sie mit dem Rover.
//  - Das Innere ist ein Kachelraster (0 Fels, 1 Boden, 2 Tor): Irrgarten mit Schleifen, unregelmäßigen Kavernen, einem Schalter,
//    einem verschlossenen Tresorraum mit Wächterkern und der großen Kiste. Wände, Boden und Decke sind ein verformtes Felsnetz.
//  - Zu Fuß in der Ego-Ansicht (Modus 'dungeon'): Laufen mit Kachelkollision, Schießen mit der angelegten Waffe, Lebenspunkte,
//    Wächterdrohnen, Kisten mit Beute, Karte, die sich beim Erkunden aufdeckt.
// Der Dungeon liegt weit unter der Welt (y = -60000), damit von der Oberfläche nichts ins Bild ragt.
// =====================================================================================
const EYE = () => (STANCE.crouch ? 1.08 : 1.62);                       // Augenhöhe (geduckt tiefer)
const TS = 3.2, BASE = new THREE.Vector3(0, -60000, 0);
type Vec2 = [number, number];
// kind 'wrack': Schiffswrack statt Bergwerk (Metallgänge, Notlicht, Ferrit-Bewuchs; betreten aus dem All, zurück ins Schiff).
// kind 'archiv': Anlage der Erbauer (Kapitel 4): gebaut wie das Wrack, kaltes Licht, betreten von der Oberfläche und dorthin zurück.
// kind 'schiff': bewohntes Schiff (Kapitel 5, die „Anna“): Gänge wie im Wrack, aber ohne Ferrit, ohne Wächter, Fallen und Kisten. Statt der
// Notstromschalter zieht man Sicherungen; hinter dem Schott liegt das Ziel. Betreten aus dem All, zurück ins Schiff.
// note: eine Zeile oben in der Mitte (z. B. eine laufende Frist), solange sie Text liefert.
// goal: ein Gegenstand der Geschichte auf der Brücke (im Tresorraum), bergbar, sobald der Wächterkern zerstört ist.
interface Entrance { id: string; x: number; y: number; z: number; yaw: number; size: number; name: string; kind?: 'wrack' | 'archiv' | 'schiff'; danger?: number; note?: () => string; goal?: { label: string; got: () => boolean; take: () => void } }
export type DungeonEntrance = Entrance;
interface Crate { tx: number; tz: number; g: THREE.Group; lid: THREE.Object3D; open: boolean; big: boolean; idx: number; a: number; med?: boolean }
interface Foe { id: number; nx?: number; nz?: number; x: number; z: number; y: number; hp: number; max: number; g: THREE.Group; eye: THREE.MeshBasicMaterial; boss: boolean; cool: number; aim: number; alert: boolean; tx: number; tz: number; ph: number; hit: number; vis?: DroneVis | null; atk?: number; lh?: number; km?: boolean }   // lh: Kennung des letzten Schützen (0 = ich), km: der Gastgeber meldet den Abschuss als meinen
interface Bolt { m: THREE.Object3D; x: number; y: number; z: number; vx: number; vy: number; vz: number; life: number; dmg: number; col: string; big: boolean }

export const DUN = {
  active: false, e: null as Entrance | null,
  W: 0, H: 0, t: new Uint8Array(0), ceil: new Float32Array(0), seen: new Uint8Array(0), dist: new Int16Array(0),
  x: 0, z: 0, yaw: 0, pitch: 0, bob: 0, walked: 0, vx: 0, vz: 0, locked: false,
  hp: 100, maxHp: 100, hurt: 0, dead: 0, cool: 0, kick: 0, flash: 0,
  crates: [] as Crate[], foes: [] as Foe[], bolts: [] as Bolt[], adern: [] as { idx: number; x: number; z: number; g: THREE.Group; ore: string; done: boolean }[],
  door: null as null | { tx: number; tz: number; open: boolean; k: number; g: THREE.Group; ax: boolean },
  sw: null as null | { tx: number; tz: number; on: boolean; scr: THREE.MeshBasicMaterial },
  sws: [] as { tx: number; tz: number; on: boolean; scr: THREE.MeshBasicMaterial; g: THREE.Group }[],   // alle Schalter (das Tor öffnet, wenn alle umgelegt sind)
  traps: [] as { tx: number; tz: number; kind: 'gas' | 'strom'; ph: number; off: number; on: boolean; g: THREE.Group; glow: THREE.MeshBasicMaterial; light: THREE.PointLight }[],
  exit: [1, 1] as Vec2, prompt: '', act: null as null | (() => void),
  goal: null as null | { tx: number; tz: number; g: THREE.Group },
  msg: [] as { t: string; c: string; life: number }[], danger: 1, kills: 0, left: 0,
};
let ENTR: Entrance[] = [];
export const stollenEingaenge = (): readonly Entrance[] => ENTR;      // für den Sensormast des Wiesel (wiesel.ts)
const WR = () => DUN.e?.kind === 'wrack' || DUN.e?.kind === 'schiff';
const SH = () => DUN.e?.kind === 'schiff';
const AR = () => DUN.e?.kind === 'archiv';
let group: THREE.Group | null = null, lamps: THREE.Vector3[] = [], pool: THREE.PointLight[] = [], head: THREE.SpotLight | null = null, gun: THREE.Group | null = null;
let tracer: THREE.Line | null = null, tracerT = 0, lampT = 0, pathT = 0, stepT = 0, grabT = 0;
let shotsN = 0, vmShotsN = 0;
let vm: ViewModel | null = null, mflash: THREE.PointLight | null = null, WALL_R = 0.42;     // Waffe im Bild (eigene Ebene), Mündungslicht in der Welt, Abstand zur Wand
let bodyLamp: THREE.PointLight | null = null, bodyFlash: THREE.PointLight | null = null;      // Licht nur für den eigenen Körper in der Ich-Sicht
const sway = { x: 0, y: 0, yaw: 0, pitch: 0 };
let me: Avatar | null = null;                                              // eigene Figur (Außensicht, src/game/avatar.ts)
let fpOn = false;                                                          // Ich-Sicht zeigt gerade den ganzen Körper (avatar.ts fpBody)
export { VIEW };
// Mitspieler in derselben Mine (Netz: Eingang, Lage, Blick). Koop (src/game/coop.ts): der Gastgeber steuert die Wächter,
// Schalter, Tor und Kisten gelten für alle, aus jeder Kiste bekommt jeder seinen eigenen Fund.
const mates = new Map<number, RemoteFig>();
let coT = 0, coEv: (string | number)[][] = [], coSynced = 0;
const grp = new CoopGroup();
const amHost = (ids: Iterable<number>) => grp.amHost(ids);
export function syncMinePilots(list: { id: number; name: string; e: string; x: number; z: number; yaw: number; g?: string[] | null }[], dt: number) {
  if (!DUN.active || !group || !DUN.e) { if (mates.size) { for (const f of mates.values()) dropRemote(f); mates.clear(); } return; }
  const seen = new Set<number>();
  for (const o of list) {
    if (o.e !== DUN.e.id) continue;
    seen.add(o.id);
    const isNew = !mates.has(o.id);
    const f = mates.get(o.id) || newRemoteFig(); mates.set(o.id, f);
    if (isNew) sendFull();
    const ng = gearFromNet(o.g); f.gear = ng.gear; f.wid = ng.wid; f.tracht = ng.tracht; readNetFlags(f, o.g?.[4]); f.tx = o.x; f.ty = 0; f.tz = o.z; f.yaw = o.yaw;
    driveRemote(group, f, dt);
  }
  for (const [id, f] of mates) if (!seen.has(id)) { dropRemote(f); mates.delete(id); grp.since.delete(id); }
}
let chunks: { x: number; z: number; meshes: THREE.Object3D[] }[] = [];      // Felsbereiche (4 × 4 Kacheln), nach Wegstrecke ein- und ausgeblendet
const saved = { amb: 0, sun: 0, rim: 0, fogC: 0, fogD: 0, near: 0.5, far: 30000 };
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ');

// ---------- Raster ----------
const I = (x: number, z: number) => z * DUN.W + x;
const inb = (x: number, z: number) => x >= 0 && z >= 0 && x < DUN.W && z < DUN.H;
const tile = (x: number, z: number) => (inb(x, z) ? DUN.t[I(x, z)] : 0);
const solidT = (x: number, z: number) => { const v = tile(x, z); return v === 0 || (v === 2 && !(DUN.door && DUN.door.open && DUN.door.k > 0.9)); };
const solidAt = (wx: number, wz: number) => solidT(Math.round(wx / TS), Math.round(wz / TS));
const free = (wx: number, wz: number, r = WALL_R) => !solidAt(wx - r, wz - r) && !solidAt(wx + r, wz - r) && !solidAt(wx - r, wz + r) && !solidAt(wx + r, wz + r);
// freie Sicht zwischen zwei Punkten (Schritte von 0,4 m)
function los(ax: number, az: number, bx: number, bz: number) {
  const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / 0.4);
  for (let i = 1; i < n; i++) if (solidAt(ax + (bx - ax) * i / n, az + (bz - az) * i / n)) return false;
  return true;
}
// Abstand jeder Kachel zum Spieler in Schritten (Wegfindung der Wächter)
function flood(sx: number, sz: number, out: Int16Array, door = false, more: Vec2[] = []) {
  out.fill(-1); const q = [I(sx, sz)]; out[q[0]] = 0;
  for (const [mx, mz] of more) if (inb(mx, mz) && out[I(mx, mz)] < 0) { out[I(mx, mz)] = 0; q.push(I(mx, mz)); }
  for (let h = 0; h < q.length; h++) {
    const c = q[h], x = c % DUN.W, z = (c - x) / DUN.W;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as Vec2[]) {
      const nx = x + dx, nz = z + dz; if (!inb(nx, nz)) continue;
      const v = DUN.t[I(nx, nz)]; if (v === 0 || (v === 2 && !door && !(DUN.door && DUN.door.open))) continue;
      if (out[I(nx, nz)] < 0) { out[I(nx, nz)] = out[c] + 1; q.push(I(nx, nz)); }
    }
  }
}

// ---------- Erzeugung: Irrgarten, Schleifen, Kavernen, Tresor ----------
interface Plan { start: Vec2; vault: Vec2; door: Vec2; doorAx: boolean; sw: Vec2; sws: Vec2[]; traps: Vec2[]; crates: Vec2[]; foes: Vec2[]; lampsAt: Vec2[] }
function generate(seed: number, n: number): Plan {
  const R = rng(seed), W = 2 * n + 1, H = 2 * n + 1;
  DUN.W = W; DUN.H = H; DUN.t = new Uint8Array(W * H); DUN.ceil = new Float32Array(W * H).fill(3.0); DUN.seen = new Uint8Array(W * H); DUN.dist = new Int16Array(W * H);
  const t = DUN.t, vis = new Uint8Array(n * n), prot = new Uint8Array(W * H);
  // Tresor: 2 × 2 Zellen in der Ecke, die dem Eingang gegenüberliegt; der Irrgarten läuft darum herum
  const vcx = n - 2 - Math.floor(R.next() * 2), vcz = n - 2 - Math.floor(R.next() * Math.max(1, n - 4));
  for (let cz = vcz; cz < vcz + 2; cz++) for (let cx = vcx; cx < vcx + 2; cx++) vis[cz * n + cx] = 1;
  for (let z = 2 * vcz + 1; z <= 2 * vcz + 3; z++) for (let x = 2 * vcx + 1; x <= 2 * vcx + 3; x++) { t[z * W + x] = 1; DUN.ceil[z * W + x] = 4.4; }
  for (let z = 2 * vcz; z <= 2 * vcz + 4; z++) for (let x = 2 * vcx; x <= 2 * vcx + 4; x++) prot[z * W + x] = 1;
  // Irrgarten: Tiefensuche mit Hang zum Geradeauslaufen (lange, gewundene Gänge)
  const st: number[] = [0]; vis[0] = 1; t[1 * W + 1] = 1; let last = -1;
  while (st.length) {
    const c = st[st.length - 1], cx = c % n, cz = (c - cx) / n, opt: number[] = [];
    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dz], k) => { const nx = cx + dx, nz = cz + dz; if (nx >= 0 && nz >= 0 && nx < n && nz < n && !vis[nz * n + nx]) opt.push(k); });
    if (!opt.length) { st.pop(); last = -1; continue; }
    const k = opt.includes(last) && R.next() < 0.45 ? last : opt[Math.floor(R.next() * opt.length)]; last = k;
    const [dx, dz] = [[1, 0], [-1, 0], [0, 1], [0, -1]][k], nx = cx + dx, nz = cz + dz;
    vis[nz * n + nx] = 1; t[(2 * cz + 1 + dz) * W + 2 * cx + 1 + dx] = 1; t[(2 * nz + 1) * W + 2 * nx + 1] = 1; st.push(nz * n + nx);
  }
  // Sackgassen merken (vor den Schleifen), dann einige Wände öffnen: Rundwege statt eines einzigen Wegs
  const deg = (x: number, z: number) => (t[z * W + x + 1] ? 1 : 0) + (t[z * W + x - 1] ? 1 : 0) + (t[(z + 1) * W + x] ? 1 : 0) + (t[(z - 1) * W + x] ? 1 : 0);
  const dead: Vec2[] = [];
  for (let cz = 0; cz < n; cz++) for (let cx = 0; cx < n; cx++) { const x = 2 * cx + 1, z = 2 * cz + 1; if (!prot[z * W + x] && deg(x, z) === 1 && !(cx === 0 && cz === 0)) dead.push([x, z]); }
  for (let z = 1; z < H - 1; z++) for (let x = 1; x < W - 1; x++) {
    if (t[z * W + x] || prot[z * W + x] || (x % 2 === 1) === (z % 2 === 1)) continue;
    const hz = x % 2 === 0;   // Wand zwischen linker und rechter Zelle?
    if ((hz ? t[z * W + x - 1] && t[z * W + x + 1] : t[(z - 1) * W + x] && t[(z + 1) * W + x]) && R.next() < 0.07) t[z * W + x] = 1;
  }
  // Kavernen: unregelmäßige Hohlräume mit höherer Decke, manchmal mit Pfeiler in der Mitte
  const caves: Vec2[] = [];
  for (let k = 0; k < 30 && caves.length < 2 + Math.floor(n / 3); k++) {
    const cx = 3 + 2 * Math.floor(R.next() * (n - 3)), cz = 3 + 2 * Math.floor(R.next() * (n - 3)), rad = 1.3 + R.next() * 1.3, ph = R.next() * 6.28;
    let ok = true;
    for (let z = cz - 3; z <= cz + 3 && ok; z++) for (let x = cx - 3; x <= cx + 3; x++) if (inb(x, z) && prot[z * W + x]) { ok = false; break; }
    if (!ok || (cx < 5 && cz < 5)) continue;
    for (let z = cz - 3; z <= cz + 3; z++) for (let x = cx - 3; x <= cx + 3; x++) {
      if (x < 1 || z < 1 || x > W - 2 || z > H - 2) continue;
      const a = Math.atan2(z - cz, x - cx), d = Math.hypot(x - cx, z - cz);
      if (d < rad * (0.8 + 0.3 * Math.sin(a * 3 + ph))) { t[z * W + x] = 1; DUN.ceil[z * W + x] = 4.2 + R.next() * 0.8; }
    }
    if (rad > 2.1) { t[cz * W + cx] = 0; }
    caves.push([cx + (rad > 2.1 ? 1 : 0), cz]);
  }
  // Tor zum Tresor: eine Wandkachel am Rand, hinter der ein Gang liegt
  const cand: [number, number, boolean][] = [];
  for (let k = 0; k < 3; k++) {
    cand.push([2 * vcx, 2 * vcz + 1 + k, true], [2 * vcx + 4, 2 * vcz + 1 + k, true], [2 * vcx + 1 + k, 2 * vcz, false], [2 * vcx + 1 + k, 2 * vcz + 4, false]);
  }
  const okD = cand.filter(([x, z, ax]) => { const ox = ax ? (x === 2 * vcx ? x - 1 : x + 1) : x, oz = ax ? z : (z === 2 * vcz ? z - 1 : z + 1); return inb(ox, oz) && t[oz * W + ox] === 1; });
  const dsel = okD.length ? okD[Math.floor(R.next() * okD.length)] : cand[0];
  if (!okD.length) { const [x, z, ax] = dsel; const ox = ax ? x - 1 : x, oz = ax ? z : z - 1; if (inb(ox, oz)) t[oz * W + ox] = 1; }
  t[dsel[1] * W + dsel[0]] = 2;
  const door: Vec2 = [dsel[0], dsel[1]];
  // Schalter: Sackgasse, die am weitesten vom Tor entfernt liegt; Kisten in den übrigen Sackgassen und Kavernen
  const dD = new Int16Array(W * H), dS = new Int16Array(W * H);
  flood(door[0], door[1], dD, true); flood(1, 1, dS, true);
  dead.sort((a, b) => dD[b[1] * W + b[0]] - dD[a[1] * W + a[0]]);
  const sw: Vec2 = dead.length ? dead[0] : [1, 3];
  const nSw = n >= 6 ? 3 : 2, sws: Vec2[] = [];
  for (const d of dead) { if (sws.length >= nSw) break; if (dS[d[1] * W + d[0]] > 4 && sws.every(q => Math.abs(q[0] - d[0]) + Math.abs(q[1] - d[1]) > 8)) sws.push(d); }
  if (!sws.length) sws.push(sw);
  const crates: Vec2[] = dead.filter(d => !sws.includes(d)).filter(([x, z]) => dS[z * W + x] > 5).slice(0, 4 + Math.floor(n / 2));
  for (const c of caves) if (t[c[1] * W + c[0]] === 1 && crates.length < 9) crates.push(c);
  // Wächter: auf Gängen und in Kavernen, nicht in der Nähe des Eingangs
  const foes: Vec2[] = [], floor: Vec2[] = [];
  for (let z = 1; z < H - 1; z++) for (let x = 1; x < W - 1; x++) if (t[z * W + x] === 1 && !prot[z * W + x] && dS[z * W + x] > 7) floor.push([x, z]);
  const want = Math.min(floor.length, 3 + Math.floor(n / 2) + DUN.danger);
  for (let k = 0; k < want * 6 && foes.length < want; k++) {
    const f = floor[Math.floor(R.next() * floor.length)];
    if (foes.every(g => Math.abs(g[0] - f[0]) + Math.abs(g[1] - f[1]) > 4)) foes.push(f);
  }
  // Lampen: an jeder dritten Gangkachel und in den Kavernen
  const lampsAt: Vec2[] = [];
  for (let z = 1; z < H - 1; z++) for (let x = 1; x < W - 1; x++) if (t[z * W + x] === 1 && (x * 7 + z * 13) % 5 === 0) lampsAt.push([x, z]);
  // Fallen: gerade Gangstücke (genau zwei gegenüberliegende Nachbarn), weg vom Eingang, Schaltern und Kisten
  const traps: Vec2[] = [], straight = floor.filter(([x, z]) => (t[z * W + x - 1] && t[z * W + x + 1] && !t[(z - 1) * W + x] && !t[(z + 1) * W + x]) || (t[(z - 1) * W + x] && t[(z + 1) * W + x] && !t[z * W + x - 1] && !t[z * W + x + 1]));
  const wantT = Math.min(6, 2 + DUN.danger);
  for (let k = 0; k < wantT * 8 && traps.length < wantT && straight.length; k++) {
    const f = straight[Math.floor(R.next() * straight.length)];
    if (dS[f[1] * W + f[0]] < 9) continue;
    if ([...traps, ...sws, ...crates].every(g => Math.abs(g[0] - f[0]) + Math.abs(g[1] - f[1]) > 4)) traps.push(f);
  }
  return { start: [1, 1], vault: [2 * vcx + 2, 2 * vcz + 2], door, doorAx: dsel[2], sw: sws[0], sws, traps, crates, foes, lampsAt };
}

// ---------- Aussehen je Planetentyp: Lampenfarbe, Nebel und Einbauten in den Kavernen ----------
const THEME: Record<string, { lamp: number; fog: number; deco: 'kristall' | 'lava' | 'sand' | 'none'; col: number }> = {
  fels: { lamp: 0xffc890, fog: 0x030405, deco: 'none', col: 0 },
  wueste: { lamp: 0xffd8a0, fog: 0x080604, deco: 'sand', col: 0xb89a6a },
  eis: { lamp: 0xc8e4ff, fog: 0x03070b, deco: 'kristall', col: 0x9fe8ff },
  vulkan: { lamp: 0xffa070, fog: 0x0a0403, deco: 'lava', col: 0xff5010 },
  asche: { lamp: 0xd8b0ff, fog: 0x060408, deco: 'lava', col: 0xb060ff },
  kristall: { lamp: 0xd8b8ff, fog: 0x060409, deco: 'kristall', col: 0xd080ff },
  wrack: { lamp: 0xffb08a, fog: 0x030406, deco: 'kristall', col: 0xb060ff },      // Notlicht, Ferrit wächst aus dem angefressenen Metall
  schiff: { lamp: 0xffc8a0, fog: 0x030406, deco: 'none', col: 0 },                 // Notlicht eines Schiffs ohne Antrieb, kein Bewuchs
  archiv: { lamp: 0xa8d4ff, fog: 0x03050a, deco: 'kristall', col: 0x9a60ff },     // kaltes Licht der Erbauer, Ferrit an den Wänden
};
function buildTheme(type: string, R: { next: () => number }) {
  const th = THEME[type] || THEME.fels; if (th.deco === 'none' || !group) return;
  const spots: Vec2[] = [];
  for (let z = 1; z < DUN.H - 1; z++) for (let x = 1; x < DUN.W - 1; x++) if (DUN.t[I(x, z)] === 1 && DUN.ceil[I(x, z)] > 4.1 && !(x < 4 && z < 4)) spots.push([x, z]);
  // auch in Gängen ein paar, damit das Thema überall spürbar ist
  for (let z = 1; z < DUN.H - 1; z++) for (let x = 1; x < DUN.W - 1; x++) if (DUN.t[I(x, z)] === 1 && (x * 11 + z * 7) % 9 === 0 && !(x < 4 && z < 4)) spots.push([x, z]);
  const geoC = new THREE.OctahedronGeometry(1, 0), m = new THREE.MeshStandardMaterial({ color: new THREE.Color(th.col).multiplyScalar(0.35), emissive: th.col, emissiveIntensity: th.deco === 'kristall' ? 1.4 : 2.2, roughness: 0.25, metalness: 0.1, transparent: th.deco === 'kristall', opacity: 0.88 });
  const sandM = new THREE.MeshStandardMaterial({ color: th.col, roughness: 1 }), geoS = new THREE.SphereGeometry(1, 10, 6);
  for (const [x, z] of spots) {
    if (R.next() > 0.55) continue;
    const cx = x * TS + (R.next() - 0.5) * 2.2, cz = z * TS + (R.next() - 0.5) * 2.2;
    if (th.deco === 'kristall') {
      const n = 3 + Math.floor(R.next() * 4);
      for (let k = 0; k < n; k++) {
        const c = new THREE.Mesh(geoC, m), h = 0.4 + R.next() * 0.9;
        c.scale.set(0.12 + R.next() * 0.1, h, 0.12 + R.next() * 0.1);
        c.position.set(cx + (R.next() - 0.5) * 0.7, h * 0.6, cz + (R.next() - 0.5) * 0.7);
        c.rotation.set((R.next() - 0.5) * 0.9, R.next() * 6.28, (R.next() - 0.5) * 0.9); c.userData.sh = false; group.add(c);
      }
    } else if (th.deco === 'lava') {
      // glühende Spalten im Boden: schmale, leuchtende Bänder, leicht versetzt
      for (let k = 0; k < 3; k++) {
        const c = new THREE.Mesh(new THREE.BoxGeometry(0.08 + R.next() * 0.1, 0.02, 0.8 + R.next() * 1.4), m);
        c.position.set(cx + (R.next() - 0.5) * 1.2, 0.012, cz + (R.next() - 0.5) * 1.2); c.rotation.y = R.next() * 6.28; c.userData.sh = false; group.add(c);
      }
    } else {
      const c = new THREE.Mesh(geoS, sandM); c.scale.set(0.8 + R.next() * 0.9, 0.12 + R.next() * 0.15, 0.6 + R.next() * 0.7);
      c.position.set(cx, 0, cz); c.rotation.y = R.next() * 6.28; c.userData.sh = false; group.add(c);
    }
  }
}

// ---------- Wrack: Gänge aus Metall (statt Felsnetz und Felsen) ----------
// Jede Kachel bekommt ebene Flächen: Boden, Decke, Wände zu geschlossenen Kacheln und Stürze zu niedrigeren Nachbarn. Drei Materialien
// (Bodenblech, Wandpaneele, Deckenblech), Helligkeit je Ecke leicht verschieden (Ruß, Brand).
function buildHull(seed: number) {
  const W = DUN.W, H = DUN.H, g = new THREE.Group(), PER = 3.2;
  const mk = () => ({ pos: [] as number[], uv: [] as number[], col: [] as number[] }), F = mk(), C = mk(), WL = mk();
  const quad = (o: ReturnType<typeof mk>, p: number[][], uv: number[][], sh: number[]) => { for (const k of [0, 1, 2, 0, 2, 3]) { o.pos.push(p[k][0], p[k][1], p[k][2]); o.uv.push(uv[k][0], uv[k][1]); o.col.push(sh[k], sh[k], sh[k] * 1.03); } };
  for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
    if (!DUN.t[z * W + x]) continue;
    const x0 = (x - 0.5) * TS, x1 = x0 + TS, z0 = (z - 0.5) * TS, z1 = z0 + TS, h = DUN.ceil[z * W + x], s = 0.62 + 0.38 * hash3(x, 1, z, seed);
    quad(F, [[x0, 0, z1], [x1, 0, z1], [x1, 0, z0], [x0, 0, z0]], [[x0 / PER, z1 / PER], [x1 / PER, z1 / PER], [x1 / PER, z0 / PER], [x0 / PER, z0 / PER]], [s, s, s, s]);
    quad(C, [[x0, h, z0], [x1, h, z0], [x1, h, z1], [x0, h, z1]], [[x0 / PER, z0 / PER], [x1 / PER, z0 / PER], [x1 / PER, z1 / PER], [x0 / PER, z1 / PER]], [s * 0.8, s * 0.8, s * 0.8, s * 0.8]);
    const sides: [number, number, number, number, number, number][] = [[x + 1, z, x1, z0, x1, z1], [x - 1, z, x0, z1, x0, z0], [x, z + 1, x1, z1, x0, z1], [x, z - 1, x0, z0, x1, z0]];
    for (const [nx, nz, ax, az, bx, bz] of sides) {
      const nt = tile(nx, nz), nh = nt ? DUN.ceil[nz * W + nx] : 0;
      if (nt && nh >= h) continue;
      // Texturblatt kit_trim: untere 3 m = Streifen wall_a (Bildzeilen 0–0,25), darüber wall_b (0,25–0,417); 12 m je Bildbreite
      const lo = nt ? nh : 0, u0 = (ax + az) / 12, u1 = (bx + bz) / 12, sh = (y: number) => (0.42 + 0.3 * Math.min(1, y / 3)) * s;
      const vW = (y: number) => (y <= 3 ? 0.25 * (1 - y / 3) + 0.002 : 0.25 + 0.1667 * (1 - Math.min(1, (y - 3) / 2)) - 0.002);
      const part = (y0: number, y1: number) => { if (y1 - y0 < 0.02) return; const e0 = y0 === 3 ? 3.0001 : y0; quad(WL, [[ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az]], [[u0, vW(e0)], [u1, vW(e0)], [u1, vW(y1)], [u0, vW(y1)]], [sh(y0), sh(y0), sh(y1), sh(y1)]); };
      if (lo < 3 && h > 3) { part(lo, 3); part(3, h); } else part(lo, h);
    }
  }
  const mesh = (o: ReturnType<typeof mk>, m: THREE.Material) => {
    const ge = new THREE.BufferGeometry();
    ge.setAttribute('position', new THREE.Float32BufferAttribute(o.pos, 3)); ge.setAttribute('color', new THREE.Float32BufferAttribute(o.col, 3)); ge.setAttribute('uv', new THREE.Float32BufferAttribute(o.uv, 2));
    ge.computeVertexNormals();
    const me2 = new THREE.Mesh(ge, m); me2.userData.sh = false; me2.frustumCulled = false; g.add(me2);
  };
  mesh(F, texMat(0x8a8e96, 'hangar_floor', { roughness: 0.7, metalness: 0.4, vertexColors: true, side: THREE.DoubleSide }, 1));
  const trim = (kitMaterials().kit_trim as THREE.MeshStandardMaterial).clone(); trim.side = THREE.DoubleSide; trim.metalness = 0.18; trim.envMapIntensity = 0.15;      // Kopie: beidseitig, ohne Staub; wenig Metall, sonst bleibt die Wand ohne Umgebung schwarz
  mesh(WL, trim);
  mesh(C, texMat(0x565a62, 'hangar_metal', { roughness: 0.8, metalness: 0.4, vertexColors: true, side: THREE.DoubleSide }, 1));
  return g;
}
// Einbauten im Wrack: Spanten und Deckenträger in den Gängen, Kabelkanäle, herabhängende Kabel, lose Platten, Pulte in den Räumen, Notleuchten.
function buildWreckProps(plan: Plan, R: ReturnType<typeof rng>) {
  const st: THREE.BufferGeometry[] = [], dk: THREE.BufferGeometry[] = [], lm: THREE.BufferGeometry[] = [], sc: THREE.BufferGeometry[] = [];
  lamps = [];
  for (let z = 1; z < DUN.H - 1; z++) for (let x = 1; x < DUN.W - 1; x++) {
    if (DUN.t[I(x, z)] !== 1) continue;
    const e = tile(x + 1, z) > 0, w = tile(x - 1, z) > 0, s2 = tile(x, z + 1) > 0, n = tile(x, z - 1) > 0, h = DUN.ceil[I(x, z)], wx = x * TS, wz = z * TS;
    const alongX = e && w && !s2 && !n, alongZ = s2 && n && !e && !w;
    if ((alongX || alongZ) && h < 3.6) {
      const ry = alongX ? 0 : Math.PI / 2, o = (a: number, b: number): [number, number] => (alongX ? [wx + a, wz + b] : [wx + b, wz + a]);
      // Spant an der Kachelgrenze: zwei Stiele, ein Träger, dazu schräge Knotenbleche
      for (const sd of [-1, 1]) {
        const [px, pz] = o(-TS / 2, sd * (TS / 2 - 0.14)); boxG(st, alongX ? 0.3 : 0.26, h, alongX ? 0.26 : 0.3, px, h / 2, pz);
        const [kx, kz] = o(-TS / 2, sd * (TS / 2 - 0.42)); boxG(dk, 0.2, 0.5, 0.2, kx, h - 0.36, kz, ry, 0);
      }
      { const [px, pz] = o(-TS / 2, 0); boxG(st, alongX ? 0.3 : TS, 0.26, alongX ? TS : 0.3, px, h - 0.13, pz); }
      // Kabelkanal und Rohr längs unter der Decke, Bodenrost in der Mitte
      { const [px, pz] = o(0, TS / 2 - 0.55); boxG(dk, TS, 0.12, 0.3, px, h - 0.42, pz, ry); const [qx, qz] = o(0, -(TS / 2 - 0.5)); boxG(st, TS, 0.14, 0.14, qx, h - 0.5, qz, ry); }
      { const [px, pz] = o(0, 0); boxG(dk, TS, 0.025, 1.1, px, 0.013, pz, ry); }
      if (R.next() < 0.16) { const [px, pz] = o(R.range(-1, 1), R.range(-0.9, 0.9)), len = 0.5 + R.next() * 1.1; boxG(dk, 0.035, len, 0.035, px, h - 0.5 - len / 2, pz, 0, R.range(-0.25, 0.25)); }
    }
    // lose Platten und Trümmer am Boden (flach, man steigt darüber)
    if (R.next() < 0.14 && !(x < 3 && z < 3)) boxG(st, 0.7 + R.next() * 0.9, 0.04, 0.5 + R.next() * 0.7, wx + R.range(-0.9, 0.9), 0.03 + R.next() * 0.05, wz + R.range(-0.9, 0.9), R.next() * 6.28, R.range(-0.12, 0.12));
    // Pulte an den Wänden der Räume (hohe Decke): Kasten mit schräger, erloschener Anzeige
    if (h >= 3.6 && R.next() < 0.3) {
      for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as Vec2[]) if (tile(x + nx, z + nz) === 0) {
        const cx = wx + nx * (TS / 2 - 0.45), cz = wz + nz * (TS / 2 - 0.45), ry = Math.atan2(-nx, -nz);
        boxG(dk, 1.3, 0.95, 0.6, cx, 0.475, cz, ry); boxG(sc, 1.1, 0.5, 0.04, cx - nx * 0.22, 1.12, cz - nz * 0.22, ry, -0.5);
        break;
      }
    }
  }
  for (const [x, z] of plan.lampsAt) {
    const h = DUN.ceil[I(x, z)], wx = x * TS, wz = z * TS;
    boxG(dk, 0.5, 0.1, 0.24, wx, h - 0.06, wz); boxG(lm, 0.4, 0.06, 0.14, wx, h - 0.14, wz);
    lamps.push(new THREE.Vector3(wx, h - 0.5, wz));
  }
  const glow = new THREE.MeshBasicMaterial({ color: 0xffa070 }), scr = std(0x0c1014, { roughness: 0.25, metalness: 0.6 });
  // eigenes Metall: die Hangar-Textur wirkt im warmen Notlicht wie Holz
  const steelW = std(0x4a4f57, { roughness: 0.58, metalness: 0.45 }), darkW = std(0x202329, { roughness: 0.7, metalness: 0.45 });
  for (const [list, m] of [[st, steelW], [dk, darkW], [lm, glow], [sc, scr]] as [THREE.BufferGeometry[], THREE.Material][]) { const o = merged(list, m); if (o) group!.add(o); }
}

// ---------- Felsnetz ----------
function hash3(x: number, y: number, z: number, s: number) { const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + s * 19.19) * 43758.5453; return h - Math.floor(h); }
function noise3(x: number, y: number, z: number, s: number) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  const L = (a: number, b: number, k: number) => a + (b - a) * k;
  return L(L(L(hash3(xi, yi, zi, s), hash3(xi + 1, yi, zi, s), u), L(hash3(xi, yi + 1, zi, s), hash3(xi + 1, yi + 1, zi, s), u), v),
    L(L(hash3(xi, yi, zi + 1, s), hash3(xi + 1, yi, zi + 1, s), u), L(hash3(xi, yi + 1, zi + 1, s), hash3(xi + 1, yi + 1, zi + 1, s), u), v), w);
}
function buildRock(seed: number, tint: THREE.Color, alt = false) {
  const pos: number[] = [], col: number[] = [], uv: number[] = [], SUB = 4, W = DUN.W, H = DUN.H;
  // Altbau (mineAlt.ts): Wände ruhiger, damit der Fels nicht durch den Holzausbau sticht; Bilder 2 m statt 2,6 m
  const AMP = alt ? 0.14 : 0.42, DY = alt ? 0.3 : 1, UVS = alt ? 2.0 : 2.6;
  const ac = alt ? new THREE.Color(1, 1, 1).lerp(tint.clone().multiplyScalar(1 / 1.5), 0.25) : tint;
  // Nähe zum Fels (1 an der Wand, 0 ab gut einem Meter Abstand): wölbt die Decke und hebt den Boden an den Wänden an.
  // Sie hängt nur vom Ort ab, deshalb schließen Boden, Wände und Decke dicht aneinander.
  const edge = (x: number, z: number) => {
    const fx = x / TS, fz = z / TS, cx = Math.round(fx), cz = Math.round(fz); let d = 9;
    for (let tz = cz - 1; tz <= cz + 1; tz++) for (let tx = cx - 1; tx <= cx + 1; tx++) {
      if (tile(tx, tz) !== 0) continue;
      const dx = Math.max(0, Math.abs(fx - tx) - 0.5), dz = Math.max(0, Math.abs(fz - tz) - 0.5); d = Math.min(d, Math.hypot(dx, dz) * TS);
    }
    const k = clamp(1 - d / 1.25, 0, 1); return k * k * (3 - 2 * k);
  };
  const put = (x: number, y: number, z: number, shade: number, u: number, v: number) => {
    const k = clamp(y / 1.0, 0.3, 1), a = AMP * k;
    const dx = (noise3(x * 0.9, y * 0.9, z * 0.9, seed) - 0.5) * 2 * a, dz = (noise3(x * 0.9 + 31, y * 0.9 + 7, z * 0.9 + 13, seed) - 0.5) * 2 * a;
    const dy = (noise3(x * 0.7 + 5, y * 0.7 + 19, z * 0.7 + 3, seed) - 0.5) * (y < 0.4 ? 0.16 : 0.7) * DY;
    const n = 0.75 + 0.5 * noise3(x * 0.3, y * 0.3, z * 0.3, seed + 3);
    pos.push(x + dx, y + dy, z + dz); col.push(ac.r * shade * n, ac.g * shade * n, ac.b * shade * n); uv.push(u * 2.6 / UVS, v * 2.6 / UVS);
  };
  const quad = (pf: (a: number, b: number) => [number, number, number, number, number, number]) => {
    for (let j = 0; j < SUB; j++) for (let i = 0; i < SUB; i++) {
      const c = [pf(i / SUB, j / SUB), pf((i + 1) / SUB, j / SUB), pf((i + 1) / SUB, (j + 1) / SUB), pf(i / SUB, (j + 1) / SUB)];
      for (const k of [0, 1, 2, 0, 2, 3]) put(c[k][0], c[k][1], c[k][2], c[k][3], c[k][4], c[k][5]);
    }
  };
  const FL = 0.18, CL = alt ? 0.22 : 0.85;      // Anhebung des Bodens und Absenkung der Decke an der Wand
  // Erst alle Böden (eigene Materialgruppe im Altbau), dann Decken und Wände
  for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
    if (!DUN.t[z * W + x]) continue;
    const x0 = (x - 0.5) * TS, z0 = (z - 0.5) * TS;
    quad((a, b) => { const px = x0 + a * TS, pz = z0 + (1 - b) * TS, e = edge(px, pz); return [px, FL * e, pz, 0.9 - 0.3 * e, px / 2.6, pz / 2.6]; });                 // Boden
  }
  const nFloor = pos.length / 3;
  for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
    if (!DUN.t[z * W + x]) continue;
    const x0 = (x - 0.5) * TS, z0 = (z - 0.5) * TS, h = DUN.ceil[z * W + x];
    quad((a, b) => { const px = x0 + a * TS, pz = z0 + b * TS, e = edge(px, pz); return [px, h - CL * e, pz, 0.5 - 0.15 * e, px / 2.6, pz / 2.6]; });                    // Decke
    // Wände zu Felskacheln; zu Nachbarn mit niedrigerer Decke entsteht ein Sturz
    const sides: [number, number, (a: number) => [number, number]][] = [
      [x + 1, z, a => [x0 + TS, z0 + a * TS]], [x - 1, z, a => [x0, z0 + (1 - a) * TS]], [x, z + 1, a => [x0 + (1 - a) * TS, z0 + TS]], [x, z - 1, a => [x0 + a * TS, z0]]];
    for (const [nx, nz, f] of sides) {
      const nt = tile(nx, nz), nh = nt ? DUN.ceil[nz * W + nx] : 0;
      if (nt && nh >= h) continue;
      quad((a, b) => {
        const [px, pz] = f(a), e = edge(px, pz), lo = nt ? nh - CL * e : FL * e, hi = h - CL * e, y = lo + (hi - lo) * b;
        return [px, y, pz, 0.55 + 0.45 * Math.sin(Math.PI * clamp(b, 0.1, 0.9)), (px + pz) / 2.6, y / 2.6];
      });
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  const m = texMat(0xffffff, 'rock', { roughness: 0.96, metalness: 0.02, vertexColors: true, side: THREE.DoubleSide }, 1.2);
  if (alt) {
    const wallM = altRockMat('uebmddyn'), floorM = altRockMat('shnnehua');
    if (wallM && floorM) {
      g.addGroup(0, nFloor, 0); g.addGroup(nFloor, pos.length / 3 - nFloor, 1);
      const mesh = new THREE.Mesh(g, [floorM, wallM]); mesh.userData.sh = false; mesh.frustumCulled = false;
      return mesh;
    }
  }
  const mesh = new THREE.Mesh(g, m); mesh.userData.sh = false; mesh.frustumCulled = false;
  return mesh;
}

// ---------- Höhle aus Felsen (Mine_Felsen, src/game/mineArt.ts) ----------
// Jede Wandkante bekommt unten zwei Felsen und oben einen, jede Bodenkachel einen Deckenfels und etwas Geröll. Die Felsen stecken zum größten
// Teil im Gestein und ragen 0,1–0,4 m in den Gang (die Kollision hält deshalb 0,58 m Abstand zur Wandlinie). Gleiche Felsen eines 4 × 4-Kachel-
// Bereichs werden zu einem InstancedMesh zusammengefasst; so bleibt die Zahl der Zeichenaufrufe klein und entfernte Bereiche fallen weg.
function buildCaveRocks(seed: number, tint: THREE.Color, skip: (x: number, z: number) => boolean = () => false) {
  const set = rockSet(); if (!set) return false;
  const R = rng(seed + 31), mat = rockMaterial(tint);
  const WALL = [1, 2, 3, 4, 5, 6, 2, 3, 4], BIG = [0, 8, 9, 7], SMALL = [1, 2, 4], CEIL = [3, 5, 6, 4, 0];      // Indizes (F01 = 0)
  const pick = (a: number[]) => a[Math.floor(R.next() * a.length)];
  const buckets = new Map<string, { k: number; cx: number; cz: number; m: THREE.Matrix4[]; c: THREE.Color[] }>();
  let tx0 = 0, tz0 = 0;                    // Kachel, zu der die nächsten Felsen gehören (bestimmt den Bereich, nicht die Lage des Felsens)
  const _p = new THREE.Vector3(), _s = new THREE.Vector3(), _qq = new THREE.Quaternion(), _ee = new THREE.Euler(0, 0, 0, 'YXZ');
  const put = (k: number, x: number, y: number, z: number, ry: number, rx: number, rz: number, sx: number, sy: number, sz: number) => {
    const key = (tx0 >> 2) + ',' + (tz0 >> 2) + ',' + k;
    let b = buckets.get(key); if (!b) buckets.set(key, b = { k, cx: tx0 >> 2, cz: tz0 >> 2, m: [], c: [] });
    _ee.set(rx, ry, rz); b.m.push(new THREE.Matrix4().compose(_p.set(x, y, z), _qq.setFromEuler(_ee), _s.set(sx, sy, sz)));
    const v = 0.8 + R.next() * 0.38; b.c.push(new THREE.Color(v, v * (0.95 + R.next() * 0.07), v * (0.9 + R.next() * 0.1)));
  };
  // Fels an einer Wand: Breite Wt entlang der Wand, Höhe Ht, Tiefe Dt in den Fels, ragt p in den Gang
  const wallRock = (k: number, cx: number, cz: number, nx: number, nz: number, u: number, y: number, Wt: number, Ht: number, Dt: number, p: number) => {
    const r = set[k], q = Math.floor(R.next() * 4), even = q % 2 === 0, ry = q * Math.PI / 2 + (nx !== 0 ? Math.PI / 2 : 0) + R.range(-0.28, 0.28);
    const tx = nx !== 0 ? 0 : 1, tz = nx !== 0 ? 1 : 0, wx = cx + nx * TS / 2 + tx * u, wz = cz + nz * TS / 2 + tz * u;
    put(k, wx + nx * (Dt / 2 - p), y, wz + nz * (Dt / 2 - p), ry, R.range(-0.12, 0.12), R.range(-0.12, 0.12), (even ? Wt : Dt) / r.w, Ht / r.h, (even ? Dt : Wt) / r.d);
  };
  for (let z = 0; z < DUN.H; z++) for (let x = 0; x < DUN.W; x++) {
    const v = DUN.t[I(x, z)]; if (!v || skip(x, z)) continue;
    tx0 = x; tz0 = z;
    const cx = x * TS, cz = z * TS, h = DUN.ceil[I(x, z)], cave = h > 3.6;
    if (v === 1) for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as Vec2[]) {
      if (tile(x + nx, z + nz) !== 0) continue;
      for (const u of [-1.05, 0, 1.05]) {
        const Ht = R.range(1.9, 2.8) * (cave ? 1.35 : 1), k = cave && R.next() < 0.5 ? pick(BIG) : pick(WALL);
        wallRock(k, cx, cz, nx, nz, u + R.range(-0.2, 0.2), Ht / 2 - 0.3, R.range(1.8, 2.4), Ht, R.range(1.8, 2.4), R.range(0.14, 0.36));
      }
      for (const u of [-0.75, 0.75]) {
        const Hu = R.range(1.6, 2.3) * (cave ? 1.45 : 1);
        wallRock(cave ? pick(BIG) : pick(WALL), cx, cz, nx, nz, u + R.range(-0.3, 0.3), h - Hu * 0.32, R.range(2.0, 2.8), Hu, R.range(1.6, 2.2), R.range(0.06, 0.24));
      }
    }
    if (v === 1) { const k = cave ? pick(BIG) : pick(CEIL), r = set[k], th = R.range(1.2, 1.8), fw = R.range(3.0, 3.8);      // über dem Tor kein Deckenfels (verdeckt das Schild)
      put(k, cx + R.range(-0.3, 0.3), h + th / 2 - 0.32, cz + R.range(-0.3, 0.3), R.next() * 6.28, R.range(-0.15, 0.15), R.range(-0.15, 0.15), fw / r.w, th / r.h, fw / r.d); }
    if (v === 1) for (let i = 0, n = 1 + Math.floor(R.next() * (cave ? 5 : 3)); i < n; i++) {
      const k = pick(SMALL), r = set[k], sc = R.range(0.16, cave ? 0.7 : 0.5), a = R.next() * 6.28, rad = R.range(0.95, 1.4);
      const px = cx + Math.cos(a) * rad, pz = cz + Math.sin(a) * rad;
      put(k, px, sc * r.h * 0.28, pz, R.next() * 6.28, R.range(-0.6, 0.6), R.range(-0.6, 0.6), sc, sc * R.range(0.6, 1), sc);
    }
  }
  chunks = [];
  const byChunk = new Map<string, { x: number; z: number; meshes: THREE.Object3D[] }>();
  for (const b of buckets.values()) {
    const im = new THREE.InstancedMesh(set[b.k].geo, mat, b.m.length);
    b.m.forEach((m, i) => { im.setMatrixAt(i, m); im.setColorAt(i, b.c[i]); });
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.computeBoundingSphere(); im.userData.sh = false; group!.add(im);
    const ck = b.cx + ',' + b.cz; let c = byChunk.get(ck); if (!c) { byChunk.set(ck, c = { x: b.cx, z: b.cz, meshes: [] }); chunks.push(c); }
    c.meshes.push(im);
  }
  return true;
}

// ---------- Altbau aus den Megascans (mineAlt.ts, docs/minen-altbau.md) ----------
// Gerade Gangstücke (Decke bis 3,6 m) bekommen durchgehend ein Holz-Stollenstück; an Kurven und Abzweigen steht ein Türstock in jeder Öffnung zu
// einem ausgebauten Gang. Kavernen behalten die Felsen und bekommen Loren, Holz, Geröll und Werkzeug. Gleise kommen weiter aus Mine_Kit
// (Schmalspur, passt zu den gescannten Loren; die gescannten Gleise sind Normalspur).
function lined(x: number, z: number) {
  if (DUN.t[I(x, z)] !== 1 || DUN.ceil[I(x, z)] > 3.6) return 0;
  const e = tile(x + 1, z) > 0, w = tile(x - 1, z) > 0, s2 = tile(x, z + 1) > 0, n = tile(x, z - 1) > 0;
  return e && w && !s2 && !n ? 1 : s2 && n && !e && !w ? 2 : 0;
}
const ALTM: Record<string, THREE.MeshStandardMaterial> = {};
function altRockMat(id: string) {
  if (ALTM[id]) return ALTM[id];
  const src = altSurface(id); if (!src) return null;
  return (ALTM[id] = new THREE.MeshStandardMaterial({ map: src.map, normalMap: src.normalMap, roughnessMap: src.roughnessMap, roughness: 1, metalness: 0,
    vertexColors: true, side: THREE.DoubleSide, envMapIntensity: 0.2 }));
}
function instPart(part: THREE.Object3D, list: THREE.Matrix4[]) {
  const out: THREE.Object3D[] = [];
  part.updateMatrixWorld(true);
  part.traverse((o: any) => {
    if (!o.isMesh) return;
    const im = new THREE.InstancedMesh(o.geometry, o.material, list.length);
    list.forEach((m, i) => im.setMatrixAt(i, _m4.multiplyMatrices(m, o.matrixWorld)));
    im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); im.userData.sh = false; group!.add(im); out.push(im);
  });
  return out;
}
function buildAltProps(plan: Plan, R: ReturnType<typeof rng>) {
  const ga = altBox('gang_a'), gb = altBox('gang_b'), ts = altBox('tuerstock');
  if (!ga || !gb || !ts) return false;
  lamps = [];
  const place: Record<string, THREE.Matrix4[]> = {}, _e2 = new THREE.Euler(), _q2 = new THREE.Quaternion();
  // Je Modul und Bereich von 4 × 4 Kacheln ein InstancedMesh (wie die Felsen): so blendet updateDungeon entfernte Bereiche aus.
  const add = (name: string, x: number, y: number, z: number, ry: number, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0) => {
    const key = name + '|' + (Math.round(x / TS) >> 2) + '|' + (Math.round(z / TS) >> 2);
    (place[key] = place[key] || []).push(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), _q2.setFromEuler(_e2.set(rx, ry, rz, 'YXZ')), new THREE.Vector3(sx, sy, sz)));
  };
  const gaS = ga.getSize(new THREE.Vector3()), gbS = gb.getSize(new THREE.Vector3()), tsS = ts.getSize(new THREE.Vector3());
  const rails: [number, number, number][] = [];
  const pick = <T,>(a: T[]) => a[Math.floor(R.next() * a.length)];
  const KLEIN = ['keil_1', 'keil_2', 'brett', 'nagel_a', 'nagel_b', 'eisenkeil', 'erz'];
  for (let z = 1; z < DUN.H - 1; z++) for (let x = 1; x < DUN.W - 1; x++) {
    if (DUN.t[I(x, z)] !== 1) continue;
    const h = DUN.ceil[I(x, z)], wx = x * TS, wz = z * TS, L = lined(x, z);
    const ht = Math.min(h - 0.2, 2.8);
    if (L) {
      const ry = L === 1 ? 0 : Math.PI / 2, flip = R.next() < 0.5 ? Math.PI : 0;
      if (R.next() < 0.75) add('gang_a', wx, 0, wz, ry + flip, TS / gaS.x, ht / gaS.y, TS / gaS.z);
      else add('gang_b', wx, 0, wz, ry + flip, TS / gbS.x, ht / gbS.y, TS / gbS.z);
      if (hasMineKit()) { add('@gleis', wx, 0, wz, ry); rails.push([wx, wz, ry]); }
      // Kleinkram am Rand und ab und zu ein Geröllhaufen an der Wand
      const side = R.next() < 0.5 ? -1 : 1, ax = L === 1 ? 1 : 0, az = L === 1 ? 0 : 1;
      if (R.next() < 0.35) { const u = R.range(-1.2, 1.2), q = R.range(0.75, 1.0) * side; add(pick(KLEIN), wx + ax * u + az * q, 0.02, wz + az * u + ax * q, R.next() * 6.28, 1, 1, 1, 0, R.next() < 0.5 ? Math.PI / 2 : 0); }
      if (R.next() < 0.18) { const q = 0.95 * side, sc = R.range(0.45, 0.65); add(R.next() < 0.6 ? 'geroell_b' : 'kohlegrus', wx + az * q, 0, wz + ax * q, R.next() * 6.28, sc, 1, sc); }
      continue;
    }
    if (h > 3.6) continue;
    // Kurve, Abzweig, Kreuzung: Türstock in jeder Öffnung zu einem ausgebauten Gang
    for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as Vec2[]) {
      if (!lined(x + nx, z + nz)) continue;
      add('tuerstock', wx + nx * (TS / 2 - 0.25), 0, wz + nz * (TS / 2 - 0.25), nx !== 0 ? 0 : Math.PI / 2, 1, ht / tsS.y, TS / tsS.z);
    }
  }
  // Grubenlampen an der Wand (Rückseite der Lampe = −Z im Modell)
  for (const [x, z] of plan.lampsAt) {
    const wx = x * TS, wz = z * TS;
    let n: Vec2 | null = null;
    for (const d of [[1, 0], [-1, 0], [0, 1], [0, -1]] as Vec2[]) if (tile(x + d[0], z + d[1]) === 0) { n = d; break; }
    if (!n) { lamps.push(new THREE.Vector3(wx, DUN.ceil[I(x, z)] - 0.8, wz)); continue; }
    const off = TS / 2 - 0.42, lx = wx + n[0] * off, lz = wz + n[1] * off;
    add('lampe', lx, 1.95, lz, Math.atan2(-n[0], -n[1]), 1.4, 1.4, 1.4);
    lamps.push(new THREE.Vector3(lx - n[0] * 0.3, 2.1, lz - n[1] * 0.3));
  }
  // Loren auf Gleisstücken, weit weg vom Eingang
  const far = rails.filter(r => Math.hypot(r[0] - TS, r[1] - TS) > 4 * TS);
  for (const name of ['lore_kohle', 'lore_leer', R.next() < 0.5 ? 'lore_kohle' : 'lore_saecke']) {
    if (!far.length) break;
    const r = far.splice(Math.floor(R.next() * far.length), 1)[0]; add(name, r[0], 0.155, r[1], r[2] + (R.next() < 0.5 ? 0 : Math.PI));
  }
  // Kavernen: Wagen, Holzstapel, Geröll und Werkzeug an den Wänden
  const DEKO = ['wagen_holz', 'wagen_leer', 'lore_saecke', 'geroell_a', 'holzstapel', 'holzstapel', 'werkzeug', 'werkzeug', 'radsatz', 'stempel_kurz', 'kohlegrus'];
  let n = 0;
  for (let z = 1; z < DUN.H - 1; z++) for (let x = 1; x < DUN.W - 1; x++) {
    if (DUN.t[I(x, z)] !== 1 || DUN.ceil[I(x, z)] < 3.6 || R.next() > 0.3 || n > 26) continue;
    for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as Vec2[]) {
      if (tile(x + nx, z + nz) !== 0) continue;
      const kind = pick(DEKO), cx = x * TS + nx * 0.85 + (nz ? R.range(-0.8, 0.8) : 0), cz = z * TS + nz * 0.85 + (nx ? R.range(-0.8, 0.8) : 0), face = Math.atan2(-nx, -nz);
      const ryT = nx !== 0 ? Math.PI / 2 : 0;          // Längsachse (X des Modells) entlang der Wand
      if (kind === 'holzstapel') {
        const k = pick(['holz_1', 'holz_2', 'holz_3']);
        for (let i = 0; i < 5; i++) { const row = i < 3 ? i : i - 2.5, lay = i < 3 ? 0 : 1, d = 0.2 * row;
          add(k, x * TS + nx * (1.05 - d), lay * 0.13, z * TS + nz * (1.05 - d), ryT + R.range(-0.05, 0.05)); }
      } else if (kind === 'werkzeug') {
        const k = pick(['spaten', 'schaufel', 'spitzhacke', 'faeustel']);
        add(k, cx, 0.01, cz, k === 'spitzhacke' ? face : R.next() * 6.28);
        if (R.next() < 0.3) add('helm', cx - nx * 0.5, 0.0, cz - nz * 0.5, R.next() * 6.28);
      } else if (kind === 'stempel_kurz') add(kind, x * TS + nx * 1.1, 0.0, z * TS + nz * 1.1, 0, 1, 1, 1, 0.18 * nz, -0.18 * nx);      // oben zur Wand geneigt
      else if (kind === 'geroell_a' || kind === 'kohlegrus') add(kind, cx, 0, cz, ryT + R.range(-0.4, 0.4), R.range(0.6, 0.9), 1, R.range(0.6, 0.9));
      else add(kind, x * TS + nx * 0.95, 0, z * TS + nz * 0.95, ryT + (R.next() < 0.5 ? 0 : Math.PI) + R.range(-0.15, 0.15));
      n++; break;
    }
  }
  const byChunk = new Map<string, { x: number; z: number; meshes: THREE.Object3D[] }>();
  for (const c of chunks) byChunk.set(c.x + ',' + c.z, c);
  for (const [key, list] of Object.entries(place)) {
    const [name, cx, cz] = key.split('|'), part = name[0] === '@' ? kitPart(name.slice(1)) : altPart(name);
    if (!part || !list.length) continue;
    const meshes = instPart(part, list), ck = cx + ',' + cz;
    let c = byChunk.get(ck); if (!c) { byChunk.set(ck, c = { x: +cx, z: +cz, meshes: [] }); chunks.push(c); }
    c.meshes.push(...meshes);
  }
  return true;
}

// ---------- Einbauten aus dem Baukasten (Mine_Kit) ----------
const _m4 = new THREE.Matrix4();
function instKit(name: string, list: THREE.Matrix4[]) {
  const part = kitPart(name); if (!part || !list.length) return;
  part.updateMatrixWorld(true);
  part.traverse((o: any) => {
    if (!o.isMesh) return;
    const im = new THREE.InstancedMesh(o.geometry, o.material, list.length);
    list.forEach((m, i) => im.setMatrixAt(i, _m4.multiplyMatrices(m, o.matrixWorld)));
    im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); im.renderOrder = o.renderOrder; im.userData.sh = false; group!.add(im);
  });
}
function buildKitProps(plan: Plan, R: ReturnType<typeof rng>) {
  if (!hasMineKit()) return false;
  lamps = [];
  const place: Record<string, THREE.Matrix4[]> = {}, _e2 = new THREE.Euler();
  const add = (name: string, x: number, y: number, z: number, ry: number, sy = 1) =>
    (place[name] = place[name] || []).push(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(_e2.set(0, ry, 0)), new THREE.Vector3(1, sy, 1)));
  const rails: [number, number, number][] = [];
  for (let z = 1; z < DUN.H - 1; z++) for (let x = 1; x < DUN.W - 1; x++) {
    if (DUN.t[I(x, z)] !== 1) continue;
    const e = tile(x + 1, z) > 0, w = tile(x - 1, z) > 0, s2 = tile(x, z + 1) > 0, n = tile(x, z - 1) > 0, h = DUN.ceil[I(x, z)], wx = x * TS, wz = z * TS;
    const alongX = e && w && !s2 && !n, alongZ = s2 && n && !e && !w;
    if (!(alongX || alongZ) || h > 3.6) continue;
    const ry = alongX ? 0 : Math.PI / 2;
    if ((x + z) % 2 === 0) add('stuetze', wx, 0, wz, ry, (h - 0.42) / 2.89);
    add('gleis', wx, 0, wz, ry); rails.push([wx, wz, ry]);
    if ((x * 3 + z * 5) % 4 === 0) add('leitung', wx, -0.15, wz, ry + (((x + z) >> 1) % 2 ? Math.PI : 0));
  }
  for (const [x, z] of plan.lampsAt) {
    const h = DUN.ceil[I(x, z)], wx = x * TS, wz = z * TS;
    add('lampe', wx, h - 0.28, wz, R.next() * 6.28); lamps.push(new THREE.Vector3(wx, h - 0.28 - 0.48, wz));
  }
  // Förderwagen auf zwei Gleisstücken, weit weg vom Eingang
  const far = rails.filter(r => Math.hypot(r[0] - TS, r[1] - TS) > 4 * TS);
  for (let k = 0; k < 2 && far.length; k++) { const r = far.splice(Math.floor(R.next() * far.length), 1)[0]; add('wagen', r[0], 0.1, r[1], r[2] + (R.next() < 0.5 ? 0 : Math.PI)); }
  // Kram in Kavernen (an einer Wand)
  let deko = 0;
  for (let z = 1; z < DUN.H - 1 && deko < 4; z++) for (let x = 1; x < DUN.W - 1 && deko < 4; x++) {
    if (DUN.t[I(x, z)] !== 1 || DUN.ceil[I(x, z)] < 3.6 || R.next() > 0.12) continue;
    for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as Vec2[]) if (tile(x + nx, z + nz) === 0) { add('deko', x * TS + nx * 0.7, 0, z * TS + nz * 0.7, Math.atan2(-nx, -nz)); deko++; break; }
  }
  for (const [name, list] of Object.entries(place)) instKit(name, list);
  return true;
}

// ---------- Einbauten (Ersatz ohne Modelle) ----------
const M = {
  steel: null as THREE.Material | null, dark: null as THREE.Material | null, lamp: null as THREE.Material | null, ore: null as THREE.Material | null,
};
function mats(ore: number) {
  M.steel = texMat(0x6a6259, 'hangar_metal', { roughness: 0.82, metalness: 0.25, flatShading: false }, 1); M.dark = texMat(0x2a2b2e, 'hangar_metal', { roughness: 0.8, metalness: 0.3, flatShading: false }, 1);
  M.lamp = new THREE.MeshBasicMaterial({ color: 0xffd9a0 }); M.ore = std(ore, { roughness: 0.3, metalness: 0.1, emissive: ore, emissiveIntensity: 0.22 });   // Erz als Kristall, kein Leuchtwürfel
}
function uvBox(g: THREE.BufferGeometry, sx: number, sy: number, sz: number, per = 1.6) {
  const uv = g.attributes.uv as THREE.BufferAttribute, dims: Vec2[] = [[sz, sy], [sz, sy], [sx, sz], [sx, sz], [sx, sy], [sx, sy]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / per, uv.getY(i) * dims[f][1] / per); }
  return g;
}
function boxG(list: THREE.BufferGeometry[], sx: number, sy: number, sz: number, x: number, y: number, z: number, ry = 0, rx = 0) {
  const g = uvBox(new THREE.BoxGeometry(sx, sy, sz), sx, sy, sz); g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, 0)), new THREE.Vector3(1, 1, 1)));
  list.push(g);
}
function merged(list: THREE.BufferGeometry[], m: THREE.Material) {
  if (!list.length) return null;
  const mesh = new THREE.Mesh(mergeGeometries(list, false)!, m); mesh.userData.sh = false; mesh.frustumCulled = false;
  for (const g of list) g.dispose();
  return mesh;
}
function buildProps(plan: Plan, R: ReturnType<typeof rng>) {
  const st: THREE.BufferGeometry[] = [], dk: THREE.BufferGeometry[] = [], lm: THREE.BufferGeometry[] = [], or: THREE.BufferGeometry[] = [];
  lamps = [];
  for (let z = 1; z < DUN.H - 1; z++) for (let x = 1; x < DUN.W - 1; x++) {
    if (DUN.t[I(x, z)] !== 1) continue;
    const e = tile(x + 1, z) > 0, w = tile(x - 1, z) > 0, s = tile(x, z + 1) > 0, n = tile(x, z - 1) > 0, h = DUN.ceil[I(x, z)], wx = x * TS, wz = z * TS;
    const alongX = e && w && !s && !n, alongZ = s && n && !e && !w;
    if ((alongX || alongZ) && h < 3.5) {
      // Ausbau: zwei Stützen und ein Träger quer zum Gang, an der Decke ein Rohr und ein Kabelkanal längs
      const ry = alongX ? 0 : Math.PI / 2, o = (a: number, b: number): [number, number] => (alongX ? [wx + a, wz + b] : [wx + b, wz + a]);
      if ((x + z) % 2 === 0) {
        for (const sd of [-1, 1]) { const [px, pz] = o(0, sd * (TS / 2 - 0.22)); boxG(st, 0.2, h - 0.75, 0.2, px, (h - 0.75) / 2 + 0.1, pz); boxG(dk, 0.32, 0.12, 0.32, px, 0.2, pz); }
        boxG(st, 0.24, 0.24, TS - 0.3, wx, h - 0.72, wz, alongX ? 0 : Math.PI / 2);
      }
      { const [px, pz] = o(0, TS / 2 - 0.5); boxG(dk, TS, 0.11, 0.11, px, h - 0.95, pz, ry); const [qx, qz] = o(0, -(TS / 2 - 0.5)); boxG(st, TS, 0.05, 0.16, qx, h - 0.9, qz, ry); }
    }
    // Erzadern: kleine leuchtende Splitter an Wänden
    if (R.next() < 0.22) {
      const dirs: Vec2[] = []; if (!e) dirs.push([1, 0]); if (!w) dirs.push([-1, 0]); if (!s) dirs.push([0, 1]); if (!n) dirs.push([0, -1]);
      if (dirs.length) { const d = dirs[Math.floor(R.next() * dirs.length)]; for (let k = 0; k < 3 + Math.floor(R.next() * 4); k++) boxG(or, 0.05 + R.next() * 0.08, 0.05 + R.next() * 0.1, 0.05 + R.next() * 0.08, wx + d[0] * (TS / 2 - 0.2) + (d[0] ? 0 : R.range(-1, 1)), 0.5 + R.next() * (h - 1), wz + d[1] * (TS / 2 - 0.2) + (d[1] ? 0 : R.range(-1, 1)), R.next() * 3, R.next() * 3); }
    }
  }
  for (const [x, z] of plan.lampsAt) {
    const h = DUN.ceil[I(x, z)], wx = x * TS, wz = z * TS;
    boxG(dk, 0.34, 0.08, 0.18, wx, h - 0.5, wz); boxG(lm, 0.28, 0.05, 0.12, wx, h - 0.56, wz); boxG(st, 0.03, 0.5, 0.03, wx, h - 0.25, wz);
    lamps.push(new THREE.Vector3(wx, h - 0.9, wz));
  }
  for (const [list, m] of [[st, M.steel], [dk, M.dark], [lm, M.lamp], [or, M.ore]] as [THREE.BufferGeometry[], THREE.Material][]) { const o = merged(list, m); if (o) group!.add(o); }
}
const TIERC = ['#aab4c0', '#5fd0ff', '#c070ff', '#ffb347'];
function buildCrate(tx: number, tz: number, big: boolean, idx: number, a: number, med = false): Crate {
  const kn = med ? 'sanikiste' : big ? 'tresorkiste' : 'kiste', kbody = kitPart(kn), lm0 = kitPart(kn + '_deckel');
  if (kbody && lm0) {
    const g = new THREE.Group(), lid = new THREE.Group(), hg = LID_HINGE[kn];
    g.add(kbody); lid.position.set(hg[0], hg[1], hg[2]); lid.add(lm0); g.add(lid);
    g.position.set(tx * TS, 0, tz * TS); g.rotation.y = a; group!.add(g);
    return { tx, tz, g, lid, open: false, big, idx, a, med };
  }
  const g = new THREE.Group(), s = big ? 1.5 : 1, col = med ? 0x3ad06a : big ? 0xffb347 : 0x5fd0ff;
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.9 * s, 0.5 * s, 0.6 * s), texMat(med ? 0x5a7460 : big ? 0x6a5a44 : 0x55606a, 'hangar_metal', { roughness: 0.7, metalness: 0.4, flatShading: false }, 1)); body.position.y = 0.25 * s; g.add(body);
  const lid = new THREE.Group(); lid.position.set(0, 0.5 * s, -0.3 * s);
  const lm = new THREE.Mesh(new THREE.BoxGeometry(0.94 * s, 0.12 * s, 0.64 * s), texMat(0x6a6f76, 'hangar_metal', { roughness: 0.65, metalness: 0.45, flatShading: false }, 1)); lm.position.set(0, 0.06 * s, 0.3 * s); lid.add(lm);
  const strip = new THREE.Mesh(new THREE.BoxGeometry(0.5 * s, 0.05 * s, 0.02), new THREE.MeshBasicMaterial({ color: col })); strip.position.set(0, 0.32 * s, 0.305 * s); g.add(strip);
  for (const sx of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.06 * s, 0.56 * s, 0.66 * s), std(0x191b1f, { roughness: 0.7, metalness: 0.6 })); b.position.set(0.4 * s * sx, 0.27 * s, 0); g.add(b); }
  g.add(lid); g.position.set(tx * TS, 0, tz * TS); g.rotation.y = a; group!.add(g);
  g.traverse((o: any) => { o.userData.sh = false; });
  return { tx, tz, g, lid, open: false, big, idx, a, med };
}
function buildFoe(tx: number, tz: number, boss: boolean): Foe {
  const vis = buildDrone(boss);
  if (vis) {
    group!.add(vis.g);
    const hp = (boss ? 260 : 34) * (1 + 0.3 * (DUN.danger - 1));
    return { id: boss ? 99 : 0, x: tx * TS, z: tz * TS, y: boss ? 1.95 : 1.5, hp, max: hp, g: vis.g, eye: new THREE.MeshBasicMaterial(), boss, cool: 1 + Math.random() * 2, aim: 0, alert: false, tx: tx * TS, tz: tz * TS, ph: Math.random() * 6, hit: 0, vis, atk: 0 };
  }
  const g = new THREE.Group(), s = boss ? 1.9 : 1, eye = new THREE.MeshBasicMaterial({ color: 0xff3020 });
  const shell = new THREE.Mesh(new THREE.IcosahedronGeometry(0.36 * s, 1), std(boss ? 0x2a2030 : 0x23262b, { roughness: 0.45, metalness: 0.85, flatShading: true })); g.add(shell);
  const e = new THREE.Mesh(new THREE.SphereGeometry(0.13 * s, 12, 8), eye); e.position.z = 0.3 * s; g.add(e);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.46 * s, 0.035 * s, 6, 20), std(0x555b64, { roughness: 0.4, metalness: 0.9 })); ring.rotation.x = Math.PI / 2; g.add(ring);
  for (let k = 0; k < 3; k++) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.05 * s, 0.3 * s, 0.22 * s), std(0x191b1f, { roughness: 0.6, metalness: 0.7 })); const a = k * 2.094; f.position.set(Math.cos(a) * 0.44 * s, -0.12 * s, Math.sin(a) * 0.44 * s); f.rotation.y = -a; g.add(f); }
  g.traverse((o: any) => { o.userData.sh = false; });
  group!.add(g);
  const hp = (boss ? 260 : 34) * (1 + 0.3 * (DUN.danger - 1));
  return { id: boss ? 99 : 0, x: tx * TS, z: tz * TS, y: boss ? 1.9 : 1.5, hp, max: hp, g, eye, boss, cool: 1 + Math.random() * 2, aim: 0, alert: false, tx: tx * TS, tz: tz * TS, ph: Math.random() * 6, hit: 0 };
}

// ---------- Waffe des Piloten ----------
// sfx: eigene Schussaufnahme (Schnellfeuer, audio.ts shotSfx) · kind: Patronenwaffe mit den Aufnahmen des Lyra-Pakets (audio.ts gunShot);
// die Energiewaffen (Impuls, Splitter) und der Schneidbrenner behalten den Laserton, die SMG ihre eigene Aufnahme.
// gw: Granatwerfer (granatwerfer.ts) – verschießt ein Geschoss statt eines Strahls; dmg ist der Schaden in der Mitte der Explosion
const WEAP: Record<string, { iv: number; n: number; spread: number; auto: boolean; col: string; snd: number; sfx?: string; kind?: GunKind; gw?: boolean }> = {
  waffe_pistole: { iv: 0.3, n: 1, spread: 0.008, auto: false, col: '#ffd9a0', snd: 1.5, kind: 'pistol' }, waffe_karabiner: { iv: 0.13, n: 1, spread: 0.018, auto: true, col: '#ffd9a0', snd: 1.25, kind: 'rifle' },
  waffe_smg: { iv: 0.075, n: 1, spread: 0.024, auto: true, col: '#ffd9a0', snd: 1.05, sfx: 'smg_shot' },
  waffe_flinte: { iv: 0.85, n: 7, spread: 0.075, auto: false, col: '#ffc080', snd: 0.8, kind: 'shotgun' }, waffe_impuls: { iv: 0.2, n: 1, spread: 0.006, auto: true, col: '#b090ff', snd: 1.9 },
  waffe_splitter: { iv: 0.24, n: 2, spread: 0.03, auto: true, col: '#c070ff', snd: 2.2 },
  // Lyra-Paket: Feuerrate und Kugelzahl aus lyra.json; die Streuung kommt aus dem Hitze-Modell (footgun.ts HEAT), spread ist nur der Ruhewert
  waffe_sp12: { iv: 0.16, n: 1, spread: 0.022, auto: false, col: '#ffd9a0', snd: 1.5, kind: 'pistol' },
  waffe_kg30: { iv: 0.12, n: 1, spread: 0.022, auto: true, col: '#ffd9a0', snd: 1.25, kind: 'rifle' },
  waffe_tf8: { iv: 0.5, n: 9, spread: 0.052, auto: false, col: '#ffc080', snd: 0.8, kind: 'shotgun' },
  waffe_gw40: { iv: 0.8, n: 1, spread: 0.006, auto: false, col: '#ffc080', snd: 0.7, gw: true },      // ShooterGame: Feuerpause 0,8 s
};
for (const k in HW) WEAP['waffe_' + k] = HW[k].schuss;      // Kolbrück, Voltmark (data/handwaffen.ts)
HW_NEU.push((k, w) => { WEAP['waffe_' + k] = w.schuss; });      // an der Werkbank umgebaute Waffen
const WERFER = { iv: 0.5, n: 1, spread: 0.008, auto: false, col: '#ffc080', snd: 0.7, gw: true, dmg: 70, name: 'Granatwerfer', sfx: undefined as string | undefined, kind: undefined as GunKind | undefined };      // unter dem Lauf (Taste N, footgun.ts gunWerfer)
export const weapon = () => {
  if (GUN.werfer) return WERFER;
  const id = P.gear?.waffe || '', d = gearDef(id), w = WEAP[id];
  return w && d ? { ...w, dmg: (d.st?.schaden || 6) / (w.n > 1 ? w.n * 0.45 : 1), name: d.n } : { iv: 0.42, n: 1, spread: 0.012, auto: false, col: '#ffb060', snd: 2.6, dmg: 5, name: 'Schneidbrenner', sfx: undefined as string | undefined, kind: undefined as GunKind | undefined, gw: undefined as boolean | undefined };
};
/** Schussgeräusch der Handwaffe (Mine und Planet) */
export function shotSound(w: { snd: number; sfx?: string; kind?: GunKind; gw?: boolean }) {
  if (w.gw) { launcherShot(); return; }
  if (hwSchussTon(P.gear?.waffe || '')) return;      // Kolbrück, Voltmark, Holtbrand: eigener Schuss je Modell (hwTon.ts)
  const laser = () => sfx('gun', 0.32, w.snd, () => snd(900, 0.06, 'square', 0.04, -500));
  if (w.kind && gunWert()?.leise) gunShot(w.kind, 0.2, 1.22 + Math.random() * 0.06, laser);      // Schalldämpfer
  else if (w.kind) gunShot(w.kind, 0.55, 0.97 + Math.random() * 0.06, laser);      // bis die Aufnahmen geladen sind: der alte Ton
  else if (w.sfx) shotSfx(w.sfx, 0.5, 0.96 + Math.random() * 0.08, () => sfx('gun', 0.32, w.snd));   // SMG: eigene Aufnahme, Schnellfeuer
  else laser();
}
function buildGun() {
  const g = new THREE.Group(), c1 = new THREE.MeshBasicMaterial({ color: 0x1b1d21 }), c2 = new THREE.MeshBasicMaterial({ color: 0x2c3036 }), c3 = new THREE.MeshBasicMaterial({ color: 0x0e0f11 }), c4 = new THREE.MeshBasicMaterial({ color: 0x4a4f57 });
  const long = !!P.gear?.waffe && P.gear.waffe !== 'waffe_pistole', L = long ? 0.42 : 0.2;
  const add = (m: THREE.Material, geo: THREE.BufferGeometry, x: number, y: number, z: number, rx = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.x = rx; g.add(o); return o; };
  add(c2, new THREE.BoxGeometry(0.036, 0.05, L), 0, 0, -L / 2);                                   // Gehäuse
  add(c1, new THREE.BoxGeometry(0.04, 0.022, L * 0.9), 0, -0.034, -L / 2);                         // Unterteil
  add(c3, new THREE.BoxGeometry(0.03, 0.11, 0.045), 0, -0.085, 0.0, 0.28);                         // Griff
  add(c3, new THREE.CylinderGeometry(0.011, 0.011, long ? 0.22 : 0.07, 10), 0, 0.008, -L - (long ? 0.1 : 0.03), Math.PI / 2);   // Lauf
  add(c4, new THREE.CylinderGeometry(0.015, 0.015, 0.04, 10), 0, 0.008, -L - (long ? 0.2 : 0.065), Math.PI / 2);              // Mündung
  for (let i = 0; i < (long ? 7 : 3); i++) add(c3, new THREE.BoxGeometry(0.03, 0.008, 0.016), 0, 0.03, -0.04 - i * 0.045);     // Schiene
  add(c1, new THREE.BoxGeometry(0.012, 0.022, 0.012), 0, 0.045, -L + 0.02); add(c1, new THREE.BoxGeometry(0.024, 0.02, 0.012), 0, 0.044, -0.03);
  if (long) { add(c3, new THREE.BoxGeometry(0.028, 0.12, 0.05), 0, -0.1, -0.17, -0.12); add(c1, new THREE.BoxGeometry(0.034, 0.035, 0.16), 0, -0.012, 0.09); add(c4, new THREE.BoxGeometry(0.038, 0.008, 0.1), 0, -0.006, -0.3); }
  g.traverse((o: any) => { o.userData.sh = false; o.frustumCulled = false; });
  return g;
}

// ---------- Eingänge auf der Oberfläche ----------
export function buildDungeonEntrances(sector: string, heightAt: (x: number, z: number) => number, liquidLevel: number) {
  ENTR = []; koerperWeg('mine:');
  const pl = PLANETS[sector]; if (!pl) return;
  const R = rng(hashStr(sector + ':minen'));
  const names = ['Alte Sohle', 'Schacht Tiefe Ader', 'Stollen Nordwand', 'Grube Stillstand', 'Schacht Dreizehn', 'Verlassener Vortrieb'];
  for (let k = 0, tries = 0; k < 3 && tries < 200; tries++) {
    const a = R.next() * 6.283, d = 700 + R.next() * 1900, x = Math.cos(a) * d, z = Math.sin(a) * d, h = heightAt(x, z);
    if (h < liquidLevel + 3 || Math.abs(heightAt(x + 8, z) - h) + Math.abs(heightAt(x, z + 8) - h) > 5) continue;
    if (ENTR.some(e => Math.hypot(e.x - x, e.z - z) < 500)) continue;
    const yaw = Math.atan2(-x, -z);
    ENTR.push({ id: sector + ':' + k, x, y: h, z, yaw, size: 7 + k * 2, name: names[Math.floor(R.next() * names.length)] });
    // Stolleneingang: Portal mit Förderturm aus dem Baukasten (Mine_Kit), sonst einfacher Betonrahmen
    const kp = kitPart('portal');
    if (kp) { kp.position.set(x, h, z); kp.rotation.y = yaw; scene.add(kp); world.extras.push(kp); bauKoerper('mine:' + k, kp); k++; continue; }      // fest zu Fuß (koerper.ts)
    const g = new THREE.Group(), con = texMat(0x8a8c8e, 'hangar_wall', { roughness: 0.92, metalness: 0.05, flatShading: false }, 1), dk = texMat(0x3a3c40, 'hangar_metal', { roughness: 0.75, metalness: 0.4, flatShading: false }, 1), amb = std(0xb8862c, { roughness: 0.7, metalness: 0.2 });
    const add = (m: THREE.Material, sx: number, sy: number, sz: number, px: number, py: number, pz: number, rx = 0) => { const o = new THREE.Mesh(uvBox(new THREE.BoxGeometry(sx, sy, sz), sx, sy, sz, 3.2), m); o.position.set(px, py, pz); o.rotation.x = rx; g.add(o); return o; };
    add(con, 1.6, 6.5, 5, -4.2, 2.6, -1); add(con, 1.6, 6.5, 5, 4.2, 2.6, -1); add(con, 10, 1.6, 5.6, 0, 6.4, -1); add(con, 10, 7, 1.2, 0, 2.8, -3.6); add(con, 11, 0.5, 9, 0, -0.15, 1.5);
    add(dk, 6.8, 5.4, 0.4, 0, 2.7, -2.6); add(amb, 6.8, 0.22, 0.42, 0, 5.52, -2.58); add(amb, 0.22, 5.4, 0.42, -3.3, 2.7, -2.58); add(amb, 0.22, 5.4, 0.42, 3.3, 2.7, -2.58);
    add(dk, 0.3, 9, 0.3, 6.2, 4.5, 2); add(new THREE.MeshBasicMaterial({ color: 0xff5030 }), 0.5, 0.5, 0.5, 6.2, 9.2, 2);
    for (let i = 0; i < 5; i++) add(i % 2 ? dk : amb, 1.9, 0.5, 0.2, -3.8 + i * 1.9, 7.5, 1.72);
    g.position.set(x, h, z); g.rotation.y = yaw;
    scene.add(g); world.extras.push(g); bauKoerper('mine:' + k, g);
    k++;
  }
}
// Eingang in Reichweite des Rovers (für die Taste E)
export function nearEntrance(px: number, pz: number): Entrance | null {
  for (const e of ENTR) { const d = Math.hypot(e.x - px, e.z - pz); if (d < 700) preloadMineAlt(); if (d < 18) return e; }
  return null;
}
export const dungeonEntrances = () => ENTR;

// ---------- Beute ----------
function lootId(R: () => number, big: boolean): string {
  // Stufe nach Gefahr des Sektors; die große Kiste liegt eine Stufe höher. Legendäres nur in der großen Kiste und selten.
  const r = R(), dg = DUN.danger;
  let tier = r < 0.5 - dg * 0.06 ? 0 : r < 0.86 - dg * 0.05 ? 1 : 2;
  if (big) tier = Math.min(3, tier + 1 + (R() < 0.08 + dg * 0.03 ? 1 : 0));
  tier = Math.min(tier, big ? 3 : 2);
  const poolIds = beuteTopf(GEAR_IDS.filter(id => { const d = gearDef(id)!; return d.rar === tier && !['sw_lanze', 'sy_orakel', 'waffe_splitter', 'helm_kristall'].includes(id); }), R);
  return poolIds[Math.floor(R() * poolIds.length)] || 'fund_datenkern';
}
// ---------- Bergbau mit der Hand (seit 2026-11-24, Konzept docs/konzept-welt-und-leben.md Punkt 8) ----------
// Kristalladern an den Stollenwänden, je Mine fest (Zufall aus der Kennung), in der Erzart des Planeten (selten Ferrit, je gefährlicher desto
// öfter). Mit dem Handbohrer im Werkzeugplatz E halten: 3 s (Abbau-Ausrüstung beschleunigt), dann 1–3 Kristalle in den Rucksack.
// Abgebaute Adern bleiben eine Stunde leer (P.adern: Zeitpunkt je Ader).
interface Ader { idx: number; x: number; z: number; g: THREE.Group; ore: string; done: boolean }
const KRISTALL: Record<string, [string, number]> = { erz: ['fund_k_eisen', 0xb0583a], kupfer: ['fund_k_kupfer', 0xd08040], titan: ['fund_k_titan', 0xa8b8c8], iridium: ['fund_k_iridium', 0x7a8aff],
  erden: ['fund_k_erden', 0x5ad0a0], eis: ['fund_k_eis', 0x9ad8ff], helium: ['fund_k_eis', 0x9ad8ff], ferrit: ['fund_k_ferrit', 0xff4a6a] };
let mineAt: Ader | null = null, mineT = 0, sparkT = 0;
function buildAdern(e: Entrance, n: number, frei: Vec2[] = []) {
  DUN.adern = [];
  if (!n || !group) return;
  const W = DUN.W, H = DUN.H, t = DUN.t, R = rng(hashStr(e.id + ':adern')), sector = e.id.split(':')[0], pl = PLANETS[sector];
  const tab = Object.entries((pl && PTYPE[pl.type].ore) || { erz: 1 }) as [string, number][], sum = tab.reduce((s, [, w]) => s + w, 0);
  const pick = () => { if (R.next() < 0.04 + 0.03 * DUN.danger) return 'ferrit'; let r = R.next() * sum; for (const [k, w] of tab) { r -= w; if (r <= 0) return k; } return tab[0][0]; };
  // Gangfelder mit Fels daneben, weit genug vom Eingang und voneinander
  const cand: [number, number, number, number][] = [];
  for (let z = 1; z < H - 1; z++) for (let x = 1; x < W - 1; x++) {
    if (t[z * W + x] !== 1 || Math.hypot(x - 1, z - 1) < 4 || frei.some(q => Math.abs(q[0] - x) + Math.abs(q[1] - z) <= 2)) continue;      // nicht an Kisten, Schaltern, Tor
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (t[(z + dz) * W + x + dx] === 0) { cand.push([x, z, dx, dz]); break; }
  }
  const got: [number, number, number, number][] = [];
  for (let k = 0; k < cand.length * 3 && got.length < n; k++) { const c = cand[Math.floor(R.next() * cand.length)]; if (got.every(q => Math.abs(q[0] - c[0]) + Math.abs(q[1] - c[1]) > 5)) got.push(c); }
  const now = Date.now(), st = (P.adern ||= {});
  got.forEach(([x, z, dx, dz], idx) => {
    const k = pick(), [ore, col] = KRISTALL[k] || KRISTALL.erz;
    const mat = std(col, { roughness: 0.22, metalness: 0.15, emissive: col, emissiveIntensity: 0.35, flatShading: true });
    const base = std(0x3a3632, { roughness: 0.9, metalness: 0.05, flatShading: true });
    const g = new THREE.Group(), wx = x * TS + dx * (TS / 2 - 0.15), wz = z * TS + dz * (TS / 2 - 0.15), y0 = 0.5 + R.next() * 0.9;
    g.position.set(wx, y0, wz); g.rotation.y = Math.atan2(-dx, -dz);      // schaut in den Gang
    const sockel = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 0), base); sockel.scale.set(1.2, 0.8, 0.5); g.add(sockel);
    for (let i = 0; i < 7; i++) {
      const len = 0.25 + R.next() * 0.55, r = 0.05 + R.next() * 0.07;
      const pr = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.25, r, len, 6), mat);
      pr.geometry.translate(0, len / 2, 0);
      pr.position.set((R.next() - 0.5) * 0.55, (R.next() - 0.5) * 0.4, 0.12);
      pr.rotation.set(Math.PI / 2 - 0.5 + R.next() * 0.6, 0, (R.next() - 0.5) * 1.6);
      g.add(pr);
    }
    g.traverse((o: any) => { if (o.isMesh) o.castShadow = true; });
    group!.add(g);
    const key = e.id + ':' + idx, done = now - (st[key] || 0) < 3600000;
    if (done) g.scale.setScalar(0.35);
    DUN.adern.push({ idx, x: wx - dx * 0.6, z: wz - dz * 0.6, g, ore, done });
  });
}
function updateAbbau(dt: number) {
  const a = mineAt;
  if (!a) return;
  const on = keys.KeyE && !a.done && Math.hypot(a.x - DUN.x, a.z - DUN.z) < 2.2 && !DUN.dead;
  if (!on) { mineAt = null; loopVol('rover_drill', 0); return; }
  mineT += dt * gearFactor('abbau');
  loopVol('rover_drill', 0.28);
  if ((sparkT -= dt) <= 0) { sparkT = 0.07; const p = a.g.getWorldPosition(new THREE.Vector3()); impact(p.add(new THREE.Vector3((Math.random() - 0.5) * 0.4, (Math.random() - 0.3) * 0.4, (Math.random() - 0.5) * 0.4)), new THREE.Vector3(0, 0, 1), 'boden'); }
  DUN.prompt = 'Abbau … ' + Math.min(100, Math.round(mineT / 3 * 100)) + ' %';
  if (mineT < 3) return;
  const n = 1 + Math.floor(Math.random() * 3) + (gearFactor('abbau') > 1.2 && Math.random() < 0.5 ? 1 : 0), d = gearDef(a.ore)!;
  const put = addItem(a.ore, n);
  if (!put) say('Rucksack voll. Die Kristalle bleiben in der Wand.', '#ff6b5b');
  else { say('+' + put + ' ' + d.n, RARITY[d.rar].c); a.done = true; a.g.scale.setScalar(0.35); (P.adern ||= {})[DUN.e!.id + ':' + a.idx] = Date.now(); sfx('pickup', 0.6, 1.2, () => snd(900, 0.15, 'triangle', 0.05, 300)); saveGame(); }
  mineAt = null; loopVol('rover_drill', 0);
}
function say(t: string, c = '#dfe8f0') { DUN.msg.unshift({ t, c, life: 6 }); if (DUN.msg.length > 5) DUN.msg.pop(); }
export const dungeonSay = say;
export const dungeonHurt = (d: number) => hurtPlayer(d);
// Alarm (Geschichte): n Wächter erscheinen auf dem Weg zwischen Pilot und Ausgang und wissen, wo er ist. Gibt zurück, wie viele es wurden.
export function dungeonAlarm(n: number) {
  if (!DUN.active || !group) return 0;
  const dE = new Int16Array(DUN.W * DUN.H); flood(DUN.exit[0], DUN.exit[1], dE, true);
  const px = Math.round(DUN.x / TS), pz = Math.round(DUN.z / TS), dP = inb(px, pz) ? dE[I(px, pz)] : -1, cand: Vec2[] = [];
  for (let z = 1; z < DUN.H - 1; z++) for (let x = 1; x < DUN.W - 1; x++) {
    if (DUN.t[I(x, z)] !== 1 || dE[I(x, z)] < 3) continue;
    const far = Math.abs(x - px) + Math.abs(z - pz);
    if (far < 4 || (dP > 0 && dE[I(x, z)] > dP - 2)) continue;      // nicht direkt am Piloten, und näher am Ausgang als er
    cand.push([x, z]);
  }
  const got: Vec2[] = [];
  for (let k = 0; k < n * 12 && got.length < n && cand.length; k++) {
    const c = cand[Math.floor(Math.random() * cand.length)];
    if (got.every(g => Math.abs(g[0] - c[0]) + Math.abs(g[1] - c[1]) > 3)) got.push(c);
  }
  got.forEach((c, i) => { const f = buildFoe(c[0], c[1], false); f.id = 200 + DUN.foes.length + i; f.alert = true; DUN.foes.push(f); });
  return got.length;
}
// shared: ein Mitspieler hat die Kiste geöffnet – Deckel geht auf, man bekommt seinen eigenen Anteil (Verbandskasten heilt nur den Öffner)
function openCrate(c: Crate, shared = false) {
  if (c.open) return;
  const st = P.dungeons![DUN.e!.id], pre = shared ? 'Geteilte Beute: ' : '';
  if (c.med) { if (!shared) { DUN.hp = Math.min(DUN.maxHp, DUN.hp + 45); say('Verbandskasten: +45 Leben', '#3ad06a'); sfx('aufheben_heilung0', 0.5); } }
  else {
    const R = rng(hashStr(DUN.e!.id + ':' + c.idx + ':' + st.t)), id = lootId(R.next, c.big), d = gearDef(id)!;
    if (!canAdd(id)) {
      if (!shared) { say('Rucksack voll. Die Kiste bleibt zu.', '#ff6b5b'); snd(180, 0.2, 'square', 0.04, -60); return; }
      say('Ein Mitspieler hat eine Kiste geöffnet – dein Rucksack ist voll, dein Anteil verfällt.', '#ff6b5b');
    } else {
      const cr = Math.round((c.big ? 600 : 60) * (1 + DUN.danger * 0.6) * (0.7 + R.next() * 0.6));
      addItem(id, 1); P.credits += cr; P.earned += cr;
      say(`${pre}${d.n} (${RARITY[d.rar].n})`, TIERC[d.rar]); say(`+${cr} Credits`, '#ffb347');
      if (c.big) { const f = R.next() < 0.5 ? 'fund_relikt' : 'fund_datenkern'; if (addItem(f, 1)) say(gearDef(f)!.n, TIERC[gearDef(f)!.rar]); }
    }
  }
  c.open = true; if (!st.open.includes(c.idx)) st.open.push(c.idx);
  sfx('pickup', shared ? 0.4 : 0.7, 1, () => snd(700, 0.2, 'triangle', 0.05, 300)); if (!c.med) sfx('aufheben_munition0', shared ? 0.25 : 0.45); saveGame();      // Kiste durchwühlt (ShooterGame)
  if (!shared) coopSend('mcr', { e: DUN.e!.id, i: c.idx });
}
// Schalter umlegen: how = 'self' (selbst), 'mate' (Mitspieler), 'sync' (Stand beim Dazukommen, ohne Meldung)
function flipSwitch(si: number, how: 'self' | 'mate' | 'sync') {
  const sw = DUN.sws[si]; if (!sw || sw.on || !DUN.e) return;
  sw.on = true; sw.scr.color.set(0x3ad06a);
  const lv = sw.g.getObjectByName('hebel'); if (lv) lv.rotation.x = 0.7;
  const st = P.dungeons![DUN.e.id]; if (!(st.sws || []).includes(si)) st.sws = [...(st.sws || []), si];
  const left = DUN.sws.filter(q => !q.on).length, who = how === 'mate' ? 'Ein Mitspieler hat einen Schalter umgelegt. ' : SH() ? 'Sicherung gezogen. ' : 'Schalter umgelegt. ';
  if (left === 0) { DUN.door!.open = true; st.sw = true; if (how !== 'sync') { say(AR() ? 'Alle Riegel gelöst. Das Tor zum Speicherkern fährt auf.' : SH() ? 'Alle Sicherungen gezogen. Das Schott zum Sprungkern fährt auf.' : WR() ? 'Alle Schalter umgelegt. Das Schott zur Brücke fährt auf.' : 'Alle Schalter umgelegt. Das Tor zum Tresor fährt auf.', '#3ad06a'); sfx('door_open', 0.7, 0.7, () => snd(200, 0.6, 'sawtooth', 0.05, 80)); } }
  else if (how !== 'sync') { say(`${who}Noch ${left} bis ${AR() ? 'zum Speicherkern' : SH() ? 'zum Sprungkern' : WR() ? 'zur Brücke' : 'zum Tresor'}.`, '#ffb347'); snd(520, 0.2, 'square', 0.04, 200); }
  saveGame();
  if (how === 'self') coopSend('msw', { e: DUN.e.id, i: si });
}
// eigener Stand an neue Mitspieler: umgelegte Schalter, offene Kisten
function sendFull() {
  if (!DUN.e) return;
  coopSend('mfull', { e: DUN.e.id, since: grp.mine, sw: DUN.sws.map((q, i) => (q.on ? i : -1)).filter(i => i >= 0), cr: DUN.crates.filter(c => c.open).map(c => c.idx) });
}
// Geschoss eines Wächters (beim Gastgeber erzeugt, bei allen anderen aus seinem Ereignis)
// seit 2026-11-19: Energiebolzen mit Kern, Leuchten und Schweif, Mündungsblitz und eigener Drohnenton (footfx.ts)
function spawnBolt(x: number, y: number, z: number, vx: number, vy: number, vz: number, dmg: number, boss: number) {
  const col = boss ? '#c070ff' : '#ff5a30', m = makeBolt(col, boss ? 0.1 : 0.065); scene.add(m);
  m.position.set(BASE.x + x, BASE.y + y, BASE.z + z); orientBolt(m, vx, vy, vz);
  DUN.bolts.push({ m, x, y, z, vx, vy, vz, life: 4, dmg, col, big: !!boss });
  const l = Math.hypot(vx, vy, vz) || 1; droneFire(BASE.x + x, BASE.y + y, BASE.z + z, col, vx / l, vy / l, vz / l, !!boss);
}
const sameMine = (m: any) => DUN.active && !!DUN.e && m.e === DUN.e.id;
onCoop('mfull', m => {
  if (!sameMine(m)) return;
  if (isFinite(+m.since)) grp.since.set(+m.from, +m.since);
  for (const i of Array.isArray(m.sw) ? m.sw : []) flipSwitch(+i, 'sync');
  for (const idx of Array.isArray(m.cr) ? m.cr : []) { const c = DUN.crates.find(q => q.idx === +idx); if (c && !c.open) { c.open = true; const st = P.dungeons![DUN.e!.id]; if (!st.open.includes(c.idx)) st.open.push(c.idx); } }
});
onCoop('msw', m => { if (sameMine(m)) flipSwitch(+m.i, 'mate'); });
onCoop('mcr', m => { if (!sameMine(m)) return; const c = DUN.crates.find(q => q.idx === +m.i); if (c) openCrate(c, true); });
// Treffer eines Mitspielers (nur der Gastgeber wertet)
onCoop('mh', m => {
  if (!sameMine(m) || !amHost(mates.keys())) return;
  const fo = DUN.foes.find(f => f.id === +m.i); if (!fo) return;
  fo.hp -= clamp(+m.d || 0, 0, 200); fo.hit = 0.12; fo.lh = +m.from || 0;
  if (!fo.alert) droneBark('alarm', Math.hypot(fo.x - DUN.x, fo.z - DUN.z)); fo.alert = true;
});
// Stand der Wächter vom Gastgeber
onCoop('mst', m => {
  if (!sameMine(m) || !mates.has(m.from) || grp.host(mates.keys()) !== m.from) return;
  const first = coSynced !== m.from; coSynced = m.from;
  const seen = new Set<number>();
  for (const a of Array.isArray(m.f) ? m.f : []) {
    const fo = DUN.foes.find(f => f.id === a[0]); if (!fo) continue;
    seen.add(fo.id); fo.nx = +a[1]; fo.nz = +a[2]; if (first) { fo.x = fo.nx; fo.z = fo.nz; }
    fo.hp = Math.min(fo.hp, +a[3]) > 0 ? +a[3] : 0;
    const al = !!(a[4] & 1); if (al && !fo.alert && !first) droneBark('alarm', Math.hypot(fo.x - DUN.x, fo.z - DUN.z));
    fo.alert = al; fo.aim = a[4] & 2 ? 0.3 : 0;
  }
  // beim Gastgeber nicht mehr vorhanden: zerstört (beim ersten Abgleich ohne Explosion – war schon vorher weg)
  for (const fo of DUN.foes) if (!seen.has(fo.id)) fo.hp = first ? -999 : Math.min(fo.hp, 0);
  for (const ev of Array.isArray(m.ev) ? m.ev : []) {
    if (ev[0] === 'b') spawnBolt(+ev[1], +ev[2], +ev[3], +ev[4], +ev[5], +ev[6], +ev[7], +ev[8]);
    else if (ev[0] === 'k' && +ev[2] === coopNet.id) { const fo = DUN.foes.find(f => f.id === +ev[1]); if (fo) fo.km = true; }      // Abschuss gehört mir
  }
});

// ---------- Betreten und Verlassen ----------
export function enterDungeon(e: Entrance) {
  const pl = PLANETS[P.sector], T = pl ? PTYPE[pl.type] : null;
  DUN.danger = e.danger ?? ((SECTOR[P.sector] && SECTOR[P.sector].danger) || 1);   // eigene Gefahrenstufe (Geschichte) oder die des Sektors
  P.dungeons = P.dungeons || {};
  let st = P.dungeons[e.id];
  // Eine erkundete Mine bleibt, wie man sie verlassen hat (Spieltest 2026-12-09: „nachdem man eine Mine erkundet hat, die Karte erkundet,
  // die Kisten bleiben leer und Tresor offen“). Bis dahin füllte sie sich nach 20 Minuten neu: volle Kisten, Schalter zurück, Karte verdeckt.
  if (!st) st = P.dungeons[e.id] = { t: Date.now(), open: [], sw: false };
  DUN.e = e; grp.reset();
  const seed = hashStr(e.id + ':plan'), plan = generate(seed, e.size), R = rng(seed + 7);
  karteLaden(st.seen);
  group = new THREE.Group(); group.position.copy(BASE); scene.add(group);
  const tint = new THREE.Color(T ? T.ground[1] : 0x8a8270).lerp(new THREE.Color(0x777777), 0.45).multiplyScalar(1.5);
  const calm = e.kind === 'schiff', wr = e.kind === 'wrack' || e.kind === 'archiv' || calm, thKey = e.kind === 'archiv' ? 'archiv' : calm ? 'schiff' : wr ? 'wrack' : pl?.type || 'fels';
  const alt = !wr && mineAltReady();         // Altbau aus den Megascans (mineAlt.ts), sonst die bisherige Mine
  if (!wr && !alt && mineAltLoading()) say('Altbau wird noch geladen, diesmal die alte Mine.', '#9aa7b4');
  const rock: THREE.Object3D = wr ? buildHull(seed % 1000) : buildRock(seed % 1000, tint, alt);
  const rocksOn = !wr && buildCaveRocks(seed, new THREE.Color(0.7, 0.67, 0.62).lerp(tint.clone().multiplyScalar(1 / 1.5), 0.4), alt ? (x, z) => lined(x, z) > 0 : undefined);
  const rm = (rock as THREE.Mesh).material;
  if (rocksOn && !Array.isArray(rm)) (rm as THREE.MeshStandardMaterial).color.setScalar(0.85);     // Hintergrund hinter den Felsen
  group.add(rock); WALL_R = rocksOn ? 0.58 : 0.42;
  const ORE: Record<string, number> = { fels: 0x40c0ff, wueste: 0xffb040, eis: 0x9fe8ff, vulkan: 0xff6030, asche: 0xb070ff, kristall: 0xd080ff };
  mats(ORE[pl?.type || 'fels'] || 0x40c0ff);
  if (wr) buildWreckProps(plan, R); else if (!(alt && buildAltProps(plan, R)) && !buildKitProps(plan, R)) buildProps(plan, R);
  buildTheme(thKey, R);
  // Kisten (schon geöffnete bleiben offen), dazu ein Verbandskasten auf halbem Weg
  DUN.crates = calm ? [] : plan.crates.map((c, i) => buildCrate(c[0], c[1], false, i, R.next() * 6.28, i === 1));
  if (!calm) DUN.crates.push(buildCrate(plan.vault[0], plan.vault[1] + 1, true, 99, Math.PI));
  for (const c of DUN.crates) if (st.open.includes(c.idx)) { c.open = true; c.lid.rotation.x = -1.9; }
  // Kristalladern an den Wänden (Bergbau mit der Hand), nicht in Wracks und Schiffen
  buildAdern(e, wr ? 0 : 6, [...plan.crates, plan.vault, ...plan.sws, plan.door]);
  // Tor und Schalter
  {
    const g = new THREE.Group(), fr = std(0x4a4f57, { roughness: 0.5, metalness: 0.85 }), dk = std(0x23262b, { roughness: 0.6, metalness: 0.7 });
    const kf = kitPart('tor'), kb = kitPart('tor_blatt');
    // Schild und Lampen nach außen (weg vom Tresor)
    const ox = plan.doorAx ? Math.sign(plan.door[0] - plan.vault[0]) : 0, oz = plan.doorAx ? 0 : Math.sign(plan.door[1] - plan.vault[1]);
    if (kf && kb) {
      g.add(kf); const wrap = new THREE.Group(); wrap.name = 'blatt'; wrap.position.y = 1.45; kb.position.y = -1.45; wrap.add(kb); g.add(wrap);
    } else {
      const slab = new THREE.Mesh(new THREE.BoxGeometry(TS - 0.3, 2.9, 0.3), dk); slab.position.y = 1.45; slab.name = 'blatt'; g.add(slab);
      for (const sx of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.3, 3.2, 0.5), fr); p.position.set(sx * (TS / 2 - 0.1), 1.6, 0); g.add(p); }
      const top = new THREE.Mesh(new THREE.BoxGeometry(TS, 0.3, 0.5), fr); top.position.y = 3.05; g.add(top);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(TS - 0.6, 0.12, 0.34), new THREE.MeshBasicMaterial({ color: 0xff3020 })); bar.position.y = 1.5; bar.name = 'riegel'; g.add(bar);
    }
    g.position.set(plan.door[0] * TS, 0, plan.door[1] * TS); g.rotation.y = kf ? Math.atan2(ox, oz) : plan.doorAx ? Math.PI / 2 : 0; g.traverse((o: any) => { o.userData.sh = false; }); group.add(g);
    DUN.door = { tx: plan.door[0], tz: plan.door[1], open: !!st.sw, k: st.sw ? 1 : 0, g, ax: plan.doorAx };
    DUN.sws = [];
    plan.sws.forEach((swp, si) => {
      const on = !!st.sw || !!(st.sws && st.sws.includes(si));
      const scr = new THREE.MeshBasicMaterial({ color: on ? 0x3ad06a : 0xff3020 }), sg = new THREE.Group();
      const ks = kitPart('schalter'), kh = kitPart('hebel');
      if (ks && kh) {
        // an die Rückwand der Sackgasse, Vorderseite zum offenen Gang
        let ox = 0, oz = 1;
        for (const [ax, az] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as Vec2[]) if (tile(swp[0] + ax, swp[1] + az) > 0) { ox = ax; oz = az; break; }
        sg.add(ks); const pane = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.14), scr); pane.position.set(-0.12, 1.42, 0.262); sg.add(pane);
        const lw = new THREE.Group(); lw.name = 'hebel'; lw.position.set(0, 0.8, 0.36); lw.rotation.x = on ? 0.7 : -0.5; lw.add(kh); sg.add(lw);
        sg.position.set(swp[0] * TS - ox * (TS / 2 - 0.5), 0, swp[1] * TS - oz * (TS / 2 - 0.5)); sg.rotation.y = Math.atan2(ox, oz);
      } else {
        const box = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.1, 0.4), dk); box.position.y = 0.55; sg.add(box);
        const pane = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.3, 0.05), scr); pane.position.set(0, 0.9, 0.2); pane.rotation.x = -0.4; sg.add(pane);
        const lever = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.4, 0.08), fr); lever.position.set(0.2, 1.2, 0.1); lever.rotation.x = on ? 0.7 : -0.7; lever.name = 'hebel'; sg.add(lever);
        sg.position.set(swp[0] * TS, 0, swp[1] * TS);
      } sg.traverse((o: any) => { o.userData.sh = false; }); group!.add(sg);
      DUN.sws.push({ tx: swp[0], tz: swp[1], on, scr, g: sg });
    });
    DUN.sw = DUN.sws[0] || null;
    // Fallen: Bodenplatte mit Leuchtrand; Gas (grün, Schwaden) oder Strom (blau, Funken), pulsierend
    DUN.traps = (calm ? [] : plan.traps).map((tp, ti) => {
      const kind: 'gas' | 'strom' = ti % 2 ? 'strom' : 'gas', g = new THREE.Group();
      const plate = new THREE.Mesh(new THREE.BoxGeometry(TS * 0.8, 0.06, TS * 0.8), std(0x2a2c30, { roughness: 0.6, metalness: 0.8 })); plate.position.y = 0.03; g.add(plate);
      const glow = new THREE.MeshBasicMaterial({ color: kind === 'gas' ? 0x2a6a20 : 0x20406a });
      for (const [w2, d2, x2, z2] of [[TS * 0.8, 0.06, 0, TS * 0.4], [TS * 0.8, 0.06, 0, -TS * 0.4], [0.06, TS * 0.8, TS * 0.4, 0], [0.06, TS * 0.8, -TS * 0.4, 0]]) { const e2 = new THREE.Mesh(new THREE.BoxGeometry(w2, 0.04, d2), glow); e2.position.set(x2, 0.07, z2); g.add(e2); }
      for (let k = 0; k < 6; k++) { const v = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.02, TS * 0.6), std(0x111214, { roughness: 0.8 })); v.position.set(-0.6 + k * 0.24, 0.065, 0); g.add(v); }
      const light = new THREE.PointLight(kind === 'gas' ? 0x60ff40 : 0x60a0ff, 0, 6, 2); light.position.y = 0.8; g.add(light);
      g.position.set(tp[0] * TS, 0, tp[1] * TS); g.traverse((o: any) => { o.userData.sh = false; }); group!.add(g);
      return { tx: tp[0], tz: tp[1], kind, ph: 0, off: (ti * 1.7) % 5, on: false, g, glow, light };
    });
  }
  // Förderkorb am Eingang
  {
    const kk = wr ? null : kitPart('korb');      // im Wrack: Schleusenplatte statt Förderkorb
    if (kk) {
      let ox = 1, oz = 0;
      for (const [ax, az] of [[1, 0], [0, 1], [-1, 0], [0, -1]] as Vec2[]) if (tile(plan.start[0] + ax, plan.start[1] + az) > 0) { ox = ax; oz = az; break; }
      kk.scale.setScalar(0.88); kk.position.set(plan.start[0] * TS, 0, plan.start[1] * TS); kk.rotation.y = Math.atan2(ox, oz); group.add(kk);
    }
    const g = new THREE.Group(), fr = std(0x4a4f57, { roughness: 0.5, metalness: 0.85 });
    if (kk) g.visible = false;
    const pl2 = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.12, 20), fr); pl2.position.y = 0.06; g.add(pl2);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.05, 6, 24), new THREE.MeshBasicMaterial({ color: 0x3ad06a })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.14; g.add(ring);
    for (let k = 0; k < 4; k++) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.8, 0.08), fr); p.position.set(Math.cos(k * 1.571 + 0.78) * 1.0, 1.4, Math.sin(k * 1.571 + 0.78) * 1.0); g.add(p); }
    g.position.set(plan.start[0] * TS, 0, plan.start[1] * TS); g.traverse((o: any) => { o.userData.sh = false; }); group.add(g);
    DUN.exit = plan.start;
  }
  // Wächter und der Wächterkern im Tresor
  DUN.foes = calm ? [] : plan.foes.map((f, i) => { const o = buildFoe(f[0], f[1], false); o.id = i; return o; });
  if (!calm && !st.open.includes(99)) DUN.foes.push(buildFoe(plan.vault[0], plan.vault[1], true));
  DUN.bolts = [];
  // Ziel der Geschichte (z. B. Flugschreiber): leuchtender Kasten auf einem Pult im Tresorraum
  DUN.goal = null;
  if (e.goal && !e.goal.got()) {
    let tx = plan.vault[0], tz = plan.vault[1];
    for (const [ax, az] of [[1, 0], [-1, 0], [0, -1], [1, 1], [-1, 1]] as Vec2[]) if (tile(plan.vault[0] + ax, plan.vault[1] + az) === 1 && !(ax === 0 && az === 1)) { tx += ax; tz += az; break; }
    const gg = new THREE.Group();
    const ped = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.85, 0.7), std(0x24272c, { roughness: 0.6, metalness: 0.7 })); ped.position.y = 0.425; gg.add(ped);
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.3, 0.34), std(0xd9601c, { roughness: 0.45, metalness: 0.35, emissive: 0x802000, emissiveIntensity: 0.5 })); box.position.y = 1.0; box.name = 'ziel'; gg.add(box);
    const lampe = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd060 })); lampe.position.set(0.18, 1.17, 0.1); lampe.name = 'blink'; gg.add(lampe);
    const pl3 = new THREE.PointLight(0xff9040, 6, 7, 1.8); pl3.position.y = 1.5; gg.add(pl3);
    gg.position.set(tx * TS, 0, tz * TS); gg.traverse((o: any) => { o.userData.sh = false; }); group.add(gg);
    DUN.goal = { tx, tz, g: gg };
  }
  // Licht: Welt aus, Stirnlampe und ein kleiner Vorrat an Lampenlichtern, die den nächsten Lampen folgen
  saved.amb = ambient.intensity; saved.sun = sun.intensity; saved.rim = rim.intensity; saved.near = camera.near; saved.far = camera.far;
  const fog = scene.fog as THREE.FogExp2 | null;
  const TH = THEME[thKey] || THEME.fels;
  if (fog) { saved.fogC = fog.color.getHex(); saved.fogD = fog.density; fog.color.set(TH.fog); fog.density = 0.048; }
  pool = [];
  for (let k = 0; k < 5; k++) { const l = new THREE.PointLight(TH.lamp, 0, 13, 1.6); group.add(l); pool.push(l); }
  const hell = gunWert()?.licht ?? 1;      // Waffenlicht (Werkbank)
  head = new THREE.SpotLight(0xe6eeff, 18 * hell, 38 * Math.sqrt(hell), 0.6, 0.55, 1.0); scene.add(head); scene.add(head.target);
  mflash = new THREE.PointLight(0xffb060, 0, 9, 1.6); scene.add(mflash);
  // Ich-Sicht mit ganzem Körper: Lampe und Mündungsblitz sitzen an der Kamera, also mitten in Hand und Waffe – aus der Nähe beleuchten sie
  // beides ungleichmäßig, und jede kleine Bewegung lässt es flackern. Der Körper bekommt stattdessen zwei eigene Lichter.
  head.userData.noBody = true; mflash.userData.noBody = true; head.layers.disable(BODY_LAYER); mflash.layers.disable(BODY_LAYER);
  bodyLamp = bodyOnly(new THREE.PointLight(0xdfe8f5, 1.5, 4, 1.2)); scene.add(bodyLamp);
  bodyFlash = bodyOnly(new THREE.PointLight(0xffb060, 0, 3, 1.4)); scene.add(bodyFlash);
  vm = buildViewModel(viewModelId(P.gear?.waffe));
  me = makeAvatar(figGear(), true); if (me) { me.s.g.visible = VIEW.tp; group.add(me.s.g); } resetTpCam();
  if (vm) { overlay.scene = vm.scene; overlay.camera = vm.cam; } else { gun = buildGun(); scene.add(gun); }
  tracer = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: 0xffe0a0, transparent: true, opacity: 0.9 })); tracer.frustumCulled = false; tracer.visible = false; scene.add(tracer);
  camera.near = 0.06; camera.far = 38; camera.updateProjectionMatrix();      // dahinter verschluckt der Nebel alles; ferne Felsbereiche fallen weg
  // Spieler
  DUN.x = plan.start[0] * TS; DUN.z = plan.start[1] * TS + 0.2; DUN.yaw = Math.PI; DUN.pitch = 0; DUN.vx = DUN.vz = 0;
  DUN.maxHp = 100 + gearStat('schutz') * 2; DUN.hp = DUN.maxHp; DUN.dead = 0; DUN.hurt = 0; DUN.kills = 0; DUN.msg = [];
  // dorthin blicken, wo der Gang weitergeht
  for (const [dx, dz, a] of [[1, 0, -Math.PI / 2], [0, 1, Math.PI], [-1, 0, Math.PI / 2], [0, -1, 0]] as [number, number, number][]) if (tile(1 + dx, 1 + dz)) { DUN.yaw = a; break; }
  DUN.active = true; G.mode = 'dungeon'; releaseAll(); clearParticles(); particleSize(0.3);
  document.getElementById('hud')?.classList.add('hidden');
  say(calm ? `${e.name}: Antrieb tot, nur Notlicht. Zieh die Sicherungen, dann fährt das Schott zum Sprungkern auf.` : e.kind === 'archiv' ? `${e.name}: ${DUN.foes.length} Wächter gemeldet. Löse die Speicherriegel, dann fährt das Tor zum Speicherkern auf.` : wr ? `${e.name}: ${DUN.foes.length} Wächter gemeldet. Leg die Notstromschalter um, dann fährt das Schott zur Brücke auf.` : `${e.name}: ${DUN.foes.length} Wächter gemeldet. Finde den Schalter, dann das Tor.`, '#ffb347');
  sfx('door_open', 0.6, 0.8, () => snd(160, 0.5, 'sawtooth', 0.05, -60));
  reveal();
}
export function leaveDungeon(died = false) {
  if (!DUN.active) return;
  karteMerken();
  if (me) me.s.g.removeFromParent();
  for (const f of mates.values()) dropRemote(f); mates.clear();
  if (group) { scene.remove(group); group.traverse((o: any) => { if (o.geometry) o.geometry.dispose(); }); group = null; }
  if (head) { scene.remove(head); scene.remove(head.target); head.dispose(); head = null; }
  if (gun) { scene.remove(gun); gun = null; }
  if (mflash) { scene.remove(mflash); mflash.dispose(); mflash = null; }
  if (bodyLamp) { scene.remove(bodyLamp); bodyLamp.dispose(); bodyLamp = null; }
  if (bodyFlash) { scene.remove(bodyFlash); bodyFlash.dispose(); bodyFlash = null; }
  overlay.scene = null; overlay.camera = null; vm = null; me = null;
  if (tracer) { scene.remove(tracer); tracer.geometry.dispose(); tracer = null; }
  for (const b of DUN.bolts) scene.remove(b.m);
  DUN.bolts = []; DUN.foes = []; DUN.crates = []; DUN.adern = []; mineAt = null; loopVol('rover_drill', 0); pool = []; chunks = []; coEv = []; coSynced = 0; clearFootFx();
  ambient.intensity = saved.amb; sun.intensity = saved.sun; rim.intensity = saved.rim;
  const fog = scene.fog as THREE.FogExp2 | null; if (fog) { fog.color.setHex(saved.fogC); fog.density = saved.fogD; }
  camera.near = saved.near; camera.far = saved.far; camera.updateProjectionMatrix();
  const le = DUN.e, toSpace = le?.kind === 'wrack' || le?.kind === 'schiff';
  DUN.active = false; DUN.goal = null; G.mode = toSpace ? 'play' : 'rover'; releaseAll(); clearParticles(); particleSize();
  if (document.pointerLockElement === gl && !(toSpace && settings.steer !== 'zeiger')) document.exitPointerLock();   // ins All mit direkter Lenkung: eingefangen lassen
  document.getElementById('hud')?.classList.remove('hidden');
  if (died) DUN.left = 6;
  saveGame();
  if (le) dunHooks.left(died, le.id);
}

// Aufgedeckte Karte je Mine im Spielstand (st.seen): ein Bit je Zelle, Base64
function karteLaden(b64?: string) {
  if (!b64) return;
  try { const bin = atob(b64); for (let i = 0; i < DUN.seen.length; i++) if ((bin.charCodeAt(i >> 3) >> (i & 7)) & 1) DUN.seen[i] = 1; } catch { /* alter oder kaputter Stand: Karte verdeckt */ }
}
let karteNeu = false, karteT = 0;
function karteMerken() {
  if (!karteNeu || !DUN.e || !P.dungeons?.[DUN.e.id]) return;
  const by = new Uint8Array((DUN.seen.length + 7) >> 3);
  for (let i = 0; i < DUN.seen.length; i++) if (DUN.seen[i]) by[i >> 3] |= 1 << (i & 7);
  let bin = ''; for (const b of by) bin += String.fromCharCode(b);
  P.dungeons[DUN.e.id].seen = btoa(bin); karteNeu = false;
}
// ---------- Ablauf je Bild ----------
function reveal() {
  const cx = Math.round(DUN.x / TS), cz = Math.round(DUN.z / TS);
  for (let z = cz - 3; z <= cz + 3; z++) for (let x = cx - 3; x <= cx + 3; x++) {
    if (!inb(x, z) || DUN.seen[I(x, z)]) continue;
    if (Math.abs(x - cx) + Math.abs(z - cz) <= 1 || los(DUN.x, DUN.z, x * TS, z * TS) || (tile(x, z) === 0 && (los(DUN.x, DUN.z, (x + Math.sign(cx - x) * 0.6) * TS, (z + Math.sign(cz - z) * 0.6) * TS)))) { DUN.seen[I(x, z)] = 1; karteNeu = true; }
  }
}
function hurtPlayer(d: number) {
  if (DUN.dead || TESTF.gott) return;
  const dmg = d * 100 / (100 + gearStat('schutz') * 3);
  DUN.hp -= dmg; DUN.hurt = 1; flinch(); hurtSound(d);
  if (DUN.hp <= 0) { DUN.hp = 0; DUN.dead = 2.2; say('Du bist zusammengebrochen. Der Förderkorb bringt dich nach oben.', '#ff6b5b'); }
}
// Was trifft ein Strahl von o in Richtung d bis zur Entfernung max? In den Koordinaten der Mine (Boden bei 0): Fels, Boden und Decke in
// kleinen Schritten, Wächter als Kugel.
function strahl(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, max: number, step = 0.25): { t: number; foe: Foe | null } {
  let tw = max;
  for (let t = Math.min(0.3, max); t < max; t += step) {
    const lx = ox + dx * t, ly = oy + dy * t, lz = oz + dz * t;
    if (ly < 0) { tw = Math.max(0.3, -oy / dy); break; }                  // Boden und Decke: genau die Stelle, nicht der Schritt dahinter
    if (ly > 5.4) { tw = Math.max(0.3, (5.4 - oy) / dy); break; }
    if (solidAt(lx, lz)) {                                               // Fels: zwischen den beiden Schritten halbieren
      let lo = Math.max(0, t - step), hi = t;
      for (let i = 0; i < 4; i++) { const m = (lo + hi) / 2; if (solidAt(ox + dx * m, oz + dz * m)) hi = m; else lo = m; }
      tw = Math.max(0.3, hi - (WALL_R > 0.5 ? 0.32 : 0)); break;
    }
  }
  let best: Foe | null = null, bt = tw;
  for (const f of DUN.foes) {
    const px = f.x - ox, py = f.y - oy, pz = f.z - oz, t = px * dx + py * dy + pz * dz;
    if (t < 0 || t > bt) continue;
    const r = (f.boss ? 0.8 : 0.48), qx = px - dx * t, qy = py - dy * t, qz = pz - dz * t;
    if (qx * qx + qy * qy + qz * qz < r * r) { bt = t; best = f; }
  }
  return { t: bt, foe: best };
}
/** in jedem Bild vor dem Schießen: Zielstrahl durch das Fadenkreuz und Zielpunkt für die Haltung der Figur (footgun.ts ZIEL, Weltkoordinaten) */
function zielen(dt: number) {
  const lk = lehnKopf(DUN.yaw);      // gelehnt: der Kopf steht zur Seite (lehnen.ts)
  zielStrahl(camera, BASE.x + DUN.x + lk.x, BASE.y + EYE() + lk.y, BASE.z + DUN.z + lk.z, DUN.yaw, DUN.pitch, VIEW.tp);
  const o = ZIEL.o, d = ZIEL.d;
  zielWeite(strahl(o.x - BASE.x, o.y - BASE.y, o.z - BASE.z, d.x, d.y, d.z, 40, 0.5).t, dt);
}
const _sd = new THREE.Vector3(), _sd2 = new THREE.Vector3();
function shoot() {
  const w = weapon();
  DUN.cool = w.iv; DUN.kick = 1; DUN.flash = 0.06; shotsN++; noteShot();
  shotSound(w); if (w.n > 1) camShake(0.32);
  const sp = gunSpread(w.spread);
  // Strahl der Kamera durch das Fadenkreuz, in den Koordinaten der Mine; E: Kopf der Figur
  const ox = ZIEL.o.x - BASE.x, oy = ZIEL.o.y - BASE.y, oz = ZIEL.o.z - BASE.z, Ex = ZIEL.eye.x - BASE.x, Ey = ZIEL.eye.y - BASE.y, Ez = ZIEL.eye.z - BASE.z;
  const c0 = strahl(ox, oy, oz, ZIEL.d.x, ZIEL.d.y, ZIEL.d.z, 60); zielWeite(c0.t, 0, true);      // die Waffe zeigt im Bild des Schusses genau auf den Zielpunkt
  flashDue = true;
  if (w.gw) {      // Granatwerfer: Geschoss knapp vor dem Kopf der Figur, gerichtet auf den Punkt unter dem Fadenkreuz (Koordinaten der Mine)
    const a = new THREE.Vector3(Ex, Ey - 0.12, Ez);
    const d = spreadDir(_sd2.set(ox, oy, oz).addScaledVector(ZIEL.d, Math.max(8, c0.t)).sub(a).normalize(), sp, _sd).clone();
    camShake(0.35);
    fireLauncher(a.addScaledVector(d, 0.5), d, mineEnv(), w.dmg);
    return;
  }
  for (let s = 0; s < w.n; s++) {
    // 1) entlang des Kamerastrahls (mit Streuung): der Zielpunkt dieser Kugel
    const d = spreadDir(ZIEL.d, sp, _sd);
    let h = strahl(ox, oy, oz, d.x, d.y, d.z, 60), ax = ox, ay = oy, az = oz;
    // 2) Außensicht: Ist der Weg vom Kopf der Figur dorthin frei? Sonst trifft die Kugel, was dazwischen steht
    if (ZIEL.tp) {
      const e = _sd2.set(ox + d.x * h.t - Ex, oy + d.y * h.t - Ey, oz + d.z * h.t - Ez), L = e.length();
      if (L > 1.2) {
        e.divideScalar(L);
        const h2 = strahl(Ex, Ey, Ez, e.x, e.y, e.z, L);
        if (h2.t < L - 0.8) { h = h2; ax = Ex; ay = Ey; az = Ez; d.copy(e); }
      }
    }
    const bt = h.t, best = h.foe, hp = new THREE.Vector3(BASE.x + ax + d.x * bt, BASE.y + ay + d.y * bt, BASE.z + az + d.z * bt);
    if (best && mates.size && !amHost(mates.keys())) { best.hit = 0.12; coopSend('mh', { e: DUN.e!.id, i: best.id, d: w.dmg }); impact(hp, d, 'metall'); G.hitMark = 0.12; }
    else if (best) { if (!best.alert) droneBark('alarm', Math.hypot(best.x - DUN.x, best.z - DUN.z)); best.hp -= w.dmg * gunFalloff(bt); best.hit = 0.12; best.lh = 0; best.alert = true; impact(hp, d, 'metall'); G.hitMark = 0.12; }
    else impact(hp, d, 'boden', w.col, undefined, mineNormal(hp, d, ax + d.x * bt, ay + d.y * bt, az + d.z * bt));
    shotTrail(hp, w.col, w.n > 1 ? 0.04 : 0.065);                    // Leuchtspur je Kugel: beginnt an der Mündung des Bildes (dungeonCamera)
    SHOT.end.copy(hp); SHOT.n++;
  }
}
/** nur für Prüfskripte: Endpunkt der letzten Kugel und Mündung, von der ihre Leuchtspur ausging */
export const SHOT = { end: new THREE.Vector3(), a: new THREE.Vector3(), n: 0 };
let flashDue = false;
// Flächennormale am Einschlag in der Mine (für das Einschussloch): Boden, sonst die getroffene Felswand (Kacheln, also entlang x oder z).
// Decke und Wände mit Abstand (WALL_R > 0,5: Treffpunkt liegt vor der Wand) bekommen keins. Legt hp am Boden auf die Bodenhöhe.
function mineNormal(hp: THREE.Vector3, d: THREE.Vector3, lx: number, ly: number, lz: number): THREE.Vector3 | null {
  if (ly <= 0.3) { hp.y = BASE.y + 0.005; return new THREE.Vector3(0, 1, 0); }
  if (ly >= 5.3 || WALL_R > 0.5) return null;
  if (Math.abs(d.x) > 0.05 && solidAt(lx + Math.sign(d.x) * 0.3, lz)) return new THREE.Vector3(-Math.sign(d.x), 0, 0);
  if (Math.abs(d.z) > 0.05 && solidAt(lx, lz + Math.sign(d.z) * 0.3)) return new THREE.Vector3(0, 0, -Math.sign(d.z));
  return null;
}
// Umgebung für Granate und Granatwerfer (granate.ts, granatwerfer.ts): Koordinaten der Mine, Boden bei 0, Fels und Decke fest
function mineEnv(): GwEnv {
  return { ground: () => 0, solid: (x, y, z) => y > 5.3 || solidAt(x, z), ox: BASE.x, oy: BASE.y, oz: BASE.z,
    hit: (x, y, z) => DUN.foes.some(f => Math.hypot(f.x - x, f.y - y, f.z - z) < (f.boss ? 0.85 : 0.55)),
    blast: (x, y, z, r, dmg) => {
      for (const f of DUN.foes) {
        const d = Math.hypot(f.x - x, f.y - y, f.z - z); if (d > r) continue;
        const dm = dmg * (1 - 0.7 * d / r);
        if (mates.size && !amHost(mates.keys())) { f.hit = 0.12; coopSend('mh', { e: DUN.e!.id, i: f.id, d: dm }); }
        else { f.hp -= dm; f.hit = 0.12; f.alert = true; f.lh = 0; G.hitMark = 0.12; }
      }
    } };
}
export function dungeonKey(code: string) {
  if (!DUN.active || DUN.dead) return;
  // Granate (granate.ts): rechnet in den Koordinaten der Mine, Boden bei 0, Fels und Decke sind fest
  if (code === 'KeyG') {
    if (throwGrenade(DUN.x, EYE(), DUN.z, DUN.yaw, DUN.pitch, mineEnv())) noteToss();
    return;
  }
  if (code === 'KeyE' && DUN.act) DUN.act();
}
export function updateDungeon(dt: number) {
  karteT += dt; if (karteT > 3) { karteT = 0; karteMerken(); }      // aufgedeckte Karte in den Spielstand (auch wenn das Spiel in der Mine geschlossen wird)
  if (!DUN.active || !group) return;
  updateAbbau(dt);
  DUN.locked = document.pointerLockElement === gl;
  if (!vm || vm.id !== viewModelId(P.gear?.waffe)) { const n = buildViewModel(viewModelId(P.gear?.waffe)); if (n) { vm = n; overlay.scene = n.scene; overlay.camera = n.cam; } }
  if (!DUN.locked && (grabT -= dt) <= 0) { grabT = 0.4; const ua = (navigator as any).userActivation; if (!ua || ua.isActive) { try { const r: any = gl.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch (e) { /* bleibt bei Zeigersteuerung */ } } }
  if (DUN.dead > 0) {
    DUN.dead -= dt;
    noteFoot(false, true);      // auch in der Ich-Sicht: Mitspieler sehen die Figur fallen
    if (VIEW.tp && me) { DUN.pitch += (-0.35 - DUN.pitch) * dt * 2; driveAvatar(me, dt, { x: DUN.x, y: 0, z: DUN.z, yaw: DUN.yaw, pitch: 0, vx: 0, vz: 0, dead: true, crouch: STANCE.crouch }); }
    else DUN.pitch += (-1.2 - DUN.pitch) * dt * 2;
    if (DUN.dead <= 0) leaveDungeon(true);
    return;
  }
  if (!DUN.locked && settings.steer === 'zeiger') {      // direkte Lenkung: ohne Zeiger kein Drehen
    const mx = clamp((mouse.x - view.W / 2) / (view.W / 2), -1, 1), my = clamp((mouse.y - view.H / 2) / (view.H / 2), -1, 1), dz = 0.14, sh = (v: number) => Math.sign(v) * Math.max(0, Math.abs(v) - dz) / (1 - dz);
    DUN.yaw -= sh(mx) * 2.4 * settings.sens * dt; DUN.pitch += (-sh(my) * 1.0 * (settings.invertY ? -1 : 1) - DUN.pitch) * Math.min(1, dt * 5);
  }
  // Laufen
  const f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0), s = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0);
  const run = !!(keys.ShiftLeft || keys.ShiftRight), sp = f || s ? footPace(f, s, run, 4.2, 6.4) * gearFactor('tempo') / Math.hypot(f, s) : 0, sy = Math.sin(DUN.yaw), cy = Math.cos(DUN.yaw), k = Math.min(1, dt * (f || s ? footAccel(10) : footBrake(13)));
  setIntent(DUN.yaw, f, s, run, dt);
  DUN.vx += ((-sy * f + cy * s) * sp - DUN.vx) * k; DUN.vz += ((-cy * f - sy * s) * sp - DUN.vz) * k;
  const dx = DUN.vx * dt, dzz = DUN.vz * dt, ox = DUN.x, oz = DUN.z;
  if (free(DUN.x + dx, DUN.z + dzz)) { DUN.x += dx; DUN.z += dzz; } else if (free(DUN.x + dx, DUN.z)) { DUN.x += dx; DUN.vz = 0; } else if (free(DUN.x, DUN.z + dzz)) { DUN.z += dzz; DUN.vx = 0; } else DUN.vx = DUN.vz = 0;
  const moved = Math.hypot(DUN.x - ox, DUN.z - oz), v = dt > 0 ? moved / dt : 0;
  DUN.walked += moved; stepT -= moved;
  if (stepT <= 0 && moved > 0) { stepT = v > 5 ? 2.1 : 1.6; schritt('fels', (v > 5 ? 0.5 : 0.34) * (STANCE.crouch ? 0.55 : 1)); }      // Felsboden (schritte.ts)
  updateLehnen(dt, DUN.dead <= 0 && v < 5, (sd, an) => { const p = lehnPunkt(DUN.yaw, sd, an); return free(DUN.x + p.x, DUN.z + p.z, 0.18); }, !DUN.act);      // Q / E gehalten (lehnen.ts)
  DUN.bob += (Math.sin(DUN.walked * 4.2) * Math.min(1, v / 4) * 0.045 - DUN.bob) * Math.min(1, dt * 14);
  if (moved > 0) reveal();
  // Schießen
  updateGrenades(dt, DUN.x, EYE() - 0.5, DUN.z, hurtPlayer);
  updateLauncher(dt, DUN.x, EYE() - 0.5, DUN.z, hurtPlayer);
  aimUpdate(dt, !DUN.dead, { still: Math.hypot(DUN.vx, DUN.vz) < 0.4, crouch: STANCE.crouch, air: false });
  DUN.cool -= dt; DUN.kick = Math.max(0, DUN.kick - dt * 7); DUN.flash -= dt; DUN.hurt = Math.max(0, DUN.hurt - dt * 1.6);
  const wp = weapon();
  gunUpdate(dt);
  zielen(dt);
  if (mouse.down && DUN.cool <= 0 && gunReady()) { shoot(); gunFired(); if (!wp.auto) mouse.down = false; }   // Magazin: footgun.ts
  if (tracer && tracer.visible && (tracerT -= dt) <= 0) tracer.visible = false;
  // Was liegt vor mir? (Kiste, Schalter, Förderkorb)
  DUN.prompt = ''; DUN.act = null;
  const near = (tx: number, tz: number, r = 2.2) => Math.hypot(tx * TS - DUN.x, tz * TS - DUN.z) < r;
  for (const a of DUN.adern) if (!a.done && Math.hypot(a.x - DUN.x, a.z - DUN.z) < 2.0) {
    const tool = P.gear?.werkzeug === 'werk_handbohrer';
    DUN.prompt = tool ? `${gearDef(a.ore)!.n}-Ader abbauen (E halten)` : `${gearDef(a.ore)!.n}-Ader · Handbohrer nötig (Ausrüster, Werkzeug)`;
    DUN.act = () => { if (tool) { mineAt = a; mineT = 0; } else say('Dafür brauchst du einen Handbohrer HB-1 im Werkzeugplatz (Ausrüster).', '#ffb347'); };
  }
  for (const c of DUN.crates) if (!c.open && near(c.tx, c.tz)) { DUN.prompt = c.med ? 'Verbandskasten öffnen' : c.big ? (AR() ? 'Großen Behälter öffnen' : WR() ? 'Spind der Kommandantin öffnen' : 'Tresorkiste öffnen') : AR() ? 'Behälter öffnen' : WR() ? 'Spind öffnen' : 'Kiste öffnen'; DUN.act = () => openCrate(c); }
  DUN.sws.forEach((sw, si) => {
    if (sw.on || !near(sw.tx, sw.tz)) return;
    DUN.prompt = `${SH() ? 'Sicherung ziehen' : 'Schalter umlegen'} (${DUN.sws.filter(q => q.on).length + 1}/${DUN.sws.length})`;
    DUN.act = () => flipSwitch(si, 'self');
  });
  // Fallen: alle 5 s für 1,8 s aktiv (vorher kurzes Warnblinken); wer darauf steht, nimmt Schaden
  for (const tr of DUN.traps) {
    tr.ph = (coopNow() + tr.off) % 5;
    const warn = tr.ph > 2.6 && tr.ph < 3.2, on = tr.ph >= 3.2;
    if (on && !tr.on) sfx(tr.kind === 'gas' ? 'laser' : 'shield_hit', 0.25, tr.kind === 'gas' ? 0.5 : 1.4, () => snd(tr.kind === 'gas' ? 140 : 900, 0.3, 'sawtooth', 0.03, -80));
    tr.on = on;
    const blink = warn ? (Math.sin(tr.ph * 30) > 0 ? 1 : 0.3) : on ? 1 : 0.25;
    tr.glow.color.setHex(tr.kind === 'gas' ? 0x60ff40 : 0x60a0ff).multiplyScalar(blink);
    tr.light.intensity = on ? 14 + Math.random() * 6 : warn ? 4 * blink : 0;
    if (on && Math.random() < 0.5) burst(tr.tx * TS + (Math.random() - 0.5) * 2, 0.3 + Math.random() * (tr.kind === 'gas' ? 1.6 : 0.4), tr.tz * TS + (Math.random() - 0.5) * 2, tr.kind === 'gas' ? '#7aff60' : '#9fd0ff', tr.kind === 'gas' ? 3 : 2, tr.kind === 'gas' ? 1.2 : 3, 0.4);
    if (on && Math.abs(DUN.x - tr.tx * TS) < TS * 0.42 && Math.abs(DUN.z - tr.tz * TS) < TS * 0.42) { hurtPlayer(dt * (tr.kind === 'gas' ? 14 : 22)); if (Math.random() < dt * 2) say(tr.kind === 'gas' ? 'Giftgas! Weg von der Platte.' : 'Stromschlag!', '#ff6b5b'); }
  }
  if (near(DUN.exit[0], DUN.exit[1], 1.6)) { DUN.prompt = AR() ? 'Schacht: zurück an die Oberfläche' : WR() ? 'Schleuse: zurück zum Schiff' : 'Förderkorb: zurück an die Oberfläche'; DUN.act = () => leaveDungeon(false); }
  if (DUN.goal && DUN.e?.goal) {
    const bl = DUN.goal.g.getObjectByName('blink'); if (bl) bl.visible = Math.sin(performance.now() / 180) > 0;
    if (near(DUN.goal.tx, DUN.goal.tz, 2.4)) {
      if (DUN.foes.some(f => f.boss)) DUN.prompt = 'Erst den Wächterkern zerstören';
      else { const gl2 = DUN.goal, en = DUN.e; DUN.prompt = en.goal!.label; DUN.act = () => { const z = gl2.g.getObjectByName('ziel'); if (z && !SH()) z.visible = false; if (SH()) gl2.g.traverse((o: any) => { if (o.isLight) o.intensity = 0; }); if (bl) bl.visible = false; DUN.goal = null; sfx('pickup', 0.8, 0.7, () => snd(500, 0.4, 'sine', 0.05, 400)); en.goal!.take(); }; }
    }
  }
  for (const c of DUN.crates) if (c.open && c.lid.rotation.x > -1.9) c.lid.rotation.x = Math.max(-1.9, c.lid.rotation.x - dt * 4);
  if (DUN.door && DUN.door.open && DUN.door.k < 1) {
    DUN.door.k = Math.min(1, DUN.door.k + dt * 0.5);
    const bl = DUN.door.g.getObjectByName('blatt'), rg = DUN.door.g.getObjectByName('riegel');
    if (bl) bl.position.y = 1.45 + DUN.door.k * 2.9; if (rg) rg.visible = false;
  }
  // Wächter
  pathT -= dt;
  if (pathT <= 0) {
    pathT = 0.4; flood(Math.round(DUN.x / TS), Math.round(DUN.z / TS), DUN.dist, false, [...mates.values()].filter(f => f.init).map(f => [Math.round(f.x / TS), Math.round(f.z / TS)] as Vec2));
    // Felsbereiche, die über den Weg weiter als 13 Kacheln entfernt sind (oder hinter dem geschlossenen Tor liegen), sieht man nicht
    for (const c of chunks) {
      let best = 9999;
      for (let z = c.z * 4; z < c.z * 4 + 4; z++) for (let x = c.x * 4; x < c.x * 4 + 4; x++) { const d = inb(x, z) ? DUN.dist[I(x, z)] : -1; if (d >= 0 && d < best) best = d; }
      const on = best <= 13; for (const m of c.meshes) m.visible = on;
    }
  }
  const client = mates.size > 0 && !amHost(mates.keys());
  const lk = lehnKopf(DUN.yaw), players: { x: number; z: number; eye: number }[] = [{ x: DUN.x + lk.x, z: DUN.z + lk.z, eye: EYE() + lk.y }];      // gelehnt: die Drohnen sehen den Kopf
  if (!client) for (const f of mates.values()) if (f.init) players.push({ x: f.x, z: f.z, eye: f.crouch ? 1.12 : 1.6 });
  for (let i = DUN.foes.length - 1; i >= 0; i--) {
    const fo = DUN.foes[i];
    if (fo.hp <= -900) { group.remove(fo.g); DUN.foes.splice(i, 1); continue; }   // schon vorher zerstört (Abgleich)
    if (fo.hp <= 0) {
      droneDeath(BASE.x + fo.x, BASE.y + fo.y, BASE.z + fo.z, () => BASE.y, !!fo.boss);
      // Abschussmarke und Serie nur für den, der getroffen hat (2026-11-25: Mitspieler sahen fremde Abschüsse im Fadenkreuz)
      if (client ? fo.km : !fo.lh) noteKill();
      if (!client && mates.size) coEv.push(['k', fo.id, fo.lh || coopNet.id]);
      group.remove(fo.g); DUN.foes.splice(i, 1); DUN.kills++; droneBark('tot', Math.hypot(DUN.x - fo.x, DUN.z - fo.z));
      if (fo.boss) say(AR() ? 'Wächterkern zerstört. Der Speicherkern ist frei.' : WR() ? 'Wächterkern zerstört. Die Brücke ist frei.' : 'Wächterkern zerstört. Der Tresor ist frei.', '#ffb347');
      continue;
    }
    // Ziel: der nächste Pilot, den der Wächter sieht (sonst der nächste überhaupt)
    let tg = players[0], td = Infinity, sees = false;
    for (const pl of players) { const dd = Math.hypot(pl.x - fo.x, pl.z - fo.z), sv = dd < 26 && los(fo.x, fo.z, pl.x, pl.z); if ((sv && !sees) || (sv === sees && dd < td)) { tg = pl; td = dd; sees = sv; } }
    const ddx = tg.x - fo.x, ddz = tg.z - fo.z, d = Math.max(0.01, td);
    fo.ph += dt; fo.hit = Math.max(0, fo.hit - dt);
    if (client) {
      // Mitspieler: nur dem Stand des Gastgebers folgen
      if (fo.nx !== undefined && fo.nz !== undefined) { const kk = Math.min(1, dt * 10); fo.x += (fo.nx - fo.x) * kk; fo.z += (fo.nz - fo.z) * kk; }
    } else {
      if (sees && d < (fo.boss ? 20 : 16)) { if (!fo.alert) droneBark('alarm', Math.hypot(DUN.x - fo.x, DUN.z - fo.z)); fo.alert = true; }
      const spd = fo.boss ? 1.6 : 2.6;
      let mx = 0, mz = 0;
      if (fo.alert) {
        if (sees) { const want = fo.boss ? 6 : 5.5; const k2 = d > want + 1 ? 1 : d < want - 1.5 ? -0.8 : 0; mx = ddx / d * k2 + (-ddz / d) * Math.sin(fo.ph * 0.9) * 0.6; mz = ddz / d * k2 + (ddx / d) * Math.sin(fo.ph * 0.9) * 0.6; }
        else {
          // dem Abstandsfeld folgen: zur Nachbarkachel, die näher an einem Piloten liegt
          const cx = Math.round(fo.x / TS), cz = Math.round(fo.z / TS), cur = DUN.dist[I(cx, cz)]; let bx = cx, bz = cz, bd = cur < 0 ? 9999 : cur;
          for (const [ax, az] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as Vec2[]) { const v2 = inb(cx + ax, cz + az) ? DUN.dist[I(cx + ax, cz + az)] : -1; if (v2 >= 0 && v2 < bd) { bd = v2; bx = cx + ax; bz = cz + az; } }
          const tx = bx * TS - fo.x, tz = bz * TS - fo.z, tl = Math.hypot(tx, tz) || 1; mx = tx / tl; mz = tz / tl;
          if (cur > 30) fo.alert = false;
        }
      } else {
        // Streife: gemächlich zwischen Nachbarkacheln
        if (Math.hypot(fo.tx - fo.x, fo.tz - fo.z) < 0.3 || Math.random() < dt * 0.1) {
          const cx = Math.round(fo.x / TS), cz = Math.round(fo.z / TS), o: Vec2[] = [];
          for (const [ax, az] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as Vec2[]) if (!solidT(cx + ax, cz + az)) o.push([cx + ax, cz + az]);
          if (o.length) { const pp = o[Math.floor(Math.random() * o.length)]; fo.tx = pp[0] * TS; fo.tz = pp[1] * TS; }
        }
        const tx = fo.tx - fo.x, tz = fo.tz - fo.z, tl = Math.hypot(tx, tz) || 1; mx = tx / tl * 0.4; mz = tz / tl * 0.4;
      }
      const nx = fo.x + mx * spd * dt, nz = fo.z + mz * spd * dt, rr = fo.boss ? 0.8 : 0.5;
      if (free(nx, fo.z, rr)) fo.x = nx; if (free(fo.x, nz, rr)) fo.z = nz;
      // Feuern: Auge glüht auf, dann ein Bolzen auf den Zielpiloten
      fo.cool -= dt;
      if (fo.alert && sees && fo.cool <= 0.45 && fo.aim === 0) { fo.aim = 0.45; snd(fo.boss ? 300 : 520, 0.4, 'sine', 0.025, 500); }
      if (fo.aim > 0) {
        fo.aim -= dt;
        if (fo.aim <= 0) {
          fo.aim = 0; fo.cool = (fo.boss ? 0.9 : 1.7) + Math.random() * 0.6;
          if (sees) for (let b = 0; b < (fo.boss ? 3 : 1); b++) {
            const tx = ddx + (b - (fo.boss ? 1 : 0)) * 0.9 * (-ddz / d), tz = ddz + (b - (fo.boss ? 1 : 0)) * 0.9 * (ddx / d), ty = tg.eye - 0.15 - fo.y, tl = Math.hypot(tx, ty, tz), v0 = fo.boss ? 15 : 12;
            const bv = [fo.x, fo.y, fo.z, tx / tl * v0, ty / tl * v0, tz / tl * v0, (fo.boss ? 13 : 8) * (1 + 0.25 * (DUN.danger - 1)), fo.boss ? 1 : 0];
            spawnBolt(bv[0], bv[1], bv[2], bv[3], bv[4], bv[5], bv[6], bv[7]);
            if (mates.size) coEv.push(['b', ...pack(...bv)]);
          }
        }
      }
    }
    fo.g.position.set(fo.x, fo.y + Math.sin(fo.ph * 2.2) * 0.12, fo.z);
    fo.g.rotation.y = fo.alert ? Math.atan2(ddx, ddz) : fo.g.rotation.y + dt * 0.6;
    const ec = fo.hit > 0 ? 0xffffff : fo.aim > 0 ? 0xffd040 : fo.alert ? 0xff3020 : 0x802018;
    if (fo.vis) {
      fo.atk = (fo.atk || 0) + ((fo.alert ? 1 : 0) - (fo.atk || 0)) * Math.min(1, dt * 3);
      if (fo.vis.attack) fo.vis.attack.setEffectiveWeight(fo.atk); if (fo.vis.idle) fo.vis.idle.setEffectiveWeight(1 - fo.atk * 0.8);
      fo.vis.mixer?.update(dt);
      fo.vis.mat.forEach((m, k) => { m.emissive.setHex(ec); m.color.copy(fo.vis!.base[k]).multiplyScalar(fo.hit > 0 ? 2.4 : 1); });
    } else fo.eye.color.setHex(ec);
  }
  // Gastgeber: Stand der Wächter an die Mitspieler (10× pro Sekunde)
  if (mates.size && !client && DUN.e && (coT -= dt) <= 0) {
    coT = 0.1;
    coopSend('mst', { e: DUN.e.id, f: DUN.foes.filter(fo => fo.hp > 0).map(fo => [fo.id, ...pack(fo.x, fo.z), Math.round(fo.hp), (fo.alert ? 1 : 0) | (fo.aim > 0 ? 2 : 0)]), ev: coEv.splice(0) });
  } else if (!mates.size) coEv = [];
  // Bolzen der Wächter
  for (let i = DUN.bolts.length - 1; i >= 0; i--) {
    const b = DUN.bolts[i]; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.life -= dt;
    b.m.position.set(BASE.x + b.x, BASE.y + b.y, BASE.z + b.z);
    const hitP = Math.hypot(b.x - DUN.x, b.z - DUN.z) < 0.45 && Math.abs(b.y - (EYE() - 0.5)) < 1.0;
    if (hitP) hurtPlayer(b.dmg); else whiz(b, Math.hypot(b.x - DUN.x, b.y - EYE() + 0.3, b.z - DUN.z));
    if (hitP || b.life <= 0 || b.y < 0 || solidAt(b.x, b.z)) { if (b.life > 0) boltHit(BASE.x + b.x, BASE.y + Math.max(0.05, b.y), BASE.z + b.z, b.col, b.big); scene.remove(b.m); DUN.bolts.splice(i, 1); }
  }
  // Lampenlichter den nächsten Lampen zuteilen, Stirnlampe mitführen
  lampT -= dt;
  if (lampT <= 0) {
    lampT = 0.3; _v.set(DUN.x, EYE(), DUN.z);
    const srt = lamps.map(l => ({ l, d: l.distanceToSquared(_v) })).sort((a, b) => a.d - b.d);
    pool.forEach((p, k) => { const o = srt[k]; if (o && o.d < 900) { p.position.copy(o.l); p.intensity = 26; } else p.intensity = 0; });
    if (vm && srt[0]) {
      // nächste Lampe beleuchtet die Waffe warm von ihrer Seite; Richtung im Kamerabild
      const d0 = Math.sqrt(srt[0].d); vm.lampWarm.intensity = 3.2 * clamp(1 - d0 / 11, 0, 1) ** 2;
      _w.copy(srt[0].l).sub(_v); _w.applyQuaternion(_q.copy(camera.quaternion).invert()).normalize().multiplyScalar(0.9); vm.lampWarm.position.copy(_w);
    }
  }
  // eigene Figur (Außensicht): Laufen nach Richtung, Anschlag nach Schüssen, Neigung mit dem Blick
  if (me) {
    const body = VIEW.tp || bodyView();      // Figur zeigen: Außensicht, oder Ich-Sicht mit ganzem Körper
    let gelehnt = false;      // die neue Figur lehnt schon vor dem Ausrichten des Laufs (vorFit), der Soldat danach
    me.s.g.visible = body && (VIEW.tp || DUN.dead <= 0);
    if (body) driveAvatar(me, dt, { fp: !VIEW.tp, x: DUN.x, y: 0, z: DUN.z, yaw: DUN.yaw, pitch: DUN.pitch, vx: DUN.vx, vz: DUN.vz, wid: viewModelId(P.gear?.waffe), crouch: STANCE.crouch, hit: ACT.hit, fire: DUN.flash > 0, combat: DUN.foes.some(f => f.alert && Math.hypot(f.x - DUN.x, f.z - DUN.z) < 14), reload: reloadBild(), armed: true, ads: AIM.on, aimAt: ZIEL.ok ? ZIEL.at : null, vorFit: () => { lehnFigur(me!.s.g, DUN.yaw); gelehnt = true; } });
    if (body && !gelehnt) lehnFigur(me.s.g, DUN.yaw);
  }
  for (const m of DUN.msg) m.life -= dt;
  DUN.msg = DUN.msg.filter(m => m.life > 0);
  ambient.intensity = saved.amb * 0.1; sun.intensity = 0; rim.intensity = 0;
}
// Kamera, Stirnlampe und Waffe im Bild
export function dungeonCamera() {
  camera.position.set(BASE.x + DUN.x, BASE.y + EYE() + DUN.bob - (DUN.dead > 0 ? (2.2 - DUN.dead) * 0.5 : 0), BASE.z + DUN.z);
  camera.rotation.order = 'YXZ'; camera.rotation.set(DUN.pitch + kickView(DUN.kick), DUN.yaw, 0); aimShake(camera.rotation);
  if (VIEW.tp && me) {
    // Außensicht: über der rechten Schulter; hält Abstand zu Felswänden
    tpCamPos(_v, DUN.x, 0, DUN.z, DUN.yaw, DUN.pitch, (x, y, z) => free(x, z, 0.28) && y > 0.25 && y < 2.6);
    camera.position.set(BASE.x + _v.x, BASE.y + _v.y, BASE.z + _v.z);
  }
  lehnKamera(camera, DUN.yaw, VIEW.tp);      // seitlich lehnen (lehnen.ts)
  { const f = zoomFov(aimFov(74)); if (Math.abs(camera.fov - f) > 0.05) { camera.fov = f; camera.updateProjectionMatrix(); } }
  camera.updateMatrixWorld();
  if (head) {
    // Licht sitzt an der Waffenlampe (rechts unten) und leuchtet geradeaus
    head.position.copy(camera.localToWorld(_w.set(0.09, -0.11, -0.25)));
    head.target.position.copy(camera.position).add(_v.set(0, -0.04, -1).applyQuaternion(camera.quaternion).multiplyScalar(8)); head.target.updateMatrixWorld();
  }
  if (mflash) { mflash.position.copy(camera.localToWorld(_w.set(0.1, -0.08, -0.7))); mflash.intensity = DUN.flash > 0 ? 34 : 0; }
  // Licht für den eigenen Körper: über und hinter dem Auge (gleichmäßig auf Arme und Waffe), der Blitz ein Stück vor der Mündung
  if (bodyLamp) bodyLamp.position.copy(camera.localToWorld(_w.set(-0.25, 0.45, 0.35)));
  if (bodyFlash) { bodyFlash.position.copy(camera.localToWorld(_w.set(0.12, 0.05, -1.25))); bodyFlash.intensity = DUN.flash > 0 ? 3.2 : 0; }
  fpOn = !VIEW.tp && !!me && fpBody(camera, aimK());      // Ich-Sicht: der eigene Körper statt der Waffe allein
  if (vm) { const want = VIEW.tp || fpOn ? null : vm.scene; if (overlay.scene !== want) { overlay.scene = want; overlay.camera = want ? vm.cam : null; } }
  if (vm && !VIEW.tp && !fpOn) {
    vm.cam.aspect = view.W / view.H; vm.cam.updateProjectionMatrix();
    // Pendeln: die Waffe bleibt bei schnellen Drehungen kurz zurück
    const dyaw = DUN.yaw - sway.yaw, dp = DUN.pitch - sway.pitch; sway.yaw = DUN.yaw; sway.pitch = DUN.pitch;
    sway.x = clamp(sway.x * 0.86 + dyaw * 0.35, -0.03, 0.03); sway.y = clamp(sway.y * 0.86 - dp * 0.35, -0.03, 0.03);
    const run = Math.hypot(DUN.vx, DUN.vz) > 5 ? 1 : 0, b = DUN.bob;
    poseViewModel(vm, { walked: DUN.walked, bob: b, kick: DUN.kick, sx: sway.x, sy: sway.y, run, reload: reloadBild(), ads: aimK(), shots: shotsN });   // mineArt.ts
    if (vm.glow) { const k = 0.82 + 0.18 * Math.sin(performance.now() * 0.004); vm.glow.color.setHex(vm.id === 'ef2' ? 0x6fc2ff : 0x8fd0ff).multiplyScalar(k); }
    vm.gun.visible = DUN.dead <= 0 && !GUN.weg;
    const sup = vm.id === 'smg', f = DUN.flash > 0 && (!sup || shotsN % 3 === 0); vm.flash.visible = f; vm.flashLight.intensity = f ? (sup ? 0.12 : 2.6) : 0;   // SMG mit Schalldämpfer: kleines Mündungsfeuer
    if (f) { ngVmFlash(vm.flash); (vm.flash.material as THREE.SpriteMaterial).rotation = Math.random() * 6.28; vm.flash.scale.setScalar(sup ? 0.03 + Math.random() * 0.02 : 0.11 + Math.random() * 0.08); }
    if (shotsN !== vmShotsN) { vmShotsN = shotsN; const port = SHELL_PORT[vm.id]; if (port) vmShell(vm.scene, vm.gun, port); }   // Hülse fliegt rechts heraus
  }
  updateFootFx();
  if (gun) {
    gun.position.copy(camera.localToWorld(_w.set(0.13, -0.12 + DUN.bob * 0.4, -0.26 + DUN.kick * 0.04)));
    gun.quaternion.copy(camera.quaternion).multiply(_q.setFromEuler(_e.set(DUN.kick * 0.12, 0.03, 0)));
    gun.visible = DUN.dead <= 0;
  }
  // Leuchtspuren und Mündungsfeuer des Schusses dieses Bildes: von der Mündung, wie sie jetzt steht (Figur, sonst das Waffenmodell im Bild)
  if (shotPending() || flashDue) {
    flashDue = false;
    const w = weapon(), tpm = VIEW.tp || fpOn ? avatarMuzzle(me) : null;
    const a = tpm || (vm ? camera.localToWorld(_w.copy(vm.muzzle).applyEuler(vm.gun.rotation).add(vm.gun.position)) : gun ? gun.localToWorld(_w.set(0, 0.008, -0.6)) : camera.localToWorld(_w.set(0.12, -0.15, -0.5)));
    if (tpm && !ngMuzzle(tpm, ZIEL.d, 1, !!w.sfx)) flash(tpm.x, tpm.y, tpm.z, '#ffd9a0', w.sfx ? 0.18 : 0.38, 0.05);
    SHOT.a.copy(a); shotFlush(a);
  }
}
// Maus: Blick bei gefangenem Zeiger
document.addEventListener('mousemove', e => {
  if (!DUN.active || G.mode !== 'dungeon' || document.pointerLockElement !== gl || DUN.dead > 0) return;
  const k = 0.0023 * settings.sens * zielMaus() * haltezoom();
  DUN.yaw -= e.movementX * k; DUN.pitch = clamp(DUN.pitch - e.movementY * k * (settings.invertY ? -1 : 1), -1.35, 1.35);
});
// Esc gibt im Browser zuerst nur die Maus frei: dann gleich das Pausenmenü öffnen (main.ts hängt pause() hier ein)
export const dunHooks = { unlock: () => {}, left: (_died: boolean, _id: string) => {} };
let wasLocked = false;
document.addEventListener('pointerlockchange', () => {
  const now = document.pointerLockElement === gl;
  if (wasLocked && !now && DUN.active && G.mode === 'dungeon' && DUN.dead <= 0) dunHooks.unlock();
  wasLocked = now;
});
gl.addEventListener('click', () => { if (DUN.active && G.mode === 'dungeon' && document.pointerLockElement !== gl) { try { const r: any = gl.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch (e) { /* nicht erlaubt */ } } });

// ---------- Anzeige ----------
// zuFuss: Die Fußsteuerung zeigt die Aufforderung am Eingang selbst (onfoot.ts FOOT.prompt); hier nur im Fahrzeug (seit 2026-11-26, vorher doppelt)
export function drawDungeonHUD(roverX = 0, roverZ = 0, roverOn = false, zuFuss = false) {
  const W = view.W, H = view.H;
  // Oberfläche: Wegweiser zu den Eingängen und Hinweis am Tor
  if (roverOn && G.mode === 'rover' && world.surface) {
    ux.save(); ux.font = '12px "Share Tech Mono",Consolas,monospace'; ux.textAlign = 'center';
    const range = 1400 * (1 + gearStat('abbau') / 100);
    for (const e of ENTR) {
      const d = Math.hypot(e.x - roverX, e.z - roverZ); if (d > range) continue;
      _v.set(e.x, e.y + 9, e.z).project(camera);
      if (_v.z > 1 || Math.abs(_v.x) > 1 || Math.abs(_v.y) > 1) continue;
      const x = (_v.x + 1) / 2 * W, y = (1 - _v.y) / 2 * H, t = `${e.name} · ${d < 1000 ? Math.round(d) + ' m' : (d / 1000).toFixed(1).replace('.', ',') + ' km'}`, tw = ux.measureText(t).width + 16;
      ux.fillStyle = 'rgba(6,16,26,.72)'; ux.fillRect(x - tw / 2, y - 14, tw, 20); ux.fillStyle = '#ffb347'; ux.fillText(t, x, y);
      ux.beginPath(); ux.moveTo(x, y + 8); ux.lineTo(x - 5, y + 14); ux.lineTo(x + 5, y + 14); ux.fill();
    }
    const ne = zuFuss ? null : nearEntrance(roverX, roverZ);
    if (ne) drawPrompt(`${ne.name} betreten`, '#e09030', H * 0.66);      // gleiche Aufforderung wie zu Fuß
    if (DUN.left > 0) { DUN.left -= 0.016; ux.fillStyle = '#ff6b5b'; ux.font = '16px Rajdhani,"Segoe UI",sans-serif'; ux.fillText('Du wurdest aus der Mine geborgen. Die Wächter sind wieder auf Posten.', W / 2, H * 0.3); }
    ux.restore();
  }
  if (!DUN.active || (G.mode !== 'dungeon')) return;
  ux.save();
  // Treffer: roter Rand
  if (DUN.hurt > 0 || DUN.dead > 0) { const a = DUN.dead > 0 ? 0.6 : DUN.hurt * 0.45; const gr = ux.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.8); gr.addColorStop(0, 'rgba(160,0,0,0)'); gr.addColorStop(1, `rgba(160,0,0,${a})`); ux.fillStyle = gr; ux.fillRect(0, 0, W, H); }
  // Fadenkreuz
  drawFootCross(zoomFov(74));      // Fadenkreuz, Treffermarke, Abschüsse in Folge (ui/footHud.ts)
  if (!DUN.locked) { ux.fillStyle = 'rgba(255,255,255,.7)'; ux.font = '14px Rajdhani,"Segoe UI",sans-serif'; ux.textAlign = 'center'; ux.fillText('Klicken, um die Maus einzufangen', W / 2, H / 2 + 40); }
  // Leben und Waffe: Ringanzeige unten rechts (seit Alpha 1.54, ui/footHud.ts; vorher ein Kasten mit Balken)
  drawFootRing(DUN.hp, DUN.maxHp, DUN.hurt);
  // Meldungen
  ux.textAlign = 'left'; ux.font = '15px Rajdhani,"Segoe UI",sans-serif';
  DUN.msg.forEach((m, i) => { ux.globalAlpha = clamp(m.life, 0, 1); ux.fillStyle = 'rgba(6,16,26,.7)'; const tw = ux.measureText(m.t).width + 16; ux.fillRect(22, 24 + i * 26, tw, 22); ux.fillStyle = m.c; ux.fillText(m.t, 30, 40 + i * 26); });
  ux.globalAlpha = 1;
  // Zeile der Geschichte (z. B. eine Frist)
  { const nt = DUN.e?.note?.(); if (nt) { ux.textAlign = 'center'; ux.font = '600 19px Rajdhani,"Segoe UI",sans-serif'; const tw = ux.measureText(nt).width + 30; ux.fillStyle = 'rgba(6,16,26,.82)'; ux.fillRect(W / 2 - tw / 2, H * 0.17, tw, 34); ux.fillStyle = '#ffb347'; ux.fillText(nt, W / 2, H * 0.17 + 23); } }
  // Hinweis
  if (DUN.prompt) drawPrompt(DUN.prompt, '#ffb347', H * 0.68 + 16);
  // Karte: deckt sich beim Erkunden auf, dreht nicht mit
  const cs = Math.max(4, Math.min(8, Math.floor(190 / DUN.W))), mw = DUN.W * cs, mx0 = W - mw - 22, my0 = 22;
  ux.fillStyle = 'rgba(6,16,26,.72)'; ux.fillRect(mx0 - 8, my0 - 8, mw + 16, DUN.H * cs + 48);
  for (let z = 0; z < DUN.H; z++) for (let x = 0; x < DUN.W; x++) {
    if (!DUN.seen[I(x, z)]) continue;
    const v = DUN.t[I(x, z)];
    ux.fillStyle = v === 0 ? 'rgba(95,208,255,.1)' : v === 2 ? (DUN.door?.open ? '#3ad06a' : '#ff5a40') : 'rgba(150,190,215,.55)';
    ux.fillRect(mx0 + x * cs, my0 + z * cs, cs, cs);
  }
  const dot = (tx: number, tz: number, c: string, r = cs * 0.34) => { if (!DUN.seen[I(tx, tz)]) return; ux.fillStyle = c; ux.beginPath(); ux.arc(mx0 + (tx + 0.5) * cs, my0 + (tz + 0.5) * cs, r, 0, 6.283); ux.fill(); };
  for (const c of DUN.crates) if (!c.open) dot(c.tx, c.tz, c.med ? '#3ad06a' : c.big ? '#ffb347' : '#5fd0ff');
  for (const sw of DUN.sws) dot(sw.tx, sw.tz, sw.on ? '#3ad06a' : '#ff5a40');
  for (const tr of DUN.traps) dot(tr.tx, tr.tz, tr.kind === 'gas' ? '#7aff60' : '#9fd0ff', cs * 0.22);
  dot(DUN.exit[0], DUN.exit[1], '#ffffff', cs * 0.28);
  if (DUN.goal) dot(DUN.goal.tx, DUN.goal.tz, '#ff9040', cs * 0.4);
  for (const f of DUN.foes) if (f.alert) dot(Math.round(f.x / TS), Math.round(f.z / TS), '#ff3020', cs * 0.3);
  { const px = mx0 + (DUN.x / TS + 0.5) * cs, pz = my0 + (DUN.z / TS + 0.5) * cs, a = -DUN.yaw; ux.fillStyle = '#ffffff'; ux.beginPath(); ux.moveTo(px - Math.sin(-a) * 0 + Math.sin(DUN.yaw) * -cs * 0.75, pz - Math.cos(DUN.yaw) * cs * 0.75); ux.lineTo(px + Math.cos(DUN.yaw) * cs * 0.45 + Math.sin(DUN.yaw) * cs * 0.4, pz - Math.sin(DUN.yaw) * cs * 0.45 + Math.cos(DUN.yaw) * cs * 0.4); ux.lineTo(px - Math.cos(DUN.yaw) * cs * 0.45 + Math.sin(DUN.yaw) * cs * 0.4, pz + Math.sin(DUN.yaw) * cs * 0.45 + Math.cos(DUN.yaw) * cs * 0.4); ux.fill(); }
  ux.fillStyle = '#8fa0b0'; ux.font = '11px "Share Tech Mono",Consolas,monospace'; ux.textAlign = 'left';
  ux.fillText(DUN.e ? DUN.e.name.toUpperCase() : '', mx0, my0 + DUN.H * cs + 16, mw); ux.fillStyle = DUN.foes.length ? '#ff8a70' : '#3ad06a'; ux.fillText(`WÄCHTER ${DUN.foes.length}`, mx0, my0 + DUN.H * cs + 31, mw);
  ux.restore();
}
