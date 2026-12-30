import { mouse } from '../core/input';

// =====================================================================================
// Halte-Zoom zu Fuß (seit 2026-12-30, Wunsch von Face, wie in Arma 3): Solange die vordere Seitentaste der Maus (Maustaste 5, im Browser
// button 4 = „vorwärts“) gehalten wird, holt die Kamera das Bild leicht heran. Ich- und Außensicht, Planet, Mine, Station, Schiff und
// Außenbordeinsatz. Unabhängig von der Waffe: Er zieht sie nicht, ändert die Streuung nicht und multipliziert sich mit dem Zielen.
// Stellschrauben: ENG = Bildausschnitt gegenüber der normalen Sicht (0,7 = gut 1,4-fach), ZEIT = Sekunden zum Heranholen.
// =====================================================================================
const ENG = 0.7, ZEIT = 0.16;
let k = 0;
/** je Bild vor der Kamera (main.ts); an: zu Fuß unterwegs und nicht gefallen */
export function haltezoomTakt(dt: number, an: boolean) { k = Math.min(1, Math.max(0, k + (an && mouse.vor ? 1 : -1) * dt / ZEIT)); }
/** Bildausschnitt 1..ENG, weich. Zugleich der Faktor für die Maus: Dieselbe Handbewegung schiebt das Bild am Schirm gleich weit */
export const haltezoom = () => 1 + (ENG - 1) * k * k * (3 - 2 * k);
/** Sichtfeld (Grad, senkrecht) mit Halte-Zoom */
export const zoomFov = (fov: number) => (k > 0 ? 2 * Math.atan(Math.tan(fov * Math.PI / 360) * haltezoom()) * 180 / Math.PI : fov);
