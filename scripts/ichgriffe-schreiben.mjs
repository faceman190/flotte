// schreibt src/data/ichgriffe.ts aus scripts/ichgriffe.json (docs/ichsicht.md, „Griffe rechnen“): node scripts/ichgriffe-schreiben.mjs
import fs from 'fs';
const G=JSON.parse(fs.readFileSync(new URL('./ichgriffe.json',import.meta.url),'utf8')); let s='';
for(const m in G){ s+='  '+m+': {\n'; for(const l in G[m]) s+='    '+l+': ['+[0,1].map(h=>JSON.stringify(G[m][l][h]||G[m][l][1-h])).join(',\n      ')+'],\n'; s+='  },\n'; }
fs.writeFileSync('src/data/ichgriffe.ts', '// erzeugt (docs/ichsicht.md, „Griffe rechnen“) – nicht von Hand ändern\n// Modell → Lage (data/ichwaffen.ts) → [bloße Hand, Handschuh] → Ort, Drehung, 20 Winkel der Finger wie in data/griffe.ts\nexport const ICH_GRIFFE: Record<string, Record<string, number[][]>> = {\n'+s+'};\n');