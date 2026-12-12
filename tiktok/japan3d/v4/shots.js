// "how japan must feel like:" v4 — one world, seven cameras. Own characters + own clips, GSAP for camera/props.
import * as THREE from 'three';
import gsap from 'gsap';
import * as L from '../v3/lib.js';
import * as P from '../v3/props.js';
import { buildWorld, H, SITES } from './world.js';
import { buildLandmarks } from './landmarks.js';
import { person } from './people.js';
const { V3, C } = L;

export const SHOTS = [];
const scene = new THREE.Scene();
let WORLD = null, LM = null, dyn = null, sun = null;
async function ready(renderer) {
  if (!WORLD) { WORLD = await buildWorld(scene); LM = await buildLandmarks(WORLD.world); }
  if (dyn) { scene.remove(dyn); } dyn = new THREE.Group(); scene.add(dyn);
  if (sun) { scene.remove(sun); scene.remove(sun.target); }
  return dyn;
}
// sky: HDRI rotated so its sun sits at azimuth `az` (radians, 0 = -z/north, +pi/2 = +x/east); key light from `light` (or the HDRI sun)
async function sky(renderer, name, o) {
  const { sunDir } = await L.hdri(scene, renderer, name, { bg: o.bg ?? 1, env: o.env ?? 0.95 });
  const az0 = Math.atan2(sunDir.x, -sunDir.z);
  const rot = o.az !== undefined ? az0 - o.az : 0;
  scene.backgroundRotation.set(0, rot, 0); scene.environmentRotation.set(0, rot, 0);
  const dir = o.light ? o.light.clone().normalize() : sunDir.clone().applyAxisAngle(V3(0, 1, 0), -rot);
  sun = L.sunLight(scene, dir, o.col || '#fff2dc', o.int ?? 2.6, o.center, o.size || 20, 4096);
  scene.fog = new THREE.Fog(o.fog || '#c8dcec', o.fogNear || 300, o.fogFar || 9000);
  return dir;
}
const cam = (fov) => new THREE.PerspectiveCamera(fov, L.W / L.H, 0.1, 30000);
import { Sky } from 'three/addons/objects/Sky.js';
async function physSky(renderer, o) {
  const sunV = o.sun.clone().normalize();
  const sk = new Sky(); sk.scale.setScalar(20000); const u = sk.material.uniforms;
  sk.material.fragmentShader = sk.material.fragmentShader.replace('19000.0', '60.0'); sk.material.needsUpdate = true;   // keep the sun disk inside half-float range
  u.turbidity.value = o.turbidity ?? 8; u.rayleigh.value = o.rayleigh ?? 2.5; u.mieCoefficient.value = o.mie ?? 0.006; u.mieDirectionalG.value = 0.86; u.sunPosition.value.copy(sunV);
  // cloud layer: fbm streaks on a dome, lit warm from the low sun
  const cl = new THREE.Mesh(new THREE.SphereGeometry(15000, 48, 24, 0, Math.PI * 2, 0, Math.PI * 0.5), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.BackSide, fog: false,
    uniforms: { sun: { value: sunV }, lit: { value: C(o.cloudLit || '#ffb070') }, dark: { value: C(o.cloudDark || '#5a4a70') }, cover: { value: o.cover ?? 0.5 } },
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 sun, lit, dark; uniform float cover; varying vec3 vD;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1,0)), f.x), mix(h(i + vec2(0,1)), h(i + vec2(1,1)), f.x), f.y); }
      void main(){ if (vD.y < 0.0) discard; vec2 q = vD.xz / (vD.y + 0.08) * vec2(1.2, 3.5); float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * n(q); q *= 2.07; a *= .5; }
        float d = smoothstep(cover, cover + 0.25, s) * smoothstep(0.0, 0.08, vD.y) * (1. - smoothstep(0.3, 0.6, vD.y));
        float toward = pow(max(dot(normalize(vec3(vD.x, 0., vD.z)), normalize(vec3(sun.x, 0., sun.z))), 0.), 3.);
        vec3 col = mix(dark, lit, 0.35 + 0.65 * toward) * (0.9 + 0.5 * toward);
        gl_FragColor = vec4(col, d * 0.85); }` }));
  const envSky = new Sky(); envSky.scale.setScalar(20000); const eu = envSky.material.uniforms;
  eu.turbidity.value = u.turbidity.value; eu.rayleigh.value = u.rayleigh.value; eu.mieCoefficient.value = u.mieCoefficient.value; eu.mieDirectionalG.value = 0.8;
  eu.sunPosition.value.set(sunV.x, Math.min(sunV.y, -0.02), sunV.z);       // no sun disk in the env map (avoids half-float overflow)
  const envScene = new THREE.Scene(); envScene.add(envSky);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(envScene, 0, 0.1, 30000).texture; scene.environmentIntensity = o.env ?? 0.8;
  scene.background = null; scene.backgroundRotation.set(0, 0, 0); scene.environmentRotation.set(0, 0, 0);
  dyn.add(sk); dyn.add(cl);
  const dir = V3(sunV.x, Math.max(sunV.y, o.minLight ?? 0.08), sunV.z).normalize();
  sun = L.sunLight(scene, dir, o.col || '#ffa860', o.int ?? 2.0, o.center, o.size || 16, 4096);
  scene.fog = new THREE.Fog(o.fog || '#c88a70', o.fogNear || 400, o.fogFar || 9000);
}
function rig(c, from, to, dur, ease = 'sine.inOut', map) {
  const s = Object.assign({}, from), tl = gsap.timeline({ paused: true }); tl.to(s, Object.assign({ duration: dur, ease }, to), 0);
  return (t) => { tl.seek(t, false); const p = V3(s.x, s.y, s.z), q = V3(s.tx, s.ty, s.tz); if (map) { map(p); map(q); } c.position.copy(p); c.lookAt(q); if (s.roll) c.rotateZ(s.roll); };
}
function petals(parent, n, b) {
  const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.05, 0.035), L.std('#ffd0dc', { side: THREE.DoubleSide, emissive: C('#ff9ab0'), emissiveIntensity: 0.15 }), n); parent.add(im);
  const d = Array.from({ length: n }, (_, i) => [b[0] + (b[1] - b[0]) * ((i * 0.618) % 1), b[2] + (b[3] - b[2]) * ((i * 0.377) % 1), b[4] + (b[5] - b[4]) * ((i * 0.733) % 1), 0.4 + ((i * 0.31) % 0.6), i]);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = V3(1, 1, 1), p = V3(0, 0, 0);
  return (t) => { d.forEach(([x, y, z, v, ph], i) => { p.set(x + Math.sin(t * 1.7 + ph) * 0.35 + t * 0.5, y - t * v, z); e.set(t * 3 + ph, t * 2 + ph, ph); q.setFromEuler(e); m.compose(p, q, s); im.setMatrixAt(i, m); }); im.instanceMatrix.needsUpdate = true; };
}
let BIRD = null;
async function birds(parent, n, c, spread, h0, h1) {
  if (!BIRD) BIRD = await new (await import('three/addons/loaders/GLTFLoader.js')).GLTFLoader().loadAsync('../assets/chars/Stork.glb');
  const fns = [];
  for (let i = 0; i < n; i++) { const b = BIRD.scene.clone(); b.scale.setScalar(0.015 + (i % 3) * 0.003); parent.add(b);
    const mx = new THREE.AnimationMixer(b); mx.clipAction(BIRD.animations[0]).play(); const x0 = c.x + ((i * 0.37) % 1 - 0.5) * spread, z0 = c.z + ((i * 0.71) % 1 - 0.5) * spread, y0 = h0 + (h1 - h0) * ((i * 0.53) % 1);
    b.rotation.y = Math.PI / 2; fns.push((t) => { b.position.set(x0 + t * 6, y0 + Math.sin(t * 2 + i) * 0.4, z0); mx.setTime(t + i * 0.3); }); }
  return (t) => fns.forEach((f) => f(t));
}
function kite(parent, col) {
  const g = new THREE.Group(); parent.add(g);
  const sh = new THREE.Shape(); sh.moveTo(0, 1); sh.lineTo(-0.7, 0); sh.lineTo(0, -1.2); sh.lineTo(0.7, 0); sh.closePath();
  const tex = L.canvasTex(256, 256, (c, w, h) => { c.fillStyle = col; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = `bold 120px ${L.JP}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('凧', w / 2, h / 2); });
  const geo = new THREE.ShapeGeometry(sh); const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (geo.attributes.position.getX(i) + 0.7) / 1.4, (geo.attributes.position.getY(i) + 1.2) / 2.2);
  L.mesh(geo, new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: 0.8 }), 0, 0, 0, g);
  const tail = []; for (let i = 0; i < 6; i++) tail.push(L.box(0.16, 0.28, 0.01, L.std(i % 2 ? '#ffffff' : '#f0d040', { side: THREE.DoubleSide }), 0, -1.5 - i * 0.4, 0, g));
  g.scale.setScalar(1.3); return { g, tail };
}

// ---------------------------------------------------------------- 1. HOOK — lookout terrace over the town, Fuji on the horizon
SHOTS.push(async (renderer) => {
  const d = await ready(renderer); const T = LM.terrace;
  await sky(renderer, 'day', { az: -2.3, light: V3(-0.45, 0.75, 0.55), center: T.position.clone(), size: 14, fogFar: 22000, fog: '#c6d8ea' });
  const g = new THREE.Group(); g.position.copy(T.position); g.rotation.copy(T.rotation); d.add(g);
  const kid = person(g, { x: -0.7, z: -2.6, ry: Math.PI, clip: 'kite', kind: 'casual', shirt: '#f2f2f2', pants: '#2e4a7a', shorts: true, hair: 'short', scale: 0.82, offset: 0 });
  const s1 = person(g, { x: 1.3, y: 1.12, z: -5.95, ry: Math.PI, clip: 'sit', kind: 'sailor', shirt: '#f6f6f6', skirt: true, shorts: true, socks: '#f4f4f4', shoe: '#3a2a20', hair: 'long', skin: 1, scale: 0.9 });
  const s2 = person(g, { x: 2.2, y: 1.12, z: -5.95, ry: Math.PI, clip: 'sit', kind: 'casual', shirt: '#d84a3a', pants: '#2a2a3a', shorts: true, hair: 'spiky', skin: 2, scale: 0.88 });
  const k = kite(g, '#d62a2a'); const strG = new THREE.BufferGeometry().setFromPoints([V3(), V3()]); g.add(new THREE.Line(strG, new THREE.LineBasicMaterial({ color: '#f4f4f4' })));
  const ks = { x: 4.6, y: 10.2, r: 0 }; const ktl = gsap.timeline({ paused: true, repeat: -1, yoyo: true }); ktl.to(ks, { x: 5.6, y: 10.9, r: 0.3, duration: 0.9, ease: 'sine.inOut' });
  const fall = petals(g, 240, [-8, 9, 0, 8, -9, 2]);
  const fly = await birds(d, 6, g.localToWorld(V3(0, 0, -80)), 120, T.position.y + 25, T.position.y + 45);
  const c = cam(58);
  const move = rig(c, { x: 0.3, y: 3.5, z: 3.6, tx: 1.0, ty: -5.0, tz: -60 }, { x: 0.7, y: 3.35, z: 2.8, tx: 1.4, ty: -5.5 }, 1.79, 'power1.out', (v) => g.localToWorld(v));
  return { scene, cam: c, dur: 1.79, grade: { exposure: 1.0, sat: 1.1, vign: 0.15, bloom: 0.14 },
    update(t) { move(t); ktl.seek(t); [kid, s1, s2].forEach((p) => p.set(t));
      k.g.position.set(ks.x, ks.y, -20); k.g.rotation.z = ks.r; k.tail.forEach((s, i) => { s.position.x = Math.sin(t * 6 - i * 0.7) * 0.12 * i; });
      g.updateMatrixWorld(true); const hand = V3(); kid.j.lHand.getWorldPosition(hand); g.worldToLocal(hand); strG.setFromPoints([hand, k.g.position.clone().add(V3(0, -1.2, 0))]);
      fall(t); fly(t); } };
});

// ---------------------------------------------------------------- 2. POV bike — downhill street to the sea
SHOTS.push(async (renderer) => {
  const d = await ready(renderer); const sx = SITES.bikeStreetX;
  await sky(renderer, 'day2', { az: 2.6, light: V3(-0.5, 0.8, -0.35), center: V3(sx, H(sx, 70), 70), size: 26, fogFar: 14000 });
  const walkers = [[sx - 2.2, 70, 0, 'sailor'], [sx + 2.3, 86, Math.PI, 'casual'], [sx - 2.0, 104, 0, 'casual'], [sx + 1.8, 124, Math.PI, 'yukata']].map(([x, z, ry, kind], i) =>
    person(d, { x, y: H(x, z), z, ry, clip: 'walk', kind, shirt: ['#f6f6f6', '#3a6ad0', '#e8c040', '#e86a9a'][i], pattern: kind === 'yukata' ? 'flower' : null, skirt: kind === 'sailor', shorts: kind === 'sailor', hair: ['long', 'short', 'bob', 'bun'][i], skin: i % 4 }));
  const c = cam(70); scene.add(c); d.add(c);
  const bars = new THREE.Group(); c.add(bars); bars.position.set(0, -0.46, -0.78); bars.rotation.x = 0.28;
  const chrome = L.std('#d6dade', { metalness: 0.95, roughness: 0.15 }), rubber = L.std('#151515', { roughness: 0.9 }), skin = L.std('#f0c8a8', { roughness: 0.6 }), sleeve = L.std('#2a3a6a', { roughness: 0.9 });
  const bar = L.mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.1, 16), chrome, 0, 0, 0, bars); bar.rotation.z = Math.PI / 2;
  for (const s of [-1, 1]) { const gr = L.mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.18, 16), rubber, s * 0.5, 0, 0, bars); gr.rotation.z = Math.PI / 2;
    const hand = L.mesh(new THREE.SphereGeometry(0.06, 16, 12), skin, s * 0.5, 0.03, 0, bars); hand.scale.set(1.2, 0.8, 1.1);
    const arm = L.mesh(new THREE.CapsuleGeometry(0.055, 0.5, 6, 12), sleeve, s * 0.56, 0.06, 0.34, bars); arm.rotation.x = Math.PI / 2 + 0.25; }
  L.mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 16), L.std('#d8b040', { metalness: 0.9, roughness: 0.2 }), 0.28, 0.035, 0, bars);
  L.mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.4, 12), chrome, 0, -0.18, 0.02, bars);
  const fly = await birds(d, 5, V3(sx, 0, 300), 150, 22, 40);
  const st = { z: 40 }; const tl = gsap.timeline({ paused: true }); tl.to(st, { z: 51, duration: 0.92, ease: 'none' });
  return { scene, cam: c, dur: 0.92, grade: { exposure: 1.0, sat: 1.1, vign: 0.13 },
    update(t) { tl.seek(t); const z = st.z;
      c.position.set(sx + 0.6 + Math.sin(t * 9) * 0.02, H(sx, z) + 1.45 + Math.abs(Math.sin(t * 14)) * 0.02, z);
      c.lookAt(sx + 0.3, H(sx, z + 40) + 0.4, z + 40); c.rotateZ(Math.sin(t * 3) * 0.025);
      walkers.forEach((w, i) => { w.set(t); w.root.position.z += (w.root.rotation.y ? -1 : 1) * 0.022; w.root.position.y = H(w.root.position.x, w.root.position.z); }); fly(t); } };
});

// ---------------------------------------------------------------- 3. TAIKO at the shrine festival (over the shoulder)
SHOTS.push(async (renderer) => {
  const d = await ready(renderer); const S = LM.shrine;
  await sky(renderer, 'golden', { az: -1.2, light: V3(-0.75, 0.5, 0.45), center: S.position.clone(), size: 18, fog: '#e6d8c4', fogFar: 9000 });
  const g = new THREE.Group(); g.position.copy(S.position); d.add(g);
  const M = P.mats(); const drummers = [];
  for (const [i, x] of [-3.4, 0, 3.4].entries()) {
    const drum = new THREE.Group(); drum.position.set(x + 0.35, 1.0, 1.5); drum.rotation.z = Math.PI / 2; g.add(drum);
    L.mesh(new THREE.CylinderGeometry(0.66, 0.66, 0.86, 32), await L.pbr('japanese_cedar_planks', [2, 0.5], { color: '#b0703a' }), 0, 0, 0, drum);
    for (const yy of [0.45, -0.45]) { L.mesh(new THREE.CylinderGeometry(0.69, 0.69, 0.04, 32), L.std('#efe4cc', { roughness: 0.7 }), 0, yy, 0, drum);
      for (let k = 0; k < 24; k++) L.mesh(new THREE.SphereGeometry(0.022, 6, 4), L.std('#c8a040', { metalness: 0.9, roughness: 0.3 }), Math.cos(k / 24 * 6.28) * 0.67, yy * 0.92, Math.sin(k / 24 * 6.28) * 0.67, drum); }
    L.box(0.9, 0.1, 0.1, M.cedar, -0.85, 0, 0.5, drum); L.box(0.9, 0.1, 0.1, M.cedar, -0.85, 0, -0.5, drum);
    const p = person(g, { x: x - 0.75, z: 1.5, ry: Math.PI / 2, clip: 'drum', kind: 'happi', shirt: '#22336e', pants: '#f0ece0', shorts: true, headband: '#ffffff', hair: 'spiky', sleeveless: true, skin: 2, offset: i * 0.2 });
    for (const hnd of ['lHand', 'rHand']) { const stick = L.mesh(new THREE.CylinderGeometry(0.016, 0.022, 0.42, 8), L.std('#ead9b0'), 0, -0.2, 0.0, p.j[hnd]); }
    drummers.push(p);
  }
  const crowd = [];
  for (let i = 0; i < 34; i++) {
    const a = Math.PI * (0.05 + 0.9 * (i / 33)), r = 6.5 + ((i * 0.37) % 1) * 3, x = Math.cos(a) * r * 1.4, z = 1.5 + Math.sin(a) * r;
    const kind = i % 3 === 0 ? 'yukata' : 'casual';
    crowd.push(person(g, { x, z, ry: Math.atan2(-x, 1.5 - z), clip: i % 5 === 0 ? 'clap' : i % 7 === 0 ? 'cheer' : 'idle', kind, shirt: ['#e86a9a', '#2a3a7a', '#f2f2f2', '#3a7a6a', '#e8c040', '#7a9ad0', '#f0a040'][i % 7],
      pattern: kind === 'yukata' ? (i % 2 ? 'flower' : 'asanoha') : (i % 4 === 1 ? 'stripe' : null), accent: '#ffffff', obi: ['#e8c040', '#d02a2a', '#f4f4f4'][i % 3], bow: i % 2 === 0,
      pants: ['#2a3550', '#3a3a44', '#c8b898'][i % 3], hair: ['short', 'bob', 'pony', 'bun', 'long', 'spiky'][i % 6], skin: i % 5, hairIdx: i % 6, scale: 0.92 + ((i * 0.13) % 0.14) }));
  }
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; crowd.push(person(g, { x: Math.cos(a) * 3.2, z: -7 + Math.sin(a) * 2.2, ry: a + Math.PI / 2, clip: 'dance', kind: 'yukata', shirt: ['#2a3a7a', '#e86a9a', '#f4f0e8'][i % 3], pattern: i % 2 ? 'asanoha' : 'flower', accent: '#ffffff', obi: '#e8c040', hair: i % 2 ? 'bun' : 'short', skin: i % 5, offset: i * 0.1 })); }
  const fg = person(g, { x: -0.55, z: 8.4, ry: Math.PI, clip: 'idle', kind: 'casual', shirt: '#8a3a2a', headband: '#2c4a8a', hair: 'short', skin: 2 });
  const c = cam(50);
  const move = rig(c, { x: 0.95, y: 1.72, z: 9.6, tx: -0.2, ty: 1.4, tz: 0 }, { x: 0.65, z: 9.1, tx: 0.2 }, 1.54, 'sine.inOut', (v) => g.localToWorld(v));
  return { scene, cam: c, dur: 1.54, grade: { exposure: 1.0, sat: 1.1, warm: [1.04, 1.0, 0.95], bloom: 0.25, thresh: 0.85 },
    update(t) { move(t); drummers.forEach((p) => p.set(t)); crowd.forEach((p) => p.set(t)); fg.set(t);
      LM.shrineFlags.forEach((f, i) => { f.rotation.y = Math.sin(t * 2 + i) * 0.25; }); LM.shrineLanterns.forEach((l, i) => { l.rotation.z = Math.sin(t * 2.5 + i) * 0.08; }); } };
});

// ---------------------------------------------------------------- 4. RIVERSIDE baseball — downtown + tower beyond the river
SHOTS.push(async (renderer) => {
  const d = await ready(renderer); const F = LM.field;
  await sky(renderer, 'day', { az: 0.4, light: V3(0.35, 0.8, 0.5), center: F.position.clone(), size: 18, fogFar: 14000 });
  const g = new THREE.Group(); g.position.copy(F.position); g.rotation.copy(F.rotation); d.add(g);
  const team = { kind: 'baseball', shirt: '#f4f4f4', pants: '#f0f0f0', cap: '#1e3a7a', socks: '#1e3a7a', accent: '#1e3a7a', hair: 'short' };
  const batter = person(g, Object.assign({ x: -1.2, z: -9.4, ry: Math.PI / 2, clip: 'swing', offset: 0, skin: 1 }, team));
  const bat = L.mesh(new THREE.CylinderGeometry(0.022, 0.035, 0.85, 12), L.std('#d8b07a', { roughness: 0.4 }), 0, -0.45, 0, batter.j.rHand); bat.rotation.x = 0.2;
  const fielder = person(g, Object.assign({ x: -0.8, z: 2.4, ry: Math.PI, clip: 'catchUp', skin: 0 }, team, { shirt: '#1e3a7a', accent: '#ffffff' }));
  L.box(0.14, 0.18, 0.08, L.std('#7a4a20'), 0, -0.06, 0.04, fielder.j.lHand);
  const runner = person(g, Object.assign({ x: 4, z: -6, ry: -0.7, clip: 'run', skin: 3 }, team, { shirt: '#d84a3a' }));
  const catcher = person(g, { x: -1.2, z: -10.6, ry: 0, clip: 'crouch', kind: 'casual', shirt: '#3a3a4a', pants: '#3a3a4a', cap: '#202020', hair: 'short' });
  const ump = person(g, { x: -1.0, z: -11.8, ry: 0, clip: 'idle', kind: 'casual', shirt: '#2a2a34', pants: '#5a5a64', cap: '#2a2a34', hair: 'short', skin: 4 });
  const bench = [0, 1, 2].map((i) => person(g, Object.assign({ x: -10 + i * 0.8, z: -7.6, ry: 0.4, clip: i === 1 ? 'cheer' : 'clap', scale: 0.82, skin: i }, team)));
  const ball = L.mesh(new THREE.SphereGeometry(0.08, 24, 16), L.std('#ffffff', { roughness: 0.5 }), 0, 0, 0, g);
  const bs = { x: -0.9, y: 1.1, z: -9 }; const btl = gsap.timeline({ paused: true });
  btl.to(bs, { x: -0.3, z: -1, duration: 1.38, ease: 'none' }, 0.12).to(bs, { y: 7.5, duration: 0.85, ease: 'power2.out' }, 0.12).to(bs, { y: 6.2, duration: 0.45, ease: 'power1.in' }, 0.97);
  const fly = await birds(d, 4, F.position.clone().add(V3(60, 0, 0)), 80, F.position.y + 25, F.position.y + 40);
  const c = cam(52);
  const move = rig(c, { x: 0.3, y: 1.6, z: 6.8, tx: -0.2, ty: 4.2, tz: -10 }, { x: 0.6, y: 1.65, z: 6.3, ty: 4.8 }, 1.38, 'sine.inOut', (v) => g.localToWorld(v));
  return { scene, cam: c, dur: 1.38, grade: { exposure: 1.0, sat: 1.1, vign: 0.13 },
    update(t) { move(t); btl.seek(t); ball.position.set(bs.x, bs.y, bs.z);
      [batter, fielder, runner, catcher, ump, ...bench].forEach((p) => p.set(t)); runner.root.position.x = 4 + t * 3.4; runner.root.position.z = -6 + t * 2.6; fly(t); } };
});

// ---------------------------------------------------------------- 5. SHINKANSEN across the rice plain toward Fuji
SHOTS.push(async (renderer) => {
  const d = await ready(renderer); const vz = SITES.viaductZ, vy = LM.viaductY;
  await sky(renderer, 'day', { az: 2.8, light: V3(-0.3, 0.8, 0.6), center: V3(0, vy, vz), size: 60, fogFar: 22000 });
  const train = P.shinkansen(d); train.position.set(0, vy + 0.6 - 8.4, vz);
  const fly = await birds(d, 5, V3(40, 0, vz - 60), 120, vy + 20, vy + 40);
  const c = cam(36);
  const st = { x: 30 }; const tl = gsap.timeline({ paused: true }); tl.to(st, { x: 110, duration: 0.92, ease: 'none' });
  return { scene, cam: c, dur: 0.92, grade: { exposure: 1.0, sat: 1.12, vign: 0.13 },
    update(t) { tl.seek(t); train.position.x = st.x; const tgt = V3(70, vy + 4, vz), f = V3(SITES.fuji.x - 70, 0, SITES.fuji.z - vz).normalize(); const cp = tgt.clone().addScaledVector(f, -95 + t * 4); cp.y = Math.max(H(cp.x, cp.z) + 6, vy - 2); c.position.copy(cp); c.lookAt(tgt.x, vy + 11, tgt.z); fly(t); } };
});

// ---------------------------------------------------------------- 6. SUNSET — floating torii, deer on the beach
SHOTS.push(async (renderer) => {
  const d = await ready(renderer); const T = SITES.torii, by = H(-60, 246);
  if (window.DBG) await sky(renderer, 'golden', { az: 0, center: V3(-60, by, 246), size: 14 }); else await physSky(renderer, { sun: V3(0.09, window.SUNY ?? 0.035, 1), turbidity: 9, rayleigh: 3.2, mie: 0.008, center: V3(-60, by, 246), size: 14, col: '#ffa050', int: 2.4, fog: '#c98d74', fogNear: 500, fogFar: 7000, cloudLit: '#ff9a50', cloudDark: '#6a4a78', cover: 0.48, env: 0.9 });
  const g = new THREE.Group(); g.position.set(-60, by, 246); d.add(g);
  const couple = [person(g, { x: -1.2, z: -2.0, ry: Math.PI, clip: 'sitGround', kind: 'casual', shirt: '#f0f0f0', pants: '#2a3550', hair: 'short', skin: 1 }),
    person(g, { x: -0.6, z: -2.0, ry: Math.PI - 0.15, clip: 'sitGround', kind: 'yukata', shirt: '#2a3a7a', pattern: 'asanoha', accent: '#ffffff', obi: '#e8c040', hair: 'bun', skin: 0, scale: 0.95, offset: 1 })];
  const shooter = person(g, { x: 2.2, z: -3.2, ry: Math.PI - 0.2, clip: 'photo', kind: 'casual', shirt: '#3a5a3a', pants: '#d8ccb8', hair: 'bob', skin: 3 });
  L.box(0.08, 0.14, 0.01, L.std('#101014'), 0, -0.08, 0.05, shooter.j.rHand);
  const deers = [P.deer(g, 3.8, 0, -1.4, -0.9), P.deer(g, -4.4, 0, -3.0, 0.7), P.deer(g, 5.8, 0, -4.2, -1.8)];
  const fly = await birds(d, 7, V3(-60, 0, 360), 160, 18, 34);
  const c = cam(52);
  const move = rig(c, { x: 0.6, y: 1.55, z: 1.6, tx: 0.3, ty: 6.5, tz: -84 }, { x: 0.2, z: 1.0, ty: 6.8 }, 1.58, 'sine.inOut', (v) => g.localToWorld(v.multiply(V3(1, 1, 1))));
  // our layout faces +z (south) toward the torii: flip local -z to +z by rotating the group
  g.rotation.y = Math.PI;
  return { scene, cam: c, dur: 1.58, grade: { exposure: 0.55, sat: 1.15, warm: [1.04, 1.0, 0.96], bloom: 0.12, thresh: 0.96, vign: 0.22 },
    update(t) { move(t); WORLD.waterNormal.offset.set(t * 0.02, t * 0.015); couple.forEach((p) => p.set(t)); shooter.set(t);
      deers.forEach((dd, i) => { dd.neck.rotation.x = 0.3 + Math.max(0, Math.sin(t * 1.6 + i * 2)) * 0.9; }); fly(t); } };
});

// ---------------------------------------------------------------- 7. ROOFTOP at dusk — friends kick a ball, tower + neon city (end shot → freeze)
SHOTS.push(async (renderer) => {
  const d = await ready(renderer); const R = SITES.rooftop, RY = LM.roofY + 0.55;
  const look = Math.atan2(SITES.tower.x - R.x, -(SITES.tower.z - R.z));
  const RX = R.x, RZ = R.z;
  const sv = V3(Math.sin(look - 0.25), -0.012, -Math.cos(look - 0.25));
  await physSky(renderer, { sun: sv, turbidity: 10, rayleigh: 3.5, mie: 0.01, minLight: 0.12, col: '#ff9a68', int: 1.4, center: V3(R.x, RY, R.z), size: 14, fog: '#8a6a7a', fogNear: 500, fogFar: 9000, cloudLit: '#ff8a60', cloudDark: '#3a3050', cover: 0.5, env: 1.1 });
  LM.neon.forEach((n) => { n.material.emissiveIntensity = 2.2; });
  const players = [person(d, { x: R.x - 2.5, y: RY, z: R.z + 1, ry: 2.6, clip: 'kick', kind: 'casual', shirt: '#f2f2f2', pants: '#2a3a5a', shorts: true, hair: 'short', skin: 1, scale: 0.9, offset: 0.0 }),
    person(d, { x: R.x + 1.5, y: RY, z: R.z - 3.5, ry: -0.4, clip: 'run', kind: 'casual', shirt: '#e8c040', pants: '#2a2a33', shorts: true, hair: 'spiky', skin: 2, scale: 0.88 }),
    person(d, { x: R.x + 3.6, y: RY, z: R.z + 2.0, ry: -1.6, clip: 'cheer', kind: 'sailor', shirt: '#f6f6f6', skirt: true, shorts: true, socks: '#f4f4f4', shoe: '#3a2a20', hair: 'pony', skin: 0, scale: 0.9 }),
    person(d, { x: R.x + 2.2, y: RY, z: R.z - 6.4, ry: 0.3, clip: 'crouch', kind: 'casual', shirt: '#3a6ad0', pants: '#202030', shorts: true, hair: 'bob', skin: 3, scale: 0.9 })];
  const bt = L.canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#f6f6f6'; g.fillRect(0, 0, w, h); g.fillStyle = '#111'; for (let i = 0; i < 12; i++) { g.beginPath(); const x = (i * 53) % w, y = (i * 37) % h; for (let k = 0; k < 5; k++) g.lineTo(x + Math.cos(k * 1.256) * 12, y + Math.sin(k * 1.256) * 12); g.fill(); } });
  const ball = L.mesh(new THREE.SphereGeometry(0.12, 24, 16), new THREE.MeshStandardMaterial({ map: bt, roughness: 0.5 }), 0, 0, 0, d);
  const bs = { x: R.x - 2.1, z: R.z + 0.6, y: 0 }; const btl = gsap.timeline({ paused: true });
  btl.to(bs, { x: R.x + 1.4, z: R.z - 4.6, duration: 1.2, ease: 'power1.out' }, 0.3).to(bs, { y: 1.6, duration: 0.55, ease: 'power2.out' }, 0.3).to(bs, { y: 0, duration: 0.65, ease: 'bounce.out' }, 0.85);
  const fly = await birds(d, 6, V3(R.x, 0, R.z - 120), 160, RY + 15, RY + 30);
  const c = cam(54);
  const p0 = V3(R.x + 6.0, RY + 2.6, R.z + 1.8), q = V3(SITES.tower.x, RY + 14, SITES.tower.z);
  const move = rig(c, { x: p0.x, y: p0.y, z: p0.z, tx: q.x, ty: q.y, tz: q.z }, { x: p0.x + 0.6, y: p0.y - 0.3, z: p0.z - 0.5 }, 1.33);
  return { scene, cam: c, dur: 1.33, grade: { exposure: 0.75, sat: 1.12, warm: [1.05, 0.99, 0.95], bloom: 0.42, thresh: 0.75, vign: 0.2 },
    update(t) { move(t); btl.seek(t); ball.position.set(bs.x, RY + 0.12 + bs.y, bs.z); ball.rotation.x = t * 8;
      players.forEach((p) => p.set(t)); players[1].root.position.x = R.x + 1.5 - t * 1.0; fly(t); } };
});
