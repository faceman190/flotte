import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { execSync } from 'node:child_process';

// Stand im Hauptmenü unter der Versionsnummer: Datum und Kennung des letzten Commits, bei jedem Bau von selbst. Die Nummer davor steht in index.html
// und steigt von Hand mit jeder Auslieferung, die Neues bringt (Commit „Alpha x.y: …“).
function stand() {
  try {
    const [t, h] = execSync('git log -1 --format="%ct %h"', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim().split(' ');
    return `Stand ${new Date(+t * 1000).toLocaleString('de-DE', { timeZone: 'Europe/Berlin', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })} · ${h}`;
  } catch { return 'ohne Stand'; }
}

// Ein einziges HTML mit eingebettetem Code (Artifact-tauglich); Spieldaten liegen als Dateien in public/assets.
// Ziel es2022: der Start wartet mit „await“ auf das Grundpaket (src/core/boot.ts).
export default defineConfig({
  base: './',
  plugins: [{ name: 'stand', transformIndexHtml: html => html.replace('%STAND%', process.argv.includes('build') ? stand() : 'Entwicklung') }, viteSingleFile()],
  build: { target: 'es2022', chunkSizeWarningLimit: 4000, assetsDir: '_app' },   // assets/ gehört den Spieldaten
  // Build-Ausgaben und Rohdaten nicht beobachten: beim Packen sperrt Windows dort kurz Dateien, das brachte den Dev-Server zum Absturz
  server: { watch: { ignored: ['**/dist/**', '**/dist-artifact/**', '**/asset-src/**', '**/server/data/**'] } },
});
