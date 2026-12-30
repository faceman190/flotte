import { HW } from '../data/handwaffen';
import { ux, view } from '../core/engine';
import { clamp } from '../core/util';
import { settings, G } from '../game/state';
import { weapon } from '../game/dungeon';
import { GUN, gunWert, gunSync, gunMode, gunLeer, aimK, gunSpread, KILL } from '../game/footgun';
import { munZahl, munRest } from '../game/munition';
import { ZB } from '../game/zielblick';
import { LYRA_ITEM, LYRA_HALT } from '../game/lyraGuns';
import { P } from '../game/state';
import { grenadeCount } from '../game/granate';

// Anzeige zu Fuß (seit Alpha 1.54, Gegenstück zur Ringanzeige im Schiff): unten rechts ein Ring mit dem Leben, die Zahl in der Mitte,
// links daneben Waffe mit Magazin und Schussmodus. Planet und Mine benutzen dieselbe Anzeige. Dazu die schlichte Aufforderung [E] und die
// Ortszeile oben, damit alle Ansichten zu Fuß gleich aussehen.
const GREEN = '#9fd8a8', DIM = '#7d8d99', TXT = '#dfe7ec', TRACK = 'rgba(40,56,68,.85)', AMBER = '#ffb347', RED = '#ff6b5b';
const FONT = (w: number, s: number) => `${w} ${s}px Rajdhani, "IBM Plex Sans", sans-serif`;
const lifeCol = (f: number) => (f < 0.3 ? RED : f < 0.6 ? AMBER : GREEN);
const TAU = Math.PI * 2;
// ---------- Glasstil (seit 2026-12-02, wie das Flug-HUD in hud.ts und die Randanzeigen in style.css) ----------
// Abgerundete, leicht durchsichtige Flächen mit feiner heller Kante; Marken in Saira Condensed, Sätze in IBM Plex Sans, Tasten als Kappen.
// Vorher: eckige dunkle Kästen, Schreibmaschinenschrift (Share Tech Mono). Die Größe folgt der Fensterbreite und der Einstellung „HUD-Größe“.
export const F_MARKE = '"Saira Condensed", Rajdhani, sans-serif', F_TEXT = '"IBM Plex Sans", "Segoe UI", sans-serif';
export const HELL = '#f1f6fa', MATT = 'rgba(196,211,222,.72)';
export const randK = () => clamp(view.W / 1500, 0.9, 1.3) * clamp(settings.hud, 0.8, 1.4);
function rr(x: number, y: number, w: number, h: number, r: number) { ux.beginPath(); if ((ux as any).roundRect) (ux as any).roundRect(x, y, w, h, r); else ux.rect(x, y, w, h); }
/** Glasfläche */
export function glasFlaeche(x: number, y: number, w: number, h: number, r: number) {
  const g = ux.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, 'rgba(34,52,70,.62)'); g.addColorStop(0.45, 'rgba(12,21,31,.66)'); g.addColorStop(1, 'rgba(8,14,21,.7)');
  rr(x, y, w, h, r); ux.fillStyle = g; ux.fill();
  rr(x + 0.5, y + 0.5, w - 1, h - 1, r); ux.lineWidth = 1; ux.strokeStyle = 'rgba(190,220,240,.18)'; ux.stroke();
}
/** Tastenkappe; zeichnen = false misst nur. hell: gefüllt (was jetzt geht) */
export function tastenkappe(t: string, x: number, mitteY: number, k: number, zeichnen = true, hell = false): number {
  ux.font = `600 ${Math.round(12 * k)}px ${F_MARKE}`; (ux as any).letterSpacing = 0.6 * k + 'px';
  const w = Math.max(19 * k, ux.measureText(t.toUpperCase()).width + 11 * k), h = 18 * k;
  if (zeichnen) {
    rr(x, mitteY - h / 2, w, h, 4 * k); ux.fillStyle = hell ? HELL : 'rgba(255,255,255,.1)'; ux.fill();
    ux.lineWidth = 1; ux.strokeStyle = hell ? HELL : 'rgba(255,255,255,.3)'; ux.stroke();
    ux.textAlign = 'center'; ux.fillStyle = hell ? '#08131d' : HELL; ux.fillText(t.toUpperCase(), x + w / 2 + 0.3 * k, mitteY + 4.2 * k);
  }
  (ux as any).letterSpacing = '0px'; return w;
}
/** Zeile auf einer Glasfläche, mittig an cx: optional Taste, dann Text. Gibt die Fläche zurück */
export function glasZeile(cx: number, mitteY: number, text: string, k: number, taste = '', o: { groesse?: number; farbe?: string; gewicht?: number; hell?: boolean; max?: number } = {}) {
  const fs = Math.round((o.groesse || 14) * k), font = `${o.gewicht || 500} ${fs}px ${F_TEXT}`, h = Math.round(fs * 2.05), pad = 13 * k, lu = 9 * k;
  const kw = taste ? tastenkappe(taste, 0, 0, k, false) : 0;
  ux.font = font; let t = text, tw = ux.measureText(t).width;
  const max = (o.max || view.W - 40) - pad * 2 - (kw ? kw + lu : 0);
  if (tw > max) { while (t.length > 4 && ux.measureText(t + '…').width > max) t = t.slice(0, -1); t += '…'; tw = ux.measureText(t).width; }
  const w = pad * 2 + tw + (kw ? kw + lu : 0), x = cx - w / 2, y = mitteY - h / 2;
  glasFlaeche(x, y, w, h, h / 2);
  let px = x + pad;
  if (kw) { tastenkappe(taste, px, mitteY, k, true, o.hell !== false); px += kw + lu; }
  ux.font = font; ux.textAlign = 'left'; ux.fillStyle = o.farbe || HELL; ux.fillText(t, px, mitteY + fs * 0.34);
  return { x, y, w, h };
}

// Symbole aus dem Lyra-Paket (asset-src/tex-world/hud_ly_…, scripts/build-lyra.mjs): weiß mit Transparenz, hier eingefärbt gezeichnet.
// Geladen beim ersten Gebrauch; bis dahin (und wenn eines fehlt) bleibt die Anzeige ohne Symbol.
const IMG: Record<string, HTMLImageElement | null> = {};
function icon(name: string): HTMLImageElement | null {
  if (!(name in IMG)) { const url = window.TEXDATA?.[name]; if (url) { const im = new Image(); im.src = url; IMG[name] = im; } else IMG[name] = null; }
  const im = IMG[name];
  return im && im.complete && im.naturalWidth ? im : null;
}
// Symbol rechtsbündig an x zeichnen, Höhe h; gibt die Breite zurück
function drawIcon(name: string, x: number, y: number, h: number, alpha = 1) {
  const im = icon(name); if (!im) return 0;
  const w = h * im.naturalWidth / im.naturalHeight;
  ux.globalAlpha = alpha; ux.drawImage(im, x - w, y, w, h); ux.globalAlpha = 1;
  return w;
}

// Fadenkreuz zu Fuß (seit 2026-11-23, Planet und Mine gleich): Punkt in der Mitte (Lyras Fadenkreuzpunkt), vier Striche im Abstand der
// Streuung der Waffe – beim Zielen (rechte Maustaste) rücken sie zusammen. Treffer: vier schräge Marken. Abschüsse in Folge innerhalb
// von 4 s: Symbol und Wort darunter (Doppel-, Dreifach-, Vierfachabschuss). fov: Sichtfeld der Ansicht ohne Zielen (Grad, senkrecht).
const STREAK = ['', '', 'Doppelabschuss', 'Dreifachabschuss', 'Vierfachabschuss'];
export function drawFootCross(fov: number) {
  const W = view.W, H = view.H, cx = W / 2, cy = H / 2, w = weapon(), ak = aimK();
  ux.save();
  const hit = G.hitMark > 0;
  const gap = clamp(Math.tan(gunSpread(w.spread)) / Math.tan(fov * Math.PI / 360) * (H / 2) * (1 + 0.2 * ak), 4, 60) + 3;
  ux.strokeStyle = hit ? AMBER : 'rgba(255,255,255,.82)'; ux.lineWidth = 1.5; ux.shadowColor = 'rgba(0,0,0,.6)'; ux.shadowBlur = 2;
  const len = 7 - 2 * ak;
  // Wer durch das Visier der Waffe schaut, zielt mit dessen Strichbild, Leuchtpunkt oder Korn: Das Fadenkreuz blendet aus, Treffermarken bleiben
  const kreuz = ak > 0 ? 1 - clamp((Math.min(ak, ZB.k) - 0.35) / 0.4, 0, 1) : 1; ux.globalAlpha = kreuz;
  for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { ux.beginPath(); ux.moveTo(cx + ax * gap, cy + ay * gap); ux.lineTo(cx + ax * (gap + len), cy + ay * (gap + len)); ux.stroke(); }
  const dot = icon('hud_ly_dot');
  if (dot) { ux.globalAlpha = Math.max(0.9 * kreuz, ak > 0 && ZB.k > 0 && ZB.offen ? 0.7 : 0); ux.drawImage(dot, cx - 3.5, cy - 3.5, 7, 7); ux.globalAlpha = 1; }
  else { ux.fillStyle = 'rgba(255,255,255,.8)'; ux.beginPath(); ux.arc(cx, cy, 1.8, 0, TAU); ux.fill(); }
  ux.globalAlpha = 1;
  // Treffermarke; nach einem Abschuss kurz rot und größer
  const since = (performance.now() - KILL.at) / 1000, kill = since < 0.35;
  if (hit || kill) {
    ux.strokeStyle = kill ? RED : AMBER; ux.lineWidth = 2;
    const a = kill ? 9 : 7, b = kill ? 17 : 13;
    for (const [dx, dy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { ux.beginPath(); ux.moveTo(cx + dx * a, cy + dy * a); ux.lineTo(cx + dx * b, cy + dy * b); ux.stroke(); }
  }
  // Abschüsse in Folge
  if (KILL.n >= 2 && since < 2.4) {
    const n = Math.min(4, KILL.n), a = since < 0.15 ? since / 0.15 : since > 1.9 ? (2.4 - since) / 0.5 : 1, y = H * 0.3, s = 46 * (1 + 0.25 * Math.max(0, 1 - since / 0.2));
    ux.shadowBlur = 8;
    const im = icon('hud_ly_kill' + n);
    if (im) { ux.globalAlpha = a; ux.drawImage(im, cx - s / 2, y - s / 2, s, s * im.naturalHeight / im.naturalWidth); }
    ux.globalAlpha = a; ux.textAlign = 'center'; ux.font = FONT(600, 15); (ux as any).letterSpacing = '2px'; ux.fillStyle = TXT;
    ux.fillText(STREAK[n].toUpperCase(), cx, y + 44);
  }
  ux.restore();
}

export function drawFootRing(hp: number, max: number, hurt = 0) {
  const W = view.W, H = view.H, k = clamp(Math.min(W / 1250, H / 780), 0.7, 1.15) * settings.hud;
  const R = 46, cx = W - (14 + R + 6) * k, cy = H - (14 + R + 6) * k, f = clamp(hp / Math.max(1, max), 0, 1);
  ux.save(); ux.translate(Math.round(cx), Math.round(cy)); ux.scale(k, k);
  const bg = ux.createRadialGradient(-80, 0, 10, -80, 0, 190); bg.addColorStop(0, 'rgba(5,8,11,.68)'); bg.addColorStop(1, 'rgba(5,8,11,0)');   // kräftiger als im Schiff: zu Fuß liegt oft die helle Waffe dahinter
  ux.fillStyle = bg; ux.fillRect(-270, -R - 60, 330, R * 2 + 80);
  // Ring: Leben
  ux.lineCap = 'round'; ux.lineWidth = 4;
  ux.strokeStyle = TRACK; ux.beginPath(); ux.arc(0, 0, R, 0, TAU); ux.stroke();
  const col = hurt > 0.3 ? '#ffffff' : lifeCol(f);
  if (f > 0.002) { ux.strokeStyle = col; ux.beginPath(); ux.arc(0, 0, R, -Math.PI / 2, -Math.PI / 2 + TAU * f); ux.stroke(); }
  ux.lineCap = 'butt';
  // Zahl in der Mitte
  ux.textAlign = 'center';
  ux.font = FONT(600, 26); ux.fillStyle = f < 0.3 ? RED : TXT; ux.fillText(String(Math.ceil(Math.max(0, hp))), 0, 6);
  ux.font = FONT(500, 11); ux.fillStyle = DIM; ux.fillText('Leben', 0, 22);
  // Waffe, Magazin, Schussmodus
  gunSync();
  const w = weapon(), x = -R - 16;
  ux.textAlign = 'right';
  ux.font = FONT(500, 12); ux.fillStyle = DIM; ux.fillText(w.name, x, -26);
  // Umriss der Waffe links daneben (die drei Waffen aus dem Lyra-Paket)
  const ly = LYRA_ITEM[P.gear?.waffe || '']; if (ly) drawIcon('hud_ly_' + LYRA_HALT[ly], x - 112, -21, 28, 0.8);
  const vor = GUN.mun ? munZahl(GUN.mun) : -1, rest = GUN.mun ? munRest(GUN.mun) : 0, einzeln = GUN.max <= 2;      // einzeln: jede Patrone für sich, kein „Magazin“
  if (GUN.reload > 0) {
    ux.font = FONT(600, 17); ux.fillStyle = AMBER; ux.fillText('Nachladen', x, -9);
    const p = 1 - GUN.reload / GUN.reloadT; ux.fillStyle = TRACK; ux.fillRect(x - 60, -4, 60, 2); ux.fillStyle = AMBER; ux.fillRect(x - 60, -4, 60 * clamp(p, 0, 1), 2);
  } else if (gunLeer()) {
    const seit = (performance.now() - GUN.leer) / 1000; ux.globalAlpha = seit < 0.7 ? 0.55 + 0.45 * Math.cos(seit * 27) : 1;
    ux.font = FONT(600, 17); ux.fillStyle = RED; ux.fillText('Keine Munition', x, -8); ux.globalAlpha = 1;
  } else if (GUN.max) {
    const low = GUN.mag <= Math.ceil(GUN.max * 0.25);
    ux.font = FONT(500, 14); ux.fillStyle = DIM; const tail = ' / ' + GUN.max, sw = ux.measureText(tail).width; ux.fillText(tail, x, -7);
    ux.font = FONT(600, 22); ux.fillStyle = low ? RED : TXT; ux.fillText(String(GUN.mag), x - sw, -7);
    if (w.kind) drawIcon('hud_ly_ammo_' + w.kind, x - sw - ux.measureText(String(GUN.mag)).width - 7, -22, 15, low ? 0.95 : 0.6);
  } else { ux.font = FONT(600, 17); ux.fillStyle = TXT; ux.fillText('Energie', x, -9); }
  // Vorrat im Rucksack: ein Strich je Magazin (höchstens acht), daneben die Zahl; halbvoll gewechselte Magazine als „+ n Schuss“
  if (vor >= 0) {
    const col = vor > 2 ? TXT : vor > 0 ? AMBER : RED, t = String(vor), n = Math.min(8, vor);
    ux.font = FONT(600, 15); ux.fillStyle = col; ux.fillText(t, x, 14);
    const x1 = x - ux.measureText(t).width - 5;
    for (let i = 0; i < Math.max(1, n); i++) {
      const bx = x1 - 5 - i * 6.5, by = 3;
      ux.beginPath(); if (einzeln) { ux.moveTo(bx, by + 11); ux.lineTo(bx, by + 4); ux.quadraticCurveTo(bx, by, bx + 2, by - 0.5); ux.quadraticCurveTo(bx + 4, by, bx + 4, by + 4); ux.lineTo(bx + 4, by + 11); } else { ux.moveTo(bx + 1.2, by); ux.lineTo(bx + 5, by); ux.lineTo(bx + 4, by + 11); ux.lineTo(bx, by + 11); }
      ux.closePath(); if (n) { ux.globalAlpha = 0.9; ux.fill(); } else { ux.globalAlpha = 0.8; ux.strokeStyle = RED; ux.lineWidth = 1; ux.stroke(); }
    }
    ux.globalAlpha = 1;
    if (!vor && rest) { ux.font = FONT(500, 12); ux.fillStyle = AMBER; ux.fillText(`+ ${rest} Schuss`, x1 - 12, 14); }
  }
  // Granaten: Symbol und Zahl links unter der Waffe
  { const n = grenadeCount(); if (n > 0) { drawIcon('hud_ly_grenade', x - 122, 14, 20, 0.8); ux.textAlign = 'left'; ux.font = FONT(600, 15); ux.fillStyle = TXT; ux.fillText('× ' + n, x - 118, 31); ux.textAlign = 'right'; } }
  ux.font = FONT(500, 13); ux.fillStyle = DIM; ux.fillText(gunWert()?.werfer ? `[N] ${GUN.werfer ? 'Gewehr' : 'Granatwerfer'}` : gunMode(w), x, 32);
  ux.restore();
}

// Aufforderung „[E] …“ in der Bildmitte unten, für Station, Planet und Mine gleich
// Seit 2026-12-02 im Glasstil wie die Hinweiszeile im Flug (helle Tastenkappe, Satz in IBM Plex Sans); accent bleibt als Parameter, färbt aber nicht mehr.
export function drawPrompt(text: string, accent = AMBER, y = view.H * 0.68) {
  void accent;
  ux.save(); ux.textBaseline = 'alphabetic';
  glasZeile(view.W / 2, y, text, randK() * 1.1, 'E', { groesse: 14.5 });
  ux.restore();
}
/** Hinweis unten in der Mitte, wenn die Maus nicht eingefangen ist (Station, Planet, Mine) */
export function drawMausHinweis() {
  const k = randK(); ux.save(); ux.textBaseline = 'alphabetic'; ux.globalAlpha = 0.85;
  glasZeile(view.W / 2, view.H - 22 * k, 'Maus einfangen', k * 0.9, 'Klick', { groesse: 13, farbe: 'rgba(226,236,243,.88)', hell: false });
  ux.restore();
}

// Ortszeile oben in der Mitte (wie der Sektorname über dem Kompass im Flug)
export function drawPlaceLine(text: string) {
  if (!text) return;
  ux.save(); ux.textAlign = 'center'; ux.font = `600 ${Math.round(13 * randK())}px ${F_MARKE}`; (ux as any).letterSpacing = '2px';
  ux.fillStyle = 'rgba(205,218,228,.62)'; ux.shadowColor = 'rgba(0,0,0,.8)'; ux.shadowBlur = 6; ux.fillText(text.toUpperCase(), view.W / 2, 22);
  ux.restore();
}

// Sprechblase über einem Kopf (Stimmen der Crew, seit 2026-11-20): Stationen (interior.ts) und Städte (city.ts) sehen gleich aus.
// x, y: Bildpunkt über dem Kopf; alpha: Ein- und Ausblenden.
export function drawSpeechBubble(x: number, y: number, text: string, alpha: number) {
  const W = view.W;
  ux.save();
  const k = randK(); ux.font = `400 ${Math.round(14 * k)}px ${F_TEXT}`; ux.textAlign = 'left';
  const maxW = Math.min(300 * k, W * 0.4), lines: string[] = [];
  let cur = '';
  for (const w of text.split(' ')) { const n = cur ? cur + ' ' + w : w; if (ux.measureText(n).width > maxW && cur) { lines.push(cur); cur = w; } else cur = n; }
  if (cur) lines.push(cur);
  const lh = Math.round(19 * k), bw = Math.max(...lines.map(l => ux.measureText(l).width)) + 26 * k, bh = lines.length * lh + 14 * k;
  const bx = clamp(x - bw / 2, 8, W - bw - 8), by = Math.max(8, y - bh - 12), px = clamp(x, bx + 10, bx + bw - 10);
  ux.globalAlpha = clamp(alpha, 0, 1);
  glasFlaeche(bx, by, bw, bh, 10 * k);
  ux.beginPath(); ux.moveTo(px - 6 * k, by + bh - 0.5); ux.lineTo(px, by + bh + 8 * k); ux.lineTo(px + 6 * k, by + bh - 0.5); ux.closePath(); ux.fillStyle = 'rgba(8,14,21,.7)'; ux.fill();
  ux.fillStyle = 'rgba(232,240,246,.96)';
  lines.forEach((l, i) => ux.fillText(l, bx + 13 * k, by + 3 * k + lh * (i + 1) - 4 * k));
  ux.restore();
}
