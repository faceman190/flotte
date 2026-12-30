import * as THREE from 'three';
import { nachBild } from '../core/engine';
import { G } from './state';

// =====================================================================================
// Wirkung der starken Getränke von Bosses Theke (docs/kasino.md, seit 30.12.2026). Der Pegel steigt mit jedem Schluck (kasinoModelle.ts DRINKS
// staerke) und sinkt von selbst; Wasser hilft schneller. Drei Stufen gehen weich ineinander über:
//   ab 0,4  Bild wärmer, leichtes Schwanken      ab 1,2  Ränder unscharf, stärkeres Schwanken      ab 2,2  Doppelbilder, Schlangenlinien beim Laufen
// Nur zu Fuß in Stationen und Schiffen (G.mode 'walk'): Am Steuer ist man nüchtern. Der Pegel wird nicht gespeichert.
// =====================================================================================
export const RAUSCH = { pegel: 0, wirkt: 0 };
export const RAUSCH_MAX = 4.2, RAUSCH_GENUG = 3.6;
const ABBAU = 0.011;      // je Sekunde: ein starkes Glas ist nach anderthalb Minuten vorbei, der Höchststand nach gut sechs
const RUHIG = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches ? 0.25 : 1;
export const rauschSchluck = (n: number) => { RAUSCH.pegel = Math.min(RAUSCH_MAX, Math.max(0, RAUSCH.pegel + n)); };
const st = (a: number, b: number) => { const x = Math.min(1, Math.max(0, (RAUSCH.wirkt - a) / (b - a))); return x * x * (3 - 2 * x); };
let T = 0, an = 0;
/** jedes Bild im Laufmodus */
export function rauschTick(dt: number) {
  T += dt; RAUSCH.pegel = Math.max(0, RAUSCH.pegel - ABBAU * dt); RAUSCH.wirkt += (RAUSCH.pegel - RAUSCH.wirkt) * (1 - Math.exp(-dt * 0.45)); if (RAUSCH.wirkt < 0.01 && !RAUSCH.pegel) RAUSCH.wirkt = 0;
}
const well = (a: number, b: number, c: number) => Math.sin(T * a) * 0.55 + Math.sin(T * b + 1.3) * 0.3 + Math.sin(T * c + 4.1) * 0.15;
/** Kopf schwankt; maß: 1 zu Fuß, kleiner im Sitzen */
export function rauschKamera(cam: THREE.PerspectiveCamera, mass = 1) {
  const k = (st(0.3, 1.4) * 0.35 + st(1.1, 3.4) * 0.65) * mass * RUHIG; if (k < 0.002) return;
  cam.rotation.z += well(0.62, 1.07, 0.31) * 0.085 * k; cam.rotation.x += well(0.47, 0.93, 1.51) * 0.034 * k; cam.rotation.y += well(0.38, 0.81, 1.27) * 0.05 * k;
  cam.position.y -= Math.abs(well(0.55, 0.29, 0.9)) * 0.03 * k;
}
/** Abweichung der Laufrichtung in Bogenmaß (Schlangenlinien) */
export const rauschLenk = () => well(0.71, 1.23, 0.37) * 0.75 * st(1.5, 3.6);

// ---------- Bild ----------
let q: { s: THREE.Scene; c: THREE.OrthographicCamera; m: THREE.ShaderMaterial; t: THREE.FramebufferTexture | null } | null = null;
const _v = new THREE.Vector2(), _n = new THREE.Vector2(0, 0); let zuletzt = 0;
nachBild.fn = r => {
  const j = performance.now() / 1000, dt = Math.min(0.1, j - zuletzt); zuletzt = j; an += ((G.mode === 'walk' || G.mode === 'dock' ? 1 : 0) - an) * (1 - Math.exp(-dt * 6)); if (G.mode === 'play') an = 0; if (G.mode !== 'walk') RAUSCH.pegel = Math.max(0, RAUSCH.pegel - ABBAU * dt);
  const w = st(0.15, 1.2) * an; if (w < 0.004) return;
  if (!q) {
    const m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: { b: { value: null }, t: { value: 0 }, w: { value: 0 }, u: { value: 0 }, d: { value: 0 }, a: { value: 1.6 } },
      vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: `varying vec2 v; uniform sampler2D b; uniform float t, w, u, d, a;
        vec3 h(vec2 p){ return texture2D(b, clamp(p, .001, .999)).rgb; }
        vec3 weich(vec2 p, float r){ if (r < .0004) return h(p); vec3 s = h(p) * .2; for (int i = 0; i < 8; i++) { float w = float(i) * .7854 + .3; s += h(p + vec2(cos(w), sin(w) * a) * r * (mod(float(i), 2.) < .5 ? 1. : .55)) * .1; } return s; }
        void main(){
          vec2 m = v - .5; float rand = smoothstep(.12, .75, length(m * vec2(1., .82)) * 1.35);
          vec2 p = .5 + m * (1. - .016 * u - .02 * d) + vec2(sin(v.y * 6.5 + t * 1.15), cos(v.x * 5.2 + t * .93)) * (.0022 * w + .0045 * d);
          float r = u * (.0012 + .0062 * rand) + d * .0014;
          vec2 e = vec2(sin(t * .53), .32 * sin(t * .81 + 1.)) * .017 * d * (.75 + .25 * sin(t * .37));
          vec3 c = d > .01 ? weich(p - e, r) * .56 + weich(p + e, r) * .44 : weich(p, r);
          float f = (.0015 * u + .003 * d) * rand; if (f > .0002) { c.r = mix(c.r, h(p + e + m * f * 4.).r, .55); c.b = mix(c.b, h(p - e - m * f * 4.).b, .55); }
          float l = dot(c, vec3(.3, .59, .11)); c = mix(vec3(l), c, 1. + .22 * w); c *= mix(vec3(1.), vec3(1.07, 1.0, .88), w);
          c *= 1. - rand * (.16 * w + .3 * d + .08 * u * sin(t * 1.9)); gl_FragColor = vec4(c, 1.);
        }` });
    const s = new THREE.Scene(), o = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); o.frustumCulled = false; s.add(o); q = { s, c: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), m, t: null };
  }
  r.getDrawingBufferSize(_v); if (!q.t || q.t.image.width !== _v.x || q.t.image.height !== _v.y) { q.t?.dispose(); q.t = new THREE.FramebufferTexture(_v.x, _v.y); q.t.minFilter = q.t.magFilter = THREE.LinearFilter; q.m.uniforms.b.value = q.t; }
  r.setRenderTarget(null); r.copyFramebufferToTexture(q.t, _n); const U = q.m.uniforms; U.t.value = T * RUHIG; U.w.value = w; U.u.value = st(0.9, 2.4) * an; U.d.value = st(2.0, 3.9) * an; U.a.value = _v.x / _v.y;
  const ac = r.autoClear, au = r.shadowMap.autoUpdate; r.autoClear = false; r.shadowMap.autoUpdate = false; r.render(q.s, q.c); r.autoClear = ac; r.shadowMap.autoUpdate = au;
};
