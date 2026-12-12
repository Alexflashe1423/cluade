// "how japan must feel like:" v3 — PBR, HDRI skies, Poly Haven assets, Mixamo-animated people, GSAP camera/prop timelines.
import * as THREE from 'three';
import gsap from 'gsap';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as L from './lib.js';
import * as P from './props.js';
const { V3, C, rr, pick, srand, rnd, box, mesh, ground, std, pbr } = L;

export const SHOTS = [];
let inited = false;
async function init() { if (!inited) { await P.propsInit(); inited = true; } }
function camera(fov = 50) { return new THREE.PerspectiveCamera(fov, L.W / L.H, 0.1, 20000); }
// GSAP-driven camera: tween a plain state object, then apply it each frame
function camRig(cam, from, to, dur, ease = 'sine.inOut') {
  const s = Object.assign({}, from), tl = gsap.timeline({ paused: true });
  tl.to(s, Object.assign({ duration: dur, ease }, to), 0);
  return { tl, apply(t) { tl.seek(t, false); cam.position.set(s.x, s.y, s.z); cam.lookAt(s.tx, s.ty, s.tz); if (s.roll) cam.rotateZ(s.roll); } };
}
function bend(p, o) { for (const [b, r] of Object.entries(o)) { const bone = p.bones[b]; if (bone) { bone.rotation.x += r[0] || 0; bone.rotation.y += r[1] || 0; bone.rotation.z += r[2] || 0; } } }
const gl = new GLTFLoader();
let BIRD = null;
async function birds(scene, n, area, h0, h1) {
  if (!BIRD) BIRD = await gl.loadAsync('../assets/chars/Stork.glb');
  const list = [];
  for (let i = 0; i < n; i++) {
    const b = BIRD.scene.clone(); b.scale.setScalar(rr(0.012, 0.02)); scene.add(b);
    const mixer = new THREE.AnimationMixer(b); mixer.clipAction(BIRD.animations[0]).play();
    const x0 = rr(area[0], area[1]), z0 = rr(area[2], area[3]), y0 = rr(h0, h1), sp = rr(4, 8), off = rr(0, 1);
    b.rotation.y = Math.PI / 2;
    list.push((t) => { b.position.set(x0 + t * sp, y0 + Math.sin(t * 2 + i) * 0.5, z0); mixer.setTime(t + off); });
  }
  return (t) => list.forEach((f) => f(t));
}
function petals(scene, n, b) {
  const geo = new THREE.PlaneGeometry(0.05, 0.035), mat = std('#ffd0dc', { side: THREE.DoubleSide, emissive: C('#ff9ab0'), emissiveIntensity: 0.15 });
  const im = new THREE.InstancedMesh(geo, mat, n); scene.add(im);
  const d = Array.from({ length: n }, () => [rr(b[0], b[1]), rr(b[2], b[3]), rr(b[4], b[5]), rr(0.4, 1.0), rr(0, 6)]);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = V3(1, 1, 1), p = V3(0, 0, 0);
  return (t) => { d.forEach(([x, y, z, v, ph], i) => { p.set(x + Math.sin(t * 1.7 + ph) * 0.35 + t * 0.5, y - t * v, z); e.set(t * 3 + ph, t * 2 + ph, ph); q.setFromEuler(e); m.compose(p, q, s); im.setMatrixAt(i, m); }); im.instanceMatrix.needsUpdate = true; };
}
function kite(parent, col) {
  const g = new THREE.Group(); parent.add(g);
  const shape = new THREE.Shape(); shape.moveTo(0, 1); shape.lineTo(-0.7, 0); shape.lineTo(0, -1.2); shape.lineTo(0.7, 0); shape.closePath();
  const tex = L.canvasTex(256, 256, (c, w, h) => { c.fillStyle = col; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = `bold 120px ${L.JP}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('凧', w / 2, h / 2); });
  const geo = new THREE.ShapeGeometry(shape); geo.computeBoundingBox();
  const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (geo.attributes.position.getX(i) + 0.7) / 1.4, (geo.attributes.position.getY(i) + 1.2) / 2.2);
  mesh(geo, new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: 0.8 }), 0, 0, 0, g);
  const tail = []; for (let i = 0; i < 6; i++) tail.push(box(0.16, 0.28, 0.01, std(i % 2 ? '#ffffff' : '#f0d040', { side: THREE.DoubleSide }), 0, -1.5 - i * 0.4, 0, g));
  g.scale.setScalar(1.3);
  return { g, tail };
}
function stringLine(parent) { const geo = new THREE.BufferGeometry().setFromPoints([V3(0, 0, 0), V3(0, 1, 0)]); const l = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: '#f4f4f4' })); parent.add(l); return l; }

// ---------------------------------------------------------------- 1. HOOK: kite over a hillside town, pagoda, sakura, Fuji
SHOTS.push(async (renderer) => {
  await init();
  const scene = new THREE.Scene(); const { sunDir } = await L.hdri(scene, renderer, 'day', { bg: 1.0, env: 0.9 });
  scene.fog = new THREE.Fog('#c4d6e8', 300, 16000);
  L.sunLight(scene, V3(0.35, 0.75, 0.55).normalize(), '#fff2dc', 2.6, V3(0, 0, -4), 14);
  ground(30, 14, await pbr('stone_pathway', [4, 2]), 0, 0, 0.9, scene);
  box(16, 0.95, 0.6, await pbr('japanese_stone_wall', [4, 0.3]), 2, 0.47, -6.3, scene);
  box(16.2, 0.12, 0.8, await pbr('concrete_floor_02', [4, 0.2]), 2, 1.0, -6.3, scene);
  box(80, 8, 0.8, await pbr('japanese_stone_wall', [14, 1.4]), 0, -3.9, -7.1, scene);
  await L.place(scene, 'painted_wooden_bench', 5.0, 0, -3.8, 1.6, 0.1);
  P.stoneLantern(scene, -4.4, 0, -5.0, 1.0);
  for (const [x, n] of [[-2.2, 'potted_plant_02'], [3.4, 'potted_plant_01'], [7.4, 'potted_plant_02']]) await L.place(scene, n, x, 0, -5.6, 1.0, rr(0, 6));
  P.vending(scene, 8.6, 0, -4.4, -Math.PI / 2 + 0.3);
  P.bicycle(scene, 6.4, 0, -1.2, 0.4, '#2a6ad0');
  await P.sakura(scene, -6.8, 0, -2.4, 1.7);
  const fall = petals(scene, 220, [-8, 9, 0, 9, -10, 2]);
  // hillside town below
  const SL = 0.25, hy = (z) => Math.max(-70, (z + 6.5) * SL - 6);
  const hill = ground(700, 320, await pbr('sparse_grass', [90, 45], { color: '#9aae80' }), 0, hy(-160), -160, scene); hill.rotation.x = -Math.PI / 2 - Math.atan(SL);
  ground(20000, 12000, await pbr('sparse_grass', [1200, 700], { color: '#8ea478' }), 0, -70.3, -6000, scene);
  srand(4);
  for (let z = -16; z > -190; z -= rr(8, 10)) for (let x = -100; x < 100; x += rr(8.5, 10.5)) {
    if (x > -44 && x < -6 && z < -40 && z > -84) continue;
    await L.jpHouse(scene, x + rr(-1.5, 1.5), hy(z) - 0.3, z, { floors: z > -40 ? 1 : (rnd() < 0.6 ? 2 : 1), ry: rr(-0.12, 0.12) });
  }
  await L.townField(scene, { x0: -320, x1: 320, z0: -190, z1: -300, yAt: (x, z) => hy(z) - 0.5, count: 1600, seed: 7, tallFrac: 0 });
  await L.townField(scene, { x0: -320, x1: 320, z0: -14, z1: -190, yAt: (x, z) => hy(z) - 0.5, count: 900, seed: 27, tallFrac: 0, skip: (x, z) => (Math.abs(x) < 105) || (x > -44 && x < -6 && z < -40 && z > -84) });
  await L.townField(scene, { x0: -1800, x1: 1800, z0: -300, z1: -2600, y: -70, count: 4200, seed: 8, tallFrac: 0.08, hTallMax: 40 });
  for (let i = 0; i < 10; i++) { const z = rr(-46, -82), x = rr(-42, -10); await P.sakura(scene, x, hy(z) - 0.4, z, rr(1.4, 2.0), i % 2 ? 'island_tree_01' : 'island_tree_02', pick(['#f7b9cc', '#f4a8c0', '#fbd2de'])); }
  for (let i = 0; i < 12; i++) { const z = rr(-20, -180), x = rr(-110, 110); await L.place(scene, i % 3 ? 'island_tree_02' : 'tree_small_02', x, hy(z) - 0.4, z, rr(1.2, 1.8), rr(0, 6)); }
  P.pagoda(scene, -24, hy(-62) - 0.5, -62, 2.2);
  const poles = []; for (let z = -12; z > -170; z -= 22) poles.push(P.utilityPole(scene, 22, hy(z), z, 10));
  P.wireRun(scene, poles, 0.9);
  P.fuji(scene, 900, -70, -9500, 2.5, '#aac6e2', 0.3);
  const fly = await birds(scene, 5, [-60, 20, -60, -120], 25, 45);
  // people (backs to camera) — mocap idle + bone overrides
  const kid = L.person(scene, { x: -0.7, z: -2.6, ry: Math.PI, clip: 'idle', outfit: 1, scale: 0.85 });
  const w1 = L.person(scene, { x: 1.5, z: -5.6, ry: Math.PI, clip: 'idle', outfit: 4, scale: 0.88 });
  const w2 = L.person(scene, { x: 2.4, z: -5.5, ry: Math.PI - 0.2, clip: 'agree', outfit: 5, scale: 0.84 });
  const k1 = kite(scene, '#d62a2a'); const str = stringLine(scene);
  const small = []; for (let i = 0; i < 6; i++) { const k = kite(scene, pick(['#2a6ad8', '#e8c020', '#d84a8a', '#30a860', '#f07020'])); k.g.scale.setScalar(1.0); k.g.position.set(rr(-140, 160), rr(30, 70), rr(-160, -300)); small.push(k); }
  const kiteS = { x: 4.6, y: 10.2, r: 0 }; const ktl = gsap.timeline({ paused: true, repeat: -1, yoyo: true });
  ktl.to(kiteS, { x: 5.6, y: 10.9, r: 0.3, duration: 0.9, ease: 'sine.inOut' });
  const cam = camera(58);
  const rig = camRig(cam, { x: 0.3, y: 3.7, z: 3.6, tx: 1.2, ty: -3.0, tz: -60 }, { x: 0.7, y: 3.55, z: 2.7, tx: 1.6, ty: -3.4 }, 1.79, 'power1.out');
  return { scene, cam, dur: 1.79, grade: { exposure: 1.0, sat: 1.08, vign: 0.16, bloom: 0.15 },
    update(t) {
      rig.apply(t); ktl.seek(t);
      kid.set(t); bend(kid, { LeftArm: [1.7 + Math.sin(t * 5) * 0.08, 0, 0], RightArm: [1.5, 0, 0], LeftForeArm: [0, 0, 0.2], Head: [-0.35, 0, 0] });
      w1.set(t); w2.set(t);
      k1.g.position.set(kiteS.x, kiteS.y, -20); k1.g.rotation.z = kiteS.r; k1.tail.forEach((s, i) => { s.position.x = Math.sin(t * 6 - i * 0.7) * 0.12 * i; });
      kid.root.updateMatrixWorld(true); const hand = V3(); kid.bones.LeftHand.getWorldPosition(hand);
      str.geometry.setFromPoints([hand, k1.g.position.clone().add(V3(0, -1.2, 0))]);
      small.forEach((k, i) => { k.g.rotation.z = Math.sin(t * 2 + i) * 0.3; });
      fall(t); fly(t);
    } };
});

// ---------------------------------------------------------------- 2. POV bicycle down a coastal street to the sea
SHOTS.push(async (renderer) => {
  await init();
  const scene = new THREE.Scene(); await L.hdri(scene, renderer, 'day2', { bg: 1.0, env: 0.9 });
  scene.fog = new THREE.Fog('#c8dcec', 200, 16000);
  const SL = 0.15, yAt = (z) => z * SL, tilt = -Math.PI / 2 + Math.atan(SL);
  L.sunLight(scene, V3(-0.5, 0.8, 0.3).normalize(), '#fff2dc', 2.6, V3(0, yAt(-14), -14), 20);
  const slab = (w, len, mat, x, zc, dy = 0) => { const m = mesh(new THREE.PlaneGeometry(w, len), mat, x, yAt(zc) + dy, zc, scene); m.rotation.x = tilt; m.castShadow = false; return m; };
  slab(240, 440, await pbr('grey_stone_path', [60, 110]), 0, -180, -0.05);
  slab(7.6, 400, await pbr('asphalt_02', [2, 100]), 0, -180, 0);
  for (const x of [-3.5, 3.5]) slab(0.13, 400, std('#efeee6'), x, -180, 0.01);
  const mark = L.canvasTex(512, 256, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(245,245,238,0.95)'; g.font = `bold 120px ${L.JP}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.save(); g.translate(w / 2, h / 2); g.scale(1, 1.6); g.fillText('止まれ', 0, 0); g.restore(); });
  const mk = slab(3.4, 4.5, new THREE.MeshStandardMaterial({ map: mark, transparent: true, roughness: 0.7 }), 0, -15, 0.02); mk.rotation.z = Math.PI;
  for (let i = 0; i < 7; i++) slab(0.5, 3.5, std('#efeee6'), -3 + i, -30, 0.02);
  srand(9);
  for (const s of [-1, 1]) {
    for (let z = 4; z > -320; z -= rr(8.5, 10.5)) {
      await L.jpHouse(scene, s * 7.6, yAt(z), z, { ry: -s * Math.PI / 2, w: rr(6.5, 8.5), d: rr(6, 7), floors: rnd() < 0.8 ? 2 : 1 });
      if (z > -120) {
        if (rnd() < 0.25) P.vending(scene, s * 4.2, yAt(z - 3), z - 3, -s * Math.PI / 2);
        if (rnd() < 0.35) await L.place(scene, pick(['potted_plant_01', 'potted_plant_02', 'planter_box_01']), s * 4.1, yAt(z - 5), z - 5, 1, rr(0, 6));
        if (rnd() < 0.2) P.bicycle(scene, s * 4.0, yAt(z - 6.5), z - 6.5, 0.15, pick(['#c83a2a', '#e8e8e8', '#2a6ad0', '#2a2a2a']));
        if (rnd() < 0.3) await L.place(scene, 'exterior_aircon_unit', s * 4.25, yAt(z - 1.5), z - 1.5, 0.6, -s * Math.PI / 2);
        if (rnd() < 0.15) await L.place(scene, 'metal_trash_can', s * 4.0, yAt(z - 4), z - 4, 1, 0);
      }
    }
    const poles = []; for (let z = 0; z > -320; z -= 22) poles.push(P.utilityPole(scene, s * 4.2, yAt(z), z, 10));
    P.wireRun(scene, poles, 0.8);
  }
  for (let z = -11; z > -320; z -= 44) P.sagWire(scene, V3(-4.2, yAt(z) + 9.7, z), V3(4.2, yAt(z) + 9.5, z), 0.5);
  const walkers = [L.person(scene, { x: -2.3, y: yAt(-24), z: -24, ry: Math.PI, clip: 'walk', outfit: 0 }), L.person(scene, { x: 2.4, y: yAt(-44), z: -44, ry: 0, clip: 'walk', outfit: 2 }),
    L.person(scene, { x: -2.0, y: yAt(-70), z: -70, ry: Math.PI, clip: 'walk', outfit: 5 })];
  const zEnd = -320;
  const sea = mesh(new THREE.PlaneGeometry(12000, 6000), std('#1e4a78', { metalness: 0.9, roughness: 0.18 }), 0, yAt(zEnd) - 1.2, -3400, scene); sea.rotation.x = -Math.PI / 2;
  const isl = mesh(new THREE.SphereGeometry(80, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), await pbr('forest_ground_04', [6, 3], { color: '#5a8a4a' }), 90, yAt(zEnd) - 2, -1100, scene); isl.scale.set(1.7, 0.7, 1);
  mesh(new THREE.CylinderGeometry(2, 3.5, 50, 12), std('#f0f0ec'), 100, yAt(zEnd) + 70, -1100, scene);
  P.fuji(scene, -1600, yAt(zEnd) - 1, -9500, 2.4, '#b4cee6', 0.3);
  const fly = await birds(scene, 4, [-40, 30, -120, -220], 20, 35);
  // handlebars rig on the camera
  const cam = camera(70); scene.add(cam);
  const bars = new THREE.Group(); cam.add(bars); bars.position.set(0, -0.46, -0.78); bars.rotation.x = 0.28;
  const chrome = std('#d6dade', { metalness: 0.95, roughness: 0.15 }), rubber = std('#151515', { roughness: 0.9 }), skin = std('#e2b08c', { roughness: 0.7 }), sleeve = std('#2a3a6a', { roughness: 0.9 });
  const bar = mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.1, 16), chrome, 0, 0, 0, bars); bar.rotation.z = Math.PI / 2;
  for (const s of [-1, 1]) {
    const gr = mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.18, 16), rubber, s * 0.5, 0, 0, bars); gr.rotation.z = Math.PI / 2;
    const lev = mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.16, 8), chrome, s * 0.43, -0.01, 0.07, bars); lev.rotation.z = Math.PI / 2; lev.rotation.y = s * 0.3;
    const hand = mesh(new THREE.SphereGeometry(0.06, 16, 12), skin, s * 0.5, 0.03, 0, bars); hand.scale.set(1.2, 0.8, 1.1);
    const arm = mesh(new THREE.CapsuleGeometry(0.055, 0.5, 6, 12), sleeve, s * 0.56, 0.06, 0.34, bars); arm.rotation.x = Math.PI / 2 + 0.25;
  }
  mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 16), std('#d8b040', { metalness: 0.9, roughness: 0.2 }), 0.28, 0.035, 0, bars);
  mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.4, 12), chrome, 0, -0.18, 0.02, bars);
  const camS = { z: 2 }; const tl = gsap.timeline({ paused: true }); tl.to(camS, { z: -9, duration: 0.92, ease: 'none' });
  return { scene, cam, dur: 0.92, grade: { exposure: 1.0, sat: 1.08, vign: 0.14 },
    update(t) {
      tl.seek(t); const z = camS.z;
      cam.position.set(0.6 + Math.sin(t * 9) * 0.02, yAt(z) + 1.45 + Math.abs(Math.sin(t * 14)) * 0.02, z);
      cam.lookAt(0.3, yAt(z - 40) - 1.2, z - 40); cam.rotateZ(Math.sin(t * 3) * 0.025);
      walkers.forEach((w, i) => { w.set(t); w.root.position.z += (i % 2 ? 1 : -1) * 0.02; });
      fly(t);
    } };
});

// ---------------------------------------------------------------- 3. TAIKO at a shrine festival (over the shoulder)
SHOTS.push(async (renderer) => {
  await init();
  const scene = new THREE.Scene(); await L.hdri(scene, renderer, 'golden', { bg: 1.0, env: 0.9 });
  scene.fog = new THREE.Fog('#e6d8c4', 80, 1500);
  L.sunLight(scene, V3(-0.7, 0.55, 0.45).normalize(), '#ffe2bc', 2.8, V3(0, 0, -5), 16);
  ground(160, 160, await pbr('gravel_floor', [40, 40]), 0, 0, -20, scene);
  ground(4.2, 70, await pbr('grey_stone_path', [1, 16]), 0, 0.02, -20, scene);
  const hall = new THREE.Group(); hall.position.set(0, 0, -30); scene.add(hall);
  const M = P.mats();
  box(26, 1.3, 13, await pbr('japanese_stone_wall', [6, 0.5]), 0, 0.65, 0, hall);
  box(22, 5.2, 10, await pbr('japanese_cedar_planks', [5, 1.4]), 0, 3.9, 0, hall);
  for (let i = -3; i <= 3; i++) mesh(new THREE.CylinderGeometry(0.32, 0.34, 5.4, 16), M.vermilion, i * 3.4, 3.9, 5.3, hall);
  box(23, 0.5, 0.45, M.vermilion, 0, 6.4, 5.3, hall);
  mesh(L.gableRoofGeo(28, 16, 5.6, 2.5), await pbr('grey_roof_tiles', [1, 1], { color: '#8fb8a4' }), 0, 6.6, 0, hall);
  const rope = mesh(new THREE.CylinderGeometry(0.3, 0.3, 12, 16), std('#d6bc80', { roughness: 0.95 }), 0, 5.7, 5.8, hall); rope.rotation.z = Math.PI / 2;
  for (let i = -2; i <= 2; i++) box(0.3, 0.9, 0.02, std('#ffffff'), i * 2.4, 5.0, 6.05, hall);
  box(3, 1.2, 1, await pbr('hinoki_planks', [1, 0.4]), 0, 1.9, 7.0, hall);
  P.torii(scene, -11, 0, -16, 1.05);
  for (const x of [-3.4, 3.4]) P.stoneLantern(scene, x, 0, -15, 1.15);
  srand(23);
  for (let i = 0; i < 9; i++) await L.place(scene, i % 2 ? 'island_tree_01' : 'island_tree_02', rr(-45, 45), 0, rr(-56, -42), rr(2.2, 3.2), rr(0, 6));
  for (let i = 0; i < 3; i++) await P.sakura(scene, rr(-30, 30), 0, rr(-40, -36), 2.2);
  [['たこ焼き', '#d02a2a', -12, -6], ['金魚すくい', '#2a6ad0', -12, 1], ['かき氷', '#2a9ad0', 12, -6], ['焼きそば', '#d06a20', 12, 1]].forEach(([t, col, x, z]) => P.yatai(scene, x, 0, z, t, col, x < 0 ? Math.PI / 2 : -Math.PI / 2));
  const flags = [[-7, '奉納祭', '#c0302a'], [-5, '夏祭り', '#2a3a8a'], [5, '奉納祭', '#c0302a'], [7, '夏祭り', '#2a3a8a']].map(([x, t, c]) => P.nobori(scene, x, 0, -12, t, c));
  const lan = [...P.chochinString(scene, -14, 14, 6.8, -9, 0.9), ...P.chochinString(scene, -14, 14, 6.4, -2, 0.8)];
  // drummers: mocap idle + procedural drum strikes on the arm bones; drums on stands
  const drummers = [];
  for (const [i, x] of [-3.2, 0, 3.2].entries()) {
    const d = L.person(scene, { x: x - 1.05, z: -4, ry: Math.PI / 2, clip: 'idle', outfit: 1, offset: i * 0.4 });
    const drum = new THREE.Group(); drum.position.set(x + 0.05, 1.05, -4); drum.rotation.z = Math.PI / 2; scene.add(drum);
    mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.82, 32), await pbr('japanese_cedar_planks', [2, 0.5], { color: '#b0703a' }), 0, 0, 0, drum);
    for (const yy of [0.43, -0.43]) { mesh(new THREE.CylinderGeometry(0.645, 0.645, 0.04, 32), std('#efe4cc', { roughness: 0.7 }), 0, yy, 0, drum);
      for (let k = 0; k < 24; k++) mesh(new THREE.SphereGeometry(0.022, 6, 4), std('#c8a040', { metalness: 0.9, roughness: 0.3 }), Math.cos(k / 24 * 6.28) * 0.63, yy * 0.9, Math.sin(k / 24 * 6.28) * 0.63, drum); }
    box(1.2, 0.08, 0.08, M.cedar, 0.75, 0, 0.45, drum); box(1.2, 0.08, 0.08, M.cedar, 0.75, 0, -0.45, drum);
    for (const side of ['Left', 'Right']) { const st = mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.42, 8), std('#ead9b0'), 0, 0.2, 0, d.bones[side + 'Hand']); st.scale.setScalar(1 / (L.W ? 1 : 1)); }
    drummers.push({ d, ph: i * 0.6 });
  }
  srand(21);
  const crowd = [];
  for (let i = 0; i < 30; i++) {
    const a = Math.PI * (0.04 + 0.92 * (i / 29)), r = rr(6.4, 9.5), x = Math.cos(a) * r * 1.35, z = -4 - Math.sin(a) * r * 0.9;
    crowd.push(L.person(scene, { x, z, ry: Math.atan2(-x, -4 - z), clip: i % 4 === 0 ? 'samba' : pick(['idle', 'agree', 'idle']), outfit: i % 7, scale: rr(0.9, 1.04) }));
  }
  const fg = L.person(scene, { x: -0.55, z: 3.5, ry: Math.PI, clip: 'idle', outfit: 4 });
  const cam = camera(50);
  const rig = camRig(cam, { x: 1.0, y: 1.72, z: 4.9, tx: -0.3, ty: 1.45, tz: -4 }, { x: 0.75, z: 4.6, tx: 0.2 }, 1.54);
  return { scene, cam, dur: 1.54, grade: { exposure: 1.0, sat: 1.08, warm: [1.04, 1.0, 0.95], bloom: 0.22, thresh: 0.85 },
    update(t) {
      rig.apply(t);
      drummers.forEach(({ d, ph }) => { d.set(t); const s = Math.sin(t * 9 + ph), s2 = Math.sin(t * 9 + ph + Math.PI);
        bend(d, { LeftArm: [0, -0.4, 0.9 + s * 0.9], RightArm: [0, 0.4, -0.9 - s2 * 0.9], LeftForeArm: [0, 0, 0.5 + s * 0.4], RightForeArm: [0, 0, -0.5 - s2 * 0.4], Spine: [0.15, 0, 0] }); });
      crowd.forEach((p) => p.set(t)); fg.set(t);
      flags.forEach((f, i) => { f.rotation.y = Math.sin(t * 2 + i) * 0.25; });
      lan.forEach((l, i) => { l.rotation.z = Math.sin(t * 2.5 + i) * 0.08; });
    } };
});

// ---------------------------------------------------------------- 4. RIVERSIDE baseball, Skytree skyline
SHOTS.push(async (renderer) => {
  await init();
  const scene = new THREE.Scene(); await L.hdri(scene, renderer, 'day', { bg: 1.0, env: 0.9 });
  scene.fog = new THREE.Fog('#c8dcec', 200, 7000);
  L.sunLight(scene, V3(0.4, 0.8, 0.5).normalize(), '#fff2dc', 2.6, V3(0, 0, -5), 16);
  ground(300, 100, await pbr('leafy_grass', [70, 24]), 0, 0, -12, scene);
  const infield = mesh(new THREE.CircleGeometry(13, 64), await pbr('park_dirt', [6, 6]), 0, 0.02, -6, scene); infield.rotation.x = -Math.PI / 2; infield.castShadow = false;
  const chalk = std('#f6f6f2');
  for (const [x, a] of [[3, 0.785], [-3, -0.785]]) { const l = ground(0.1, 18, chalk, x, 0.04, -6, scene); l.rotation.z = a; }
  for (const [x, z] of [[0, -9.3], [4.5, -4.8], [-4.5, -4.8], [0, -0.4]]) ground(0.42, 0.42, chalk, x, 0.05, z, scene);
  const chain = L.canvasTex(128, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = 'rgba(200,205,210,0.95)'; g.lineWidth = 2.2; for (let i = -w; i < 2 * w; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.moveTo(i, h); g.lineTo(i + h, 0); g.stroke(); } });
  chain.repeat.set(10, 4);
  mesh(new THREE.PlaneGeometry(16, 5), new THREE.MeshStandardMaterial({ map: chain, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, metalness: 0.6, roughness: 0.4 }), 0, 2.5, -14, scene);
  for (let x = -8; x <= 8; x += 4) mesh(new THREE.CylinderGeometry(0.05, 0.05, 5, 8), P.mats().metal, x, 2.5, -14, scene);
  await L.place(scene, 'painted_wooden_bench', -9, 0, -8, 2.2, 0.3);
  for (let i = 0; i < 3; i++) await L.place(scene, 'wooden_crate_01', -12 + i * 0.9, 0, -7, 0.6, rr(0, 1));
  const kids = [L.person(scene, { x: -10, z: -6.8, ry: 0.4, clip: 'agree', outfit: 1, scale: 0.82 }), L.person(scene, { x: -8.2, z: -6.6, ry: 0.2, clip: 'idle', outfit: 1, scale: 0.8 })];
  const bank = ground(5000, 34, await pbr('sparse_grass', [400, 3]), 0, -3, -60, scene); bank.rotation.x = -Math.PI / 2 - 0.3;
  ground(5000, 4, await pbr('asphalt_02', [500, 1], { color: '#d0c0a8' }), 0, 0.05, -42, scene);
  const cyc = L.person(scene, { x: -40, z: -42, ry: Math.PI / 2, clip: 'walk', outfit: 3 });
  const river = mesh(new THREE.PlaneGeometry(6000, 300), std('#2e5a80', { metalness: 0.85, roughness: 0.15 }), 0, -6, -200, scene); river.rotation.x = -Math.PI / 2;
  const conc = await pbr('concrete_floor_02', [300, 1]);
  box(3000, 2.4, 11, conc, 0, 12, -240, scene);
  for (let x = -900; x <= 900; x += 60) box(5, 20, 6, await pbr('concrete_floor_02', [1, 3]), x, 2, -240, scene);
  const truss = std('#2f6e9e', { metalness: 0.6, roughness: 0.4 });
  for (let x = -900; x <= 900; x += 8) { box(0.3, 4, 0.3, truss, x, 15.2, -235, scene); const d = box(0.25, 5.5, 0.25, truss, x + 4, 15.2, -235, scene); d.rotation.z = 0.8; }
  box(3000, 0.4, 0.4, truss, 0, 17.2, -235, scene);
  const train = new THREE.Group(); scene.add(train);
  for (let i = 0; i < 9; i++) { box(19.4, 3.6, 3.2, std('#e8eae8', { metalness: 0.3, roughness: 0.3 }), i * 20, 15.3, -241, train); box(19.4, 0.5, 3.25, std('#f0b020'), i * 20, 14.9, -241, train); box(18, 0.9, 3.25, std('#20303e', { roughness: 0.1, metalness: 0.5 }), i * 20, 15.9, -241, train); }
  await L.townField(scene, { x0: -2000, x1: 2000, z0: -340, z1: -2400, y: -6, count: 1800, seed: 12, tallFrac: 0.3, hTallMin: 30, hTallMax: 130, wMin: 12, wMax: 28, flat: true });
  P.skytree(scene, -300, -6, -2600, 1.0);
  // players
  const batter = L.person(scene, { x: -1.1, z: -9, ry: Math.PI / 2, clip: 'idle', outfit: 1, offset: 0 });
  const bat = await L.model('baseball_bat'); bat.scale.setScalar(1 / (batter.root.scale.x)); batter.bones.RightHand.add(bat); bat.rotation.set(0, 0, Math.PI);
  const fielder = L.person(scene, { x: -0.75, z: 2.6, ry: Math.PI, clip: 'idle', outfit: 0 });
  const runner = L.person(scene, { x: 4, z: -6, ry: -0.7, clip: 'run', outfit: 4, scale: 0.95 });
  const catcher = L.person(scene, { x: -1.2, z: -10.3, ry: 0, clip: 'sneak_pose', outfit: 3 });
  const ump = L.person(scene, { x: -1.0, z: -11.5, ry: 0, clip: 'idle', outfit: 3 });
  const ball = mesh(new THREE.SphereGeometry(0.11, 24, 16), std('#ffffff', { roughness: 0.5 }), 0, 0, 0, scene);
  const bS = { x: -0.9, y: 1.1, z: -9 }; const btl = gsap.timeline({ paused: true });
  btl.to(bS, { x: -0.2, z: -1, duration: 1.38, ease: 'none' }, 0).to(bS, { y: 7.5, duration: 0.9, ease: 'power2.out' }, 0).to(bS, { y: 6.0, duration: 0.48, ease: 'power1.in' }, 0.9);
  const fly = await birds(scene, 3, [-60, 0, -80, -140], 25, 40);
  const cam = camera(52);
  const rig = camRig(cam, { x: 0.3, y: 1.6, z: 6.8, tx: -0.2, ty: 3.0, tz: -10 }, { x: 0.6, y: 1.65, z: 6.4, ty: 3.6 }, 1.38);
  return { scene, cam, dur: 1.38, grade: { exposure: 1.0, sat: 1.08, vign: 0.14 },
    update(t) {
      rig.apply(t); btl.seek(t); ball.position.set(bS.x, bS.y, bS.z);
      batter.set(t); const sw = Math.min(1, t / 0.22); bend(batter, { Spine1: [0, -1.0 + sw * 2.0, 0], RightArm: [0.6, 0, -0.9], LeftArm: [0.6, 0, 0.9] });
      fielder.set(t); bend(fielder, { RightArm: [0, 0, -2.4], Head: [-0.5, 0, 0] });
      runner.set(t); runner.root.position.x = 4 + t * 3.5; runner.root.position.z = -6 + t * 2.6;
      catcher.set(t); ump.set(t); kids.forEach((k) => k.set(t));
      cyc.set(t); cyc.root.position.x = -40 + t * 1.4;
      train.position.x = -300 + t * 60; fly(t);
    } };
});

// ---------------------------------------------------------------- 5. SHINKANSEN past Fuji through rice paddies
SHOTS.push(async (renderer) => {
  await init();
  const scene = new THREE.Scene(); await L.hdri(scene, renderer, 'day', { bg: 1.0, env: 0.9 });
  scene.fog = new THREE.Fog('#c6dcea', 400, 16000);
  L.sunLight(scene, V3(-0.3, 0.8, 0.6).normalize(), '#fff4e0', 2.6, V3(40, 8, 0), 60);
  const grass = await pbr('leafy_grass', [1, 1]);
  const rice = L.canvasTex(1024, 1024, (g, w, h) => {
    g.drawImage(grass.map.image, 0, 0, w, h); g.fillStyle = 'rgba(60,100,40,0.22)'; g.fillRect(0, 0, w, h);
    for (let y = 6; y < h; y += 9) for (let x = 4; x < w; x += 9) { g.strokeStyle = ['#5f9a44', '#74a852', '#4a8236'][(x + y) % 3]; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 2, y - 8); g.moveTo(x, y); g.lineTo(x + 2, y - 8); g.stroke(); }
    g.fillStyle = '#7a6a48'; g.fillRect(0, 0, w, 10); g.fillRect(0, 0, 10, h);
  }); rice.repeat.set(160, 40);
  ground(16000, 4000, new THREE.MeshStandardMaterial({ map: rice, normalMap: grass.normalMap, roughness: 0.85 }), 4000, 0, -1800, scene);
  const conc = await pbr('concrete_floor_02', [600, 1]);
  box(16000, 1.2, 12, conc, 4000, 7.5, 0, scene); box(16000, 1.8, 0.25, conc, 4000, 9.0, 5.9, scene);
  for (let x = -400; x < 8000; x += 40) box(3, 7.5, 6, await pbr('concrete_floor_02', [1, 2]), x, 3.75, 0, scene);
  const M = P.mats();
  for (let x = -400; x < 8000; x += 50) { box(0.35, 7, 0.35, M.metal, x, 11.5, -5.6, scene); box(0.25, 0.25, 11, M.metal, x, 14.8, 0, scene); }
  P.sagWire(scene, V3(-400, 14.2, -1.5), V3(8000, 14.2, -1.5), 0); P.sagWire(scene, V3(-400, 14.2, 1.5), V3(8000, 14.2, 1.5), 0);
  const train = P.shinkansen(scene);
  srand(31);
  for (let i = 0; i < 55; i++) await L.jpHouse(scene, rr(-200, 2600), 0, rr(-70, -700), { floors: rnd() < 0.5 ? 1 : 2, ry: rr(-0.3, 0.3), fence: false });
  for (let i = 0; i < 18; i++) await L.place(scene, pick(['island_tree_01', 'island_tree_02', 'tree_small_02']), rr(-150, 1800), 0, rr(-40, -500), rr(1.6, 2.6), rr(0, 6));
  for (let i = 0; i < 6; i++) { const h = mesh(new THREE.SphereGeometry(rr(160, 280), 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), await pbr('forest_ground_04', [10, 5], { color: '#4e7a42' }), rr(-300, 2600), 0, rr(-1200, -1700), scene); h.scale.y = rr(0.3, 0.45); }
  P.fuji(scene, 1800, -20, -9500, 3.0, '#aecbe6', 0.28);
  const fly = await birds(scene, 4, [-20, 80, -60, -140], 25, 45);
  const cam = camera(46);
  const trS = { x: 0 }; const ttl = gsap.timeline({ paused: true }); ttl.to(trS, { x: 80, duration: 0.92, ease: 'none' });
  return { scene, cam, dur: 0.92, grade: { exposure: 1.0, sat: 1.1, vign: 0.14 },
    update(t) {
      ttl.seek(t); train.position.x = trS.x;
      cam.position.set(trS.x - 14 + t * 5, 15.5, 36); cam.lookAt(trS.x + 12, 22, -300); fly(t);
    } };
});

// ---------------------------------------------------------------- 6. SUNSET at the floating torii, deer on the shore
SHOTS.push(async (renderer) => {
  await init();
  const scene = new THREE.Scene(); const { sunDir } = await L.hdri(scene, renderer, 'sunset', { bg: 1.0, env: 0.8 });
  scene.fog = new THREE.Fog('#e8a070', 200, 3500);
  // aim the camera at the sun: put the torii along the sun azimuth
  const az = Math.atan2(sunDir.x, -sunDir.z);
  const fwd = V3(Math.sin(az), 0, -Math.cos(az));
  L.sunLight(scene, V3(sunDir.x, Math.max(0.12, sunDir.y), sunDir.z).normalize(), '#ffb070', 2.4, V3(0, 0, 2), 14);
  const waveN = L.canvasTex(256, 256, (g, w, h) => { const id = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, a = Math.sin(x * 0.15 + Math.sin(y * 0.07) * 2) * 0.5 + Math.sin(y * 0.21 + x * 0.05) * 0.5;
      id.data[i] = 128 + a * 40; id.data[i + 1] = 128 + Math.cos(y * 0.18 + x * 0.04) * 40; id.data[i + 2] = 255; id.data[i + 3] = 255; } g.putImageData(id, 0, 0); }, false);
  waveN.repeat.set(300, 300);
  const water = mesh(new THREE.PlaneGeometry(8000, 8000), new THREE.MeshStandardMaterial({ color: '#30284a', metalness: 0.95, roughness: 0.12, normalMap: waveN, normalScale: new THREE.Vector2(0.35, 0.35) }), 0, 0, 0, scene);
  water.rotation.x = -Math.PI / 2; water.castShadow = false;
  const root = new THREE.Group(); root.rotation.y = -az; scene.add(root);           // everything below is laid out facing the sun
  P.torii(root, 0, -0.5, -62, 2.1);
  const M = P.mats();
  for (let i = 0; i < 9; i++) {
    const x = 28 + i * 9, z = -42 - i * 6;
    box(9, 0.4, 5, M.hinoki, x, 1.4, z, root);
    for (const dx of [-4, 0, 4]) for (const dz of [-2.2, 2.2]) mesh(new THREE.CylinderGeometry(0.15, 0.15, 3.8, 10), M.vermilion, x + dx, 0.9, z + dz, root);
    box(8, 2.6, 0.2, M.white, x, 2.9, z - 2.3, root);
    mesh(L.gableRoofGeo(9.6, 6, 1.8, 2), M.roof, x, 4.2, z, root);
  }
  srand(41);
  for (let i = 0; i < 8; i++) { const h = mesh(new THREE.SphereGeometry(rr(90, 170), 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), await pbr('forest_ground_04', [8, 4], { color: '#4a3e5e' }), rr(-800, 800), -2, rr(-800, -1200), root); h.scale.y = rr(0.35, 0.65); }
  ground(90, 20, await pbr('coast_sand_01', [12, 3]), 0, 0.16, 7, root);
  for (let i = 0; i < 5; i++) await L.place(root, 'coast_rocks_01', (i % 2 ? 1 : -1) * rr(6, 14), 0.1, rr(-1, 6), rr(0.6, 1.0), rr(0, 6));
  for (const x of [-9, -5.5, 6, 9.5]) P.stoneLantern(root, x, 0.16, -1.5, 0.95);
  const couple = [L.person(root, { x: -1.3, y: 0.16, z: 3.2, ry: Math.PI, clip: 'idle', outfit: 1 }), L.person(root, { x: -0.7, y: 0.16, z: 3.2, ry: Math.PI - 0.15, clip: 'idle', outfit: 5, scale: 0.95 })];
  const shooter = L.person(root, { x: 2.2, y: 0.16, z: 1.6, ry: Math.PI - 0.2, clip: 'idle', outfit: 2 });
  const deers = [P.deer(root, 3.8, 0.16, 3.6, -0.9), P.deer(root, -4.4, 0.16, 1.8, 0.7), P.deer(root, 5.8, 0.16, 0.6, -1.8)];
  const fly = await birds(root, 6, [-80, 20, -120, -200], 20, 40);
  const cam = camera(52);
  const s = { x: 0.6, y: 1.55, z: 9.6, ty: 6.5 }; const tl = gsap.timeline({ paused: true }); tl.to(s, { x: 0.2, z: 9.0, ty: 6.8, duration: 1.58, ease: 'sine.inOut' });
  return { scene, cam, dur: 1.58, grade: { exposure: 1.05, sat: 1.12, warm: [1.04, 1.0, 0.96], bloom: 0.3, thresh: 0.8, vign: 0.2 },
    update(t) {
      tl.seek(t);
      const p = V3(s.x, s.y, s.z).applyAxisAngle(V3(0, 1, 0), -az), tg = V3(0.3, s.ty, -62).applyAxisAngle(V3(0, 1, 0), -az);
      cam.position.copy(p); cam.lookAt(tg);
      waveN.offset.set(t * 0.02, t * 0.015);
      couple.forEach((c) => c.set(t)); shooter.set(t); bend(shooter, { LeftArm: [0, -0.9, 1.0], RightArm: [0, 0.9, -1.0], LeftForeArm: [0, 0, 1.2], RightForeArm: [0, 0, -1.2] });
      deers.forEach((d, i) => { d.neck.rotation.x = 0.3 + Math.max(0, Math.sin(t * 1.6 + i * 2)) * 0.9; });
      fly(t);
    } };
});

// ---------------------------------------------------------------- 7. TOKYO rooftop at dusk, friends playing football (end shot -> freeze)
SHOTS.push(async (renderer) => {
  await init();
  const scene = new THREE.Scene(); await L.hdri(scene, renderer, 'dusk', { bg: 1.0, env: 0.9 });
  scene.fog = new THREE.Fog('#d89a80', 400, 14000);
  const RY = 40;
  L.sunLight(scene, V3(-0.85, 0.35, 0.4).normalize(), '#ffb27a', 2.4, V3(0, RY, -4), 14);
  ground(22, 16, await pbr('concrete_floor_02', [4, 3]), 0, RY + 0.03, -4, scene);
  const bld = await L.facade(40, { floors: 8, cols: 4, balcony: true, ac: true, lit: 0.45 });
  box(22, RY, 16, bld, 0, RY / 2, -4, scene);
  const chain = L.canvasTex(128, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = 'rgba(200,205,210,0.95)'; g.lineWidth = 2.2; for (let i = -w; i < 2 * w; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.moveTo(i, h); g.lineTo(i + h, 0); g.stroke(); } });
  chain.repeat.set(14, 2);
  const fm = new THREE.MeshStandardMaterial({ map: chain, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, metalness: 0.6, roughness: 0.4 });
  const conc = await pbr('concrete_floor_02', [3, 0.2]);
  for (const [w, x, z, ry] of [[22, 0, 4, 0], [22, 0, -12, 0], [16, 11, -4, Math.PI / 2], [16, -11, -4, Math.PI / 2]]) { const f = mesh(new THREE.PlaneGeometry(w, 2.4), fm, x, RY + 1.2, z, scene); f.rotation.y = ry; box(ry ? 0.15 : w, 0.4, ry ? w : 0.15, conc, x, RY + 0.2, z, scene); }
  box(4, 3, 3, await L.facade(41, { floors: 1, cols: 1, door: true }), -7.5, RY + 1.5, 1.5, scene);
  mesh(new THREE.CylinderGeometry(1.4, 1.4, 2.6, 32), std('#6f8ea2', { metalness: 0.5, roughness: 0.4 }), -7.5, RY + 4.6, -9.5, scene);
  for (const [x, z] of [[-8.5, -10.4], [-6.5, -10.4], [-8.5, -8.6], [-6.5, -8.6]]) box(0.15, 3.3, 0.15, P.mats().metal, x, RY + 1.65, z, scene);
  for (let i = 0; i < 4; i++) await L.place(scene, 'exterior_aircon_unit', 5.5 + i * 1.6, RY, -11.2, 0.8, 0);
  for (const x of [-9.6, 9.6]) await L.place(scene, 'potted_plant_01', x, RY, -1, 1.1, 0);
  const ballM = L.canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#f6f6f6'; g.fillRect(0, 0, w, h); g.fillStyle = '#111'; for (let i = 0; i < 12; i++) { g.beginPath(); const x = (i * 53) % w, y = (i * 37) % h; for (let k = 0; k < 5; k++) g.lineTo(x + Math.cos(k * 1.256) * 12, y + Math.sin(k * 1.256) * 12); g.fill(); } });
  const ball = mesh(new THREE.SphereGeometry(0.12, 24, 16), new THREE.MeshStandardMaterial({ map: ballM, roughness: 0.5 }), 0, 0, 0, scene);
  await L.townField(scene, { x0: -1200, x1: 1200, z0: 40, z1: -2000, y: 0, count: 2200, seed: 19, tallFrac: 0.4, hTallMin: 30, hTallMax: 110, wMin: 12, wMax: 28, lit: 0.55, flat: true,
    skip: (x, z) => Math.abs(x) < 45 && z > -45, hCap: (x, z) => 30 + Math.max(0, Math.hypot(x, z) - 220) * 0.22 });
  srand(61);
  const words = ['ラーメン', 'カラオケ', '薬', 'ホテル', '居酒屋', '寿司', 'ゲーム', 'カフェ', '本', '焼肉'];
  for (let i = 0; i < 22; i++) {
    const wd = pick(words), col = pick(['#ff3a6a', '#3ae0ff', '#ffd448', '#ff8a2a', '#b070ff', '#48ff9a']);
    const t = P.sign(wd, '#120a12', col, 512, 192, wd.length > 3 ? 92 : 140);
    const a = rr(-1.2, 1.2), r = rr(70, 320);
    const n = mesh(new THREE.PlaneGeometry(rr(7, 13), rr(3, 5)), new THREE.MeshStandardMaterial({ map: t, emissive: C('#ffffff'), emissiveMap: t, emissiveIntensity: 2.2 }), Math.sin(a) * r, rr(16, 34), -Math.cos(a) * r - 30, scene);
    n.lookAt(0, n.position.y, 10);
  }
  P.tokyoTower(scene, -120, 0, -560, 1.0, 1.2);
  P.fuji(scene, 1400, -40, -9500, 2.6, '#b88a9a', 0.4);
  const players = [L.person(scene, { x: -2.5, y: RY, z: -3, ry: 0.6, clip: 'run', outfit: 1, scale: 0.9 }), L.person(scene, { x: 1.5, y: RY, z: -6.5, ry: -2.4, clip: 'run', outfit: 4, scale: 0.88 }),
    L.person(scene, { x: 4.0, y: RY, z: -1.0, ry: -1.6, clip: 'idle', outfit: 2, scale: 0.86 }), L.person(scene, { x: 2.2, y: RY, z: -10.6, ry: 0, clip: 'sneak_pose', outfit: 5, scale: 0.9 })];
  const fly = await birds(scene, 5, [-80, 20, -60, -160], 55, 75);
  const bS = { x: -2.2, z: -2.6, y: 0 }; const btl = gsap.timeline({ paused: true });
  btl.to(bS, { x: 1.2, z: -6.0, duration: 1.33, ease: 'power1.out' }, 0).to(bS, { y: 1.6, duration: 0.66, ease: 'power2.out' }, 0).to(bS, { y: 0, duration: 0.67, ease: 'bounce.out' }, 0.66);
  const cam = camera(52);
  const rig = camRig(cam, { x: 4.4, y: RY + 4.8, z: 5.6, tx: -1, ty: RY + 1.8, tz: -24 }, { x: 3.9, y: RY + 4.6, z: 5.0 }, 1.33);
  return { scene, cam, dur: 1.33, grade: { exposure: 1.0, sat: 1.1, warm: [1.05, 0.99, 0.95], bloom: 0.4, thresh: 0.75, vign: 0.2 },
    update(t) {
      rig.apply(t); btl.seek(t); ball.position.set(bS.x, RY + 0.12 + bS.y, bS.z); ball.rotation.x = t * 8;
      players.forEach((p) => p.set(t)); players[0].root.position.x = -2.5 + t * 0.8; players[1].root.position.x = 1.5 - t * 1.2;
      fly(t);
    } };
});
