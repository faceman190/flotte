import { $, esc, fmtN } from '../core/util';
import { releaseAll } from '../core/input';
import { sfx, snd } from '../core/audio';
import { P, G, saveGame, stats } from '../game/state';
import { RARITY, gearDef } from '../data/gear';
import { HW, HW_FARBEN, HW_MODELLE } from '../data/handwaffen';
import { bandGast, bandHooks } from './band';
import { gearIcon } from './icons';
import { WB, WB_ARTEN, WB_FARBEN, WB_MUSTER, WB_PLAETZE, WB_ZONEN, codeVon, kopie, vmVon, wbLackierbar, wbPasst, wbStandItem, wbWerte, werkStand, type WbLack, type WbPlatzId, type WbStand, type WbWerte } from '../data/werkbank';
import { teilErloes, teilPreis, teilSperre, teilVerkaufen, teilZahl, waffeHier, wbFehlt, wbUmbauen, wbWaffen, type WbWahl } from '../game/werkbankLager';
import { gearBuyPrice, buyGear, canAdd } from '../game/inventory';
import { ankerSchirm, bildAn, bildAus, bildDrehen, bildFokus, bildZeigen, bildZoom, BILD, RAUM, teileBilder, waffenBild } from './werkbankBild';

// =====================================================================================
// Waffenwerkbank (docs/werkbank.md): links Waffe und Werte, in der Mitte das Modell mit den Steckplätzen, rechts Teile oder Lack.
// Darüberfahren zeigt ein Teil sofort an der Waffe, ein Klick merkt es vor, „Umbauen“ führt alles auf einmal aus.
// =====================================================================================
const W = { an: false, prev: 'walk' as typeof G.mode, hud: false, dock: false, kauf: false, wahl: null as WbWahl | null, alt: werkStand('ka68'), neu: werkStand('ka68'), schau: null as WbStand | null, tab: 'umbau' as 'umbau' | 'lack', platz: null as WbPlatzId | null, zone: 0, alle: true, name: '', note: '', noteAn: 0, flicken: null as null | (() => string) };
let el: HTMLElement | null = null;
const q = (s: string) => el!.querySelector(s) as HTMLElement;
const klick = (f = 700) => sfx('ui_click', 0.35, 1, () => snd(f, 0.04, 'sine', 0.025, 120));

export function openWerkbank(o: { kauf?: boolean; flicken?: () => string } = {}) {
  if (W.an || G.mode === 'map') return;
  W.an = true; W.prev = G.mode; W.kauf = !!o.kauf; W.flicken = o.flicken || null; G.mode = 'map'; bandGast.zu = zu;
  if (document.pointerLockElement) document.exitPointerLock(); releaseAll();
  W.hud = !$('hud').classList.contains('hidden'); W.dock = !$('dock').classList.contains('hidden'); $('hud').classList.add('hidden'); $('dock').classList.add('hidden'); document.body.classList.remove('playing');
  bauen(); el!.classList.remove('hidden');
  sfx('band_open', 0.5, 1, () => snd(980, 0.06, 'sine', 0.03, 300));
  bildAn(punkte, k => { const i = el!.querySelector(`[data-bild="${k}"]`); if (i) i.innerHTML = gearIcon(k, 74); });
  nehmen(wbWaffen()[0] || null); W.tab = 'umbau'; W.platz = null; W.note = ''; alles();
}
function zu() {
  if (!W.an) return;
  W.an = false; bandGast.zu = null; bildAus(); el!.classList.add('hidden'); (document.activeElement as HTMLElement | null)?.blur?.();
  if (W.hud) $('hud').classList.remove('hidden'); if (W.dock) $('dock').classList.remove('hidden');
  G.mode = W.prev; sfx('band_close', 0.5, 1, () => snd(620, 0.06, 'sine', 0.03, -200)); bandHooks.closed(W.prev);
}
export const werkbankOffen = () => W.an;
const FIRMA: Record<string, string> = { Kolbrueck: 'Kolbrück', Voltmark: 'Voltmark', Holtbrand: 'Holtbrand' }, satz = () => HW_MODELLE[WB[W.neu.waffe].modell].satz, kurzN = () => HW[W.neu.waffe].name;
const WERKSLACK: Record<string, string> = { rot: 'Rot', wueste: 'Wüste', frost: 'Frost', nacht: 'Nacht', keramik: 'Keramik', graphit: 'Graphit', signal: 'Signal', nebel: 'Nebel', nuss: 'Nussholz', kohle: 'Kohle' };
/** Steckplätze, die diese Waffe hat */
const plaetze = () => WB_PLAETZE.filter(p => WB[W.neu.waffe].teile[p.id].length);
/** Waffe auf die Werkbank legen; null: nur Vorführung des Modells */
function nehmen(w: WbWahl | null, modell = 'ka68') {
  W.wahl = w; W.alt = (w && wbStandItem(w.id)) || werkStand(modell); if (W.platz && !WB[W.alt.waffe].teile[W.platz].length) W.platz = null; W.neu = kopie(W.alt); W.schau = null; W.name = w ? P.wnamen?.[w.id.slice(6)] || '' : ''; bildZeigen(W.neu); bildFokus(W.platz); teileBilder(W.neu.waffe);
}

// ---------- Werte ----------
interface Balken { k: keyof WbWerte; n: string; f: (v: number) => string; b: (v: number) => number; gut: 1 | -1 }
const kl = (v: number, a: number, b: number) => Math.max(0.03, Math.min(1, (v - a) / (b - a))), z1 = (v: number, n = 1) => v.toFixed(n).replace('.', ',');
const BALKEN: Balken[] = [
  { k: 'schaden', n: 'Schaden', f: v => z1(v), b: v => kl(v, 12, 21), gut: 1 },
  { k: 'ziel', n: 'Präzision beim Zielen', f: v => z1(v, 2) + '°', b: v => kl(1 / v, 1 / 1.1, 1 / 0.22), gut: -1 },
  { k: 'hueft', n: 'Präzision aus der Hüfte', f: v => z1(v, 2) + '°', b: v => kl(1 / v, 1 / 1.6, 1 / 0.45), gut: -1 },
  { k: 'rueck', n: 'Rückstoßkontrolle', f: v => Math.round(v * 100) + ' %', b: v => kl(1 / v, 1 / 1.4, 1 / 0.32), gut: -1 },
  { k: 'zeit', n: 'Zielzeit', f: v => z1(v, 2) + ' s', b: v => kl(1 / v, 1 / 0.5, 1 / 0.125), gut: -1 },
  { k: 'mag', n: 'Magazin', f: v => String(v), b: v => kl(v, 0, 80), gut: 1 },
  { k: 'laden', n: 'Nachladen', f: v => z1(v) + ' s', b: v => kl(1 / v, 1 / 4.4, 1 / 1.7), gut: -1 },
  { k: 'tempo', n: 'Beweglichkeit', f: v => (v > 0 ? '+' : '') + v + ' %', b: v => kl(v, -10, 7), gut: 1 },
  { k: 'laerm', n: 'Tarnung', f: v => Math.round(v) + ' m', b: v => kl(1 / v, 1 / 110, 1 / 22), gut: -1 },
];
/** Balken zeigen Werte im Verhältnis zur Grundwaffe, auf der Skala der KA-68 */
const EICH = wbWerte(werkStand('ka68'));
function eich(k: keyof WbWerte, v: number): number {
  if (W.neu.waffe === 'ka68' || k === 'rueck' || k === 'zeit' || k === 'tempo' || k === 'laerm') return v;
  const g = wbWerte(werkStand(W.neu.waffe))[k]; return v / g * EICH[k];
}
function werte() {
  const a = wbWerte(W.alt), n = wbWerte(W.schau || W.neu);
  q('.wkW').innerHTML = BALKEN.map(b => {
    const x = b.b(eich(b.k, a[b.k])) * 100, y = b.b(eich(b.k, n[b.k])) * 100, d = n[b.k] - a[b.k], gl = Math.abs(d) < 0.004, gut = d * b.gut > 0;
    return `<div class="wkB${gl ? '' : gut ? ' up' : ' dn'}"><span>${b.n}</span><b>${gl ? '' : `<s>${b.f(a[b.k])}</s>`}${b.f(n[b.k])}</b><i><u style="width:${Math.min(x, y)}%"></u><em style="left:${Math.min(x, y)}%;width:${Math.abs(y - x)}%"></em></i></div>`;
  }).join('');
}
/** Wirkung eines Teils in kurzen Marken: gegen das bisher vorgemerkte */
function marken(s: WbStand): string {
  const a = wbWerte(W.neu), n = wbWerte(s), l: string[] = [];
  const KURZ: Partial<Record<keyof WbWerte, string>> = { schaden: 'Schaden', ziel: 'Zielen', hueft: 'Hüfte', rueck: 'Kontrolle', zeit: 'Anschlag', mag: 'Magazin', laden: 'Nachladen', tempo: 'Tempo', laerm: 'Tarnung' };
  for (const b of BALKEN) { const d = n[b.k] - a[b.k]; if (Math.abs(d) < 0.004) continue; const gut = d * b.gut > 0, t = b.k === 'mag' ? `${d > 0 ? '+' : ''}${d}` : b.k === 'tempo' ? `${d > 0 ? '+' : ''}${d} %` : gut ? '▲' : '▼'; l.push(`<em class="${gut ? 'up' : 'dn'}">${KURZ[b.k]} ${t}</em>`); }
  return l.join('') || '<em>keine Änderung</em>';
}

// ---------- Aufbau ----------
function bauen() {
  if (el) return;
  el = document.createElement('div'); el.id = 'werk'; el.className = 'tm hidden';
  el.innerHTML = `<div class="wkFlaeche"></div><div class="wkPunkte"></div>
    <header class="wkKopf"><div class="tmPlate">Werkbank</div><div class="wkName"><input maxlength="24" spellcheck="false" autocomplete="off" aria-label="Name der Waffe"><small></small></div><div class="wkTabs"><button data-a="tab" data-k="umbau">Umbauen</button><button data-a="tab" data-k="lack">Lackieren</button></div><div class="wkGeld"></div><button data-a="zu" class="wkX" aria-label="Schließen">Esc</button></header>
    <aside class="wkL"><div class="wkWaffen"></div><div class="wkW"></div></aside><aside class="wkR"></aside><footer class="wkF"></footer>`;
  document.body.append(el);
  const f = q('.wkFlaeche'); let zieh = 0, px = 0, py = 0, weg = 0;
  f.addEventListener('pointerdown', e => { zieh = 1; px = e.clientX; py = e.clientY; weg = 0; f.setPointerCapture(e.pointerId); f.classList.add('zieh'); });
  f.addEventListener('pointermove', e => { if (!zieh) return; const dx = e.clientX - px, dy = e.clientY - py; weg += Math.abs(dx) + Math.abs(dy); bildDrehen(-dx, dy); px = e.clientX; py = e.clientY; });
  f.addEventListener('pointerup', () => { zieh = 0; f.classList.remove('zieh'); if (weg < 4 && W.platz) { W.platz = null; bildFokus(null); rechts(); } });
  el.addEventListener('wheel', e => { if ((e.target as HTMLElement).closest('.wkR,.wkL')) return; bildZoom(e.deltaY); e.preventDefault(); }, { passive: false });
  el.addEventListener('click', e => { const b = (e.target as HTMLElement).closest('[data-a]') as HTMLElement | null; if (b && !(b as HTMLButtonElement).disabled) tun(b.dataset.a!, b.dataset.k || ''); });
  el.addEventListener('pointerover', e => vorschau((e.target as HTMLElement).closest('[data-v]') as HTMLElement | null)); el.addEventListener('focusin', e => { const v = (e.target as HTMLElement).closest('[data-v]') as HTMLElement | null; if (v) vorschau(v); });
  el.addEventListener('input', e => { const t = e.target as HTMLInputElement; if (t.tagName === 'SELECT') return; if (t.type === 'range') { W.neu.abnutzung = +t.value; W.schau = null; bildZeigen(W.neu); fuss(); q('.wkAlt').textContent = altText(); } else { W.name = t.value; fuss(); } });
  el.addEventListener('change', e => { const t = e.target as HTMLSelectElement; if (t.dataset?.w !== 'modell') return; klick(); const eigene = wbWaffen().find(w => wbStandItem(w.id)!.waffe === t.value); nehmen(eigene || null, t.value); t.blur(); alles(); });
  el.addEventListener('keydown', e => { if ((e.target as HTMLElement).tagName === 'INPUT' && e.key !== 'Escape') { if (e.key === 'Enter') (e.target as HTMLElement).blur(); e.stopPropagation(); } });
}
function alles() { kopf(); links(); rechts(); werte(); fuss(); punkteBauen(); }
function kopf() {
  const i = q('.wkName input') as HTMLInputElement, vm = W.wahl?.id.slice(6); i.disabled = !W.wahl; if (document.activeElement !== i) i.value = W.name; i.placeholder = `${kurzN()} · Namen geben`;
  q('.wkName small').textContent = !W.wahl ? `Vorführung · ${FIRMA[satz()]} ${gearDef('waffe_' + W.neu.waffe)!.n}` : `${FIRMA[satz()]} ${gearDef('waffe_' + W.neu.waffe)!.n}${vm && !vm.includes('~') ? ' · Werksausführung' : ''}`;
  for (const b of el!.querySelectorAll<HTMLElement>('.wkTabs button')) b.classList.toggle('on', b.dataset.k === W.tab);
  q('.wkGeld').innerHTML = `${W.flicken && P.hull < stats().maxHull ? `<button data-a="flicken" class="sm">Hülle flicken · ${P.cargo.schrott} Schrott</button>` : ''}<span class="mo">${fmtN(P.credits)} Cr</span>`;
}
function links() {
  const l = wbWaffen(), m = W.neu.waffe, id = 'waffe_' + m, hat = l.some(w => wbStandItem(w.id)!.waffe === m), pr = gearBuyPrice(id), sp = teilSperre(id);
  const wahl = `<select class="wkM0" data-w="modell" aria-label="Modell ansehen">${['Kolbrueck', 'Voltmark', 'Holtbrand'].map(f => `<optgroup label="${FIRMA[f]}">${Object.keys(WB).filter(k => HW_MODELLE[WB[k].modell].satz === f).map(k => `<option value="${k}"${k === m ? ' selected' : ''}>${esc(gearDef('waffe_' + k)!.n)}</option>`).join('')}</optgroup>`).join('')}</select>`;
  q('.wkWaffen').innerHTML = l.map((w, i) => `<button data-a="waffe" data-k="${i}" class="${W.wahl && w.ort === W.wahl.ort ? 'on' : ''}">${gearIcon(w.id, 54)}<span><b>${esc(P.wnamen?.[w.id.slice(6)] || HW[w.id.slice(6)]?.name || HW[wbStandItem(w.id)!.waffe].name)}</b><small>${w.ort < 0 ? 'In der Hand' : 'Im Rucksack'}</small></span></button>`).join('')
    + `<label class="wkAn"><span>Modell ansehen</span>${wahl}</label>`
    + (W.wahl ? '' : `<div class="wkKein"><p>${hat ? `Zum Umbauen oben deine ${kurzN()} wählen.` : `Vorführung. Zum Umbauen brauchst du eine ${kurzN()}.`}</p>${hat ? '' : W.kauf && waffeHier(id) ? `<button class="pri" data-a="kaufen" ${!sp && P.credits >= pr && canAdd(id) ? '' : 'disabled'}>${sp ? 'Rang nötig' : `${kurzN()} kaufen`} · ${fmtN(pr)} Cr</button>${sp ? `<small class="dn">🔒 ${esc(sp)}</small>` : ''}` : `<p class="hint">${W.kauf ? 'Dieser Ausrüster führt sie nicht.' : 'Waffen gibt es beim Ausrüster auf Stationen.'}</p>`}</div>`);
}
const altText = () => ['Neuwertig', 'Fast neu', 'Gepflegt', 'Werkszustand', 'Benutzt', 'Benutzt', 'Abgegriffen', 'Abgegriffen', 'Abgekämpft', 'Abgekämpft'][W.neu.abnutzung];
const werkslack = () => HW_FARBEN[satz()].map((n, i) => `<button data-a="welt" data-k="${i}" data-v="w${i}" class="${W.neu.farbe === i ? 'on' : ''}">${WERKSLACK[n]}</button>`).join('');
function rechts() {
  const r = q('.wkR'), oben = r.scrollTop, art = W.tab + W.platz; let h = '';
  if (W.tab === 'umbau') {
    h = `<div class="wkPl">${plaetze().map(p => `<button data-a="platz" data-k="${p.id}" class="${W.platz === p.id ? 'on' : ''}">${p.n}</button>`).join('')}</div>`;
    if (!W.platz) h += '<p class="hint">Wähle einen Steckplatz, hier oder direkt an der Waffe. Ziehen dreht die Waffe, das Mausrad holt sie heran.</p>' + plaetze().map(p => { const t = WB[W.neu.waffe].teile[p.id][W.neu.teile[p.id]]; return `<button class="wkZ" data-a="platz" data-k="${p.id}"><span>${p.n}</span><b>${t ? esc(t.n) : p.id === 'visier' ? esc(WB[W.neu.waffe].neu?.fest || 'frei') : 'frei'}</b></button>`; }).join('');
    else {
      const p = W.platz, fest = p === 'visier' ? WB[W.neu.waffe].neu?.fest : '', T = WB[W.neu.waffe].teile[p], std = WB[W.neu.waffe].std[p], l = T.map((_, i) => i); if (std < 0) l.unshift(-1);
      h += l.map(i => {
        const t = T[i], s = kopie(W.neu); s.teile[p] = i; const g = wbPasst(s, p, i), id = t ? 'wt_' + t.id : '', da = t ? teilZahl(id) : 0, drin = W.alt.teile[p] === i, an = W.neu.teile[p] === i, sp = t && !da && !drin && W.kauf ? teilSperre(id) : null;
        return `<button class="wkT${an ? ' on' : ''}${g ? ' nein' : ''}" data-a="teil" data-k="${i}" data-v="t${i}" ${g ? 'disabled' : ''} style="--rc:${t ? RARITY[t.rar].c : '#5a6872'}">
          <span class="wkP" data-bild="${id}">${t ? gearIcon(id, 74) : ''}</span><span class="wkI"><b>${t ? esc(t.n) : fest || 'Ohne'}</b><small>${t ? esc(t.desc) : fest ? 'Die eingebaute Visierung der Waffe.' : 'Steckplatz frei lassen.'}</small>${g ? `<small class="dn">${esc(g)}</small>` : `<span class="wkM">${an ? (drin ? '' : '<em class="hi">Vorgemerkt</em>') : marken(s)}</span>${sp ? `<small class="dn">🔒 ${esc(sp)}</small>` : ''}`}</span>
          <span class="wkC">${drin ? '<b class="up">Angebaut</b>' : !t ? '' : da ? `<b class="up">${da} im ${p === 'magazin' ? 'Rucksack' : 'Lager'}</b>` : `<b>${fmtN(teilPreis(id))}</b><small>Cr</small>`}</span></button>${t && da && !drin && W.kauf ? `<button class="wkV" data-a="verkauf" data-k="${id}">Eins verkaufen · ${fmtN(teilErloes(id))} Cr</button>` : ''}`;
      }).join('');
    }
  } else if (!wbLackierbar(W.neu.waffe)) {
    h = `<h3>Werkslack</h3><div class="wkPl">${werkslack()}</div><p class="hint">Freie Farben und Muster gibt es bisher nur für die KA-68. Der Werkslack kostet nichts.</p>`;
  } else {
    const l = W.neu.lack[W.zone], farbe = (n: 1 | 2) => `<div class="wkFa">${[-1, ...WB_FARBEN.map((_, i) => i)].map(i => `<button data-a="f${n}" data-k="${i}" data-v="${n === 1 ? 'a' : 'b'}${i}" class="${(n === 1 ? l.f1 : l.f2) === i ? 'on' : ''}${i < 0 ? ' werk' : ''}" title="${i < 0 ? 'Werkslack' : WB_FARBEN[i][0]}" aria-label="${i < 0 ? 'Werkslack' : WB_FARBEN[i][0]}" style="${i < 0 ? '' : `background:${WB_FARBEN[i][1]}`}"></button>`).join('')}</div>`;
    h = `<h3>Bereich</h3><div class="wkPl"><button data-a="zone" data-k="alle" class="${W.alle ? 'on' : ''}">Ganze Waffe</button>${WB_ZONEN.map((n, i) => `<button data-a="zone" data-k="${i}" class="${!W.alle && W.zone === i ? 'on' : ''}">${n}</button>`).join('')}</div>
      <h3>Hauptfarbe <small>${l.f1 < 0 ? 'Werkslack' : WB_FARBEN[l.f1][0]}</small></h3>${farbe(1)}<h3>Zweitfarbe <small>${l.f2 < 0 ? (l.muster && l.f1 >= 0 ? 'passend zur Hauptfarbe' : 'Werkslack') : WB_FARBEN[l.f2][0]}</small></h3>${farbe(2)}
      <h3>Oberfläche</h3><div class="wkPl">${WB_ARTEN.map((n, i) => `<button data-a="art" data-k="${i}" data-v="o${i}" class="${l.art === i ? 'on' : ''}">${n}</button>`).join('')}</div>
      <h3>Muster</h3><div class="wkPl">${WB_MUSTER.map((n, i) => `<button data-a="muster" data-k="${i}" data-v="m${i}" class="${l.muster === i ? 'on' : ''}">${n}</button>`).join('')}</div>
      <h3>Abnutzung <small class="wkAlt">${altText()}</small></h3><input type="range" min="0" max="9" step="1" value="${W.neu.abnutzung}" aria-label="Abnutzung">
      <h3>Werkslack</h3><div class="wkPl">${werkslack()}</div>
      <button data-a="lackweg">Lack entfernen</button>`;
  }
  r.innerHTML = h; r.dataset.art === art ? r.scrollTop = oben : r.scrollTop = 0; r.dataset.art = art;
}
const geaendert = () => codeVon(W.alt) !== codeVon(W.neu) || (!!W.wahl && W.name.trim() !== (P.wnamen?.[W.wahl.id.slice(6)] || ''));
function fuss() {
  const f = wbFehlt(W.alt, W.neu), an = geaendert(), sp = W.kauf ? f.l.filter(x => teilSperre(x.id)) : [], ok = !!W.wahl && an && !sp.length && (!f.l.length || (W.kauf && P.credits >= f.cr));
  const t = W.note && performance.now() < W.noteAn ? W.note : !W.wahl ? `Vorführung: Umbauen geht mit einer eigenen ${kurzN()}.` : !an ? 'Umbauen und Lackieren kosten nichts. Bezahlt werden nur neue Teile.' : sp.length ? `Rang fehlt: ${sp.map(x => `${esc(WBN(x.id))} ${esc(teilSperre(x.id)!)}`).join(', ')}. Gefundene Teile brauchen keinen Rang.` : f.l.length ? `Fehlt: ${f.l.map(x => esc((WBN(x.id)))).join(', ')}${W.kauf ? '' : ' · kaufen geht an einer Station'}` : codeVon(W.alt).slice(0, 7) === codeVon(W.neu).slice(0, 7) ? 'Lackieren kostet nichts.' : 'Alle Teile liegen bereit.';
  q('.wkF').innerHTML = `<p>${t}</p><button data-a="zurueck" ${codeVon(W.alt) === codeVon(W.neu) ? 'disabled' : ''}>Zurücksetzen</button><button class="pri big" data-a="fertig" ${ok ? '' : 'disabled'}><span>${sp.length ? 'Rang nötig' : f.l.length && W.kauf ? (P.credits < f.cr ? 'Zu wenig Credits' : 'Kaufen und umbauen') : W.tab === 'lack' || codeVon(W.alt).slice(0, 7) === codeVon(W.neu).slice(0, 7) ? 'Übernehmen' : 'Umbauen'}</span>${f.cr ? `<span class="mo">${fmtN(f.cr)} Cr</span>` : ''}</button>`;
}
const WBN = (id: string) => gearDef(id)?.n || id;

// ---------- Steckplätze an der Waffe ----------
function punkteBauen() { q('.wkPunkte').innerHTML = plaetze().map(p => `<button data-a="platz" data-k="${p.id}" class="wkO o_${p.id}"><i></i><span>${p.n}</span></button>`).join(''); }
function punkte() {
  const r = q('.wkR').getBoundingClientRect(), l = q('.wkL').getBoundingClientRect(); RAUM.rechts = Math.max(0, innerWidth - r.left); RAUM.links = l.right;
  const s = W.schau || W.neu; el!.classList.toggle('laedt', BILD.laedt || !BILD.code);
  for (const b of el!.querySelectorAll<HTMLElement>('.wkO')) {
    const p = b.dataset.k as WbPlatzId, a = W.tab === 'umbau' && BILD.code ? ankerSchirm(s, p) : null, frei = a && a.x > RAUM.links + 6 && a.x < innerWidth - RAUM.rechts - 6;
    b.style.display = frei ? '' : 'none'; if (frei) b.style.transform = `translate(${a.x.toFixed(1)}px,${a.y.toFixed(1)}px)`; b.classList.toggle('on', W.platz === p); b.classList.toggle('leer', s.teile[p] < 0);
  }
}

// ---------- Handlungen ----------
const lackAn = (s: WbStand, f: (l: WbLack) => void) => { if (W.alle) s.lack.forEach(f); else f(s.lack[W.zone]); };
function setzen(s: WbStand, v: string) {
  const n = +v.slice(1);
  if (v[0] === 't') s.teile[W.platz!] = n; else if (v[0] === 'a') lackAn(s, l => { l.f1 = n; }); else if (v[0] === 'b') lackAn(s, l => { l.f2 = n; }); else if (v[0] === 'o') lackAn(s, l => { l.art = n; }); else if (v[0] === 'm') lackAn(s, l => { l.muster = n; }); else if (v[0] === 'w') s.farbe = n;
}
let vor = '';
function vorschau(b: HTMLElement | null) {
  const v = b && !(b as HTMLButtonElement).disabled ? b.dataset.v! : ''; if (v === vor) return; vor = v;
  if (v) { W.schau = kopie(W.neu); setzen(W.schau, v); } else W.schau = null;
  bildZeigen(W.schau || W.neu); werte();
}
function sagen(t: string) { W.note = t; W.noteAn = performance.now() + 6000; fuss(); }
function tun(a: string, k: string) {
  if (a === 'zu') { zu(); return; }
  if (a === 'flicken') { sagen(W.flicken!()); kopf(); return; }
  if (a === 'waffe') { const w = wbWaffen()[+k]; if (w) { klick(); nehmen(w); alles(); } return; }
  if (a === 'kaufen') {
    const m = W.neu.waffe, id = 'waffe_' + m, e = teilSperre(id) ? 'Dafür reicht dein Ruf hier noch nicht.' : buyGear(id);
    if (!e) { saveGame(); nehmen(wbWaffen().find(w => w.id === id) || null, m); }
    alles(); sagen(e || `${kurzN()} gekauft. Sie liegt im Rucksack und auf der Werkbank.`); return;
  }
  if (a === 'tab') { W.tab = k as 'umbau' | 'lack'; W.platz = null; bildFokus(null); klick(); alles(); return; }
  if (a === 'platz') { if (W.tab !== 'umbau') return; W.platz = W.platz === k ? null : k as WbPlatzId; bildFokus(W.platz); klick(820); rechts(); return; }
  if (a === 'zone') { W.alle = k === 'alle'; if (!W.alle) W.zone = +k; klick(); rechts(); return; }
  if (a === 'verkauf') { const cr = teilVerkaufen(k); if (cr) { saveGame(); sagen(`${WBN(k)} verkauft: +${fmtN(cr)} Cr.`); } kopf(); rechts(); return; }
  if (a === 'zurueck') { W.neu = kopie(W.alt); W.schau = null; vor = ''; klick(480); bildZeigen(W.neu, true); rechts(); werte(); fuss(); return; }
  if (a === 'lackweg') { const w = werkStand(W.neu.waffe); W.neu.lack = w.lack; W.neu.abnutzung = w.abnutzung; W.schau = null; vor = ''; klick(480); bildZeigen(W.neu); rechts(); fuss(); return; }
  const kz = { teil: 't', f1: 'a', f2: 'b', art: 'o', muster: 'm', welt: 'w' }[a];
  if (kz) {
    setzen(W.neu, kz + k); W.schau = null; W.note = ''; if (a !== 'teil') { klick(); if (lackAlle(a)) { rechts(); } }
    bildZeigen(W.neu, a === 'teil'); rechts(); werte(); fuss(); return;
  }
  if (a === 'fertig' && W.wahl) {
    const f = wbFehlt(W.alt, W.neu), e = wbUmbauen(W.wahl, W.neu, W.name, W.kauf);
    if (e) { sagen(e); return; }
    W.wahl = { ort: W.wahl.ort, id: 'waffe_' + vmVon(W.neu) }; W.alt = kopie(W.neu); W.schau = null; vor = ''; bildMerken(W.alt); saveGame();
    sfx('w_rifle_end', 0.55, 1, () => snd(240, 0.12, 'square', 0.04, 180)); alles(); sagen(f.cr ? `Umgebaut. Bezahlt: ${fmtN(f.cr)} Cr.` : 'Übernommen. Die alten Teile liegen im Teilelager.');
  }
}
/** Muster oder Oberfläche ohne Farbe zeigen nichts: dann eine Farbe dazu */
function lackAlle(a: string): boolean {
  if (a !== 'art' && a !== 'muster') return false; let n = false;
  lackAn(W.neu, l => { if (l.f1 < 0 && l.f2 < 0) { l.f1 = a === 'muster' ? 9 : 0; if (a === 'muster') l.f2 = 7; n = true; } }); return n;
}

// ---------- Bilder umgebauter Waffen ----------
const SPEICHER = 'lc_waffenbilder';
const lesen = (): Record<string, string> => { try { return JSON.parse(localStorage.getItem(SPEICHER) || '{}') || {}; } catch { return {}; } };
function bildMerken(s: WbStand) {
  const vm = vmVon(s); if (!vm.includes('~')) return;
  const u = waffenBild(s); if (!u) return; ((window as any).TEXDATA ||= {})['aus_' + vm] = u;
  const l = lesen(), e = Object.entries(l).filter(([k]) => k !== vm).slice(-23); e.push([vm, u]); try { localStorage.setItem(SPEICHER, JSON.stringify(Object.fromEntries(e))); } catch { /* Speicher voll: das Bild entsteht beim nächsten Umbau neu */ }
}
/** nach dem Laden der Spieldaten: gemerkte Bilder eintragen */
export function waffenBilderLaden() { const T = ((window as any).TEXDATA ||= {}); for (const [vm, u] of Object.entries(lesen())) if (/^data:image\/(webp|png);base64,[\w+/=]+$/.test(u) && /^[\w~-]+$/.test(vm)) T['aus_' + vm] ||= u; }
/** nur für Prüfskripte */
export const WERK_PRUEF = { W, tun, vorschau };
