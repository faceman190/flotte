import { audio, audioCtx, sfx } from './audio';

// Geräusche des Kasinos (docs/kasino.md, Abschnitt „Klang“): Karten, Marken, Gläser, Kugel, Münze, Automat. Es spielen die Aufnahmen ka_*
// (asset-src/sound-lazy); solange sie nicht geladen sind, springen die gerechneten Geräusche unten ein: gefiltertes Rauschen und kurze Töne.
// Art: [Aufnahme, Fassungen (0 = ohne Nummer), Lautstärke, Streuung der Tonhöhe]
const AUFNAHME: Record<string, [string, number, number, number?]> = {
  karte: ['karte', 2, 0.75], aufdecken: ['aufdecken', 2, 0.8], riffeln: ['riffeln', 0, 0.7], faecher: ['faecher', 0, 0.65],
  marke: ['marke', 3, 0.8, 0.12], marken: ['marken', 2, 0.8], kasse: ['kasse', 0, 0.85], glas: ['glas', 2, 0.7], giessen: ['giessen', 0, 0.7], schuetteln: ['schuetteln', 2, 0.75], schluck: ['schluck', 2, 0.6],
  taste: ['taste', 0, 0.45], klopf: ['klopf', 0, 0.8], klatsch: ['klatsch', 2, 0.7],
  kugel_klack: ['kugel_klack', 3, 0.75, 0.2], kugel_fach: ['kugel_fach', 0, 0.9], muenze_wurf: ['muenze_wurf', 0, 0.7], muenze_fall: ['muenze_fall', 0, 0.8],
  automat_start: ['automat_start', 0, 0.8], automat_stopp: ['automat_stopp', 0, 0.8, 0], automat_gewinn: ['automat_gewinn', 0, 0.9, 0],
  gewinn: ['gewinn', 0, 0.75, 0], verloren: ['verloren', 0, 0.6, 0], jubel: ['jubel', 0, 0.6], gong: ['gong', 0, 0.45, 0],
};
/** Aufnahme abspielen; tempo: Tonhöhe. false: noch nicht geladen, dann läuft ersatz */
export function kasinoKlang(art: string, nah = 1, tempo = 1, ersatz?: () => void): boolean {
  const a = AUFNAHME[art]; if (!a || audio.volume <= 0 || nah < 0.12) return false; const [k, n, v, streu = 0.06] = a;
  return sfx('ka_' + k + (n ? Math.floor(Math.random() * n) : ''), v * nah * nah, tempo * (1 - streu / 2 + Math.random() * streu), ersatz);
}
let rausch: AudioBuffer | null = null;
function schlag(A: AudioContext, ziel: AudioNode, t: number, d: number, v: number, f: number, q: number, typ: BiquadFilterType = 'bandpass', an = 0.002) {
  if (!rausch) { rausch = A.createBuffer(1, A.sampleRate, A.sampleRate); const x = rausch.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; }
  const s = A.createBufferSource(), b = A.createBiquadFilter(), g = A.createGain(); s.buffer = rausch; b.type = typ; b.frequency.value = f; b.Q.value = q;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + an); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(b); b.connect(g); g.connect(ziel); s.start(t, Math.random() * 0.5, d + 0.02);
}
function klang(A: AudioContext, ziel: AudioNode, t: number, f: number, d: number, v: number) { const o = A.createOscillator(), g = A.createGain(); o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(ziel); o.start(t); o.stop(t + d); }
/** nah: 0..1 (1 = direkt davor) */
export function kasinoTon(art: string, nah = 1) {
  if (audio.volume <= 0 || nah < 0.12 || kasinoKlang(art, nah)) return;
  try {
    const A = audioCtx(), t = A.currentTime + 0.01, z = A.createGain(), r = () => 0.9 + Math.random() * 0.2; z.gain.value = audio.volume * nah * nah * 1.1; z.connect(A.destination); setTimeout(() => z.disconnect(), 3500);
    switch (art) {
      case 'karte': case 'aufdecken': schlag(A, z, t, 0.07, 0.16, 3600 * r(), 0.8); schlag(A, z, t + 0.05, 0.03, 0.1, 1500, 1); break;
      case 'riffeln': for (let i = 0; i < 22; i++) schlag(A, z, t + i * 0.019 + Math.random() * 0.004, 0.016, 0.07 + i * 0.002, 2500 + i * 60, 1.4); break;
      case 'faecher': schlag(A, z, t, 0.6, 0.07, 4200, 0.7, 'bandpass', 0.12); for (let i = 0; i < 16; i++) schlag(A, z, t + i * 0.036, 0.012, 0.04, 3200, 2); break;
      case 'marke': case 'marken': for (const k of [0, 0.045, 0.085]) { klang(A, z, t + k, 3150 * r(), 0.05, 0.05); klang(A, z, t + k, 4720 * r(), 0.035, 0.03); schlag(A, z, t + k, 0.02, 0.06, 2600, 2); } break;
      case 'glas': klang(A, z, t, 2350 * r(), 0.22, 0.035); klang(A, z, t, 5280 * r(), 0.12, 0.018); schlag(A, z, t, 0.03, 0.05, 900, 1); break;
      case 'schuetteln': schlag(A, z, t, 0.09, 0.16, 3100 * r(), 0.7); for (let i = 0; i < 3; i++) klang(A, z, t + Math.random() * 0.05, 1900 + Math.random() * 1400, 0.05, 0.018); break;
      case 'giessen': for (let i = 0; i < 26; i++) { const k = i * 0.045; schlag(A, z, t + k, 0.06, 0.04, 700 + i * 45 + Math.random() * 300, 6); } schlag(A, z, t, 1.2, 0.02, 2200, 0.5, 'bandpass', 0.1); break;
      case 'taste': schlag(A, z, t, 0.02, 0.05, 2100 * r(), 1.5); break;
      case 'klopf': schlag(A, z, t, 0.06, 0.3, 190, 1.2, 'lowpass'); schlag(A, z, t, 0.02, 0.05, 1200, 1); break;
      case 'klatsch': schlag(A, z, t, 0.06, 0.22, 1300 * r(), 0.9); schlag(A, z, t, 0.03, 0.12, 2700, 0.8); break;
    }
  } catch (e) { /* Audio nicht verfügbar */ }
}
