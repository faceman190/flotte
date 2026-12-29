// Gleicht eine Sprachaufnahme beim Laden in der Lautstärke an (docs/kasino.md): Die Dateien aus ElevenLabs liegen bis zu 20 dB auseinander.
// Gemessen wird die empfundene Lautheit nach ITU-R BS.1770 (K-Filter, Blöcke von 400 ms, Tore), nicht die Spitze.
const ZIEL = -20;          // LUFS, wie der Median der übrigen Stimmen im Spiel
const REST = 0.15;         // so viel vom Unterschied bleibt stehen: Gemurmel etwas leiser, Jubel etwas lauter
const MITTE = -23;         // Median der Kasino-Aufnahmen
const HOECHST = 16;        // dB, mehr wird nie angehoben (sonst käme das Rauschen mit)
const DECKE = 10 ** (-1 / 20);   // Spitzen bleiben unter -1 dB
const dB = (e: number) => -0.691 + 10 * Math.log10(e + 1e-12);

export function lautheit(d: Float32Array, rate: number) {
  const schritt = Math.round(rate / 10), n = Math.max(4, Math.ceil(d.length / schritt)), teil = new Float64Array(n);
  let a1 = 0, a2 = 0, b1 = 0, b2 = 0;   // zwei Filter hintereinander: Höhen anheben, Tiefen weg (Werte für 48 kHz, bei 44,1 kHz unter 0,3 dB daneben)
  for (let i = 0; i < d.length; i++) {
    const w = d[i] + 1.69065929318241 * a1 - 0.73248077421585 * a2, y = 1.53512485958697 * w - 2.69169618940638 * a1 + 1.19839281085285 * a2; a2 = a1; a1 = w;
    const v = y + 1.99004745483398 * b1 - 0.99007225036621 * b2, z = v - 2 * b1 + b2; b2 = b1; b1 = v;
    teil[(i / schritt) | 0] += z * z;
  }
  let bl: number[] = []; for (let i = 0; i + 4 <= n; i++) bl.push((teil[i] + teil[i + 1] + teil[i + 2] + teil[i + 3]) / (schritt * 4));
  const mittel = () => bl.reduce((s, x) => s + x, 0) / Math.max(1, bl.length);
  bl = bl.filter(e => dB(e) > -70); const tor = dB(mittel()) - 10; bl = bl.filter(e => dB(e) > tor);
  return dB(mittel());
}

/** Hebt oder senkt die Aufnahme an Ort und Stelle und fängt Spitzen weich ab. Gibt die Verstärkung in dB zurück. */
export function angleichen(b: AudioBuffer) {
  const l = lautheit(b.getChannelData(0), b.sampleRate); if (!(l > -70)) return 0;
  const plus = Math.min(HOECHST, ZIEL + REST * (l - MITTE) - l), g = 10 ** (plus / 20), kan = Array.from({ length: b.numberOfChannels }, (_, i) => b.getChannelData(i));
  // Begrenzer in Stücken von 64 Werten: je Stück die nötige Verstärkung, davor in etwa 4 ms hinunter, danach in etwa 80 ms wieder hinauf
  const S = 64, n = Math.ceil(b.length / S), v = new Float32Array(n + 1).fill(g), an = g * S / (0.004 * b.sampleRate), ab = g * S / (0.08 * b.sampleRate);
  for (let i = 0; i < n; i++) { let p = 0; for (const d of kan) for (let j = i * S, e = Math.min(b.length, j + S); j < e; j++) { const x = Math.abs(d[j]); if (x > p) p = x; } if (p * g > DECKE) { const q = DECKE / p; if (q < v[i]) v[i] = q; if (q < v[i + 1]) v[i + 1] = q; } }
  for (let i = 1; i <= n; i++) v[i] = Math.min(v[i], v[i - 1] + ab); for (let i = n - 1; i >= 0; i--) v[i] = Math.min(v[i], v[i + 1] + an);
  for (const d of kan) for (let i = 0; i < n; i++) { const k = (v[i + 1] - v[i]) / S; for (let j = 0, o = i * S; j < S && o < d.length; j++, o++) d[o] *= v[i] + k * j; }
  return plus;
}
