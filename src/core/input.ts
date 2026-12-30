import { gl, view } from './engine';

export const keys: Record<string, boolean> = {};
export const mouse = { x: innerWidth / 2, y: innerHeight / 2, down: false, right: false, vor: false };      // right: rechte Taste gehalten (zu Fuß: Zielen); vor: vordere Seitentaste gehalten (haltezoom.ts)
export const actions = { rocket: false };
// Freie Kamera im Flug: free = Maus dreht die Kamera statt das Schiff (dx/dy sammeln die Bewegung), mid = mittlere Maustaste, wheel = Mausrad-Schritte
export const look = { free: false, dx: 0, dy: 0, mid: false, wheel: 0 };
// Direkte Lenkung im Flug (seit 2026-11-18): Zeiger eingefangen, die Mausbewegung sammelt sich hier und dreht das Schiff (player.ts)
export const steer = { dx: 0, dy: 0 };
const handlers: ((code: string) => void)[] = [];
// Fotomodus (fotomodus.ts): Solange sperre.an gilt, gehören Tasten, Maus und Mausrad der Fotokamera und nicht dem Spiel
// (sonst würde W zugleich das Schiff beschleunigen und ein Klick feuern). Die Tasten-Handler (onKey) laufen trotzdem.
export const sperre = { an: false, keys: {} as Record<string, boolean>, dx: 0, dy: 0, wheel: 0 };

export function onKey(h: (code: string) => void) { handlers.push(h); }
export function centerMouse() { mouse.x = view.W / 2; mouse.y = view.H / 2; }
export function releaseAll() { for (const k in keys) keys[k] = false; for (const k in sperre.keys) sperre.keys[k] = false; mouse.down = false; mouse.right = false; mouse.vor = false; actions.rocket = false; look.mid = false; }

addEventListener('keydown', e => {
  const tag = (e.target as HTMLElement)?.tagName;
  if (tag === 'INPUT' || tag === 'SELECT') return;
  if (sperre.an) sperre.keys[e.code] = true; else keys[e.code] = true;
  if (e.code === 'Space' || e.code === 'Tab' || e.code === 'F1' || e.code === 'F2' || e.code === 'F3') e.preventDefault();
  // Strg ist im Flug „runter“: Browser-Kürzel wie Strg+S oder Strg+D abfangen (Strg+W lässt sich nicht abfangen)
  if (e.ctrlKey && !e.altKey && document.body.classList.contains('playing') && e.code.startsWith('Key')) e.preventDefault();
  if ((e.code === 'AltLeft' || e.code === 'AltRight') && document.body.classList.contains('playing')) e.preventDefault();      // Alt halten: alle Namen im All (hud.ts); sonst holt der Browser sein Menü
  if (e.repeat) return;
  for (const h of handlers) h(e.code);
});
addEventListener('keyup', e => { keys[e.code] = false; sperre.keys[e.code] = false; if ((e.code === 'AltLeft' || e.code === 'AltRight') && document.body.classList.contains('playing')) e.preventDefault(); });
gl.addEventListener('mousemove', e => {
  if (sperre.an) { if (document.pointerLockElement === gl) { sperre.dx += e.movementX || 0; sperre.dy += e.movementY || 0; } return; }
  // freie Kamera: der Zeiger fürs Lenken bleibt stehen, die Bewegung dreht nur die Kamera
  if (look.free) { look.dx += e.movementX || 0; look.dy += e.movementY || 0; return; }
  if (document.pointerLockElement === gl) { steer.dx += e.movementX || 0; steer.dy += e.movementY || 0; return; }
  mouse.x = e.clientX; mouse.y = e.clientY;
});
gl.addEventListener('wheel', e => { if (sperre.an) sperre.wheel += Math.sign(e.deltaY); else look.wheel += Math.sign(e.deltaY); e.preventDefault(); }, { passive: false });
gl.addEventListener('mousedown', e => {
  if (sperre.an) { if (e.button === 1) e.preventDefault(); return; }
  if (e.button === 0) mouse.down = true;
  if (e.button === 2) { actions.rocket = true; mouse.right = true; }
  if (e.button === 1) { look.mid = true; e.preventDefault(); }   // kein automatisches Scrollen
  if (e.button === 4) mouse.vor = true;
});
gl.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('mouseup', e => { if (e.button === 0) mouse.down = false; if (e.button === 2) mouse.right = false; if (e.button === 1) look.mid = false; if (e.button === 4) mouse.vor = false; });
// Seitentasten der Maus: Der Browser blättert damit im Verlauf vor und zurück und würde das Spiel verlassen
for (const art of ['mousedown', 'mouseup', 'auxclick'] as const) addEventListener(art, e => { if (e.button > 2) e.preventDefault(); });
document.addEventListener('mouseleave', centerMouse);
addEventListener('blur', () => { releaseAll(); centerMouse(); });
