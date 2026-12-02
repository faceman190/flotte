import { $, esc } from '../core/util';
import { snd } from '../core/audio';
import { P, saveGame } from '../game/state';
import { SECTORS, SECTOR, FACTION, findRoute, type SectorDef } from '../data/galaxy';
import { ITEMS } from '../data/items';
import { sectorOres } from '../data/ores';
import { PLANETS, PTYPE } from '../data/planets';
import { world, SECTOR_RADIUS } from '../game/world';
import { navPoints, navTarget, setNav, SF, type NavPoint } from '../game/schnellflug';
import { fmtD, d3 } from '../core/util';
import { remoteMarkers } from '../game/net';

// Galaxiekarte: läuft als App im Flottenband (Element #map liegt im Band-Rahmen)
// Seit 2026-12-02 im Glasstil des Bands (docs/flottenband.md): Zahlen Rajdhani, Marken Saira Condensed gesperrt, Namen IBM Plex Sans;
// dünne Linien, Bernstein nur für Route und Ziel, Weiß für die eigene Position. Beschriftungen weichen einander aus.
const cv = $('mapC') as HTMLCanvasElement, cx = cv.getContext('2d')!;
let hover: string | null = null, sel: string | null = null, shown = false;
let ox = 0, oy = 0, sc = 1, W = 800, H = 600, fk = 1;   // fk: Schriftfaktor, wächst mit der Bandschrift (1920 px Breite ≈ 1,2)

const visited = (id: string) => P.visited.includes(id);
const known = (id: string) => visited(id) || SECTOR[id].links.some(visited);

const F_ZAHL = 'Rajdhani, "IBM Plex Sans", sans-serif', F_MARKE = '"Saira Condensed", Rajdhani, sans-serif', F_TEXT = '"IBM Plex Sans", "Segoe UI", sans-serif';
const HELL = '#f1f6fa', MATT = 'rgba(196,211,222,.72)', DIM = 'rgba(196,211,222,.42)', ZIEL = '#ffcf70', ZIEL_A = 'rgba(255,207,112,', HIMMEL = '#9fd8ff', GRUEN = '#9be3ad';
const sperr = (px: number) => { (cx as any).letterSpacing = px + 'px'; };   // ältere Browser: ohne Wirkung
const marke = (t: string, x: number, y: number, col: string, px = 10.5, al: CanvasTextAlign = 'center') => { px *= fk;
  cx.font = `600 ${px}px ${F_MARKE}`; sperr(px * 0.2); cx.fillStyle = col; cx.textAlign = al; cx.fillText(t.toUpperCase(), x, y); sperr(0);
};
const TAU = Math.PI * 2;

// Kleine Zeichen, auf Karte und in der Legende gleich
type Ico = 'st' | 'hive' | 'home' | 'ship' | 'fz' | 'job' | 'ort' | 'gate' | 'orbit' | 'field';
function ico(k: Ico, x: number, y: number, col: string, s = 1) {
  s *= fk; cx.save(); cx.translate(x, y); cx.scale(s, s); cx.lineWidth = 1.4 / s; cx.strokeStyle = col; cx.fillStyle = col; cx.beginPath();
  if (k === 'st') { cx.rect(-3.5, -3.5, 7, 7); cx.fill(); }
  else if (k === 'hive' || k === 'ort') { for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + Math.PI / 6; cx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 4.6, Math.sin(a) * 4.6); } cx.closePath(); k === 'hive' ? cx.fill() : cx.stroke(); }
  else if (k === 'home') { cx.moveTo(0, -4.5); cx.lineTo(4.5, -0.5); cx.lineTo(4.5, 4); cx.lineTo(-4.5, 4); cx.lineTo(-4.5, -0.5); cx.closePath(); cx.stroke(); }
  else if (k === 'ship' || k === 'gate') { cx.moveTo(0, -4.8); cx.lineTo(4.3, 3.8); cx.lineTo(-4.3, 3.8); cx.closePath(); cx.fill(); }
  else if (k === 'fz') { cx.rect(-4, -3, 8, 6); cx.stroke(); }
  else if (k === 'job') { cx.moveTo(0, -4.8); cx.lineTo(4.2, 0); cx.lineTo(0, 4.8); cx.lineTo(-4.2, 0); cx.closePath(); cx.fill(); }
  else if (k === 'orbit') { cx.arc(0, 0, 4.2, 0, TAU); cx.stroke(); }
  else if (k === 'field') { cx.globalAlpha = 0.35; cx.arc(0, 0, 4.6, 0, TAU); cx.fill(); cx.globalAlpha = 1; cx.stroke(); }
  cx.restore();
}
// Dasselbe als SVG für die Legende (HTML)
function icoSvg(k: Ico, col: string) {
  const p: Record<Ico, string> = {
    st: `<rect x="-3.5" y="-3.5" width="7" height="7" fill="${col}"/>`,
    hive: `<path d="M4 2.3 0 4.6-4 2.3v-4.6L0-4.6 4-2.3z" fill="${col}"/>`,
    ort: `<path d="M4 2.3 0 4.6-4 2.3v-4.6L0-4.6 4-2.3z" fill="none" stroke="${col}" stroke-width="1.4"/>`,
    home: `<path d="M0-4.5 4.5-.5V4h-9v-4.5z" fill="none" stroke="${col}" stroke-width="1.4"/>`,
    ship: `<path d="M0-4.8 4.3 3.8h-8.6z" fill="${col}"/>`, gate: `<path d="M0-4.8 4.3 3.8h-8.6z" fill="${col}"/>`,
    fz: `<rect x="-4" y="-3" width="8" height="6" fill="none" stroke="${col}" stroke-width="1.4"/>`,
    job: `<path d="M0-4.8 4.2 0 0 4.8-4.2 0z" fill="${col}"/>`,
    orbit: `<circle r="4.2" fill="none" stroke="${col}" stroke-width="1.4"/>`,
    field: `<circle r="4.6" fill="${col}" fill-opacity=".35" stroke="${col}" stroke-width="1.4"/>`,
  };
  return `<svg viewBox="-6 -6 12 12">${p[k]}</svg>`;
}

// Beschriftungen ohne Überlappung: Kandidatenplätze der Reihe nach, belegte Flächen werden gemerkt
let boxes: number[][] = [];
function platz(t: string, x: number, y: number, font: string, cand: [number, number, CanvasTextAlign][], muss: boolean) {
  cx.font = font; const w = cx.measureText(t).width, h = 14 * fk;
  cand = cand.map(([dx, dy, al]) => [dx * fk, dy * fk, al]);
  for (const [dx, dy, al] of cand) {
    const x0 = al === 'center' ? x + dx - w / 2 : al === 'left' ? x + dx : x + dx - w, y0 = y + dy - h + 3, b = [x0 - 3, y0 - 2, x0 + w + 3, y0 + h + 2];
    if (!boxes.some(o => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1])) { boxes.push(b); return [x + dx, y + dy, al] as const; }
  }
  if (!muss) return null;
  const [dx, dy, al] = cand[0]; return [x + dx, y + dy, al] as const;
}
const sperrFlaeche = (x: number, y: number, r: number) => boxes.push([x - r, y - r, x + r, y + r]);

// Zwei Ansichten (seit Alpha 1.50): Galaxie (Routen) und Sektor (Orte im aktuellen Sektor, Klick setzt das Navigationsziel für den Kurzsprung)
let view: 'gal' | 'sek' | null = null;   // null: noch nicht gewählt (großer Sektor → Sektor, sonst Galaxie)
const tabs = document.createElement('div');
tabs.id = 'mapTabs';
tabs.innerHTML = '<button data-v="sek">Sektor</button><button data-v="gal">Galaxie</button>';
$('map').appendChild(tabs);
const leg = document.createElement('div');
leg.id = 'mapLeg';
$('map').appendChild(leg);
let legFor = '';
tabs.addEventListener('click', e => {
  const b = (e.target as HTMLElement).closest('button') as HTMLButtonElement | null;
  if (!b) return;
  view = b.dataset.v as 'gal' | 'sek'; snd(600, 0.06, 'sine', 0.03, 120); syncTabs(); renderSide();
});
const sekOk = () => !!world.def && !world.surface && world.def.id === P.sector;
const curView = () => (sekOk() ? view || (world.def?.size ? 'sek' : 'gal') : 'gal');
function syncTabs() {
  const v = curView();
  for (const b of tabs.querySelectorAll('button')) { b.classList.toggle('pri', b.dataset.v === v); (b as HTMLButtonElement).disabled = b.dataset.v === 'sek' && !sekOk(); }
  if (legFor !== v) { legFor = v; renderLeg(v); }
}
function renderLeg(v: 'gal' | 'sek') {
  const e = (k: Ico, c: string, t: string) => `<span>${icoSvg(k, c)}${t}</span>`;
  const z = (c: string, t: string) => `<span><i style="background:${c}"></i>${t}</span>`;
  leg.innerHTML = v === 'gal'
    ? z(FACTION.core.c, 'Menschenraum') + z(FACTION.border.c, 'Grenzgebiet') + z(FACTION.ferrox.c, 'Ferrox-Gebiet') + '<b></b>'
      + e('st', HELL, 'Station') + e('hive', FACTION.ferrox.c, 'Bienenstock') + e('home', GRUEN, 'Heimathafen') + e('ship', GRUEN, 'eigene Schiffe') + e('fz', '#e0a050', 'Fahrzeug') + e('job', ZIEL, 'Auftragsziel')
      + ''
    : e('st', HELL, 'Station') + e('ort', MATT, 'Ort') + e('gate', MATT, 'Sprungtor') + e('orbit', HIMMEL, 'Anflug Planet') + e('field', 'rgb(176,150,120)', 'Feld') + e('job', ZIEL, 'Ziel')
      + '<b></b><span><span class="k">Klick</span>Ziel setzen</span><span><kbd>H</kbd>Kurzsprung</span><span><kbd>N</kbd>Ziel im Fadenkreuz</span>';
}

export function showMap() {
  shown = true;
  sel = P.route || P.sector;
  $('map').classList.remove('hidden');
  layout();
  syncTabs();
  renderSide();
}
export function hideMap() { shown = false; $('map').classList.add('hidden'); }
export const mapShown = () => shown;

// Platz für die Karte: rechts die Seitenleiste, oben die Reiter, unten die Legende (in Bildschirmpunkten des Canvas)
let rand = { l: 24, r: 24, t: 60, b: 56 };
function layout() {
  const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1);
  W = Math.max(200, r.width); H = Math.max(200, r.height);
  cv.width = W * d; cv.height = H * d;
  cx.setTransform(d, 0, 0, d, 0, 0);
  const side = $('mapSide').getBoundingClientRect(), breit = W > 760;
  rand = { l: 24, r: breit ? W - (side.left - r.left) + 16 : 24, t: (tabs.getBoundingClientRect().bottom - r.top) + 18, b: breit ? (leg.getBoundingClientRect().height + 30) : H * 0.44 };
  fk = Math.max(1, Math.min(1.3, parseFloat(getComputedStyle($('band')).fontSize) / 14));
  fitGal();
}
// Galaxie: auf die bekannten Sektoren zoomen (die ganze Galaxie ist 1000 × 600; am Anfang kennt man nur eine Ecke), höchstens 2,4fach
function fitGal() {
  const aw = W - rand.l - rand.r, ah = H - rand.t - rand.b;
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const s of SECTORS) if (known(s.id)) { x0 = Math.min(x0, s.map[0]); x1 = Math.max(x1, s.map[0]); y0 = Math.min(y0, s.map[1]); y1 = Math.max(y1, s.map[1]); }
  if (x0 > x1) { x0 = 0; x1 = 1000; y0 = 0; y1 = 600; }
  const pad = 70, bw = Math.max(260, x1 - x0 + pad * 2), bh = Math.max(160, y1 - y0 + pad * 2);
  sc = Math.min(aw / bw, ah / bh, 2.4 * Math.min(aw / 1000, ah / 600));
  ox = rand.l + aw / 2 - (x0 + x1) / 2 * sc;
  oy = rand.t + ah / 2 - (y0 + y1) / 2 * sc;
}
addEventListener('resize', () => { if (shown) layout(); });
const toScreen = (s: SectorDef) => [ox + s.map[0] * sc, oy + s.map[1] * sc];

function hitTest(mx: number, my: number) {
  let best: string | null = null, bd = 26;
  for (const s of SECTORS) {
    if (!known(s.id)) continue;
    const [x, y] = toScreen(s), d = Math.hypot(mx - x, my - y);
    if (d < bd) { bd = d; best = s.id; }
  }
  return best;
}
cv.addEventListener('mousemove', e => {
  if (curView() === 'sek') {
    const h = sekHit(e.offsetX, e.offsetY), k = h ? h.kind + ':' + h.id : null;
    if (k !== sekHover) { sekHover = k; renderSide(); }
    cv.style.cursor = h ? 'pointer' : 'default';
    return;
  }
  const h = hitTest(e.offsetX, e.offsetY);
  if (h !== hover) { hover = h; if (h) { sel = h; renderSide(); } }
  cv.style.cursor = h ? 'pointer' : 'default';
});
cv.addEventListener('click', e => {
  if (curView() === 'sek') {
    const h = sekHit(e.offsetX, e.offsetY);
    if (!h) return;
    const cur = navTarget();
    setNav(cur && cur.kind === h.kind && cur.id === h.id ? null : h);
    renderSide();
    return;
  }
  const h = hitTest(e.offsetX, e.offsetY);
  if (!h) return;
  sel = h;
  if (h === P.sector || h === P.route) P.route = null;
  else P.route = h;
  snd(700, 0.08, 'sine', 0.04, 200);
  saveGame();
  renderSide();
});

const rgb = (hex: string) => { const n = parseInt(hex.slice(1), 16); return `${n >> 16},${(n >> 8) & 255},${n & 255}`; };
export function drawMap() {
  if (!shown) return;
  const t = performance.now() / 1000;
  if (Math.abs(cv.getBoundingClientRect().width - W) > 1) layout();
  syncTabs();
  if (curView() === 'sek') { drawSector(t); if (t - sekSideT > 1) tickSekSide(); return; }   // Entfernungen in der Liste jede Sekunde neu
  fitGal(); cx.clearRect(0, 0, W, H); boxes = [];
  // Punktraster statt Linien
  cx.fillStyle = 'rgba(220,235,245,.07)';
  for (let x = 0; x <= 1000; x += 50) for (let y = 0; y <= 600; y += 50) cx.fillRect(ox + x * sc - 0.75, oy + y * sc - 0.75, 1.5, 1.5);
  // Zonen-Schimmer
  for (const s of SECTORS) {
    if (!known(s.id)) continue;
    const [x, y] = toScreen(s), r = 120 * sc, g = cx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${rgb(FACTION[s.faction].c)},.07)`); g.addColorStop(1, `rgba(${rgb(FACTION[s.faction].c)},0)`);
    cx.fillStyle = g; cx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // Verbindungen: bekannte durchgezogen, zu Unerforschtem gestrichelt
  cx.lineWidth = 1;
  for (const s of SECTORS) for (const l of s.links) {
    if (s.id > l || !(visited(s.id) || visited(l)) || !known(s.id) || !known(l)) continue;
    const [x1, y1] = toScreen(s), [x2, y2] = toScreen(SECTOR[l]), beide = visited(s.id) && visited(l);
    cx.strokeStyle = beide ? 'rgba(220,235,245,.24)' : 'rgba(220,235,245,.13)'; cx.setLineDash(beide ? [] : [3, 5]);
    cx.beginPath(); cx.moveTo(x1, y1); cx.lineTo(x2, y2); cx.stroke();
  }
  cx.setLineDash([]);
  // Route
  const route = P.route ? findRoute(P.sector, P.route) : null;
  if (route && route.length > 1) {
    cx.strokeStyle = ZIEL; cx.lineWidth = 2; cx.setLineDash([9, 6]); cx.lineDashOffset = -t * 18;
    cx.shadowColor = ZIEL_A + '.55)'; cx.shadowBlur = 8;
    cx.beginPath();
    route.forEach((id, i) => { const [x, y] = toScreen(SECTOR[id]); if (i) cx.lineTo(x, y); else cx.moveTo(x, y); });
    cx.stroke(); cx.setLineDash([]); cx.shadowBlur = 0;
  }
  // Punkte zuerst sperren, damit keine Beschriftung darauf liegt
  for (const s of SECTORS) if (known(s.id)) { const [x, y] = toScreen(s); sperrFlaeche(x, y, 13 * fk); }
  const [px, py] = toScreen(SECTOR[P.sector]);
  // Sektoren
  const fz = Object.values(P.fzOrt || {});
  for (const s of SECTORS) {
    if (!known(s.id)) continue;
    const [x, y] = toScreen(s), v = visited(s.id), col = FACTION[s.faction].c, isR = s.id === P.route, isS = s.id === sel || s.id === hover;
    cx.globalAlpha = v ? 1 : 0.55;
    cx.strokeStyle = `rgba(${rgb(col)},${v ? 0.5 : 0.45})`; cx.lineWidth = 1.25; cx.fillStyle = 'rgba(6,12,18,.85)';
    cx.beginPath(); cx.arc(x, y, 8.5 * fk, 0, TAU); cx.fill(); cx.stroke();
    if (v) { cx.fillStyle = col; cx.beginPath(); cx.arc(x, y, 4 * fk, 0, TAU); cx.fill(); }
    cx.globalAlpha = 1;
    if (isS && s.id !== P.sector) { cx.strokeStyle = 'rgba(241,246,250,.45)'; cx.lineWidth = 1; cx.beginPath(); cx.arc(x, y, 14 * fk, 0, TAU); cx.stroke(); }
    if (isR) { cx.strokeStyle = ZIEL; cx.lineWidth = 1.5; cx.shadowColor = ZIEL_A + '.6)'; cx.shadowBlur = 6; cx.beginPath(); cx.arc(x, y, 14 * fk, 0, TAU); cx.stroke(); cx.shadowBlur = 0; }
    // Name und Zeichen darunter
    const font = `${isS || isR || s.id === P.sector ? 600 : 500} ${13 * fk}px ${F_TEXT}`, name = v ? s.name : s.name + ' ?';
    const at = platz(name, x, y, font, [[0, 28, 'center'], [0, -20, 'center'], [18, 5, 'left'], [-18, 5, 'right']], true)!;
    cx.font = font; cx.textAlign = at[2]; cx.fillStyle = isR ? ZIEL : v ? HELL : DIM; cx.fillText(name, at[0], at[1]);
    const zs: [Ico, string][] = [];
    if (v && s.stations.length) zs.push(['st', 'rgba(241,246,250,.75)']);
    if (v && s.hives) zs.push(['hive', FACTION.ferrox.c]);
    if (s.id === P.home.sector) zs.push(['home', GRUEN]);
    if (P.fleet.some(r => r.loc.sector === s.id)) zs.push(['ship', GRUEN]);
    if (fz.includes('pl:' + s.id)) zs.push(['fz', '#e0a050']);
    if (P.contracts.some(c => c.sector === s.id)) zs.push(['job', ZIEL]);
    if (zs.length && at[1] > y && at[2] === 'center') {   // nur wenn der Name unter dem Punkt steht, sonst stünden die Zeichen im Weg
      const d = 13 * fk, w = zs.length * d - 4 * fk, x0 = at[0] - w / 2 + 4.5 * fk;
      zs.forEach(([k, c], i) => ico(k, x0 + i * d, at[1] + 12 * fk, c, 0.9));
      boxes.push([x0 - 8 * fk, at[1] + 4 * fk, x0 + w, at[1] + 20 * fk]);
    }
  }
  // Eigene Position
  const pr = (15 + Math.sin(t * 2.4) * 1.5) * fk;
  cx.strokeStyle = HELL; cx.lineWidth = 1.5; cx.shadowColor = 'rgba(241,246,250,.5)'; cx.shadowBlur = 8;
  cx.beginPath(); cx.arc(px, py, pr, 0, TAU); cx.stroke(); cx.shadowBlur = 0;
  const du = platz('DU', px, py, `600 ${10.5 * fk}px ${F_MARKE}`, [[0, -pr / fk - 7, 'center'], [pr / fk + 8, 4, 'left'], [-pr / fk - 8, 4, 'right']], true)!;
  marke('Du', du[0], du[1], HELL, 10.5, du[2]);
}

function resourceSummary(s: SectorDef) {
  return sectorOres(s).map(o => `<div class="row"><span><i class="pk" style="background:${ITEMS[o.k].c}"></i>${ITEMS[o.k].n}</span><b>${Math.round(o.p * 100)} %</b></div>`).join('') || '<div class="row"><span>—</span></div>';
}
const punkte = (n: number) => `<span class="bPunkte">${Array.from({ length: 5 }, (_, i) => `<i${i < n ? ` style="background:${n >= 4 ? '#ff8a7a' : n >= 2 ? ZIEL : HELL}"` : ''}></i>`).join('')}</span>`;
function renderSide() {
  if (curView() === 'sek') { renderSekSide(); return; }
  const id = sel || P.sector, s = SECTOR[id], v = visited(id), fac = FACTION[s.faction];
  const route = findRoute(P.sector, id), jumps = route ? route.length - 1 : 0;
  let h = `<div class="bmk" style="--c:${fac.c}">${id === P.sector ? 'Dein Sektor' : v ? 'Erkundet' : 'Unerforscht'}</div><h2>${esc(s.name)}</h2>
    <div class="row"><span>Zone</span><b style="color:${fac.c}">${fac.n}</b></div>
    <div class="row"><span>Gefahr</span>${punkte(s.danger)}</div>`;
  if (id !== P.sector) h += `<div class="row"><span>Entfernung</span><b>${jumps} ${jumps === 1 ? 'Sprung' : 'Sprünge'}</b></div>`;
  if (v) {
    h += `<p class="txt">${esc(s.desc)}</p><div class="bmk">Rohstoffe</div>${resourceSummary(s)}`;
    h += `<div class="bmk">Stationen</div>` + (s.stations.length ? s.stations.map(st => `<div class="row"><span>${esc(st.name)}</span></div>`).join('') : '<div class="row"><span class="leer">keine</span></div>');
    const pl = PLANETS[s.id];
    if (pl) h += `<div class="bmk">Planet</div><div class="row"><span>${esc(pl.name)}</span><span class="neben">${PTYPE[pl.type].n}${pl.base ? ' · ' + esc(pl.base) : ''}</span></div>`;
    if (s.hives) h += `<div class="row"><span>Ferrox</span><b style="color:${FACTION.ferrox.c}">${s.hives} Bienenstock${s.hives > 1 ? 'e' : ''}</b></div>`;
  } else h += `<p class="txt">Noch keine Daten. Fliege hin, um den Sektor zu erkunden.</p>`;
  const parked = P.fleet.filter(r => r.loc.sector === id);
  if (parked.length) h += `<div class="bmk">Deine Schiffe hier</div>` + parked.map(r => `<div class="row"><span>${esc(r.name)}</span><span class="neben">${esc(s.stations.find(x => x.id === r.loc.station)?.name || '')}</span></div>`).join('');
  const jobs = P.contracts.filter(c => c.sector === id);
  if (jobs.length) h += `<div class="bmk" style="--c:${ZIEL}">Aufträge hier</div>` + jobs.map(c => `<div class="row"><span>${c.amount}× ${ITEMS[c.item].n}</span><b style="color:${ZIEL}">${c.reward.toLocaleString('de-DE')} Cr</b></div><div class="neben" style="margin:-.1em 0 .45em">an ${esc(c.stName)} · ${Math.min(P.cargo[c.item], c.amount)}/${c.amount} an Bord</div>`).join('');
  if (id !== P.sector) h += `<div class="btnRow" style="justify-content:stretch;margin-top:1em"><button class="${P.route === id ? '' : 'pri'}" style="flex:1" id="mapRouteBtn">${P.route === id ? 'Route löschen' : 'Route setzen'}</button></div>`;
  $('mapSide').innerHTML = h;
  const rb = document.getElementById('mapRouteBtn');
  if (rb) rb.onclick = () => { P.route = P.route === id ? null : id; saveGame(); renderSide(); };
}

// ---------------- Sektorkarte (seit Alpha 1.50) ----------------
// Draufsicht auf den aktuellen Sektor, Norden oben (−z). Klick auf einen Ort setzt ihn als Navigationsziel (H startet dann den Kurzsprung).
let sekHover: string | null = null, sx0 = 0, sy0 = 0, ssc = 1;
function sekLayout() {
  const aw = W - rand.l - rand.r, ah = H - rand.t - rand.b, r = Math.max(60, Math.min(aw, ah) / 2 - 10);
  sx0 = rand.l + aw / 2; sy0 = rand.t + ah / 2; ssc = r / SECTOR_RADIUS;
}
const sekPt = (x: number, z: number) => [sx0 + x * ssc, sy0 + z * ssc];
function sekHit(mx: number, my: number): NavPoint | null {
  sekLayout();
  let best: NavPoint | null = null, bd = 18;
  for (const p of navPoints()) {
    const [x, y] = sekPt(p.x, p.z), rr = p.kind === 'field' ? p.R * ssc : 0;
    const d = Math.max(0, Math.hypot(mx - x, my - y) - rr);
    if (d < bd) { bd = d; best = p; }
  }
  return best;
}
const FIELD_COL: Record<string, string> = { metal: '176,150,120', ice: '150,200,235', mixed: '170,170,180', crystal: '180,140,230' };
function drawSector(t: number) {
  sekLayout();
  const R = SECTOR_RADIUS, rp = R * ssc, nt = navTarget(), key = (p: NavPoint) => p.kind + ':' + p.id;
  cx.clearRect(0, 0, W, H); boxes = [];
  // Achsenkreuz, Entfernungsringe, Rand
  cx.lineWidth = 1; cx.strokeStyle = 'rgba(220,235,245,.05)';
  cx.beginPath(); cx.moveTo(sx0 - rp, sy0); cx.lineTo(sx0 + rp, sy0); cx.moveTo(sx0, sy0 - rp); cx.lineTo(sx0, sy0 + rp); cx.stroke();
  const step = R > 20000 ? 10000 : 2000, ringe: number[][] = [];   // Ringzahlen kommen zuletzt, nur wo Platz ist
  for (let r = step; r < R; r += step) {
    cx.strokeStyle = 'rgba(220,235,245,.07)'; cx.beginPath(); cx.arc(sx0, sy0, r * ssc, 0, TAU); cx.stroke();
    ringe.push([sx0 + r * ssc * 0.707 + 4, sy0 - r * ssc * 0.707 - 4, r]);
  }
  cx.strokeStyle = 'rgba(220,235,245,.22)'; cx.setLineDash([3, 6]); cx.beginPath(); cx.arc(sx0, sy0, rp, 0, TAU); cx.stroke(); cx.setLineDash([]);
  marke('N', sx0, sy0 - rp - 8, MATT, 11);
  // Planet in seiner Richtung am Rand
  const pd = world.def?.planet;
  if (pd) {
    const l = Math.hypot(pd.dir[0], pd.dir[2]) || 1, px = sx0 + pd.dir[0] / l * (rp + 2), py = sy0 + pd.dir[2] / l * (rp + 2);
    const g = cx.createRadialGradient(px, py, 0, px, py, 28); g.addColorStop(0, 'rgba(159,216,255,.28)'); g.addColorStop(1, 'rgba(159,216,255,0)');
    cx.fillStyle = g; cx.beginPath(); cx.arc(px, py, 28, 0, TAU); cx.fill();
  }
  const pts = navPoints();
  // Linie zum Ziel unter allem anderen
  const [mx, my] = sekPt(P.x, P.z);
  if (nt) {
    const [tx, ty] = sekPt(nt.x, nt.z);
    cx.strokeStyle = ZIEL; cx.lineWidth = 1.5; cx.setLineDash([8, 6]); cx.lineDashOffset = -t * 18; cx.shadowColor = ZIEL_A + '.5)'; cx.shadowBlur = 6;
    cx.beginPath(); cx.moveTo(mx, my); cx.lineTo(tx, ty); cx.stroke(); cx.setLineDash([]); cx.shadowBlur = 0;
  }
  // Zeichen
  for (const p of pts) if (p.kind !== 'field') { const [x, y] = sekPt(p.x, p.z); sperrFlaeche(x, y, 8); }
  sperrFlaeche(mx, my, 9);
  const farbe: Record<string, string> = {};
  for (const p of pts) {
    const [x, y] = sekPt(p.x, p.z), hot = sekHover === key(p), isT = !!nt && key(nt) === key(p);
    let col = MATT;
    if (p.kind === 'field') {
      const f = world.fields[+p.id], c = FIELD_COL[f?.def.kind || 'metal'] || FIELD_COL.metal, rr = Math.max(5, p.R * ssc);
      cx.fillStyle = `rgba(${c},${hot ? 0.18 : 0.1})`; cx.strokeStyle = `rgba(${c},.45)`; cx.lineWidth = 1;
      cx.beginPath(); cx.arc(x, y, rr, 0, TAU); cx.fill(); cx.stroke();
      col = `rgb(${c})`;
    } else if (p.kind === 'st') {
      cx.fillStyle = 'rgba(6,12,18,.9)'; cx.strokeStyle = HELL; cx.lineWidth = 1.5; cx.fillRect(x - 4.5, y - 4.5, 9, 9); cx.strokeRect(x - 4.5, y - 4.5, 9, 9);
      col = HELL;
      if (p.id === P.home.station) ico('home', x - 15, y, GRUEN, 0.9);
    } else if (p.kind === 'gate') {
      const g = world.gates.find(q => q.to === p.id); col = g ? FACTION[g.faction].c : MATT; ico('gate', x, y, col, 1.2);
    } else if (p.kind === 'ort') ico('ort', x, y, MATT, 1.35);
    else if (p.kind === 'mark') { col = ZIEL; ico('job', x, y, ZIEL, 1.3); }
    else { col = HIMMEL; ico('orbit', x, y, HIMMEL, 1.35); }
    farbe[key(p)] = col;
    if (hot || isT) {
      cx.strokeStyle = isT ? ZIEL : 'rgba(241,246,250,.5)'; cx.lineWidth = isT ? 1.5 : 1;
      cx.beginPath(); cx.arc(x, y, (p.kind === 'field' ? Math.max(5, p.R * ssc) : 8) + 6, 0, TAU); cx.stroke();
    }
  }
  // Mitspieler
  for (const r of remoteMarkers()) { const [x, y] = sekPt(r.x, r.z); cx.fillStyle = GRUEN; cx.beginPath(); cx.arc(x, y, 3.5, 0, TAU); cx.fill(); }
  // Beschriftungen: Ziel und Hover zuerst, dann Stationen, Orte, Tore, Felder; was keinen Platz findet, steht nur in der Liste rechts
  const rang = (p: NavPoint) => (nt && key(nt) === key(p) ? 0 : sekHover === key(p) ? 1 : ({ st: 2, mark: 2, ort: 3, gate: 4, orbit: 4, field: 5 } as Record<string, number>)[p.kind] ?? 6);
  for (const p of [...pts].sort((a, b) => rang(a) - rang(b))) {
    const [x, y] = sekPt(p.x, p.z), hot = sekHover === key(p), isT = !!nt && key(nt) === key(p), rr = p.kind === 'field' ? Math.max(5, p.R * ssc) : 8;
    const font = `${hot || isT ? 600 : 500} ${12.5 * fk}px ${F_TEXT}`;
    const cand: [number, number, CanvasTextAlign][] = p.kind === 'field' ? [[0, -rr - 7, 'center'], [0, rr + 15, 'center']] : [[0, 21, 'center'], [0, -13, 'center'], [13, 4, 'left'], [-13, 4, 'right']];
    const at = platz(p.name, x, y, font, cand, hot || isT);
    if (!at) continue;
    cx.font = font; cx.textAlign = at[2];
    cx.fillStyle = isT ? ZIEL : hot ? HELL : p.kind === 'field' ? farbe[key(p)] : p.kind === 'st' ? 'rgba(241,246,250,.9)' : MATT;
    cx.fillText(p.name, at[0], at[1]);
  }
  for (const [lx, ly, r] of ringe) { const at = platz(fmtD(r), lx, ly, `600 ${12 * fk}px ${F_ZAHL}`, [[0, 0, 'left']], false); if (at) { cx.fillStyle = DIM; cx.textAlign = 'left'; cx.fillText(fmtD(r), at[0], at[1]); } }
  // Eigene Position (Pfeil in Flugrichtung)
  const a = Math.atan2(-Math.cos(P.yaw), -Math.sin(P.yaw));
  cx.save(); cx.translate(mx, my); cx.rotate(a); cx.shadowColor = 'rgba(241,246,250,.6)'; cx.shadowBlur = 8;
  cx.fillStyle = HELL; cx.beginPath(); cx.moveTo(10, 0); cx.lineTo(-6, 6); cx.lineTo(-3, 0); cx.lineTo(-6, -6); cx.closePath(); cx.fill();
  cx.restore();
  const du = platz('DU', mx, my, `600 ${10.5 * fk}px ${F_MARKE}`, [[0, -15, 'center'], [14, 4, 'left'], [-14, 4, 'right'], [0, 22, 'center']], true)!;
  marke('Du', du[0], du[1], HELL, 10.5, du[2]);
}
let sekSideT = 0;
// jede Sekunde nur die Entfernungen nachtragen (ein Neuaufbau der Liste würde Klicks verschlucken); neu aufbauen, wenn Orte dazukommen oder wegfallen
function tickSekSide() {
  sekSideT = performance.now() / 1000;
  const pts = navPoints(), rows = $('mapSide').querySelectorAll('.row[data-k]');
  if (rows.length !== pts.length) { renderSekSide(); return; }
  for (const el of rows) {
    const e = el as HTMLElement, p = pts.find(q => q.kind === e.dataset.k && q.id === e.dataset.i), h = e.querySelector('b');
    if (p && h) h.textContent = fmtD(d3(P.x, P.y, P.z, p.x, p.y, p.z));
  }
}
function renderSekSide() {
  sekSideT = performance.now() / 1000;
  const s = world.def!, nt = navTarget(), pts = navPoints();
  const row = (p: NavPoint) => {
    const d = d3(P.x, P.y, P.z, p.x, p.y, p.z), isT = !!nt && nt.kind === p.kind && nt.id === p.id, hot = sekHover === p.kind + ':' + p.id;
    return `<div class="row wahl${hot ? ' hot' : ''}${isT ? ' ziel' : ''}" data-k="${p.kind}" data-i="${esc(p.id)}"><span>${esc(p.name)}</span><b>${fmtD(d)}</b></div>`;
  };
  let h = `<div class="bmk">Sektorkarte</div><h2>${esc(s.name)}</h2><div class="row"><span>Radius</span><b>${fmtD(SECTOR_RADIUS)}</b></div>`;
  h += nt ? `<div class="row"><span>Ziel</span><b style="color:${ZIEL}">${esc(nt.name)}</b></div><p class="txt">Mit <kbd>H</kbd> startet der Kurzsprung: Der Autopilot fliegt hin und hält gut 1 km davor.</p>`
    : `<p class="txt">Klick auf einen Ort, um ihn als Ziel zu setzen. <kbd>H</kbd> startet dann den Kurzsprung. Ohne Ziel ist <kbd>H</kbd> der freie Schnellflug (bis 8 km/s, du lenkst selbst).</p>`;
  const grp: [string, NavPoint[]][] = [['Ziele', pts.filter(p => p.kind === 'mark')], ['Stationen', pts.filter(p => p.kind === 'st')], ['Orte', pts.filter(p => p.kind === 'ort')], ['Felder', pts.filter(p => p.kind === 'field')], ['Tore und Anflug', pts.filter(p => p.kind === 'gate' || p.kind === 'orbit')]];
  for (const [n, l] of grp) if (l.length) h += `<div class="bmk">${n}</div>` + l.map(row).join('');
  if (nt) h += `<div class="btnRow" style="justify-content:stretch;margin-top:1em"><button style="flex:1" id="mapNavClr">Ziel löschen</button></div>`;
  if (SF.phase !== 'off') h += `<p class="txt">${SF.phase === 'spool' ? 'Schnellflug lädt …' : 'Schnellflug aktiv'}</p>`;
  $('mapSide').innerHTML = h;
  for (const el of $('mapSide').querySelectorAll('.row[data-k]')) (el as HTMLElement).onclick = () => {
    const k = (el as HTMLElement).dataset.k, i = (el as HTMLElement).dataset.i, p = pts.find(q => q.kind === k && q.id === i);
    if (!p) return;
    const cur = navTarget(); setNav(cur && cur.kind === p.kind && cur.id === p.id ? null : p); renderSide();
  };
  const cb = document.getElementById('mapNavClr'); if (cb) cb.onclick = () => { setNav(null); renderSide(); };
}
