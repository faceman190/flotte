// Sprecherliste der „Feierabend“: node scripts/kasino-stimmen.mjs [liste.json]
// Schreibt docs/voice/kasino.md aus src/data/kasinoSprueche.ts und nennt die Zeichenzahl je Sprecher (eleven_v4: 1 Credit je Zeichen samt Regie, eine Fassung je Satz).
// Mit liste.json zusätzlich alle Aufträge {id, wer, prompt} für die Aufnahme; was in asset-src/voice/kasino/ schon liegt, fehlt darin.
import { writeFileSync, existsSync } from 'node:fs';
import { registerHooks, stripTypeScriptTypes } from 'node:module';
import { readFileSync } from 'node:fs';
if (registerHooks) registerHooks({ load: (u, c, n) => (u.endsWith('.ts') ? { format: 'module', shortCircuit: true, source: stripTypeScriptTypes(readFileSync(new URL(u), 'utf8')) } : n(u, c)) });
const { alleSprueche } = await import('../src/data/kasinoSprueche.ts');
const WER = { ruben: 'Ruben, Markenkasse', lorenz: 'Lorenz, Preisschalter', falk: 'Falk, Tisch 1', jaro: 'Jaro, Tisch 2', marek: 'Marek, Tisch 3', bosse: 'Bosse, Bar', gast_m: 'Gäste, männlich', gast_w: 'Gäste, weiblich', durchsage: 'Durchsage' };
// Stimmen aus der ElevenLabs-Bibliothek: Kennung und Name. Vor der Aufnahme je Stimme den Preis schätzen lassen, manche kosten mehr als 1 Credit je Zeichen
const STIMME = { ruben: ['KJGvwDt0zADAAvDmMQEN', 'Leon'], lorenz: ['yR6YPi6ytQSGBZ0uKFQl', 'Heribert'], falk: ['wrzaBpF1hWiYUOrJNDAX', 'Kai'], jaro: ['K8Fi559G4NntrHtqsKhK', 'Daniel'], marek: ['AOQIL2FwgPJagTXsNDfb', 'Harvey'],
  bosse: ['okzH9UkgTIRGZ8GLsj40', 'Dr.zerK'], gast_m: ['5E7eLPuxPjnAWDRiuU0r', 'Felix'], gast_w: ['xciokMVqDjQfqVZMjsxz', 'Kathi'], durchsage: ['gVOibprogMfmHVVyo5r6', 'Corinna'] };
const l = alleSprueche(), ids = new Set(l.map(x => x[1].id)); if (ids.size !== l.length) throw new Error('Kennung doppelt');
const prompt = s => `[${s.regie}] ${s.text}`, sum = {}, md = [];
for (const [w, s] of l) { const z = (sum[w] ||= { n: 0, zeichen: 0, text: 0, zeilen: [] }); z.n++; z.zeichen += prompt(s).length; z.text += s.text.length; z.zeilen.push(`| ${s.id} | ${prompt(s)} |`); }
const ges = Object.values(sum).reduce((a, z) => ({ n: a.n + z.n, zeichen: a.zeichen + z.zeichen, text: a.text + z.text }), { n: 0, zeichen: 0, text: 0 });
md.push('# Stimmen auf dem Spieldeck der „Feierabend“', '', 'Erzeugt von `scripts/kasino-stimmen.mjs` aus `src/data/kasinoSprueche.ts` – Texte dort ändern, nicht hier.', 'Ablage der Aufnahmen: `asset-src/voice/kasino/<Kennung>.mp3`, danach `npm run assets`. Fehlt eine Aufnahme, steht der Satz still in der Sprechblase.', '', '| Sprecher | Sätze | Zeichen mit Regie | nur Text |', '|---|---|---|---|');
for (const w in WER) md.push(`| ${WER[w]} | ${sum[w].n} | ${sum[w].zeichen} | ${sum[w].text} |`); md.push(`| **Summe** | **${ges.n}** | **${ges.zeichen}** | **${ges.text}** |`);
for (const w in WER) md.push('', `## ${WER[w]}`, '', `Stimme: ${STIMME[w][1]} (\`${STIMME[w][0]}\`)`, '', '| Kennung | Text |', '|---|---|', ...sum[w].zeilen);
writeFileSync(new URL('../docs/voice/kasino.md', import.meta.url), md.join('\n') + '\n');
if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify(l.filter(([, s]) => !existsSync(new URL(`../asset-src/voice/kasino/${s.id}.mp3`, import.meta.url))).map(([wer, s]) => ({ id: s.id, wer, voice_id: STIMME[wer][0], prompt: prompt(s) })), null, 1));
console.table(Object.fromEntries(Object.entries(sum).map(([w, z]) => [w, { n: z.n, zeichen: z.zeichen, text: z.text }]))); console.log(ges);
