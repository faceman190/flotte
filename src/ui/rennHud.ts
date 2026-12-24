import * as THREE from 'three';
import { camera, ux, view } from '../core/engine';
import { clamp, fmtD } from '../core/util';
import { P, G } from '../game/state';
import { world } from '../game/world';
import { SHARED } from '../game/shared';
import { AKADEMIE, AK_MITTE, RING_RADIUS } from '../game/akademie';
import { ROVER } from '../game/surface';
import { FOOT } from '../game/onfoot';
import { NET, remotes, isOnline } from '../game/net';
import { STRECKEN, BAHN, TOR_B } from '../game/rennstrecke';
import { RN, LISTEN, KLASSEN, MED_NAME, klasse, fmtZ, rennTore, torZahl, rennUhr, rennZone, inRennen, rennPrompt, rennbuggy, rennStand, rangliste, medaillen, medZeit, geistVon, geistOrt, geistWahl, type Eintrag } from '../game/rennen';
import { glasFlaeche, glasZeile, tastenkappe, randK, F_MARKE, F_TEXT, HELL, MATT } from './footHud';

// =====================================================================================
// Anzeige der Rennen (game/rennen.ts), im All und am Boden gleich: Uhr und Tore oben, Rangliste und Streckenkarte rechts,
// Marke am nächsten Tor, Startampel, Ergebnis. Am Start steht die Tafel mit den Bestenlisten. Stil: Glasflächen wie das übrige HUD.
// =====================================================================================
const F_ZAHL = 'Rajdhani, "IBM Plex Sans", sans-serif', GRUEN = '#8fe3ad', ROT = '#ff8a78', GELB = '#ffcf70', ICH = '#ffcf70', MED_F = ['', '#d09a6c', '#cfd8e0', '#ffd27a'];
const TAU = Math.PI * 2;
let k = 1;
function text(t: string, x: number, y: number, col: string, font: string, al: CanvasTextAlign = 'left', sperr = 0, max = 0) {
  ux.font = font; ux.textAlign = al; ux.fillStyle = col; (ux as any).letterSpacing = sperr + 'px';
  if (max) while (t.length > 3 && ux.measureText(t).width > max) t = t.slice(0, -2) + '…';
  ux.fillText(t, x, y); (ux as any).letterSpacing = '0px';
}
const marke = (t: string, x: number, y: number, col = MATT, al: CanvasTextAlign = 'left', g = 12) => text(t.toUpperCase(), x, y, col, `600 ${g * k}px ${F_MARKE}`, al, 0.8 * k);
const satz = (t: string, x: number, y: number, col = HELL, al: CanvasTextAlign = 'left', g = 13, max = 0) => text(t, x, y, col, `500 ${g * k}px ${F_TEXT}`, al, 0, max);
const zahl = (t: string, x: number, y: number, col = HELL, al: CanvasTextAlign = 'right', g = 17) => text(t, x, y, col, `600 ${g * k}px ${F_ZAHL}`, al);
const delta = (d: number) => `${d < 0 ? '−' : '+'}${Math.abs(d).toFixed(2).replace('.', ',')}`;

const _p = new THREE.Vector3();
function proj(x: number, y: number, z: number) {
  _p.set(x, y, z).project(camera);
  const hinten = _p.z > 1; return { x: (_p.x + 1) / 2 * view.W, y: (1 - _p.y) / 2 * view.H, drin: !hinten && Math.abs(_p.x) < 0.96 && Math.abs(_p.y) < 0.94, vx: hinten ? -_p.x : _p.x, vy: hinten ? -_p.y : _p.y };
}

// ---------- Marke am nächsten Tor ----------
function torMarke() {
  const T = rennTore(), n = T.length; if (!n) return;
  const letzter = RN.n >= n, t = T[RN.n % n], o = world.surface ? ROVER : P, d = Math.hypot(t.x - o.x, world.surface ? 0 : t.y - o.y, t.z - o.z);
  const lab = letzter ? 'ZIEL' : RN.n === 0 ? 'START' : `${world.surface ? 'TOR' : 'RING'} ${RN.n + 1}`, col = GRUEN;
  const m = proj(t.x, t.y + (world.surface ? 4.5 : 0), t.z);
  if (m.drin) {
    // Klammern um die Öffnung
    const b = world.surface ? TOR_B : RING_RADIUS, h = world.surface ? 5 : RING_RADIUS, f = view.H / (2 * Math.tan(camera.fov * Math.PI / 360)), dk = Math.max(1, camera.position.distanceTo(_p.set(t.x, t.y, t.z)));
    const w = clamp(b * f / dk, 13 * k, view.W * 0.42), hh = clamp(h * f / dk, 13 * k, view.H * 0.42), e = Math.min(w, hh) * 0.35;
    ux.strokeStyle = col; ux.lineWidth = 2; ux.globalAlpha = 0.9;
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) { ux.beginPath(); ux.moveTo(m.x + sx * w, m.y + sy * (hh - e)); ux.lineTo(m.x + sx * w, m.y + sy * hh); ux.lineTo(m.x + sx * (w - e), m.y + sy * hh); ux.stroke(); }
    ux.globalAlpha = 1;
    ux.shadowColor = 'rgba(0,0,0,.7)'; ux.shadowBlur = 4; const ob = m.y - hh - 9 * k; marke(`${lab} · ${fmtD(d)}`, m.x, ob < view.H * 0.24 ? m.y + hh + 20 * k : ob, col, 'center', 14);      // nicht unter die Uhr ux.shadowBlur = 0;
    return;
  }
  // außerhalb des Bilds: Pfeil am Rand
  const g = Math.max(Math.abs(m.vx), Math.abs(m.vy)) || 1, x = (m.vx / g * 0.88 + 1) / 2 * view.W, y = (1 - m.vy / g * 0.72) / 2 * view.H;
  ux.save(); ux.translate(x, y); ux.rotate(Math.atan2(-m.vy, m.vx)); ux.fillStyle = col; ux.shadowColor = 'rgba(0,0,0,.7)'; ux.shadowBlur = 5; ux.beginPath(); ux.moveTo(15 * k, 0); ux.lineTo(-8 * k, -10 * k); ux.lineTo(-3 * k, 0); ux.lineTo(-8 * k, 10 * k); ux.closePath(); ux.fill(); ux.restore();
  marke(`${lab} · ${fmtD(d)}`, clamp(x, 80 * k, view.W - 80 * k), y + 28 * k, col, 'center', 13);
}

// ---------- Uhr ----------
function uhrTafel(y: number) {
  const n = torZahl(), w = 330 * k, h = 74 * k, x = view.W / 2 - w / 2, S = STRECKEN[RN.s];
  glasFlaeche(x, y, w, h, 12 * k);
  marke(S.name, x + 16 * k, y + 22 * k); marke(KLASSEN[RN.k] || '', x + w - 16 * k, y + 22 * k, MATT, 'right');
  zahl(fmtZ(Math.max(0, RN.t)), x + 16 * k, y + 60 * k, HELL, 'left', 40);
  zahl(`${Math.min(RN.n, n)}/${n}`, x + w - 16 * k, y + 56 * k, HELL, 'right', 24);
  marke(world.surface ? 'Tore' : 'Ringe', x + w - 16 * k - 62 * k, y + 55 * k, MATT, 'right');
  const g = geistVon(RN.s + ':' + RN.k);
  if (RN.deltaT > 0) glasZeile(view.W / 2, y + h + 20 * k, `${delta(RN.delta)} s zu ${g?.art === 'Rekord' ? 'Rekord' : 'deiner Bestzeit'}`, k, '', { farbe: RN.delta < 0 ? GRUEN : ROT, gewicht: 600, groesse: 14 });
  else if (g && RN.n < 2) glasZeile(view.W / 2, y + h + 20 * k, `${g.art}${g.art === 'Rekord' ? ' von ' + g.d.name : ''}: ${fmtZ(g.d.z)}`, k, '', { farbe: MATT, groesse: 13 });
  return y + h;
}

// ---------- Rangliste ----------
function rangTafel(x: number, y: number, w: number): number {
  const L = rangliste(); if (L.length < 2) return y;
  const z = 25 * k, h = 34 * k + L.length * z; glasFlaeche(x, y, w, h, 10 * k); marke('Rangliste', x + 14 * k, y + 22 * k);
  L.forEach((t, i) => {
    const yy = y + 34 * k + i * z + 16 * k, ich = t.id === NET.id, col = t.aus ? 'rgba(196,211,222,.45)' : ich ? ICH : HELL;
    zahl(t.aus ? '–' : String(i + 1), x + 26 * k, yy, col, 'right'); satz(t.name, x + 36 * k, yy, col, 'left', 13, w - 140 * k);
    if (t.aus) marke(t.aus === 'aufgegeben' ? 'Aufgegeben' : 'Raus', x + w - 14 * k, yy, col, 'right', 11);
    else if (t.z) zahl(fmtZ(t.z), x + w - 14 * k, yy, col);
    else marke(RN.ph === 'anmeldung' ? 'Bereit' : `${world.surface ? 'Tor' : 'Ring'} ${Math.min(t.n, torZahl())}`, x + w - 14 * k, yy, col, 'right', 12);
  });
  return y + h + 12 * k;
}

// ---------- Streckenkarte (Norden oben) ----------
function karte(x: number, y: number, w: number) {
  const T = rennTore(); if (!T.length) return;
  const W: [number, number][] = BAHN.id && world.surface ? BAHN.weg : T.map(t => [t.x, t.z] as [number, number]);
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [a, b] of W) { x0 = Math.min(x0, a); x1 = Math.max(x1, a); z0 = Math.min(z0, b); z1 = Math.max(z1, b); }
  const rand = 18 * k, h = clamp(w * (z1 - z0) / Math.max(1, x1 - x0), w * 0.55, w * 1.05), s = Math.min((w - rand * 2) / (x1 - x0), (h - rand * 2) / (z1 - z0)), mx = x + w / 2, my = y + h / 2;
  const X = (a: number) => mx + (a - (x0 + x1) / 2) * s, Y = (b: number) => my + (b - (z0 + z1) / 2) * s;
  glasFlaeche(x, y, w, h, 10 * k);
  ux.lineJoin = 'round'; ux.beginPath(); W.forEach(([a, b], i) => (i ? ux.lineTo(X(a), Y(b)) : ux.moveTo(X(a), Y(b)))); ux.closePath(); ux.strokeStyle = 'rgba(200,220,235,.35)'; ux.lineWidth = 3 * k; ux.stroke();
  T.forEach((t, i) => { const an = i === RN.n % T.length; ux.fillStyle = an ? GRUEN : i < RN.n ? 'rgba(200,220,235,.35)' : 'rgba(241,246,250,.8)'; ux.beginPath(); ux.arc(X(t.x), Y(t.z), (an ? 4 : 2.2) * k, 0, TAU); ux.fill(); });
  const punkt = (a: number, b: number, col: string, r: number) => { ux.fillStyle = col; ux.beginPath(); ux.arc(clamp(X(a), x + 6, x + w - 6), clamp(Y(b), y + 6, y + h - 6), r * k, 0, TAU); ux.fill(); };
  const g = geistOrt(); if (g) punkt(g.x, g.z, 'rgba(159,208,234,.8)', 3.2);
  for (const t of RN.teil) { if (t.id === NET.id || t.aus) continue; const r = remotes.get(t.id); const q = (world.surface ? r?.rv?.g : r?.ship?.g)?.position; if (q) punkt(q.x, q.z, '#7fe0a0', 3.6); }
  const o = world.surface ? ROVER : P; punkt(o.x, o.z, ICH, 4.4);
}

// ---------- Bestenliste am Start ----------
function listenSpalte(titel: string, L: Eintrag[], x: number, y: number, w: number) {
  marke(titel, x, y); const me = P.name.toLowerCase();
  if (!L.length) satz('Noch keine Zeit', x, y + 24 * k, 'rgba(196,211,222,.5)', 'left', 13);
  L.slice(0, 5).forEach((e, i) => {
    const yy = y + (24 + i * 22) * k, col = e.name.toLowerCase() === me ? ICH : HELL;
    zahl(String(i + 1), x + 12 * k, yy, MATT, 'right', 15); satz(e.name, x + 20 * k, yy, col, 'left', 13, w - 92 * k); zahl(fmtZ(e.z), x + w, yy, col, 'right', 16);
  });
}
function startTafel(s: string) {
  const S = STRECKEN[s], kl = klasse(s), key = s + ':' + kl, L = LISTEN[key], w = 400 * k, x = view.W - w - 20 * k, st = rennStand(), best = st.z[key], on = isOnline(), am = S.art === 'boden';
  const h = (on ? 236 : 120) * k + (am ? 62 * k : 0) + 34 * k, y = Math.round(view.H * 0.5 - h / 2), i = x + 20 * k, r = x + w - 20 * k;
  glasFlaeche(x, y, w, h, 14 * k);
  text(S.name.toUpperCase(), i, y + 36 * k, HELL, `700 ${24 * k}px ${F_MARKE}`, 'left', 0.6 * k); marke(KLASSEN[kl], r, y + 24 * k, MATT, 'right'); marke(`${fmtD(S.laenge)} · ${S.n} ${am ? 'Tore' : 'Ringe'}`, r, y + 41 * k, MATT, 'right');
  let yy = y + 68 * k; satz('Deine Bestzeit', i, yy, MATT); zahl(best ? fmtZ(best) : '–', r, yy, best ? HELL : MATT, 'right', 19);
  if (am) {
    const had = st.med[s] || 0, b = (w - 40 * k) / 3; yy += 16 * k;
    medaillen(s).forEach(([n, z, l], q) => { const xx = i + q * b, hat = had > q; ux.globalAlpha = hat ? 1 : 0.75; ux.beginPath(); ux.arc(xx + 7 * k, yy + 17 * k, 6 * k, 0, TAU); if (hat) { ux.fillStyle = MED_F[q + 1]; ux.fill(); } ux.strokeStyle = MED_F[q + 1]; ux.lineWidth = 1.6 * k; ux.stroke(); ux.globalAlpha = 1; marke(n, xx + 20 * k, yy + 14 * k, hat ? MED_F[q + 1] : MATT, 'left', 11); zahl(z.slice(0, -3), xx + 20 * k, yy + 31 * k, HELL, 'left', 16); satz(hat ? 'erreicht' : l, xx + 20 * k, yy + 46 * k, MATT, 'left', 11); });
    yy += 52 * k;
  }
  if (on) { yy += 30 * k; const b = (w - 60 * k) / 2; listenSpalte('Diese Woche', L?.w || [], i, yy, b); listenSpalte('Insgesamt', L?.a || [], i + b + 20 * k, yy, b); yy += 118 * k; }
  else { yy += 26 * k; satz('Bestenlisten gibt es nur mit Verbindung zum Server.', i, yy, MATT, 'left', 12); yy += 6 * k; }
  yy += 26 * k; let xx = i; const g = geistVon(key), wahl = geistWahl();
  xx += tastenkappe('L', xx, yy - 4 * k, k) + 7 * k; satz(`Geist: ${wahl === 'aus' ? 'aus' : g ? `${g.art} ${fmtZ(g.d.z)}` : 'noch keiner'}`, xx, yy, HELL, 'left', 13);
  if (rennbuggy()) { const t = 'Buggy abgeben'; ux.font = `500 ${13 * k}px ${F_TEXT}`; const tw = ux.measureText(t).width; satz(t, r, yy, HELL, 'right', 13); tastenkappe('X', r - tw - 27 * k, yy - 4 * k, k); }
}

// ---------- Ampel, Ergebnis ----------
function ampel() {
  const s = Math.ceil(-RN.t), los = RN.ph === 'rennen' && RN.t < 1.1, y = view.H * 0.3;
  if (RN.ph !== 'start' && !los) return;
  const n = 3, r = 15 * k, ab = 46 * k, w = ab * n + 16 * k; glasFlaeche(view.W / 2 - w / 2, y - 27 * k, w, 54 * k, 27 * k);
  for (let i = 0; i < n; i++) { ux.beginPath(); ux.arc(view.W / 2 + (i - 1) * ab, y, r, 0, TAU); ux.fillStyle = los ? '#6fdc90' : s <= 3 - i ? '#ff5b48' : 'rgba(255,255,255,.1)'; ux.fill(); ux.lineWidth = 1; ux.strokeStyle = 'rgba(255,255,255,.25)'; ux.stroke(); }
  ux.shadowColor = 'rgba(0,0,0,.7)'; ux.shadowBlur = 8;
  if (los) text('LOS', view.W / 2, y + 92 * k, '#8ff0ab', `700 ${54 * k}px ${F_MARKE}`, 'center', 2 * k);
  else if (s > 3) marke('Startaufstellung', view.W / 2, y + 56 * k, HELL, 'center', 16);
  ux.shadowBlur = 0;
}
function ergebnis() {
  const e = RN.erg; if (!e) return;
  const S = STRECKEN[RN.s], z: [string, string, string][] = [];
  if (e.von > 1 && e.platz) z.push(['Platz', `${e.platz} von ${e.von}`, e.platz === 1 ? GELB : HELL]);
  z.push(['Bestzeit', e.neu ? (e.alt ? `neu, ${delta(e.z - e.alt)} s` : 'erste Zeit') : e.alt ? `${fmtZ(e.alt)} (${delta(e.z - e.alt)} s)` : '–', e.neu ? GRUEN : HELL]);
  if (S.art === 'boden') z.push(['Abzeichen', e.med ? MED_NAME[e.med] + (e.lohn ? ` · +${e.lohn} Cr` : '') : `Bronze unter ${fmtZ(medZeit(RN.s, 1)).slice(0, -3)}`, e.med ? MED_F[e.med] : MATT]);
  if (e.w || e.a) z.push(['Bestenliste', e.a === 1 ? 'Streckenrekord' : [e.w ? `Woche Platz ${e.w}` : '', e.a ? `insgesamt Platz ${e.a}` : ''].filter(Boolean).join(' · '), e.a === 1 ? GELB : HELL]);
  if (e.ohne) z.push(['Wertung', 'Testlabor war an, zählt nicht', MATT]);
  const w = 400 * k, h = (112 + z.length * 27) * k, x = view.W / 2 - w / 2, y = view.H * 0.17;
  glasFlaeche(x, y, w, h, 14 * k); marke(`${S.name} · im Ziel`, view.W / 2, y + 26 * k, MATT, 'center', 13);
  text(fmtZ(e.z), view.W / 2, y + 78 * k, HELL, `600 ${54 * k}px ${F_ZAHL}`, 'center');
  z.forEach(([a, b, c], i) => { const yy = y + (112 + i * 27) * k; satz(a, x + 22 * k, yy, MATT, 'left', 14); satz(b, x + w - 22 * k, yy, c, 'right', 14); });
}

/** jedes Bild im Flug und auf dem Planeten (main.ts) */
export function drawRennen() {
  if (!P.name || !(G.mode === 'play' || (G.mode === 'rover' && world.surface))) return;
  const zone = inRennen() || RN.ph === 'anmeldung' ? '' : rennZone();
  // Wegweiser zum Start eines offenen Rennens in diesem Gebiet
  const a = RN.angebot, amBoden = !!world.surface;
  // Aus der Nähe zeigt eine leise Marke, wo die Strecke des Planeten beginnt
  const T0 = amBoden && !RN.ph && !zone && !a && BAHN.id && !FOOT.active ? BAHN.tore[0] : null, d0 = T0 ? Math.hypot(T0.x - ROVER.x, T0.z - ROVER.z) : 1e9;
  if (!RN.ph && !zone && !a && d0 > 1300) return;
  k = randK(); ux.save(); ux.textBaseline = 'alphabetic';
  const rx = view.W - 250 * k - 20 * k, oben = Math.round(view.H * (amBoden ? 0.125 : 0.11));
  if (T0 && d0 <= 1300) { const m = proj(T0.x, T0.y + 13, T0.z); if (m.drin) { ux.shadowColor = 'rgba(0,0,0,.7)'; ux.shadowBlur = 4; marke(`${STRECKEN[BAHN.id].name} · Start · ${fmtD(d0)}`, m.x, m.y, HELL, 'center', 13); ux.shadowBlur = 0; } }
  if (a && !RN.ph && a.bis > SHARED.now()) {      // Angebote tragen immer Serverzeit
    const rest = Math.ceil(a.bis - SHARED.now()); glasZeile(view.W / 2, oben + 16 * k, `${a.wer} startet: ${STRECKEN[a.s].name} · ${a.n} dabei · noch ${rest} s`, k, '', { farbe: GELB, gewicht: 600 });
    const t = amBoden ? BAHN.tore[0] : AKADEMIE.rings[0] && { x: AK_MITTE.x + AKADEMIE.rings[0].p.x, y: AK_MITTE.y + AKADEMIE.rings[0].p.y, z: AK_MITTE.z + AKADEMIE.rings[0].p.z };
    if (t && !zone) { const o = amBoden ? (FOOT.active ? FOOT : ROVER) : P, m = proj(t.x, t.y + (amBoden ? 14 : 60), t.z); if (m.drin) marke(`Rennen · Start · ${fmtD(Math.hypot(t.x - o.x, t.z - o.z))}`, m.x, m.y, GELB, 'center', 14); }
  }
  if (RN.ph === 'anmeldung') {
    const rest = RN.bis ? Math.max(0, Math.ceil(RN.bis - rennUhr())) : 0;
    glasZeile(view.W / 2, oben + 16 * k, RN.id ? `Anmeldung läuft · Start in ${rest} s` : 'Anmeldung …', k, '', { farbe: HELL, gewicht: 600, groesse: 15 });
    glasZeile(view.W / 2, oben + 54 * k, 'Abmelden', k, 'L', { farbe: MATT, groesse: 13, hell: false });
    rangTafel(rx, Math.round(view.H * 0.3), 250 * k);
  } else if (inRennen()) {
    if (RN.ph === 'rennen' || !amBoden) torMarke();      // unter den Tafeln
    const y = uhrTafel(oben); ampel();
    if (RN.verfehlt > 0) glasZeile(view.W / 2, y + 58 * k, amBoden ? 'Tor verfehlt: zurück zum letzten Tor' : 'Ring verfehlt: umdrehen', k, amBoden ? 'U' : '', { farbe: ROT, gewicht: 600 });
    if (RN.aufgeben > 0) glasZeile(view.W / 2, view.H * 0.42, 'Noch einmal drücken: Rennen aufgeben', k, 'L', { farbe: HELL });
    karte(rx + 40 * k, rangTafel(rx, Math.round(view.H * 0.3), 250 * k), 210 * k);
  } else if (RN.ph === 'ende') { ergebnis(); if (RN.teil.length > 1) rangTafel(rx, Math.round(view.H * 0.3), 250 * k); }
  if (zone && RN.ph !== 'ende') startTafel(zone);
  // Am Boden zeigt das Rennen seine Aufforderung selbst; im All steht sie in der Hinweiszeile (hud.ts, ortePrompt)
  const pr = amBoden ? rennPrompt() : null; if (pr) glasZeile(view.W / 2, view.H * 0.66, pr.replace(/^\[E\] /, ''), k, 'E');
  ux.restore();
}
