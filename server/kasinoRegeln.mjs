// =====================================================================================
// Spieldeck der „Feierabend“: die Spielregeln als reine Rechnung (docs/kasino.md)
// Ohne Netz, ohne Zeit, ohne Speicher. Der Zufall kommt immer von außen: zufall(n) gibt eine ganze Zahl von 0 bis n − 1.
// Dieselbe Datei benutzen der Server (kasino.mjs), das Spiel für die Regeltafeln und das Übungsspiel (src/game/kasino.ts)
// und die Nachrechnung der Quoten (scripts/kasino-quoten.mjs). So steht am Tisch genau das, womit gerechnet wird.
// =====================================================================================

// ---------- Marken ----------
export const ORT = 'feierabend';          // Station, an der gespielt wird
export const MARKE_CR = 5;                // eine Marke kostet 5 Credits; zurück geht es nie
export const TAGESLIMIT = 200;            // so viele Marken gibt die Kasse je Pilot und Tag aus (1.000 Credits)
export const UEBUNG = 200;                // Übungsmarken für Piloten ohne Konto oder ohne Verbindung: ohne Wert, nicht gespeichert

// ---------- Walzenautomat „Schichtglocke“ ----------
// Drei gleiche Walzen mit je 20 Feldern, eine Gewinnlinie. Jedes Feld ist gleich wahrscheinlich; der Server zieht die drei Felder einzeln.
export const SYMBOLE = { G: 'Schichtglocke', K: 'Kristall', Z: 'Zahnrad', E: 'Erz', B: 'Becher', S: 'Schraube' };
export const WALZE = ['S', 'B', 'E', 'S', 'Z', 'B', 'K', 'S', 'E', 'B', 'G', 'S', 'Z', 'E', 'B', 'K', 'S', 'E', 'B', 'Z'];
export const AUTO_EINSATZ = [1, 2, 5, 10];
export const AUTO_PAUSE = 2200;           // kürzeste Zeit zwischen zwei Zügen (ms): so lange laufen die Walzen
export const AUTO_DREI = { G: 300, K: 80, Z: 30, E: 15, B: 8, S: 5 };      // drei gleiche: Vielfaches des Einsatzes
export const AUTO_ZWEI = { S: 2, B: 1 };                                   // genau zwei gleiche an beliebiger Stelle (1 = Einsatz zurück)
export function autoWert(a, b, c) {      // Symbole der Gewinnlinie → Vielfaches des Einsatzes
  if (a === b && b === c) return AUTO_DREI[a];
  for (const s of ['S', 'B']) if ((a === s) + (b === s) + (c === s) === 2) return AUTO_ZWEI[s];
  return 0;
}
export function autoZug(zufall) {
  const f = [zufall(WALZE.length), zufall(WALZE.length), zufall(WALZE.length)];
  return { felder: f, wert: autoWert(WALZE[f[0]], WALZE[f[1]], WALZE[f[2]]) };
}
/** Exakt ausgezählt über alle 20 × 20 × 20 Stellungen */
export function autoQuote() {
  const n = WALZE.length, treffer = {}; let summe = 0, gewinn = 0, zurueck = 0;
  for (const a of WALZE) for (const b of WALZE) for (const c of WALZE) {
    const w = autoWert(a, b, c); summe += w;
    if (w > 1) gewinn++; else if (w === 1) zurueck++;
    if (w) { const k = a === b && b === c ? a + a + a : w === 2 ? 'SS' : 'BB'; treffer[k] = (treffer[k] || 0) + 1; }
  }
  const alle = n * n * n;
  return { alle, quote: summe / alle, gewinn: gewinn / alle, zurueck: zurueck / alle, treffer };
}

// ---------- Siebzehn und Vier ----------
// Sechs Kartenspiele zu 52 Blatt, vor jeder Runde frisch gemischt. Karte = Farbe (K Kreuz, P Pik, H Herz, R Karo) + Rang (2–10, B, D, O, A);
// O steht für König, weil K schon Kreuz ist.
export const SPIELE = 6;
export const RAENGE = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'B', 'D', 'O', 'A'];
export const FARBEN = ['K', 'P', 'H', 'R'];
export const TISCH_EINSATZ = [2, 4, 10, 20];      // gerade Beträge, damit 3 zu 2 immer ganze Marken ergibt
export const PLAETZE = 4;
const SCHUH = Array.from({ length: SPIELE }, () => FARBEN.flatMap(f => RAENGE.map(r => f + r))).flat();
export function neuerSchuh(zufall) {      // gezogen wird ohne Zurücklegen, jede Karte beim Ziehen ausgelost
  const k = SCHUH.slice(); let rest = k.length;
  return () => { const i = zufall(rest), c = k[i]; k[i] = k[--rest]; return c; };
}
export const augen = c => { const r = c.slice(1); return r === 'A' ? 11 : /^[BDO]$/.test(r) ? 10 : +r; };
/** Wert einer Hand: Asse zählen 11, solange es passt, sonst 1. weich: ein Ass zählt noch 11 */
export function wert(hand) {
  let s = 0, asse = 0;
  for (const c of hand) { const a = augen(c); s += a; if (a === 11) asse++; }
  while (s > 21 && asse) { s -= 10; asse--; }
  return { n: s, weich: asse > 0 };
}
export const istSiebzehnVier = hand => hand.length === 2 && wert(hand).n === 21;
export const geberZieht = hand => wert(hand).n < 17;      // Der Geber zieht bis 16 und bleibt ab 17 stehen, auch mit Ass
/** Auszahlung (mit Einsatz) für einen Einsatz e; bei „Verdoppeln“ ist e schon der doppelte Einsatz */
export function auszahlung(hand, geber, e, doppelt = false) {
  const a = wert(hand).n, g = wert(geber).n, na = !doppelt && istSiebzehnVier(hand), ng = istSiebzehnVier(geber);
  if (a > 21) return { zahl: 0, art: 'ueberkauft' };
  if (na && ng) return { zahl: e, art: 'gleich' };
  if (na) return { zahl: e + e * 3 / 2, art: 'siebzehnvier' };
  if (ng) return { zahl: 0, art: 'verloren' };
  if (g > 21 || a > g) return { zahl: 2 * e, art: 'gewonnen' };
  return a === g ? { zahl: e, art: 'gleich' } : { zahl: 0, art: 'verloren' };
}
/** Hausvorteil bei klugem Spiel (Regeltafel am Tisch): nachgerechnet und simuliert mit scripts/kasino-quoten.mjs */
export const TISCH_VORTEIL = 0.0099;
/** dasselbe mit der einfachen Faustregel, die am Tisch steht */
export const FAUST_VORTEIL = 0.012;

// ---------- Schaustücke ----------
// art: lack (Schiffslackierung) · kleid (Kleidung, liegt danach im Spind) · quartier (steht im eigenen Quartier). Jedes Stück gibt es je Pilot einmal.
// Jedes Stück lässt sich auch ganz ohne Spiel holen: Marken kaufen, hingehen, tauschen.
export const PREISE = [
  { id: 'q_marke', art: 'quartier', n: 'Erste Marke', p: 60, d: 'Deine erste Marke vom Spieldeck, in Glas gefasst, mit Leuchtring im Sockel. Steht im Regal deines Quartiers.' },
  { id: 'q_blatt', art: 'quartier', n: 'Gerahmtes Blatt', p: 180, d: 'Ass und König als Leuchtbild im Neonrahmen. Hängt an der Wand deines Quartiers.' },
  { id: 'k_overall', art: 'kleid', n: 'Bordoverall „Feierabend“', p: 260, d: 'Der Overall der Decksmannschaft in dunklem Weinrot. Reine Kleidung, schützt nicht mehr als der einfache Overall.', ding: 'anzug_feierabend' },
  { id: 'q_glocke', art: 'quartier', n: 'Schichtglocke', p: 420, d: 'Die kleine Schwester der Glocke über dem Spieldeck, vergoldet, auf einem leuchtenden Sockel.' },
  { id: 'k_weste', art: 'kleid', n: 'Geberweste', p: 480, d: 'Die schwarze Weste der Leute am Tisch. Nur zum Anziehen, ohne Platten.', ding: 'weste_feierabend' },
  { id: 'l_wein', art: 'lack', n: 'Lack „Salonrot“', p: 800, d: 'Tiefes Weinrot auf Schwarz, Zierflächen in Champagner. Für alle deine Schiffe außer der Krake, im Hangar aufzutragen.', lack: 'Neonpink' },
  { id: 'l_nacht', art: 'lack', n: 'Lack „Nachtschicht“', p: 1200, d: 'Tiefes Nachtblau, fast schwarz, Zierflächen in Kupfer. Für alle deine Schiffe außer der Krake, im Hangar aufzutragen.', lack: 'Nachtblau' },
];
export const PREIS = Object.fromEntries(PREISE.map(p => [p.id, p]));
