// WebGPU-Probe: der Leitstand der Eisenkrone mit echtem Licht statt Lichtkarten (docs/webgpu-probe.md).
// Geometrie und Oberflächenbilder (Farbe, Rauheit, Relief, Leuchten) sind dieselben wie beim Lichtraum (lm_raum.py). Das gebackene LICHT wird
// hier nicht verwendet. Stattdessen:
//   1. die 50 Lampen aus Blender (probe/lichter.json) als echte Lichter: Flächenleuchten (ohne Schatten), Punktlichter, und fünf
//      Deckenfelder des Raums als Strahler mit Schattenkarte
//   2. Umgebungslicht aus der Szene selbst: ein Rundumbild vom Raummittelpunkt, zweimal gerechnet (ersetzt grob das indirekte Licht)
//   3. Verdeckung in Ecken (GTAO), Nachleuchten (Bloom), Kantenglättung (FXAA)
// „three“ ist hier der WebGPU-Bau (vite.probe.config.ts). Einheiten wie im Spiel: Strahldichte wie in Cycles, Belichtung 1.
import * as THREE from 'three';
import { pass, mrt, output, transformedNormalView, texture, uv, vec3, float, uniform, max, min, renderOutput } from 'three/tsl';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RectAreaLightTexturesLib } from 'three/addons/lights/RectAreaLightTexturesLib.js';
import { ao } from 'three/addons/tsl/display/GTAONode.js';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { fxaa } from 'three/addons/tsl/display/FXAANode.js';

interface Licht { n: string; t: 'AREA' | 'POINT'; p: number[]; w: number; c: number[]; hall: boolean; dir: number[]; ax: number[]; ay: number[]; sx?: number; sy?: number; r?: number }
const T = THREE as any;
const info = document.getElementById('info')!, canvas = document.getElementById('gl') as HTMLCanvasElement;
const CENTER = new THREE.Vector3(32, 1.7, 2);      // Mitte des Leitstands (glTF-Lage des Modells): wird zum Ursprung, von dort entsteht das Rundumbild
// Schatten werfen nur fünf der sechs Deckenfelder (als Strahler). Mehr geht mit three 0.170 nicht: WebGPU erlaubt höchstens 16 Bildabtaster
// je Shader (auch auf dieser Grafikkarte). Sechs brauchen Oberfläche, Umgebung und Flächenleuchten, jede Schattenkarte zwei.
// Das Feld über der Tür (Zelle 1,8: freier Boden) bleibt ohne Schatten.
const SHADOW = new Set(['Raumlicht']), OHNE = (l: Licht) => Math.round(l.p[0] / 4) === 8 && Math.round(l.p[2] / 4) === 1;
// Die Glut der Ofenköpfe leuchtet ohne Schatten und würde durch die Wand in den Raum scheinen: als Strahler mit begrenzter Reichweite
// (bis zur Fensterwand). Im Raum übernehmen das wie in Blender die Leuchten „Glutschein“ an den Fenstern.
// Dasselbe gilt für die Gießrinne und die Pfanne, die nach oben strahlen (sonst färbten sie die Decke des Leitstands durch die Wand orange).
const KURZ: Record<string, number> = { 'Glut Ofenkopf': 6.4, 'Glut Rinne': 8.5, 'Glut Pfanne': 7 };
const FLAGS = { schatten: true, umgebung: true, ao: true, bloom: true, agx: false, figur: false, lampen: true };
// Seitenparameter ?aus=schatten,ao schaltet beim Laden ab. Für Schatten zählt nur das: Zur Laufzeit nimmt die Taste 1 ihnen bloß die Stärke
// (das Ab- und Anschalten der Schattenkarten bringt three 0.170 zum Absturz), die Rechenzeit bleibt dann.
const AUS = new Set((new URLSearchParams(location.search).get('aus') || '').split(',')), SCHATTEN = !AUS.has('schatten');
for (const k of AUS) if (k in FLAGS) (FLAGS as any)[k] = false;
// umgebung 2: von Hand auf die Helligkeit des Lichtraums abgestimmt (ein einzelnes Rundumbild unterschätzt das indirekte Licht)
const TUNE = { licht: 1.0, umgebung: 2.0, glow: 0.7, cap: 1.25, belichtung: 1.0 };

// WebGPU erlaubt ohne Nachfrage nur 16 Bilder je Shader (hier werden es mehr: Schattenkarten doppelt gezählt), deshalb mehr anfordern.
const renderer = new T.WebGPURenderer({ canvas, antialias: false, powerPreference: 'high-performance', requiredLimits: { maxSampledTexturesPerShaderStage: 40 } });
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x000000);
const camera = new THREE.PerspectiveCamera(68, 16 / 9, 0.05, 200);
const world = new THREE.Group(); world.position.copy(CENTER).negate(); scene.add(world);
const uGlow = uniform(TUNE.glow), uCap = uniform(TUNE.cap), uScreen = uniform(0.4), uScreenCap = uniform(0.56);      // Bildschirme im Bild schwächer (wie im Spiel)

async function load() {
  await renderer.init();
  {
    // Fehler in three 0.170 umgehen: Ein Tiefenbild ohne Vergleich (für die Verdeckung, GTAO) bekommt dort einen filternden Abtaster, was
    // WebGPU ablehnt. Hier wird die Art des Abtasters beim Anlegen der Bindungen auf „nicht filternd“ gestellt.
    const dev = renderer.backend.device, orig = dev.createBindGroupLayout.bind(dev);
    dev.createBindGroupLayout = (d: any) => {
      const e = d.entries;
      for (let i = 0; i + 1 < e.length; i++) if (e[i].sampler && !e[i].sampler.type && e[i + 1].texture && e[i + 1].texture.sampleType === 'depth') e[i].sampler.type = 'non-filtering';
      return orig(d);
    };
  }
  T.RectAreaLightNode.setLTC(RectAreaLightTexturesLib.init());
  const man = await (await fetch('/assets/manifest.json')).json(), url = (k: string) => '/' + man.files[k].url;
  const ld = new THREE.TextureLoader();
  const tex = async (k: string, srgb = false) => { const t = await ld.loadAsync(url('tex/' + k)); t.flipY = false; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; return t; };
  const sets: Record<string, Record<string, THREE.Material>> = {};
  for (const [part, prefix] of [['raum', 'lm_leitstand'], ['halle', 'lm_ofenhalle']]) {
    const [col, emi, orm, nrm] = await Promise.all([tex(prefix + '_col', true), tex(prefix + '_emi'), tex(prefix + '_orm'), tex(prefix + '_nrm')]);
    // beleuchtete Flächen: Farbe, Rauheit, Relief aus den Bildern; das Licht kommt von den Lampen
    const mk = (metal: number) => new T.MeshStandardNodeMaterial({ map: col, roughnessMap: orm, roughness: 1, normalMap: nrm, metalness: metal }) as THREE.Material;
    // Leuchten und Bildschirme: nur ihr Leuchten. Strahldichte aus dem Bild (w = sqrt(x / (1 + x))), im Farbton gedeckelt wie im Spiel
    const gl = (gain: any = float(1), cap: any = float(1)) => {
      const m = new T.MeshBasicNodeMaterial();
      const e = texture(emi, uv()).rgb, e2 = e.mul(e), rad = e2.div(max(vec3(0.02), vec3(1).sub(e2))), top = max(rad.r, max(rad.g, rad.b));
      m.colorNode = rad.mul(min(float(1), uCap.mul(cap).div(max(top, float(0.001))))).mul(uGlow).mul(gain);
      return m as THREE.Material;
    };
    // Metall nur zum Teil metallisch: Die Farbbilder sind als Lack gebacken (wie beim Lichtraum), mit vollem Metallanteil würden die Flächen zu dunkel
    sets[part] = { metal: mk(0.35), paint: mk(0.1), soft: mk(0), gloss: mk(0), glow: gl(), screen: gl(uScreen, uScreenCap),
      glass: new THREE.MeshStandardMaterial({ color: 0x0c1418, metalness: 0.9, roughness: 0.06, transparent: true, opacity: 0.2, depthWrite: false }) };
  }
  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url('base/LichtraumEisenkrone'));
  let tris = 0;
  gltf.scene.traverse((o: any) => {
    if (!o.isMesh) return;
    let a = o; while (a && !sets[a.name]) a = a.parent;
    const cls = String(o.material?.name || '').replace(/^ext_lm_/, ''), set = sets[a ? a.name : 'raum'];
    o.material = set[cls] || set.paint; o.receiveShadow = cls !== 'glass';
    o.castShadow = !['glass', 'glow', 'screen'].includes(cls);
    if (cls === 'glass') o.renderOrder = 3;
    tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
  });
  world.add(gltf.scene);
  const L: Licht[] = await (await fetch('./lichter.json')).json();
  const lights = addLights(L);
  return { tris, lights };
}

// Lampen aus Blender. Umrechnung der Leistung (Cycles): Flächenleuchte Strahldichte = W / (4 · Fläche), Punktlicht Lichtstärke = W / (4π),
// Strahler (Ersatz für eine Flächenleuchte mit Schatten) Lichtstärke in der Achse = Strahldichte · Fläche = W / 4.
const shadowLights: THREE.SpotLight[] = [], allLights: THREE.Light[] = [];
function addLights(L: Licht[]) {
  const n = { flaeche: 0, punkt: 0, strahler: 0 };
  for (const l of L) {
    const col = new THREE.Color(l.c[0], l.c[1], l.c[2]), p = new THREE.Vector3(...(l.p as [number, number, number])), d = new THREE.Vector3(...(l.dir as [number, number, number]));
    let light: THREE.Light;
    if (l.t === 'POINT') { light = new THREE.PointLight(col, l.w / (4 * Math.PI), 0, 2); light.position.copy(p); n.punkt++; }
    else if (KURZ[l.n]) {
      // lange Leuchten (Rinne, 15 m) in mehrere Strahler teilen
      const parts = Math.max(1, Math.round(Math.max(l.sx!, l.sy!) / 3)), along = new THREE.Vector3(...((l.sy! > l.sx! ? l.ay : l.ax) as [number, number, number])), len = Math.max(l.sx!, l.sy!);
      for (let k = 0; k < parts; k++) {
        const s = new THREE.SpotLight(col, l.w / 4 / parts, KURZ[l.n], 1.35, 1, 2);
        s.position.copy(p).addScaledVector(along, parts > 1 ? ((k + 0.5) / parts - 0.5) * len : 0); s.target.position.copy(s.position).add(d); world.add(s.target);
        (s as any).userData.w = s.intensity; allLights.push(s); world.add(s); n.flaeche++;
      }
      continue;
    }
    else if (SHADOW.has(l.n) && !OHNE(l)) {
      const s = new THREE.SpotLight(col, l.w / 4, 0, 1.35, 1, 2);
      s.position.copy(p); s.target.position.copy(p).add(d); world.add(s.target);
      s.castShadow = SCHATTEN; s.shadow.mapSize.set(1024, 1024); s.shadow.camera.near = 0.12; s.shadow.camera.far = l.hall ? 34 : 12; s.shadow.bias = -0.0012; s.shadow.normalBias = 0.03; s.shadow.radius = 3;
      shadowLights.push(s); light = s; n.strahler++;
    } else {
      const r = new THREE.RectAreaLight(col, l.w / (4 * l.sx! * l.sy!), l.sx, l.sy);
      const X = new THREE.Vector3(...(l.ax as [number, number, number])), Y = new THREE.Vector3(...(l.ay as [number, number, number]));
      r.position.copy(p); r.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, d.clone().negate()));
      light = r; n.flaeche++;
    }
    (light as any).userData.w = light.intensity; allLights.push(light); world.add(light);
  }
  return n;
}

// Umgebungslicht aus der Szene: Rundumbild vom Ursprung (Raummitte), zweimal, damit das erste Bild schon Umgebungslicht enthält
let pmrem: any = null, envRT: any = null;
function bakeEnv() {
  pmrem = pmrem || new T.PMREMGenerator(renderer);
  // Nach jedem Wechsel der Umgebung die Materialien neu bauen lassen: three 0.170 merkt den Wechsel bei schon gebauten Shadern sonst nicht
  const fresh = () => scene.traverse((o: any) => { if (o.isMesh && o.material) o.material.needsUpdate = true; });
  scene.environment = null; fresh();
  if (!FLAGS.umgebung) return;
  // Im Rundumbild leuchten die Flächen mit ihrer echten Strahldichte (wie in Blender), nicht mit der fürs Bild gedeckelten
  uGlow.value = 1; uCap.value = 1000; uScreen.value = 1; uScreenCap.value = 1;
  for (let i = 0; i < 2; i++) { const rt = pmrem.fromScene(scene, 0, 0.1, 80); scene.environment = rt.texture; envRT = rt; fresh(); }
  uGlow.value = TUNE.glow; uCap.value = TUNE.cap; uScreen.value = 0.4; uScreenCap.value = 0.56;
  (scene as any).environmentIntensity = TUNE.umgebung;
}

// Platzhalter-Figur: zeigt nur, dass Bewegtes im selben Licht steht und Schatten wirft (im Spiel wäre es eine echte Figur)
const figur = new THREE.Group();
{
  const m = new THREE.MeshStandardMaterial({ color: 0x8a4a22, roughness: 0.8 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.9, 6, 16), m); body.position.y = 0.95;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), new THREE.MeshStandardMaterial({ color: 0xb08a70, roughness: 0.7 })); head.position.y = 1.72;
  for (const o of [body, head]) { o.castShadow = true; o.receiveShadow = true; figur.add(o); }
  figur.visible = false; world.add(figur);
}

// Bildnachbearbeitung
let post: any = null, aoNode: any = null;
function buildPost() {
  post = post || new T.PostProcessing(renderer);
  const sp = pass(scene, camera); sp.setMRT(mrt({ output, normal: transformedNormalView }));
  const col = sp.getTextureNode('output'), nrm = sp.getTextureNode('normal'), dep = sp.getTextureNode('depth');
  let c: any = col;
  if (FLAGS.ao) { aoNode = ao(dep, nrm, camera); aoNode.radius.value = 0.5; aoNode.thickness.value = 1.2; c = c.mul(aoNode.getTextureNode().r); }
  if (FLAGS.bloom) c = c.add(bloom(c, 0.5, 0.45, 0.82));
  post.outputColorTransform = false;
  post.outputNode = fxaa(renderOutput(c));
  post.needsUpdate = true;
}
function apply() {
  renderer.toneMapping = FLAGS.agx ? THREE.AgXToneMapping : THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = TUNE.belichtung;
  for (const s of shadowLights) (s.shadow as any).intensity = FLAGS.schatten ? 1 : 0;
  for (const l of allLights) l.intensity = FLAGS.lampen ? (l as any).userData.w * TUNE.licht : 0;
  uGlow.value = TUNE.glow; uCap.value = TUNE.cap; figur.visible = FLAGS.figur;
  bakeEnv(); buildPost();
}

// Blick: Plankoordinaten wie im Spieltest (x Ost, y Nord, Höhe) → Szene
const P = (x: number, y: number, h: number) => new THREE.Vector3(x, h, -y).sub(CENTER);
const VIEWS: Record<string, number[]> = { a: [35.6, -5.0, 1.7, 28, 3, 1.2, 68], b: [32.0, -0.6, 1.7, 31.5, 14.0, -1.0, 71.7], c: [31.2, -2.2, 1.55, 29.6, -0.4, 0.9, 50], d: [27.2, -5.2, 1.7, 35.0, 0.2, 0.8, 60] };
let yaw = 0, pitch = 0;
function setView(k: string) {
  const v = VIEWS[k]; camera.position.copy(P(v[0], v[1], v[2])); camera.fov = v[6]; camera.updateProjectionMatrix();
  camera.lookAt(P(v[3], v[4], v[5])); const e = new THREE.Euler().setFromQuaternion(camera.quaternion, 'YXZ'); yaw = e.y; pitch = e.x;
}
function resize() {
  const w = innerWidth, h = innerHeight; renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.updateProjectionMatrix();
}

// Steuerung: WASD laufen, Maus ziehen = umsehen, Tasten 1–7 schalten, F1–F4 Blickwinkel
const keys = new Set<string>();
addEventListener('keydown', e => {
  keys.add(e.code);
  const map: Record<string, keyof typeof FLAGS> = { Digit1: 'schatten', Digit2: 'umgebung', Digit3: 'ao', Digit4: 'bloom', Digit5: 'agx', Digit6: 'figur', Digit7: 'lampen' };
  if (map[e.code]) { FLAGS[map[e.code]] = !FLAGS[map[e.code]]; apply(); }
  if (e.code === 'KeyH') info.classList.toggle('aus');
  const vk = { KeyZ: 'a', KeyX: 'b', KeyC: 'c', KeyV: 'd' }[e.code as 'KeyZ']; if (vk) setView(vk);
});
addEventListener('keyup', e => keys.delete(e.code));
let drag = false; canvas.addEventListener('mousedown', () => (drag = true)); addEventListener('mouseup', () => (drag = false));
addEventListener('mousemove', e => { if (!drag) return; yaw -= e.movementX * 0.003; pitch = Math.max(-1.4, Math.min(1.4, pitch - e.movementY * 0.003)); });
addEventListener('resize', resize);

// die Figur läuft vor den Pulten hin und her (Lage im Modell: x Ost, −y Nord)
const placeFigur = () => { const u = (Math.sin(tF * 0.5) + 1) / 2; figur.position.set(29.0 + u * 5.0, 0, 2.2 + Math.sin(tF * 0.25) * 1.0); };
let stats = { tris: 0, lights: { flaeche: 0, punkt: 0, strahler: 0 } }, ms = 0, last = performance.now(), tF = 0;
function frame(dt: number) {
  const sp = (keys.has('ShiftLeft') ? 5 : 2) * dt, f = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw)), r = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
  if (keys.has('KeyW')) camera.position.addScaledVector(f, sp); if (keys.has('KeyS')) camera.position.addScaledVector(f, -sp);
  if (keys.has('KeyD')) camera.position.addScaledVector(r, sp); if (keys.has('KeyA')) camera.position.addScaledVector(r, -sp);
  camera.rotation.set(pitch, yaw, 0, 'YXZ');
  if (FLAGS.figur) tF += dt;
  placeFigur(); post.render();
}
function loop() {
  const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now; ms += (dt * 1000 - ms) * 0.05;
  frame(dt);
  const on = (b: boolean) => (b ? '<b>an</b>' : 'aus');
  info.innerHTML = `<b>WebGPU-Probe · Leitstand der Eisenkrone</b>\n${renderer.backend.isWebGPUBackend ? 'WebGPU' : 'WebGL 2 (Rückfall!)'} · ${Math.round(stats.tris / 1000)} Tsd. Dreiecke · ${ms.toFixed(1)} ms je Bild\nLampen: ${stats.lights.flaeche} Flächen, ${stats.lights.punkt} Punkte, ${stats.lights.strahler} Strahler mit Schatten\n\n1 Schatten ${on(FLAGS.schatten)} · 2 Umgebungslicht ${on(FLAGS.umgebung)} · 3 Verdeckung ${on(FLAGS.ao)}\n4 Nachleuchten ${on(FLAGS.bloom)} · 5 AgX ${on(FLAGS.agx)} · 6 Figur ${on(FLAGS.figur)} · 7 Lampen ${on(FLAGS.lampen)}\nWASD laufen · Maus ziehen = umsehen · Z X C V Blickwinkel · H Text aus`;
  requestAnimationFrame(loop);
}

// Ein Bild außerhalb des Bildtakts rechnen (Testfenster, Messung): three zählt die Bilder nur im eigenen Takt weiter und rechnet die Szene je
// Bild einmal. Ohne das Weiterzählen käme nur das letzte Szenenbild noch einmal durch die Nachbearbeitung.
const step = () => { placeFigur(); renderer._nodes.nodeFrame.update(); post.render(); };
load().then(async s => {
  stats = s as any; resize(); setView('a'); apply();
  // fürs Testfenster: Bild rechnen, Zeit je Bild auf der Grafikkarte messen, Bild als data-URL
  (window as any).PROBE = {
    renderer, scene, camera, world, FLAGS, TUNE, apply, setView, stats, allLights, shadowLights, THREE, envRT: () => envRT,
    render: () => { camera.rotation.set(pitch, yaw, 0, 'YXZ'); post.render(); },
    // Bild eines Blickwinkels als data-URL. Über ein eigenes Ziel gerechnet und ausgelesen: Im versteckten Fenster liefert die Leinwand
    // sonst das zuletzt gezeigte Bild, nicht das gerade gerechnete.
    shot: async (k: string, q = 0.93) => {
      setView(k); camera.rotation.set(pitch, yaw, 0, 'YXZ');
      const w = canvas.width, h = canvas.height, rt = new THREE.RenderTarget(w, h, { type: THREE.UnsignedByteType, depthBuffer: false });
      renderer.setRenderTarget(rt); step(); renderer.setRenderTarget(null);
      const px = await renderer.readRenderTargetPixelsAsync(rt, 0, 0, w, h); rt.dispose();
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d')!, id = g.createImageData(w, h);
      id.data.set(new Uint8ClampedArray(px.buffer, px.byteOffset, w * h * 4)); for (let i = 3; i < id.data.length; i += 4) id.data[i] = 255;
      g.putImageData(id, 0, 0); return cv.toDataURL('image/jpeg', q);
    },
    gpu: async (n = 30) => { const dev = renderer.backend.device; await dev.queue.onSubmittedWorkDone(); const t0 = performance.now(); for (let i = 0; i < n; i++) step(); await dev.queue.onSubmittedWorkDone(); return +((performance.now() - t0) / n).toFixed(2); },
  };
  loop();
}).catch(e => { info.textContent = 'Fehler: ' + (e && e.stack || e); console.error(e); });
