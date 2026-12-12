// Static set pieces placed inside the world (built once).
import * as THREE from 'three';
import * as L from '../v3/lib.js';
import * as P from '../v3/props.js';
import { H, SITES } from './world.js';
const { V3, C, box, mesh, std } = L;
const on = (x, z, dy = 0) => H(x, z) + dy;

async function glassCity(world) {
  const tex = (tint, lit) => L.canvasTex(256, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, tint[0]); gr.addColorStop(1, tint[1]); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16) for (let x = 0; x < w; x += 32) { const r = Math.sin(x * 12.9 + y * 78.2) * 43758.5 % 1; if (Math.abs(r) < lit) { g.fillStyle = 'rgba(255,226,170,0.85)'; g.fillRect(x + 2, y + 2, 28, 12); } }
    g.fillStyle = 'rgba(210,220,230,0.9)'; for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 2, h); for (let y = 0; y < h; y += 16) g.fillRect(0, y, w, 2);
  });
  const variants = [[['#3a5470', '#7d97ad'], 0.12], [['#4a5a66', '#9aa8b4'], 0.08], [['#2e4258', '#5e7c96'], 0.15], [['#5a6670', '#c0c8cc'], 0.05]];
  const mats = variants.map(([t, lit]) => { const m = tex(t, lit); return new THREE.MeshStandardMaterial({ map: m, emissiveMap: m, emissive: C('#000000'), metalness: 0.55, roughness: 0.18, envMapIntensity: 1.2 }); });
  const geo = new THREE.BoxGeometry(1, 1, 1), roofGeo = new THREE.BoxGeometry(1, 1, 1), roofM = await L.pbr('concrete_floor_02', [1, 1]);
  const ims = mats.map((m) => new THREE.InstancedMesh(geo, m, 120)), cnt = [0, 0, 0, 0];
  const roofs = new THREE.InstancedMesh(roofGeo, roofM, 480); let ri = 0;
  const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), s = V3(1, 1, 1), p = V3();
  let k = 0;
  for (let x = 222; x < 600; x += 34) for (let z = -430; z < 110; z += 34) {
    k++; const r = (Math.sin(x * 3.1 + z * 7.7) * 43758.5) % 1, rr = Math.abs(r);
    if (Math.hypot(x - SITES.tower.x, z - SITES.tower.z) < 50 || Math.hypot(x - SITES.rooftop.x, z - SITES.rooftop.z) < 30) continue;
    if (Math.abs(z - SITES.tower.z) < 45 && x > SITES.tower.x && x < SITES.rooftop.x) continue;       // keep the rooftop's view of the tower clear
    const w = 16 + rr * 12, d = 16 + ((rr * 7) % 1) * 12, h = 22 + Math.pow(rr, 1.5) * 90 * (x > 300 ? 1 : 0.55), y = H(x, z) - 0.5, v = k % 4;
    p.set(x, y + h / 2, z); s.set(w, h, d); mtx.compose(p, q, s); ims[v].setMatrixAt(cnt[v]++, mtx);
    p.set(x, y + h + 0.4, z); s.set(w * 1.02, 0.8, d * 1.02); mtx.compose(p, q, s); roofs.setMatrixAt(ri++, mtx);
    if (rr > 0.5) { p.set(x + w * 0.2, y + h + 1.8, z); s.set(4, 2.6, 4); mtx.compose(p, q, s); roofs.setMatrixAt(ri++, mtx); }
  }
  ims.forEach((im, v) => { im.count = cnt[v]; im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; world.add(im); });
  roofs.count = ri; roofs.frustumCulled = false; world.add(roofs);
  return mats;
}

export async function buildLandmarks(world) {
  const M = await P.propsInit();
  const out = {};
  // ---------------- Fuji (far north) + offshore island with lighthouse
  const fj = P.fuji(world, SITES.fuji.x, 0, SITES.fuji.z, 1.9, '#a8c4e0', 0.22); fj.material.fog = false; out.fuji = fj;
  const isl = mesh(new THREE.SphereGeometry(90, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), await L.pbr('leafy_grass', [8, 4], { color: '#6a8a48' }), 260, -2, 1300, world); isl.scale.set(1.8, 0.75, 1.1);
  mesh(new THREE.CylinderGeometry(3, 4.5, 60, 16), std('#f2f2ee', { roughness: 0.4 }), 270, 90, 1300, world);
  // ---------------- downtown towers (instanced, lit-window facades) + Tokyo Tower
  await glassCity(world);
  P.tokyoTower(world, SITES.tower.x, on(SITES.tower.x, SITES.tower.z), SITES.tower.z, 0.8, 0.25);
  out.towerTop = V3(SITES.tower.x, on(SITES.tower.x, SITES.tower.z) + 260, SITES.tower.z);
  // ---------------- pagoda among sakura in town
  P.pagoda(world, -70, on(-70, -150) - 0.2, -150, 2.0);
  for (let i = 0; i < 6; i++) { const a = i * 1.05, x = -70 + Math.cos(a) * 14, z = -150 + Math.sin(a) * 14; await P.sakura(world, x, on(x, z) - 0.2, z, 1.6); }
  // ---------------- lookout terrace on the west hill
  const T0 = SITES.terrace, ty = on(T0.x, T0.z);
  out.terraceY = ty;
  const terr = new THREE.Group(); terr.position.set(T0.x, ty, T0.z); terr.rotation.y = -(Math.atan2(SITES.fuji.x - T0.x, -(SITES.fuji.z - T0.z)) + 0.17); world.add(terr);   // faces the town + Fuji
  L.ground(18, 12, await L.pbr('stone_pathway', [4, 3]), 0, 0.05, 0, terr);
  box(18, 1.0, 0.6, await L.pbr('japanese_stone_wall', [5, 0.3]), 0, 0.5, -5.8, terr); box(18.2, 0.12, 0.8, await L.pbr('concrete_floor_02', [5, 0.2]), 0, 1.06, -5.8, terr);
  box(18, 14, 0.8, await L.pbr('japanese_stone_wall', [5, 3]), 0, -6.5, -6.3, terr);
  await L.place(terr, 'painted_wooden_bench', 4.6, 0, -3.6, 1.6, 0);
  P.stoneLantern(terr, -4.4, 0, -4.8, 1.0); P.vending(terr, 7.8, 0, -4.0, -Math.PI / 2 + 0.3); P.bicycle(terr, 6.0, 0, -0.6, 0.4, '#2a6ad0');
  for (const [x, n] of [[-2.2, 'potted_plant_02'], [2.6, 'potted_plant_01'], [7.0, 'potted_plant_02']]) await L.place(terr, n, x, 0, -5.4, 1, x);
  await P.sakura(terr, -6.8, 0, -1.8, 1.8);
  out.terrace = terr;
  // ---------------- shrine complex
  const S0 = SITES.shrine, sy = on(S0.x, S0.z);
  const sh = new THREE.Group(); sh.position.set(S0.x, sy, S0.z); world.add(sh);
  L.ground(64, 56, await L.pbr('gravel_floor', [16, 14]), 0, 0.04, 0, sh);
  L.ground(4.4, 50, await L.pbr('grey_stone_path', [1, 12]), 0, 0.07, 4, sh);
  const hall = new THREE.Group(); hall.position.set(0, 0, -20); sh.add(hall);
  box(26, 1.3, 13, await L.pbr('japanese_stone_wall', [6, 0.5]), 0, 0.65, 0, hall);
  box(22, 5.2, 10, await L.pbr('japanese_cedar_planks', [5, 1.4]), 0, 3.9, 0, hall);
  for (let i = -3; i <= 3; i++) mesh(new THREE.CylinderGeometry(0.32, 0.34, 5.4, 16), M.vermilion, i * 3.4, 3.9, 5.3, hall);
  box(23, 0.5, 0.45, M.vermilion, 0, 6.4, 5.3, hall);
  mesh(L.gableRoofGeo(28, 16, 5.6, 2.5), await L.pbr('grey_roof_tiles', [1, 1], { color: '#8fb8a4' }), 0, 6.6, 0, hall);
  const rope = mesh(new THREE.CylinderGeometry(0.3, 0.3, 12, 16), std('#d6bc80', { roughness: 0.95 }), 0, 5.7, 5.8, hall); rope.rotation.z = Math.PI / 2;
  for (let i = -2; i <= 2; i++) box(0.3, 0.9, 0.02, std('#ffffff'), i * 2.4, 5.0, 6.05, hall);
  box(3, 1.2, 1, await L.pbr('hinoki_planks', [1, 0.4]), 0, 1.9, 7.0, hall);
  P.torii(sh, 0, 0, 22, 1.2);
  for (const x of [-3.4, 3.4]) for (const z of [-6, 8]) P.stoneLantern(sh, x, 0, z, 1.15);
  [['たこ焼き', '#d02a2a', -12, 4], ['金魚すくい', '#2a6ad0', -12, 11], ['かき氷', '#2a9ad0', 12, 4], ['焼きそば', '#d06a20', 12, 11], ['りんご飴', '#c02040', -12, -3], ['お面', '#7a3ab0', 12, -3]]
    .forEach(([t, col, x, z]) => P.yatai(sh, x, 0, z, t, col, x < 0 ? Math.PI / 2 : -Math.PI / 2));
  out.shrineFlags = [[-7, '奉納祭', '#c0302a'], [-5, '夏祭り', '#2a3a8a'], [5, '奉納祭', '#c0302a'], [7, '夏祭り', '#2a3a8a']].map(([x, t, c]) => P.nobori(sh, x, 0, -8, t, c));
  out.shrineLanterns = [...P.chochinString(sh, -14, 14, 6.8, -5, 0.9), ...P.chochinString(sh, -14, 14, 6.4, 2, 0.8), ...P.chochinString(sh, -14, 14, 6.2, 9, 0.8)];
  out.shrine = sh;
  // ---------------- riverside baseball field + red road bridge
  const F0 = SITES.field, fy = on(F0.x, F0.z);
  const fd = new THREE.Group(); fd.position.set(F0.x, fy, F0.z); fd.rotation.y = -Math.PI / 2; world.add(fd);     // home plate west, outfield east toward the river
  const inf = mesh(new THREE.CircleGeometry(14, 64), await L.pbr('park_dirt', [6, 6]), 0, 0.06, -6, fd); inf.rotation.x = -Math.PI / 2;
  const chalk = std('#f6f6f2');
  for (const [x, a] of [[3.2, 0.785], [-3.2, -0.785]]) { const l = L.ground(0.1, 19, chalk, x, 0.08, -6.2, fd); l.rotation.z = a; }
  for (const [x, z] of [[0, -9.6], [4.7, -4.9], [-4.7, -4.9], [0, -0.3]]) L.ground(0.42, 0.42, chalk, x, 0.09, z, fd);
  const chain = L.canvasTex(128, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = 'rgba(200,205,210,0.95)'; g.lineWidth = 2.2; for (let i = -w; i < 2 * w; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.moveTo(i, h); g.lineTo(i + h, 0); g.stroke(); } });
  chain.repeat.set(10, 4);
  mesh(new THREE.PlaneGeometry(16, 5), new THREE.MeshStandardMaterial({ map: chain, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, metalness: 0.6, roughness: 0.4 }), 0, 2.5, -14, fd);
  for (let x = -8; x <= 8; x += 4) mesh(new THREE.CylinderGeometry(0.05, 0.05, 5, 8), M.metal, x, 2.5, -14, fd);
  await L.place(fd, 'painted_wooden_bench', -9, 0, -8, 2.2, 0.3);
  out.field = fd;
  const by = on(SITES.river, -10) + 6;
  const bridge = new THREE.Group(); bridge.position.set(SITES.river, by, -10); world.add(bridge);
  box(70, 0.8, 9, await L.pbr('concrete_floor_02', [10, 1]), 0, 0, 0, bridge);
  const red = std('#c8402a', { metalness: 0.4, roughness: 0.45 });
  for (const sz of [-4.2, 4.2]) { for (let i = 0; i <= 20; i++) { const x = -32 + i * 3.2, y = 6 * Math.sin(Math.PI * i / 20); box(0.35, y + 0.5, 0.35, red, x, y / 2, sz, bridge); }
    const pts = []; for (let i = 0; i <= 30; i++) pts.push(V3(-32 + i * 64 / 30, 6 * Math.sin(Math.PI * i / 30), sz)); mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.35, 8), red, 0, 0, 0, bridge); }
  // ---------------- floating torii in the sea + beach lanterns
  P.torii(world, SITES.torii.x, -0.6, SITES.torii.z, 2.2);
  for (const x of [-80, -70, -50, -40]) P.stoneLantern(world, x, on(x, 238) + 0.05, 238, 0.95);
  // ---------------- shinkansen viaduct across the rice plain
  const vz = SITES.viaductZ, vy = on(0, vz) + 9;
  out.viaductY = vy;
  const conc = await L.pbr('concrete_floor_02', [400, 1]);
  box(5000, 1.2, 12, conc, 0, vy, vz, world); box(5000, 1.8, 0.25, conc, 0, vy + 1.5, vz + 5.9, world);
  const pier = await L.pbr('concrete_floor_02', [1, 2]);
  for (let x = -2500; x < 2500; x += 40) box(3, vy - on(x, vz) + 1, 6, pier, x, (vy + on(x, vz)) / 2 - 0.5, vz, world);
  for (let x = -2500; x < 2500; x += 50) { box(0.35, 7, 0.35, M.metal, x, vy + 4, vz - 5.6, world); box(0.25, 0.25, 11, M.metal, x, vy + 7.3, vz, world); }
  P.sagWire(world, V3(-2500, vy + 6.7, vz - 1.5), V3(2500, vy + 6.7, vz - 1.5), 0); P.sagWire(world, V3(-2500, vy + 6.7, vz + 1.5), V3(2500, vy + 6.7, vz + 1.5), 0);
  // ---------------- bike street dressing (x = 50): poles + wires both sides, vending, plants, AC, bicycles
  const sx = SITES.bikeStreetX;
  for (const side of [-1, 1]) {
    const poles = []; for (let z = -60; z < 215; z += 22) poles.push(P.utilityPole(world, sx + side * 4.3, on(sx + side * 4.3, z), z, 10));
    P.wireRun(world, poles, 0.8);
    for (let z = -40; z < 205; z += 13) {
      const x = sx + side * 4.25, r = Math.abs(Math.sin(z * 12.9 + side));
      if (r < 0.22) P.vending(world, x, on(x, z), z, -side * Math.PI / 2);
      else if (r < 0.5) await L.place(world, r < 0.36 ? 'potted_plant_01' : 'planter_box_01', x, on(x, z), z, 1, z);
      else if (r < 0.62) P.bicycle(world, x - side * 0.2, on(x, z), z, 0.15, ['#c83a2a', '#e8e8e8', '#2a6ad0'][Math.floor(r * 30) % 3]);
    }
  }
  for (let z = -40; z < 215; z += 44) P.sagWire(world, V3(sx - 4.3, on(sx, z) + 9.7, z), V3(sx + 4.3, on(sx, z) + 9.5, z), 0.5);
  // stop marking + crossing at the bike street
  const mark = L.canvasTex(512, 256, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(245,245,238,0.95)'; g.font = `bold 120px ${L.JP}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.save(); g.translate(w / 2, h / 2); g.scale(1, 1.6); g.fillText('止まれ', 0, 0); g.restore(); });
  const mk = L.ground(3.4, 4.5, new THREE.MeshStandardMaterial({ map: mark, transparent: true, roughness: 0.7 }), sx, on(sx, 64) + 0.1, 64, world);
  mk.rotation.x = -Math.PI / 2 - Math.atan(0.062);
  // ---------------- rooftop set (downtown)
  const R0 = SITES.rooftop, RY = on(R0.x, R0.z) + 46;
  out.roofY = RY;
  const rb = new THREE.Group(); rb.position.set(R0.x, 0, R0.z); world.add(rb);
  box(22, RY - on(R0.x, R0.z) + 1, 16, await L.facade(40, { floors: 8, cols: 4, balcony: true, ac: true, lit: 0.45 }), 0, (RY + on(R0.x, R0.z)) / 2 - 0.5, 0, rb);
  L.ground(22, 16, await L.pbr('concrete_floor_02', [4, 3]), 0, RY + 0.53, 0, rb);
  const fm = new THREE.MeshStandardMaterial({ map: chain.clone(), transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, metalness: 0.6, roughness: 0.4 }); fm.map.repeat.set(14, 2);
  const cc = await L.pbr('concrete_floor_02', [3, 0.2]);
  for (const [w, x, z, ry] of [[22, 0, 8, 0], [22, 0, -8, 0], [16, 11, 0, Math.PI / 2], [16, -11, 0, Math.PI / 2]]) { const f = mesh(new THREE.PlaneGeometry(w, 2.4), fm, x, RY + 1.7, z, rb); f.rotation.y = ry; box(ry ? 0.15 : w, 0.4, ry ? w : 0.15, cc, x, RY + 0.7, z, rb); }
  box(4, 3, 3, await L.facade(41, { floors: 1, cols: 1, door: true }), -7.5, RY + 2.0, 5.5, rb);
  mesh(new THREE.CylinderGeometry(1.4, 1.4, 2.6, 32), std('#6f8ea2', { metalness: 0.5, roughness: 0.4 }), -7.5, RY + 5.1, -5.5, rb);
  for (const [x, z] of [[-8.5, -6.4], [-6.5, -6.4], [-8.5, -4.6], [-6.5, -4.6]]) box(0.15, 3.3, 0.15, M.metal, x, RY + 2.15, z, rb);
  for (let i = 0; i < 4; i++) await L.place(rb, 'exterior_aircon_unit', 5.5 + i * 1.6, RY + 0.5, -7.2, 0.8, 0);
  for (const x of [-9.6, 9.6]) await L.place(rb, 'potted_plant_01', x, RY + 0.5, 3, 1.1, 0);
  const words = ['ラーメン', 'カラオケ', '薬', 'ホテル', '居酒屋', '寿司', 'ゲーム', 'カフェ', '本', '焼肉'];
  out.neon = [];
  for (let i = 0; i < 26; i++) {
    const wd = words[i % words.length], col = ['#ff3a6a', '#3ae0ff', '#ffd448', '#ff8a2a', '#b070ff', '#48ff9a'][i % 6];
    const t = P.sign(wd, '#120a12', col, 512, 192, wd.length > 3 ? 92 : 140);
    const x = 230 + ((i * 97) % 300), z = -380 + ((i * 61) % 440), y = H(x, z) + 14 + (i % 5) * 5;
    const n = mesh(new THREE.PlaneGeometry(9, 4), new THREE.MeshStandardMaterial({ map: t, emissive: C('#ffffff'), emissiveMap: t, emissiveIntensity: 0.4 }), x, y, z, world);
    n.lookAt(R0.x, y, R0.z); out.neon.push(n);
  }
  return out;
}
