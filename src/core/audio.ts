import { angleichen } from './lautheit';
// Ton: Synthesizer-Effekte, Hintergrundmusik und Bergbaulaser (Sounds aus public/sounds.js)
let AC: AudioContext | null = null;
export const audio = { volume: 0.7, music: 0.5, voice: 1 };
const ctx = () => (AC = AC || new (window.AudioContext || (window as any).webkitAudioContext)());

export function snd(f: number, d: number, type: OscillatorType = 'square', v = 0.04, slide = 0) {
  if (audio.volume <= 0) return;
  try {
    const ac = ctx(), t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + d);
    g.gain.setValueAtTime(v * audio.volume * 1.4, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(ac.destination);
    o.start(t);
    o.stop(t + d);
  } catch (e) { /* Audio nicht verfügbar */ }
}

// Tiefer Anlaufton beim Weiterspielen (Übergang aus dem Hauptmenü, ui/startfx.ts): zwei leicht verstimmte Sägezähne und ein Sinus, die
// eine Oktave steigen, hinter einem Tiefpass, der sich öffnet. Schwillt an und klingt aus.
export function powerUp(d = 2.6, v = 0.05) {
  if (audio.volume <= 0) return;
  try {
    const ac = ctx(), t = ac.currentTime, out = ac.createGain(), lp = ac.createBiquadFilter();
    lp.type = 'lowpass'; lp.Q.value = 0.7;
    lp.frequency.setValueAtTime(80, t); lp.frequency.exponentialRampToValueAtTime(700, t + d * 0.85);
    out.gain.setValueAtTime(0.0001, t);
    out.gain.exponentialRampToValueAtTime(v * audio.volume * 1.4, t + d * 0.6);
    out.gain.exponentialRampToValueAtTime(0.0001, t + d);
    const parts: [OscillatorType, number, number, number][] = [['sawtooth', 38, 76, 0.5], ['sawtooth', 38.5, 77.4, 0.5], ['sine', 42, 63, 1]];
    for (const [type, f0, f1, g] of parts) {
      const o = ac.createOscillator(), gg = ac.createGain();
      o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d);
      gg.gain.value = g; o.connect(gg).connect(lp); o.start(t); o.stop(t + d + 0.05);
    }
    lp.connect(out).connect(ac.destination);
  } catch (e) { /* Audio nicht verfügbar */ }
}

// ---------------- Hintergrundmusik ----------------
// Eigene Dateien in music/ (werden gestreamt, nicht vorab geladen). Im Hauptmenü läuft das Menüstück in Schleife,
// im Spiel wechseln sich die beiden Ambient-Stücke ab, auf dem Spieldeck der „Feierabend“ zwei Lounge-Stücke
// (Kevin MacLeod, CC BY 4.0: Nennung unter „Über das Spiel“ muss bleiben). Beim Wechsel wird weich übergeblendet.
// Startet erst nach der ersten Eingabe (Browser-Regel).
const TRACKS = { menu: ['music/menu.mp3'], game: ['music/ambient01.ogg', 'music/ambient02.mp3'], kasino: ['music/lobby-time.mp3', 'music/airport-lounge.mp3'] };
type MusicMode = keyof typeof TRACKS;
let music: HTMLAudioElement | null = null, musicDuck = 1, musicMode: MusicMode = 'menu', laeuft: MusicMode = 'menu', fade = 1, fadeTimer = 0;
const stueck: Record<MusicMode, number> = { menu: 0, game: 0, kasino: 0 };      // welches Stück der Liste dran ist
const MUSIC_GAIN = 0.55;
function applyMusicVolume() { if (music) music.volume = Math.max(0, Math.min(1, audio.music * MUSIC_GAIN * musicDuck * fade)); }
export function setMusicVolume(v: number) { audio.music = v; applyMusicVolume(); if (v > 0) startMusic(); else music?.pause(); }
export function duckMusic(f: number) { musicDuck = f; applyMusicVolume(); }
function einblenden() {
  applyMusicVolume(); clearInterval(fadeTimer);
  fadeTimer = window.setInterval(() => { fade = Math.min(1, fade + 0.05); applyMusicVolume(); if (fade >= 1) clearInterval(fadeTimer); }, 80);   // ca. 1,6 s
}
function playTrack(src: string, loop: boolean) {
  if (music) { music.pause(); music.src = ''; }
  const a = new Audio(src);
  a.loop = loop;
  a.preload = 'auto';
  // Stück zu Ende: nächstes Ambient-Stück; Datei nicht abspielbar (z. B. Format): gleich zum nächsten
  a.addEventListener('ended', () => { if (musicMode !== 'menu' && a === music) nextTrack(); });
  a.addEventListener('error', () => { if (musicMode !== 'menu' && a === music) setTimeout(() => { if (a === music) nextTrack(); }, 500); });
  music = a; laeuft = musicMode;
  fade = 0; einblenden();
  if (unlocked && audio.music > 0) a.play().catch(() => {});
}
function nextTrack() { const l = TRACKS[musicMode]; stueck[musicMode] = (stueck[musicMode] + 1) % l.length; playTrack(l[stueck[musicMode]], false); }
// Hauptmenü, Spiel oder Kasino: wechselt das Stück (mit Ausblenden des alten)
export function setMusicMode(m: MusicMode) {
  if (m === musicMode && music) return;
  musicMode = m;
  const start = () => playTrack(TRACKS[m][stueck[m]], m === 'menu');
  if (!music || music.paused) { start(); return; }
  if (m === laeuft) { einblenden(); return; }      // gleich wieder zurück (Raum neu gebaut): dasselbe Stück läuft weiter
  clearInterval(fadeTimer);
  fadeTimer = window.setInterval(() => { fade = Math.max(0, fade - 0.045); applyMusicVolume(); if (fade <= 0) { clearInterval(fadeTimer); start(); } }, 60);   // ca. 1,3 s ausblenden
}
/** Spieldeck der „Feierabend“ betreten oder verlassen; ein Wechsel ins Hauptmenü geht vor */
export function kasinoMusik(an: boolean) {
  kasinoDa = an;
  if (an) { setMusicMode('kasino'); for (const k of Object.keys(window.SOUNDDATA || {})) if (/^ka_|^amb_kasino$/.test(k)) want(k); }      // Geräusche des Spieldecks (kasinoTon.ts) erst hier laden
  else { if (musicMode === 'kasino') setMusicMode('game'); loopVol('ka_kugel_lauf', 0); loopVol('ka_automat_lauf', 0); }
}
let kasinoDa = false;
/** auf dem Spieldeck der „Feierabend“? (Grundgeräusch, main.ts) */
export const imKasino = () => kasinoDa;
function startMusic() {
  if (audio.music <= 0) return;
  if (!music) { setMusicMode(musicMode); return; }
  if (music.paused) music.play().catch(() => {});
}

// ---------------- Aufgenommene Sounds (Web Audio) ----------------
const BUF: Record<string, AudioBuffer> = {};
const TRIM: Record<string, [number, number]> = {};
async function loadBuf(key: string) {
  const src = window.SOUNDDATA?.[key];   // Dateiadresse aus der Paketliste (assets.ts)
  if (!src) return;
  try {
    const ac = ctx(), ab = await (await fetch(src)).arrayBuffer();
    const b = await ac.decodeAudioData(ab);
    if (key.startsWith('v_ka_')) angleichen(b);   // Kasino-Stimmen sind verschieden laut aufgenommen (lautheit.ts)
    // MP3-Stille am Anfang/Ende überspringen, damit Schleifen nahtlos sind
    const d = b.getChannelData(0), th = 0.004;
    let a = 0, e = d.length - 1;
    while (a < d.length && Math.abs(d[a]) < th) a++;
    while (e > a && Math.abs(d[e]) < th) e--;
    BUF[key] = b;
    TRIM[key] = [a / b.sampleRate, e / b.sampleRate];
  } catch (e) { /* Datei fehlt oder defekt: Ersatzton bleibt aktiv */ }
}

// Kurze Aufnahmen (asset-src/sound): werden beim ersten Gebrauch geladen; bis dahin spielt der Ersatzton (fallback)
const pending: Record<string, boolean> = {};
function want(key: string) { if (!BUF[key] && !pending[key]) { pending[key] = true; loadBuf(key); } return BUF[key]; }
// alle einzelnen Aufnahmen vorab laden (alles außer den drei Schleifen für Laser, Triebwerk, Kanone)
export function preloadSfx() { for (const k of Object.keys(window.SOUNDDATA || {})) if (!['laser', 'booster', 'gun'].includes(k) && !/^(v|w|hw|ka)_|^amb_kasino$/.test(k)) want(k); }   // Stimmen (v_…), Handwaffen (w_…, hw_…) und Kasino (ka_…) erst bei Bedarf
/** Ist die Aufnahme geladen? Wenn nicht, wird sie angefordert. */
export const klangDa = (key: string) => !!want(key);
export function sfx(key: string, vol = 1, rate = 1, fallback?: () => void) {
  const b = want(key);
  if (!b || !AC) { fallback?.(); return false; }
  const s = AC.createBufferSource(), g = AC.createGain();
  s.buffer = b; s.playbackRate.value = rate; g.gain.value = vol * audio.volume;
  s.connect(g).connect(AC.destination); s.start();
  return true;
}
// Wie sfx, aber abbrechbar: liefert eine Funktion zum Stoppen (oder null, wenn die Aufnahme fehlt)
export function sfxHeld(key: string, vol = 1): null | (() => void) {
  const b = want(key);
  if (!b || !AC) return null;
  const ac = AC, s = ac.createBufferSource(), g = ac.createGain();
  s.buffer = b; g.gain.value = vol * audio.volume;
  s.connect(g).connect(ac.destination); s.start(0, TRIM[key]?.[0] || 0);
  return () => { g.gain.setTargetAtTime(0, ac.currentTime, 0.05); setTimeout(() => { try { s.stop(); } catch (e) { /* schon aus */ } }, 300); };
}
// Schuss für Schnellfeuer (seit 2026-11-19, SMG): jeder Schuss startet die Aufnahme neu, der vorige wird in rund 40 ms ausgeblendet.
// So überlagern sich nicht 13 Schüsse je Sekunde mit vollem Nachhall, und am Ende einer Salve klingt der letzte Schuss ganz aus.
// group: Aufnahmen derselben Gruppe lösen einander ab (mehrere Fassungen eines Nachhalls)
const lastShotSrc: Record<string, { g: GainNode; s: AudioBufferSourceNode } | undefined> = {};
export function shotSfx(key: string, vol = 1, rate = 1, fallback?: () => void, group = key) {
  const b = want(key);
  if (!b || !AC) { fallback?.(); return false; }
  const ac = AC, t = ac.currentTime, prev = lastShotSrc[group];
  if (prev) { prev.g.gain.setTargetAtTime(0, t, 0.014); const p = prev; setTimeout(() => { try { p.s.stop(); } catch (e) { /* schon aus */ } }, 200); }
  const s = ac.createBufferSource(), g = ac.createGain();
  s.buffer = b; s.playbackRate.value = rate; g.gain.value = vol * audio.volume;
  s.connect(g).connect(ac.destination); s.start(t, TRIM[key]?.[0] || 0);
  lastShotSrc[group] = { g, s };
  return true;
}
// Handwaffen zu Fuß mit Patronen (seit 2026-11-23): Aufnahmen aus Epics Lyra Starter Game (asset-src/sound-lazy, Schlüssel w_<Art>_…;
// Paket „world“, geladen erst, wenn die Waffe angelegt ist: gunSounds). Ein Schuss besteht wie dort aus zwei Schichten: dem kurzen Knall
// (p, eine von mehreren Fassungen) und dem Nachhall (n). Der Nachhall des vorigen Schusses wird ausgeblendet, damit sich Dauerfeuer nicht
// aufschaukelt. Nachladen: Magazin heraus (out), Magazin hinein (in), Verschluss (end; die Flinte hat keinen).
export type GunKind = 'rifle' | 'pistol' | 'shotgun';
const GUN_N: Record<GunKind, [number, number]> = { rifle: [6, 3], pistol: [4, 3], shotgun: [3, 3] };
// kind fehlt: nur die allgemeinen Aufnahmen zu Fuß (w_x_…: Zielen, Waffenwechsel, Einschlag, Treffer, Abschuss, Vorbeiflug)
export function gunSounds(kind?: GunKind) { for (const k of Object.keys(window.SOUNDDATA || {})) if (k.startsWith('w_x_') || (kind && k.startsWith('w_' + kind + '_'))) want(k); }
/** eine von n Fassungen einer Aufnahme (Schlüssel + Nummer) */
export const sfxAny = (key: string, n: number, vol = 1, rate = 1, fallback?: () => void) => sfx(key + Math.floor(Math.random() * n), vol, rate, fallback);
export function gunShot(kind: GunKind, vol = 1, rate = 1, fallback?: () => void) {
  const [np, nn] = GUN_N[kind], p = 'w_' + kind + '_p' + Math.floor(Math.random() * np), n = 'w_' + kind + '_n' + Math.floor(Math.random() * nn);
  want(n);
  if (!sfx(p, vol, rate, fallback)) return false;
  shotSfx(n, vol * 0.7, rate, undefined, 'w_' + kind);
  return true;
}
export const gunPart = (kind: GunKind, part: 'out' | 'in' | 'end', vol = 0.5, fallback?: () => void) => sfx('w_' + kind + '_' + part, vol, 1, fallback);
// Explosion: eine von drei Aufnahmen, Tonhöhe leicht gestreut (rate < 1 = größer, tiefer)
export function boom(vol = 0.8, rate = 1, fallback?: () => void) { return sfx('explosion' + Math.floor(Math.random() * 3), vol, rate * (0.92 + Math.random() * 0.16), fallback); }
// Zusätzliche Schleifen neben dem Grundgeräusch (Rover, Bohrer, Drohnen, Mutterschiff, Torpedo): Lautstärke je Bild setzen, 0 blendet aus
// rate (seit 2026-11-25, Rovermotor nach Drehzahl): Tonhöhe bzw. Abspieltempo; ohne Angabe bleibt sie, wie sie ist
const loops: Record<string, { src: AudioBufferSourceNode; g: GainNode; vol: number }> = {};
export function loopVol(key: string, vol: number, rate?: number) {
  const cur = loops[key], v = Math.max(0, vol) * audio.volume;
  if (cur && rate !== undefined && AC && Math.abs(cur.src.playbackRate.value - rate) > 0.004) cur.src.playbackRate.setTargetAtTime(rate, AC.currentTime, 0.04);
  if (v < 0.002) {
    if (cur && AC) { cur.g.gain.setTargetAtTime(0, AC.currentTime, 0.15); const c = cur; setTimeout(() => { try { c.src.stop(); } catch (e) { /* schon aus */ } }, 900); delete loops[key]; }
    return;
  }
  if (cur) { if (Math.abs(cur.vol - v) > 0.004 && AC) { cur.vol = v; cur.g.gain.setTargetAtTime(v, AC.currentTime, 0.12); } return; }
  const b = want(key);
  if (!b || !AC) return;
  const s = AC.createBufferSource(), g = AC.createGain();
  s.buffer = b; s.loop = true; s.loopStart = TRIM[key][0]; s.loopEnd = TRIM[key][1];
  if (rate !== undefined) s.playbackRate.value = rate;
  g.gain.value = 0; g.gain.setTargetAtTime(v, AC.currentTime, 0.25);
  s.connect(g).connect(AC.destination); s.start(0, TRIM[key][0]);
  loops[key] = { src: s, g, vol: v };
}

// ---------- Stimmen ----------
// Eine Stimme zur Zeit; die Musik wird solange leiser. radioFx legt den Funkklang darüber (die Aufnahmen selbst sind trocken).
// Liefert die Länge in Sekunden, 0 wenn es für die Kennung keine Aufnahme gibt.
let vo: { src: AudioBufferSourceNode; g: GainNode } | null = null, voSeq = 0;
export const hasVoice = (id: string) => !!window.SOUNDDATA?.['v_' + id];
export function stopVoice() {
  voSeq++;
  if (vo && AC) { const v = vo; v.g.gain.setTargetAtTime(0, AC.currentTime, 0.04); setTimeout(() => { try { v.src.stop(); } catch (e) { /* schon aus */ } }, 250); duckMusic(1); }
  vo = null;
}
export async function voice(id: string, radioFx = false): Promise<number> {
  const key = 'v_' + id;
  if (!window.SOUNDDATA?.[key]) return 0;
  stopVoice(); stopBark();
  const seq = voSeq;
  if (!BUF[key]) await loadBuf(key);
  const b = BUF[key];
  if (!b || !AC || seq !== voSeq) return 0;
  const s = AC.createBufferSource(), g = AC.createGain();
  s.buffer = b; g.gain.value = audio.voice * Math.min(1, audio.volume * 1.4) * (radioFx ? 1.3 : 1);
  let node: AudioNode = s;
  if (radioFx) {   // schmales Band und leichte Verzerrung wie über Bordfunk
    const hp = AC.createBiquadFilter(), lp = AC.createBiquadFilter(), sh = AC.createWaveShaper(), curve = new Float32Array(257);
    hp.type = 'highpass'; hp.frequency.value = 450; lp.type = 'lowpass'; lp.frequency.value = 3100;
    for (let i = 0; i < 257; i++) { const x = i / 128 - 1; curve[i] = Math.tanh(x * 2.2) / Math.tanh(2.2); }
    sh.curve = curve; s.connect(hp); hp.connect(lp); lp.connect(sh); node = sh;
  }
  node.connect(g); g.connect(AC.destination);
  const t0 = TRIM[key]?.[0] || 0;
  s.start(0, t0);
  duckMusic(0.4);
  s.onended = () => { if (vo && vo.src === s) { vo = null; duckMusic(1); } };
  vo = { src: s, g };
  return b.duration - t0;
}

// ---------- Rufe von Figuren (Personal, Drohnen, Andockkontrolle) ----------
// Eigener Kanal neben der Geschichte: spricht gerade eine Geschichtsstimme, entfällt der Ruf; beginnt eine, verstummt er.
// Es läuft höchstens ein Ruf zur Zeit. fx: 'funk' = Bordfunk, 'robo' = metallisch (Ringmodulation und kurzer Kammhall).
// vol: 0..1 (etwa nach Entfernung). Liefert true, wenn der Ruf startet.
let bk: { src: AudioBufferSourceNode; g: GainNode; osc?: OscillatorNode } | null = null;
/** Tonkontext für eigene Klänge (kasinoTon.ts) */
export const audioCtx = () => ctx();
/** Länge einer schon geladenen Aufnahme ohne Vorlauf in Sekunden, 0 = nicht geladen */
export const rufDauer = (id: string) => { const b = BUF['v_' + id]; return b ? b.duration - (TRIM['v_' + id]?.[0] || 0) : 0; };
// Lautstärke des laufenden Rufs für die Mundbewegung (haltung.ts): Messpunkt vor dem Regler, damit Entfernung und Einstellung nichts ändern
let messer: AnalyserNode | null = null; const messDaten = new Float32Array(512);
export function rufPegel() { if (!bk || !messer) return -1; messer.getFloatTimeDomainData(messDaten); let s = 0; for (const x of messDaten) s += x * x; return Math.min(1, Math.sqrt(s / 512) * 5); }
export const rufLaeuft = () => !!bk || !!vo;
export function stopBark() {
  if (!bk || !AC) { bk = null; return; }
  const b = bk; bk = null;
  b.g.gain.setTargetAtTime(0, AC.currentTime, 0.03);
  setTimeout(() => { try { b.src.stop(); b.osc?.stop(); } catch (e) { /* schon aus */ } }, 200);
}
export async function bark(id: string, fx: '' | 'funk' | 'robo' = '', vol = 1): Promise<boolean> {
  const key = 'v_' + id;
  if (!window.SOUNDDATA?.[key] || vo || bk || vol < 0.05) return false;
  const A = ctx();
  if (!BUF[key]) await loadBuf(key);
  const b = BUF[key];
  if (!b || vo || bk) return false;
  const s = A.createBufferSource(), g = A.createGain();
  s.buffer = b; g.gain.value = audio.voice * Math.min(1, audio.volume * 1.4) * Math.min(1, vol) * (fx === 'funk' ? 1.25 : 1);
  let node: AudioNode = s, osc: OscillatorNode | undefined;
  if (fx === 'funk') {
    const hp = A.createBiquadFilter(), lp = A.createBiquadFilter(), sh = A.createWaveShaper(), curve = new Float32Array(257);
    hp.type = 'highpass'; hp.frequency.value = 500; lp.type = 'lowpass'; lp.frequency.value = 3000;
    for (let i = 0; i < 257; i++) { const x = i / 128 - 1; curve[i] = Math.tanh(x * 2.6) / Math.tanh(2.6); }
    sh.curve = curve; s.connect(hp); hp.connect(lp); lp.connect(sh); node = sh;
  } else if (fx === 'robo') {
    // Ringmodulation (Stimme × 60-Hz-Sinus) halb beigemischt, dazu ein kurzer Kammfilter für den Blechklang
    const mix = A.createGain(), ring = A.createGain(), dry = A.createGain(), dl = A.createDelay(0.05), fb = A.createGain(), hp = A.createBiquadFilter();
    osc = A.createOscillator(); osc.frequency.value = 60; ring.gain.value = 0; osc.connect(ring.gain); osc.start();
    dry.gain.value = 0.55; s.connect(dry); s.connect(ring);
    dry.connect(mix); ring.connect(mix);
    dl.delayTime.value = 0.007; fb.gain.value = 0.45; mix.connect(dl); dl.connect(fb); fb.connect(dl);
    hp.type = 'highpass'; hp.frequency.value = 220;
    const sum = A.createGain(); mix.connect(sum); dl.connect(sum); sum.connect(hp); node = hp;
  }
  if (!messer) { messer = A.createAnalyser(); messer.fftSize = 512; }
  s.connect(messer);
  node.connect(g); g.connect(A.destination);
  s.start(0, TRIM[key]?.[0] || 0);
  s.onended = () => { if (bk && bk.src === s) { bk = null; } try { osc?.stop(); } catch (e) { /* schon aus */ } };
  bk = { src: s, g, osc };
  return true;
}

// Grundgeräusch (Schleife) mit weichem Wechsel; key null = aus
let amb: { key: string; vol: number; src: AudioBufferSourceNode; g: GainNode } | null = null;
export function ambience(key: string | null, vol = 0.1) {
  if (amb && amb.key === key) { if (Math.abs(amb.vol - vol * audio.volume) > 0.002 && AC) { amb.vol = vol * audio.volume; amb.g.gain.setTargetAtTime(amb.vol, AC.currentTime, 0.4); } return; }
  if (amb && AC) { const a = amb; a.g.gain.setTargetAtTime(0, AC.currentTime, 0.35); setTimeout(() => { try { a.src.stop(); } catch (e) { /* schon aus */ } }, 2200); amb = null; }
  if (!key) return;
  const b = want(key);
  if (!b || !AC) return;   // noch nicht geladen: der nächste Aufruf startet die Schleife
  const s = AC.createBufferSource(), g = AC.createGain();
  s.buffer = b; s.loop = true; s.loopStart = TRIM[key][0]; s.loopEnd = TRIM[key][1];
  g.gain.value = 0; g.gain.setTargetAtTime(vol * audio.volume, AC.currentTime, 0.9);
  s.connect(g).connect(AC.destination); s.start(0, TRIM[key][0]);
  amb = { key, vol: vol * audio.volume, src: s, g };
}

// Dauerschleife mit weichem Ein-/Ausblenden, Lautstärke und Tonhöhe laufend steuerbar
class Loop {
  src: AudioBufferSourceNode | null = null;
  gain: GainNode | null = null;
  constructor(private key: string, private edge = 0) {}
  get ready() { return !!BUF[this.key] && !!AC; }
  set(vol: number, rate = 1) {
    if (!this.ready) return false;
    const ac = AC!, t = ac.currentTime;
    if (vol <= 0.001) { this.stop(); return true; }
    if (!this.src) {
      const [a, b] = TRIM[this.key];
      this.gain = ac.createGain();
      this.gain.gain.setValueAtTime(0, t);
      this.src = ac.createBufferSource();
      this.src.buffer = BUF[this.key];
      this.src.loop = true;
      this.src.loopStart = a + this.edge; this.src.loopEnd = b - this.edge;
      this.src.connect(this.gain).connect(ac.destination);
      this.src.start(t, a + this.edge);
    }
    this.src.playbackRate.setTargetAtTime(rate, t, 0.12);
    this.gain!.gain.setTargetAtTime(vol * audio.volume, t, 0.06);
    return true;
  }
  stop() {
    if (!this.src || !AC) return;
    const t = AC.currentTime, s = this.src, g = this.gain!;
    g.gain.cancelScheduledValues(t);
    g.gain.setValueAtTime(g.gain.value, t);
    g.gain.linearRampToValueAtTime(0, t + 0.12);
    s.stop(t + 0.15);
    this.src = null; this.gain = null;
  }
}
const laserLoop = new Loop('laser'), boosterLoop = new Loop('booster', 0.25);

// Bergbaulaser: Tonhöhe steigt mit der Hitze
export function laserSound(on: boolean, heat = 0) {
  if (!laserLoop.ready) return false;
  if (on) laserLoop.set(0.55, 0.92 + 0.28 * Math.min(1, heat / 100)); else laserLoop.stop();
  return true;
}
// Antrieb: leises Brummen im Leerlauf, laut bei Schub; Tonhöhe folgt der Geschwindigkeit
export function boosterSound(on: boolean, thrust = 0, speedFrac = 0, jump = 0) {
  if (!on) { boosterLoop.stop(); return; }
  boosterLoop.set(0.07 + 0.3 * thrust + 0.35 * jump, 0.8 + 0.25 * speedFrac + 0.5 * jump);
}
// Einzelschuss der Bordkanone: nur der kurze Anfang der Aufnahme, leicht variiert
let lastShot = 0;
export function gunSound(vol = 1, pitch = 1) {   // pitch: schwere Kanonen klingen tiefer (bolts.ts)
  const b = BUF.gun;
  if (!b || !AC) return false;
  const ac = AC, t = ac.currentTime;
  if (t - lastShot < 0.05) return true;     // bei sehr schnellem Feuer nicht jede Kugel einzeln
  lastShot = t;
  const s = ac.createBufferSource(), g = ac.createGain(), start = TRIM.gun[0], len = 0.36;
  s.buffer = b;
  s.playbackRate.value = (0.94 + Math.random() * 0.14) * pitch;
  g.gain.setValueAtTime(0.32 * vol * audio.volume, t);
  g.gain.setTargetAtTime(0, t + len * 0.55, 0.06);
  s.connect(g).connect(ac.destination);
  s.start(t, start, len + 0.2);
  return true;
}
export const hasLaserSound = () => !!BUF.laser;

// ---------- Geräusche aus dem All ----------
// Ferrox, Gefechte vor der Station, Explosionen, zerbrechende Asteroiden, der Alarmton bei Ferrox-Kontakt. Die Welt läuft weiter, während der
// Pilot zu Fuß in einer Station, im eigenen Schiff oder in einem Wrack ist; bis Alpha 1.19 hörte er dort alles, als säße er im Cockpit.
// main.ts setzt outside.muted je Bild; combat.ts, npc.ts und world.ts nutzen die Fassungen mit „Out“. Funksprüche (Text) kommen weiter an.
// Seit 2026-11-19 zusätzlich: k = Grunddämpfung (zu Fuß oder im Rover auf einem Planeten liegt das Gefecht oben am Himmel, main.ts setzt 0,3),
// at = Ort des Hörers (Kamera, je Bild aus main.ts). outVol(x, y, z) gibt den Faktor nach Entfernung: Explosionen und Todesschreie der Ferrox
// klangen vorher überall im Sektor gleich laut (Kapitel 2 am Boden von Schlacke Prime: Abschüsse der Patrouillen hoch über dem Spieler).
export const outside = { muted: false, k: 1, at: { x: 0, y: 0, z: 0 } };
export function outVol(x: number, y: number, z: number, ref = 450) {
  const a = outside.at, d = Math.hypot(x - a.x, y - a.y, z - a.z) / ref;
  return outside.muted ? 0 : 1 / (1 + d * d);
}
export const sndOut: typeof snd = (f, d, type, v, slide) => { if (!outside.muted) snd(f, d, type, (v ?? 0.04) * outside.k, slide); };
export const sfxOut: typeof sfx = (key, vol, rate, fallback) => (outside.muted ? false : sfx(key, (vol ?? 1) * outside.k, rate, fallback));
export const boomOut: typeof boom = (vol, rate, fallback) => (outside.muted ? false : boom((vol ?? 0.8) * outside.k, rate, fallback));
export const gunSoundOut: typeof gunSound = (vol, pitch) => (outside.muted ? true : gunSound((vol ?? 1) * outside.k, pitch));
export const audioDebug = () => ({ musicEl: music, musicMode, musicSrc: music?.src || '', musicPlaying: !!music && !music.paused, musicTime: music?.currentTime || 0, musicDur: music?.duration || 0, loaded: Object.keys(BUF), trim: TRIM, ctx: AC?.state });

// ---------------- Freischalten nach der ersten Eingabe ----------------
let unlocked = false;
function unlock() {
  if (unlocked) return;
  unlocked = true;
  try { ctx().resume(); } catch (e) { /* ignorieren */ }
  startMusic();
}
addEventListener('pointerdown', unlock, { capture: true });
addEventListener('keydown', unlock, { capture: true });
for (const k of ['laser', 'booster', 'gun']) loadBuf(k);
