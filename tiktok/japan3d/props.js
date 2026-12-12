// Japanese set dressing: houses, apartments, shops, street props, festival props, outfit extras.
function stdMat(o) { return new THREE.MeshLambertMaterial(o); }
const MAT = {};
function M(key, make) { return MAT[key] || (MAT[key] = make()); }

// hip roof (yosemune): ridge along x, four sloped faces; planar UVs for the tile texture
function hipRoofGeo(w, d, h) {
  const r = Math.max(0.01, (w - d) / 2);
  const A = [-w / 2, 0, -d / 2], B = [w / 2, 0, -d / 2], Cc = [w / 2, 0, d / 2], D = [-w / 2, 0, d / 2], R1 = [-r, h, 0], R2 = [r, h, 0];
  const tris = [D, Cc, R2, D, R2, R1, B, A, R1, B, R1, R2, A, D, R1, Cc, B, R2];
  const pos = [], uv = [];
  for (const p of tris) { pos.push(...p); uv.push(p[0] / 3, (p[2] + p[1]) / 3); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals(); return g;
}
function gableRoofGeo(w, d, h) {
  const A = [-w / 2, 0, -d / 2], B = [w / 2, 0, -d / 2], Cc = [w / 2, 0, d / 2], D = [-w / 2, 0, d / 2], R1 = [-w / 2, h, 0], R2 = [w / 2, h, 0];
  const tris = [D, Cc, R2, D, R2, R1, B, A, R1, B, R1, R2, A, D, R1, Cc, B, R2];
  const pos = [], uv = []; for (const p of tris) { pos.push(...p); uv.push(p[0] / 3, (p[2] + p[1]) / 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals(); return g;
}

const ROOF_COLS = ['#3e4a62', '#4a5468', '#5a3c32', '#38404c', '#6a6e72', '#2e5a6a', '#7a4636'];
const WALL_COLS = ['#efe6d4', '#e6e0d4', '#f2ead8', '#d8dce0', '#e8dcc4', '#cdd6cc', '#f0e2d0', '#d6cab4'];

function jpHouse(parent, x, y, z, o = {}) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = o.ry || 0; parent.add(g);
  const w = o.w || rr(6, 9), d = o.d || rr(5.5, 7.5), fl = o.floors || 2, H = fl * 2.8;
  const v = o.variant ?? Math.floor(rnd() * 6);
  const wt = wallTex('h' + v + (o.lit ? 'L' : ''), { base: WALL_COLS[v % WALL_COLS.length], floors: fl, cols: 2, balcony: v % 2 === 0, ac: true, door: true, siding: v % 3 === 0, lit: o.lit || 0 });
  const wm = M('hw' + v + (o.lit ? 'L' : ''), () => stdMat({ map: wt }));
  box(w, H, d, wm, 0, H / 2, 0, g);
  const rc = o.roof || ROOF_COLS[v % ROOF_COLS.length];
  const rm = M('rf' + rc, () => stdMat({ map: TEX.roofTiles(rc, 'h', [1, 1]) }));
  const roof = mesh(hipRoofGeo(w + 1.4, d + 1.4, 1.9), rm, 0, H, 0, g);
  box(w + 1.4, 0.18, d + 1.4, M('eave', () => stdMat({ color: '#3a3430' })), 0, H - 0.02, 0, g);
  if (fl === 2) { const sk = mesh(hipRoofGeo(w + 1.0, d + 1.0, 0.35), rm, 0, 2.75, 0, g); sk.scale.set(1, 1, 1); box(w + 0.02, 0.12, d + 0.02, M('band', () => stdMat({ color: '#8a8070' })), 0, 2.75, 0, g); }
  if (o.balcony ?? rnd() < 0.5) {
    box(w * 0.6, 0.12, 1.0, M('balc', () => stdMat({ color: '#9a9690' })), 0, 3.0, d / 2 + 0.5, g);
    box(w * 0.6, 0.9, 0.05, M('rail', () => stdMat({ color: '#5a5a60', transparent: true, opacity: 0.85 })), 0, 3.5, d / 2 + 1.0, g);
    for (let i = 0; i < 4; i++) { const l = box(rr(0.4, 0.7), rr(0.5, 0.8), 0.03, M('ld' + i, () => stdMat({ color: ['#f4f4f8', '#6a8ad0', '#e05a5a', '#f0d060'][i], side: THREE.DoubleSide })), -w * 0.25 + i * w * 0.17, 4.1, d / 2 + 0.75, g); }
    box(w * 0.62, 0.04, 0.04, M('pole', () => stdMat({ color: '#c8c8cc' })), 0, 4.45, d / 2 + 0.75, g);
  }
  box(0.8, 0.6, 0.32, M('acu', () => stdMat({ color: '#e2e2de' })), w / 2 - 0.7, 0.3, d / 2 + 0.2, g);
  if (o.fence !== false && rnd() < 0.6) {
    const bm = M('block', () => stdMat({ map: TEX.concrete([2, 0.5]) }));
    box(w * 0.4, 1.2, 0.18, bm, -w * 0.3, 0.6, d / 2 + 1.6, g); box(w * 0.4, 1.2, 0.18, bm, w * 0.3, 0.6, d / 2 + 1.6, g);
  }
  if (rnd() < 0.5) plantPot(g, -w / 2 + 0.5, 0, d / 2 + 0.6);
  return g;
}

function apartment(parent, x, y, z, o = {}) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = o.ry || 0; parent.add(g);
  const fl = o.floors || 5, w = o.w || 12, d = o.d || 9, H = fl * 3;
  const v = o.variant ?? Math.floor(rnd() * 4);
  const wt = wallTex('apt' + v + (o.lit ? 'L' : ''), { base: ['#e6e0d6', '#d6d8dc', '#eadcc8', '#c8ccc8'][v], floors: fl, cols: 3, balcony: true, ac: true, lit: o.lit || 0 });
  box(w, H, d, M('aw' + v + (o.lit ? 'L' : ''), () => stdMat({ map: wt })), 0, H / 2, 0, g);
  box(w + 0.3, 0.5, d + 0.3, M('parapet', () => stdMat({ color: '#9a948c' })), 0, H + 0.25, 0, g);
  mesh(new THREE.CylinderGeometry(1.0, 1.0, 1.8, 12), M('tank', () => stdMat({ color: '#7a9ab0' })), w * 0.25, H + 1.4, 0, g);
  return g;
}

function shop(parent, x, y, z, o = {}) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = o.ry || 0; parent.add(g);
  const w = o.w || 6, d = o.d || 6, H = 5.6;
  const st = shopTex(o.sign, o.sign, o.col || '#c0302a');
  const wall = M('shopwall', () => stdMat({ map: wallTex('shopside', { base: '#e0d4c0', floors: 2, cols: 1 }) }));
  const front = stdMat({ map: st, emissive: C('#ffffff'), emissiveMap: st, emissiveIntensity: o.glow || 0.15 });
  mesh(new THREE.BoxGeometry(w, H, d), [wall, wall, wall, wall, front, wall], 0, H / 2, 0, g);
  const rc = o.roof || '#3e4a62';
  mesh(hipRoofGeo(w + 1, d + 1, 1.5), M('rf' + rc, () => stdMat({ map: TEX.roofTiles(rc, 'h', [1, 1]) })), 0, H, 0, g);
  const aw = box(w, 0.1, 1.2, stdMat({ color: o.col || '#c0302a' }), 0, 2.6, d / 2 + 0.55, g); aw.rotation.x = 0.25;
  const lan = mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.5, 10), stdMat({ color: '#e83a2a', emissive: C('#ff4020'), emissiveIntensity: 0.6 }), w / 2 - 0.4, 2.3, d / 2 + 0.6, g);
  return g;
}

function vendingMachine(parent, x, y, z, ry = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; parent.add(g);
  const vt = vendingTex();
  const body = M('vbody', () => stdMat({ color: '#f2f4f6' }));
  const face = M('vface', () => stdMat({ map: vt, emissive: C('#ffffff'), emissiveMap: vt, emissiveIntensity: 0.55 }));
  mesh(new THREE.BoxGeometry(1.0, 1.85, 0.75), [body, body, body, body, face, body], 0, 0.925, 0, g);
  return g;
}

function sagWire(parent, a, b, sag = 0.6, col = '#1a1a1a') {
  const pts = []; for (let i = 0; i <= 12; i++) { const t = i / 12; const p = a.clone().lerp(b, t); p.y -= sag * 4 * t * (1 - t); pts.push(p); }
  const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), M('wire' + col, () => new THREE.LineBasicMaterial({ color: col }))); parent.add(l); return l;
}

function utilityPole(parent, x, y, z, h = 10) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  const conc = M('polec', () => stdMat({ color: '#8e887c' }));
  mesh(new THREE.CylinderGeometry(0.13, 0.19, h, 8), conc, 0, h / 2, 0, g);
  for (const [yy, w] of [[h - 0.4, 1.8], [h - 1.3, 1.4]]) { box(w, 0.1, 0.1, M('arm', () => stdMat({ color: '#4a4640' })), 0, yy, 0, g);
    for (const sx of [-w / 2 + 0.1, 0, w / 2 - 0.1]) mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.16, 6), M('ins', () => stdMat({ color: '#d8d8d0' })), sx, yy + 0.12, 0, g); }
  mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.8, 10), M('trans', () => stdMat({ color: '#9aa0a4' })), 0.42, h - 2.6, 0, g);
  box(0.5, 0.9, 0.06, M('polesign', () => stdMat({ color: '#e8e0b0' })), 0, 2.4, 0.18, g);   // address plate
  return [V3(x - 0.8, y + h - 0.3, z), V3(x, y + h - 0.3, z), V3(x + 0.8, y + h - 0.3, z), V3(x - 0.6, y + h - 1.2, z), V3(x + 0.6, y + h - 1.2, z), V3(x + 0.42, y + h - 2.3, z)];
}

function trafficMirror(parent, x, y, z, ry = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; parent.add(g);
  const or = M('orange', () => stdMat({ color: '#f07a20' }));
  mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.2, 6), or, 0, 1.6, 0, g);
  const m = mesh(new THREE.CircleGeometry(0.42, 16), M('mirror', () => stdMat({ color: '#c8d8e8', emissive: C('#8aa0b8'), emissiveIntensity: 0.4 })), 0, 3.2, 0.06, g);
  mesh(new THREE.TorusGeometry(0.44, 0.05, 6, 16), or, 0, 3.2, 0.06, g);
  return g;
}

function bicycle(parent, x, y, z, ry = 0, col = '#c83a2a') {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; parent.add(g);
  const tire = M('tire', () => stdMat({ color: '#1a1a1a' })), fr = stdMat({ color: col });
  for (const zz of [-0.5, 0.5]) { const w = mesh(new THREE.TorusGeometry(0.33, 0.035, 6, 16), tire, 0, 0.35, zz, g); w.rotation.y = Math.PI / 2; }
  const bar = (a, b) => { const v = b.clone().sub(a); const m = mesh(new THREE.CylinderGeometry(0.022, 0.022, v.length(), 5), fr, 0, 0, 0, g);
    m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(V3(0, 1, 0), v.normalize()); };
  bar(V3(0, 0.35, -0.5), V3(0, 0.75, -0.1)); bar(V3(0, 0.75, -0.1), V3(0, 0.8, 0.4)); bar(V3(0, 0.35, 0.5), V3(0, 0.95, 0.42)); bar(V3(0, 0.35, -0.05), V3(0, 0.75, -0.1)); bar(V3(0, 0.35, -0.05), V3(0, 0.8, 0.4));
  box(0.14, 0.05, 0.24, tire, 0, 0.82, -0.12, g); box(0.5, 0.03, 0.03, M('hbar', () => stdMat({ color: '#b8b8c0' })), 0, 1.0, 0.42, g);
  box(0.32, 0.22, 0.26, M('basket', () => stdMat({ color: '#9a9aa0', wireframe: true })), 0, 0.92, 0.6, g);
  return g;
}

function plantPot(parent, x, y, z, s = 1) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); parent.add(g);
  mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.35, 8), M('pot', () => stdMat({ color: pick(['#a85a3a', '#6a6a70', '#3a5a8a']) })), 0, 0.17, 0, g);
  const lf = M('leaf' + (rnd() < 0.5 ? 'a' : 'b'), () => stdMat({ color: pick(['#3e7a30', '#4e8a38', '#2e6428']) }));
  for (let i = 0; i < 4; i++) mesh(new THREE.IcosahedronGeometry(rr(0.16, 0.26), 0), lf, rr(-0.12, 0.12), rr(0.4, 0.65), rr(-0.12, 0.12), g);
  return g;
}

function bush(parent, x, y, z, s = 1, col) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); parent.add(g);
  const m = M('bush' + (col || ''), () => stdMat({ color: col || '#3a6a2c' }));
  for (let i = 0; i < 5; i++) mesh(new THREE.IcosahedronGeometry(rr(0.4, 0.7), 0), m, rr(-0.6, 0.6), rr(0.3, 0.7), rr(-0.6, 0.6), g);
  return g;
}

function leafyTree(parent, x, y, z, s = 1, col) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); parent.add(g);
  mesh(new THREE.CylinderGeometry(0.18, 0.3, 3.2, 6), M('trunk', () => stdMat({ color: '#4e3a2c' })), 0, 1.6, 0, g);
  const cs = col ? [col] : ['#3e6e2c', '#4a7e34', '#2e5e26', '#5a8a3a'];
  for (let i = 0; i < 8; i++) mesh(new THREE.IcosahedronGeometry(rr(1.0, 1.6), 1), M('lt' + i % cs.length + cs[0], () => stdMat({ color: cs[i % cs.length], flatShading: true })), rr(-1.4, 1.4), rr(3.2, 5.0), rr(-1.4, 1.4), g);
  return g;
}

function stoneLantern(parent, x, y, z, s = 1) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); parent.add(g);
  const st = M('stone', () => stdMat({ map: TEX.concrete([0.5, 0.5]), color: '#b8b0a0' }));
  mesh(new THREE.CylinderGeometry(0.45, 0.55, 0.3, 6), st, 0, 0.15, 0, g);
  mesh(new THREE.CylinderGeometry(0.14, 0.18, 1.1, 8), st, 0, 0.85, 0, g);
  mesh(new THREE.CylinderGeometry(0.4, 0.3, 0.2, 6), st, 0, 1.5, 0, g);
  box(0.5, 0.45, 0.5, st, 0, 1.82, 0, g); box(0.3, 0.25, 0.52, M('lanternlight', () => stdMat({ color: '#ffd890', emissive: C('#ffb040'), emissiveIntensity: 0.5 })), 0, 1.82, 0, g);
  mesh(new THREE.ConeGeometry(0.62, 0.45, 6), st, 0, 2.27, 0, g);
  mesh(new THREE.SphereGeometry(0.09, 8, 6), st, 0, 2.55, 0, g);
  return g;
}

function nobori(parent, x, y, z, text, col, key) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  mesh(new THREE.CylinderGeometry(0.03, 0.03, 4, 5), M('nobpole', () => stdMat({ color: '#2a2a2a' })), 0, 2, 0, g);
  const t = bannerTex(text, col, key);
  const b = mesh(new THREE.PlaneGeometry(0.6, 3.0), stdMat({ map: t, side: THREE.DoubleSide }), 0.32, 2.3, 0, g);
  return { g, b };
}

function stripeTex(c1, c2) { return T('stripe' + c1 + c2, 64, (g, w, h) => { for (let x = 0; x < w; x += 16) { g.fillStyle = (x / 16) % 2 ? c1 : c2; g.fillRect(x, 0, 16, h); } }); }

function yatai(parent, x, y, z, sign, col, ry = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; parent.add(g);
  const wd = M('wd', () => stdMat({ map: TEX.wood([1, 1]) }));
  box(3, 1.0, 1.3, wd, 0, 0.5, 0, g);
  for (const [px, pz] of [[-1.45, -0.6], [1.45, -0.6], [-1.45, 0.6], [1.45, 0.6]]) box(0.08, 2.5, 0.08, wd, px, 1.25, pz, g);
  const aw = mesh(new THREE.PlaneGeometry(3.4, 1.8), stdMat({ map: stripeTex(col, '#f4f0e8'), side: THREE.DoubleSide }), 0, 2.55, 0.15, g); aw.rotation.x = -Math.PI / 2 + 0.25;
  const sg = T('sign' + sign, 128, (c, w, h) => { c.fillStyle = '#f8f4e8'; c.fillRect(0, 0, w, h); c.fillStyle = col; c.font = `bold 34px ${JP_FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(sign, w / 2, h / 2); });
  const sp = mesh(new THREE.PlaneGeometry(2.4, 0.6), stdMat({ map: sg, emissive: C('#ffffff'), emissiveMap: sg, emissiveIntensity: 0.25 }), 0, 2.1, 0.68, g);
  for (let i = 0; i < 5; i++) box(0.22, 0.14, 0.22, stdMat({ color: pick(['#f0c040', '#e06030', '#f4f4f4', '#d04060']) }), -1.1 + i * 0.55, 1.07, 0.2, g);
  mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.38, 10), M('chochin', () => stdMat({ color: '#e83a2a', emissive: C('#ff5020'), emissiveIntensity: 0.6 })), 1.3, 2.0, 0.7, g);
  return g;
}

// outfit extras on top of the base rig
function dress(rig, o = {}) {
  if (o.yukata) {
    const tex = T('yuk' + o.yukata, 64, (g, w, h) => { g.fillStyle = o.yukata; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 26; i++) { g.fillStyle = pick(['#ffffff', '#f8d0e0', '#ffe080']); const x = rr(0, w), y = rr(0, h); for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + Math.cos(k * 1.26) * 3, y + Math.sin(k * 1.26) * 3, 2, 0, 7); g.fill(); } } });
    const robe = mesh(new THREE.CylinderGeometry(0.17, 0.22, 0.92, 10), stdMat({ map: tex }), 0, -0.42, 0, rig.hips); robe.scale.z = 0.75;
    const top = mesh(new THREE.CylinderGeometry(0.195, 0.16, 0.52, 10), stdMat({ map: tex }), 0, 0.3, 0, rig.torso); top.scale.z = 0.66;
    const obi = mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.12, 10), stdMat({ color: o.obi || '#e8c040' }), 0, 0.12, 0, rig.torso); obi.scale.z = 0.7;
    if (o.bow) box(0.22, 0.14, 0.08, stdMat({ color: o.obi || '#e8c040' }), 0, 0.14, -0.14, rig.torso);
    rig.ll.top.visible = rig.rl.top.visible = true;
  }
  if (o.sailor) {
    box(0.3, 0.16, 0.06, stdMat({ color: '#1e2a5a' }), 0, 0.52, -0.1, rig.torso);
    box(0.08, 0.06, 0.04, stdMat({ color: '#d02a2a' }), 0, 0.46, 0.13, rig.torso);
    const sk = mesh(new THREE.CylinderGeometry(0.17, 0.28, 0.42, 12), stdMat({ color: '#1e2a5a' }), 0, -0.18, 0, rig.hips); sk.scale.z = 0.8;
  }
  if (o.hairLong) { box(0.22, 0.32, 0.06, stdMat({ color: o.hair || '#1a1414' }), 0, -0.1, -0.11, rig.head); }
  if (o.pony) { mesh(new THREE.SphereGeometry(0.06, 8, 6), stdMat({ color: o.hair || '#1a1414' }), 0, 0.02, -0.15, rig.head); box(0.06, 0.2, 0.05, stdMat({ color: o.hair || '#1a1414' }), 0, -0.1, -0.16, rig.head); }
  if (o.bun) mesh(new THREE.SphereGeometry(0.065, 8, 6), stdMat({ color: o.hair || '#1a1414' }), 0, 0.15, -0.06, rig.head);
  if (o.backpack) { const b = box(0.28, 0.34, 0.14, stdMat({ color: o.backpack }), 0, 0.33, -0.18, rig.torso); }
  if (o.stripe) box(0.39, 0.06, 0.25, stdMat({ color: o.stripe }), 0, 0.36, 0, rig.torso);
  return rig;
}

// random townsperson with a believable outfit
function townsperson(parent, kind = 'casual', extra = {}) {
  const skin = pick(['#e8bc98', '#e0b08a', '#f0c8a8', '#d8a880']);
  const hair = pick(['#141010', '#241a16', '#3a2a20', '#1e1612', '#5a3a24']);
  if (kind === 'yukata') {
    const col = pick(['#2a3a7a', '#e87aa0', '#f4f0e8', '#3a7a6a', '#7a3a6a', '#f0a040']);
    const r = person(parent, Object.assign({ skin, hair, shirt: col, pants: col, shoe: '#8a5a3a' }, extra));
    return dress(r, { yukata: col, obi: pick(['#e8c040', '#d02a2a', '#f4f4f4', '#ff80a0']), bow: rnd() < 0.6, bun: rnd() < 0.5, hair });
  }
  if (kind === 'sailor') return dress(person(parent, Object.assign({ skin, hair, shirt: '#f4f4f6', pants: '#1e2a5a', shorts: true, shoe: '#3a2a20' }, extra)), { sailor: true, hairLong: rnd() < 0.6, pony: rnd() < 0.3, hair, backpack: rnd() < 0.3 ? '#2a2a2a' : null });
  const r = person(parent, Object.assign({ skin, hair, shirt: pick(['#f2f2f2', '#2a3a6a', '#d84a3a', '#e8c040', '#5a8a5a', '#8ac0e0', '#f0a0b0', '#3a3a3a']),
    pants: pick(['#2a3a5a', '#3a3a44', '#c8b898', '#1e2430', '#6a7a8a']), shorts: rnd() < 0.3, cap: rnd() < 0.15 ? pick(['#1e3a7a', '#d02a2a', '#202020']) : null }, extra));
  return dress(r, { stripe: rnd() < 0.3 ? pick(['#ffffff', '#1e2a5a', '#d02a2a']) : null, hairLong: rnd() < 0.25, hair, backpack: rnd() < 0.2 ? pick(['#2a2a2a', '#c83a2a', '#3a5a8a']) : null });
}
