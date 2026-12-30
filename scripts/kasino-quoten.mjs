// Nachrechnung der Quoten auf dem Spieldeck der „Feierabend“ (docs/kasino.md). Benutzt die Regeln und die Tischführung des Servers selbst.
//   node scripts/kasino-quoten.mjs [Automatenzüge] [Kartenrunden]      (Vorgabe: 20 Mio. und 4 Mio.; 0 lässt einen Teil aus, dann laufen die Teile nebeneinander)
// 1. Automat: exakt ausgezählt über alle 8.000 Stellungen, dazu gespielt mit dem Zufall des Servers (crypto.randomInt).
// 2. Siebzehn und Vier: beste Spielweise ausgerechnet (Zug für Zug, Karten mit Zurücklegen), dann mit dieser Spielweise gegen server/kasino.mjs
//    gespielt, dazu zwei einfache Spielweisen zum Vergleich.
// 3. Roulette und 1024: ausgezählt und gespielt (mit dem Automaten zusammen).
// Bricht mit Fehler ab, wenn eine Quote neben dem liegt, was am Tisch steht.
import crypto from 'node:crypto';
import { RO_FELDER, roAuszahlung, RO_VORTEIL, A3_STUFEN, autoQuote, autoZug, augen, wert, UEBUNG, TISCH_VORTEIL, FAUST_VORTEIL } from '../server/kasinoRegeln.mjs';
import { kasino } from '../server/kasino.mjs';
const N1 = +(process.argv[2] ?? 2e7), N2 = +(process.argv[3] ?? 4e6);
const pz = (x, n = 2) => (x * 100).toFixed(n).replace('.', ',') + ' %';
// Zufall: crypto.randomInt wie im Server, aus einem Vorrat gelesen, damit Millionen Züge schnell gehen (Verwerfen statt Rest, keine Schieflage)
const buf = new Uint32Array(1 << 14); let bi = buf.length;
const zufall = n => { const g = Math.floor(4294967296 / n) * n; for (;;) { if (bi >= buf.length) { crypto.randomFillSync(buf); bi = 0; } const v = buf[bi++]; if (v < g) return v % n; } };
let fehler = 0; const pruefen = (ok, s) => { console.log((ok ? '  stimmt: ' : '  FALSCH: ') + s); if (!ok) fehler++; };

if (N1) console.log('Automat „Schichtglocke“');
const q = autoQuote(); console.log(`  exakt: Rückgabe ${pz(q.quote, 3)}, Gewinn in ${pz(q.gewinn)}, Einsatz zurück in ${pz(q.zurueck)} der Züge`, q.treffer);
if (N1) { let s = 0, s2 = 0; for (let i = 0; i < N1; i++) { const w = autoZug(zufall).wert; s += w; s2 += w * w; }
  const m = s / N1, f = Math.sqrt((s2 / N1 - m * m) / N1); console.log(`  gespielt: ${N1.toLocaleString('de-DE')} Züge, Rückgabe ${pz(m, 3)} ± ${pz(f, 3)}`); pruefen(Math.abs(m - q.quote) < 4 * f, 'gespielt und ausgezählt passen zusammen'); }

if (N1) { console.log('Roulette'); const F = Object.keys(RO_FELDER), n = Math.round(N1 / 4), je = new Array(37).fill(0); let g = 0, g2 = 0;
  for (let i = 0; i < n; i++) { const z = zufall(37), w = roAuszahlung({ [F[zufall(F.length)]]: 1 }, z); je[z]++; g += w; g2 += w * w; } const m = g / n, f = Math.sqrt((g2 / n - m * m) / n);
  console.log(`  gespielt: ${n.toLocaleString('de-DE')} Kugeln auf wechselnde Felder, Rückgabe ${pz(m)} ± ${pz(f)}`); pruefen(Math.abs(m - 1 + RO_VORTEIL) < 4 * f, `passt zum gerechneten Hausvorteil ${pz(RO_VORTEIL)} (1 von 37)`);
  const chi = je.reduce((a, x) => a + (x - n / 37) ** 2 / (n / 37), 0); pruefen(chi < 70, `alle 37 Zahlen fallen gleich oft (Chi-Quadrat ${chi.toFixed(1)}, erwartet um 36)`);
  console.log('1024 am Tisch A3'); for (const halt of [1, 3, 5, A3_STUFEN]) { let s = 0; for (let i = 0; i < n; i++) { let k = 0; while (k < halt && zufall(2)) k++; if (k === halt) s += 2 ** halt; } const r = s / n, fe = Math.sqrt((2 ** halt - 1) / n); pruefen(Math.abs(r - 1) < 4 * fe, `nach ${halt} Treffern aussteigen: Rückgabe ${pz(r)} ± ${pz(fe)}`); } }
if (!N2) process.exit(fehler ? 1 : 0);
console.log('Siebzehn und Vier');
// ---- beste Spielweise (unendlich viele Kartenspiele, sehr nah an sechs) ----
const P = [[2, 1 / 13], [3, 1 / 13], [4, 1 / 13], [5, 1 / 13], [6, 1 / 13], [7, 1 / 13], [8, 1 / 13], [9, 1 / 13], [10, 4 / 13], [11, 1 / 13]];
const dazu = (n, w, c) => { let s = n + c, a = (w ? 1 : 0) + (c === 11 ? 1 : 0); while (s > 21 && a) { s -= 10; a--; } return [s, a > 0]; };
const memo = f => { const M = new Map(); return (...a) => { const k = a.join(); if (!M.has(k)) M.set(k, f(...a)); return M.get(k); }; };
const geberEnde = memo((n, w) => { if (n >= 17) return { [n > 21 ? 'x' : n]: 1 }; const r = {}; for (const [c, p] of P) for (const [k, v] of Object.entries(geberEnde(...dazu(n, w, c)))) r[k] = (r[k] || 0) + v * p; return r; });
// Verteilung des Gebers hinter der offenen Karte, wenn feststeht, dass er kein fertiges Blatt hat
const geberOffen = memo(up => { const r = {}; let s = 0; for (const [c, p] of P) { if (up + c === 21) continue; s += p; for (const [k, v] of Object.entries(geberEnde(...dazu(up, up === 11, c)))) r[k] = (r[k] || 0) + v * p; } for (const k in r) r[k] /= s; return r; });
const evHalt = memo((n, up) => { let e = 0; for (const [k, v] of Object.entries(geberOffen(up))) e += k === 'x' || n > +k ? v : n < +k ? -v : 0; return e; });
const evBest = memo((n, w, up) => (n > 21 ? -1 : Math.max(evHalt(n, up), evKarte(n, w, up))));
const evKarte = memo((n, w, up) => { let e = 0; for (const [c, p] of P) { const [a, b] = dazu(n, w, c); e += p * (a > 21 ? -1 : evBest(a, b, up)); } return e; });
const evDoppelt = memo((n, w, up) => { let e = 0; for (const [c, p] of P) { const [a] = dazu(n, w, c); e += p * (a > 21 ? -1 : evHalt(a, up)); } return 2 * e; });
const klug = (h, up) => { const { n, weich } = wert(h), a = evHalt(n, up), b = evKarte(n, weich, up), d = h.length === 2 ? evDoppelt(n, weich, up) : -9; return d > a && d > b ? 'doppelt' : b > a ? 'karte' : 'halt'; };
{ let e = 0; for (const [a, pa] of P) for (const [b, pb] of P) for (const [u, pu] of P) { const pg = u === 11 ? 4 / 13 : u === 10 ? 1 / 13 : 0, p = pa * pb * pu, [n, w] = dazu(a, a === 11, b);
    e += p * (a + b === 21 ? (1 - pg) * 1.5 : -pg + (1 - pg) * Math.max(evBest(n, w, u), evDoppelt(n, w, u))); } console.log(`  gerechnet: Hausvorteil bei klugem Spiel ${pz(-e, 3)} (Karten mit Zurücklegen)`); }
// ---- gegen den Server gespielt: ein Pilot, eine gestellte Uhr ----
async function spielen(n, wie) {
  let uhr = 0, tisch = null, mein = null; const wecker = [];
  const c = {}, K = kasino({ zufall, konto: () => null, name: () => 'Probe', hier: () => true, laden: async () => null, speichern: async () => {}, jetzt: () => uhr, spaeter: (ms, fn) => { const w = { t: uhr + ms, fn }; wecker.push(w); return () => { const i = wecker.indexOf(w); if (i >= 0) wecker.splice(i, 1); }; },
    senden: (_c, m) => { if (m.a === 'tisch') { tisch = m; mein = m.plaetze.find(p => p && p.ich); } } });
  const k = await K.kontoVon(c); k.m = 1e12; await K.nachricht(c, { a: 'sitz', id: 't1' });
  let e = 0, g = 0, g2 = 0;
  for (let i = 0; i < n; i++) {
    const vor = k.m; await K.nachricht(c, { a: 'setz', e: 2 });
    while (tisch.phase === 'spiel') { const a = wie(mein.h, augen(tisch.geber[0])); await K.nachricht(c, { a }); }
    const d = (k.m - vor) / 2; e++; g += d; g2 += d * d;
    if (k.offen !== 0) throw new Error('offener Einsatz nach der Runde');
    uhr += 5000; while (wecker.length && wecker[0].t <= uhr) wecker.shift().fn();
  }
  const m = g / e; return { m, f: Math.sqrt((g2 / e - m * m) / e) };
}
{ const r = await spielen(N2, klug); console.log(`  gespielt mit kluger Spielweise: ${N2.toLocaleString('de-DE')} Runden, Hausvorteil ${pz(-r.m, 3)} ± ${pz(r.f, 3)}`); pruefen(Math.abs(-r.m - TISCH_VORTEIL) < 4 * r.f + 0.0005, `passt zur Doku (${pz(TISCH_VORTEIL)})`); }
// eine einfache Faustregel zum Vergleich
const faust = (h, up) => { const { n, weich } = wert(h); if (h.length === 2 && !weich && (n === 10 || n === 11) && up < n) return 'doppelt'; return weich ? (n < 18 ? 'karte' : 'halt') : n < 12 || (n < 17 && up >= 7) ? 'karte' : 'halt'; };
{ const r = await spielen(N2, faust); console.log(`  gespielt nach der einfachen Faustregel: Hausvorteil ${pz(-r.m, 3)} ± ${pz(r.f, 3)}`); pruefen(Math.abs(-r.m - FAUST_VORTEIL) < 4 * r.f + 0.0005, `passt zur Doku (${pz(FAUST_VORTEIL)})`); }
{ const n = Math.round(N2 / 4), a = await spielen(n, h => (wert(h).n < 17 ? 'karte' : 'halt')), b = await spielen(n, h => (wert(h).n < 12 ? 'karte' : 'halt'));
  console.log(`  zum Vergleich: wie der Geber spielen ${pz(-a.m)} ± ${pz(a.f)}, nie überkaufen ${pz(-b.m)} ± ${pz(b.f)}`); }
if (UEBUNG < 1) fehler++;
process.exit(fehler ? 1 : 0);
