// Japan set pieces in PBR. Uses Poly Haven textures/models via lib.js.
import * as THREE from 'three';
import { mesh, box, std, pbr, rr, rnd, pick, srand, V3, C, canvasTex, JP, hipRoofGeo, gableRoofGeo, place, model } from './lib.js';

let M = null;
export async function propsInit() {
  M = {
    vermilion: std('#c8341c', { roughness: 0.55 }), black: std('#1c1a1a', { roughness: 0.6 }), white: std('#f2ede4', { roughness: 0.9 }),
    roof: await pbr('grey_roof_tiles', [1, 1], { roughness: 0.6 }), copper: await pbr('grey_roof_tiles', [1, 1], { color: '#7fae98', roughness: 0.55 }),
    cedar: await pbr('japanese_cedar_planks', [1, 1]), hinoki: await pbr('hinoki_planks', [1, 1]), stone: await pbr('japanese_stone_wall', [1, 1]),
    rock: await pbr('rock_wall_08', [1, 1]), concrete: await pbr('concrete_floor_02', [1, 1]), metal: std('#9aa0a6', { metalness: 0.7, roughness: 0.35 }),
    pole: std('#8c867c', { roughness: 0.85 }), wire: new THREE.LineBasicMaterial({ color: '#141414' }),
  };
  return M;
}
export const mats = () => M;

export function fuji(scene, x, y, z, s = 1, haze = '#a9c6e2', hazeAmt = 0.5) {
  const geo = new THREE.ConeGeometry(1150 * s, 300 * s, 96, 18, true);
  const pos = geo.attributes.position, cols = [], tmp = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const yy = pos.getY(i) / (300 * s) + 0.5, ang = Math.atan2(pos.getZ(i), pos.getX(i));
    const k = Math.pow(1 - yy, 2.2) * 0.55; pos.setX(i, pos.getX(i) * (1 + k)); pos.setZ(i, pos.getZ(i) * (1 + k));
    if (yy > 0.96) pos.setY(i, 0.46 * 300 * s);
    const line = 0.71 + 0.07 * Math.sin(ang * 9) + 0.05 * Math.sin(ang * 23) + 0.03 * Math.sin(ang * 51);
    const streak = yy > line - 0.12 && Math.sin(ang * 60) > 0.55;                       // snow gullies below the cap
    tmp.set(yy > line || streak ? '#f6f8fc' : '#5d6c8a'); if (yy <= line && !streak) tmp.lerp(C('#3e5a48'), Math.max(0, 0.35 - yy) * 2);
    tmp.lerp(C(haze), hazeAmt * (yy > line ? 0.35 : 1)); cols.push(tmp.r, tmp.g, tmp.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); geo.computeVertexNormals();
  const m = mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, fog: true }), x, y + 150 * s, z, scene); m.castShadow = false; return m;
}

export function pagoda(parent, x, y, z, s = 1) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); parent.add(g);
  let h = 0;
  box(6.6, 0.8, 6.6, M.stone, 0, 0.4, 0, g); h = 0.8;
  for (let i = 0; i < 5; i++) {
    const w = 5.2 - i * 0.7;
    box(w * 0.78, 2.1, w * 0.78, M.vermilion, 0, h + 1.05, 0, g);
    box(w * 0.6, 1.2, w * 0.8, M.white, 0, h + 1.2, 0, g);
    const r = mesh(hipRoofGeo(w * 1.55, w * 1.55, 0.9, 1.2), M.roof, 0, h + 2.1, 0, g);
    box(w * 1.55, 0.22, w * 1.55, M.black, 0, h + 2.05, 0, g);
    h += 2.9;
  }
  const finial = mesh(new THREE.CylinderGeometry(0.09, 0.16, 4.5, 8), std('#b08a40', { metalness: 0.8, roughness: 0.35 }), 0, h + 2.2, 0, g);
  for (let i = 0; i < 6; i++) { const ring = mesh(new THREE.TorusGeometry(0.28, 0.05, 6, 12), finial.material, 0, h + 1 + i * 0.4, 0, g); ring.rotation.x = Math.PI / 2; }
  return g;
}

export function torii(parent, x, y, z, s = 1) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); parent.add(g);
  for (const sx of [-2.2, 2.2]) { mesh(new THREE.CylinderGeometry(0.32, 0.38, 8, 16), M.vermilion, sx, 4, 0, g); mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.7, 16), M.black, sx, 0.35, 0, g); }
  box(5.8, 0.45, 0.5, M.vermilion, 0, 6.6, 0, g);
  const kasa = new THREE.Shape(); kasa.moveTo(-4.1, 0.25); kasa.quadraticCurveTo(0, -0.15, 4.1, 0.25); kasa.lineTo(4.1, 0.7); kasa.quadraticCurveTo(0, 0.35, -4.1, 0.7); kasa.closePath();
  const kg = new THREE.ExtrudeGeometry(kasa, { depth: 0.9, bevelEnabled: false }); kg.translate(0, 0, -0.45);
  mesh(kg, M.vermilion, 0, 7.55, 0, g); const top = mesh(kg, M.black, 0, 7.95, 0, g); top.scale.set(1.03, 0.6, 1.05);
  box(0.5, 1.2, 0.42, M.vermilion, 0, 7.25, 0, g);
  return g;
}

export function tokyoTower(parent, x, y, z, s = 1, glow = 0.8) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); parent.add(g);
  const o = std('#ea5a2a', { emissive: C('#ff6a24'), emissiveIntensity: glow, roughness: 0.5 }), w = std('#f4efe8', { emissive: C('#ffd6a0'), emissiveIntensity: glow * 0.6 });
  for (let i = 0; i < 12; i++) {
    const t0 = i / 12, t1 = (i + 1) / 12, r0 = 32 * Math.pow(1 - t0, 2.3) + 2, r1 = 32 * Math.pow(1 - t1, 2.3) + 2;
    const seg = mesh(new THREE.CylinderGeometry(r1, r0, 333 * 0.62 / 12, 4, 3, true), (i % 2 ? w : o).clone(), 0, (t0 + 0.5 / 12) * 333 * 0.62, 0, g);
    seg.rotation.y = Math.PI / 4; seg.material.wireframe = true;
    const solid = mesh(new THREE.CylinderGeometry(r1 * 0.35, r0 * 0.35, 333 * 0.62 / 12, 4, 1), i % 2 ? w : o, 0, seg.position.y, 0, g); solid.rotation.y = Math.PI / 4;
  }
  box(15, 7, 15, w, 0, 126, 0, g); box(9, 4, 9, w, 0, 172, 0, g); mesh(new THREE.CylinderGeometry(0.7, 1.6, 120, 8), o, 0, 262, 0, g);
  return g;
}

export function skytree(parent, x, y, z, s = 1) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); parent.add(g);
  const steel = std('#e8eef3', { metalness: 0.4, roughness: 0.4 });
  mesh(new THREE.CylinderGeometry(10, 36, 600, 3), steel, 0, 300, 0, g);
  const lat = mesh(new THREE.CylinderGeometry(10.5, 37, 600, 12, 40, true), std('#b6c0ca', { wireframe: true }), 0, 300, 0, g);
  mesh(new THREE.CylinderGeometry(24, 22, 24, 32), std('#d6e0e8', { metalness: 0.5, roughness: 0.2 }), 0, 350, 0, g);
  mesh(new THREE.CylinderGeometry(15, 14, 16, 32), std('#d6e0e8', { metalness: 0.5, roughness: 0.2 }), 0, 450, 0, g);
  mesh(new THREE.CylinderGeometry(2, 5, 130, 8), steel, 0, 665, 0, g);
  return g;
}

export async function sakura(parent, x, y, z, s = 1, which = 'island_tree_02', col = '#f7b9cc') {
  const t = await place(parent, which, x, y, z, s, rr(0, 6.28));
  t.traverse((o) => { if (o.isMesh && /leaves/.test(o.material.name)) { o.material = o.material.clone(); o.material.color.set(col); o.material.emissive = C('#5a2030'); o.material.emissiveIntensity = 0.08; } });
  return t;
}

export function utilityPole(parent, x, y, z, h = 10) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  mesh(new THREE.CylinderGeometry(0.14, 0.2, h, 12), M.pole, 0, h / 2, 0, g);
  for (const [yy, w] of [[h - 0.4, 1.9], [h - 1.3, 1.4]]) { box(w, 0.1, 0.1, M.black, 0, yy, 0, g);
    for (const sx of [-w / 2 + 0.1, 0, w / 2 - 0.1]) mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.16, 8), std('#e0ddd4', { roughness: 0.3 }), sx, yy + 0.12, 0, g); }
  mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.85, 14), M.metal, 0.44, h - 2.6, 0, g);
  box(0.42, 0.9, 0.05, std('#e8e0b0'), 0, 2.4, 0.2, g);
  for (let k = 0; k < 6; k++) box(0.18, 0.03, 0.03, M.metal, (k % 2 ? 0.12 : -0.12), 2.2 + k * 0.5, 0, g);
  return [V3(x - 0.85, y + h - 0.3, z), V3(x, y + h - 0.3, z), V3(x + 0.85, y + h - 0.3, z), V3(x - 0.6, y + h - 1.2, z), V3(x + 0.6, y + h - 1.2, z), V3(x + 0.44, y + h - 2.25, z)];
}
export function sagWire(parent, a, b, sag = 0.6) {
  const pts = []; for (let i = 0; i <= 16; i++) { const t = i / 16; const p = a.clone().lerp(b, t); p.y -= sag * 4 * t * (1 - t); pts.push(p); }
  const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.012, 3, false), std('#151515', { roughness: 0.5 })); parent.add(tube); return tube;
}
export function wireRun(parent, poles, sag = 0.7) { for (let i = 0; i < poles.length - 1; i++) for (let k = 0; k < poles[i].length; k++) sagWire(parent, poles[i][k], poles[i + 1][k], sag * rr(0.7, 1.3)); }

let VEND = null;
export function vending(parent, x, y, z, ry = 0) {
  if (!VEND) VEND = canvasTex(256, 512, (g, w, h) => {
    g.fillStyle = '#f2f5f8'; g.fillRect(0, 0, w, h); g.fillStyle = '#d6332a'; g.fillRect(0, 0, w, 40); g.fillStyle = '#fff'; g.font = `bold 26px ${JP}`; g.fillText('つめた〜い', 16, 30);
    for (let r = 0; r < 4; r++) for (let k = 0; k < 6; k++) {
      const x0 = 12 + k * 39, y0 = 54 + r * 70; g.fillStyle = '#fffaf0'; g.fillRect(x0, y0, 33, 60);
      const c = pick(['#d82020', '#2a6ad8', '#f0c020', '#30a050', '#e07020', '#8a3ad0', '#1a1a1a', '#e8e8e8']);
      const gr = g.createLinearGradient(x0, 0, x0 + 33, 0); gr.addColorStop(0, c); gr.addColorStop(0.5, '#ffffff'); gr.addColorStop(1, c); g.fillStyle = gr; g.fillRect(x0 + 8, y0 + 6, 17, 42);
      g.fillStyle = r < 2 ? '#2a5ad0' : '#d03030'; g.fillRect(x0 + 6, y0 + 52, 21, 5); }
    g.fillStyle = '#20242a'; g.fillRect(16, 400, 140, 60); g.fillStyle = '#3a3e46'; g.fillRect(180, 392, 60, 30); g.fillStyle = '#9a9ea6'; g.fillRect(24, 470, 210, 30);
  });
  const body = std('#f4f6f8', { roughness: 0.4 });
  const face = new THREE.MeshStandardMaterial({ map: VEND, emissive: C('#ffffff'), emissiveMap: VEND, emissiveIntensity: 0.6, roughness: 0.25 });
  const m = mesh(new THREE.BoxGeometry(1.0, 1.85, 0.75), [body, body, body, body, face, body], x, y + 0.925, z, parent); m.rotation.y = ry; return m;
}

export function sign(text, bg, fg, w = 512, h = 128, size = 72) {
  return canvasTex(w, h, (g) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.font = `bold ${size}px ${JP}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 4); });
}

export function stoneLantern(parent, x, y, z, s = 1) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); parent.add(g);
  const st = M.rock;
  mesh(new THREE.CylinderGeometry(0.5, 0.6, 0.3, 6), st, 0, 0.15, 0, g); mesh(new THREE.CylinderGeometry(0.15, 0.2, 1.1, 10), st, 0, 0.85, 0, g);
  mesh(new THREE.CylinderGeometry(0.42, 0.32, 0.22, 6), st, 0, 1.5, 0, g); box(0.52, 0.46, 0.52, st, 0, 1.84, 0, g);
  box(0.3, 0.24, 0.54, std('#ffd890', { emissive: C('#ffb040'), emissiveIntensity: 1.2 }), 0, 1.84, 0, g);
  mesh(new THREE.ConeGeometry(0.66, 0.46, 6), st, 0, 2.3, 0, g); mesh(new THREE.SphereGeometry(0.1, 10, 8), st, 0, 2.6, 0, g);
  return g;
}

export function chochinString(parent, x0, x1, y, z, sag, every = 1.3) {
  const pts = []; for (let x = x0; x <= x1 + 0.01; x += every) { const u = (x - x0) / (x1 - x0); pts.push(V3(x, y - sag * 4 * u * (1 - u), z)); }
  for (let i = 0; i < pts.length - 1; i++) sagWire(parent, pts[i], pts[i + 1], 0.05);
  const red = std('#e8382a', { emissive: C('#ff4a20'), emissiveIntensity: 1.4, roughness: 0.6 }), white = std('#f6eedc', { emissive: C('#ffd890'), emissiveIntensity: 1.2, roughness: 0.6 });
  const lanterns = [];
  pts.forEach((p, i) => { const l = mesh(new THREE.SphereGeometry(0.22, 16, 12), i % 2 ? red : white, p.x, p.y - 0.36, p.z, parent); l.scale.y = 1.35;
    for (const dy of [-0.3, 0.3]) { const cap = mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.05, 12), M.black, 0, dy, 0, l); cap.scale.y = 1 / 1.35; }
    lanterns.push(l); });
  return lanterns;
}

export function nobori(parent, x, y, z, text, col) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  mesh(new THREE.CylinderGeometry(0.03, 0.03, 4.2, 8), M.black, 0, 2.1, 0, g);
  const t = canvasTex(128, 640, (c, w, h) => { c.fillStyle = col; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.fillRect(10, 0, w - 20, h);
    c.fillStyle = col; c.font = `bold 84px ${JP}`; c.textAlign = 'center'; [...text].forEach((ch, i) => c.fillText(ch, w / 2, 110 + i * 120)); });
  const b = mesh(new THREE.PlaneGeometry(0.62, 3.1, 1, 8), new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: 0.9 }), 0.34, 2.4, 0, g);
  return b;
}

export function yatai(parent, x, y, z, text, col, ry = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; parent.add(g);
  box(3, 1.0, 1.3, M.cedar, 0, 0.5, 0, g);
  for (const [px, pz] of [[-1.45, -0.6], [1.45, -0.6], [-1.45, 0.6], [1.45, 0.6]]) box(0.09, 2.6, 0.09, M.cedar, px, 1.3, pz, g);
  const stripe = canvasTex(128, 64, (c, w, h) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? col : '#f6f2ea'; c.fillRect(i * 16, 0, 16, h); } c.fillStyle = 'rgba(0,0,0,0.15)'; c.fillRect(0, h - 8, w, 8); });
  const aw = mesh(new THREE.PlaneGeometry(3.4, 1.9), new THREE.MeshStandardMaterial({ map: stripe, side: THREE.DoubleSide, roughness: 0.9 }), 0, 2.6, 0.15, g); aw.rotation.x = -Math.PI / 2 + 0.28;
  const sg = sign(text, '#fbf6ea', col, 512, 128, text.length > 4 ? 64 : 80);
  mesh(new THREE.PlaneGeometry(2.4, 0.6), new THREE.MeshStandardMaterial({ map: sg, emissive: C('#ffffff'), emissiveMap: sg, emissiveIntensity: 0.35 }), 0, 2.15, 0.68, g);
  for (let i = 0; i < 6; i++) box(0.22, 0.14, 0.22, std(pick(['#f0c040', '#e06030', '#f4f4f4', '#d04060', '#40a0e0'])), -1.2 + i * 0.48, 1.07, 0.2, g);
  const lan = mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.42, 14), std('#e8382a', { emissive: C('#ff4a20'), emissiveIntensity: 1.3 }), 1.3, 2.0, 0.72, g);
  return g;
}

export function bicycle(parent, x, y, z, ry = 0, col = '#c83a2a') {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; parent.add(g);
  const tire = std('#161616', { roughness: 0.9 }), fr = std(col, { metalness: 0.5, roughness: 0.35 }), chrome = std('#d0d4d8', { metalness: 0.9, roughness: 0.2 });
  for (const zz of [-0.52, 0.52]) { const w = mesh(new THREE.TorusGeometry(0.33, 0.035, 8, 24), tire, 0, 0.36, zz, g); w.rotation.y = Math.PI / 2;
    for (let k = 0; k < 8; k++) { const sp = mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.64, 3), chrome, 0, 0.36, zz, g); sp.rotation.x = k * Math.PI / 8; } }
  const bar = (a, b, m = fr, r = 0.022) => { const v = b.clone().sub(a); const s = mesh(new THREE.CylinderGeometry(r, r, v.length(), 8), m, 0, 0, 0, g); s.position.copy(a).add(b).multiplyScalar(0.5); s.quaternion.setFromUnitVectors(V3(0, 1, 0), v.normalize()); };
  bar(V3(0, 0.36, -0.52), V3(0, 0.78, -0.12)); bar(V3(0, 0.78, -0.12), V3(0, 0.82, 0.42)); bar(V3(0, 0.36, 0.52), V3(0, 0.98, 0.44)); bar(V3(0, 0.36, -0.05), V3(0, 0.78, -0.12)); bar(V3(0, 0.36, -0.05), V3(0, 0.82, 0.42));
  box(0.15, 0.05, 0.25, tire, 0, 0.84, -0.14, g); bar(V3(-0.28, 1.02, 0.44), V3(0.28, 1.02, 0.44), chrome, 0.015);
  box(0.34, 0.22, 0.28, std('#9aa0a6', { wireframe: true }), 0, 0.92, 0.62, g);
  return g;
}

export function deer(parent, x, y, z, ry = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; parent.add(g);
  const fur = std('#9a6a40', { roughness: 0.95 }), belly = std('#efe2cc', { roughness: 0.95 });
  const body = mesh(new THREE.CapsuleGeometry(0.2, 0.7, 6, 12), fur, 0, 0.78, 0, g); body.rotation.x = Math.PI / 2;
  const neck = new THREE.Group(); neck.position.set(0, 0.9, 0.42); g.add(neck);
  const nk = mesh(new THREE.CapsuleGeometry(0.08, 0.38, 4, 8), fur, 0, 0.2, 0.06, neck); nk.rotation.x = 0.5;
  const head = mesh(new THREE.CapsuleGeometry(0.085, 0.22, 4, 8), fur, 0, 0.42, 0.2, neck); head.rotation.x = 1.3;
  for (const sx of [-0.07, 0.07]) { const e = mesh(new THREE.ConeGeometry(0.04, 0.14, 6), fur, sx * 1.4, 0.5, 0.12, neck); e.rotation.z = sx * 8; }
  for (const [lx, lz] of [[-0.11, 0.38], [0.11, 0.38], [-0.11, -0.38], [0.11, -0.38]]) mesh(new THREE.CapsuleGeometry(0.035, 0.55, 4, 6), fur, lx, 0.32, lz, g);
  mesh(new THREE.SphereGeometry(0.12, 10, 8), belly, 0, 0.8, -0.5, g);
  for (let i = 0; i < 8; i++) mesh(new THREE.SphereGeometry(0.025, 6, 4), belly, rr(-0.18, 0.18) > 0 ? 0.19 : -0.19, rr(0.75, 0.92), rr(-0.3, 0.3), g);
  return { g, neck };
}

export function shinkansen(parent) {
  const g = new THREE.Group(); parent.add(g);
  const side = canvasTex(512, 64, (c, w, h) => { c.fillStyle = '#f6f8fa'; c.fillRect(0, 0, w, h); c.fillStyle = '#1d3e9e'; c.fillRect(0, h * 0.7, w, h * 0.1); c.fillRect(0, h * 0.84, w, h * 0.04);
    for (let x = 10; x < w; x += 24) { c.fillStyle = '#1e2a36'; c.fillRect(x, h * 0.34, 16, h * 0.2); } c.fillStyle = '#c8ccd0'; c.fillRect(0, 0, w, 3); });
  const white = std('#f4f6f8', { roughness: 0.25, metalness: 0.1 }), sideM = new THREE.MeshStandardMaterial({ map: side, roughness: 0.25 });
  for (let i = 0; i < 7; i++) { const x = -i * 25.5; mesh(new THREE.BoxGeometry(25, 3.6, 3.4), [white, white, white, white, sideM, sideM], x, 10.2, 0, g);
    box(1.4, 0.5, 1.2, std('#3a3a40'), x + 6, 12.25, 0, g); box(0.6, 0.06, 2.6, M.metal, x + 6, 13.2, 0, g); }
  const nose = mesh(new THREE.SphereGeometry(1.8, 32, 20), white, 12.5, 10.2, 0, g); nose.scale.set(6.8, 1.0, 0.95);
  const stripe = mesh(new THREE.SphereGeometry(1.815, 32, 20, 0, Math.PI * 2, Math.PI * 0.62, Math.PI * 0.07), std('#1d3e9e', { roughness: 0.3 }), 12.5, 10.2, 0, g); stripe.scale.set(6.8, 1.0, 0.95);
  const cab = mesh(new THREE.SphereGeometry(1.0, 24, 12), std('#111820', { roughness: 0.05, metalness: 0.6 }), 15.5, 11.2, 0, g); cab.scale.set(2.5, 0.5, 1.2);
  for (const zz of [-0.9, 0.9]) mesh(new THREE.SphereGeometry(0.16, 10, 8), std('#ffffff', { emissive: C('#fff4d0'), emissiveIntensity: 2 }), 22.5, 10.0, zz * 0.55, g);
  return g;
}
