import { clamp, d3, fmtD } from '../core/util';
import { SECTOR } from '../data/galaxy';
import { P, G, stats, flightMax } from './state';
import { world } from './world';
import { navTarget, SF } from './schnellflug';

// =====================================================================================
// Anzeigen „fein“ (seit 01.12.2026, Würger-Studie): Der Nutzer fand die Anzeigen altmodisch (große Schrift, wenige Balken, einfarbig).
// Hier: dünne Linien, kleine Schrift, Kästen mit Eckwinkeln, Segmentbalken, Bogenanzeigen, mehr Inhalt. Kühles Blau-Weiß mit Bernstein und
// Rot nur für Warnungen. Gezeichnet wird in den Einheiten des Schirms (Höhe 250, bei Funk 100), siehe GROESSE2 in cockpit.ts.
// cockpit.ts ruft zeichneFein() für Cockpits mit ui: 'fein'; was hier nicht bekannt ist, zeichnet die alte Fassung.
// =====================================================================================
interface Schirm { c: HTMLCanvasElement; x: CanvasRenderingContext2D; w: number; h: number }
const FM = '"Share Tech Mono",Consolas,monospace';
// Farbsätze: Blau-Weiß (Würger) und Bernstein (Milan). feinFarbe() stellt um; cockpit.ts ruft es mit der Farbe des Cockpits auf.
const BLAU = { bg: '#04090f', kopf: '#0b1622', lin: 'rgba(130,200,255,.32)', fein: 'rgba(130,200,255,.07)', dim: 'rgba(165,212,245,.66)', hi: '#8fdcff', w: '#eef8ff', warn: '#ffb347' };
const BERNSTEIN = { bg: '#0c0703', kopf: '#1d1107', lin: 'rgba(255,186,110,.34)', fein: 'rgba(255,186,110,.08)', dim: 'rgba(246,208,165,.68)', hi: '#ffc070', w: '#fff3e2', warn: '#fff08a' };
export function feinFarbe(farbe?: string) { Object.assign(C, farbe === 'bernstein' ? BERNSTEIN : BLAU); }
const C = { bg: '#04090f', kopf: '#0b1622', lin: 'rgba(130,200,255,.32)', fein: 'rgba(130,200,255,.07)', dim: 'rgba(165,212,245,.66)', hi: '#8fdcff', w: '#eef8ff', warn: '#ffb347', rot: '#ff5c4a', ok: '#72f5b4' };
type X = CanvasRenderingContext2D;
function txt(x: X, t: string, px: number, py: number, g = 8, col = C.dim, al: CanvasTextAlign = 'left', fett = false) {
  x.font = `${fett ? '700 ' : ''}${g}px ${FM}`; x.fillStyle = col; x.textAlign = al; x.fillText(t, px, py); x.textAlign = 'left';
}
function rahmen(s: Schirm, titel: string, rechts: string, tasten: string[]) {
  const x = s.x, W = s.w, H = s.h; x.globalAlpha = 1; x.textBaseline = 'alphabetic';
  x.fillStyle = C.bg; x.fillRect(0, 0, W, H);
  x.strokeStyle = C.fein; x.lineWidth = 0.5; x.beginPath();
  for (let i = 8; i < W; i += 10) { x.moveTo(i, 17); x.lineTo(i, H - 15); } for (let j = 20; j < H - 15; j += 10) { x.moveTo(4, j); x.lineTo(W - 4, j); } x.stroke();
  x.fillStyle = C.kopf; x.fillRect(0, 0, W, 15); x.fillStyle = C.hi; x.fillRect(0, 15, W, 0.8); x.fillRect(0, 0, 3, 15);
  txt(x, titel, 8, 11, 9.5, C.w, 'left', true); txt(x, rechts, W - 6, 10.5, 7, C.dim, 'right');
  // Fußzeile: Beschriftung der Tasten unter der Anzeige
  x.fillStyle = C.kopf; x.fillRect(0, H - 13, W, 13); x.fillStyle = C.lin; x.fillRect(0, H - 13, W, 0.6);
  tasten.forEach((t, i) => { const cx = W * (i + 0.5) / tasten.length; txt(x, t, cx, H - 4, 6.5, i === 0 ? C.hi : C.dim, 'center'); if (i) { x.fillStyle = C.lin; x.fillRect(W * i / tasten.length, H - 11, 0.6, 9); } });
}
function kasten(x: X, px: number, py: number, w: number, h: number, titel = '') {
  x.fillStyle = 'rgba(120,190,255,.045)'; x.fillRect(px, py, w, h); x.strokeStyle = C.lin; x.lineWidth = 0.6; x.strokeRect(px + 0.3, py + 0.3, w - 0.6, h - 0.6);
  x.strokeStyle = C.hi; x.lineWidth = 1.2; x.beginPath(); const e = 5;
  for (const [ax, ay, sx, sy] of [[px, py, 1, 1], [px + w, py, -1, 1], [px, py + h, 1, -1], [px + w, py + h, -1, -1]] as const) { x.moveTo(ax + sx * e, ay); x.lineTo(ax, ay); x.lineTo(ax, ay + sy * e); }
  x.stroke();
  if (titel) { x.font = `6.5px ${FM}`; const tw = x.measureText(titel).width + 6; x.fillStyle = C.bg; x.fillRect(px + 7, py - 3.5, tw, 7); txt(x, titel, px + 10, py + 2.4, 6.5, C.hi); }
}
function seg(x: X, px: number, py: number, w: number, h: number, f: number, n: number, col: string, senkrecht = false) {
  f = clamp(f, 0, 1);
  for (let i = 0; i < n; i++) {
    const an = (i + 0.5) / n <= f; x.fillStyle = an ? col : 'rgba(130,200,255,.13)';
    if (senkrecht) x.fillRect(px, py + h - (i + 1) * h / n + 0.7, w, h / n - 1.4); else x.fillRect(px + i * w / n + 0.7, py, w / n - 1.4, h);
  }
}
function bogen(x: X, cx: number, cy: number, r: number, f: number, col: string, breit = 3.2) {
  const a0 = 0.75 * Math.PI, a1 = 2.25 * Math.PI; f = clamp(f, 0, 1);
  x.lineWidth = breit; x.strokeStyle = 'rgba(130,200,255,.14)'; x.beginPath(); x.arc(cx, cy, r, a0, a1); x.stroke();
  x.strokeStyle = col; x.beginPath(); x.arc(cx, cy, r, a0, a0 + (a1 - a0) * f); x.stroke();
  x.lineWidth = 0.6; x.strokeStyle = C.lin; x.beginPath();
  for (let i = 0; i <= 12; i++) { const a = a0 + (a1 - a0) * i / 12, r0 = r + breit * 0.5 + 1.5, r1 = r0 + (i % 3 ? 2 : 4); x.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); x.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); }
  x.stroke();
}
function plakette(x: X, px: number, py: number, w: number, t: string, an: boolean, col = C.ok) {
  x.strokeStyle = an ? col : C.lin; x.lineWidth = 0.7; x.strokeRect(px, py, w, 11); if (an) { x.fillStyle = col; x.globalAlpha = 0.16; x.fillRect(px, py, w, 11); x.globalAlpha = 1; x.fillRect(px, py, 2, 11); }
  txt(x, t, px + w / 2 + 1, py + 7.8, 6.5, an ? col : C.dim, 'center');
}
const zahl = (n: number, st = 3) => String(Math.round(n)).padStart(st, '0');

function waffen(s: Schirm) {
  const x = s.x, S = stats(), W = s.w, lk: any = G.lockT; rahmen(s, 'WAFFEN', P.tool === 'laser' ? 'MODUS · LASER' : 'MODUS · KANONEN', ['SICHER', 'GRP 1', 'GRP 2', 'FK', 'WAHL']);
  const mf = S.maxAmmo ? P.ammo / S.maxAmmo : 0, knapp = mf < 0.15;
  kasten(x, 6, 24, 186, 112, 'BEWAFFNUNG');
  for (let i = 0; i < 2; i++) {
    const y = 40 + i * 30; txt(x, `K${i + 1}`, 12, y, 9, C.w, 'left', true); txt(x, 'ROTATIONSKANONE 30', 30, y, 6.5); txt(x, zahl(P.ammo / 2, 3), 186, y + 1, 12, knapp ? C.warn : C.w, 'right', true);
    seg(x, 12, y + 5, 174, 5, mf, 29, knapp ? C.warn : C.hi); txt(x, G.overheat ? 'GESPERRT' : 'BEREIT', 12, y + 18, 6, G.overheat ? C.rot : C.ok);
  }
  const n = Math.max(1, S.maxRockets || 0); txt(x, 'FK', 12, 104, 9, C.w, 'left', true); txt(x, 'LENKFLUGKÖRPER', 30, 104, 6.5); txt(x, `${P.rockets}/${n}`, 186, 105, 11, P.rockets ? C.w : C.warn, 'right', true);
  for (let i = 0; i < n; i++) { const w = (174 - (n - 1) * 3) / n, bx = 12 + i * (w + 3); x.strokeStyle = C.lin; x.lineWidth = 0.6; x.strokeRect(bx, 110, w, 16); if (i < P.rockets) { x.fillStyle = C.warn; x.fillRect(bx + 2, 112, w - 4, 12); } }
  // Träger: Draufsicht mit Aufhängungen
  kasten(x, 198, 24, W - 204, 112, 'TRÄGER'); const cx = 198 + (W - 204) / 2, cy = 84;
  x.strokeStyle = C.dim; x.lineWidth = 0.9; x.beginPath(); x.moveTo(cx, cy - 46); x.lineTo(cx + 9, cy - 18); x.lineTo(cx + 54, cy + 22); x.lineTo(cx + 54, cy + 32); x.lineTo(cx + 12, cy + 26); x.lineTo(cx + 8, cy + 42); x.lineTo(cx - 8, cy + 42);
  x.lineTo(cx - 12, cy + 26); x.lineTo(cx - 54, cy + 32); x.lineTo(cx - 54, cy + 22); x.lineTo(cx - 9, cy - 18); x.closePath(); x.stroke();
  for (const sx of [-1, 1]) { x.fillStyle = knapp ? C.warn : C.hi; x.fillRect(cx + sx * 6 - 1.5, cy - 30, 3, 9); }
  for (let i = 0; i < n; i++) { const sx = i % 2 ? 1 : -1, k = Math.floor(i / 2), px = cx + sx * (24 + k * 14), py = cy + 14 + k * 5; x.strokeStyle = C.lin; x.strokeRect(px - 3, py - 6, 6, 12); if (i < P.rockets) { x.fillStyle = C.warn; x.fillRect(px - 2, py - 5, 4, 10); } }
  // Wärme und Erfassung
  kasten(x, 6, 144, 120, 86, 'WÄRME'); const hf = G.heat / 100, hc = G.overheat ? C.rot : G.heat > 70 ? C.warn : C.hi;
  bogen(x, 66, 196, 28, hf, hc); txt(x, String(Math.round(G.heat)), 66, 201, 17, hc, 'center', true); txt(x, G.overheat ? 'ÜBERHITZT' : '% LAUF', 66, 212, 6, G.overheat ? C.rot : C.dim, 'center');
  kasten(x, 132, 144, W - 138, 86, 'ERFASSUNG');
  if (lk) {
    const d = d3(lk.x, lk.y, lk.z, P.x, P.y, P.z), nm = lk.type === 'mother' ? 'BIENENSTOCK' : lk.type === 'bomber' ? 'FERROX-BOMBER' : lk.type === 'ziel' ? 'ÜBUNGSZIEL' : 'FERROX-JÄGER';
    txt(x, nm, 140, 162, 9, C.rot, 'left', true); txt(x, fmtD(d).toUpperCase(), W - 12, 186, 20, C.w, 'right', true); txt(x, 'ABSTAND', 140, 186, 6.5);
    if (lk.maxhp) { txt(x, 'STRUKTUR', 140, 204, 6.5); seg(x, 140, 208, W - 154, 6, lk.hp / lk.maxhp, 24, C.rot); }
    plakette(x, 140, 217, 60, 'FK FREI', P.rockets > 0, C.warn);
  } else { txt(x, 'KEIN ZIEL', 140, 166, 11, C.dim, 'left', true); txt(x, 'SUCHKOPF IN BEREITSCHAFT', 140, 180, 6.5); x.strokeStyle = C.lin; x.lineWidth = 0.6; x.setLineDash([3, 3]); x.strokeRect(140, 190, W - 154, 30); x.setLineDash([]); }
}

function lage(s: Schirm) {
  const x = s.x, W = s.w, H = s.h, RW = 3000, cx = Math.min(W * 0.36, 128), cy = 128, R = 98; rahmen(s, 'LAGE', `${(SECTOR[P.sector]?.name || P.sector || '').toUpperCase()} · 3,0 KM`, ['BEREICH', 'ZIEL +', 'ZIEL −', 'FILTER', 'KARTE']);
  x.strokeStyle = C.lin; x.lineWidth = 0.6; for (const k of [1 / 3, 2 / 3, 1]) { x.beginPath(); x.arc(cx, cy, R * k, 0, Math.PI * 2); x.stroke(); }
  x.beginPath(); x.moveTo(cx - R, cy); x.lineTo(cx + R, cy); x.moveTo(cx, cy - R); x.lineTo(cx, cy + R);
  for (let i = 0; i < 72; i++) { const a = i * Math.PI / 36, r0 = R, r1 = R + (i % 6 ? 2 : 5); x.moveTo(cx + Math.sin(a) * r0, cy - Math.cos(a) * r0); x.lineTo(cx + Math.sin(a) * r1, cy - Math.cos(a) * r1); } x.stroke();
  txt(x, '1', cx + 3, cy - R / 3 + 7, 6); txt(x, '2', cx + 3, cy - R * 2 / 3 + 7, 6); txt(x, '3 KM', cx + 3, cy - R + 7, 6);
  const a = (performance.now() / 1000 * 1.6) % (Math.PI * 2), g = x.createConicGradient(a - Math.PI / 2, cx, cy); g.addColorStop(0, 'rgba(143,220,255,.2)'); g.addColorStop(0.14, 'rgba(143,220,255,0)'); g.addColorStop(1, 'rgba(143,220,255,0)');
  x.save(); x.translate(cx, cy); x.scale(-1, 1); x.translate(-cx, -cy); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, R, 0, Math.PI * 2); x.fill(); x.restore();
  const cyaw = Math.cos(P.yaw), syaw = Math.sin(P.yaw); const liste: { n: string; d: number; col: string }[] = [];
  const punkt = (wx: number, wz: number, col: string, art: number, name = '', rand = false) => {
    const dx = wx - P.x, dz = wz - P.z; let rx = dx * cyaw - dz * syaw, fz = -(dx * syaw + dz * cyaw); const d = Math.hypot(rx, fz);
    if (name) liste.push({ n: name, d, col });
    if (d > RW) { if (!rand) return; rx *= RW / d; fz *= RW / d; }
    const px = cx + rx / RW * R, py = cy - fz / RW * R; x.fillStyle = col; x.strokeStyle = col; x.lineWidth = 1;
    if (art === 0) x.fillRect(px - 0.8, py - 0.8, 1.6, 1.6);
    else if (art === 1) x.strokeRect(px - 3, py - 3, 6, 6);
    else if (art === 2) { x.beginPath(); x.arc(px, py, 3, 0, Math.PI * 2); x.stroke(); }
    else if (art === 3) { x.beginPath(); x.moveTo(px, py - 3.5); x.lineTo(px + 3, py + 2.5); x.lineTo(px - 3, py + 2.5); x.closePath(); x.stroke(); }
    else { x.beginPath(); x.moveTo(px, py - 4); x.lineTo(px + 4, py); x.lineTo(px, py + 4); x.lineTo(px - 4, py); x.closePath(); x.fill(); }
  };
  for (const a2 of world.asteroids) if (Math.abs(a2.x - P.x) < RW && Math.abs(a2.z - P.z) < RW) punkt(a2.x, a2.z, 'rgba(165,212,245,.5)', 0);
  for (const st of world.stations as any[]) punkt(st.x, st.z, C.hi, 1, (st.name || 'STATION').toUpperCase(), true);
  for (const gt of world.gates as any[]) punkt(gt.x, gt.z, C.warn, 2, 'SPRUNGTOR', true);
  for (const t of world.traffic as any[]) if (t.alive !== false) punkt(t.x, t.z, '#c9b8ff', 3, 'VERKEHR');
  for (const w of world.allies as any[]) if (w.alive) punkt(w.x, w.z, C.ok, 3, 'VERBÜNDET');
  for (const e of world.enemies as any[]) punkt(e.x, e.z, C.rot, 4, e.type === 'mother' ? 'BIENENSTOCK' : 'FERROX', e.type === 'mother');
  x.fillStyle = C.w; x.beginPath(); x.moveTo(cx, cy - 5); x.lineTo(cx + 3.5, cy + 4); x.lineTo(cx, cy + 2); x.lineTo(cx - 3.5, cy + 4); x.closePath(); x.fill();
  // rechte Spalte: Kontakte nach Abstand, Kurs
  const lx = cx + R + 14, lw = W - lx - 6; if (lw < 60) return;
  kasten(x, lx, 24, lw, 150, `KONTAKTE ${liste.length}`); liste.sort((p, q) => p.d - q.d);
  liste.slice(0, 9).forEach((k, i) => { const y = 40 + i * 15; x.fillStyle = k.col; x.fillRect(lx + 6, y - 6, 2, 8); txt(x, k.n.slice(0, 14), lx + 12, y, 7, C.w); txt(x, fmtD(k.d).toUpperCase(), lx + lw - 6, y, 7, k.col, 'right'); });
  if (!liste.length) txt(x, 'KEINE', lx + 8, 42, 7);
  kasten(x, lx, 182, lw, 48, 'KURS'); txt(x, zahl(((-P.yaw * 180 / Math.PI) % 360 + 360) % 360), lx + 8, 216, 22, C.w, 'left', true);
  const feinde = world.enemies.length; plakette(x, lx + lw - 62, 196, 56, feinde ? `FERROX ${feinde}` : 'FREI', true, feinde ? C.rot : C.ok); txt(x, 'GRAD', lx + 56, 216, 6.5);
}

function systeme(s: Schirm) {
  const x = s.x, S = stats(), W = s.w, hf = P.hull / S.maxHull, sf = S.maxShield ? P.shield / S.maxShield : 0; rahmen(s, 'SYSTEME', (P.shipName || '').toUpperCase().slice(0, 14), ['STATUS', 'ENERGIE', 'SCHADEN', 'KLIMA', 'TEST']);
  kasten(x, 6, 24, 176, 100, 'ZELLE');
  const ring = (cx: number, f: number, t: string, wert: number, col: string) => { bogen(x, cx, 78, 30, f, col, 3.6); txt(x, String(Math.ceil(wert)), cx, 84, 16, col, 'center', true); txt(x, t, cx, 96, 6.5, C.dim, 'center'); txt(x, `${Math.round(f * 100)} %`, cx, 114, 7, C.w, 'center'); };
  ring(52, hf, 'RUMPF', P.hull, hf < 0.3 ? C.rot : hf < 0.6 ? C.warn : C.hi); ring(136, sf, 'SCHILD', P.shield, sf < 0.25 ? C.warn : C.hi);
  // Energieverteilung: Triebwerk aus dem Schub, Waffen aus der Wärme, Schild aus dem Nachladen
  kasten(x, 188, 24, W - 194, 100, 'ENERGIE');
  const v = Math.hypot(P.vx, P.vy, P.vz), last = [clamp(0.25 + G.thrust * 0.75, 0, 1), clamp(0.2 + G.heat / 110, 0, 1), clamp(sf < 1 ? 0.85 : 0.35, 0, 1)], nm = ['TRW', 'WAF', 'SCH'];
  last.forEach((f, i) => { const bx = 204 + i * ((W - 226) / 3); seg(x, bx, 36, 16, 66, f, 14, i === 1 && G.heat > 70 ? C.warn : C.hi, true); txt(x, nm[i], bx + 8, 112, 6.5, C.dim, 'center'); txt(x, `${Math.round(f * 100)}`, bx + 22, 46, 7, C.w); });
  kasten(x, 6, 132, W - 12, 52, 'WERTE');
  const zeile = (k: string, wv: string, px: number, py: number, col = C.w) => { txt(x, k, px, py, 6.5); txt(x, wv, px + 104, py, 8, col, 'right', true); };
  zeile('KERNTEMPERATUR', `${Math.round(410 + G.thrust * 240 + G.heat * 1.2)} K`, 12, 148); zeile('KÜHLMITTEL', `${Math.round(96 - G.heat * 0.3)} %`, 12, 162); zeile('MUNITION', String(P.ammo), 12, 176, S.maxAmmo && P.ammo < S.maxAmmo * 0.15 ? C.warn : C.w);
  zeile('FAHRT', `${Math.round(v)} M/S`, W / 2 + 6, 148); zeile('LEBENSERHALTUNG', 'NORMAL', W / 2 + 6, 162, C.ok); zeile('HAUPTSCHIENE', '28,1 V', W / 2 + 6, 176);
  const pw = (W - 12 - 3 * 4) / 4;
  ['FAHRWERK EIN', 'RCS', 'SCHILDGEN.', G.jd ? 'SPRUNG LÄDT' : 'SPRUNG'].forEach((t, i) => plakette(x, 6 + i * (pw + 4), 192, pw, t, i === 3 ? !!G.jd : i === 2 ? P.shield > 1 : true, i === 3 ? C.warn : C.ok));
  if (hf < 0.3) { x.fillStyle = C.rot; x.globalAlpha = 0.5 + 0.5 * Math.sin(performance.now() / 160); txt(x, 'RUMPFSCHADEN', W / 2, 220, 10, C.rot, 'center', true); x.globalAlpha = 1; }
  else txt(x, 'KEINE STÖRUNG', W / 2, 220, 8, C.ok, 'center');
}

function ziel(s: Schirm) {
  const x = s.x, W = s.w, nt = navTarget(), lk: any = G.lockT, v = Math.hypot(P.vx, P.vy, P.vz); rahmen(s, 'ZIEL · NAV', (SECTOR[P.sector]?.name || P.sector || '').toUpperCase().slice(0, 14), ['NAV', 'ROUTE', 'ZIEL', 'MARKE', 'LÖSCHEN']);
  kasten(x, 6, 24, W - 12, 96, 'KURS AUF');
  if (nt) {
    const d = d3(nt.x, nt.y, nt.z, P.x, P.y, P.z); txt(x, nt.name.toUpperCase().slice(0, 22), 14, 44, 11, C.warn, 'left', true); txt(x, fmtD(d).toUpperCase(), 14, 84, 30, C.w, 'left', true);
    txt(x, 'ABSTAND', 14, 96, 6.5); txt(x, 'ANKUNFT', W - 16, 60, 6.5, C.dim, 'right'); txt(x, v > 2 ? `${Math.min(999, Math.round(d / v))} S` : '—', W - 16, 84, 16, C.hi, 'right', true);
    seg(x, 14, 104, W - 28, 5, 1 - clamp(d / 6000, 0, 1), 40, C.warn);
  } else { txt(x, 'KEIN ZIEL', 14, 48, 12, C.dim, 'left', true); txt(x, 'TASTE N WÄHLT DAS NÄCHSTE ZIEL', 14, 64, 6.5); }
  if (P.route && P.route !== P.sector) txt(x, `ROUTE → ${(SECTOR[P.route]?.name || P.route).toUpperCase()}`, W - 16, 44, 7, C.hi, 'right');
  kasten(x, 6, 128, W - 12, 102, 'ERFASST');
  const cx = W - 62, cy = 180; x.strokeStyle = lk ? C.rot : C.lin; x.lineWidth = 1; x.beginPath();
  for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { x.moveTo(cx + sx * 34, cy + sy * 22); x.lineTo(cx + sx * 34, cy + sy * 34); x.lineTo(cx + sx * 22, cy + sy * 34); }
  x.moveTo(cx - 8, cy); x.lineTo(cx + 8, cy); x.moveTo(cx, cy - 8); x.lineTo(cx, cy + 8); x.stroke();
  if (lk) {
    const d = d3(lk.x, lk.y, lk.z, P.x, P.y, P.z), nm = lk.type === 'mother' ? 'BIENENSTOCK' : lk.type === 'bomber' ? 'FERROX-BOMBER' : lk.type === 'ziel' ? 'ÜBUNGSZIEL' : 'FERROX-JÄGER';
    x.fillStyle = C.rot; x.beginPath(); x.moveTo(cx, cy - 12); x.lineTo(cx + 12, cy); x.lineTo(cx, cy + 12); x.lineTo(cx - 12, cy); x.closePath(); x.globalAlpha = 0.5; x.fill(); x.globalAlpha = 1;
    txt(x, nm, 14, 148, 10, C.rot, 'left', true); txt(x, fmtD(d).toUpperCase(), 14, 180, 24, C.w, 'left', true); txt(x, 'ABSTAND', 14, 192, 6.5);
    if (lk.maxhp) { txt(x, `STRUKTUR ${Math.round(100 * clamp(lk.hp / lk.maxhp, 0, 1))} %`, 14, 208, 6.5); seg(x, 14, 212, W - 150, 6, lk.hp / lk.maxhp, 24, C.rot); }
  } else { txt(x, 'KEIN ZIEL ERFASST', 14, 150, 9, C.dim, 'left', true); txt(x, 'SENSOREN AKTIV', 14, 164, 6.5, C.ok); }
}

function antrieb(s: Schirm) {
  const x = s.x, W = s.w, v = Math.hypot(P.vx, P.vy, P.vz), vm = Math.max(1, flightMax()); rahmen(s, 'ANTRIEB', `MAX ${Math.round(vm)}`, ['MODUS', 'KOPPEL', 'TRIMM', 'TEST']);
  kasten(x, 6, 24, W - 12, 82, 'FAHRT'); txt(x, String(Math.round(v)), W - 54, 76, 46, C.w, 'right', true); txt(x, 'M/S', W - 14, 76, 8, C.dim, 'right');
  seg(x, 14, 86, W - 28, 7, v / vm, 36, v > vm * 0.95 ? C.warn : C.hi); txt(x, '0', 14, 102, 6); txt(x, String(Math.round(vm)), W - 14, 102, 6, C.dim, 'right');
  kasten(x, 6, 114, 118, 116, 'SCHUB'); bogen(x, 65, 180, 34, G.thrust, C.hi, 4); txt(x, String(Math.round(G.thrust * 100)), 65, 187, 20, C.w, 'center', true); txt(x, 'PROZENT', 65, 200, 6, C.dim, 'center');
  kasten(x, 130, 114, W - 136, 116, 'BETRIEB');
  const mod = SF.phase === 'fly' ? 2 : G.jd ? 3 : G.cruise ? 1 : 0;
  ['MANÖVER', 'NAVIGATION', 'SCHNELLFLUG', 'SPRUNG LÄDT'].forEach((t, i) => plakette(x, 138, 128 + i * 16, W - 152, t, mod === i, i >= 2 ? C.warn : C.ok));
  txt(x, 'DÜSEN', 138, 204, 6.5); seg(x, 138, 208, W - 152, 5, clamp(0.15 + G.thrust * 0.85, 0, 1), 18, C.hi); txt(x, 'NACHBR.', 138, 224, 6.5, G.thrust > 0.92 ? C.warn : C.dim);
}

function funk(s: Schirm) {
  const x = s.x, W = s.w, H = s.h, t = performance.now() / 1000; x.fillStyle = C.bg; x.fillRect(0, 0, W, H); x.textBaseline = 'alphabetic';
  x.fillStyle = C.hi; x.fillRect(0, 0, 3, H); txt(x, 'FUNK · BASTION', 10, 22, 13, C.dim); txt(x, 'KANAL 07', 10, 62, 34, C.w, 'left', true); txt(x, '121,500', 10, 88, 16, C.hi);
  for (let i = 0; i < 16; i++) { const h = 8 + 26 * Math.abs(Math.sin(t * (1.3 + i * 0.37) + i)); x.fillStyle = i > 12 ? C.warn : C.hi; x.fillRect(W - 12 - (16 - i) * 6, H - 12 - h, 4, h); }
}

/** zeichnet den Schirm in der feinen Fassung; false, wenn es für ihn keine gibt */
export function zeichneFein(name: string, s: Schirm): boolean {
  if (name === 'Schirm Waffen') waffen(s); else if (name === 'Schirm Lage' || name === 'Schirm Karte') lage(s); else if (name === 'Schirm Systeme' || name === 'Schirm Schiff') systeme(s);
  else if (name === 'Schirm Ziel') ziel(s); else if (name === 'Schirm Antrieb') antrieb(s); else if (name === 'Schirm Funk') funk(s); else return false;
  return true;
}
