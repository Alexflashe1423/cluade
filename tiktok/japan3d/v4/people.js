// Original stylised characters + hand-keyed animation clips (three.js AnimationMixer). No external rigs.
import * as THREE from 'three';

const R = (d) => d * Math.PI / 180;
const MAT = {};
function mat(col, o = {}) { const k = col + JSON.stringify(o); return MAT[k] || (MAT[k] = new THREE.MeshStandardMaterial(Object.assign({ color: col, roughness: 0.75 }, o))); }
function part(geo, m, x = 0, y = 0, z = 0, parent) { const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); me.castShadow = true; me.receiveShadow = true; parent.add(me); return me; }
function joint(name, x, y, z, parent) { const g = new THREE.Group(); g.name = name; g.position.set(x, y, z); parent.add(g); return g; }
function lathe(profile, seg = 20) { return new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), seg); }
const TEXC = {};
function patternTex(kind, base, accent) {
  const key = kind + base + accent; if (TEXC[key]) return TEXC[key];
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 128, 128);
  if (kind === 'stripe') { g.fillStyle = accent; for (let y = 0; y < 128; y += 16) g.fillRect(0, y, 128, 6); }
  if (kind === 'flower') { for (let i = 0; i < 40; i++) { g.fillStyle = i % 3 ? accent : '#ffffff'; const x = (i * 37) % 128, y = (i * 53) % 128; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + Math.cos(k * 1.257) * 5, y + Math.sin(k * 1.257) * 5, 4, 0, 7); g.fill(); } g.fillStyle = '#ffd860'; g.beginPath(); g.arc(x, y, 2.5, 0, 7); g.fill(); } }
  if (kind === 'asanoha') { g.strokeStyle = accent; g.lineWidth = 2; for (let x = 0; x < 128; x += 32) for (let y = 0; y < 128; y += 32) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 32, y + 32); g.moveTo(x + 32, y); g.lineTo(x, y + 32); g.moveTo(x + 16, y); g.lineTo(x + 16, y + 32); g.stroke(); } }
  if (kind === 'print') { g.fillStyle = accent; g.font = 'bold 54px "IPAGothic", sans-serif'; g.textAlign = 'center'; g.fillText('夏', 64, 84); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; TEXC[key] = t; return t;
}

const SKINS = ['#f3cfb1', '#eac0a0', '#e2b28e', '#f6d6bc', '#d9a47e'];
const HAIRC = ['#1a1414', '#231a16', '#2e211a', '#3b2a1f', '#141018', '#5a3a26'];

// o: { kind:'casual'|'sailor'|'yukata'|'happi'|'baseball'|'polo', shirt, pants, shorts, skirt, hair:'short'|'bob'|'pony'|'bun'|'spiky'|'long', cap, headband, backpack, scale, skin, pattern }
export function makePerson(o = {}) {
  const root = new THREE.Group(); root.name = 'root';
  const skin = mat(o.skinCol || SKINS[o.skin ?? 0], { roughness: 0.6 });
  const hairM = mat(o.hairCol || HAIRC[o.hairIdx ?? 0], { roughness: 0.45 });
  const kind = o.kind || 'casual';
  const shirtCol = o.shirt || '#f2f2f2', pantsCol = o.pants || '#2a3550';
  let shirtM = mat(shirtCol);
  if (o.pattern) shirtM = new THREE.MeshStandardMaterial({ map: patternTex(o.pattern, shirtCol, o.accent || '#2a3a6a'), roughness: 0.8 });
  const pantsM = mat(pantsCol, { roughness: 0.85 });
  const shoeM = mat(o.shoe || '#f4f4f4', { roughness: 0.5 }), soleM = mat('#2a2a2a');

  const hips = joint('hips', 0, 0.94, 0, root);
  // pelvis / shorts
  part(lathe([[0.001, -0.12], [0.13, -0.1], [0.155, 0.0], [0.145, 0.08], [0.001, 0.09]]), kind === 'yukata' ? shirtM : pantsM, 0, 0, 0, hips).scale.z = 0.72;
  const chest = joint('chest', 0, 0.07, 0, hips);
  // torso: smooth lathe profile waist -> chest -> shoulders
  const torso = part(lathe([[0.001, 0.0], [0.14, 0.0], [0.15, 0.08], [0.175, 0.24], [0.185, 0.36], [0.16, 0.45], [0.09, 0.5], [0.05, 0.52], [0.001, 0.52]], 24), shirtM, 0, 0, 0, chest);
  torso.scale.z = 0.68;
  if (kind === 'sailor') {
    const col = part(new THREE.BoxGeometry(0.3, 0.18, 0.02), mat('#1d2a5c'), 0, 0.42, -0.135, chest); col.rotation.x = 0.2;
    part(new THREE.ConeGeometry(0.05, 0.1, 4), mat('#d22a2a'), 0, 0.36, 0.13, chest).rotation.x = Math.PI;
  }
  if (kind === 'happi') { for (const s of [-1, 1]) part(new THREE.BoxGeometry(0.03, 0.46, 0.02), mat('#f4f0e4'), s * 0.05, 0.25, 0.128, chest); part(lathe([[0.152, 0.0], [0.16, 0.06], [0.001, 0.06]]), mat('#f4f0e4'), 0, -0.01, 0, chest).scale.z = 0.7; }
  if (kind === 'yukata') { part(lathe([[0.152, 0.02], [0.155, 0.14], [0.001, 0.14]]), mat(o.obi || '#e8c040', { roughness: 0.5 }), 0, 0, 0, chest).scale.z = 0.72;
    if (o.bow) part(new THREE.BoxGeometry(0.22, 0.14, 0.08), mat(o.obi || '#e8c040'), 0, 0.08, -0.12, chest); }
  if (kind === 'baseball') { part(new THREE.BoxGeometry(0.02, 0.44, 0.01), mat(o.accent || '#1e3a7a'), 0, 0.24, 0.13, chest);
    const num = part(new THREE.PlaneGeometry(0.16, 0.16), new THREE.MeshStandardMaterial({ map: patternTex('print', shirtCol, o.accent || '#1e3a7a'), transparent: true }), 0, 0.27, -0.13, chest); num.rotation.y = Math.PI; }
  if (o.backpack) { const bp = part(new THREE.CapsuleGeometry(0.11, 0.14, 4, 10), mat(o.backpack, { roughness: 0.7 }), 0, 0.3, -0.16, chest); bp.scale.z = 0.6; }
  // neck + head
  const neck = joint('neck', 0, 0.5, 0, chest);
  part(new THREE.CylinderGeometry(0.048, 0.055, 0.09, 14), skin, 0, 0.03, 0, neck);
  const head = joint('head', 0, 0.08, 0.005, neck);
  const skull = part(new THREE.SphereGeometry(0.108, 28, 22), skin, 0, 0.115, 0.0, head); skull.scale.set(0.94, 1.1, 1.0);
  const jaw = part(new THREE.SphereGeometry(0.085, 20, 14), skin, 0, 0.06, 0.03, head); jaw.scale.set(0.9, 0.8, 0.9);
  for (const s of [-1, 1]) {
    part(new THREE.SphereGeometry(0.018, 10, 8), skin, s * 0.1, 0.11, -0.005, head).scale.set(0.6, 1.2, 1);       // ears
    const white = part(new THREE.SphereGeometry(0.022, 12, 10), mat('#fbfbf6', { roughness: 0.3 }), s * 0.038, 0.12, 0.092, head); white.scale.set(1.2, 0.8, 0.5);
    part(new THREE.SphereGeometry(0.0135, 10, 8), mat('#2a1c16', { roughness: 0.2 }), s * 0.038, 0.119, 0.101, head);
    part(new THREE.SphereGeometry(0.004, 6, 4), mat('#ffffff', { emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.5 }), s * 0.034 + 0.004, 0.124, 0.109, head);
    const brow = part(new THREE.BoxGeometry(0.035, 0.007, 0.01), hairM, s * 0.04, 0.148, 0.095, head); brow.rotation.z = -s * 0.12;
    part(new THREE.SphereGeometry(0.016, 8, 6), mat('#f0a0a0', { transparent: true, opacity: 0.35 }), s * 0.058, 0.085, 0.085, head).scale.set(1.3, 0.7, 0.4);  // blush
  }
  part(new THREE.SphereGeometry(0.014, 10, 8), skin, 0, 0.095, 0.105, head).scale.set(0.9, 1.1, 1);                     // nose
  const mouth = part(new THREE.TorusGeometry(0.016, 0.004, 6, 12, Math.PI), mat('#a04848'), 0, 0.066, 0.096, head); mouth.rotation.z = Math.PI;
  // hair styles
  const hs = o.hair || 'short';
  const cap = part(new THREE.SphereGeometry(0.117, 26, 14, 0, Math.PI * 2, 0, Math.PI * 0.42), hairM, 0, 0.13, -0.006, head); cap.scale.set(0.99, 1.12, 1.06);
  const back = part(new THREE.SphereGeometry(0.118, 22, 14, Math.PI, Math.PI, 0, Math.PI * 0.68), hairM, 0, 0.125, -0.008, head); back.scale.set(0.99, 1.1, 1.06);
  for (const sx of [-1, 1]) { const side = part(new THREE.SphereGeometry(0.118, 12, 10, sx > 0 ? Math.PI * 0.82 : Math.PI * 0.0, Math.PI * 0.2, 0, Math.PI * 0.55), hairM, 0, 0.125, -0.006, head); side.scale.set(0.99, 1.1, 1.06); }
  const fringe = part(new THREE.SphereGeometry(0.119, 22, 8, Math.PI * 0.18, Math.PI * 0.64, Math.PI * 0.14, Math.PI * 0.2), hairM, 0, 0.13, -0.004, head); fringe.scale.set(0.99, 1.12, 1.08);
  if (hs === 'bob' || hs === 'long') { const b = part(new THREE.CylinderGeometry(0.118, 0.125, hs === 'long' ? 0.32 : 0.16, 22, 1, true, Math.PI * 0.35, Math.PI * 1.3), hairM, 0, hs === 'long' ? -0.0 : 0.07, -0.005, head); b.material = hairM; b.scale.z = 1.02; }
  if (hs === 'pony') { part(new THREE.SphereGeometry(0.035, 10, 8), hairM, 0, 0.15, -0.115, head); const p = part(new THREE.CapsuleGeometry(0.03, 0.16, 4, 8), hairM, 0, 0.04, -0.135, head); p.rotation.x = 0.25; }
  if (hs === 'bun') { part(new THREE.SphereGeometry(0.055, 14, 10), hairM, 0, 0.245, -0.05, head); part(new THREE.CylinderGeometry(0.004, 0.004, 0.16, 4), mat('#c83030'), 0.0, 0.25, -0.05, head).rotation.z = 1.2; }
  if (hs === 'spiky') for (let i = 0; i < 7; i++) { const sp = part(new THREE.ConeGeometry(0.035, 0.09, 6), hairM, Math.cos(i) * 0.06, 0.22, Math.sin(i) * 0.06 - 0.01, head); sp.rotation.set(Math.sin(i) * 0.6, 0, -Math.cos(i) * 0.6); }
  if (o.cap) { const c = part(new THREE.SphereGeometry(0.12, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), mat(o.cap, { roughness: 0.6 }), 0, 0.14, -0.005, head); c.scale.set(1, 0.85, 1.05);
    const br = part(new THREE.CylinderGeometry(0.11, 0.11, 0.012, 20, 1, false, -Math.PI / 2, Math.PI), mat(o.cap), 0, 0.15, 0.07, head); br.scale.z = 0.9; br.rotation.x = 0.1; }
  if (o.headband) part(new THREE.TorusGeometry(0.108, 0.013, 6, 26), mat(o.headband), 0, 0.16, 0, head).rotation.x = Math.PI / 2 - 0.12;
  // arms
  const arm = (s) => {
    const sh = joint(s < 0 ? 'rArm' : 'lArm', s * 0.205, 0.42, 0, chest);
    part(new THREE.SphereGeometry(0.068, 14, 10), shirtM, 0, 0, 0, sh);
    part(new THREE.CapsuleGeometry(0.057, 0.19, 6, 12), o.sleeveless ? skin : shirtM, 0, -0.13, 0, sh);
    const el = joint(s < 0 ? 'rFore' : 'lFore', 0, -0.27, 0, sh);
    part(new THREE.CapsuleGeometry(0.047, 0.18, 6, 12), kind === 'yukata' || o.longSleeve ? shirtM : skin, 0, -0.12, 0, el);
    const hand = joint(s < 0 ? 'rHand' : 'lHand', 0, -0.25, 0, el);
    const palm = part(new THREE.SphereGeometry(0.042, 14, 10), skin, 0, -0.03, 0, hand); palm.scale.set(0.75, 1.1, 0.55);
    part(new THREE.CapsuleGeometry(0.013, 0.035, 4, 6), skin, s * 0.03, -0.02, 0.018, hand).rotation.z = s * 0.6;
  };
  arm(1); arm(-1);
  // legs
  const leg = (s) => {
    const th = joint(s < 0 ? 'rThigh' : 'lThigh', s * 0.085, -0.05, 0, hips);
    const longLegs = kind === 'yukata' || !(o.shorts || o.skirt);
    part(new THREE.CapsuleGeometry(0.08, 0.28, 6, 12), kind === 'yukata' ? shirtM : pantsM, 0, -0.2, 0, th);
    const kn = joint(s < 0 ? 'rShin' : 'lShin', 0, -0.42, 0, th);
    part(new THREE.CapsuleGeometry(0.062, 0.29, 6, 12), longLegs ? (kind === 'yukata' ? shirtM : pantsM) : skin, 0, -0.2, 0, kn);
    if (o.socks) part(new THREE.CylinderGeometry(0.05, 0.048, 0.14, 12), mat(o.socks), 0, -0.34, 0, kn);
    const ft = joint(s < 0 ? 'rFoot' : 'lFoot', 0, -0.43, 0, kn);
    const shoe = part(new THREE.CapsuleGeometry(0.05, 0.12, 6, 10), kind === 'yukata' ? mat('#7a5232') : shoeM, 0, -0.03, 0.05, ft); shoe.rotation.x = Math.PI / 2; shoe.scale.y = 1.0;
    part(new THREE.BoxGeometry(0.1, 0.02, 0.22), soleM, 0, -0.075, 0.05, ft);
  };
  leg(1); leg(-1);
  if (o.skirt) { const sk = part(lathe([[0.15, 0.05], [0.24, -0.33], [0.001, -0.33], [0.001, 0.05]], 24), mat(o.skirtCol || '#1d2a5c', { side: THREE.DoubleSide }), 0, 0, 0, hips); sk.scale.z = 0.8; }
  if (kind === 'yukata') { const robe = part(lathe([[0.16, 0.0], [0.2, -0.5], [0.21, -0.82], [0.001, -0.82]], 24), shirtM, 0, 0, 0, hips); robe.scale.z = 0.78; }
  // contact shadow
  const sh = new THREE.Mesh(new THREE.CircleGeometry(0.32, 20), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.22, depthWrite: false }));
  sh.rotation.x = -Math.PI / 2; sh.position.y = 0.01; root.add(sh);
  root.scale.setScalar(o.scale || 1);
  return root;
}

// ------------------------------------------------------------------ hand-keyed clips
// keys: [{t, pose:{joint:[x,y,z] degrees}, hipsY?}] — every joint not listed stays at 0
const JOINTS = ['hips', 'chest', 'neck', 'head', 'lArm', 'lFore', 'rArm', 'rFore', 'lThigh', 'lShin', 'rThigh', 'rShin', 'lFoot', 'rFoot', 'lHand', 'rHand'];
function clip(name, dur, keys) {
  const tracks = [];
  for (const j of JOINTS) {
    const times = [], vals = [];
    for (const k of keys) { const e = (k.pose[j] || [0, 0, 0]).map(R); const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(e[0], e[1], e[2], 'XYZ')); times.push(k.t); vals.push(q.x, q.y, q.z, q.w); }
    tracks.push(new THREE.QuaternionKeyframeTrack(`${j}.quaternion`, times, vals));
  }
  const ht = [], hv = []; for (const k of keys) { ht.push(k.t); hv.push(0, 0.94 + (k.hipsY || 0), 0); }
  tracks.push(new THREE.VectorKeyframeTrack('hips.position', ht, hv));
  return new THREE.AnimationClip(name, dur, tracks);
}
// arm convention: lArm/rArm Z rotates the arm out to the side (+Z on lArm raises left arm sideways; -Z on rArm), X swings forward (-X = forward/up)
const REST = { lArm: [0, 0, 8], rArm: [0, 0, -8], lFore: [-8, 0, 0], rFore: [-8, 0, 0] };
const P = (o) => Object.assign({}, REST, o);
export const CLIPS = {
  idle: clip('idle', 3, [0, 1.5, 3].map((t, i) => ({ t, hipsY: i === 1 ? -0.006 : 0, pose: P({ chest: [i === 1 ? 2 : 0, 0, 0], head: [0, i === 1 ? 6 : -4, 0], lArm: [0, 0, 7 + (i === 1 ? 2 : 0)], rArm: [0, 0, -7 - (i === 1 ? 2 : 0)], lThigh: [0, 0, 2], rThigh: [0, 0, -2] }) }))),
  walk: clip('walk', 1.0, [0, 0.25, 0.5, 0.75, 1.0].map((t, i) => { const s = [1, 0, -1, 0, 1][i], up = [0, 0.02, 0, 0.02, 0][i];
    return { t, hipsY: up - 0.01, pose: P({ lThigh: [-28 * s, 0, 0], rThigh: [28 * s, 0, 0], lShin: [s < 0 ? 35 : 8, 0, 0], rShin: [s > 0 ? 35 : 8, 0, 0], lArm: [24 * s, 0, 8], rArm: [-24 * s, 0, -8], lFore: [-20, 0, 0], rFore: [-20, 0, 0], chest: [4, -5 * s, 0], head: [-3, 4 * s, 0], lFoot: [s > 0 ? 10 : -5, 0, 0], rFoot: [s < 0 ? 10 : -5, 0, 0] }) }; })),
  run: clip('run', 0.62, [0, 0.155, 0.31, 0.465, 0.62].map((t, i) => { const s = [1, 0, -1, 0, 1][i], up = [0, 0.06, 0, 0.06, 0][i];
    return { t, hipsY: up - 0.04, pose: P({ chest: [14, -8 * s, 0], lThigh: [-55 * s, 0, 0], rThigh: [55 * s, 0, 0], lShin: [s < 0 ? 95 : 25, 0, 0], rShin: [s > 0 ? 95 : 25, 0, 0], lArm: [45 * s, 0, 12], rArm: [-45 * s, 0, -12], lFore: [-80, 0, 0], rFore: [-80, 0, 0], head: [-10, 0, 0] }) }; })),
  drum: clip('drum', 0.6, [0, 0.15, 0.3, 0.45, 0.6].map((t, i) => { const s = [1, -1, 1, -1, 1][i];
    return { t, hipsY: -0.05, pose: P({ chest: [10, 6 * s, 0], lThigh: [-15, 0, 12], rThigh: [10, 0, -12], lShin: [20, 0, 0], rShin: [10, 0, 0], lArm: [s > 0 ? -150 : -60, 0, 18], rArm: [s < 0 ? -150 : -60, 0, -18], lFore: [s > 0 ? -60 : -20, 0, 0], rFore: [s < 0 ? -60 : -20, 0, 0], head: [8, 0, 0] }) }; })),
  kite: clip('kite', 2, [0, 1, 2].map((t, i) => ({ t, pose: P({ chest: [-8, 0, 0], head: [-35, 0, 0], lArm: [-150 + (i === 1 ? 8 : 0), 0, 10], rArm: [-130, 0, -15], lFore: [-15, 0, 0], rFore: [-25, 0, 0], lThigh: [-8, 0, 4], rThigh: [6, 0, -4] }) }))),
  wave: clip('wave', 1.0, [0, 0.25, 0.5, 0.75, 1].map((t, i) => ({ t, pose: P({ rArm: [-20, 0, -150], rFore: [0, 0, [-30, 10, -30, 10, -30][i]], head: [-5, 0, 0] }) }))),
  clap: clip('clap', 0.5, [0, 0.12, 0.25, 0.37, 0.5].map((t, i) => { const c = [0, 1, 0, 1, 0][i];
    return { t, pose: P({ lArm: [-55, c ? -35 : -15, 10], rArm: [-55, c ? 35 : 15, -10], lFore: [-70, 0, 0], rFore: [-70, 0, 0], chest: [3, 0, 0] }) }; })),
  cheer: clip('cheer', 0.8, [0, 0.4, 0.8].map((t, i) => ({ t, hipsY: i === 1 ? 0.04 : 0, pose: P({ lArm: [-160, 0, 20], rArm: [-160, 0, -20], lFore: [-20, 0, 0], rFore: [-20, 0, 0], head: [-15, 0, 0] }) }))),
  swing: clip('swing', 1.4, [{ t: 0, pose: P({ chest: [0, 60, 0], lArm: [-70, 0, 30], rArm: [-80, 0, -20], lFore: [-60, 0, 0], rFore: [-70, 0, 0], lThigh: [0, 0, 15], rThigh: [0, 0, -15] }) },
    { t: 0.18, pose: P({ chest: [5, -70, 0], lArm: [-80, 0, 10], rArm: [-70, 0, -30], lFore: [-20, 0, 0], rFore: [-30, 0, 0], lThigh: [-10, 0, 15], rThigh: [10, 0, -15] }) },
    { t: 1.4, pose: P({ chest: [5, -95, 0], lArm: [-110, 0, 0], rArm: [-120, 0, -10], lFore: [-30, 0, 0], rFore: [-40, 0, 0], lThigh: [-10, 0, 15], rThigh: [10, 0, -15], head: [-10, 0, 0] }) }]),
  catchUp: clip('catchUp', 2, [0, 1, 2].map((t, i) => ({ t, pose: P({ head: [-50, 0, 0], lArm: [-170, 0, 5], lFore: [-10, 0, 0], rArm: [-30, 0, -10], chest: [-6, 0, 0] }) }))),
  crouch: clip('crouch', 2, [0, 1, 2].map((t) => ({ t, hipsY: -0.42, pose: P({ chest: [35, 0, 0], lThigh: [-100, 0, 18], rThigh: [-100, 0, -18], lShin: [125, 0, 0], rShin: [125, 0, 0], lFoot: [-25, 0, 0], rFoot: [-25, 0, 0], lArm: [-50, 0, 20], rArm: [-50, 0, -20], lFore: [-40, 0, 0], rFore: [-40, 0, 0], head: [-25, 0, 0] }) }))),
  sit: clip('sit', 3, [0, 1.5, 3].map((t, i) => ({ t, hipsY: -0.47, pose: P({ chest: [8 + (i === 1 ? 2 : 0), 0, 0], lThigh: [-88, 0, 6], rThigh: [-88, 0, -6], lShin: [85, 0, 0], rShin: [85, 0, 0], lArm: [-30, 0, 12], rArm: [-30, 0, -12], lFore: [-50, 0, 0], rFore: [-50, 0, 0], head: [0, i === 1 ? 8 : -6, 0] }) }))),
  dance: clip('dance', 2, [0, 0.5, 1, 1.5, 2].map((t, i) => { const s = [1, -1, 1, -1, 1][i];   // bon-odori style
    return { t, hipsY: i % 2 ? -0.03 : 0, pose: P({ chest: [0, 15 * s, 0], lArm: [s > 0 ? -120 : -40, 0, 40], rArm: [s < 0 ? -120 : -40, 0, -40], lFore: [-40, 0, 0], rFore: [-40, 0, 0], lThigh: [s > 0 ? -25 : 0, 0, 5], rThigh: [s < 0 ? -25 : 0, 0, -5], lShin: [s > 0 ? 30 : 0, 0, 0], rShin: [s < 0 ? 30 : 0, 0, 0], head: [0, 10 * s, 0] }) }; })),
  sitGround: clip('sitGround', 3, [0, 1.5, 3].map((t, i) => ({ t, hipsY: -0.8, pose: P({ chest: [-12 + (i === 1 ? 3 : 0), 0, 0], lThigh: [-80, 0, 10], rThigh: [-75, 0, -8], lShin: [20, 0, 0], rShin: [45, 0, 0], lArm: [35, 0, 22], rArm: [35, 0, -22], lFore: [-10, 0, 0], rFore: [-10, 0, 0], head: [8, i === 1 ? 10 : -5, 0] }) }))),
  photo: clip('photo', 2, [0, 1, 2].map((t, i) => ({ t, pose: P({ lArm: [-95, 25, 10], rArm: [-95, -25, -10], lFore: [-55, 0, 0], rFore: [-55, 0, 0], head: [-5 + (i === 1 ? 2 : 0), 0, 0] }) }))),
  kick: clip('kick', 1.0, [{ t: 0, pose: P({ rThigh: [30, 0, 0], rShin: [70, 0, 0], lArm: [-20, 0, 30], rArm: [20, 0, -30] }) },
    { t: 0.3, pose: P({ rThigh: [-75, 0, 0], rShin: [5, 0, 0], chest: [-12, 0, 0], lArm: [-40, 0, 45], rArm: [30, 0, -40] }) },
    { t: 0.6, pose: P({ rThigh: [-20, 0, 0], rShin: [30, 0, 0] }) }, { t: 1.0, pose: P({ rThigh: [30, 0, 0], rShin: [70, 0, 0], lArm: [-20, 0, 30], rArm: [20, 0, -30] }) }]),
};

export function person(parent, o = {}) {
  const root = makePerson(o); root.position.set(o.x || 0, o.y || 0, o.z || 0); root.rotation.y = o.ry || 0; parent.add(root);
  const mixer = new THREE.AnimationMixer(root);
  const c = CLIPS[o.clip || 'idle']; mixer.clipAction(c).play();
  const j = {}; root.traverse((n) => { if (n.name) j[n.name] = n; });
  const off = o.offset ?? Math.random() * c.duration;
  return { root, mixer, j, set(t) { mixer.setTime((t + off) % c.duration); } };
}
