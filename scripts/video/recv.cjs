// Nimmt Bilder aus dem Spiel an: POST /save?f=ordner/datei.jpg → video/ordner/datei.jpg
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, 'video');
http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS'); res.setHeader('Access-Control-Allow-Headers', '*'); res.setHeader('Access-Control-Allow-Private-Network', 'true');
  if (req.method === 'OPTIONS') { res.end(); return; }
  const u = new URL(req.url, 'http://x');
  const f = (u.searchParams.get('f') || '').replace(/\.\./g, '');
  if (req.method !== 'POST' || !f) { res.statusCode = 400; res.end('nein'); return; }
  const ziel = path.join(ROOT, f);
  fs.mkdirSync(path.dirname(ziel), { recursive: true });
  const teile = [];
  req.on('data', d => teile.push(d));
  req.on('end', () => { fs.writeFileSync(ziel, Buffer.concat(teile)); res.end('ok'); });
}).listen(5190, () => console.log('recv 5190 ->', ROOT));
