// Erzeugt plan.json für schnitt.py: node plan.cjs <name> <hoch?>
const fs = require('fs'), path = require('path');
const D = __dirname, name = process.argv[2] || 'trailer', hoch = process.argv[3] === 'hoch';
const B = 12;   // Überblendung in Bildern
const T = {   // Schnittfolgen: [ordner, von, bis, tafel?]
  trailer: [
    ['s02', 0, 480, ['t01', 't02']], ['s03', 120, 480, 't03'], ['s04', 100, 340, 't04'], ['s07', 0, 300, 't05'],
    ['s09', 100, 340, 't06'], ['s10', 0, 240], ['s12', 0, 220, 't07'], ['s13', 0, 240, 't08'],
    ['s15', 60, 420, 't09'], ['s18', 60, 780, ['t10', 'ende']],
  ],
  kurz30: [
    ['s03', 180, 420, 't03'], ['s07', 60, 300], ['s09', 120, 300], ['s10', 0, 180],
    ['s13', 0, 240, 't07'], ['s15', 120, 420, 't09'], ['s18', 240, 720, ['ende']],
  ],
  kurz15: [
    ['s03', 300, 420], ['s07', 150, 300], ['s13', 0, 180], ['s15', 180, 420], ['s18', 420, 720, ['ende']],
  ],
};
Object.assign(T, {
  hoch1: [['h18', 0, 600, ['h1', 'ende']]],
  hoch2: [['h15', 0, 600, ['h2', 'ende']]],
  hoch3: [['s10', 0, 300, 'h3'], ['s09', 100, 400, ['ende']]],
  hoch4: [['s13', 0, 300, 'h4'], ['s12', 0, 220], ['h15', 300, 600, ['ende']]],
  hoch5: [['h07', 0, 360, 'h5'], ['h18', 300, 600, ['ende']]],
});
const clips = [], texte = []; let t = 0;
T[name].forEach((c, i) => {
  const bl = i ? B : 0, start = t - bl, len = c[2] - c[1];
  clips.push({ dir: c[0], von: c[1], bis: c[2], blende: bl });
  const tf = c[3] ? [].concat(c[3]) : [];
  tf.forEach((n, k) => {
    const ende = n === 'ende';
    const slot = len / tf.length, ab = Math.round(start + k * slot + (ende ? 30 : 18));
    const dauer = Math.round(ende ? (start + len) - ab + 2 : Math.min(slot - 36, 230));
    texte.push({ png: `tafeln${hoch ? '_hoch' : ''}/${n}.png`, ab, dauer, blende: ende ? 40 : 14 });
  });
  t = start + len;
});
const plan = { fps: 60, w: hoch ? 1080 : 1920, h: hoch ? 1920 : 1080, fill: hoch, root: path.join(D, 'video'),
  out: path.join(D, 'video', 'fertig', `${name}${hoch ? '_hoch' : ''}.mp4`), clips, texte, schwarz_anfang: 12, schwarz_ende: 30, einblenden: 24, ausblenden: 40, qualitaet: name === 'trailer' ? 'HIGH' : 'MEDIUM' };
fs.mkdirSync(path.join(D, 'video', 'fertig'), { recursive: true });
fs.writeFileSync(path.join(D, `plan_${name}${hoch ? '_hoch' : ''}.json`), JSON.stringify(plan, null, 1));
console.log(name, hoch ? 'hoch' : 'quer', (t / 60).toFixed(1), 's');
