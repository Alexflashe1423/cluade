// One coherent map: a coastal Japanese town. Every shot is a camera inside this world.
// +z = south (sea), -z = north (rice plain, Fuji). Units = metres.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import * as L from '../v3/lib.js';
const { V3, C } = L;

// ------------------------------------------------------------------ noise + height field
function hash(x, z) { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); }
function vnoise(x, z) { const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi; const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  const a = hash(xi, zi), b = hash(xi + 1, zi), c = hash(xi, zi + 1), d = hash(xi + 1, zi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
function fbm(x, z, o = 4) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { s += a * vnoise(x * f, z * f); f *= 2.03; a *= 0.5; } return s; }
const gauss = (x, z, cx, cz, a, sx, sz = sx) => a * Math.exp(-((x - cx) ** 2) / (2 * sx * sx) - ((z - cz) ** 2) / (2 * sz * sz));
const smooth = (e0, e1, x) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };

export const SITES = {
  terrace: V3(-300, 0, 60), fuji: V3(3100, 0, -3600), shrine: V3(-120, 0, -235), field: V3(115, 0, -60), river: 182, beach: 232, torii: V3(-60, 0, 330),
  bikeStreetX: 50, rooftop: V3(520, 0, -150), tower: V3(420, 0, -165), viaductZ: -520,
};
const FLATS = [   // [cx, cz, rx, rz] areas levelled to their centre height
  [SITES.shrine.x, SITES.shrine.z, 34, 30], [SITES.field.x, SITES.field.z, 40, 42], [SITES.terrace.x, SITES.terrace.z, 9, 8],
];
function rawH(x, z) {
  let y = Math.max(-7, 0.062 * (225 - z));                                       // valley floor rises gently from the sea
  if (z < -360) y = 0.062 * 585 + (z < -380 ? 0 : 0);                           // flat rice plain in the north
  y += gauss(x, z, -430, -40, 95, 170, 260) + gauss(x, z, -320, -560, 150, 240, 170) + gauss(x, z, 950, 260, 150, 240) + gauss(x, z, -300, -1600, 260, 700, 260)  // hills
     + gauss(x, z, 560, 230, 80, 140) + gauss(x, z, -760, 260, 120, 240) + gauss(x, z, -900, -900, 200, 380) + gauss(x, z, -1300, -300, 220, 380) + gauss(x, z, 250, -420, 40, 90, 60);
  const hilly = smooth(6, 30, y - 0.062 * (225 - Math.min(z, 225)));
  y += (fbm(x * 0.012, z * 0.012) - 0.5) * (2 + 26 * hilly) + (fbm(x * 0.06, z * 0.06) - 0.5) * 1.2;
  const rd = Math.abs(x - SITES.river - Math.sin(z * 0.01) * 12); if (z > -360) y -= 5.5 * (1 - smooth(10, 26, rd));                       // river channel
  if (z > 245) y = Math.min(y, 0.3 - (z - 245) * 0.08);                         // sea floor
  return y;
}
const FLAT_H = FLATS.map(([cx, cz]) => rawH(cx, cz));
export function H(x, z) {
  let y = rawH(x, z);
  FLATS.forEach(([cx, cz, rx, rz], i) => { const d = Math.max(Math.abs(x - cx) / rx, Math.abs(z - cz) / rz); const k = 1 - smooth(0.85, 1.6, d); y = y * (1 - k) + FLAT_H[i] * k; });
  return y;
}
export const inTown = (x, z) => x > -215 && x < 165 && z > -300 && z < 212;
export const inDowntown = (x, z) => x > 205 && x < 560 && z > -420 && z < 120;

// ------------------------------------------------------------------ terrain with 4-way texture splat (grass / forest floor / rock / town gravel)
async function terrain(scene) {
  const S = 4000, N = 360;
  const geo = new THREE.PlaneGeometry(S, S, N, N); geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position, w = new Float32Array(pos.count * 4);
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i); pos.setY(i, H(x, z)); }
  geo.computeVertexNormals();
  const nrm = geo.attributes.normal;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), y = pos.getY(i), slope = 1 - nrm.getY(i);
    const hill = smooth(8, 26, y - Math.max(0, 0.062 * (225 - Math.min(z, 225)))) * (inTown(x, z) || inDowntown(x, z) ? 0.2 : 1);
    let rock = smooth(0.18, 0.35, slope), town = (inTown(x, z) || inDowntown(x, z)) ? 1 - rock : 0, forest = hill * (1 - rock) * (1 - town), grass = Math.max(0, 1 - rock - town - forest);
    const sum = rock + town + forest + grass; w.set([grass / sum, forest / sum, rock / sum, town / sum], i * 4);
  }
  geo.setAttribute('splat', new THREE.BufferAttribute(w, 4));
  const T = await Promise.all(['sparse_grass', 'leafy_grass', 'rock_wall_08', 'grey_stone_path'].map((n) => L.pbr(n)));
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.92 });
  m.onBeforeCompile = (sh) => {
    ['tG', 'tF', 'tR', 'tT'].forEach((k, i) => { sh.uniforms[k] = { value: T[i].map }; });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 splat; varying vec4 vSplat; varying vec3 vWP;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvSplat = splat; vWP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tG, tF, tR, tT; varying vec4 vSplat; varying vec3 vWP;')
      .replace('#include <map_fragment>', `
        vec2 uv1 = vWP.xz / 6.0, uv2 = vWP.xz / 47.0;
        vec3 g = mix(texture2D(tG, uv1).rgb, texture2D(tG, uv2).rgb, 0.35);
        vec3 f = mix(texture2D(tF, uv1 * 0.8).rgb, texture2D(tF, uv2).rgb, 0.3);
        vec3 r = texture2D(tR, vec2(vWP.x + vWP.z, vWP.y) / 10.0).rgb;
        vec3 t = texture2D(tT, uv1 * 0.7).rgb;
        g *= vec3(0.82, 1.0, 0.62); f *= vec3(0.42, 0.62, 0.3);
        vec3 col = g * vSplat.x + f * vSplat.y + r * vSplat.z + t * vSplat.w;
        diffuseColor.rgb *= col;`);
  };
  const mesh = new THREE.Mesh(geo, m); mesh.receiveShadow = true; scene.add(mesh);
}

// ------------------------------------------------------------------ instancing helper: kit = { matKey: geometry }, placements -> one InstancedMesh per material
function kitInstances(scene, kit, mats, transforms, opts = {}) {
  for (const [k, geo] of Object.entries(kit)) {
    const im = new THREE.InstancedMesh(geo, mats[k], transforms.length);
    transforms.forEach((tr, i) => { im.setMatrixAt(i, tr.m); if (opts.tint && opts.tint.includes(k)) { const c = (tr.cols && tr.cols[k]) || tr.col; if (c) im.setColorAt(i, c); } });
    im.castShadow = opts.cast ?? true; im.receiveShadow = true; im.frustumCulled = false; scene.add(im);
  }
}
const M4 = (x, y, z, ry = 0, s = 1, sy = s) => new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), ry), V3(s, sy, s));
function tBox(w, h, d, x, y, z, rx = 0, ry = 0) { const g = new THREE.BoxGeometry(w, h, d); if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); g.translate(x, y, z); return g; }
function addTo(kit, k, g) { (kit[k] = kit[k] || []).push(g); }
function finalizeKit(kit) { const out = {}; for (const [k, list] of Object.entries(kit)) out[k] = mergeGeometries(list.map((g) => g.index ? g.toNonIndexed() : g)); return out; }

// ------------------------------------------------------------------ house kits (geometry-level detail, merged per material)
function houseKit(v) {
  const r = (a, b) => a + (b - a) * hash(v * 3.1, a * 7.7 + b);
  const w = [7, 8, 6.5, 9, 7.5, 6, 8.5, 7, 10, 6.8][v], d = [6.5, 7, 6, 7.5, 6, 6.2, 7, 6.8, 8, 5.8][v], fl = v % 4 === 3 ? 1 : 2, Hh = fl * 2.9;
  const kit = {};
  const wall = new THREE.BoxGeometry(w, Hh, d); const uv = wall.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 3, uv.getY(i) * Hh / 3); wall.translate(0, Hh / 2, 0);
  addTo(kit, 'wall', wall);
  addTo(kit, 'base', tBox(w + 0.12, 0.45, d + 0.12, 0, 0.22, 0));
  const roof = L.hipRoofGeo(w + 1.5, d + 1.5, 2.1, 2.2); roof.translate(0, Hh, 0); addTo(kit, 'roof', roof);
  addTo(kit, 'trim', tBox(w + 1.55, 0.16, d + 1.55, 0, Hh, 0));
  addTo(kit, 'trim', tBox(0.25, 0.25, Math.max(0.3, (w + 1.5) - (d + 1.5)) + 0.2, 0, Hh + 2.1, 0, 0, Math.PI / 2));     // ridge cap
  if (fl === 2) { const sk = L.hipRoofGeo(w + 1.1, d + 1.1, 0.42, 2.2); sk.translate(0, 2.85, 0); addTo(kit, 'roof', sk); addTo(kit, 'trim', tBox(w + 1.12, 0.1, d + 1.12, 0, 2.85, 0)); }
  // windows on all four sides: aluminium frame + mullion + glass (inset)
  const sides = [[0, d / 2, 0, w], [0, -d / 2, Math.PI, w], [w / 2, 0, Math.PI / 2, d], [-w / 2, 0, -Math.PI / 2, d]];
  for (let f = 0; f < fl; f++) sides.forEach(([sx, sz, ry, len], si) => {
    const n = len > 7 ? 2 : 1;
    for (let k = 0; k < n; k++) {
      if (f === 0 && si === 0 && k === 0) continue;                               // door goes here
      const off = n === 2 ? (k ? len * 0.22 : -len * 0.22) : 0, y = f * 2.9 + 1.55, ww = si < 2 ? 1.7 : 1.1, wh = 1.15;
      const place = (g) => { g.rotateY(ry); g.translate(sx + Math.cos(ry) * off, y, sz - Math.sin(ry) * off); return g; };
      addTo(kit, 'frame', place(tBox(ww + 0.12, wh + 0.12, 0.08, 0, 0, 0.02)));
      addTo(kit, 'glass', place(tBox(ww, wh, 0.02, 0, 0, 0.045)));
      addTo(kit, 'frame', place(tBox(0.05, wh, 0.03, 0, 0, 0.07)));
      if (f === 1 && si === 0 && v % 2 === 0) {                                     // balcony + laundry pole
        addTo(kit, 'base', place(tBox(ww + 1.2, 0.12, 0.95, 0, -0.95, 0.5)));
        for (let b = -ww / 2 - 0.55; b <= ww / 2 + 0.56; b += 0.14) addTo(kit, 'rail', place(tBox(0.03, 0.85, 0.03, b, -0.5, 0.95)));
        addTo(kit, 'rail', place(tBox(ww + 1.2, 0.05, 0.05, 0, -0.07, 0.95)));
        addTo(kit, 'frame', place(tBox(ww + 1.0, 0.035, 0.035, 0, 0.75, 0.75)));
        for (let l = 0; l < 4; l++) addTo(kit, 'cloth' + (l % 3), place(tBox(0.42, 0.62, 0.02, -ww / 2 + 0.2 + l * 0.48, 0.38, 0.75)));
      }
    }
  });
  // genkan door with little canopy, AC unit, downpipe
  addTo(kit, 'door', tBox(1.0, 2.05, 0.08, -w * 0.25, 1.05 + 0.2, d / 2 + 0.02));
  addTo(kit, 'roof', (() => { const g = L.hipRoofGeo(1.8, 1.0, 0.35, 1.5); g.translate(-w * 0.25, 2.55, d / 2 + 0.45); return g; })());
  addTo(kit, 'ac', tBox(0.85, 0.62, 0.3, w * 0.3, 0.32, d / 2 + 0.25)); addTo(kit, 'acfan', tBox(0.45, 0.45, 0.02, w * 0.3 - 0.12, 0.34, d / 2 + 0.41));
  addTo(kit, 'rail', tBox(0.08, Hh, 0.08, w / 2 - 0.1, Hh / 2, d / 2 + 0.06));
  if (v % 3 === 0) { addTo(kit, 'block', tBox(w * 0.32, 1.2, 0.18, -w * 0.33 - 0.6, 0.6, d / 2 + 1.7)); addTo(kit, 'block', tBox(w * 0.32, 1.2, 0.18, w * 0.33 + 0.6, 0.6, d / 2 + 1.7)); }
  return { kit: finalizeKit(kit), w, d, h: Hh };
}

// ------------------------------------------------------------------ tree kits (organic blobs, vertex-coloured)
function blob(r, detail, seed, col, jitter = 0.28) {
  const g0 = new THREE.IcosahedronGeometry(r, detail); g0.deleteAttribute('normal'); g0.deleteAttribute('uv'); const g = mergeVertices(g0); const p = g.attributes.position, c = new THREE.Color(col), cols = [];
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = 1 + (hash(x * 9 + seed, z * 7 + y * 3) - 0.5) * jitter;
    p.setXYZ(i, x * n, y * n * 0.85, z * n); const k = 0.75 + 0.35 * (y / r + 1) / 2 + (hash(x + seed, y) - 0.5) * 0.15; cols.push(c.r * k, c.g * k, c.b * k); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); g.computeVertexNormals(); return g;
}
function treeKit(type, v, hi = false) {
  const kit = {}; const h = (a) => hash(v * 13.7 + a, a * 3.3);
  if (type === 'pine') {
    const t = new THREE.CylinderGeometry(0.18, 0.32, 9, 7); t.translate(0, 4.5, 0); addTo(kit, 'bark', t);
    for (let i = 0; i < 5; i++) { const cn = new THREE.ConeGeometry(2.6 - i * 0.45, 2.4, 9); const p = cn.attributes.position, cols = [];
      for (let k = 0; k < p.count; k++) { const n = 1 + (hash(p.getX(k) * 5 + i, p.getZ(k) * 5) - 0.5) * 0.3; p.setX(k, p.getX(k) * n); p.setZ(k, p.getZ(k) * n); const s = 0.7 + 0.3 * h(k); cols.push(0.045 * s, 0.11 * s, 0.05 * s); }
      cn.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); cn.translate(0, 4 + i * 1.35, 0); cn.computeVertexNormals(); addTo(kit, 'leaf', cn); }
  } else {
    const sak = type === 'sakura';
    const t = new THREE.CylinderGeometry(0.16, 0.34, 3.6, 7); t.translate(0, 1.8, 0); addTo(kit, 'bark', t);
    for (let b = 0; b < 3; b++) { const br = new THREE.CylinderGeometry(0.06, 0.12, 2.4, 5); br.rotateZ(0.7 * (b - 1)); br.rotateY(b * 2.1); br.translate(Math.sin(b * 2.1) * 0.6, 3.6, Math.cos(b * 2.1) * 0.6); addTo(kit, 'bark', br); }
    const cols = sak ? ['#f6b7c9', '#f9c8d6', '#f1a4bd'] : ['#4f7d34', '#5e8c3a', '#43702c', '#6a9440'];
    for (let i = 0; i < (hi ? 11 : 7); i++) addTo(kit, 'leaf', (() => { const g = blob((hi ? 1.05 : 1.3) + h(i) * 0.9, hi ? 3 : 1, i + v * 10, cols[i % cols.length], hi ? 0.18 : 0.35); g.translate((h(i + 1) - 0.5) * 3.6, 3.8 + h(i + 2) * 2.4, (h(i + 3) - 0.5) * 3.6); return g; })());
  }
  return finalizeKit(kit);
}

// ------------------------------------------------------------------ sea / river water
function waterNormal() {
  return L.canvasTex(256, 256, (g, w, h) => { const id = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; const a = Math.sin((x + Math.sin(y * 0.05) * 20) * 0.098) * 0.5 + Math.sin((y + x * 0.3) * 0.147) * 0.5;
      id.data[i] = 128 + a * 34; id.data[i + 1] = 128 + Math.cos((y - x * 0.2) * 0.12) * 34; id.data[i + 2] = 255; id.data[i + 3] = 255; } g.putImageData(id, 0, 0); }, false);
}

// ------------------------------------------------------------------ build the whole world once
export async function buildWorld(scene) {
  const world = new THREE.Group(); scene.add(world);
  await terrain(world);
  const mats = {
    wall: await L.pbr('white_plaster_rough_01', [1, 1], { roughness: 0.9 }), base: await L.pbr('concrete_floor_02', [1, 1]),
    roof: await L.pbr('grey_roof_tiles', [1, 1], { roughness: 0.55 }), trim: L.std('#2c2725', { roughness: 0.6 }),
    frame: L.std('#c4c8cc', { metalness: 0.75, roughness: 0.3 }), glass: L.std('#5d7590', { metalness: 0.2, roughness: 0.05, envMapIntensity: 1.6 }),
    rail: L.std('#55575c', { metalness: 0.6, roughness: 0.4 }), door: await L.pbr('japanese_cedar_planks', [0.5, 1]), ac: L.std('#e6e6e2', { roughness: 0.5 }),
    acfan: L.std('#3a3c40', { roughness: 0.6 }), block: await L.pbr('concrete_floor_02', [1, 0.4]),
    cloth0: L.std('#f2f2f6', { side: THREE.DoubleSide }), cloth1: L.std('#5a7ad0', { side: THREE.DoubleSide }), cloth2: L.std('#e46a6a', { side: THREE.DoubleSide }),
    bark: L.std('#4a3a2e', { roughness: 0.95 }), leaf: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }),
  };
  const WALLC = ['#ffffff', '#f6ecdc', '#e8eef4', '#f2e4d2', '#e4ebe2', '#f6e8e0', '#dfe2e6', '#efe3c8'];
  const ROOFC = ['#ffffff', '#b8c6e0', '#e8b8a8', '#c0c8d0', '#9ab8c8', '#d8d0c0', '#a8b0c8'];
  const kits = Array.from({ length: 10 }, (_, v) => houseKit(v));
  const placements = kits.map(() => []);
  const roofTint = []; // per-house tint applied to roof + wall via instance colour
  // street grid: N-S streets every 48 m, houses both sides facing the street
  const streetsX = [-190, -142, -94, -46, 2, 50, 98, 146];
  const occupied = (x, z) => FLATS.some(([cx, cz, rx, rz]) => Math.abs(x - cx) < rx + 6 && Math.abs(z - cz) < rz + 6) || Math.abs(x - SITES.river) < 30;
  let id = 0;
  for (const sx of streetsX) for (const side of [-1, 1]) for (let z = -290; z < 205; z += 9.5 + hash(sx, z) * 2) {
    const v = Math.floor(hash(sx * 3 + side, z) * 10), k = kits[v], x = sx + side * (4.2 + k.d / 2 + 1.0);
    if (occupied(x, z) || !inTown(x, z)) continue;
    const y = H(x, z) - 0.2, ry = side < 0 ? Math.PI / 2 : -Math.PI / 2;
    placements[v].push({ m: M4(x, y, z, ry), col: C(WALLC[id % WALLC.length]), cols: { roof: C(ROOFC[(id++ * 7) % ROOFC.length]) } });
  }
  // second row behind the street-front houses (dense backstreets)
  for (const sx of streetsX) for (const side of [-1, 1]) for (let z = -286; z < 200; z += 11 + hash(z, sx) * 3) {
    const v = Math.floor(hash(sx + 7, z * 1.3) * 10), x = sx + side * 18;
    if (occupied(x, z) || !inTown(x, z) || hash(x, z) < 0.15) continue;
    placements[v].push({ m: M4(x, H(x, z) - 0.2, z, hash(z, x) * 6.28), col: C(WALLC[id % WALLC.length]), cols: { roof: C(ROOFC[(id++ * 3) % ROOFC.length]) } });
  }
  kits.forEach((k, v) => kitInstances(world, k.kit, mats, placements[v], { tint: ['wall', 'roof'] }));
  // streets (asphalt ribbons following the terrain)
  const asph = await L.pbr('asphalt_02', [1, 1]);
  for (const sx of streetsX) {
    const g = new THREE.PlaneGeometry(7.6, 520, 1, 104); g.rotateX(-Math.PI / 2); const p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i) + sx, z = p.getZ(i) - 45; p.setXYZ(i, x, H(x, z) + 0.28, z); uv.setXY(i, uv.getX(i) * 2, uv.getY(i) * 130); }
    g.computeVertexNormals(); const m = new THREE.Mesh(g, asph); m.receiveShadow = true; world.add(m);
    for (const e of [-3.55, 3.55]) { const lg = new THREE.PlaneGeometry(0.12, 520, 1, 104); lg.rotateX(-Math.PI / 2); const lp = lg.attributes.position;
      for (let i = 0; i < lp.count; i++) { const x = lp.getX(i) + sx + e, z = lp.getZ(i) - 45; lp.setXYZ(i, x, H(x, z) + 0.3, z); } world.add(new THREE.Mesh(lg, L.std('#ecebe4'))); }
  }
  // trees: forests on hills, gardens in town, sakura groves, riverbank row
  const tk = { broad: [0, 1, 2].map((v) => treeKit('broad', v)), pine: [0, 1].map((v) => treeKit('pine', v)), sakura: [0, 1].map((v) => treeKit('sakura', v, true)), broadHi: [0, 1].map((v) => treeKit('broad', v + 5, true)) };
  const tp = { broad: [[], [], []], pine: [[], []], sakura: [[], []], broadHi: [[], []] };
  for (let i = 0; i < 60000 && (tp.broad.flat().length + tp.pine.flat().length) < 9000; i++) {
    const x = (hash(i, 1.3) - 0.5) * 2800, z = (hash(i, 7.9) - 0.5) * 2600 - 400, y = H(x, z);
    if (Math.hypot(x - SITES.terrace.x, z - SITES.terrace.z) < 110 || inTown(x, z) || inDowntown(x, z) || z > 225 || occupied(x, z) || (z < -380 && z > -1300 && Math.abs(x) < 1400 && y < 40)) continue;
    const hilly = y - Math.max(0, 0.062 * (225 - Math.min(z, 225)));
    if (hilly < 4 && hash(i, 3) > 0.12) continue;
    const pine = hash(i, 5) < 0.4, s = 1.2 + hash(i, 9) * 0.9;
    (pine ? tp.pine : tp.broad)[i % (pine ? 2 : 3)].push({ m: M4(x, y - 0.3, z, hash(i, 2) * 6.28, s) });
  }
  for (let i = 0; i < 220; i++) { const x = -215 + hash(i, 11) * 380, z = -300 + hash(i, 12) * 510; if (!inTown(x, z) || streetsX.some((sx) => Math.abs(x - sx) < 6)) continue;
    (hash(i, 13) < 0.35 ? tp.sakura : tp.broadHi)[i % 2].push({ m: M4(x, H(x, z) - 0.2, z, hash(i, 14) * 6.28, 0.6 + hash(i, 15) * 0.4) }); }
  for (let z = -300; z < 220; z += 14) for (const sd of [-26, 26]) { const x = SITES.river + sd + Math.sin(z * 0.01) * 12; tp.sakura[Math.abs(Math.round(z / 14)) % 2].push({ m: M4(x, H(x, z) - 0.2, z, z, 0.85) }); }
  for (let i = 0; i < 40; i++) { const a = hash(i, 21) * 6.28, r = 36 + hash(i, 22) * 30; const x = SITES.shrine.x + Math.cos(a) * r, z = SITES.shrine.z - Math.abs(Math.sin(a)) * r;
    (i % 3 ? tp.broadHi : tp.pine)[i % 2].push({ m: M4(x, H(x, z) - 0.3, z, a, 1.3 + hash(i, 23) * 0.5) }); }
  for (const [type, arr] of Object.entries(tp)) arr.forEach((list, v) => list.length && kitInstances(world, tk[type][v], mats, list, { cast: type === 'sakura' || type === 'broadHi' }));
  // water: sea + river, gently animated normals
  const wn = waterNormal(); wn.repeat.set(400, 200);
  const waterM = new THREE.MeshStandardMaterial({ color: '#1d4d6c', metalness: 0.35, roughness: 0.06, normalMap: wn, normalScale: new THREE.Vector2(0.4, 0.4), envMapIntensity: 1.3 });
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(9000, 5000), waterM); sea.rotation.x = -Math.PI / 2; sea.position.set(0, -0.15, 2700); world.add(sea);
  const rg = new THREE.PlaneGeometry(40, 560, 1, 112); rg.rotateX(-Math.PI / 2); const rp = rg.attributes.position;
  for (let i = 0; i < rp.count; i++) { const z = rp.getZ(i) - 60; rp.setXYZ(i, rp.getX(i) + SITES.river + Math.sin(z * 0.01) * 12, H(SITES.river, z) + 3.2, z); }
  rg.computeVertexNormals(); world.add(new THREE.Mesh(rg, waterM));
  // beach strip
  const bg = new THREE.PlaneGeometry(2400, 70, 120, 14); bg.rotateX(-Math.PI / 2); const bp = bg.attributes.position;
  for (let i = 0; i < bp.count; i++) { const x = bp.getX(i), z = bp.getZ(i) + SITES.beach; bp.setXYZ(i, x, Math.max(-0.4, H(x, z)) + 0.05, z); }
  bg.computeVertexNormals(); const beach = new THREE.Mesh(bg, await L.pbr('coast_sand_01', [240, 7])); beach.receiveShadow = true; world.add(beach);
  // rice plain overlay in the north
  const grass = await L.pbr('leafy_grass', [1, 1]);
  const rice = L.canvasTex(1024, 1024, (g, w, h) => { g.drawImage(grass.map.image, 0, 0, w, h); g.fillStyle = 'rgba(70,110,40,0.25)'; g.fillRect(0, 0, w, h);
    for (let y = 6; y < h; y += 9) for (let x = 4; x < w; x += 9) { g.strokeStyle = ['#5f9a44', '#74a852', '#4a8236'][(x + y) % 3]; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 2, y - 8); g.moveTo(x, y); g.lineTo(x + 2, y - 8); g.stroke(); }
    g.fillStyle = 'rgba(150,190,220,0.35)'; for (let k = 0; k < 6; k++) g.fillRect(0, k * 170 + 60, w, 30); g.fillStyle = '#7a6a48'; g.fillRect(0, 0, w, 10); g.fillRect(0, 0, 10, h); });
  rice.repeat.set(70, 45);
  const rp2 = new THREE.Mesh(new THREE.PlaneGeometry(2800, 900), new THREE.MeshStandardMaterial({ map: rice, roughness: 0.8 })); rp2.rotation.x = -Math.PI / 2; rp2.position.set(0, H(0, -800) + 0.08, -830); rp2.receiveShadow = true; world.add(rp2);
  return { world, mats, kits, waterNormal: wn, streetsX };
}
