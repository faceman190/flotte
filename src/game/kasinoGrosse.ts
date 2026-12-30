import * as THREE from 'three';
import { KA, wunsch, type KRoul, type K3 } from './kasino';
import { kasinoTon, kasinoKlang } from '../core/kasinoTon';
import { snd } from '../core/audio';
import { neonFest } from './neon';
import { spiele, melde, ebene, abstandSaeule, type Spiel, type Strahl, type Schild } from './kasinoSitz';
import { ichSitz, handLegt, handZeichen, handSpitze } from './ichSitz';
import { marke, Markenhaufen, inMarken, schatten, MARKE_H, type MarkeLage } from './kasinoModelle';
import { lage, summe, Vorrat, Schieber } from './kasinoStapel';
import { tischWurzel, EIGEN, feldOrt, zellOrt, ZELLE, a3Ort, seitenScheibe } from './kasinoTische';
import { RO_FELDER, RO_MARKEN, roFarbe, A3_EINSATZ, UEBUNG } from '../../server/kasinoRegeln.mjs';

// =====================================================================================
// Roulette und „1024“ am echten Tisch (kasinoSitz.ts, docs/kasino.md). An beiden steht man: Marke am eigenen Stapel wählen, aufs Feld klicken,
// die Hand legt sie hin. Kessel, Kugel, Blatt, Münze und die Marken der anderen zeichnet kasinoTische.ts, die eigenen Marken liegen hier.
// =====================================================================================
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), klemm = (x: number) => Math.min(1, Math.max(0, x)), weich = (x: number) => { x = klemm(x); return x * x * (3 - 2 * x); };
const jetzt = () => performance.now() / 1000, rest = (T: { rest: number; t: number }) => Math.max(0, Math.ceil((T.rest - (performance.now() - T.t)) / 1000));
const jubel = (gross: boolean) => { neonFest(gross ? 1 : 0.5); kasinoKlang('gewinn', 1, 1, () => { snd(988, 0.4, 'sine', 0.05, -6); setTimeout(() => snd(1318, 0.6, 'sine', 0.05, -6), 150); }); if (gross) kasinoKlang('jubel'); }, schade = () => kasinoKlang('verloren', 1, 1, () => snd(220, 0.25, 'sine', 0.04, -60));
const _p = new THREE.Vector3(), _w = new THREE.Vector3();
const goldglas = (o: number) => new THREE.MeshBasicMaterial({ color: '#ffdf9a', transparent: true, opacity: o, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });

/** Marke in der eigenen Hand: hängt an den Fingern, gleitet das letzte Stück bis zum Ziel */
class HandMarke {
  private o: THREE.Object3D | null = null; private los: { von: THREE.Vector3; nach: THREE.Vector3; t: number; da: () => void } | null = null;
  constructor(private feld: THREE.Group) {}
  leg(w: number, von: THREE.Vector3, nach: THREE.Vector3, da: () => void) {
    this.schluss(); handLegt(this.feld.localToWorld(von.clone()), this.feld.localToWorld(nach.clone()), () => { this.weg(); this.o = marke(w); this.o.position.copy(von); this.feld.add(this.o); }, () => { if (!this.o) { da(); return; } this.los = { von: this.o.position.clone(), nach, t: 0, da }; });
  }
  private weg() { this.o?.removeFromParent(); this.o = null; }
  private schluss() { const l = this.los; if (!l) return; this.los = null; this.weg(); l.da(); }
  tick(dt: number) {
    if (!this.o) return; const l = this.los; if (l) { const d = Math.max(0.09, l.von.distanceTo(l.nach) * 0.55); l.t += dt; const u = klemm(l.t / d); this.o.position.lerpVectors(l.von, l.nach, 1 - (1 - u) ** 2); this.o.position.y += Math.sin(u * Math.PI) * 0.02; if (u >= 1) { this.schluss(); kasinoTon('marke', 0.75); } return; }
    if (handSpitze(_w)) { this.feld.worldToLocal(_w); this.o.position.set(_w.x, Math.max(0.902, _w.y - 0.004), _w.z); }
  }
  frei() { this.los = null; this.weg(); }
}

// ---------- Roulette ----------
interface Zone { f: string; u: number; v: number; b: number; h: number; art: number }
// Treffflächen in Zellen; Ecken und Linien liegen über den Zahlen
const ZONEN: Zone[] = Object.keys(RO_FELDER).map(f => {
  const [u, v] = feldOrt(f), art = f[0] === 'e' ? 0 : f[0] === 's' && f !== 'schwarz' ? 1 : 2, z = (b: number, h: number, vv = v): Zone => ({ f, u, v: vv, b, h, art });
  if (art === 0) return z(0.34, 0.32); if (art === 1) { const [a, b] = f.slice(1).split('-').map(Number); return a === 0 || b - a === 3 ? z(0.3, 0.66) : z(0.66, 0.28); }
  if (f === 'n0') return z(0.95, 3, 1.5); if (f[0] === 'n' || /^r\d$/.test(f)) return z(1, 1); return f[0] === 'd' ? z(4, 0.78, 3.39) : z(2, 0.82, 4.19);
}).sort((a, b) => a.art - b.art);
const NAME: Record<string, string> = { tief: '1 bis 18', gerade: 'Gerade', rot: 'Rot', schwarz: 'Schwarz', ungerade: 'Ungerade', hoch: '19 bis 36', d1: '1. Dutzend', d2: '2. Dutzend', d3: '3. Dutzend', r1: 'Untere Reihe', r2: 'Mittlere Reihe', r3: 'Obere Reihe' };
const feldName = (f: string) => NAME[f] || (RO_FELDER[f] as number[]).join(' · '), FN: Record<string, string> = { rot: 'Rot', schwarz: 'Schwarz', null: '' };
const F = 0.9012, STAPEL = V(0.2, F, 0.47), BANK = V(0.4, 0.93, -0.5);
let markeR = 5, einsatz3 = 5;

function roulette(): Spiel | null {
  const w = tischWurzel('r1'); if (!w) return null; const feld = new THREE.Group(); w.add(feld); EIGEN.r1 = true;
  const A0 = V(0.4, 1.64, 1.0), B0 = V(0.44, 0.9, 0.17), A1 = V(-0.74, 1.6, 0.93), B1 = V(-1.03, 0.93, 0.02);
  const spiel = { feld, auge: A0.clone(), blick: B0.clone(), fov: 66, platz: -1, steht: true, sanft: true } as Spiel;
  const vorrat = new Vorrat(feld, (u, v) => V(STAPEL.x + u, F, STAPEL.z + v), 7), hand = new HandMarke(feld), gleit = new Schieber(feld), liegt = new Markenhaufen(), licht = new THREE.Group(); feld.add(liegt, licht);
  ichSitz(spiel, V(0.08, 0.955, 0.8), V(0.68, 0.955, 0.8));
  const zellM = goldglas(0.17), feldM = goldglas(0.12), platte = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), zellen = Array.from({ length: 19 }, (_, i) => { const o = new THREE.Mesh(platte, i ? zellM : feldM); o.visible = false; o.renderOrder = 1; o.userData.shared = true; licht.add(o); return o; });
  let T: KRoul | null = null, phase = '', liste: { f: string; w: number; da: boolean }[] = [], haelt = 0, ziel: Zone | null = null, leuchtet = '', zielS = -1, schwenk = 0, abgleich = 0, endeT = 0, stufe = 0, text = '', art: Schild['art'], gemalt = '', schatt: THREE.Object3D[] = [];
  const ich = () => T?.plaetze.find(p => p.ich && !p.weg), frei = () => !!T && phase === 'setzen' && !!ich() && !!KA.stand, m = () => Math.max(0, (KA.stand?.m ?? 0) - haelt), gesetzt = () => summe(liste.map(x => x.w));
  const ortF = (f: string, h = F + 0.0008) => { const [u, v] = feldOrt(f); return zellOrt(u, v, h); }, hoch = (f: string) => liste.filter(x => x.f === f && x.da).length;
  function malen(nur?: (f: string) => boolean) {
    const je = new Map<string, number[]>(); for (const x of liste) if (x.da && (!nur || nur(x.f))) je.set(x.f, [...(je.get(x.f) || []), x.w]); const k = [...je].map(x => x.join()).join('|'); if (k === gemalt) return; gemalt = k;
    const l: MarkeLage[] = []; let i = 0; for (const [f, ws] of je) { const o = ortF(f); l.push(...lage(ws, o.x, o.z, o.y)); if (!schatt[i]) { schatt[i] = schatten(0.056, 0.056); feld.add(schatt[i]); } schatt[i].visible = true; schatt[i].position.copy(o).setY(o.y - 0.0002); i++; } for (; i < schatt.length; i++) schatt[i].visible = false; liegt.setze(l);
  }
  function neu(t: KRoul) {
    const vor = phase, me = t.plaetze.find(p => p.ich && !p.weg); T = t; phase = t.phase; if (vor === phase) return;
    if (phase === 'setzen') { liste = []; haelt = 0; text = ''; stufe = 0; malen(); } if (phase === 'ende') { endeT = jetzt(); stufe = 1; haelt = me?.e ? me.zahl : 0; }
  }
  // Stand des Servers gewinnt: abgelehnte Marken verschwinden, „Wie zuletzt“ und eine neue Verbindung legen sie hin
  function pruefen() { const me = ich(); if (!me || phase === 'ende' && stufe > 1) return; const s: Record<string, number> = {}; for (const x of liste) s[x.f] = (s[x.f] || 0) + x.w; const fs = new Set([...Object.keys(s), ...Object.keys(me.f)]); let gleich = true; for (const f of fs) if ((s[f] || 0) !== (me.f[f] || 0)) gleich = false; if (gleich) return; liste = Object.entries(me.f).flatMap(([f, n]) => inMarken(n as number, 500).map(x => ({ f, w: x, da: true }))); malen(); }
  function setzen(f: string) {
    if (!frei()) { if (phase === 'rollt') melde('Nichts geht mehr.'); return; } if (m() < markeR) return melde('Dafür reichen deine Marken nicht.'); const i = vorrat.saeulen.findIndex(x => x.w === markeR), von = i >= 0 ? vorrat.oben(i) : STAPEL.clone(), x = { f, w: markeR, da: false }, n = Math.min(13, hoch(f));
    liste.push(x); abgleich = jetzt() + 1.6; wunsch({ a: 'rsetz', f, n: markeR }); hand.leg(markeR, von, ortF(f).setY(F + n * MARKE_H), () => { x.da = true; malen(); });
  }
  function leuchten() {
    const k = ziel ? ziel.f + phase : phase === 'ende' ? 'z' + T!.zahl : ''; if (k === leuchtet) return; leuchtet = k; for (const z of zellen) z.visible = false; if (!k) return; const l = phase === 'ende' && !ziel ? [T!.zahl] : (RO_FELDER[ziel!.f] as number[]);
    l.forEach((n, i) => { const o = zellen[i + 1], z = ZONEN.find(q => q.f === 'n' + n)!; o.visible = true; o.position.copy(zellOrt(z.u, z.v, F + 0.0004)); o.scale.set(z.b * ZELLE[0] * 0.94, 1, z.h * ZELLE[1] * 0.94); });
    if (ziel && ziel.art === 2 && ziel.f[0] !== 'n') { const o = zellen[0]; o.visible = true; o.position.copy(zellOrt(ziel.u, ziel.v, F + 0.0004)); o.scale.set(ziel.b * ZELLE[0] * 0.98, 1, ziel.h * ZELLE[1] * 0.96); }
  }
  Object.assign(spiel, {
    tick(dt: number, s: Strahl) {
      if (KA.ro && KA.ro !== T) neu(KA.ro); const t = jetzt(); if (t > abgleich) { abgleich = t + 0.4; pruefen(); }
      // Blick zum Kessel, solange die Kugel läuft
      const hin = (phase === 'rollt' && !!T) || (phase === 'ende' && t - endeT < 1.5) ? 1 : 0, vor = schwenk; spiel.blind = !!hin; schwenk = hin > schwenk ? Math.min(1, schwenk + dt / 1.3) : hin < schwenk ? Math.max(0, schwenk - dt / 1.1) : schwenk; if (vor !== schwenk) { const k = weich(schwenk); spiel.auge.lerpVectors(A0, A1, k); spiel.blick.lerpVectors(B0, B1, k); }
      if (phase === 'ende' && T) {
        const me = ich(), z = T.zahl; if (stufe === 1 && t - endeT > 0.35) { stufe = 2; const g = me?.e ? me.zahl - me.e : 0; text = `${z} ${FN[roFarbe(z)]}`.trim() + (me?.e && g > 0 ? `  +${g}` : ''); art = g > 0 ? 'gut' : me?.e && !me.zahl ? 'schlecht' : undefined; if (me?.e) { if (g > 0) jubel(me.zahl >= me.e * 9); else if (!me.zahl) schade(); } }
        if (stufe === 2 && t - endeT > 2.2) { stufe = 3; const trifft = (f: string) => (RO_FELDER[f] as number[]).includes(z); malen(trifft); const je = new Map<string, number[]>(); for (const x of liste) if (!trifft(x.f)) je.set(x.f, [...(je.get(x.f) || []), x.w]); for (const [f, l] of je) gleit.schiebe(l, ortF(f), BANK, 0.7, 0.01); if (je.size) kasinoTon('marken', 0.7); }
        if (stufe === 3 && t - endeT > 2.9) { stufe = 4; const me2 = ich(), heim = V(STAPEL.x + 0.13, F, STAPEL.z + 0.02); if (me2?.zahl) { const l = inMarken(me2.zahl, 500).slice(0, 42), mitte = V(0.36, F, 0.375); gleit.schiebe(l, BANK, mitte, 0.75, 0.01, () => { kasinoTon('marken', 0.9); malen(() => false); gleit.schiebe(l, mitte, heim, 0.45, 0.02, () => { haelt = 0; kasinoTon('marke', 0.8); }); }); } else haelt = 0; }
      }
      hand.tick(dt); gleit.tick(dt); vorrat.setze(m(), []); if (!vorrat.saeulen.some(x => x.w === markeR)) { const l = vorrat.saeulen.filter(x => x.w <= markeR && RO_MARKEN.includes(x.w)); if (l.length) markeR = l[l.length - 1].w; }
      zielS = frei() ? vorrat.ziel(s) : -1; ziel = null; if (frei() && zielS < 0 && ebene(s, F, _p)) { const [u0, v0] = [(_p.x - zellOrt(0, 0).x) / ZELLE[0], (_p.z - zellOrt(0, 0).z) / ZELLE[1]]; ziel = ZONEN.find(z => Math.abs(u0 - z.u) < z.b / 2 && Math.abs(v0 - z.v) < z.h / 2) || null; } leuchten();
    },
    klick() { if (zielS >= 0) { const w = vorrat.saeulen[zielS].w; if (!RO_MARKEN.includes(w)) return melde(`Höchstens ${Math.max(...RO_MARKEN)} je Marke.`); markeR = w; kasinoTon('marke', 0.5); return; } if (ziel) setzen(ziel.f); else if (phase === 'rollt') melde('Nichts geht mehr.'); },
    rechts() { if (!frei() || !liste.length) return; liste.pop(); abgleich = jetzt() + 1.2; wunsch({ a: 'rzurueck' }); kasinoTon('marke', 0.5); malen(); },
    rad(d: number) { const l = [...new Set(vorrat.saeulen.map(x => x.w))].filter(x => RO_MARKEN.includes(x)); if (!l.length) return; const i = l.indexOf(markeR); markeR = l[Math.min(l.length - 1, Math.max(0, (i < 0 ? 0 : i) - d))]; kasinoTon('marke', 0.35); },
    taste(code: string) {
      if (code === 'Space') { const me = ich(); if (frei() && (gesetzt() || me?.fertig)) { if (!me?.fertig) handZeichen('halt', feld.localToWorld(V(0.42, F, 0.42)), () => wunsch({ a: 'rfertig' })); else wunsch({ a: 'rfertig' }); } return true; }
      if (code === 'KeyR') { if (frei() && !liste.length) { wunsch({ a: 'rnoch' }); abgleich = jetzt() + 0.12; kasinoTon('marke', 0.8); } return true; }
      if (code === 'KeyX') { if (frei() && liste.length) { wunsch({ a: 'rweg' }); liste = []; malen(); abgleich = jetzt() + 0.6; kasinoTon('marke', 0.7); } return true; }
      if (code === 'KeyF' && KA.stand?.uebung && KA.stand.m < UEBUNG) { wunsch({ a: 'frisch' }); return true; } return false;
    },
    schilder(): Schild[] {
      const l: Schild[] = []; if (!T) return l; const s = zielS >= 0 ? vorrat.saeulen[zielS] : vorrat.saeulen.find(x => x.w === markeR); if (s && frei()) l.push({ p: s.p.clone().setY(F + s.n * MARKE_H + 0.03), t: String(s.w), gross: 18, art: 'gut' });
      if (vorrat.saeulen.length) l.push({ p: V(STAPEL.x + (Math.min(7, vorrat.saeulen.length) - 1) * 0.0222, F, STAPEL.z + 0.075), t: m().toLocaleString('de-DE'), gross: 15, art: 'leise' });
      if (ziel) { const n = summe(liste.filter(x => x.f === ziel!.f).map(x => x.w)); l.push({ p: V(Math.min(1.1, Math.max(-0.2, ortF(ziel.f).x)), F, 0.365), t: feldName(ziel.f) + (n ? `  ${n}` : ''), gross: 17 }); }
      if (phase === 'setzen' && T.rest) l.push({ p: V(-0.3, F + 0.02, 0.45), t: rest(T) + ' s', gross: 16, art: 'leise' }); if (phase === 'ende' && text) { const u = weich(schwenk); l.push({ p: V(-0.95, 1.16, 0).lerp(V(0.45, F + 0.09, -0.38), 1 - u), t: text, art, gross: 26 }); } return l;
    },
    zeile(): [string, string][] {
      const e: [string, string] = ['E', 'Weggehen'], me = ich(); if (!T || !KA.stand || !me) return [['', 'Einen Moment …'], e]; if (!frei()) return [e]; const l: [string, string][] = []; if (KA.stand.uebung && KA.stand.m < 5 && !liste.length) l.push(['F', 'Übungsmarken auffüllen']);
      l.push(['Klick', 'Setzen'], ['Rad', `Marke ${markeR}`]); if (liste.length) { const n = T.plaetze.filter(p => !p.weg).length; l.push(['Rechts', 'Zurücknehmen'], ['Leertaste', me.fertig ? `Warten auf andere ${T.plaetze.filter(p => p.fertig).length}/${n}` : 'Kugel rollen']); } else if (me.alt) l.push(['R', 'Wie zuletzt']); l.push(e); return l;
    },
    aus() { EIGEN.r1 = false; hand.frei(); gleit.frei(); vorrat.frei(); liegt.frei(); for (const s of schatt) s.removeFromParent(); licht.removeFromParent(); },
  } as Partial<Spiel>); return spiel;
}

// ---------- 1024 am Tisch A3 ----------
function blattspiel(): Spiel | null {
  const w = tischWurzel('a3'); if (!w) return null; const feld = new THREE.Group(); w.add(feld); EIGEN.a3 = true; const R = 0.9086, G = 0.9048;
  const spiel = { feld, auge: V(-0.42, 1.66, 1.07), blick: V(-0.3, 0.9, 0.18), fov: 70, platz: -1, steht: true, sanft: true } as Spiel;
  const vorrat = new Vorrat(feld, (u, v) => V(-0.1 + u, R, 0.785 + v), 7), hand = new HandMarke(feld), gleit = new Schieber(feld), liegt = new Markenhaufen(), schatt = schatten(0.062, 0.062); feld.add(liegt, schatt); schatt.visible = false; ichSitz(spiel, V(-0.74, 0.925, 0.84), V(-0.24, 0.925, 0.84));
  const SO: Record<'A' | '3', THREE.Vector3> = { A: V(-0.31, G, -0.02), 3: V(0.31, G, -0.02) }, ringG = new THREE.RingGeometry(0.088, 0.1, 56).rotateX(-Math.PI / 2), seiten = (['A', '3'] as const).map(s => { const o = seitenScheibe(s), r = new THREE.Mesh(ringG, goldglas(0)), sh = schatten(0.2, 0.2); o.position.copy(SO[s]); r.position.copy(SO[s]).y += 0.0006; sh.position.copy(SO[s]); r.userData.shared = true; feld.add(sh, o, r); return { s, o, r, sh }; });
  let T: K3 | null = null, da = false, wert = 0, stufe = 0, haelt = 0, art = '', runde = -1, text = '', textT = 0, textA: Schild['art'], zielS = -1, zielM: '' | 'A' | '3' = '', zielE = false, wartet = 0, gemalt = '';
  const ich = () => T?.plaetze.find(p => p.ich && !p.weg), m = () => Math.max(0, (KA.stand?.m ?? 0) - haelt), darfSetzen = () => !!ich() && !ich()!.e && !!KA.stand && T!.phase !== 'wurf' && !da && jetzt() > wartet, wahl = () => !!ich()?.e && T!.phase === 'wahl' && da, stapel = (n: number) => inMarken(n).slice(0, 56), hier = (n: number) => a3Ort(n, ich()?.i ?? 0);
  const malen = () => { const k = da ? wert + '|' + stufe : ''; if (k === gemalt) return; gemalt = k; schatt.visible = da; if (!da) { liegt.setze([]); return; } const o = hier(stufe); schatt.position.copy(o).setY(o.y - 0.0001); liegt.setze(lage(stapel(wert), o.x, o.z, o.y)); };
  const sagen = (t: string, a?: Schild['art']) => { text = t; textA = a; textT = jetzt(); }, heim = V(0.03, R, 0.79);
  function neu(t: K3) {
    const me = t.plaetze.find(p => p.ich && !p.weg); T = t; if (!me) return;
    if (me.e && !da && jetzt() > wartet) { da = true; wert = me.e * 2 ** me.stufe; stufe = me.stufe; malen(); }      // neue Verbindung: Einsatz liegt schon
    const k = t.runde + me.art; if (k === art) return; const erst = !art; art = k; if (erst && !da) return;
    if (t.phase === 'zeigt' && t.runde !== runde) {
      runde = t.runde; const alt = wert, von = hier(stufe); if (me.art === 'treffer') { da = false; malen(); stufe = me.stufe; wert = me.e * 2 ** me.stufe; const l = stapel(alt), nach = hier(stufe), z = V(nach.x, nach.y, nach.z); gleit.schiebe(stapel(wert - alt), V(0, G, -0.62), z, 0.7, 0.02); gleit.schiebe(l, von, z, 0.7, 0.03, () => { da = true; malen(); kasinoTon('marke', 0.9); }); sagen(`${t.seite}  Treffer: ${wert.toLocaleString('de-DE')}`, 'gut'); jubel(stufe > 5); }
      else if (me.art === 'voll') { da = false; malen(); haelt = me.zahl; gleit.schiebe(stapel(me.zahl), V(0.5, G, 0), heim, 1.4, 0.05, () => { haelt = 0; }); sagen(`1024!  +${(me.zahl - alt / 2 ** stufe).toLocaleString('de-DE')}`, 'gut'); neonFest(1); kasinoKlang('jubel'); for (let i = 0; i < 10; i++) setTimeout(() => snd(523 * 2 ** (i / 6), 0.35, 'sine', 0.045, 4), i * 95); }
      else if (me.art === 'weg') { da = false; malen(); gleit.schiebe(stapel(alt), von, V(0, G, -0.68), 0.8, 0.02); kasinoTon('marke', 0.7); sagen(`${t.seite}  Daneben`, 'schlecht'); schade(); }
    } else if ((me.art === 'raus' || me.art === 'zurueck') && da) { da = false; malen(); haelt = me.zahl; const von = hier(stufe); gleit.schiebe(stapel(me.zahl), von, heim, 0.6, 0.04, () => { haelt = 0; kasinoTon('marke', 0.9); }); if (stufe) { sagen(`${me.zahl.toLocaleString('de-DE')} mitgenommen`, 'gut'); jubel(false); } }
  }
  function einsteigen(w: number, von: THREE.Vector3) { if (!darfSetzen()) return; if (!A3_EINSATZ.includes(w)) return melde(`Höchstens ${Math.max(...A3_EINSATZ)} Marken.`); if (m() < w) return melde('Dafür reichen deine Marken nicht.'); einsatz3 = w; wartet = jetzt() + 2.2; stufe = 0; wert = w; wunsch({ a: 'a3setz', e: w }); hand.leg(w, von, hier(0), () => { wartet = 0; if (ich()?.e) { da = true; malen(); } }); }
  const raus = () => { if (wahl()) handZeichen('karte', feld.localToWorld(V(-0.2, G, 0.5)), () => wunsch({ a: 'a3raus' })); };
  Object.assign(spiel, {
    tick(dt: number, s: Strahl) {
      if (KA.a3 && KA.a3 !== T) neu(KA.a3); const me = ich(); if (da && me && !me.e && T!.phase !== 'zeigt' && !gleit.laeuft) { da = false; malen(); }
      hand.tick(dt); gleit.tick(dt); vorrat.setze(m(), []); zielS = darfSetzen() ? vorrat.ziel(s) : -1; zielM = ''; zielE = false;
      if (wahl()) { for (const x of seiten) if (ebene(s, G + 0.006, _p) && _p.distanceTo(_w.copy(SO[x.s]).setY(_p.y)) < 0.095) zielM = x.s; const o = hier(stufe); zielE = !zielM && abstandSaeule(s, o.x, o.y, o.z, 0.03) < 0.05; }
      for (const x of seiten) { const an = me?.wahl === x.s ? 0.85 : zielM === x.s ? 0.45 : 0, q = x.r.material as THREE.MeshBasicMaterial; q.opacity += (an - q.opacity) * Math.min(1, dt * 12); const h = zielM === x.s || me?.wahl === x.s ? 0.006 : 0; x.o.position.y += (SO[x.s].y + h - x.o.position.y) * Math.min(1, dt * 12); }
    },
    klick() { if (zielS >= 0) return einsteigen(vorrat.saeulen[zielS].w, vorrat.oben(zielS)); if (zielM) { const z = zielM; handZeichen('karte', feld.localToWorld(SO[z].clone().setY(G + 0.01)), () => { snd(z === 'A' ? 640 : 760, 0.06, 'sine', 0.04, 120); wunsch({ a: 'a3wahl', s: z }); }); return; } if (zielE) raus(); },
    rechts() { raus(); },
    taste(code: string) {
      if (code === 'KeyR') { const i = vorrat.saeulen.findIndex(x => x.w === einsatz3); einsteigen(einsatz3, i >= 0 ? vorrat.oben(i) : V(0, R, 0.79)); return true; }
      if ((code === 'KeyA' || code === 'Digit3' || code === 'Numpad3') && wahl()) { zielM = code === 'KeyA' ? 'A' : '3'; spiel.klick(); return true; }
      if (code === 'KeyF' && KA.stand?.uebung && KA.stand.m < UEBUNG) { wunsch({ a: 'frisch' }); return true; } return false;
    },
    schilder(): Schild[] {
      const l: Schild[] = []; if (!T) return l; if (zielS >= 0) { const x = vorrat.saeulen[zielS]; l.push({ p: x.p.clone().setY(R + x.n * MARKE_H + 0.026), t: String(x.w), gross: 18, art: 'gut' }); }
      if (vorrat.saeulen.length) l.push({ p: V(-0.1 + (Math.min(7, vorrat.saeulen.length) - 1) * 0.0222, R, 0.785 + (vorrat.saeulen.length > 7 ? 0.105 : 0.06)), t: m().toLocaleString('de-DE'), gross: 15, art: 'leise' });
      if (da) { const o = hier(stufe); l.push({ p: V(o.x, o.y + Math.min(14, stapel(wert).length) * MARKE_H + 0.035, o.z), t: wert.toLocaleString('de-DE'), gross: 19, art: zielE ? 'gut' : undefined }); }
      if (text && jetzt() - textT < 2.6) l.push({ p: V(0, 1.16, -0.02), t: text, art: textA, gross: 26 }); else if (T.rest && T.phase === 'wahl') l.push({ p: V(0, 1.02, -0.02), t: rest(T) + ' s', gross: 16, art: 'leise' }); return l;
    },
    zeile(): [string, string][] {
      const e: [string, string] = ['E', 'Weggehen'], me = ich(), s = KA.stand; if (!T || !me || !s) return [['', 'Einen Moment …'], e];
      if (wahl()) return [['Klick', me.wahl ? `Gewählt: ${me.wahl}` : 'A oder 3'], ['Rechts', stufe ? `${wert.toLocaleString('de-DE')} mitnehmen` : 'Einsatz zurück'], e]; if (darfSetzen()) return [...(s.uebung && s.m < 5 ? [['F', 'Übungsmarken auffüllen'] as [string, string]] : []), ['Klick', 'Marke setzen'], ...(m() >= einsatz3 ? [['R', `Noch einmal ${einsatz3}`] as [string, string]] : []), e]; return [e];
    },
    aus() { EIGEN.a3 = false; hand.frei(); gleit.frei(); vorrat.frei(); liegt.frei(); schatt.removeFromParent(); for (const x of seiten) { x.o.removeFromParent(); x.r.removeFromParent(); x.sh.removeFromParent(); } },
  } as Partial<Spiel>); return spiel;
}
spiele.r1 = roulette; spiele.a3 = blattspiel;
