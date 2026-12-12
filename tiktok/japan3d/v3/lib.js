// v3: PBR + HDRI + real CC0 assets (Poly Haven) + animated Mixamo characters + GSAP timelines.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

export const W = 720, H = 1280;
const A = '../assets/';
const texLoader = new THREE.TextureLoader();
const gltfLoader = new GLTFLoader();
const rgbe = new RGBELoader();

// ------------------------------------------------------------------ seeded random
let _s = 1;
export function srand(s) { _s = (s >>> 0) || 1; }
export function rnd() { _s ^= _s << 13; _s >>>= 0; _s ^= _s >> 17; _s ^= _s << 5; _s >>>= 0; return (_s % 100000) / 100000; }
export const rr = (a, b) => a + (b - a) * rnd();
export const pick = (a) => a[Math.floor(rnd() * a.length) % a.length];
export const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
export const C = (h) => new THREE.Color(h);

// ------------------------------------------------------------------ PBR materials from Poly Haven texture sets
const TEXC = {};
async function tex(path, srgb, rep) {
  const key = path;
  if (!TEXC[key]) TEXC[key] = texLoader.loadAsync(path).then((t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; });
  const base = await TEXC[key];
  if (!rep) return base;
  const t = base.clone(); t.repeat.set(rep[0], rep[1]); t.needsUpdate = true; return t;
}
export async function pbr(name, rep = [1, 1], o = {}) {
  const d = `${A}tex/${name}/`;
  const [map, normalMap, roughnessMap] = await Promise.all([tex(d + 'diff.jpg', true, rep), tex(d + 'nor.jpg', false, rep), tex(d + 'rough.jpg', false, rep)]);
  return new THREE.MeshStandardMaterial(Object.assign({ map, normalMap, roughnessMap, normalScale: new THREE.Vector2(1, 1) }, o));
}
export function std(color, o = {}) { return new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.8 }, o)); }

// ------------------------------------------------------------------ HDRI sky + sun direction from the brightest texel
export async function hdri(scene, renderer, name, o = {}) {
  const t = await rgbe.loadAsync(`${A}hdri/${name}.hdr`);
  t.mapping = THREE.EquirectangularReflectionMapping;
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromEquirectangular(t).texture;
  scene.background = t; scene.backgroundIntensity = o.bg ?? 1.0; scene.environmentIntensity = o.env ?? 1.0;
  // find the sun: brightest pixel of the upper hemisphere
  const { data, width, height } = t.image; let best = -1, bi = 0;
  for (let y = 0; y < height / 2; y++) for (let x = 0; x < width; x++) {
    const i = (y * width + x) * 4; const l = data[i] + data[i + 1] + data[i + 2]; if (l > best) { best = l; bi = i / 4; } }
  const u = (bi % width) / width, v = Math.floor(bi / width) / height;
  const phi = u * Math.PI * 2, theta = v * Math.PI;
  // three.js equirect: u=0.5 faces -z; direction = (-sin(theta)*cos(phi'), cos(theta), ...)
  const dir = new THREE.Vector3(-Math.cos(phi) * Math.sin(theta), Math.cos(theta), Math.sin(phi) * Math.sin(theta)).normalize();
  return { tex: t, sunDir: dir };
}

export function sunLight(scene, dir, color, intensity, center, size, mapSize = 2048) {
  const d = new THREE.DirectionalLight(color, intensity);
  d.position.copy(center).add(dir.clone().multiplyScalar(250)); d.target.position.copy(center);
  d.castShadow = true; d.shadow.mapSize.set(mapSize, mapSize);
  const c = d.shadow.camera; c.left = -size; c.right = size; c.top = size; c.bottom = -size; c.near = 1; c.far = 700;
  d.shadow.bias = -0.0003; d.shadow.normalBias = 0.03; d.shadow.radius = 3;
  scene.add(d); scene.add(d.target); return d;
}

export function shadowAll(root, cast = true) {
  root.traverse((o) => { if (o.isMesh || o.isSkinnedMesh) { o.castShadow = cast; o.receiveShadow = true; } });
}

// ------------------------------------------------------------------ models (Poly Haven, simplified with gltfpack)
const GLB = {};
export async function model(name) {
  if (!GLB[name]) GLB[name] = gltfLoader.loadAsync(`${A}lite/${name}.glb`).then((g) => { shadowAll(g.scene); return g.scene; });
  return (await GLB[name]).clone(true);
}
export async function place(parent, name, x, y, z, s = 1, ry = 0) {
  const m = await model(name); m.position.set(x, y, z); m.scale.setScalar(s); m.rotation.y = ry; parent.add(m); return m;
}

// ------------------------------------------------------------------ geometry helpers
export function mesh(geo, mat, x = 0, y = 0, z = 0, parent) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; if (parent) parent.add(m); return m; }
export function box(w, h, d, mat, x, y, z, parent) { return mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z, parent); }
export function ground(w, d, mat, x = 0, y = 0, z = 0, parent) { const m = mesh(new THREE.PlaneGeometry(w, d), mat, x, y, z, parent); m.rotation.x = -Math.PI / 2; m.castShadow = false; return m; }
export function hipRoofGeo(w, d, h, uvScale = 2.5) {
  const r = Math.max(0.01, (w - d) / 2);
  const P = { A: [-w / 2, 0, -d / 2], B: [w / 2, 0, -d / 2], C: [w / 2, 0, d / 2], D: [-w / 2, 0, d / 2], R1: [-r, h, 0], R2: [r, h, 0] };
  const faces = [['D', 'C', 'R2', 'D', 'R2', 'R1'], ['B', 'A', 'R1', 'B', 'R1', 'R2'], ['A', 'D', 'R1'], ['C', 'B', 'R2']];
  const pos = [], uv = [];
  faces.forEach((f, fi) => f.forEach((k) => { const p = P[k]; pos.push(...p);
    const along = fi < 2 ? p[0] : p[2], up = Math.hypot(fi < 2 ? p[2] : p[0], p[1]); uv.push(along / uvScale, up / uvScale); }));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals(); return g;
}
export function gableRoofGeo(w, d, h, uvScale = 2.5) {
  const P = { A: [-w / 2, 0, -d / 2], B: [w / 2, 0, -d / 2], C: [w / 2, 0, d / 2], D: [-w / 2, 0, d / 2], R1: [-w / 2, h, 0], R2: [w / 2, h, 0] };
  const faces = [['D', 'C', 'R2', 'D', 'R2', 'R1'], ['B', 'A', 'R1', 'B', 'R1', 'R2'], ['A', 'D', 'R1'], ['C', 'B', 'R2']];
  const pos = [], uv = [];
  faces.forEach((f, fi) => f.forEach((k) => { const p = P[k]; pos.push(...p); uv.push((fi < 2 ? p[0] : p[2]) / uvScale, Math.hypot(fi < 2 ? p[2] : p[0], p[1]) / uvScale); }));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals(); return g;
}

// ------------------------------------------------------------------ canvas helpers (signs, facades composited over real plaster)
export const JP = '"IPAGothic","IPAPGothic",sans-serif';
export function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
const FACADES = {};
export async function facade(variant, o = {}) {
  const key = variant + JSON.stringify(o);
  if (FACADES[key]) return FACADES[key];
  const base = await tex(`${A}tex/${o.wall || 'white_plaster_rough_01'}/diff.jpg`, true);
  const nor = await tex(`${A}tex/${o.wall || 'white_plaster_rough_01'}/nor.jpg`, false);
  srand(variant * 977 + 13);
  const map = canvasTex(512, 512, (g, w, h) => {
    g.drawImage(base.image, 0, 0, w, h);
    g.fillStyle = o.tint || 'rgba(255,240,220,0.0)'; g.fillRect(0, 0, w, h);
    const grime = g.createLinearGradient(0, h * 0.7, 0, h); grime.addColorStop(0, 'rgba(60,50,40,0)'); grime.addColorStop(1, 'rgba(60,50,40,0.35)'); g.fillStyle = grime; g.fillRect(0, 0, w, h);
    const floors = o.floors || 2, cols = o.cols || 2;
    for (let f = 0; f < floors; f++) for (let k = 0; k < cols; k++) {
      const cw = w / cols, fh = h / floors, x = k * cw + cw * 0.2, y = f * fh + fh * 0.18, ww = cw * 0.6, wh = fh * 0.46;
      if (f === floors - 1 && k === 0 && o.door) { g.fillStyle = '#5a3e2a'; g.fillRect(x, f * fh + fh * 0.3, ww * 0.6, fh * 0.7); g.fillStyle = '#d0b070'; g.fillRect(x + ww * 0.5, f * fh + fh * 0.65, 4, 4); continue; }
      g.fillStyle = '#b8bcc0'; g.fillRect(x - 5, y - 5, ww + 10, wh + 10);
      const lit = rnd() < (o.lit || 0);
      const gr = g.createLinearGradient(x, y, x + ww, y + wh); gr.addColorStop(0, lit ? '#ffe2a8' : '#8fb0cc'); gr.addColorStop(1, lit ? '#f0a860' : '#34465a');
      g.fillStyle = gr; g.fillRect(x, y, ww, wh);
      g.fillStyle = 'rgba(255,255,255,0.28)'; g.beginPath(); g.moveTo(x, y + wh); g.lineTo(x + ww * 0.35, y); g.lineTo(x + ww * 0.5, y); g.lineTo(x + ww * 0.15, y + wh); g.fill();
      g.fillStyle = '#a8acb0'; g.fillRect(x + ww / 2 - 2, y, 4, wh);
      if (rnd() < 0.55) { g.fillStyle = pick(['#efe8da', '#dfe6ee', '#f2e2c8', '#e8d0d8']); g.fillRect(x + 3, y + 3, ww * 0.45, wh * 0.7); }
      if (o.balcony && f < floors - 1) {
        g.fillStyle = 'rgba(70,70,74,0.95)'; g.fillRect(x - 10, y + wh + 10, ww + 20, 5);
        for (let b = x - 10; b < x + ww + 10; b += 7) g.fillRect(b, y + wh * 0.55, 2, wh * 0.5);
        if (rnd() < 0.7) for (let l = 0; l < 5; l++) { g.fillStyle = pick(['#f4f4f8', '#5a7ad0', '#e05a5a', '#f0d060', '#8ac080', '#f0a0c0', '#2a2a40']);
          g.fillRect(x + l * ww / 5 + 2, y + wh * 0.3, ww / 5 - 5, wh * rr(0.35, 0.55)); }
      }
      if (o.ac && rnd() < 0.4) { g.fillStyle = '#e6e6e2'; g.fillRect(x + ww * 0.55, y + wh + 14, ww * 0.42, 26); g.fillStyle = '#8a8a88'; g.beginPath(); g.arc(x + ww * 0.72, y + wh + 27, 9, 0, 7); g.fill(); }
    }
    if (o.sign) { g.fillStyle = o.signCol || '#b02a24'; g.fillRect(w * 0.1, h * 0.46, w * 0.8, h * 0.1); g.fillStyle = '#fff'; g.font = `bold 40px ${JP}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(o.sign, w / 2, h * 0.51); }
  });
  const m = new THREE.MeshStandardMaterial({ map, normalMap: nor, roughness: 0.85, metalness: 0 });
  FACADES[key] = m; return m;
}

// ------------------------------------------------------------------ Japanese house (plaster + real roof tiles + balcony/laundry/AC)
let ROOF = null, ROOF2 = null, BLOCK = null;
export async function jpInit() {
  ROOF = await pbr('grey_roof_tiles', [1, 1], { roughness: 0.6 });
  ROOF2 = await pbr('clay_roof_tiles_02', [1, 1], { color: '#8a6a60' });
  BLOCK = await pbr('concrete_floor_02', [2, 0.5]);
}
export async function jpHouse(parent, x, y, z, o = {}) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = o.ry || 0; parent.add(g);
  const w = o.w || rr(6, 8.5), d = o.d || rr(5.5, 7), fl = o.floors || 2, Hh = fl * 2.9;
  const v = o.variant ?? Math.floor(rnd() * 6);
  const wall = await facade(v, { floors: fl, cols: 2, balcony: v % 2 === 0, ac: true, door: true, lit: o.lit || 0, tint: ['rgba(255,240,220,0.15)', 'rgba(230,235,240,0.2)', 'rgba(250,230,200,0.25)', 'rgba(210,220,210,0.25)', 'rgba(255,250,240,0.05)', 'rgba(240,215,190,0.3)'][v % 6] });
  box(w, Hh, d, wall, 0, Hh / 2, 0, g);
  const roofMat = (v % 3 === 2) ? ROOF2 : ROOF;
  mesh(hipRoofGeo(w + 1.4, d + 1.4, 2.0), roofMat, 0, Hh, 0, g);
  box(w + 1.42, 0.16, d + 1.42, std('#2e2a28'), 0, Hh, 0, g);
  if (fl === 2) { mesh(hipRoofGeo(w + 1.0, d + 1.0, 0.4), roofMat, 0, 2.85, 0, g); }
  if (o.balcony ?? rnd() < 0.55) {
    box(w * 0.6, 0.12, 1.0, std('#9a9690'), 0, 3.0, d / 2 + 0.5, g);
    box(w * 0.6, 0.9, 0.04, std('#4a4a50', { metalness: 0.6, roughness: 0.4 }), 0, 3.5, d / 2 + 1.0, g);
    box(w * 0.62, 0.035, 0.035, std('#c8c8cc', { metalness: 0.8, roughness: 0.3 }), 0, 4.45, d / 2 + 0.75, g);
    for (let i = 0; i < 5; i++) box(rr(0.35, 0.7), rr(0.45, 0.85), 0.02, std(pick(['#f4f4f8', '#5a7ad0', '#e05a5a', '#f0d060', '#2a2a40', '#f0a0c0']), { side: THREE.DoubleSide }), -w * 0.26 + i * w * 0.13, 4.05, d / 2 + 0.75, g);
  }
  if (o.fence !== false && rnd() < 0.6) { box(w * 0.4, 1.2, 0.18, BLOCK, -w * 0.3, 0.6, d / 2 + 1.6, g); box(w * 0.4, 1.2, 0.18, BLOCK, w * 0.3, 0.6, d / 2 + 1.6, g); }
  return g;
}

// fast instanced town for the distance (same facades + tile roofs)
export async function townField(scene, o) {
  srand(o.seed || 5);
  const n = o.count || 500, geo = new THREE.BoxGeometry(1, 1, 1);
  const mats = await Promise.all([0, 1, 2].map((v) => facade(10 + v, { floors: o.flat ? 6 : 2, cols: o.flat ? 4 : 2, balcony: v !== 1, ac: true, lit: o.lit || 0 })));
  const walls = mats.map((m) => new THREE.InstancedMesh(geo, m, n)), counts = [0, 0, 0];
  const roofs = new THREE.InstancedMesh(o.flat ? geo : hipRoofGeo(1, 0.72, 0.32, 0.25), o.flat ? await pbr('concrete_floor_02', [1, 1]) : ROOF, n);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), col = new THREE.Color();
  let ri = 0;
  for (let i = 0; i < n; i++) {
    let x = rr(o.x0, o.x1), z = rr(o.z0, o.z1);
    for (let k = 0; k < 20 && o.skip && o.skip(x, z); k++) { x = rr(o.x0, o.x1); z = rr(o.z0, o.z1); }
    if (o.skip && o.skip(x, z)) continue;
    const tall = rnd() < (o.tallFrac ?? 0.1);
    const w = rr(o.wMin || 6, o.wMax || 11), d = rr(6, 11); let h = tall ? rr(o.hTallMin || 20, o.hTallMax || 50) : rr(5.5, 8.5);
    if (o.hCap) h = Math.min(h, o.hCap(x, z));
    const y = o.yAt ? o.yAt(x, z) : (o.y || 0);
    q.setFromAxisAngle(V3(0, 1, 0), (o.rot || 0) + rr(-0.08, 0.08));
    const v = i % 3, idx = counts[v]++;
    p.set(x, y + h / 2, z); s.set(w, h, d); m.compose(p, q, s); walls[v].setMatrixAt(idx, m);
    walls[v].setColorAt(idx, col.set(pick(o.walls || ['#ffffff', '#f6eedf', '#e8ecf2', '#f2e6d6', '#e6ebe4'])));
    if (o.flat || tall) { p.set(x, y + h + 0.25, z); s.set(w * 1.02, 0.5, d * 1.02); } else { p.set(x, y + h, z); s.set(w * 1.18, 6, d * 1.18 / 0.72); }
    m.compose(p, q, s); roofs.setMatrixAt(ri, m); roofs.setColorAt(ri++, col.set(pick(o.roofs || ['#ffffff', '#d8dce8', '#e8d0c8', '#c8ccd0'])));
  }
  walls.forEach((w, v) => { w.count = counts[v]; w.castShadow = false; w.receiveShadow = true; scene.add(w); });
  roofs.count = ri; roofs.receiveShadow = true; scene.add(roofs);
}

// ------------------------------------------------------------------ animated people (Michelle mesh + Xbot/Michelle Mixamo clips)
let CHAR = null;
export async function charsInit() {
  const [mich, xbot] = await Promise.all([gltfLoader.loadAsync(`${A}chars/Michelle.glb`), gltfLoader.loadAsync(`${A}chars/Xbot.glb`)]);
  // retarget Xbot clips onto Michelle: per bone, apply the source's local delta-from-rest on top of the target's rest rotation
  const rest = (root) => { const r = {}; root.traverse((b) => { if (b.isBone) r[b.name] = b.quaternion.clone(); }); return r; };
  const tRest = rest(mich.scene), sRest = rest(xbot.scene);
  const qa = new THREE.Quaternion(), qb = new THREE.Quaternion();
  const retarget = (clip) => {
    clip.tracks = clip.tracks.filter((t) => !t.name.endsWith('.position') && !t.name.endsWith('.scale'));
    for (const tr of clip.tracks) {
      const bone = tr.name.split('.')[0]; if (!tRest[bone] || !sRest[bone]) continue;
      const inv = sRest[bone].clone().invert(), tr0 = tRest[bone];
      for (let i = 0; i < tr.values.length; i += 4) {
        qa.fromArray(tr.values, i); qb.copy(tr0).multiply(inv.clone().multiply(qa)); qb.toArray(tr.values, i);
      }
    }
    return clip;
  };
  const clips = {};
  for (const c of xbot.animations) clips[c.name] = retarget(c.clone());
  const samba = mich.animations.find((c) => c.name === 'SambaDance').clone();
  samba.tracks = samba.tracks.filter((t) => !t.name.endsWith('.position') || t.name.startsWith('mixamorigHips.'));
  clips.samba = samba;
  // base texture for outfit recolours
  let baseMat = null; mich.scene.traverse((o) => { if (o.isSkinnedMesh) baseMat = o.material; });
  mich.scene.updateMatrixWorld(true);
  let top = null, toe = null; mich.scene.traverse((b) => { if (b.name === 'mixamorigHeadTop_End') top = b; if (b.name === 'mixamorigLeftToeBase') toe = b; });
  const hgt = top.getWorldPosition(new THREE.Vector3()).y - toe.getWorldPosition(new THREE.Vector3()).y + 0.03 * (top.getWorldPosition(new THREE.Vector3()).y - toe.getWorldPosition(new THREE.Vector3()).y);
  console.log('LOG height ' + hgt);
  CHAR = { scene: mich.scene, clips, baseMat, variants: {}, unit: 1.65 / hgt };
}
// recolour Michelle's yellow trousers + dark jacket; lighten/adjust skin
function outfitMat(key, pants, jacket, skinK) {
  if (CHAR.variants[key]) return CHAR.variants[key];
  const src = CHAR.baseMat.map.image;
  const c = document.createElement('canvas'); c.width = src.width; c.height = src.height; const g = c.getContext('2d'); g.drawImage(src, 0, 0);
  const id = g.getImageData(0, 0, c.width, c.height), d = id.data;
  const P = C(pants), J = jacket ? C(jacket) : null;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i] / 255, gg = d[i + 1] / 255, b = d[i + 2] / 255, mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), sat = mx ? (mx - mn) / mx : 0;
    let h = 0; if (mx !== mn) { if (mx === r) h = ((gg - b) / (mx - mn)) % 6; else if (mx === gg) h = (b - r) / (mx - mn) + 2; else h = (r - gg) / (mx - mn) + 4; h *= 60; if (h < 0) h += 360; }
    if (h > 38 && h < 70 && sat > 0.45 && mx > 0.5) { const k = mx; d[i] = P.r * 255 * k; d[i + 1] = P.g * 255 * k; d[i + 2] = P.b * 255 * k; }
    else if (J && sat < 0.12 && mx > 0.35 && mx < 0.85) { const k = mx / 0.6; d[i] = Math.min(255, J.r * 255 * k); d[i + 1] = Math.min(255, J.g * 255 * k); d[i + 2] = Math.min(255, J.b * 255 * k); }
    else if (h > 12 && h < 36 && sat > 0.3 && sat < 0.72 && mx > 0.18 && mx < 0.8) {
      const lum = 0.3 * r + 0.59 * gg + 0.11 * b, k = Math.min(1.6, lum / 0.32) * skinK;         // keep shading, move hue/brightness to the target tone
      const tr = 0.86 * k, tg = 0.66 * k, tb = 0.54 * k, m = 0.8;
      d[i] = Math.min(255, (r * (1 - m) + tr * m) * 255); d[i + 1] = Math.min(255, (gg * (1 - m) + tg * m) * 255); d[i + 2] = Math.min(255, (b * (1 - m) + tb * m) * 255); }
  }
  g.putImageData(id, 0, 0);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.flipY = false;
  const m = CHAR.baseMat.clone(); m.map = map; m.needsUpdate = true;
  CHAR.variants[key] = m; return m;
}
const OUTFITS = [['#1e2a5a', '#f4f4f4'], ['#f2f2f0', '#2a3a6a'], ['#c8b090', '#7a9a7a'], ['#3a3a40', '#e8a0b0'], ['#2a4a7a', '#d84a3a'], ['#e8e0d4', '#3a5a9a'], ['#6a7a8a', '#f0d060']];
export function person(parent, o = {}) {
  const root = SkeletonUtils.clone(CHAR.scene);
  const oi = o.outfit ?? Math.floor(rnd() * OUTFITS.length);
  const mat = outfitMat('o' + oi + (o.skin || 1), OUTFITS[oi][0], OUTFITS[oi][1], o.skin || 1);
  root.traverse((x) => { if (x.isSkinnedMesh) { x.material = mat; x.castShadow = true; x.receiveShadow = true; x.frustumCulled = false; } });
  root.scale.multiplyScalar((o.scale || 1) * CHAR.unit);
  root.position.set(o.x || 0, o.y || 0, o.z || 0); root.rotation.y = o.ry || 0;
  parent.add(root);
  const mixer = new THREE.AnimationMixer(root);
  const clip = CHAR.clips[o.clip || 'idle'];
  const act = mixer.clipAction(clip); act.play();
  const bones = {}; root.traverse((b) => { if (b.isBone) bones[b.name.replace('mixamorig', '')] = b; });
  const off = o.offset ?? rr(0, clip.duration);
  return { root, mixer, bones, act, set(t) { mixer.setTime((t + off) % clip.duration + 0.0001); } };
}
