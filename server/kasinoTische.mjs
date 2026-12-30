// =====================================================================================
// Die großen Tische der „Feierabend“ (docs/kasino.md): Roulette (r1) und Tisch A3 mit dem Spiel „1024“ (a3)
// Gehört zu kasino.mjs: Konten, Speicher und Uhr kommen von dort herein. Wie dort entscheidet nur diese Seite; der Browser zeigt an.
// Beide Tische stehen für alle auf dem Deck gleich: Wer an Bord ist, schaut zu (a: 'schau') und sieht dieselbe Kugel und dieselbe Münze.
//
// Roulette: läuft von selbst, solange jemand zusieht: 40 s setzen, 11 s rollen, 7 s Ergebnis, also rund eine Kugel je Minute. Haben alle am Tisch
//   „fertig“ gedrückt, rollt sie sofort. Wer aufsteht, dessen Marken bleiben liegen und werden abgerechnet.
// 1024: Jeder steht auf seiner eigenen Leiter (Einsatz × 2 je Treffer, zehn Treffer = 1024), die Münze ist für alle dieselbe. Sie fliegt, sobald alle
//   gewählt haben, spätestens 12 s nach der ersten Wahl. Wer nicht wählt, riskiert nichts und bleibt auf seinem Feld.
// =====================================================================================
import { RO_FELDER, RO_MARKEN, roAuszahlung, A3_EINSATZ, A3_STUFEN } from './kasinoRegeln.mjs';

export const SITZE = 8;
const SETZEN = 40000, ROLLT = 11000, ENDE = 7000;      // Roulette
const WAHL = 12000, WURF = 3400, ZEIGT = 1700;         // 1024
const BLATT = '#a3', BLATT_AB = 5, BLATT_N = 8;        // Ehrenliste auf dem Blatt: ab fünf Treffern, die besten acht

export function grosseTische({ o, jetzt, spaeter, sichern, stand, nein }) {
  const schauer = new Set();
  const tisch = id => ({ id, phase: 'ruhe', bis: 0, weck: null, bald: null, runde: 0, sitze: Array(SITZE).fill(null) });
  const R = Object.assign(tisch('r1'), { zahl: -1, verlauf: [] }), M = Object.assign(tisch('a3'), { seite: 'A', blatt: [], geladen: false });
  const wecken = (T, ms, fn) => { T.weck?.(); T.bis = jetzt() + ms; T.weck = spaeter(ms, () => { T.weck = null; fn(); }); };
  const ruhe = T => { T.weck?.(); T.weck = null; T.bis = 0; };
  const platz = (T, c) => T.sitze.find(s => s && s.c === c) || null;
  const rest = T => (T.bis ? Math.max(0, T.bis - jetzt()) : 0);
  const kopf = (s, c) => ({ n: s.name, u: !!s.k.uebung, ich: s.c === c, i: s.i, weg: s.weg, e: s.e });

  function bild(T, c) {
    if (T === R) return { t: 'ka', a: 'roul', phase: T.phase, runde: T.runde, rest: rest(T), zahl: T.zahl, verlauf: T.verlauf, plaetze: T.sitze.filter(Boolean).map(s => ({ ...kopf(s, c), f: s.f, zahl: s.zahl, fertig: s.fertig, alt: s.c === c && Object.keys(s.alt).length > 0 })) };
    return { t: 'ka', a: 'a3', phase: T.phase, runde: T.runde, rest: rest(T), seite: T.seite, blatt: T.blatt, plaetze: T.sitze.filter(Boolean).map(s => ({ ...kopf(s, c), stufe: s.stufe, wahl: s.wahl, art: s.art, zahl: s.zahl })) };
  }
  function zeigen(T) {
    T.bald?.(); T.bald = null;
    const an = new Set(schauer); for (const s of T.sitze) if (s && !s.weg) an.add(s.c);
    for (const c of an) { if (!o.hier(c)) { schauer.delete(c); continue; } o.senden(c, bild(T, c)); }
  }
  // Viele Marken kurz hintereinander: Der Setzende sieht seine sofort, die anderen gebündelt
  function zeigenBald(T, c) { o.senden(c, bild(T, c)); if (!T.bald) T.bald = spaeter(180, () => { T.bald = null; zeigen(T); }); }
  const jemand = T => { for (const c of schauer) if (!o.hier(c)) schauer.delete(c); return schauer.size > 0 || T.sitze.some(s => s); };

  function sitzen(c, k, id) {
    const T = id === 'r1' ? R : id === 'a3' ? M : null; if (!T) return false;
    let s = platz(T, c);
    if (!s) {
      const i = T.sitze.findIndex(x => !x); if (i < 0) { nein(c, 'An diesem Tisch ist gerade kein Platz frei.'); return true; }
      s = T.sitze[i] = { c, k, name: o.name(c), i, e: 0, zahl: 0, weg: false, f: {}, folge: [], alt: {}, fertig: false, stufe: 0, wahl: '', art: '' };
    }
    s.weg = false; s.k = k;
    if (T.phase === 'ruhe') (T === R ? roSetzen : a3Start)(); else zeigen(T);
    return true;
  }
  function schauen(c, an) {
    if (!an) { schauer.delete(c); return; }
    const neu = !schauer.has(c); schauer.add(c);
    if (R.phase === 'ruhe') roSetzen(); else if (neu) o.senden(c, bild(R, c));
    if (M.phase === 'ruhe') a3Start(); else if (neu) o.senden(c, bild(M, c));
  }

  // ---------- Roulette ----------
  function roSetzen() { R.phase = 'setzen'; R.runde++; wecken(R, SETZEN, roRollt); zeigen(R); }
  function roRollt() { R.phase = 'rollt'; R.zahl = o.zufall(37); wecken(R, ROLLT, roErgebnis); zeigen(R); }
  function roErgebnis() {
    R.phase = 'ende'; R.verlauf = [R.zahl, ...R.verlauf].slice(0, 14); const S = R.sitze.filter(s => s && s.e);
    for (const s of S) {
      s.zahl = roAuszahlung(s.f, R.zahl); s.k.m += s.zahl; s.k.offen -= s.e; s.k.z.n++; s.k.z.e += s.e; s.k.z.g += s.zahl; s.alt = s.f; sichern(s.k);
    }
    wecken(R, ENDE, roRaeumen); zeigen(R); for (const s of S) if (o.hier(s.c)) stand(s.c, s.k);
  }
  function roRaeumen() {
    R.sitze = R.sitze.map(s => (s && !s.weg ? Object.assign(s, { e: 0, zahl: 0, f: {}, folge: [], fertig: false }) : null));
    if (jemand(R)) roSetzen(); else { ruhe(R); R.phase = 'ruhe'; }
  }
  function legen(s, feld, n) { s.k.m -= n; s.k.offen += n; s.e += n; s.f = { ...s.f, [feld]: (s.f[feld] || 0) + n }; }
  function roulette(c, k, m) {
    const s = platz(R, c); if (!s || s.weg) { nein(c, 'Stell dich zuerst an den Roulettetisch.'); return; }
    if (m.a === 'rfertig') { if (R.phase !== 'setzen') return; s.fertig = !s.fertig; const S = R.sitze.filter(x => x && !x.weg); if (S.every(x => x.fertig)) return roRollt(); return zeigen(R); }
    if (R.phase !== 'setzen') { nein(c, 'Nichts geht mehr. Gleich beginnt die nächste Runde.'); return; }
    s.k = k;
    if (m.a === 'rsetz') {
      const n = +m.n, f = String(m.f); if (!RO_MARKEN.includes(n) || !Object.hasOwn(RO_FELDER, f)) { nein(c, 'Diesen Einsatz gibt es hier nicht.'); return; }
      if (k.m < n) { nein(c, 'Dafür reichen deine Marken nicht.'); return; }
      legen(s, f, n); s.folge.push([f, n]);
    } else if (m.a === 'rzurueck') {      // letzte Marke wieder nehmen
      const l = s.folge.pop(); if (!l) return; k.m += l[1]; k.offen -= l[1]; s.e -= l[1]; const f = { ...s.f }; f[l[0]] -= l[1]; if (!f[l[0]]) delete f[l[0]]; s.f = f;
    } else if (m.a === 'rweg') { if (!s.e) return; k.m += s.e; k.offen -= s.e; s.e = 0; s.f = {}; s.folge = []; }
    else if (m.a === 'rnoch') {      // dieselben Felder wie beim letzten Mal
      const l = Object.entries(s.alt), summe = l.reduce((a, x) => a + x[1], 0); if (!summe || s.e) return;
      if (k.m < summe) { nein(c, 'Dafür reichen deine Marken nicht.'); return; } for (const [f, n] of l) { legen(s, f, n); s.folge.push([f, n]); }
    }
    s.fertig = false; sichern(k); stand(c, k); zeigenBald(R, c);
  }

  // ---------- 1024 am Tisch A3 ----------
  function a3Start() {
    M.phase = 'wahl'; ruhe(M); zeigen(M);
    if (!M.geladen) { M.geladen = true; Promise.resolve(o.laden(BLATT)).then(r => { if (Array.isArray(r?.l)) { M.blatt = r.l.slice(0, BLATT_N); zeigen(M); } }).catch(() => { M.geladen = false; }); }
  }
  const wertVon = s => s.e * 2 ** s.stufe;
  function eintragen(s) {
    if (s.k.uebung || s.stufe < BLATT_AB) return;
    M.blatt = [{ n: s.name, s: s.stufe, t: jetzt() }, ...M.blatt].sort((a, b) => b.s - a.s || b.t - a.t).slice(0, BLATT_N);
    if (M.geladen) Promise.resolve(o.speichern(BLATT, { l: M.blatt })).catch(x => console.error('Tisch A3: Blatt nicht gespeichert:', x && x.message));
  }
  function auszahlen(s, art) {
    const w = wertVon(s); s.k.m += w; s.k.offen -= w; if (s.stufe) { s.k.z.n++; s.k.z.e += s.e; s.k.z.g += w; eintragen(s); }
    s.zahl = w; s.art = s.stufe ? art : 'zurueck'; s.e = 0; s.wahl = ''; sichern(s.k); if (o.hier(s.c)) stand(s.c, s.k);
  }
  const spieler = () => M.sitze.filter(s => s && s.e > 0);
  function pruefen() { const S = spieler().filter(s => !s.weg); if (S.some(s => s.wahl) && S.every(s => s.wahl)) wurf(); else if (S.some(s => s.wahl)) { if (!M.weck) wecken(M, WAHL, wurf); zeigen(M); } else { ruhe(M); zeigen(M); } }
  function wurf() { M.phase = 'wurf'; M.runde++; M.seite = o.zufall(2) ? '3' : 'A'; wecken(M, WURF, zeigt); zeigen(M); }
  function zeigt() {
    M.phase = 'zeigt';
    for (const s of spieler()) {
      if (!s.wahl) continue; const w = wertVon(s);
      if (s.wahl === M.seite) { s.k.offen += w; s.stufe++; s.art = 'treffer'; if (s.stufe >= A3_STUFEN) auszahlen(s, 'voll'); else { sichern(s.k); if (s.weg) auszahlen(s, 'raus'); } }
      else { s.k.offen -= w; s.k.z.n++; s.k.z.e += s.e; s.zahl = 0; s.art = 'weg'; s.e = 0; sichern(s.k); if (o.hier(s.c)) stand(s.c, s.k); }
    }
    M.sitze = M.sitze.map(s => (s && s.weg ? null : s));
    wecken(M, ZEIGT, () => { for (const s of M.sitze) if (s) s.wahl = ''; if (jemand(M)) { M.phase = 'wahl'; ruhe(M); zeigen(M); } else { ruhe(M); M.phase = 'ruhe'; } }); zeigen(M);
  }
  function a3(c, k, m) {
    const s = platz(M, c); if (!s || s.weg) { nein(c, 'Stell dich zuerst an den Tisch A3.'); return; }
    if (m.a === 'a3setz') {
      const e = +m.e; if (s.e) { nein(c, 'Dein Einsatz liegt schon.'); return; } if (!A3_EINSATZ.includes(e)) { nein(c, 'Diesen Einsatz gibt es hier nicht.'); return; } if (k.m < e) { nein(c, 'Dafür reichen deine Marken nicht.'); return; }
      Object.assign(s, { k, e, stufe: 0, wahl: '', art: '', zahl: 0 }); k.m -= e; k.offen += e; sichern(k); stand(c, k); zeigen(M);
    } else if (m.a === 'a3wahl') {
      if (!s.e || M.phase !== 'wahl' || !['A', '3'].includes(m.s)) return; s.wahl = m.s; s.art = ''; pruefen();
    } else if (m.a === 'a3raus') {
      if (!s.e || (M.phase === 'wurf' && s.wahl)) return; auszahlen(s, 'raus'); if (M.phase === 'wahl') pruefen(); else zeigen(M);
    }
  }

  function aufstehen(c) {
    let s = platz(R, c); if (s && !s.weg) { if (s.e && R.phase !== 'ende') { s.weg = true; if (R.phase === 'setzen') { const S = R.sitze.filter(x => x && !x.weg); if (S.length && S.every(x => x.fertig)) return roRollt(); } } else R.sitze[s.i] = null; zeigen(R); }
    s = platz(M, c); if (s && !s.weg) { if (s.e && M.phase === 'wurf' && s.wahl) { s.weg = true; zeigen(M); } else { if (s.e) auszahlen(s, 'raus'); M.sitze[s.i] = null; if (M.phase === 'wahl') pruefen(); else zeigen(M); } }
  }
  const sitztAn = c => (platz(R, c) && !platz(R, c).weg ? 'r1' : platz(M, c) && !platz(M, c).weg ? 'a3' : '');
  return { sitzen, schauen, aufstehen, sitztAn, weg(c) { schauer.delete(c); aufstehen(c); },
    nachricht(c, k, m) { if (typeof m.a !== 'string') return false; if (/^r(setz|zurueck|weg|noch|fertig)$/.test(m.a)) { roulette(c, k, m); return true; } if (/^a3(setz|wahl|raus)$/.test(m.a)) { a3(c, k, m); return true; } return false; } };
}
