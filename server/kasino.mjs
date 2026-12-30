// =====================================================================================
// Spieldeck der „Feierabend“: Kasse, Automat, Siebzehn und Vier, Preisschalter (docs/kasino.md)
// Hier fallen alle Entscheidungen: Zufall, Karten, Einsätze, Markenstand. Der Browser zeigt nur an und schickt Wünsche.
// Das Modul kennt weder WebSocket noch Datenbank; server.mjs reicht beides herein. Dadurch läuft dieselbe Datei auch im Browser für das
// Übungsspiel ohne Verbindung (src/game/kasino.ts) und in der Nachrechnung der Quoten (scripts/kasino-quoten.mjs).
//
// Konto (eigener Eintrag im Speicher, getrennt vom Spielstand, damit ein Speichern des Browsers ihn nie überschreibt):
//   { m: Marken, cr: alle je dafür fälligen Credits (Käufe minus Rückgaben, kann unter null gehen), offen: Einsatz auf dem Tisch,
//     st: { Schaustück: Zeitpunkt }, z: { n: Spiele, e: Einsätze, g: Auszahlungen } }
// Übung: Piloten ohne Konto bekommen Übungsmarken, die nur für diese Verbindung gelten; Kasse und Preisschalter bleiben für sie zu.
// =====================================================================================
import { grosseTische } from './kasinoTische.mjs';
import { ORT, MARKE_CR, KAUF_MAX, UEBUNG, AUTO_EINSATZ, AUTO_PAUSE, autoZug, TISCH_MIN, TISCH_MAX, PLAETZE, neuerSchuh, wert, istSiebzehnVier, geberZieht, auszahlung, PREIS } from './kasinoRegeln.mjs';

export const TISCHE = ['t1', 't2', 't3'];
const WARTEN = 12000;      // so lange wartet der Tisch nach dem ersten Einsatz auf die anderen
const BEDENK = 25000;      // Bedenkzeit je Zug, danach „Halten“
const SCHLUSS = 8000;      // so lange liegen die Karten nach der Abrechnung

const leer = () => ({ m: 0, cr: 0, offen: 0, st: {}, z: { n: 0, e: 0, g: 0 } });

/**
 * o.zufall(n)            ganze Zahl 0 … n − 1
 * o.senden(c, m)         Nachricht an einen Piloten
 * o.konto(c)             Schlüssel des Kontos oder null (Gast)
 * o.name(c)              Pilotenname
 * o.hier(c)              ist der Pilot an der „Feierabend“ angedockt?
 * o.laden(k)/speichern(k, rec)   Speicher (Versprechen)
 * o.jetzt() / o.spaeter(ms, fn)  Uhr und Wecker (für die Nachrechnung austauschbar)
 */
export function kasino(o) {
  const jetzt = o.jetzt || Date.now, spaeter = o.spaeter || ((ms, fn) => { const t = setTimeout(fn, ms); return () => clearTimeout(t); });
  const konten = new Map();      // Schlüssel → { k, schreibt, nochmal }
  const gaeste = new WeakMap();  // Pilot → Übungskonto
  const letzter = new WeakMap(); // Pilot → Zeit des letzten Walzenzugs

  // ---------- Konten ----------
  async function kontoVon(c) {
    const key = o.konto(c);
    if (!key) {
      let g = gaeste.get(c);
      if (!g) gaeste.set(c, (g = Object.assign(leer(), { m: UEBUNG, uebung: true })));
      return g;
    }
    let e = konten.get(key);
    if (!e) {
      e = { k: null, schreibt: false, nochmal: false, p: null };
      e.p = Promise.resolve(o.laden(key)).then(r => {
        const k = Object.assign(leer(), r || {}); k.st = { ...(k.st || {}) }; k.z = { n: 0, e: 0, g: 0, ...(k.z || {}) };
        if (k.offen > 0) { k.m += k.offen; k.offen = 0; }      // Server mitten in einer Runde neu gestartet: Einsatz zurück
        Object.defineProperty(k, 'key', { value: key });
        e.k = k; return k;
      });
      e.p.catch(() => konten.delete(key));      // Speicher gerade nicht erreichbar: beim nächsten Mal neu versuchen
      konten.set(key, e);
    }
    return e.k || e.p;
  }
  function sichern(k) {      // je Konto immer nur ein Schreibvorgang zur Zeit, der letzte Stand gewinnt
    if (k.uebung) return;
    const e = konten.get(k.key); if (!e) return;
    if (e.schreibt) { e.nochmal = true; return; }
    e.schreibt = true;
    Promise.resolve(o.speichern(k.key, JSON.parse(JSON.stringify(k)))).catch(x => console.error('Spieldeck: Konto nicht gespeichert:', x && x.message)).then(() => {
      e.schreibt = false; if (e.nochmal) { e.nochmal = false; sichern(k); }
    });
  }
  const standVon = k => ({ m: k.m, cr: k.cr, uebung: !!k.uebung, st: Object.keys(k.st), z: k.z });
  const stand = (c, k, mehr) => o.senden(c, { t: 'ka', a: 'stand', ...standVon(k), ...mehr });
  const nein = (c, warum) => o.senden(c, { t: 'ka', a: 'nein', warum });

  const gross = grosseTische({ o, jetzt, spaeter, sichern, stand, nein });      // Roulette und Tisch A3

  // ---------- Tische ----------
  const tische = new Map(TISCHE.map(id => [id, { id, phase: 'setzen', bis: 0, geber: [], zu: true, dran: -1, plaetze: Array(PLAETZE).fill(null), zieh: null, weck: null, runde: 0 }]));
  const sitzVon = c => { for (const T of tische.values()) { const i = T.plaetze.findIndex(s => s && s.c === c && !s.weg); if (i >= 0) return { T, i, s: T.plaetze[i] }; } return null; };
  const wecken = (T, ms, fn) => { T.weck?.(); T.bis = jetzt() + ms; T.weck = spaeter(ms, () => { T.weck = null; fn(); }); };
  const ruhe = T => { T.weck?.(); T.weck = null; T.bis = 0; };
  function bild(T, c) {
    const g = T.geber.length && T.zu ? [T.geber[0], '?'] : T.geber;
    return { t: 'ka', a: 'tisch', id: T.id, phase: T.phase, runde: T.runde, rest: T.bis ? Math.max(0, T.bis - jetzt()) : 0, dran: T.dran, geber: g, gw: T.geber.length ? wert(T.zu ? [T.geber[0]] : T.geber).n : 0,
      plaetze: T.plaetze.map(s => s && { n: s.name, u: !!s.k.uebung, ich: s.c === c, e: s.e, h: s.hand, w: s.hand.length ? wert(s.hand).n : 0, weich: s.hand.length ? wert(s.hand).weich : false, st: s.st, art: s.art, zahl: s.zahl, weg: !!s.weg }) };
  }
  const zeigen = T => { for (const s of T.plaetze) if (s && !s.weg) o.senden(s.c, bild(T, s.c)); };
  const imSpiel = T => T.plaetze.filter(s => s && s.e > 0);

  function geben(T) {
    ruhe(T); T.runde++; T.zieh = neuerSchuh(o.zufall); T.zu = true; T.phase = 'spiel'; T.dran = -1;
    const S = imSpiel(T);
    for (const s of S) { s.hand = [T.zieh()]; s.st = 'wartet'; }
    T.geber = [T.zieh()];
    for (const s of S) { s.hand.push(T.zieh()); if (istSiebzehnVier(s.hand)) s.st = 'fertig'; }
    T.geber.push(T.zieh());
    if (istSiebzehnVier(T.geber)) return abrechnen(T);      // Der Geber sieht sofort nach: niemand verdoppelt gegen ein fertiges Blatt
    weiter(T);
  }
  function weiter(T) {
    const i = T.plaetze.findIndex(s => s && s.e > 0 && s.st === 'wartet');
    if (i < 0) return abrechnen(T);
    T.dran = i;
    if (T.plaetze[i].weg) return halten(T);
    wecken(T, BEDENK, () => halten(T)); zeigen(T);
  }
  function halten(T) { T.plaetze[T.dran].st = 'fertig'; weiter(T); }
  function ziehen(T) {
    const s = T.plaetze[T.dran]; s.hand.push(T.zieh());
    if (wert(s.hand).n >= 21) { s.st = 'fertig'; return weiter(T); }
    wecken(T, BEDENK, () => halten(T)); zeigen(T);
  }
  function verdoppeln(T) {
    const s = T.plaetze[T.dran];
    if (s.hand.length !== 2) return nein(s.c, 'Verdoppeln geht nur mit den ersten zwei Karten.');
    if (s.k.m < s.e) return nein(s.c, 'Dafür reichen deine Marken nicht.');
    s.k.m -= s.e; s.k.offen += s.e; s.e *= 2; s.doppelt = true; sichern(s.k);
    s.hand.push(T.zieh()); s.st = 'fertig'; stand(s.c, s.k); weiter(T);
  }
  function abrechnen(T) {
    T.dran = -1; T.zu = false; const S = imSpiel(T);
    // Karten zieht der Geber nur, wenn noch jemand gegen ihn steht
    if (S.some(s => wert(s.hand).n <= 21 && !(istSiebzehnVier(s.hand) && !s.doppelt))) while (geberZieht(T.geber)) T.geber.push(T.zieh());
    T.phase = 'ende';
    for (const s of S) {
      const r = auszahlung(s.hand, T.geber, s.e, s.doppelt);
      s.zahl = r.zahl; s.art = r.art; s.k.m += r.zahl; s.k.offen -= s.e; s.k.z.n++; s.k.z.e += s.e; s.k.z.g += r.zahl; sichern(s.k);
    }
    wecken(T, SCHLUSS, () => raeumen(T)); zeigen(T);
    for (const s of S) if (!s.weg) stand(s.c, s.k);
  }
  function raeumen(T) {
    ruhe(T); T.phase = 'setzen'; T.geber = []; T.zu = true; T.zieh = null;
    T.plaetze = T.plaetze.map(s => (s && !s.weg ? Object.assign(s, { e: 0, hand: [], st: 'frei', art: '', zahl: 0, doppelt: false }) : null));
    zeigen(T);
  }
  function setzen(c, k, e) {
    const q = sitzVon(c); if (!q) return nein(c, 'Setz dich zuerst an einen Tisch.');
    const { T, s } = q;
    if (T.phase === 'ende') {      // allein am Tisch darf man die Pause abkürzen, sonst sollen alle das Ergebnis sehen
      if (T.plaetze.some(p => p && p.c !== c && !p.weg)) return nein(c, 'Gleich kommt die nächste Runde.');
      raeumen(T);
    }
    if (T.phase !== 'setzen') return nein(c, 'Die Runde läuft schon. Du bist bei der nächsten dabei.');
    if (s.e) return nein(c, 'Dein Einsatz liegt schon.');
    if (!(Number.isInteger(e) && e >= TISCH_MIN && e <= TISCH_MAX)) return nein(c, `Der Einsatz geht von ${TISCH_MIN} bis ${TISCH_MAX} Marken.`);
    if (k.m < e) return nein(c, 'Dafür reichen deine Marken nicht.');
    k.m -= e; k.offen += e; s.k = k; s.e = e; s.st = 'gesetzt'; sichern(k); stand(c, k);
    if (T.plaetze.every(p => !p || p.e > 0)) geben(T);
    else { if (!T.weck) wecken(T, WARTEN, () => geben(T)); zeigen(T); }
  }
  function aufstehen(c, still) {
    const q = sitzVon(c); if (!q) return;
    const { T, i, s } = q;
    if (T.phase === 'setzen' && s.e) { s.k.m += s.e; s.k.offen -= s.e; s.e = 0; sichern(s.k); if (!still) stand(c, s.k); }      // noch keine Karte gefallen: Einsatz zurück
    if (s.e && T.phase === 'spiel') {      // mitten in der Runde: Das Blatt spielt mit „Halten“ zu Ende, ein Gewinn wird gutgeschrieben
      s.weg = true;
      if (T.dran === i) halten(T); else zeigen(T);
    } else {
      T.plaetze[i] = null;
      if (T.phase === 'setzen') { if (!imSpiel(T).length) ruhe(T); else if (T.plaetze.every(p => !p || p.e > 0)) return geben(T); }
      zeigen(T);
    }
  }

  // ---------- Nachrichten ----------
  async function nachricht(c, m) {
    if (m.a === 'auf') { aufstehen(c); gross.aufstehen(c); return; }
    if (m.a === 'schau') { if (!m.an || o.hier(c)) gross.schauen(c, !!m.an); return; }      // auf dem Deck: Kugel und Münze sehen alle
    if (!o.hier(c)) return nein(c, 'Das Spieldeck ist an Bord der „Feierabend“.');
    const k = await kontoVon(c);
    if (!o.hier(c)) return;      // während der Speicher lud, abgelegt oder getrennt
    if (m.a === 'stand') return stand(c, k);
    if (m.a === 'kauf') {
      const n = Math.floor(+m.n);
      if (k.uebung) return nein(c, 'Marken gibt es nur mit Pilotenkonto. Übungsmarken kosten nichts.');
      if (!(n >= 1 && n <= KAUF_MAX)) return nein(c, 'Diese Menge gibt es nicht.');
      k.m += n; k.cr += n * MARKE_CR; sichern(k);
      return stand(c, k, { gekauft: n });
    }
    if (m.a === 'zurueck') {      // Marken gegen Credits, gleicher Kurs. Die Credits bucht der Browser, wie beim Kauf: cr sinkt, der Spielstand gleicht sich an
      const n = Math.floor(+m.n);
      if (k.uebung) return nein(c, 'Übungsmarken sind nichts wert. Zurückgeben kannst du nur echte.');
      if (!(n >= 1 && n <= k.m)) return nein(c, 'So viele Marken hast du nicht.');
      k.m -= n; k.cr -= n * MARKE_CR; sichern(k);
      return stand(c, k, { zurueck: n });
    }
    if (m.a === 'frisch') {      // neue Übungsmarken, so oft man will
      if (k.uebung && !k.offen) k.m = Math.max(k.m, UEBUNG);
      return stand(c, k);
    }
    if (m.a === 'auto') {
      const e = +m.e, t = jetzt();
      if (!AUTO_EINSATZ.includes(e)) return nein(c, 'Diesen Einsatz gibt es hier nicht.');
      if (t - (letzter.get(c) || -1e9) < AUTO_PAUSE - 150) return;
      if (k.m < e) return nein(c, 'Dafür reichen deine Marken nicht.');
      letzter.set(c, t);
      const z = autoZug(o.zufall), zahl = z.wert * e;
      k.m += zahl - e; k.z.n++; k.z.e += e; k.z.g += zahl; sichern(k);
      return o.senden(c, { t: 'ka', a: 'auto', felder: z.felder, wert: z.wert, e, zahl, m: k.m });
    }
    if (gross.nachricht(c, k, m)) return;
    if (m.a === 'sitz') {
      if (m.id === 'r1' || m.id === 'a3') { if (sitzVon(c)) aufstehen(c); if (gross.sitztAn(c) && gross.sitztAn(c) !== m.id) gross.aufstehen(c); gross.sitzen(c, k, m.id); return; }
      if (gross.sitztAn(c)) gross.aufstehen(c);
      const T = tische.get(m.id); if (!T) return;
      const q = sitzVon(c); if (q && q.T === T) return o.senden(c, bild(T, c));
      if (q) aufstehen(c);
      const w = Number.isInteger(m.p) && m.p >= 0 && m.p < PLAETZE ? m.p : -1, frei = T.plaetze.flatMap((s, j) => (s ? [] : [j])), i = w < 0 ? frei[0] ?? -1 : frei.sort((a, b) => Math.abs(a - w) - Math.abs(b - w))[0] ?? -1;      // gewünschter Stuhl, sonst der nächste freie
      if (i < 0) return nein(c, 'An diesem Tisch ist kein Platz frei.');
      T.plaetze[i] = { c, k, name: o.name(c), e: 0, hand: [], st: 'frei', art: '', zahl: 0, doppelt: false, weg: false };
      return zeigen(T);
    }
    if (m.a === 'setz') return setzen(c, k, +m.e);
    if (m.a === 'karte' || m.a === 'halt' || m.a === 'doppelt') {
      const q = sitzVon(c); if (!q || q.T.phase !== 'spiel' || q.T.dran !== q.i) return;
      return m.a === 'karte' ? ziehen(q.T) : m.a === 'halt' ? halten(q.T) : verdoppeln(q.T);
    }
    if (m.a === 'preis') {
      const p = Object.hasOwn(PREIS, m.id) ? PREIS[m.id] : null; if (!p) return;
      if (k.uebung) return nein(c, 'Schaustücke gibt es nur für echte Marken. Dafür brauchst du ein Pilotenkonto.');
      if (k.st[p.id]) return nein(c, 'Das hast du schon.');
      if (k.m < p.p) return nein(c, `Dafür fehlen dir noch ${p.p - k.m} Marken.`);
      k.m -= p.p; k.st[p.id] = jetzt(); sichern(k);
      return stand(c, k, { neu: p.id });
    }
  }
  return { nachricht, weg: c => { aufstehen(c, true); gross.weg(c); }, ort: ORT, tische, kontoVon };
}
