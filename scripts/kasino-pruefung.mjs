// Ablaufprüfung für das Spieldeck der „Feierabend“ (docs/kasino.md): spielt server/kasino.mjs mit gestellter Uhr und einem Speicher im Hauptspeicher.
//   node scripts/kasino-pruefung.mjs
// Prüft, was die Quoten-Nachrechnung nicht sieht: Tageslimit, mehrere am Tisch, Gast neben Konto, Aufstehen mitten in der Runde, Neustart des Servers,
// verdeckte Karte des Gebers, ungültige Wünsche. Der Weg über das Netz (server/server.mjs) wird hier nicht geprüft.
import crypto from 'node:crypto';
import { kasino } from '../server/kasino.mjs';
import { TAGESLIMIT, MARKE_CR, UEBUNG, PREISE } from '../server/kasinoRegeln.mjs';

let uhr = Date.UTC(2026, 11, 24, 20, 0, 0), wecker = [], fehler = 0, n = 0;
const DB = new Map(), ok = (b, s) => { n++; if (!b) { fehler++; console.log('  FALSCH: ' + s); } else console.log('  stimmt: ' + s); };
const neu = () => { wecker = []; return kasino({ zufall: k => crypto.randomInt(k), konto: c => c.konto, name: c => c.name, hier: c => c.da, laden: async k => structuredClone(DB.get(k)), speichern: async (k, r) => { DB.set(k, structuredClone(r)); },
  senden: (c, m) => { m = JSON.parse(JSON.stringify(m)); c.post.push(m); if (m.a === 'stand') c.stand = m; if (m.a === 'tisch') c.tisch = m; if (m.a === 'nein') c.nein = m.warum; if (m.a === 'auto') c.zug = m; },
  jetzt: () => uhr, spaeter: (ms, fn) => { const w = { t: uhr + ms, fn }; wecker.push(w); return () => { wecker = wecker.filter(x => x !== w); }; } }); };
const vor = ms => { const ziel = uhr + ms; for (;;) { const w = wecker.filter(x => x.t <= ziel).sort((a, b) => a.t - b.t)[0]; if (!w) break; uhr = w.t; wecker = wecker.filter(x => x !== w); w.fn(); } uhr = ziel; };
const pilot = (name, konto = name) => ({ name, konto, da: true, post: [], stand: null, tisch: null, nein: '', zug: null });
let K = neu(); const sag = (c, a, x = {}) => { c.nein = ''; return K.nachricht(c, { a, ...x }); };
const ruhe = () => new Promise(r => setImmediate(() => setImmediate(r)));

console.log('Kasse');
const A = pilot('Ada'), B = pilot('Bo'), G = pilot('Gast', null);
await sag(A, 'kauf', { n: 150 }); ok(A.stand.m === 150 && A.stand.cr === 150 * MARKE_CR, '150 Marken gekauft, Credits vermerkt');
await sag(A, 'kauf', { n: 100 }); ok(A.stand.m === 150 && !!A.nein, 'über dem Tageslimit abgelehnt');
await Promise.all([sag(A, 'kauf', { n: 50 }), sag(A, 'kauf', { n: 50 })]); ok(A.stand.m === TAGESLIMIT, 'zwei Käufe gleichzeitig: Limit hält');
for (const x of [-5, 0, 1e9, NaN, '7e3', null]) await sag(A, 'kauf', { n: x }); ok(A.stand.m === TAGESLIMIT, 'unsinnige Mengen abgelehnt');
uhr = Date.UTC(2026, 11, 24, 22, 59, 0); await sag(A, 'kauf', { n: 10 }); ok(!!A.nein, 'eine Minute vor Mitternacht deutscher Zeit: noch zu');
uhr = Date.UTC(2026, 11, 24, 23, 1, 0); await sag(A, 'kauf', { n: 200 }); ok(A.stand.m === 2 * TAGESLIMIT, 'eine Minute danach: neuer Tag');
await sag(G, 'kauf', { n: 10 }); ok(!!G.nein, 'Gast bekommt keine echten Marken'); await sag(G, 'stand'); ok(G.stand.uebung && G.stand.m === UEBUNG, 'Gast hat Übungsmarken');
await sag(B, 'kauf', { n: 200 });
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
  runden++; vor(4600);
}
ok(runden > 20 && summeOk, `${runden} Runden: jeder Markenstand stimmt mit dem Ergebnis überein`); ok(verdeckt, 'zweite Karte des Gebers bleibt bis zum Schluss verdeckt'); ok(fremd, 'niemand kann für einen anderen ziehen');

console.log('Zeit und Aufstehen');
await sag(G, 'auf'); await sag(A, 'setz', { e: 10 }); ok(A.tisch.phase === 'setzen' && A.tisch.rest > 0, 'der Tisch wartet auf die anderen'); vor(12100); ok(A.tisch.phase !== 'setzen', 'nach 12 Sekunden geht es ohne sie los');
vor(60000); ok(A.tisch.phase === 'setzen', 'wer nicht zieht, hält nach der Bedenkzeit; der Tisch wird wieder frei');
await sag(A, 'stand'); { const m = A.stand.m; await sag(A, 'setz', { e: 10 }); await sag(A, 'auf'); await sag(A, 'stand'); ok(A.stand.m === m, 'vor dem Austeilen aufgestanden: Einsatz zurück'); }
await sag(B, 'auf'); { let geprueft = false; for (let r = 0; r < 20 && !geprueft; r++) { await sag(A, 'sitz', { id: 't2' }); await sag(A, 'stand'); const m = A.stand.m; await sag(A, 'setz', { e: 10 }); if (A.tisch.phase === 'spiel') { K.weg(A); await ruhe(); const k = await K.kontoVon(A); ok(k.offen === 0 && [m - 10, m, m + 10].includes(k.m), 'mitten in der Runde getrennt: Blatt zu Ende gespielt, nichts bleibt offen'); geprueft = true; } vor(6000); } if (!geprueft) ok(false, 'keine laufende Runde gefunden'); }

console.log('Preisschalter und Speicher');
for (let d = 0; d < 3; d++) { uhr += 864e5; await sag(A, 'kauf', { n: 200 }); }
{ const p = PREISE[0], m = A.stand.m; await sag(A, 'preis', { id: p.id }); ok(A.stand.st.includes(p.id) && A.stand.m === m - p.p, `${p.n} eingetauscht`); await sag(A, 'preis', { id: p.id }); ok(!!A.nein && A.stand.m === m - p.p, 'zweites Mal abgelehnt'); await sag(A, 'preis', { id: '__proto__' }); await sag(A, 'preis', { id: 'constructor' }); ok(A.stand.m === m - p.p, 'unbekannte Stücke abgelehnt'); }
await sag(G, 'preis', { id: PREISE[0].id }); ok(!!G.nein, 'Gast bekommt kein Schaustück');
await ruhe(); { const m = A.stand.m, st = A.stand.st.join(); K = neu(); await sag(A, 'stand'); ok(A.stand.m === m && A.stand.st.join() === st, 'nach einem Neustart des Servers ist alles noch da'); }
{ let r = 0; for (; r < 20; r++) { await sag(A, 'sitz', { id: 't1' }); await sag(A, 'stand'); const m = A.stand.m; await sag(A, 'setz', { e: 20 }); if (A.tisch.phase === 'spiel') { await ruhe(); K = neu(); await sag(A, 'stand'); ok(A.stand.m === m, 'Neustart mitten in der Runde: Einsatz zurück'); break; } vor(6000); } if (r === 20) ok(false, 'keine laufende Runde gefunden'); }
console.log(fehler ? `${fehler} von ${n} Prüfungen falsch` : `alle ${n} Prüfungen in Ordnung`); process.exit(fehler ? 1 : 0);
