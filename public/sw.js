// =====================================================================================
// Letzte Crew – Service Worker: behält die Spieldaten dauerhaft auf diesem Gerät.
//  - Spieldaten (assets/…, Dateinamen mit Prüfsumme): erst aus dem Speicher, sonst laden und ablegen.
//    Ändert sich eine Datei, hat sie einen neuen Namen; alte räumt das Spiel nach dem Start weg (assets.ts).
//  - Seite, Code, Paketliste: erst aus dem Netz (immer aktuell), ohne Netz aus dem Speicher (Einzelspieler offline).
//  - Musik (wird gestreamt), Mehrspieler und Statusseite gehen unverändert durch.
// =====================================================================================
const ASSETS = 'lc-assets-v1', SHELL = 'lc-shell-v1';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== ASSETS && k !== SHELL) await caches.delete(k);
  await self.clients.claim();   // gleich beim ersten Besuch die Seite übernehmen, damit schon der erste Download gespeichert wird
})()));

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;                                   // Schriften usw.
  const p = url.pathname;
  if (p.includes('/music/') || p.endsWith('/ws') || p.endsWith('/status')) return;
  if (p.includes('/assets/') && !p.endsWith('/manifest.json')) { e.respondWith(cacheFirst(e, req, p)); return; }
  e.respondWith(networkFirst(req));
});

// Der Dateiname trägt die ersten 10 Stellen der SHA-1-Summe des Inhalts (scripts/build-assets.mjs). Abgelegt wird nur, was dazu passt:
// Bis 23.12.2026 blieben abgebrochene Downloads für immer gespeichert (Bild mit 0 Byte, das Deck der Bastion fiel auf die alte Fassung zurück).
const summe = p => (p.match(/\.([0-9a-f]{10})\.\w+$/) || [])[1];
async function heil(buf, soll) {
  if (!soll) return true;
  const h = new Uint8Array(await crypto.subtle.digest('SHA-1', buf));
  return [...h.slice(0, 5)].map(x => x.toString(16).padStart(2, '0')).join('') === soll;
}
async function ablegen(c, url, buf, typ) {
  try { await c.put(url, new Response(buf, { headers: typ ? { 'Content-Type': typ } : {} })); } catch { /* Speicher voll: nächstes Mal wieder aus dem Netz */ }
}
async function cacheFirst(e, req, pfad) {
  const c = await caches.open(ASSETS);
  const hit = await c.match(req, { ignoreVary: true });
  if (hit) return hit;
  const soll = summe(pfad);
  // Ladebalken (assets.ts, fetchFile): sofort durchreichen, damit er gleichmäßig läuft. Die Seite zählt die Bytes und versucht es selbst noch einmal.
  if (req.headers.has('X-LC-Strom')) {
    const r = await fetch(req);
    if (r.status === 200) {
      const k = r.clone(), typ = r.headers.get('Content-Type');
      e.waitUntil(k.arrayBuffer().then(async b => { if (await heil(b, soll)) await ablegen(c, req.url, b, typ); }).catch(() => {}));
    }
    return r;
  }
  // Alle anderen (Bilder, Modelle, Klänge im Spiel): ganz laden, prüfen, bei Abbruch bis zu zweimal neu holen, am Browser-Zwischenspeicher vorbei
  for (let v = 0; ; v++) {
    try {
      const r = await fetch(req, v ? { cache: 'reload' } : undefined);
      if (r.status !== 200) return r;
      const typ = r.headers.get('Content-Type'), b = await r.arrayBuffer();
      if (await heil(b, soll)) {
        e.waitUntil(ablegen(c, req.url, b.slice(0), typ));
        return new Response(b, { headers: typ ? { 'Content-Type': typ } : {} });
      }
      if (v >= 2) return Response.error();
    } catch (err) { if (v >= 2) throw err; }
    await new Promise(r => setTimeout(r, 500 * (v + 1)));
  }
}
async function networkFirst(req) {
  const c = await caches.open(SHELL);
  try {
    const r = await fetch(req);
    if (r.ok && r.status === 200) c.put(req, r.clone());
    return r;
  } catch (err) {
    const hit = await c.match(req, { ignoreSearch: true, ignoreVary: true });
    if (hit) return hit;
    throw err;
  }
}
