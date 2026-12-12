// "how japan must feel like:" — 7 shots following the style bible beat table, densely set-dressed.
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
function cam(fov = 55) { return new THREE.PerspectiveCamera(fov, OUT_W / OUT_H, 0.2, 9000); }
function plane(w, d, mat, x = 0, y = 0, z = 0, parent) { const m = mesh(new THREE.PlaneGeometry(w, d), mat, x, y, z, parent); m.rotation.x = -Math.PI / 2; return m; }
function texMat(tex, o = {}) { return lam(0xffffff, Object.assign({ map: tex }, o)); }
function kite(parent, col, s = 1) {
  const g = new THREE.Group(); parent.add(g);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 0, -0.7, 0, 0, 0, -1.2, 0, 0, 1, 0, 0, -1.2, 0, 0.7, 0, 0], 3));
  geo.computeVertexNormals();
  mesh(geo, basic(col, { side: THREE.DoubleSide }), 0, 0, 0, g); g.scale.setScalar(s);
  box(1.3, 0.03, 0.02, basic('#20202a'), 0, 0.05, 0.01, g); box(0.03, 2.1, 0.02, basic('#20202a'), 0, -0.1, 0.01, g);
  for (let i = 0; i < 5; i++) box(0.14, 0.26, 0.02, basic(i % 2 ? '#ffffff' : '#f0d040'), Math.sin(i * 1.3) * 0.12, -1.5 - i * 0.38, 0, g);
  return g;
}
function lineBetween(parent, a, b, col = '#e8e8e8') {
  const geo = new THREE.BufferGeometry().setFromPoints([a, b]); const l = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: col })); parent.add(l); return l;
}
function wireRun(scene, poles, sag = 0.7) {
  for (let i = 0; i < poles.length - 1; i++) for (let k = 0; k < poles[i].length; k++) sagWire(scene, poles[i][k], poles[i + 1][k], sag * rr(0.7, 1.3));
}
function petals(scene, n, b) {
  const ps = []; const mat = basic('#ffc6d6', { side: THREE.DoubleSide }); const geo = new THREE.PlaneGeometry(0.06, 0.045);
  for (let i = 0; i < n; i++) { const m = mesh(geo, mat, 0, 0, 0, scene); ps.push({ m, x: rr(b[0], b[1]), y: rr(b[2], b[3]), z: rr(b[4], b[5]), s: rr(0.5, 1.2), p: rr(0, 6) }); }
  return (t) => ps.forEach((q) => { q.m.position.set(q.x + Math.sin(t * 2 + q.p) * 0.4 + t * 0.6, q.y - t * q.s, q.z); q.m.rotation.set(t * 3 + q.p, t * 2 + q.p, 0); });
}
function chochinString(scene, x0, x1, y, z, sag, every = 1.4) {
  const pts = []; for (let x = x0; x <= x1; x += every) pts.push(V3(x, y - sag * 4 * ((x - x0) / (x1 - x0)) * (1 - (x - x0) / (x1 - x0)), z));
  for (let i = 0; i < pts.length - 1; i++) lineBetween(scene, pts[i], pts[i + 1], '#2a2a2a');
  const red = lam('#e8382a', { emissive: C('#ff4a20'), emissiveIntensity: 0.65 }), white = lam('#f6eedc', { emissive: C('#ffe0a0'), emissiveIntensity: 0.55 });
  pts.forEach((p, i) => { const l = mesh(new THREE.SphereGeometry(0.2, 10, 8), i % 2 ? red : white, p.x, p.y - 0.32, p.z, scene); l.scale.y = 1.35;
    box(0.16, 0.04, 0.16, basic('#202020'), p.x, p.y - 0.06, p.z, scene); });
}
function chainTex(key, rep) {
  return T(key, 64, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = 'rgba(195,200,205,0.9)'; g.lineWidth = 1.5;
    for (let i = -w; i < w * 2; i += 8) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.moveTo(i, h); g.lineTo(i + h, 0); g.stroke(); } }, rep);
}

const SHOTS = [];

// ---------------------------------------------------------------- 1. HOOK: kite over a hillside town, pagoda + Fuji, sakura
SHOTS.push(() => {
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog('#bcd3e6', 120, 5200);
  sky(scene, '#4f8ad6', '#a9cdef', '#c9dcec', V3(0.6, 0.5, -0.6), '#fff4d8', 0.01, 0.15);
  lights(scene, V3(0.55, 0.8, 0.35), '#fff0d4', 1.15, '#bcd4f0', '#8a7a58', 0.62, { c: V3(0, 0, -6), s: 14 });
  plane(30, 14, texMat(TEX.stoneTiles([5, 2.4])), 0, 0, 0.9, scene);
  box(16, 0.95, 0.6, texMat(TEX.ishidatami([5, 0.5])), 2, 0.47, -6.3, scene); box(16.2, 0.12, 0.75, texMat(TEX.concrete([4, 0.2])), 2, 1.0, -6.3, scene);
  const bench = new THREE.Group(); bench.position.set(5.2, 0, -3.6); scene.add(bench);
  const wd = texMat(TEX.wood([1, 0.3])); box(2.2, 0.08, 0.5, wd, 0, 0.45, 0, bench); box(2.2, 0.5, 0.06, wd, 0, 0.75, -0.25, bench);
  for (const x of [-1, 1]) box(0.08, 0.45, 0.45, lam('#3a3a3a'), x, 0.22, 0, bench);
  stoneLantern(scene, -4.5, 0, -5.2, 1.0);
  for (const x of [-2.2, 3.2, 7.2]) plantPot(scene, x, 0, -5.6, 1.2);
  vendingMachine(scene, 8.5, 0, -4.6, -Math.PI / 2 + 0.3);
  bicycle(scene, 6.6, 0, -1.2, 0.4, '#2a6ad0');
  cherryTree(scene, -6.5, 0, -2.5, 2.4, '#f6b8cc');
  const fall = petals(scene, 140, [-7, 9, 0, 9, -9, 2]);
  box(60, 7, 0.8, texMat(TEX.ishidatami([12, 1.4])), 0, -3.4, -7.0, scene);
  const SL = 0.25, hy = (z) => Math.max(-70, (z + 6.5) * SL - 6);
  const slope = mesh(new THREE.PlaneGeometry(600, 290), texMat(TEX.grass([60, 30])), 0, hy(-150), -150, scene);
  slope.rotation.x = -Math.PI / 2 - Math.atan(SL);
  plane(5000, 3000, texMat(TEX.grass([300, 180]), { color: '#a8b890' }), 0, -70.2, -1600, scene);
  srand(4);
  for (let z = -16; z > -200; z -= rr(7.5, 9.5)) for (let x = -110; x < 110; x += rr(8, 10)) {
    if (x > -44 && x < -6 && z < -40 && z > -84) continue;
    const fl = z > -40 ? 1 : (rnd() < 0.6 ? 2 : 1);
    jpHouse(scene, x + rr(-2, 2), hy(z) - 0.3, z, { floors: fl, ry: rr(-0.15, 0.15), w: rr(6, 8.5), d: rr(5, 7) });
  }
  cityField(scene, { x0: -300, x1: 300, z0: -195, z1: -290, yAt: (x, z) => hy(z) - 0.5, count: 1200, seed: 7, tallFrac: 0, wMin: 6, wMax: 10 });
  cityField(scene, { x0: -400, x1: 400, z0: -16, z1: -200, yAt: (x, z) => hy(z) - 0.5, count: 900, seed: 17, tallFrac: 0, wMin: 6, wMax: 9, skip: (x, z) => Math.abs(x) < 115 || (x > -44 && x < -6 && z < -40 && z > -84) });
  cityField(scene, { x0: -1100, x1: 1100, z0: -290, z1: -1600, y: -70, count: 2600, seed: 8, tallFrac: 0.1, hTallMax: 45 });
  for (let i = 0; i < 30; i++) { const z = rr(-44, -84), x = rr(-42, -8); cherryTree(scene, x, hy(z) - 0.4, z, rr(1.8, 2.6), pick(['#f6b8cc', '#f0a8bf', '#fbd0dc'])); }
  for (let i = 0; i < 60; i++) { const z = rr(-12, -220), x = rr(-160, 160); (rnd() < 0.5 ? cherryTree : leafyTree)(scene, x, hy(z) - 0.4, z, rr(1.2, 1.8)); }
  pagoda(scene, -24, hy(-62) - 0.5, -62, 2.4);
  const poles = []; for (let z = -10; z > -150; z -= 22) poles.push(utilityPole(scene, 22, hy(z), z, 10));
  wireRun(scene, poles, 0.9);
  fuji(scene, 420, -70, -4300, 2.1, undefined, undefined, '#a9c6e2', 0.5);
  const kid = townsperson(scene, 'casual', { shirt: '#f2f2f2', pants: '#2e4a7a', shorts: true, sleeves: false }).place(-0.7, 0, -2.6, Math.PI);
  const b1 = townsperson(scene, 'sailor', { scale: 0.95 }).place(1.4, 0.95, -6.35, Math.PI);
  const b2 = townsperson(scene, 'casual', { shirt: '#d84a3a', scale: 0.93 }).place(2.2, 0.95, -6.35, Math.PI);
  b1.pose(Object.assign({}, SIT, { look: -0.3 })); b2.pose(Object.assign({}, SIT, { look: 0.35, laX: -0.6, leX: -1.2 }));
  const k1 = kite(scene, '#d82a2a', 1.4);
  const small = [];
  for (let i = 0; i < 7; i++) { const k = kite(scene, pick(['#3a6ad8', '#e8c020', '#d84a8a', '#30a860', '#f07020']), 0.9); k.position.set(rr(-120, 140), rr(30, 70), rr(-150, -300)); small.push(k); }
  const str = lineBetween(scene, V3(0, 0, 0), V3(1, 1, 1), '#f4f4f4');
  const c = cam(58);
  return { scene, cam: c, dur: 1.79, grade: { lift: [0.02, 0.03, 0.05], gain: [1.04, 1.0, 0.95], sat: 1.2, bloom: 0.3 },
    update(t) {
      c.position.set(0.4 + t * 0.18, 3.6, 3.2); c.lookAt(1.2, -4, -60);
      kid.pose({ laX: -2.7 + Math.sin(t * 6) * 0.15, raX: -2.4, leX: -0.3, nod: -0.5, lean: -0.1, laZ: 0.1, raZ: 0.15 });
      k1.position.set(5 + Math.sin(t * 1.7) * 0.6, 10.5 + Math.sin(t * 2.3) * 0.4, -20); k1.rotation.z = Math.sin(t * 2.1) * 0.25;
      kid.root.updateMatrixWorld(true);
      const hand = V3(); kid.la.mid.children[1].getWorldPosition(hand);
      str.geometry.setFromPoints([hand, k1.position.clone().add(V3(0, -0.9, 0))]);
      small.forEach((k, i) => { k.rotation.z = Math.sin(t * 2 + i) * 0.3; });
      fall(t);
    } };
});

// ---------------------------------------------------------------- 2. POV bicycle down a Kamakura-style street to the sea
SHOTS.push(() => {
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog('#c0d8ea', 90, 5200);
  sky(scene, '#4a88d8', '#a8d0f0', '#d0e4f0', V3(-0.3, 0.6, -1), '#fff8e0', 0.012, 0.2);
  const SL = 0.17, yAt = (z) => z * SL;
  lights(scene, V3(-0.55, 0.8, 0.25), '#fff0d6', 1.15, '#bcd6f2', '#8a7c62', 0.62, { c: V3(0, yAt(-16), -16), s: 22 });
  const tilt = -Math.PI / 2 + Math.atan(SL);
  const slab = (w, len, mat, x, zc, dy = 0) => { const m = mesh(new THREE.PlaneGeometry(w, len), mat, x, yAt(zc) + dy, zc, scene); m.rotation.x = tilt; return m; };
  slab(200, 420, texMat(TEX.concrete([40, 80]), { color: '#d8ccb8' }), 0, -170, -0.06);
  slab(7.5, 360, texMat(TEX.asphalt([2, 70])), 0, -170, 0);
  for (const x of [-3.45, 3.45]) slab(0.14, 360, basic('#ecebe4'), x, -170, 0.01);
  const mark = slab(3.2, 6, new THREE.MeshLambertMaterial({ map: roadMarkTex('止まれ'), transparent: true }), 0, -16, 0.02); mark.rotation.z = Math.PI;
  for (let i = 0; i < 6; i++) slab(0.5, 3.5, basic('#ecebe4'), -2.5 + i, -30, 0.02);
  srand(9);
  for (const s of [-1, 1]) {
    for (let z = 4; z > -300; z -= rr(8.5, 11)) {
      const w = rr(6.5, 8.5);
      if (rnd() < 0.12) shop(scene, s * (3.9 + 3.3), yAt(z), z, { ry: -s * Math.PI / 2, sign: pick(['ラーメン', '喫茶', '団子', '酒', 'パン']), col: pick(['#c0302a', '#2a4a8a', '#3a6a3a', '#8a5a20']), w: 6.5, d: 6 });
      else jpHouse(scene, s * (3.9 + 3.6), yAt(z), z, { ry: -s * Math.PI / 2, w, d: rr(6, 7), floors: rnd() < 0.8 ? 2 : 1 });
      if (rnd() < 0.18) vendingMachine(scene, s * 4.15, yAt(z - 3), z - 3, -s * Math.PI / 2);
      if (rnd() < 0.25) plantPot(scene, s * 4.0, yAt(z - 5), z - 5, 1.1);
      if (rnd() < 0.12) bicycle(scene, s * 4.0, yAt(z - 6), z - 6, 0.2, pick(['#c83a2a', '#e8e8e8', '#2a6ad0', '#2a2a2a']));
    }
    const poles = []; for (let z = 0; z > -300; z -= 22) poles.push(utilityPole(scene, s * 4.15, yAt(z), z, 10));
    wireRun(scene, poles, 0.8);
  }
  for (let z = -11; z > -300; z -= 44) sagWire(scene, V3(-4.15, yAt(z) + 9.7, z), V3(4.15, yAt(z) + 9.5, z), 0.5);
  trafficMirror(scene, -3.9, yAt(-36), -36, 0.6);
  const walker = townsperson(scene, 'sailor').place(-2.2, yAt(-24), -24, Math.PI);
  const walker2 = townsperson(scene, 'casual').place(2.4, yAt(-48), -48, 0);
  const zEnd = -300;
  plane(9000, 5000, lam('#3f78b0'), 0, yAt(zEnd) - 1.0, -2800, scene);
  box(400, 1.2, 0.3, lam('#d8d8d0'), 0, yAt(zEnd) + 0.6, zEnd - 2, scene);
  const isl = mesh(new THREE.SphereGeometry(60, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), lam('#3d6a3e', { flatShading: true }), 60, yAt(zEnd) - 2, -900, scene); isl.scale.set(1.7, 0.7, 1);
  mesh(new THREE.CylinderGeometry(1.5, 3, 40, 8), lam('#e8e8e8'), 70, yAt(zEnd) + 55, -900, scene);
  fuji(scene, -700, yAt(zEnd) - 1, -4600, 1.1, undefined, undefined, '#b0cce6', 0.5);
  const c = cam(72); scene.add(c);
  const bars = new THREE.Group(); c.add(bars); bars.position.set(0, -0.46, -0.78); bars.rotation.x = 0.25;
  const metal = lam('#c8c8d0'), blk = lam('#1a1a1e'), skin = lam('#e0b090'), sleeve = lam('#2a3a6a');
  const bar = mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.1, 8), metal, 0, 0, 0, bars); bar.rotation.z = Math.PI / 2;
  for (const s of [-1, 1]) {
    const gr = mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.18, 8), blk, s * 0.5, 0, 0, bars); gr.rotation.z = Math.PI / 2;
    const lev = box(0.16, 0.015, 0.03, metal, s * 0.42, 0.0, 0.07, bars); lev.rotation.y = s * 0.3;
    box(0.11, 0.08, 0.13, skin, s * 0.5, 0.03, 0.0, bars);
    const arm = box(0.12, 0.12, 0.6, sleeve, s * 0.56, 0.06, 0.34, bars); arm.rotation.x = 0.25;
  }
  mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 10), lam('#d8b040'), 0.28, 0.035, 0, bars);
  mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.4, 8), metal, 0, -0.18, 0.02, bars);
  box(0.3, 0.16, 0.22, lam('#9a9aa0', { wireframe: true }), 0, -0.22, -0.22, bars);
  return { scene, cam: c, dur: 0.92, grade: { lift: [0.02, 0.03, 0.05], gain: [1.04, 1.0, 0.95], sat: 1.2, bloom: 0.25 },
    update(t) {
      const z = 2 - t * 11; c.position.set(0.6 + Math.sin(t * 9) * 0.02, yAt(z) + 1.45 + Math.abs(Math.sin(t * 14)) * 0.025, z);
      c.lookAt(0.3, yAt(z - 40) - 1.0, z - 40); c.rotateZ(Math.sin(t * 3) * 0.03);
      walker.root.position.z = -24 - t * 1.2; walker.pose({ llX: Math.sin(t * 8) * 0.5, rlX: -Math.sin(t * 8) * 0.5, laX: -Math.sin(t * 8) * 0.4, raX: Math.sin(t * 8) * 0.4 });
      walker2.pose({ llX: Math.sin(t * 8 + 1) * 0.5, rlX: -Math.sin(t * 8 + 1) * 0.5 });
    } };
});

// ---------------------------------------------------------------- 3. TAIKO at a shrine festival (over-the-shoulder)
SHOTS.push(() => {
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog('#e0d4c0', 50, 700);
  sky(scene, '#5a90d8', '#b6d4ee', '#e0e4e8', V3(-0.8, 0.45, -0.4), '#fff0d0', 0.012, 0.25);
  lights(scene, V3(-0.75, 0.55, 0.45), '#ffe2bc', 1.2, '#c4d6ee', '#8a7a5c', 0.6, { c: V3(0, 0, -6), s: 18 });
  plane(140, 140, texMat(TEX.gravel([30, 30])), 0, 0, -20, scene);
  plane(4, 60, texMat(TEX.ishidatami([1, 12])), 0, 0.02, -20, scene);
  const hall = new THREE.Group(); hall.position.set(0, 0, -30); scene.add(hall);
  box(24, 1.2, 12, texMat(TEX.ishidatami([4, 1])), 0, 0.6, 0, hall);
  box(22, 5.2, 10, texMat(TEX.wood([6, 1.5])), 0, 3.8, 0, hall);
  for (let i = -3; i <= 3; i++) mesh(new THREE.CylinderGeometry(0.32, 0.32, 5.2, 10), lam('#c23a22'), i * 3.4, 3.8, 5.2, hall);
  box(23, 0.5, 0.4, lam('#c23a22'), 0, 6.2, 5.2, hall);
  mesh(gableRoofGeo(27, 15, 5.2), texMat(TEX.roofTiles('#3d5a50', 'cu', [4, 3])), 0, 6.4, 0, hall);
  const rope = mesh(new THREE.CylinderGeometry(0.28, 0.28, 12, 10), lam('#d8c088'), 0, 5.6, 5.6, hall); rope.rotation.z = Math.PI / 2;
  for (let i = -2; i <= 2; i++) box(0.3, 0.9, 0.02, basic('#ffffff'), i * 2.4, 4.9, 5.85, hall);
  box(3, 1.2, 1, texMat(TEX.wood([1, 0.5])), 0, 1.8, 6.8, hall);
  torii(scene, -11, 0, -16, 1.05);
  for (const x of [-3.2, 3.2]) stoneLantern(scene, x, 0, -15, 1.1);
  srand(23);
  for (let i = 0; i < 24; i++) leafyTree(scene, rr(-50, 50), 0, rr(-52, -40), rr(1.5, 2.2));
  for (let i = 0; i < 10; i++) pine(scene, rr(-50, 50), 0, rr(-55, -40), rr(3, 4.5));
  [['たこ焼き', '#d02a2a', -12, -6], ['金魚すくい', '#2a6ad0', -12, 1], ['かき氷', '#2a9ad0', 12, -6], ['焼きそば', '#d06a20', 12, 1]].forEach(([t, col, x, z]) => yatai(scene, x, 0, z, t, col, x < 0 ? Math.PI / 2 : -Math.PI / 2));
  const flags = [];
  [[-7, -12, '奉納祭'], [-5, -12, '夏祭り'], [5, -12, '奉納祭'], [7, -12, '夏祭り']].forEach(([x, z, t], i) => flags.push(nobori(scene, x, 0, z, t, i % 2 ? '#c0302a' : '#2a3a8a', 'f' + i)));
  chochinString(scene, -14, 14, 6.6, -9, 0.9, 1.3); chochinString(scene, -14, 14, 6.3, -2, 0.8, 1.3);
  const drummers = [];
  [-3.2, 0, 3.2].forEach((x, i) => {
    const d = person(scene, { shirt: '#24346e', happi: true, pants: '#f0ece4', shorts: true, headband: '#f4f4f4', skin: '#dcac86', sleeves: false }).place(x - 1.0, 0, -4, Math.PI / 2);
    const drum = new THREE.Group(); drum.position.set(x + 0.05, 1.05, -4); drum.rotation.z = Math.PI / 2; scene.add(drum);
    mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.8, 20), texMat(TEX.wood([2, 0.5]), { color: '#a86a3a' }), 0, 0, 0, drum);
    for (const yy of [0.42, -0.42]) { mesh(new THREE.CylinderGeometry(0.64, 0.64, 0.05, 20), lam('#efe6d0'), 0, yy, 0, drum);
      const ring = mesh(new THREE.TorusGeometry(0.62, 0.025, 6, 20), lam('#202020'), 0, yy * 0.92, 0, drum); ring.rotation.x = Math.PI / 2; }
    box(1.1, 0.08, 0.08, lam('#3a2a1e'), 0.7, 0, 0.45, drum); box(1.1, 0.08, 0.08, lam('#3a2a1e'), 0.7, 0, -0.45, drum);
    const stick = (arm) => { const s = mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.45, 6), lam('#e8d8b0'), 0, -0.48, 0.12, arm.mid); s.rotation.x = 1.2; };
    stick(d.la); stick(d.ra);
    drummers.push({ d, ph: i * 0.7 });
  });
  srand(21);
  const crowd = [];
  for (let i = 0; i < 34; i++) {
    const a = Math.PI * (0.03 + 0.94 * (i / 33)), r = rr(6.2, 9.5);
    const x = Math.cos(a) * r * 1.35, z = -4 - Math.sin(a) * r * 0.9;
    crowd.push(townsperson(scene, rnd() < 0.55 ? 'yukata' : 'casual', { scale: rr(0.88, 1.04) }).place(x, 0, z, Math.atan2(-x, -4 - z)));
  }
  const fg = person(scene, { shirt: '#8a3a2a', skin: '#d8a880', headband: '#2c4a8a', hair: '#141010' }).place(0.5, 0, 3.9, Math.PI);
  const c = cam(52);
  return { scene, cam: c, dur: 1.54, grade: { lift: [0.03, 0.02, 0.03], gain: [1.07, 1.0, 0.92], sat: 1.18, bloom: 0.35 },
    update(t) {
      c.position.set(0.95 - t * 0.1, 1.7, 4.6); c.lookAt(-0.2, 1.5, -4);
      drummers.forEach(({ d, ph }) => {
        const s = Math.sin(t * 9 + ph), s2 = Math.sin(t * 9 + ph + Math.PI);
        d.pose({ laX: -1.9 + s * 1.1, raX: -1.9 + s2 * 1.1, leX: -0.5 + s * 0.4, reX: -0.5 + s2 * 0.4, crouch: 0.18, llX: -0.4, lkX: 0.5, rlX: 0.35, lean: 0.2 });
      });
      crowd.forEach((p, i) => p.pose(i % 3 === 0 ? { laX: -0.8 + Math.sin(t * 9 + i) * 0.3, raX: -0.8 - Math.sin(t * 9 + i) * 0.3, leX: -1.4, reX: -1.4 } : { look: Math.sin(t + i) * 0.2 }));
      flags.forEach((f, i) => { f.b.rotation.y = Math.sin(t * 2 + i) * 0.25; });
      fg.pose({ look: -0.15, nod: 0.05 });
    } };
});

// ---------------------------------------------------------------- 4. RIVERSIDE baseball, Skytree skyline
SHOTS.push(() => {
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog('#c8dcec', 80, 3400);
  sky(scene, '#4d8ad8', '#aacff0', '#d4e6f2', V3(0.5, 0.5, -1), '#fff6dc', 0.012, 0.2);
  lights(scene, V3(0.45, 0.8, 0.55), '#fff0d8', 1.15, '#bcd6f2', '#8a7c5a', 0.62, { c: V3(0, 0, -4), s: 18 });
  plane(260, 90, texMat(TEX.mownGrass([40, 14])), 0, 0, -12, scene);
  const dirt = mesh(new THREE.CircleGeometry(13, 40), texMat(TEX.dirt([5, 5])), 0, 0.02, -6, scene); dirt.rotation.x = -Math.PI / 2;
  const chalk = basic('#f6f6f2');
  for (const [x, z, a] of [[3, -6, 0.785], [-3, -6, -0.785]]) { const l = plane(0.1, 18, chalk, x, 0.04, z, scene); l.rotation.z = a; }
  plane(0.45, 0.45, chalk, 0, 0.05, -9.3, scene); plane(0.4, 0.4, chalk, 4.5, 0.05, -4.8, scene); plane(0.4, 0.4, chalk, -4.5, 0.05, -4.8, scene);
  mesh(new THREE.PlaneGeometry(14, 5), lam(0xffffff, { map: chainTex('chain', [12, 4]), transparent: true, side: THREE.DoubleSide, alphaTest: 0.3 }), 0, 2.5, -13.5, scene);
  for (let x = -7; x <= 7; x += 3.5) mesh(new THREE.CylinderGeometry(0.05, 0.05, 5, 6), lam('#8a8e94'), x, 2.5, -13.5, scene);
  box(5, 0.1, 0.5, texMat(TEX.wood([2, 0.3])), -9, 0.45, -8, scene);
  for (let i = 0; i < 4; i++) box(0.4, 0.3, 0.25, lam(pick(['#2a3a6a', '#d02a2a', '#2a2a2a'])), -10.5 + i * 1.1, 0.15, -7.3, scene);
  const sitters = [0, 1, 2].map((i) => townsperson(scene, 'casual', { cap: '#1e3a7a', shirt: '#f4f4f4', pants: '#f0f0f0', scale: 0.85 }).place(-10 + i * 1.2, 0.05, -8.1, 0.4));
  sitters.forEach((s) => s.pose(Object.assign({}, SIT, { crouch: 0.38 })));
  const bank = mesh(new THREE.PlaneGeometry(4000, 30), texMat(TEX.grass([200, 2])), 0, -3, -58, scene); bank.rotation.x = -Math.PI / 2 - 0.3;
  plane(4000, 4, texMat(TEX.asphalt([200, 1]), { color: '#c8b8a0' }), 0, 0.05, -40, scene);
  const cyclist = townsperson(scene, 'casual').place(-30, 0.05, -40, Math.PI / 2); cyclist.pose(SIT); const cbk = bicycle(scene, -30, 0.05, -40, Math.PI / 2, '#e8e8e8');
  plane(4000, 260, lam('#4a7cb0', { emissive: C('#2a4a70'), emissiveIntensity: 0.3 }), 0, -6, -190, scene);
  box(3000, 2.2, 10, texMat(TEX.concrete([200, 1])), 0, 12, -230, scene);
  for (let x = -600; x <= 600; x += 60) box(5, 18, 6, texMat(TEX.concrete([1, 3])), x, 3, -230, scene);
  for (let x = -600; x <= 600; x += 6) box(0.25, 1.4, 0.25, lam('#2a6a9a'), x, 13.8, -225.5, scene);
  const train = new THREE.Group(); scene.add(train);
  for (let i = 0; i < 8; i++) { box(19.4, 3.6, 3.2, lam('#e8eae8'), i * 20, 15, -230, train); box(19.4, 0.5, 3.25, lam('#f0b020'), i * 20, 14.6, -230, train); box(18, 0.9, 3.25, lam('#2a3a4a'), i * 20, 15.6, -230, train); }
  cityField(scene, { x0: -1600, x1: 1600, z0: -330, z1: -2000, y: -6, count: 1400, seed: 12, tallFrac: 0.3, hTallMin: 30, hTallMax: 120, wMin: 12, wMax: 26, flat: true, lit: 0.05 });
  const sk = new THREE.Group(); sk.position.set(-260, -6, -2100); scene.add(sk);
  mesh(new THREE.CylinderGeometry(9, 34, 600, 8), lam('#e4ecf2'), 0, 300, 0, sk);
  mesh(new THREE.CylinderGeometry(9.5, 34.5, 600, 8, 30, true), lam('#a8b4c0', { wireframe: true }), 0, 300, 0, sk);
  mesh(new THREE.CylinderGeometry(26, 26, 22, 20), lam('#cfd8e0'), 0, 350, 0, sk); mesh(new THREE.CylinderGeometry(16, 16, 14, 20), lam('#cfd8e0'), 0, 450, 0, sk);
  mesh(new THREE.CylinderGeometry(2, 5, 120, 6), lam('#e8eef2'), 0, 660, 0, sk);
  const batter = person(scene, { shirt: '#f4f4f4', pants: '#f0f0f0', cap: '#1e3a7a', skin: '#e2b48e' }).place(-1.2, 0, -9, Math.PI / 2);
  dress(batter, { stripe: '#1e3a7a' });
  const bat = mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.85, 8), lam('#d0b07a'), 0, -0.6, 0.2, batter.la.mid); bat.rotation.x = 1.3;
  const fielder = person(scene, { shirt: '#1e3a7a', pants: '#f0f0f0', cap: '#1e3a7a', skin: '#e6b892' }).place(-0.7, 0, 2.6, Math.PI);
  box(0.16, 0.2, 0.08, lam('#7a4a20'), 0, -0.36, 0.04, fielder.la.mid);
  const runner = person(scene, { shirt: '#d84a3a', pants: '#2a2a3a', skin: '#e2b48e', scale: 0.95 }).place(4, 0, -6, -0.6);
  const catcher = person(scene, { shirt: '#3a3a4a', pants: '#3a3a4a', skin: '#e2b48e', cap: '#202020' }).place(-1.2, 0, -10.3, 0);
  catcher.pose({ crouch: 0.4, llX: -1.6, lkX: 1.9, rlX: -1.6, rkX: 1.9, laX: -1.2, raX: -0.6, lean: 0.4 });
  const ump = person(scene, { shirt: '#2a2a34', pants: '#5a5a64', cap: '#2a2a34', skin: '#e2b48e' }).place(-1.0, 0, -11.4, 0); ump.pose({ crouch: 0.15, lean: 0.4, laX: -0.3, raX: -0.3 });
  const ball = mesh(new THREE.SphereGeometry(0.13, 8, 6), basic('#ffffff'), 0, 0, 0, scene);
  const c = cam(55);
  return { scene, cam: c, dur: 1.38, grade: { lift: [0.02, 0.03, 0.05], gain: [1.05, 1.0, 0.95], sat: 1.2, bloom: 0.25 },
    update(t) {
      c.position.set(0.4 + t * 0.15, 1.6, 6.8); c.lookAt(-0.2, 3.2, -10);
      const sw = Math.min(1, t / 0.25);
      batter.pose({ twist: -1.2 + sw * 2.4, laX: -1.6, raX: -1.6, laZ: -0.4, raZ: 0.4, leX: -0.3, crouch: 0.08, llZ: 0.3, rlZ: 0.3 });
      ball.position.set(-0.8 + t * 0.6, 1.1 + t * 7.5 - t * t * 3.0, -9 + t * 6.5);
      fielder.pose({ laX: -2.7, leX: -0.4, nod: -0.6, raX: -0.4, crouch: 0.05 });
      runner.root.position.x = 4 + t * 4; runner.pose({ llX: Math.sin(t * 14) * 0.9, rlX: -Math.sin(t * 14) * 0.9, lkX: 0.8, rkX: 0.8, laX: -Math.sin(t * 14) * 0.9, raX: Math.sin(t * 14) * 0.9, lean: 0.3 });
      train.position.x = -200 + t * 60;
      cyclist.root.position.x = cbk.position.x = -30 + t * 5;
    } };
});

// ---------------------------------------------------------------- 5. SHINKANSEN racing past Fuji through rice paddies
SHOTS.push(() => {
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog('#c6dcea', 120, 5200);
  sky(scene, '#4888d8', '#a6ccee', '#d0e2ee', V3(-0.4, 0.6, -1), '#fffae8', 0.012, 0.2);
  lights(scene, V3(-0.3, 0.8, 0.7), '#fff2dc', 1.2, '#bcd6f2', '#7a8a5a', 0.62, { c: V3(40, 8, 0), s: 60 });
  plane(16000, 2400, texMat(TEX.rice([700, 110])), 4000, 0, -1000, scene);
  box(16000, 1.2, 12, texMat(TEX.concrete([600, 1])), 4000, 7.5, 0, scene);
  box(16000, 1.6, 0.25, texMat(TEX.concrete([600, 1]), { color: '#d0ccc4' }), 4000, 8.9, 5.9, scene);
  for (let x = -400; x < 8000; x += 40) box(3, 7.5, 6, texMat(TEX.concrete([1, 2])), x, 3.75, 0, scene);
  for (let x = -400; x < 8000; x += 50) { box(0.35, 7, 0.35, lam('#6a6a6a'), x, 11.5, -5.5, scene); box(0.25, 0.25, 11, lam('#6a6a6a'), x, 14.8, 0, scene); }
  lineBetween(scene, V3(-400, 14.2, -1.5), V3(8000, 14.2, -1.5), '#303030'); lineBetween(scene, V3(-400, 14.2, 1.5), V3(8000, 14.2, 1.5), '#303030');
  const train = new THREE.Group(); scene.add(train);
  const winT = T('shkwin', 128, (g, w, h) => { g.fillStyle = '#f6f8fa'; g.fillRect(0, 0, w, h); g.fillStyle = '#1e3e9a'; g.fillRect(0, h * 0.72, w, h * 0.08);
    g.fillRect(0, h * 0.84, w, h * 0.03); for (let x = 4; x < w; x += 12) { g.fillStyle = '#26323e'; g.fillRect(x, h * 0.38, 9, h * 0.2); } });
  const white = lam('#f4f6f8'), side = lam(0xffffff, { map: winT });
  for (let i = 0; i < 6; i++) { const x = -i * 25.5; mesh(new THREE.BoxGeometry(25, 3.6, 3.4), [white, white, white, white, side, side], x, 10.2, 0, train);
    box(1.2, 0.5, 1, lam('#3a3a40'), x + 6, 12.25, 0, train); }
  const nose = mesh(new THREE.SphereGeometry(1.8, 20, 12), white, 12.5, 10.2, 0, train); nose.scale.set(6.5, 1.0, 0.95);
  const stripe = mesh(new THREE.SphereGeometry(1.81, 20, 12, 0, Math.PI * 2, Math.PI * 0.62, Math.PI * 0.08), lam('#1e3e9a'), 12.5, 10.2, 0, train); stripe.scale.set(6.5, 1.0, 0.95);
  const cab = mesh(new THREE.SphereGeometry(1.0, 14, 8), lam('#1a2430'), 15, 11.2, 0, train); cab.scale.set(2.4, 0.5, 1.2);
  srand(31);
  for (let i = 0; i < 70; i++) jpHouse(scene, rr(-200, 3000), 0, rr(-60, -700), { floors: rnd() < 0.5 ? 1 : 2, ry: rr(-0.3, 0.3), fence: false });
  for (let i = 0; i < 120; i++) (rnd() < 0.5 ? pine : leafyTree)(scene, rr(-200, 3000), 0, rr(-40, -800), rr(1.6, 2.8));
  for (let x = -200; x < 3000; x += 260) { const pyl = new THREE.Group(); pyl.position.set(x, 0, -160); scene.add(pyl);
    mesh(new THREE.CylinderGeometry(1, 5, 50, 4, 6, true), lam('#9aa0a4', { wireframe: true }), 0, 25, 0, pyl); box(18, 0.5, 0.5, lam('#9aa0a4'), 0, 46, 0, pyl); }
  for (let i = 0; i < 6; i++) { const h = mesh(new THREE.SphereGeometry(rr(120, 220), 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), lam('#3e6a40', { flatShading: true }), rr(-200, 2400), 0, rr(-900, -1300), scene); h.scale.y = rr(0.3, 0.5); }
  fuji(scene, 1000, -20, -4200, 2.0, undefined, undefined, '#aecbe6', 0.45);
  const c = cam(46);
  return { scene, cam: c, dur: 0.92, grade: { lift: [0.02, 0.03, 0.05], gain: [1.04, 1.0, 0.95], sat: 1.22, bloom: 0.3 },
    update(t) {
      const tx = t * 85; train.position.x = tx;
      c.position.set(tx - 6 + t * 6, 14.5, 26); c.lookAt(tx + 14, 18, -300);
    } };
});

// ---------------------------------------------------------------- 6. SUNSET at the floating torii (Miyajima), shrine on stilts, deer
SHOTS.push(() => {
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog('#f0a070', 90, 1500);
  const sunDir = V3(0.12, 0.03, -1);
  sky(scene, '#3c3a7c', '#ff9850', '#ffb880', sunDir, '#fff0b0', 0.0045, 0.35);
  lights(scene, V3(0.2, 0.25, -1), '#ffb070', 1.2, '#8a70a0', '#5a3a30', 0.5, { c: V3(0, 0, 2), s: 14 });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000, 1, 1), new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 }, sd: { value: sunDir.clone().normalize() }, hz: { value: C('#d88058') }, deep: { value: C('#2a2448') } },
    vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float time; uniform vec3 sd, hz, deep; varying vec3 vW;
      void main(){ vec3 v = normalize(vW - cameraPosition); float f = pow(1. - abs(v.y), 4.);
        vec3 c = mix(deep, hz, clamp(f * 1.1, 0., 1.));
        float wav = sin(vW.x * 0.8 + time * 1.5) * sin(vW.z * 1.3 - time) + sin(vW.x * 2.3 - vW.z * 0.7 + time * 2.);
        vec3 r = reflect(v, normalize(vec3(wav * 0.03, 1., wav * 0.03)));
        float s = pow(max(dot(r, sd), 0.), 140.) * 2.2 + pow(max(dot(r, sd), 0.), 20.) * 0.18;
        c += vec3(1., 0.75, 0.4) * s; gl_FragColor = vec4(c, 1.); }` }));
  water.rotation.x = -Math.PI / 2; water.position.set(0, 0, -2000); scene.add(water);
  torii(scene, 0, -0.5, -60, 2.1, '#d8401e');
  const red = lam('#c83a22'), wallW = lam('#f0e6d6');
  for (let i = 0; i < 8; i++) {
    const x = 26 + i * 9, z = -40 - i * 6;
    box(9, 0.4, 5, texMat(TEX.wood([2, 1])), x, 1.4, z, scene);
    for (const dx of [-4, 0, 4]) for (const dz of [-2.2, 2.2]) mesh(new THREE.CylinderGeometry(0.15, 0.15, 3.8, 6), red, x + dx, 0.9, z + dz, scene);
    box(8, 2.6, 0.2, wallW, x, 2.9, z - 2.3, scene);
    mesh(gableRoofGeo(9.6, 6, 1.8), texMat(TEX.roofTiles('#4a4a52', 'mj', [2, 1])), x, 4.2, z, scene);
  }
  srand(41);
  for (let i = 0; i < 9; i++) { const h = mesh(new THREE.SphereGeometry(rr(80, 160), 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), lam(pick(['#4a3a62', '#3e3456', '#56406a']), { flatShading: true }), rr(-700, 700), -2, rr(-700, -1000), scene); h.scale.y = rr(0.35, 0.7); }
  plane(80, 18, texMat(TEX.sand([10, 3])), 0, 0.15, 6, scene);
  for (let i = 0; i < 8; i++) { const r = mesh(new THREE.DodecahedronGeometry(rr(0.4, 1.0), 0), texMat(TEX.concrete([0.5, 0.5]), { color: '#7a6a62' }), (i % 2 ? 1 : -1) * rr(4, 12), 0.3, rr(-1, 6), scene); r.scale.y = 0.6; }
  for (const x of [-9, -5.5, 6, 9.5]) stoneLantern(scene, x, 0.15, -1.5, 0.9);
  const p1 = townsperson(scene, 'casual', { shirt: '#f0f0f0' }).place(-1.3, 0.15, 3.0, Math.PI); p1.pose(Object.assign({}, SIT, { look: 0.2 }));
  const p2 = townsperson(scene, 'yukata', { scale: 0.95 }).place(-0.7, 0.15, 3.0, Math.PI); p2.pose(Object.assign({}, SIT, { look: -0.3, nod: 0.1 }));
  const cam_ = townsperson(scene, 'casual', { shirt: '#3a5a3a', pants: '#d8ccb8' }).place(2.2, 0.15, 1.6, Math.PI - 0.2);
  box(0.12, 0.2, 0.02, basic('#101014'), 0, -0.34, 0.05, cam_.la.mid);
  const fur = lam('#9a6a40'), deers = [];
  for (const [x, z, ry] of [[3.6, 3.4, -0.9], [-4.2, 1.6, 0.7], [5.6, 0.4, -1.8]]) {
    const deer = new THREE.Group(); deer.position.set(x, 0.15, z); deer.rotation.y = ry; scene.add(deer);
    box(0.35, 0.4, 1.0, fur, 0, 0.75, 0, deer); const dn = box(0.16, 0.5, 0.18, fur, 0, 1.05, 0.45, deer); dn.rotation.x = 0.5;
    box(0.18, 0.18, 0.32, fur, 0, 1.32, 0.62, deer);
    for (const sx of [-0.1, 0.1]) box(0.06, 0.12, 0.04, fur, sx, 1.46, 0.56, deer);
    for (const [lx, lz] of [[-0.12, 0.4], [0.12, 0.4], [-0.12, -0.4], [0.12, -0.4]]) box(0.07, 0.6, 0.07, fur, lx, 0.3, lz, deer);
    box(0.36, 0.15, 0.2, lam('#f4ece0'), 0, 0.72, -0.48, deer);
    deers.push(dn);
  }
  const c = cam(55);
  return { scene, cam: c, dur: 1.58, grade: { lift: [0.04, 0.0, 0.04], gain: [1.1, 0.95, 0.86], sat: 1.2, bloom: 0.45, thresh: 0.75, vign: 0.5 },
    update(t) {
      water.material.uniforms.time.value = t + 3;
      c.position.set(0.6 - t * 0.2, 1.55, 9.5); c.lookAt(0.3, 6.5, -60);
      cam_.pose({ laX: -1.5, raX: -1.4, leX: -0.6, reX: -0.6, laZ: -0.25, raZ: -0.25 });
      deers.forEach((d, i) => { d.rotation.x = 0.5 + Math.sin(t * 2 + i) * 0.2; });
    } };
});

// ---------------------------------------------------------------- 7. TOKYO rooftop at dusk, kids playing football (end shot → freeze)
SHOTS.push(() => {
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog('#e08a6a', 140, 2600);
  const sunDir = V3(-0.55, 0.06, -1);
  sky(scene, '#3a3a80', '#ff8c50', '#ffb27a', sunDir, '#fff0b8', 0.009, 0.6);
  const RY = 40;
  lights(scene, V3(-0.9, 0.4, 0.35), '#ffb070', 1.25, '#a890c0', '#6a4a40', 0.75, { c: V3(0, RY, -4), s: 16 });
  plane(22, 16, texMat(TEX.concrete([4, 3]), { color: '#d8c8b8' }), 0, RY + 0.03, -4, scene);
  plane(22, 0.6, basic('#3a8a4a'), 0, RY + 0.05, -11.6, scene);
  box(22, RY, 16, texMat(wallTex('roofbld', { base: '#d8d0c8', floors: 8, cols: 4, balcony: true, ac: true, lit: 0.4 })), 0, RY / 2, -4, scene);
  const fm = lam(0xffffff, { map: chainTex('chain2', [16, 2]), transparent: true, side: THREE.DoubleSide, alphaTest: 0.3 });
  for (const [w, x, z, ry] of [[22, 0, 4, 0], [22, 0, -12, 0], [16, 11, -4, Math.PI / 2], [16, -11, -4, Math.PI / 2]]) {
    const f = mesh(new THREE.PlaneGeometry(w, 2.4), fm, x, RY + 1.2, z, scene); f.rotation.y = ry;
    box(ry ? 0.15 : w, 0.4, ry ? w : 0.15, texMat(TEX.concrete([2, 0.2])), x, RY + 0.2, z, scene); }
  box(4, 3, 3, texMat(wallTex('stairhut', { base: '#cfc6bc', floors: 1, cols: 1, door: true })), -7.5, RY + 1.5, 1.5, scene);
  mesh(new THREE.CylinderGeometry(1.4, 1.4, 2.6, 16), lam('#6a8aa0'), -7.5, RY + 4.6, -9.5, scene);
  for (const [x, z] of [[-8.5, -10.4], [-6.5, -10.4], [-8.5, -8.6], [-6.5, -8.6]]) box(0.15, 3.3, 0.15, lam('#4a4a50'), x, RY + 1.65, z, scene);
  for (let i = 0; i < 4; i++) { box(1.0, 0.8, 0.7, lam('#dcdcd8'), 6 + i * 1.2, RY + 0.4, -11, scene); const fan = mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.05, 12), lam('#8a8a88'), 6 + i * 1.2, RY + 0.41, -10.63, scene); fan.rotation.x = Math.PI / 2; }
  mesh(new THREE.CylinderGeometry(0.04, 0.04, 6, 5), lam('#8a8a90'), 9.5, RY + 3, 2.5, scene);
  const dish = mesh(new THREE.SphereGeometry(0.5, 12, 6, 0, Math.PI * 2, 0, Math.PI / 3), lam('#e8e8e8', { side: THREE.DoubleSide }), 8.5, RY + 1.6, 3, scene); dish.rotation.x = 1.9;
  for (const x of [-9.5, 9.6]) plantPot(scene, x, RY, -1, 1.4);
  lineBetween(scene, V3(-10.5, RY + 1.9, -6), V3(-3, RY + 1.9, -6), '#d8d8d8');
  for (let i = 0; i < 6; i++) box(0.5, rr(0.4, 0.8), 0.02, lam(pick(['#f4f4f8', '#6a8ad0', '#e05a5a', '#f0d060'])), -9.8 + i * 1.2, RY + 1.6, -6, scene);
  box(1.6, 1.2, 0.05, lam('#e0a020'), 2, RY + 0.6, -11.8, scene);
  cityField(scene, { x0: -900, x1: 900, z0: 30, z1: -1500, y: 0, count: 1500, seed: 19, tallFrac: 0.35, hTallMin: 28, hTallMax: 85, wMin: 12, wMax: 26, lit: 0.5, flat: true,
    skip: (x, z) => Math.abs(x) < 45 && z > -45, hCap: (x, z) => 30 + Math.max(0, Math.hypot(x, z) - 220) * 0.22 });
  srand(61);
  const neonWords = ['ラーメン', 'カラオケ', '薬', 'ホテル', '居酒屋', '寿司', 'ゲーム', 'カフェ'];
  for (let i = 0; i < 16; i++) {
    const word = pick(neonWords), col = pick(['#ff3060', '#30e0ff', '#ffd040', '#ff8020', '#a060ff', '#40ff90']);
    const nt = T('neon' + word + col, 128, (g, w, h) => { g.fillStyle = '#100810'; g.fillRect(0, 0, w, h); g.shadowColor = col; g.shadowBlur = 10;
      g.fillStyle = col; g.font = `bold ${word.length > 3 ? 26 : 40}px ${JP_FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(word, w / 2, h / 2); });
    const a = rr(-1.2, 1.2), r = rr(60, 260);
    const n = mesh(new THREE.PlaneGeometry(rr(6, 12), rr(3, 5)), basic(0xffffff, { map: nt }), Math.sin(a) * r, rr(14, 30), -Math.cos(a) * r - 30, scene);
    n.lookAt(0, n.position.y, 10);
  }
  tokyoTower(scene, -110, 0, -520, 1.0, 0.6);
  fuji(scene, 600, -40, -3600, 1.6, '#d8c0d0', '#4a3a62');
  const kids = [
    townsperson(scene, 'casual', { shirt: '#f2f2f2', pants: '#2a3a5a', shorts: true }).place(-2.5, RY, -3, 0.6),
    townsperson(scene, 'casual', { shirt: '#e8c040', shorts: true, scale: 0.95 }).place(1.5, RY, -6.5, -2.4),
    townsperson(scene, 'sailor', { scale: 0.92 }).place(4.0, RY, -1.0, -1.6),
    townsperson(scene, 'casual', { shirt: '#3a6ad0', pants: '#202030', shorts: true }).place(2.2, RY, -10.6, 0),
  ];
  const ball = mesh(new THREE.IcosahedronGeometry(0.13, 1), lam('#f4f4f4'), 0, 0, 0, scene);
  const c = cam(52);
  return { scene, cam: c, dur: 1.33, grade: { lift: [0.05, 0.02, 0.05], gain: [1.1, 0.96, 0.88], sat: 1.15, bloom: 0.45, thresh: 0.74, vign: 0.45 },
    update(t) {
      c.position.set(4.2 - t * 0.25, RY + 4.6, 5.2); c.lookAt(-1, RY + 1.6, -24);
      const k = Math.sin(t * 7);
      kids[0].pose({ rlX: -0.9 - 0.8 * Math.max(0, k), rkX: 0.4, llX: 0.3, laX: 0.5, raX: -0.6, lean: 0.1, laZ: 0.4, raZ: 0.4 });
      kids[1].pose({ llX: Math.sin(t * 12) * 0.7, rlX: -Math.sin(t * 12) * 0.7, lkX: 0.6, rkX: 0.6, laX: -Math.sin(t * 12) * 0.6, raX: Math.sin(t * 12) * 0.6, lean: 0.2 });
      kids[1].root.position.x = 1.5 - t * 1.5;
      kids[2].pose({ crouch: 0.1, laZ: 0.6, raZ: 0.6, lean: 0.2 });
      kids[3].pose({ crouch: 0.2, laZ: 0.9, raZ: 0.9, laX: -0.4, raX: -0.4, llZ: 0.3, rlZ: 0.3 });
      const u = t / 1.33; ball.position.set(-2.2 + 3.4 * u, RY + 0.13 + Math.sin(u * Math.PI) * 1.6, -2.6 - 3.4 * u);
    } };
});
