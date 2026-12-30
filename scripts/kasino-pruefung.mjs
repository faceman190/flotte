// Ablaufprüfung für das Spieldeck der „Feierabend“ (docs/kasino.md): spielt server/kasino.mjs mit gestellter Uhr und einem Speicher im Hauptspeicher.
//   node scripts/kasino-pruefung.mjs
// Prüft, was die Quoten-Nachrechnung nicht sieht: Kasse, mehrere am Tisch, Roulette, Tisch A3, Gast neben Konto, Aufstehen mitten in der Runde, Neustart des Servers,
// verdeckte Karte des Gebers, ungültige Wünsche. Der Weg über das Netz (server/server.mjs) wird hier nicht geprüft.
import crypto from 'node:crypto';
import { kasino } from '../server/kasino.mjs';
import { MARKE_CR, UEBUNG, PREISE, RO_FELDER, roAuszahlung, A3_STUFEN } from '../server/kasinoRegeln.mjs';

let uhr = Date.UTC(2026, 11, 24, 20, 0, 0), wecker = [], fehler = 0, n = 0;
const DB = new Map(), ok = (b, s) => { n++; if (!b) { fehler++; console.log('  FALSCH: ' + s); } else console.log('  stimmt: ' + s); };
let naechste = [];      // vorgegebene Zufallszahlen für einzelne Prüfungen
const neu = () => { wecker = []; return kasino({ zufall: k => (naechste.length ? naechste.shift() : crypto.randomInt(k)), konto: c => c.konto, name: c => c.name, hier: c => c.da, laden: async k => structuredClone(DB.get(k)), speichern: async (k, r) => { DB.set(k, structuredClone(r)); },
  senden: (c, m) => { m = JSON.parse(JSON.stringify(m)); c.post.push(m); if (m.a === 'stand') c.stand = m; if (m.a === 'tisch') c.tisch = m; if (m.a === 'nein') c.nein = m.warum; if (m.a === 'auto') c.zug = m; if (m.a === 'roul') c.ro = m; if (m.a === 'a3') c.a3 = m; },
  jetzt: () => uhr, spaeter: (ms, fn) => { const w = { t: uhr + ms, fn }; wecker.push(w); return () => { wecker = wecker.filter(x => x !== w); }; } }); };
const vor = ms => { const ziel = uhr + ms; for (;;) { const w = wecker.filter(x => x.t <= ziel).sort((a, b) => a.t - b.t)[0]; if (!w) break; uhr = w.t; wecker = wecker.filter(x => x !== w); w.fn(); } uhr = ziel; };
const pilot = (name, konto = name) => ({ name, konto, da: true, post: [], stand: null, tisch: null, nein: '', zug: null });
let K = neu(); const sag = (c, a, x = {}) => { c.nein = ''; return K.nachricht(c, { a, ...x }); };
const ruhe = () => new Promise(r => setImmediate(() => setImmediate(r)));

console.log('Kasse');
const A = pilot('Ada'), B = pilot('Bo'), G = pilot('Gast', null);
await sag(A, 'kauf', { n: 150 }); ok(A.stand.m === 150 && A.stand.cr === 150 * MARKE_CR, '150 Marken gekauft, Credits vermerkt');
await Promise.all([sag(A, 'kauf', { n: 250 }), sag(A, 'kauf', { n: 1000 })]); ok(A.stand.m === 1400 && A.stand.cr === 1400 * MARKE_CR, 'kein Tageslimit: 1.400 Marken an einem Tag, auch bei zwei Käufen gleichzeitig');
for (const x of [-5, 0, 1e9, NaN, '7e9', null]) await sag(A, 'kauf', { n: x }); ok(A.stand.m === 1400, 'unsinnige Mengen abgelehnt');
await sag(G, 'kauf', { n: 10 }); ok(!!G.nein, 'Gast bekommt keine echten Marken'); await sag(G, 'stand'); ok(G.stand.uebung && G.stand.m === UEBUNG, 'Gast hat Übungsmarken');
{ await sag(A, 'zurueck', { n: 400 }); ok(A.stand.m === 1000 && A.stand.cr === 1000 * MARKE_CR && A.stand.zurueck === 400, '400 Marken zurückgegeben, gleicher Kurs'); for (const x of [1001, 0, -5, NaN, 'x', null]) await sag(A, 'zurueck', { n: x }); ok(A.stand.m === 1000 && !!A.nein, 'mehr als vorhanden oder Unsinn: abgelehnt');
  await Promise.all([sag(A, 'zurueck', { n: 1000 }), sag(A, 'zurueck', { n: 1000 })]); ok(A.stand.m === 0 && A.stand.cr === 0, 'doppelt geschickt: nur einmal gebucht'); await sag(A, 'kauf', { n: 1400 }); await sag(G, 'zurueck', { n: 5 }); ok(!!G.nein, 'Übungsmarken lassen sich nicht zurückgeben'); }
await sag(B, 'kauf', { n: 2000 });
const weg = pilot('Fern'); weg.da = false; await sag(weg, 'kauf', { n: 10 }); ok(!!weg.nein && !weg.stand, 'woanders angedockt: abgelehnt');

console.log('Automat');
{ const v = A.stand.m; await sag(A, 'auto', { e: 5 }); ok(A.zug && A.zug.m === v - 5 + A.zug.zahl, 'Zug verrechnet'); const z = A.zug; await sag(A, 'auto', { e: 5 }); ok(A.zug === z, 'zweiter Zug zu früh: ignoriert'); vor(2300); await sag(A, 'auto', { e: 3 }); ok(!!A.nein, 'Einsatz, den es nicht gibt: abgelehnt'); }

console.log('Kartentisch zu dritt');
await sag(A, 'sitz', { id: 't1' }); await sag(B, 'sitz', { id: 't1' }); await sag(G, 'sitz', { id: 't1' });
ok(A.tisch.plaetze.filter(Boolean).length === 3 && A.tisch.plaetze[2].u && !A.tisch.plaetze[0].u, 'alle drei sitzen, der Gast ist als Übung markiert');
await sag(A, 'stand'); await sag(B, 'stand'); let runden = 0, summeOk = true, verdeckt = true, fremd = true;
for (let r = 0; r < 300; r++) {
  const vorher = [A, B, G].map(c => c.stand.m);
  if (Math.min(...vorher) < 4) break;
  await sag(A, 'setz', { e: 2 }); await sag(B, 'setz', { e: 2 }); await sag(G, 'setz', { e: 2 });
  let s = 0; while (A.tisch.phase === 'spiel' && s++ < 40) {
    if (A.tisch.geber[1] !== '?' || A.tisch.geber.length !== 2) verdeckt = false;
    const i = A.tisch.dran, c = [A, B, G][i], andere = [A, B, G][(i + 1) % 3], h = A.tisch.plaetze[i].h.length;
    await sag(andere, 'karte'); if (A.tisch.phase === 'spiel' && A.tisch.dran === i && A.tisch.plaetze[i].h.length !== h) fremd = false;
    await sag(c, A.tisch.plaetze[i].w < 17 ? 'karte' : 'halt');
  }
  [A, B, G].forEach((c, i) => { if (c.stand.m !== vorher[i] - 2 + c.tisch.plaetze[i].zahl) summeOk = false; });
  runden++; vor(8100);
}
ok(runden > 20 && summeOk, `${runden} Runden: jeder Markenstand stimmt mit dem Ergebnis überein`); ok(verdeckt, 'zweite Karte des Gebers bleibt bis zum Schluss verdeckt'); ok(fremd, 'niemand kann für einen anderen ziehen');

{ await sag(A, 'auf'); await sag(B, 'auf'); await sag(G, 'auf'); vor(9000); await sag(A, 'sitz', { id: 't2', p: 2 }); await sag(B, 'sitz', { id: 't2', p: 2 }); ok(!!A.tisch.plaetze[2]?.ich && B.tisch.plaetze[2] && !B.tisch.plaetze[2].ich && (B.tisch.plaetze[1]?.ich || B.tisch.plaetze[3]?.ich), 'gewünschter Stuhl, sonst der nächste freie');
  await sag(A, 'auf'); await sag(B, 'auf'); await sag(A, 'sitz', { id: 't2', p: 99 }); ok(!!A.tisch.plaetze[0]?.ich, 'Unsinn als Stuhl: der erste freie'); await sag(A, 'stand'); const m = A.stand.m;
  for (const e of [1, 1001, 2.5, -4, NaN, '9e9']) { await sag(A, 'setz', { e }); ok(!!A.nein, 'Einsatz ' + e + ' abgelehnt'); } await sag(A, 'setz', { e: 7 }); while (A.tisch.phase === 'spiel') await sag(A, 'halt'); await sag(A, 'stand'); ok(Number.isInteger(A.stand.m) && A.stand.m >= m - 7 && A.stand.m <= m + 10, 'ungerader Einsatz gespielt, Markenstand bleibt ganz'); await sag(A, 'auf'); vor(9000); for (const c of [A, B, G]) await sag(c, 'sitz', { id: 't1' }); }

console.log('Zeit und Aufstehen');
await sag(G, 'auf'); await sag(A, 'setz', { e: 10 }); ok(A.tisch.phase === 'setzen' && A.tisch.rest > 0, 'der Tisch wartet auf die anderen'); vor(12100); ok(A.tisch.phase !== 'setzen', 'nach 12 Sekunden geht es ohne sie los');
vor(60000); ok(A.tisch.phase === 'setzen', 'wer nicht zieht, hält nach der Bedenkzeit; der Tisch wird wieder frei');
await sag(A, 'stand'); { const m = A.stand.m; await sag(A, 'setz', { e: 10 }); await sag(A, 'auf'); await sag(A, 'stand'); ok(A.stand.m === m, 'vor dem Austeilen aufgestanden: Einsatz zurück'); }
await sag(B, 'auf'); { let geprueft = false; for (let r = 0; r < 20 && !geprueft; r++) { await sag(A, 'sitz', { id: 't2' }); await sag(A, 'stand'); const m = A.stand.m; await sag(A, 'setz', { e: 10 }); if (A.tisch.phase === 'spiel') { K.weg(A); await ruhe(); const k = await K.kontoVon(A); ok(k.offen === 0 && [m - 10, m, m + 10].includes(k.m), 'mitten in der Runde getrennt: Blatt zu Ende gespielt, nichts bleibt offen'); geprueft = true; } vor(6000); } if (!geprueft) ok(false, 'keine laufende Runde gefunden'); }

console.log('Preisschalter und Speicher');
await sag(A, 'kauf', { n: 600 });
{ const p = PREISE[0], m = A.stand.m; await sag(A, 'preis', { id: p.id }); ok(A.stand.st.includes(p.id) && A.stand.m === m - p.p, `${p.n} eingetauscht`); await sag(A, 'preis', { id: p.id }); ok(!!A.nein && A.stand.m === m - p.p, 'zweites Mal abgelehnt'); await sag(A, 'preis', { id: '__proto__' }); await sag(A, 'preis', { id: 'constructor' }); ok(A.stand.m === m - p.p, 'unbekannte Stücke abgelehnt'); }
await sag(G, 'preis', { id: PREISE[0].id }); ok(!!G.nein, 'Gast bekommt kein Schaustück');
await ruhe(); { const m = A.stand.m, st = A.stand.st.join(); K = neu(); await sag(A, 'stand'); ok(A.stand.m === m && A.stand.st.join() === st, 'nach einem Neustart des Servers ist alles noch da'); }
{ let r = 0; for (; r < 20; r++) { await sag(A, 'sitz', { id: 't1' }); await sag(A, 'stand'); const m = A.stand.m; await sag(A, 'setz', { e: 20 }); if (A.tisch.phase === 'spiel') { await ruhe(); K = neu(); await sag(A, 'stand'); ok(A.stand.m === m, 'Neustart mitten in der Runde: Einsatz zurück'); break; } vor(6000); } if (r === 20) ok(false, 'keine laufende Runde gefunden'); }

console.log('Roulette');
{ K = neu(); const C = pilot('Cleo'), D = pilot('Dan'), Z = pilot('Zuschauer'); for (const c of [C, D]) await sag(c, 'kauf', { n: 1000 });
  await sag(Z, 'schau', { an: true }); ok(Z.ro?.phase === 'setzen' && Z.ro.plaetze.length === 0, 'der Kessel läuft, sobald jemand zusieht'); ok(Z.a3?.phase === 'wahl', 'der Zuschauer sieht auch Tisch A3');
  await sag(C, 'rsetz', { f: 'rot', n: 10 }); ok(!!C.nein && C.stand.m === 1000, 'ohne Platz am Tisch: abgelehnt');
  await sag(C, 'sitz', { id: 'r1' }); await sag(D, 'sitz', { id: 'r1' });
  await sag(C, 'rsetz', { f: 'rot', n: 10 }); await sag(C, 'rsetz', { f: 'n17', n: 5 }); await sag(C, 'rsetz', { f: 'e1-2-4-5', n: 1 }); await sag(D, 'rsetz', { f: 'schwarz', n: 100 });
  for (const f of ['n37', '__proto__', 'constructor', 's1-5', '']) await sag(C, 'rsetz', { f, n: 5 }); await sag(C, 'rsetz', { f: 'rot', n: 3 }); await sag(C, 'rsetz', { f: 'rot', n: -5 }); ok(C.stand.m === 984, 'falsche Felder und Beträge abgelehnt');
  await sag(C, 'rzurueck'); ok(C.stand.m === 985, 'letzte Marke zurückgenommen'); await sag(C, 'rsetz', { f: 'd1', n: 50 }); await sag(C, 'rweg'); ok(C.stand.m === 1000 && C.ro.plaetze.find(p => p.ich).e === 0, 'alles vom Tisch genommen');
  await sag(C, 'rsetz', { f: 'rot', n: 10 }); await sag(C, 'rsetz', { f: 'n17', n: 5 }); await sag(C, 'rsetz', { f: 'e16-17-19-20', n: 1 }); vor(300);
  ok(Z.ro.plaetze.length === 2 && Z.ro.plaetze.find(p => p.n === 'Dan').f.schwarz === 100 && D.ro.plaetze.find(p => p.n === 'Cleo').f.rot === 10, 'alle sehen die Marken der anderen');
  naechste = [17]; vor(40000); ok(C.ro.phase === 'rollt' && D.ro.zahl === 17 && Z.ro.zahl === 17, 'nach 40 Sekunden rollt für alle dieselbe Kugel'); const m0 = C.stand.m; await sag(C, 'rsetz', { f: 'rot', n: 10 }); await sag(C, 'rweg'); ok(!!C.nein && C.stand.m === m0, 'während die Kugel rollt, geht nichts mehr');
  vor(11000); ok(C.ro.phase === 'ende' && C.stand.m === 984 + 180 + 9 && D.stand.m === 1100, 'die 17 (schwarz): Zahl 36-fach, Ecke 9-fach, Schwarz doppelt, Rot verloren'); vor(7000); ok(C.ro.phase === 'setzen' && C.ro.plaetze.every(p => !p.e), 'danach ist der Tisch wieder leer');
  await sag(C, 'rnoch'); ok(C.ro.plaetze.find(p => p.ich).e === 16, 'dieselben Felder noch einmal'); await sag(D, 'rfertig'); ok(C.ro.phase === 'setzen', 'einer fertig: es wird noch gewartet'); naechste = [0]; await sag(C, 'rfertig'); ok(C.ro.phase === 'rollt', 'alle fertig: die Kugel rollt sofort'); const m1 = C.stand.m;
  await sag(C, 'auf'); vor(11000); ok(C.stand.m === m1 && D.ro.verlauf[0] === 0 && D.ro.verlauf[1] === 17, 'aufgestanden: Der Einsatz wird trotzdem abgerechnet, die Null gewinnt gegen Farben'); vor(7000); ok(D.ro.plaetze.length === 1, 'sein Platz ist danach frei');
  await sag(C, 'sitz', { id: 'r1' }); await sag(C, 'rsetz', { f: 'rot', n: 100 }); const m2 = C.stand.m; await ruhe(); K = neu(); await sag(C, 'stand'); ok(C.stand.m === m2 + 100, 'Neustart des Servers mit Marken auf dem Tisch: Einsatz zurück');
  for (const c of [C, D, Z]) c.da = c === C; await sag(C, 'schau', { an: true }); await sag(C, 'schau', { an: false }); vor(200000); ok(wecker.length === 0, 'niemand mehr da: Der Kessel steht still');
  let falsch = 0; for (const [f, z] of Object.entries(RO_FELDER)) { let g = 0; for (let i = 0; i < 37; i++) g += roAuszahlung({ [f]: 1 }, i); if (g !== 36 || new Set(z).size !== z.length) falsch++; } ok(!falsch && Object.keys(RO_FELDER).length === 37 + 6 + 6 + 3 + 24 + 33 + 22, 'alle Felder zahlen über alle 37 Zahlen genau 36 zurück'); }

console.log('1024 am Tisch A3');
{ K = neu(); const C = pilot('Cleo3'), D = pilot('Dan3'), Gg = pilot('Gast3', null); for (const c of [C, D]) await sag(c, 'kauf', { n: 1000 });
  await sag(C, 'sitz', { id: 'a3' }); await sag(C, 'a3setz', { e: 10 }); const ich = c => c.a3.plaetze.find(p => p.ich);
  naechste = Array(A3_STUFEN).fill(1); for (let i = 0; i < A3_STUFEN; i++) { await sag(C, 'a3wahl', { s: '3' }); if (C.a3.phase !== 'wurf') break; vor(3400 + 1700); }
  ok(C.stand.m === 990 + 10240 && ich(C).e === 0 && ich(C).art === 'voll', 'zehn Treffer: 1024-mal der Einsatz'); ok(C.a3.blatt[0]?.n === 'Cleo3' && C.a3.blatt[0].s === 10, 'der Name steht auf dem Blatt');
  await sag(D, 'sitz', { id: 'a3' }); await sag(Gg, 'sitz', { id: 'a3' }); await sag(C, 'a3setz', { e: 100 }); await sag(D, 'a3setz', { e: 1 }); await sag(C, 'a3wahl', { s: 'A' }); ok(C.a3.phase === 'wahl' && C.a3.rest > 0, 'die Münze wartet auf den zweiten');
  naechste = [0]; vor(12100); ok(D.a3.phase === 'wurf' && D.a3.seite === 'A', 'nach 12 Sekunden fliegt sie'); await sag(C, 'a3raus'); ok(ich(C).e === 100, 'im Flug kann niemand mehr aussteigen'); vor(5200); ok(ich(C).stufe === 1 && ich(D).stufe === 0 && ich(D).e === 1, 'Treffer verdoppelt, wer nicht gewählt hat, behält seinen Stand');
  const v = C.stand.m; await sag(C, 'a3raus'); ok(C.stand.m === v + 200, 'ausgestiegen: doppelter Einsatz'); const d = D.stand.m; await sag(D, 'a3raus'); ok(D.stand.m === d + 1, 'ohne Wurf ausgestiegen: Einsatz zurück');
  await sag(C, 'a3setz', { e: 100 }); naechste = [1, 0]; await sag(C, 'a3wahl', { s: '3' }); vor(5200); const w = C.stand.m; await sag(C, 'a3wahl', { s: '3' }); vor(5200); await sag(C, 'stand'); ok(C.stand.m === w && ich(C).e === 0, 'falsch geraten: Einsatz weg');
  await sag(C, 'a3setz', { e: 100 }); naechste = [1]; await sag(C, 'a3wahl', { s: '3' }); const u = C.stand.m; await sag(C, 'auf'); vor(5200); ok(C.stand.m === u + 200, 'im Flug gegangen: Der Treffer wird ausgezahlt');
  await sag(C, 'sitz', { id: 'a3' }); await sag(C, 'a3setz', { e: 100 }); naechste = [1]; await sag(C, 'a3wahl', { s: '3' }); vor(5200); const x = C.stand.m; await ruhe(); K = neu(); await sag(C, 'stand'); ok(C.stand.m === x + 200, 'Neustart mitten auf der Leiter: der erreichte Stand kommt zurück'); await sag(C, 'schau', { an: true }); await ruhe(); ok(C.a3.blatt[0]?.n === 'Cleo3', 'das Blatt übersteht den Neustart'); }
console.log(fehler ? `${fehler} von ${n} Prüfungen falsch` : `alle ${n} Prüfungen in Ordnung`); process.exit(fehler ? 1 : 0);
