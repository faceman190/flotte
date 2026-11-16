import { defineConfig } from 'vite';

// WebGPU-Probe (docs/webgpu-probe.md): eigene Seite im Ordner probe/, eigener Port. Hier steht „three“ für den WebGPU-Bau von three,
// auch für die Lader aus three/addons. Das Spiel selbst (vite.config.ts) bleibt beim bisherigen Renderer.
// Aufruf: npm run probe  →  http://localhost:5182/
export default defineConfig({
  root: 'probe',
  publicDir: '../public',
  resolve: { alias: [{ find: /^three$/, replacement: 'three/webgpu' }] },
  optimizeDeps: { exclude: ['three'] },
  server: { port: 5182, strictPort: true, fs: { allow: ['..'] } },
  build: { target: 'es2022', outDir: '../dist-probe', emptyOutDir: true },
});
