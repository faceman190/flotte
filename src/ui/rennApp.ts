import { esc, fmtD } from '../core/util';
import { P } from '../game/state';
import { SECTOR, findRoute } from '../data/galaxy';
import { PLANETS } from '../data/planets';
import { SHIPS, type ShipId } from '../data/ships';
import { isOnline } from '../game/net';
import { STRECKEN, STRECKEN_IDS } from '../game/rennstrecke';
import { LISTEN, KLASSEN, MED_NAME, klasse, fmtZ, rennStand, medaillen, listeHolen, type Eintrag } from '../game/rennen';

// Flottenband, App „Rennen“ (seit 2026-12-24): alle Strecken mit Ort, eigener Bestzeit, Abzeichen und Bestenliste der Woche und insgesamt.
const MED_F = ['', '#d09a6c', '#cfd8e0', '#ffd27a'];
const sek = (s: string) => STRECKEN[s].raum.split(':')[0];
/** beim Öffnen: Bestenlisten holen (jede höchstens alle 30 s) */
export function rennAppLaden() {
  if (!isOnline()) return;
  for (const s of STRECKEN_IDS) for (const k of STRECKEN[s].art === 'ring' ? ['l', 's'] : ['w']) { const l = LISTEN[s + ':' + k]; if (!l || Date.now() - l.at > 30000) listeHolen(s + ':' + k); }
}
function zeilen(L: Eintrag[] | undefined, art: string) {
  if (!L?.length) return '<p class="hint" style="margin:.4em 0">Noch keine Zeit.</p>';
  return `<table style="width:100%">${L.slice(0, 5).map((e, i) => `<tr><td style="width:1.6em">${i + 1}</td><td${e.name.toLowerCase() === P.name.toLowerCase() ? ' style="color:var(--hZiel)"' : ''}>${esc(e.name)}${art === 'ring' && SHIPS[e.fz as ShipId] ? ` <span class="hint">${esc(SHIPS[e.fz as ShipId].n)}</span>` : ''}</td><td class="num" style="text-align:right">${fmtZ(e.z)}</td></tr>`).join('')}</table>`;
}
function karte(s: string) {
  const S = STRECKEN[s], st = rennStand(), ring = S.art === 'ring', se = sek(s), kl = ring ? klasse(s) : 'w', key = s + ':' + kl, L = LISTEN[key], best = st.z[key], med = st.med[s] || 0;
  const wo = ring ? `${SECTOR[se].name} · Trainingsring der Flotte` : `${PLANETS[se]?.name || se} · ${SECTOR[se].name}`, weg = se === P.sector ? 0 : (findRoute(P.sector, se)?.length || 1) - 1;
  const abz = ring ? '' : `<div class="row"><span>Abzeichen</span><b>${medaillen(s).map(([n, z, l], i) => `<span title="${n} unter ${z}: ${l}" style="color:${MED_F[i + 1]};opacity:${med > i ? 1 : 0.62};margin-left:.7em">${med > i ? '●' : '○'} ${z.slice(0, -3)}</span>`).join('')}</b></div>`;
  return `<div class="bcard">
    <h4 style="margin:0">${esc(S.name)}</h4><div class="hint" style="margin:.15em 0 .7em">${esc(wo)} · ${fmtD(S.laenge)} · ${S.n} ${ring ? 'Ringe' : 'Tore'}</div>
    <div class="row"><span>Deine Bestzeit${ring ? ` (${KLASSEN[kl]})` : ''}</span><b>${best ? fmtZ(best) : '–'}</b></div>${abz}
    ${isOnline() ? `<div class="bsub" style="margin-top:.8em">DIESE WOCHE</div>${zeilen(L?.w, S.art)}<div class="bsub" style="margin-top:.8em">INSGESAMT</div>${zeilen(L?.a, S.art)}` : ''}
    <div class="btnRow">${weg ? `<button class="mini" data-a="route" data-k="${se}"${P.route === se ? ' disabled' : ''}>${P.route === se ? 'Route gesetzt' : `Route setzen · ${weg} ${weg === 1 ? 'Sprung' : 'Sprünge'}`}</button>` : '<span class="hint">In diesem Sektor</span>'}</div>
  </div>`;
}
export function rennApp() {
  const st = rennStand(), meds = [3, 2, 1].map(m => [m, Object.values(st.med).filter(x => x === m).length]).filter(x => x[1]).map(([m, n]) => `${n} × ${MED_NAME[m]}`).join(', ');
  return `<p class="hint" style="margin:0 0 1em;max-width:70em">Fahr oder flieg an den Start einer Strecke und drück <kbd>E</kbd>. Auf den Planeten steht dort ein Rennbuggy bereit. Sind andere Piloten in der Nähe, können sie mitmachen.</p>
    <div style="display:flex;flex-wrap:wrap;gap:.3em 2em;margin-bottom:1em"><span>Rennen beendet: <b>${st.fahrten}</b></span><span>Siege gegen andere: <b>${st.siege}</b></span><span>${meds ? `Abzeichen: <b>${meds}</b>` : ''}</span></div>
    ${isOnline() ? '' : '<p class="hint">Bestenlisten gibt es nur mit Verbindung zum Server.</p>'}
    <div class="bgrid rep">${STRECKEN_IDS.map(karte).join('')}</div>`;
}
