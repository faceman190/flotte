import * as THREE from 'three';
import { KA, wunsch, type KTisch } from './kasino';
import { crewDa, crewDinge, crewHalter } from './kasinoCrew';
import { lebenIch } from './kasinoLeben';
import { kasinoTon, kasinoKlang } from '../core/kasinoTon';
import { snd } from '../core/audio';
import { neonFest } from './neon';
import { spiele, melde, ichOrt, abstandSaeule, type Spiel, type Strahl, type Schild } from './kasinoSitz';
import { ichSitz, handLegt, handZeichen, handSpitze } from './ichSitz';
import { karte, kartenGeo, marke, Markenhaufen, MARKE_H, inMarken, schatten, streu } from './kasinoModelle';
import { lage, summe, Vorrat, Schieber } from './kasinoStapel';
import { wert, TISCH_MIN, TISCH_MAX, UEBUNG } from '../../server/kasinoRegeln.mjs';

// =====================================================================================
// Siebzehn und Vier am echten Tisch (kasinoSitz.ts, docs/kasino.md). Der Server meldet jeden Stand auf einmal; auf dem Filz läuft er nach:
// Der Geber wirft Karte für Karte (kasinoAkte.ts meldet jeden Wurf über Dinge.tisch), deckt auf, zahlt aus und räumt ab. Fehlt die Figur
// oder bleibt ein Wurf aus, kommt die Karte nach kurzer Zeit von selbst. Solange noch etwas aussteht, sind die Tasten gesperrt.
// =====================================================================================
const F = 0.9006, V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), klemm = (x: number) => Math.min(1, Math.max(0, x)), weich = (x: number) => { x = klemm(x); return x * x * (3 - 2 * x); };
const ART: Record<string, [string, 'gut' | 'schlecht' | undefined]> = { ueberkauft: ['Überkauft', 'schlecht'], gleich: ['Gleichstand', undefined], siebzehnvier: ['Siebzehn und Vier', 'gut'], verloren: ['Verloren', 'schlecht'], gewonnen: ['Gewonnen', 'gut'] };
const jetzt = () => performance.now() / 1000;
const KG = 1.2;      // Karten auf dem Filz etwas größer als in der Hand des Gebers, damit man sie vom Stuhl aus gut liest
// Plätze an der Rundung (fe_spiel.py spieltisch_): e Mitte des Einsatzkreises, X nach rechts, Y zum Geber
const PLATZ = [0, 1, 2, 3].map(i => { const a = Math.PI + (i + 0.5) * Math.PI / 4; return { x: Math.cos(a) * 0.985, y: 0.35 + Math.sin(a) * 0.985 * 0.92, X: [-Math.sin(a), Math.cos(a)], Y: [-Math.cos(a), -Math.sin(a)], w: a + Math.PI / 2 }; });
const ort = (i: number, u: number, v: number, h = F) => { const p = PLATZ[i]; return V(p.x + p.X[0] * u + p.Y[0] * v, h, -(p.y + p.X[1] * u + p.Y[1] * v)); };
const ABLAGE = V(-0.78, 0.95, -0.22), SCHUH = V(0.757, 0.95, -0.03), BANK = V(-0.06, 0.94, -0.235);

interface Blatt { c: string; o: THREE.Group; m: THREE.Mesh; s: THREE.Object3D; von: THREE.Vector3; nach: THREE.Vector3; r0: number; r1: number; f0: number; f1: number; t: number; d: number; hoch: number; platz: number; weg: boolean }

function kartentisch(id: string): Spiel | null {
  const halter = crewHalter('ka_' + id), dinge = crewDinge('ka_' + id); if (!halter || !dinge) return null;
  const feld = new THREE.Group(); feld.position.set(0, 0, 0.6); halter.add(feld);
  let ich = 2, gesetzt = false, T: KTisch | null = null, runde = -1, phase = '', dran = 0, zeigt = 0, ergebnis = '', ergebnisT = 0, auszahlT = 0, gezeigt = true, zuletzt: number[] = [], letzterWurf = 0, umdreh = 0, wischt = false, schwebt: THREE.Object3D | null = null, zielSaeule = -1, zielKreis = false, sperre = 0, gesagt = '';
  const blaetter: Blatt[] = [], stehen: { platz: number; c: string }[] = [];
  const spiel = { feld, auge: V(0, 1.38, 0), blick: V(0, 0.95, 0), fov: 66, platz: 2 } as Spiel;
  const platzNehmen = (i: number) => { ich = spiel.platz = i; spiel.auge.copy(ort(i, 0.045, -0.565, 1.385)); spiel.blick.copy(ort(i, 0.03, 0.24, 0.93)).lerp(V(0, 1.02, -0.12), 0.5); ichSitz(spiel, ort(i, -0.17, -0.2, 0.925), ort(i, 0.24, -0.2, 0.925)); };
  { const p = ichOrt(feld), d = PLATZ.map((_, i) => ort(i, 0, -0.8, 0).distanceTo(p.setY(0))); platzNehmen(d.indexOf(Math.min(...d))); }

  // ---------- Karten ----------
  const zahlVon = (p: number) => blaetter.filter(b => b.platz === p && !b.weg).length;
  function kartenOrt(p: number, n: number): [THREE.Vector3, number] {
    if (p < 0) return [V(-0.15 + n * 0.084, F + n * 0.0004, 0.014), 0];
    return [ort(p, -0.04 + n * 0.032, 0.142 + n * 0.0145, F + n * 0.0006), PLATZ[p].w];
  }
  function werfen(p: number, c: string, welt: THREE.Vector3 | null) {
    const n = zahlVon(p), [nach, r1] = kartenOrt(p, n), o = new THREE.Group(), m = karte(c), s = schatten(0.078 * KG, 0.104 * KG); o.add(m); o.scale.setScalar(KG); feld.add(o, s);
    const von = welt ? feld.worldToLocal(welt.clone()) : SCHUH.clone(), zu = c === '?';
    blaetter.push({ c, o, m, s, von, nach, r0: r1 + (Math.random() - 0.5) * 1.6, r1: r1 + (streu(p * 7 + n * 3 + runde) - 0.5) * 0.05, f0: Math.PI, f1: zu ? Math.PI : 0, t: 0, d: 0.36, hoch: 0.03, platz: p, weg: false }); letzterWurf = jetzt(); if (!welt) kasinoTon('karte', 0.8); lageKarte(blaetter[blaetter.length - 1]);
  }
  function lageKarte(b: Blatt) {
    const u = klemm(b.t / b.d), k = 1 - (1 - u) * (1 - u), f = b.f0 + (b.f1 - b.f0) * weich(u * 1.25 - 0.1); b.o.position.lerpVectors(b.von, b.nach, k); b.o.position.y += Math.sin(u * Math.PI) * b.hoch + Math.abs(Math.sin(f)) * 0.0318 * KG + (Math.cos(f) < 0 ? 0.0003 : 0);
    b.o.rotation.set(0, b.r0 + (b.r1 - b.r0) * k, 0); b.m.rotation.z = f; b.s.position.set(b.o.position.x, F - 0.0002, b.o.position.z); b.s.rotation.y = b.o.rotation.y; const h = b.o.position.y - F; b.s.scale.set(0.078 * KG + h * 0.5, 1, 0.104 * KG + h * 0.5); b.s.visible = h < 0.07 && !b.weg;
  }
  function aufdecken(c: string) { const b = blaetter.find(x => x.platz < 0 && x.c === '?' && !x.weg); if (!b) return; b.c = c; b.m.geometry = kartenGeo(c); Object.assign(b, { von: b.o.position.clone().setY(b.nach.y), r0: b.o.rotation.y, f0: Math.PI, f1: 0, t: 0, d: 0.42, hoch: 0.012 }); kasinoTon('aufdecken', 0.8); }
  function wisch() { let i = 0; for (const b of blaetter) if (!b.weg) { Object.assign(b, { weg: true, von: b.o.position.clone(), nach: ABLAGE.clone().add(V(0, i++ * 0.0006, 0)), r0: b.o.rotation.y, r1: 0.1, f0: b.f1, f1: b.f1 > 1 ? Math.PI : Math.PI, t: -i * 0.02, d: 0.5, hoch: 0.02 }); } wischt = false; ergebnis = ''; }

  // ---------- Marken ----------
  const gleit = new Schieber(feld), schiebe = gleit.schiebe.bind(gleit);
  // eigener Vorrat: Säulen je Wert, genug kleine Marken zum Setzen
  const vorrat = new Vorrat(feld, (u, v) => ort(ich, 0.15 + u, -0.035 + v)), einsatzH = [0, 1, 2, 3].map(() => new Markenhaufen()); feld.add(...einsatzH);
  let gelegt: number[] = [], einsatz: number[] = [], nachK = 0;      // gelegt: liegt im Kreis, ist aber noch nicht angemeldet
  /** was gerade vor mir liegt: Stand des Servers, ohne gelegte Marken und ohne einen Gewinn, den der Geber noch nicht hergegeben hat */
  let haelt = 0; const habe = () => Math.max(0, (KA.stand?.m ?? 0) - summe(gelegt) - haelt);
  const vorratMalen = () => vorrat.setze(habe(), gelegt, ich + '|' + nachK);
  const kreis = (i: number) => ort(i, 0, 0);
  function einsaetzeMalen() { T?.plaetze.forEach((p, i) => { if (i === ich) return; const l = p && p.e && !p.weg ? (fremd[i] ||= inMarken(p.e, 100)) : (delete fremd[i], []); const c = kreis(i); einsatzH[i].setze(auszahlT && gezeigt ? [] : lage(l).map(m => ({ ...m, x: m.x + c.x, y: m.y + F, z: m.z + c.z }))); }); const c = kreis(ich); einsatzH[ich].setze(lage([...einsatz, ...gelegt]).map(m => ({ ...m, x: m.x + c.x, y: m.y + F, z: m.z + c.z }))); }
  const fremd: Record<number, number[]> = {};
  const darfSetzen = () => !!T && !!KA.stand && !einsatz.length && (phase === 'setzen' || (phase === 'ende' && gezeigt && ergebnisT > 0 && jetzt() - ergebnisT > 0.6 && !T.plaetze.some(p => p && !p.ich && !p.weg)));
  const amZug = () => !!T && phase === 'spiel' && T.dran === ich && !stehen.length && !umdreh && jetzt() - letzterWurf > 0.42 && jetzt() > sperre;

  function legen(w: number, p: THREE.Vector3) {
    if (!darfSetzen()) return; if (summe(gelegt) + w > TISCH_MAX) return melde(`Höchstens ${TISCH_MAX} Marken.`); if (w > habe()) return;
    const n = gelegt.length, von = feld.localToWorld(p.clone()), nach = feld.localToWorld(kreis(ich).setY(F + Math.min(n, 13) * MARKE_H)); gelegt.push(w); sichtbar = gelegt.length - 1; vorratMalen();
    handLegt(von, nach, () => { schwebt?.removeFromParent(); schwebt = marke(w); feld.add(schwebt); schwebt.position.copy(p); }, () => { schwebt?.removeFromParent(); schwebt = null; sichtbar = 99; kasinoTon('marke', 0.75); einsaetzeMalen(); });
  }
  let sichtbar = 99;
  function anmelden() { const e = summe(gelegt); if (!darfSetzen() || !e) return; if (e < TISCH_MIN) return melde(`Mindestens ${TISCH_MIN} Marken.`); zuletzt = gelegt.slice(); handZeichen('karte', feld.localToWorld(ort(ich, 0.02, 0.03)), () => wunsch({ a: 'setz', e })); sperre = jetzt() + 0.8; gesendet = jetzt(); }
  let gesendet = 0, warteT = 0;

  // ---------- Stand des Servers übernehmen ----------
  function neu(t: KTisch) {
    const i = t.plaetze.findIndex(p => p?.ich && !p.weg); if (i < 0) return; if (i !== ich || !gesetzt) { gesetzt = true; if (i !== ich) { einsatzH[ich].setze([]); platzNehmen(i); } }
    const me = t.plaetze[i]!, frisch = t.runde !== runde && t.phase !== 'setzen', phaseNeu = t.phase !== phase || frisch;
    if (me.e && !einsatz.length) { einsatz = summe(gelegt) === me.e ? gelegt.slice() : inMarken(me.e, 100); gelegt = []; gezeigt = false; haelt = 0; auszahlT = 0; }
    if (me.e > summe(einsatz) && einsatz.length) einsatz = [...einsatz, ...einsatz];      // verdoppelt
    if (frisch) { runde = t.runde; stehen.length = 0; umdreh = 0; if (blaetter.some(b => !b.weg)) wischt = true; dran = jetzt() + (wischt ? 1.9 : 0); letzterWurf = dran; ergebnis = ''; ergebnisT = 0; auszahlT = 0; const s = t.plaetze.map((p, q) => (p?.h.length ? q : -1)).filter(q => q >= 0); for (const k of [0, 1]) { for (const q of s) stehen.push({ platz: q, c: t.plaetze[q]!.h[k] }); if (t.geber[k]) stehen.push({ platz: -1, c: k ? '?' : t.geber[k] }); } }
    // weitere Karten der Spieler und, am Ende, des Gebers
    if (t.phase !== 'setzen') t.plaetze.forEach((p, q) => { if (!p) return; const n = (frisch ? 0 : zahlVon(q)) + stehen.filter(x => x.platz === q).length; for (let k = n; k < p.h.length; k++) stehen.push({ platz: q, c: p.h[k] }); });
    if (phaseNeu && t.phase === 'ende') { umdreh = jetzt() + 0.01; for (let k = 2; k < t.geber.length; k++) stehen.push({ platz: -1, c: t.geber[k] }); haelt = me.e ? me.zahl : 0; ergebnisT = 0; gezeigt = !me.e; }
    if (phaseNeu && t.phase === 'setzen') { stehen.length = 0; umdreh = 0; einsatz = []; haelt = 0; gezeigt = true; auszahlT = 0; if (blaetter.some(b => !b.weg)) { wischt = true; dran = jetzt() + 2.4; } }
    phase = t.phase; T = t; einsaetzeMalen();
  }
  function ergebnisZeigen() {
    const me = T!.plaetze[ich]; ergebnisT = jetzt(); auszahlT = 0; if (!me?.e) { gezeigt = true; return; } const a = ART[me.art] || ['', undefined], d = me.zahl - me.e; ergebnis = d > 0 ? `${a[0]} +${d}` : a[0]; ergebnisArt = a[1];
    if (d > 0) { neonFest(0.5); kasinoKlang('gewinn', 1, 1, () => { snd(988, 0.4, 'sine', 0.05, -6); setTimeout(() => snd(1318, 0.6, 'sine', 0.05, -6), 150); }); } else if (!me.zahl) kasinoKlang('verloren', 1, 1, () => snd(220, 0.25, 'sine', 0.04, -60));
  }
  let ergebnisArt: 'gut' | 'schlecht' | undefined;
  function abrechnen(welt: THREE.Vector3 | null) {      // Gewinn vom Geber, dann alles zu mir; verloren: Marken zur Bank
    if (gezeigt || !T) return; gezeigt = true; auszahlT = jetzt(); const me = T.plaetze[ich]; if (!me) return; const c = kreis(ich), e = einsatz.slice(), g = me.zahl - summe(e); einsatz = []; einsaetzeMalen(); kasinoTon('marke', 0.8);
    const heim = ort(ich, 0.2, -0.02), nimm = (x: number) => { haelt = Math.max(0, haelt - x); nachK++; vorratMalen(); kasinoTon('marke', 0.9); };
    if (me.zahl <= 0) { schiebe(e, c, BANK, 0.6, 0.02); haelt = 0; return; }
    if (g > 0) { const l = inMarken(g, 100), zw = ort(ich, -0.075, 0.03), von = welt ? feld.worldToLocal(welt.clone()).setY(F) : BANK.clone(); schiebe(l, von, zw, 0.55, 0.01, () => { kasinoTon('marken', 0.8); const w = schiebe(l, zw, zw, 0.75, 0, () => schiebe(l, zw, heim, 0.42, 0.035, () => nimm(g))); void w; }); }
    schiebe(e, c, c, g > 0 ? 1.45 : 0.5, 0, () => schiebe(e, c, heim, 0.42, 0.035, () => nimm(summe(e))));
  }
  dinge.tisch = (was, a, welt) => {
    if (was === 'wurf') { const p = +a, i = stehen.findIndex(x => x.platz === p); if (i >= 0) { const [x] = stehen.splice(i, 1); werfen(x.platz, x.c, welt); } }
    else if (was === 'offen') { if (umdreh && T) { aufdecken(T.geber[1]); umdreh = 0; letzterWurf = jetzt(); } }
    else if (was === 'schieb') { if (T && phase === 'ende' && (T.plaetze[ich]?.zahl || 0) > (T.plaetze[ich]?.e || 0)) abrechnen(welt); }
    else if (was === 'wisch') { if (wischt || (phase === 'ende' && gezeigt) || phase === 'setzen') wisch(); }
  };
  lebenIch.karten = () => blaetter.some(b => !b.weg);

  Object.assign(spiel, {
    tick(dt: number, s: Strahl) {
      if (KA.tisch && KA.tisch !== T && KA.tisch.id === id) {      // Der Server ist schon bei der nächsten Runde: erst zu Ende geben und auszahlen, höchstens 7 s lang
        const offen = KA.tisch.phase === 'setzen' && phase === 'ende' && (stehen.length || umdreh || !gezeigt); if (!offen) warteT = 0; else if (!warteT) warteT = jetzt(); if (!offen || jetzt() - warteT > 7) { warteT = 0; neu(KA.tisch); }
      }
      const t = jetzt(), da = crewDa('ka_' + id);
      if (wischt && t > dran - 0.05 - (da ? 0 : 1.6)) wisch();
      // Notlösung: Der Geber hat nicht geworfen (Figur fehlt oder tut gerade etwas anderes)
      if (stehen.length && !wischt && !(umdreh && stehen[0].platz < 0) && t - Math.max(letzterWurf, dran) > (da ? 2.6 : 0.34)) { const x = stehen.shift()!; werfen(x.platz, x.c, null); }
      if (umdreh && !stehen.some(x => x.platz >= 0) && t - Math.max(umdreh, letzterWurf) > (da ? 2.6 : 0.6) && T) { aufdecken(T.geber[1]); umdreh = 0; letzterWurf = t; }
      if (phase === 'ende' && !stehen.length && !umdreh && !ergebnisT && t - letzterWurf > 0.75) ergebnisZeigen();
      if (phase === 'ende' && ergebnisT && !gezeigt) { const me = T?.plaetze[ich], g = (me?.zahl || 0) - (me?.e || 0); if (t - ergebnisT > (g > 0 ? (da ? 2.8 : 0.8) : 0.9)) abrechnen(null); }
      if (gesendet && t - gesendet > 1.5) { gesendet = 0; if (!einsatz.length && zuletzt.length && KA.stand && !gelegt.length) einsaetzeMalen(); }
      for (let i = blaetter.length - 1; i >= 0; i--) { const b = blaetter[i]; if (b.t < b.d) { b.t += dt; lageKarte(b); } else if (b.weg) { b.o.removeFromParent(); b.s.removeFromParent(); blaetter.splice(i, 1); } }
      gleit.tick(dt);
      if (schwebt) { const w = _w; if (handSpitze(w)) { feld.worldToLocal(w); schwebt.position.set(w.x, Math.max(F, w.y - 0.004), w.z); } }
      vorratMalen(); if (sichtbar < 99) { const c = kreis(ich); einsatzH[ich].setze(lage([...einsatz, ...gelegt.slice(0, sichtbar)]).map(m => ({ ...m, x: m.x + c.x, y: m.y + F, z: m.z + c.z }))); }
      // worauf zeigt der Blick?
      zielSaeule = -1; zielKreis = false; if (darfSetzen()) { zielSaeule = vorrat.ziel(s); const c = kreis(ich); zielKreis = zielSaeule < 0 && abstandSaeule(s, c.x, F, c.z, 0.03) < 0.055; }
      zeigt += ((zielSaeule >= 0 ? 1 : 0) - zeigt) * Math.min(1, dt * 14);
    },
    klick() {
      if (zielSaeule >= 0) { legen(vorrat.saeulen[zielSaeule].w, vorrat.oben(zielSaeule)); return; }
      if (zielKreis && gelegt.length) { anmelden(); return; }
      if (amZug()) { sperre = jetzt() + 0.9; handZeichen('karte', feld.localToWorld(ort(ich, 0.1, 0.1)), () => wunsch({ a: 'karte' })); }
    },
    rechts() {
      if (darfSetzen()) { if (gelegt.length) { gelegt.pop(); sichtbar = 99; schwebt?.removeFromParent(); schwebt = null; kasinoTon('marke', 0.5); einsaetzeMalen(); } return; }
      if (amZug()) { sperre = jetzt() + 0.9; handZeichen('halt', feld.localToWorld(ort(ich, 0.05, 0.12)), () => wunsch({ a: 'halt' })); }
    },
    taste(code: string) {
      if (code === 'Space' || code === 'Enter' && gelegt.length) { anmelden(); return true; }
      if (code === 'KeyR') { if (darfSetzen() && !gelegt.length && zuletzt.length && summe(zuletzt) <= habe()) { gelegt = zuletzt.slice(); kasinoTon('marke', 0.8); einsaetzeMalen(); } return true; }
      if (code === 'KeyV') { const me = T?.plaetze[ich]; if (amZug() && me?.h.length === 2) { if (habe() < me.e) { melde('Dafür reichen deine Marken nicht.'); return true; } sperre = jetzt() + 1.2; const x = vorrat.saeulen[vorrat.saeulen.length - 1]; handLegt(feld.localToWorld((x?.p || ort(ich, 0.2, 0)).clone()), feld.localToWorld(ort(ich, 0, 0)), () => wunsch({ a: 'doppelt' }), () => kasinoTon('marke', 0.8)); } return true; }
      if (code === 'KeyF' && KA.stand?.uebung && KA.stand.m < UEBUNG) { wunsch({ a: 'frisch' }); return true; }
      return false;
    },
    schilder(): Schild[] {
      const l: Schild[] = []; if (!T) return l; const w = (p: number) => { const c = blaetter.filter(b => b.platz === p && !b.weg && b.c !== '?' && (b.t > b.d * 0.7)).map(b => b.c); return c.length ? wert(c).n : 0; };
      const g = w(-1), n = zahlVon(-1); if (g) l.push({ p: V(-0.15 + (n - 1) * 0.042, F + 0.02, -0.082), t: String(g), gross: 18 });
      T.plaetze.forEach((p, i) => { if (!p) return; const x = w(i), k = zahlVon(i); if (x) l.push({ p: ort(i, -0.04 + (k - 1) * 0.016 + (i === ich ? -0.095 : 0), 0.15 + (i === ich ? 0 : 0.095), F + 0.012), t: String(x), gross: i === ich ? 21 : 15, art: i === ich ? undefined : 'leise' }); });
      const e = summe(einsatz) + summe(gelegt); if (e) l.push({ p: ort(ich, 0, -0.062, F + 0.01), t: String(e), gross: 17 });
      if (ergebnis && phase === 'ende') l.push({ p: ort(ich, 0.01, 0.275, F + 0.03), t: ergebnis, art: ergebnisArt, gross: 25 });
      if (zielSaeule >= 0 && vorrat.saeulen[zielSaeule]) { const x = vorrat.saeulen[zielSaeule]; l.push({ p: x.p.clone().setY(F + x.n * MARKE_H + 0.026), t: String(x.w), gross: 18, art: 'gut' }); }
      if (vorrat.saeulen.length && KA.stand) l.push({ p: ort(ich, 0.15 + (Math.min(5, vorrat.saeulen.length) - 1) * 0.0222, -0.092, F + 0.004), t: habe().toLocaleString('de-DE'), gross: 15, art: 'leise' });
      const rest = T.rest ? Math.ceil((T.rest - (performance.now() - T.t)) / 1000) : 0; if (rest > 0 && ((phase === 'spiel' && T.dran === ich && rest <= 10 && amZug()) || (phase === 'setzen' && T.rest))) l.push({ p: ort(ich, -0.075, 0, F + 0.01), t: rest + ' s', gross: 15, art: 'leise' });
      return l;
    },
    zeile(): [string, string][] {
      const auf: [string, string] = ['E', 'Aufstehen'], s = KA.stand; if (!T || !s) return [['', 'Einen Moment …'], auf];
      if (amZug()) { const me = T.plaetze[ich]!; return [['Klick', 'Karte'], ['Rechts', 'Halten'], ...(me.h.length === 2 && habe() >= me.e ? [['V', 'Verdoppeln'] as [string, string]] : []), auf]; }
      if (darfSetzen()) { const l: [string, string][] = []; if (s.uebung && s.m < TISCH_MIN * 5) l.push(['F', 'Übungsmarken auffüllen']); if (gelegt.length) l.push(['Leertaste', 'Karten'], ['Rechts', 'Zurücknehmen']); else { l.push(['Klick', 'Marke setzen']); if (zuletzt.length && summe(zuletzt) <= habe()) l.push(['R', `Wieder ${summe(zuletzt)}`]); } l.push(auf); return l; }
      return [auf];
    },
    aus() { if (dinge.tisch) dinge.tisch = null; lebenIch.karten = () => false; gleit.frei(); vorrat.frei(); for (const e of einsatzH) e.frei(); schwebt?.removeFromParent(); },
  } as Partial<Spiel>);
  void gesagt; return spiel;
}
const _w = new THREE.Vector3();
for (const id of ['t1', 't2', 't3']) spiele[id] = kartentisch;
