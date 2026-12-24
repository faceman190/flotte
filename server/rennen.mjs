// =====================================================================================
// Rennen (seit 2026-12-24, docs/rennen.md): Ringparcours im All und Buggystrecken auf den Planeten
//  - Der Server führt je Rennen Anmeldung, gemeinsamen Start (Serverzeit), Zwischenstände an den Toren und das Ergebnis.
//  - Die Zeiten misst jeder Client selbst (er kennt den genauen Durchflug); der Server prüft sie gegen seine eigene Uhr, verlangt alle Tore
//    der Reihe nach und eine Mindestzeit je Strecke. Was nicht passt, kommt nicht in die Liste.
//  - Bestenlisten je Strecke und Klasse: insgesamt und je Woche (Montag 0 Uhr UTC). Dazu der Geist der besten Zeit (Aufzeichnung der Fahrt).
// Nachrichten: { t: 'rn', op, … }, siehe docs/rennen.md
// =====================================================================================
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const DATEI = path.join(path.dirname(fileURLToPath(import.meta.url)), 'strecken.json');
const MELDEZEIT = 25, VORLAUF = 6.5;      // Sekunden: Anmeldung offen, wenn andere im Raum sind; vom Schluss der Anmeldung bis zum Start
const NACHLAUF = 120, LAENGST = 1200;     // Sekunden nach dem ersten Zieleinlauf bzw. höchste Renndauer
const PLAETZE = 12, LISTE = 50, ZEIGEN = 10;
const VMAX = { ring: 900, boden: 52 };    // schneller geht es nicht (m/s, voll ausgebaut mit Luft nach oben): kürzere Zeiten sind falsch
const KLASSEN = { ring: ['l', 's'], boden: ['w'] };
const MAX_GEIST = 3000;                   // Messpunkte (10 Minuten bei 5 je Sekunde)
export const woche = (ms = Date.now()) => Math.floor((ms / 864e5 + 3) / 7);

export function rennen({ clients, send, wsOf, now, clean, box, geister }) {
  let S = {};
  try { S = JSON.parse(fs.readFileSync(DATEI, 'utf8')); } catch (e) { console.error('Rennstrecken nicht lesbar:', e.message); }
  const laufend = new Map();      // Kennung → Rennen
  let naechste = 1;
  const db = box.daten; db.alle ||= {}; db.woche ||= { wo: woche(), l: {} }; db.vor ||= { wo: 0, l: {} };
  const imRaum = raum => [...clients.values()].filter(c => c.room === raum && c.name);
  const an = (c, m) => { const w = wsOf(c); if (w) send(w, { t: 'rn', ...m }); };
  const anRaum = (raum, m) => { for (const c of imRaum(raum)) an(c, m); };
  const rund = v => Math.round(v * 1000) / 1000;

  // ---------- Bestenlisten ----------
  function wocheRollen() {
    const w = woche(); if (db.woche.wo === w) return;
    const v = {}; for (const [k, l] of Object.entries(db.woche.l)) if (l.length) v[k] = l.slice(0, 3);
    db.vor = { wo: db.woche.wo, l: v }; db.woche = { wo: w, l: {} }; box.merken();
  }
  // Eintrag je Pilot (Konto oder Gastname) nur mit der besten Zeit. Gibt den Platz zurück (1 …), 0 = keine Verbesserung oder nicht in der Liste
  function eintragen(liste, e) {
    const i = liste.findIndex(x => x.p === e.p);
    if (i >= 0) { if (liste[i].z <= e.z) return 0; liste.splice(i, 1); }
    let n = liste.findIndex(x => x.z > e.z); if (n < 0) n = liste.length;
    liste.splice(n, 0, e); if (liste.length > LISTE) liste.length = LISTE;
    return n < LISTE ? n + 1 : 0;
  }
  const zeigen = l => (l || []).slice(0, ZEIGEN).map(e => ({ name: e.name, z: e.z, fz: e.fz, g: e.g ? 1 : 0 }));
  function listen(key) { wocheRollen(); const g = geister.daten[key]; return { key, w: zeigen(db.woche.l[key]), a: zeigen(db.alle[key]), v: zeigen(db.vor.l[key]), geist: g ? { name: g.name, z: g.z } : null }; }

  // ---------- Rennen ----------
  const stand = r => ({ op: 'r', id: r.id, s: r.s, ph: r.ph, bis: r.bis, t0: r.t0, chef: r.chef, p: [...r.p.values()].map(p => ({ id: p.id, name: p.name, k: p.k, fz: p.fz, slot: p.slot, n: p.n, tn: p.tn, z: p.z, aus: p.aus || undefined })) });
  const melden = r => anRaum(r.raum, stand(r));
  const rennenVon = c => { for (const r of laufend.values()) { const p = r.p.get(c.id); if (p && !p.aus && !p.z) return r; } return null; };
  function schluss(r) { r.ph = 'ende'; melden(r); laufend.delete(r.id); }
  function pruefeSchluss(r) { if (r.ph !== 'rennen' && r.ph !== 'start') return; if ([...r.p.values()].every(p => p.z || p.aus)) schluss(r); }
  function raus(c, r, warum) {
    const p = r.p.get(c.id); if (!p) return;
    if (r.ph === 'anmeldung') {
      r.p.delete(c.id);
      if (!r.p.size) { r.ph = 'ende'; melden(r); an(c, stand(r)); laufend.delete(r.id); return; }
      if (r.chef === c.id) r.chef = [...r.p.keys()][0];
      melden(r); return;
    }
    if (p.z || p.aus) return;
    p.aus = warum; melden(r); pruefeSchluss(r);
  }
  /** Pilot wechselt den Raum oder trennt die Verbindung */
  function weg(c) { for (const r of [...laufend.values()]) raus(c, r, 'ausgeschieden'); }

  function anmelden(c, m) {
    const s = clean(m.s, 24), st = S[s], k = clean(m.k, 2), fz = clean(m.fz, 24);
    if (!st || c.room !== st.raum || !c.name || !KLASSEN[st.art].includes(k)) return an(c, { op: 'err', why: 'Diese Strecke ist hier nicht.' });
    const alt = rennenVon(c); if (alt) { if (alt.s === s && alt.ph === 'anmeldung') return an(c, stand(alt)); raus(c, alt, 'aufgegeben'); }
    let r = [...laufend.values()].find(x => x.s === s && x.ph === 'anmeldung');
    if (r && r.p.size >= PLAETZE) return an(c, { op: 'err', why: 'Das Startfeld ist voll. Das nächste Rennen kommt gleich.' });
    if (!r) {
      const allein = imRaum(st.raum).length < 2;
      r = { id: naechste++, s, raum: st.raum, ph: 'anmeldung', bis: now() + (allein ? 0 : MELDEZEIT), t0: 0, chef: c.id, p: new Map(), ende: 0 };
      laufend.set(r.id, r);
    }
    r.p.set(c.id, { id: c.id, name: c.name, konto: c.account || '', k, fz, slot: 0, n: 0, tn: 0, z: 0, aus: '', ohne: !!m.x });
    if (r.bis <= now()) starten(r); else melden(r);
  }
  function starten(r) {
    let i = 0; for (const p of r.p.values()) p.slot = i++;
    r.ph = 'start'; r.t0 = rund(now() + VORLAUF); melden(r);
    console.log(`Rennen ${r.s} (#${r.id}): ${[...r.p.values()].map(p => p.name).join(', ')}`);
  }
  // gemeldete Zeit gegen die eigene Uhr: Verzögerung im Netz und stockende Bilder bis 3 s, sonst zählt die Serverzeit
  const zeit = (r, z) => { const e = now() - r.t0; return typeof z === 'number' && isFinite(z) && z > 0 && Math.abs(z - e) < 3 ? rund(z) : rund(Math.max(0.001, e)); };
  function tor(c, m) {
    const r = rennenVon(c); if (!r || r.id !== +m.id || r.ph === 'anmeldung' || now() < r.t0 - 0.5) return;
    const p = r.p.get(c.id), N = S[r.s].n;
    if (+m.n !== p.n + 1 || p.n >= N) return;      // n: 1 = Startlinie, danach die Tore; der letzte Durchgang ist 'ziel'
    p.n++; p.tn = zeit(r, m.z);
    anRaum(r.raum, { op: 'tor', id: r.id, p: c.id, n: p.n, z: p.tn });
  }
  function ziel(c, m) {
    const r = rennenVon(c); if (!r || r.id !== +m.id || r.ph === 'anmeldung') return;
    const p = r.p.get(c.id), st = S[r.s], z = zeit(r, m.z);
    if (m.x) p.ohne = true;      // Testlabor (Zeitlupe, unverwundbar): fährt mit, zählt nicht
    if (p.n !== st.n || z < st.laenge / (VMAX[st.art] || 60)) { p.aus = 'nicht gewertet'; melden(r); pruefeSchluss(r); return; }
    p.n = st.n + 1; p.tn = p.z = z;
    if (!r.ende) r.ende = now() + NACHLAUF;
    const platz = [...r.p.values()].filter(q => q.z && q.z < z).length + 1, key = r.s + ':' + p.k;
    let w = 0, a = 0;
    if (!p.ohne) {
      wocheRollen();
      const e = () => ({ p: p.konto ? '@' + p.konto : 'g:' + p.name.toLowerCase(), name: p.name, z, fz: p.fz, g: p.konto ? 0 : 1, d: Date.now() });
      w = eintragen(db.woche.l[key] ||= [], e()); a = eintragen(db.alle[key] ||= [], e());
      if (w || a) box.merken();
      if (a === 1) c.rekord = { key, z, name: p.name, bis: Date.now() + 60000 };      // darf jetzt seinen Geist schicken
    }
    melden(r);
    an(c, { op: 'fertig', id: r.id, z, platz, von: r.p.size, w, a, geist: a === 1, liste: listen(key) });
    if (a === 1) anRaum(r.raum, { op: 'rekord', s: r.s, name: p.name, z });
    pruefeSchluss(r);
  }
  // Geist: { v: 1, a: Art, fz, dt, p: [ganze Zahlen], tore: [Sekunden] } (src/game/geist.ts)
  function geistSpeichern(c, m) {
    const q = c.rekord; c.rekord = null;
    if (!q || q.key !== m.key || q.bis < Date.now()) return;
    const g = m.g, zahlen = (a, n) => Array.isArray(a) && a.length <= n && a.every(v => Number.isInteger(v) && Math.abs(v) < 1e7);
    if (!g || typeof g !== 'object' || !zahlen(g.p, MAX_GEIST * 7) || g.p.length % 7 || g.p.length < 70 || !Array.isArray(g.tore) || g.tore.length > 60 || !g.tore.every(v => typeof v === 'number' && isFinite(v))) return;
    geister.daten[q.key] = { name: q.name, z: q.z, g: { v: 1, a: clean(g.a, 8), fz: clean(g.fz, 16), dt: 0.2, p: g.p, tore: g.tore.map(rund) } };
    geister.merken();
  }

  setInterval(() => {
    const t = now();
    for (const r of [...laufend.values()]) {
      if (r.ph === 'anmeldung' && t >= r.bis) starten(r);
      else if (r.ph === 'start' && t >= r.t0) { r.ph = 'rennen'; melden(r); }
      else if (r.ph === 'rennen' && ((r.ende && t > r.ende) || t > r.t0 + LAENGST)) { for (const p of r.p.values()) if (!p.z && !p.aus) p.aus = 'Zeit abgelaufen'; schluss(r); }
    }
  }, 200).unref?.();

  function msg(c, m) {
    if (m.op === 'an') anmelden(c, m);
    else if (m.op === 'los') { const r = rennenVon(c); if (r && r.ph === 'anmeldung' && r.chef === c.id) starten(r); }
    else if (m.op === 'ab') { const r = rennenVon(c); if (r) raus(c, r, 'aufgegeben'); }
    else if (m.op === 'uhr') an(c, { op: 'uhr', c: +m.c || 0, n: now() });      // Uhrenabgleich vor dem Start
    else if (m.op === 'tor') tor(c, m);
    else if (m.op === 'ziel') ziel(c, m);
    else if (m.op === 'geist') geistSpeichern(c, m);
    else if (m.op === 'liste' || m.op === 'gibgeist') {
      const t = Date.now(); c.rnT = (c.rnT || []).filter(x => t - x < 10000); if (c.rnT.length >= 40) return; c.rnT.push(t);      // Bremse
      const key = clean(m.key, 32), [s, k] = key.split(':'); if (!S[s] || !KLASSEN[S[s].art].includes(k)) return;
      if (m.op === 'liste') an(c, { op: 'liste', ...listen(key) });
      else { const g = geister.daten[key]; if (g) an(c, { op: 'geist', key, ...g }); }
    } else if (m.op === 'da') {      // gerade angekommen: offene Anmeldung in diesem Raum
      for (const r of laufend.values()) if (r.raum === c.room && r.ph === 'anmeldung') an(c, stand(r));
    }
  }
  return { msg, weg };
}
