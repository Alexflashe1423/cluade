// "how japan must feel like:" — 7 shots following the style bible beat table.
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
function cam(fov = 55) { return new THREE.PerspectiveCamera(fov, OUT_W / OUT_H, 0.25, 9000); }
function groundTex(key, base, vary, rep, extra) {
  return canvasTex(key, 64, 64, (g, w, h) => { noiseFill(g, w, h, base, vary, 500, 3, key.length * 3); if (extra) extra(g, w, h); }, rep);
}
function plane(w, d, mat, x = 0, y = 0, z = 0, parent) { const m = mesh(new THREE.PlaneGeometry(w, d), mat, x, y, z, parent); m.rotation.x = -Math.PI / 2; return m; }
function kite(parent, col, s = 1) {
  const g = new THREE.Group(); parent.add(g);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 0, -0.7, 0, 0, 0, -1.2, 0, 0, 1, 0, 0, -1.2, 0, 0.7, 0, 0], 3));
  geo.computeVertexNormals();
  mesh(geo, basic(col, { side: THREE.DoubleSide }), 0, 0, 0, g); g.scale.setScalar(s);
  for (let i = 0; i < 4; i++) box(0.12, 0.25, 0.02, basic('#ffffff'), Math.sin(i) * 0.1, -1.5 - i * 0.4, 0, g);
  return g;
}
function lineBetween(parent, a, b, col = '#e8e8e8') {
  const geo = new THREE.BufferGeometry().setFromPoints([a, b]); const l = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: col })); parent.add(l); return l;
}
function wires(scene, pts, col = '#202020') { for (let i = 0; i < pts.length - 1; i++) lineBetween(scene, pts[i], pts[i + 1], col); }

const SHOTS = [];

// ---------------------------------------------------------------- 1. HOOK: kite on a hillside terrace, pagoda + Fuji
SHOTS.push(() => {
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog('#b9d1e6', 60, 2600);
  const sunDir = V3(0.5, 0.75, 0.45);
  sky(scene, '#4f8ad6', '#a9cdef', '#c9dcec', V3(0.6, 0.5, -0.6), '#fff4d8', 0.01, 0.15);
  lights(scene, sunDir, '#fff0d8', 1.05, '#bcd4f0', '#8a7a68', 0.75);
  const stone = groundTex('stone', '#a8a090', 0.18, [6, 6], (g) => { g.strokeStyle = 'rgba(60,50,40,0.35)'; for (let i = 0; i < 64; i += 16) { g.beginPath(); g.moveTo(0, i); g.lineTo(64, i); g.stroke(); } });
  plane(30, 14, lam(0xffffff, { map: stone }), 0, 0, 0.9, scene);
  const wallT = groundTex('wall', '#b4aa98', 0.2, [6, 1]);
  box(16, 0.95, 0.6, lam(0xffffff, { map: wallT }), 2, 0.47, -6.3, scene);
  // slope + valley
  const SL = 0.25, hy = (z) => Math.max(-70, (z + 6.5) * SL);
  const slope = mesh(new THREE.PlaneGeometry(600, 290), lam(0xffffff, { map: groundTex('hill', '#7a8a58', 0.25, [40, 20]) }), 0, hy(-150), -150, scene);
  slope.rotation.x = -Math.PI / 2 - Math.atan(SL);
  plane(5000, 3000, lam('#8e9a84'), 0, -70.2, -1600, scene);
  srand(4);
  cityField(scene, { x0: -200, x1: 200, z0: -12, z1: -290, yAt: (x, z) => hy(z) - 0.5, count: 900, seed: 7, tallFrac: 0.04, wMin: 5, wMax: 9,
    roofs: ['#4a5466', '#5a6a80', '#6a3e34', '#3e4656', '#7a7a76'], skip: (x, z) => x > -40 && x < -8 && z < -44 && z > -80, hCap: (x, z) => Math.max(2.5, -(z + 6.5) * 0.12) });
  cityField(scene, { x0: -1100, x1: 1100, z0: -290, z1: -1600, y: -70, count: 1400, seed: 8, tallFrac: 0.12, hTallMax: 45 });
  for (let i = 0; i < 26; i++) { const z = rr(-44, -80), x = rr(-40, -8); cherryTree(scene, x, hy(z) - 0.5, z, rr(1.6, 2.4), pick(['#f6b8cc', '#f0a8bf', '#fbd0dc'])); }
  for (let i = 0; i < 50; i++) { const z = rr(-12, -200), x = rr(-150, 150); cherryTree(scene, x, hy(z) - 0.5, z, rr(1.3, 2.0), pick(['#f6b8cc', '#f8c4d4'])); }
  pagoda(scene, -24, hy(-62) - 0.5, -62, 2.4);
  fuji(scene, 380, -70, -2600, 1.25);
  // people (backs to camera, looking at the view)
  const kid = person(scene, { shirt: '#f2f2f2', pants: '#3a5a8a', shorts: true, sleeves: false, skin: '#e2b48e' }).place(-0.7, 0, -2.6, Math.PI);
  const b1 = person(scene, { shirt: '#d84a3a', pants: '#2a2a3a', skin: '#e6b892', scale: 0.92 }).place(1.4, 0.95, -6.35, Math.PI);
  const b2 = person(scene, { shirt: '#f0f0f0', pants: '#3a3a4a', skin: '#dcae88', cap: '#2a4a8a', scale: 0.92 }).place(2.2, 0.95, -6.35, Math.PI);
  b1.pose(SIT); b2.pose(Object.assign({}, SIT, { look: 0.3 }));
  const k1 = kite(scene, '#d82a2a', 1.4);
  const small = [];
  for (let i = 0; i < 6; i++) { const k = kite(scene, pick(['#3a6ad8', '#e8c020', '#d84a8a', '#30a860']), 0.9); k.position.set(rr(-120, 120), rr(40, 90), rr(-200, -320)); small.push(k); }
  const str = lineBetween(scene, V3(0, 0, 0), V3(1, 1, 1), '#f0f0f0');
  const c = cam(58);
  return { scene, cam: c, dur: 1.79, grade: { lift: [0.02, 0.03, 0.05], gain: [1.03, 1.0, 0.96], sat: 1.15, bloom: 0.3 },
    update(t) {
      c.position.set(0.4 + t * 0.18, 3.6, 3.2); c.lookAt(1.2, -4, -60);
      kid.pose({ laX: -2.7 + Math.sin(t * 6) * 0.15, raX: -2.4, leX: -0.3, nod: -0.5, lean: -0.1, laZ: 0.1, raZ: 0.15 });
      k1.position.set(5 + Math.sin(t * 1.7) * 0.6, 10.5 + Math.sin(t * 2.3) * 0.4, -20); k1.rotation.z = Math.sin(t * 2.1) * 0.25;
      kid.root.updateMatrixWorld(true);
      const hand = V3(); kid.la.mid.children[1].getWorldPosition(hand);
      str.geometry.setFromPoints([hand, k1.position.clone().add(V3(0, -0.9, 0))]);
      small.forEach((k, i) => { k.rotation.z = Math.sin(t * 2 + i) * 0.3; });
    } };
});

// ---------------------------------------------------------------- 2. POV bicycle down a Kamakura hill to the sea
SHOTS.push(() => {
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog('#bcd6ea', 50, 3000);
  sky(scene, '#4a88d8', '#a8d0f0', '#d0e4f0', V3(-0.3, 0.6, -1), '#fff8e0', 0.012, 0.2);
  lights(scene, V3(-0.6, 0.8, 0.2), '#fff2dc', 1.05, '#bcd6f2', '#8a7c6a', 0.7);
  const SL = 0.16, yAt = (z) => z * SL;                               // descends toward -z
  const tilt = -Math.PI / 2 + Math.atan(SL);
  const base = mesh(new THREE.PlaneGeometry(200, 420), lam('#66615a', { side: THREE.DoubleSide }), 0, yAt(-170) - 0.05, -170, scene); base.rotation.x = tilt;
  const road = mesh(new THREE.PlaneGeometry(8, 360), lam(0xffffff, { map: groundTex('asphalt', '#6a6668', 0.15, [1, 70], (g) => { g.fillStyle = '#e8e4d8'; g.fillRect(0, 0, 2, 64); g.fillRect(62, 0, 2, 64); }) }), 0, yAt(-170), -170, scene);
  road.rotation.x = tilt;
  srand(9);
  const walls = ['#f2ece0', '#e8e2d6', '#dfe6ea', '#f4e8d8', '#c9d4c8'];
  for (const s of [-1, 1]) for (let z = 6; z > -300; z -= rr(6, 10)) {
    const w = rr(5, 9), h = rr(5, 9), x = s * (5.2 + w / 2 + rr(0, 1));
    const ft = facadeTex('kam' + (Math.floor(rnd() * 4)), pick(walls), '#4a5a68', 0, { cols: 2, rows: 3, laundry: true });
    box(w, h, rr(5, 8), lam(0xffffff, { map: ft }), x, yAt(z) + h / 2, z, scene);
    const rf = mesh(new THREE.CylinderGeometry(w * 0.62, w * 0.62, 7, 3), lam(pick(['#4a5262', '#5a4038', '#3a4a5a'])), x, yAt(z) + h + 1.0, z, scene);
    rf.rotation.z = Math.PI / 2; rf.rotation.y = Math.PI / 2; rf.scale.set(1, 1, 0.5);
    if (rnd() < 0.3) pine(scene, s * 5.6, yAt(z), z - 3, 1.2);
  }
  const poles = [];
  for (let z = 2; z > -300; z -= 18) { const p = mesh(new THREE.CylinderGeometry(0.14, 0.18, 9, 6), lam('#7a7468'), 4.9, yAt(z) + 4.5, z, scene); poles.push(V3(4.9, yAt(z) + 8.6, z)); box(1.6, 0.12, 0.12, lam('#5a5448'), 4.9, yAt(z) + 8.2, z, scene); }
  wires(scene, poles); wires(scene, poles.map(p => p.clone().add(V3(-0.7, -0.4, 0))));
  // sea, island, Fuji
  const sea = plane(8000, 4000, lam('#3f78b0'), 0, yAt(-330) - 1, -2300, scene);
  const isl = mesh(new THREE.SphereGeometry(60, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), lam('#3d6a3e'), 40, yAt(-300) - 2, -900, scene); isl.scale.set(1.6, 0.6, 1);
  fuji(scene, -500, yAt(-330) - 1, -3600, 0.9);
  // handlebars rig attached to camera
  const c = cam(72); scene.add(c);
  const bars = new THREE.Group(); c.add(bars); bars.position.set(0, -0.46, -0.78); bars.rotation.x = 0.25;
  const metal = lam('#c8c8d0'), blk = lam('#1a1a1e'), skin = lam('#e0b090'), sleeve = lam('#2a3a6a');
  const bar = mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.1, 8), metal, 0, 0, 0, bars); bar.rotation.z = Math.PI / 2;
  for (const s of [-1, 1]) {
    const gr = mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.18, 8), blk, s * 0.5, 0, 0, bars); gr.rotation.z = Math.PI / 2;
    box(0.11, 0.08, 0.13, skin, s * 0.5, 0.03, 0.0, bars);
    const arm = box(0.12, 0.12, 0.6, sleeve, s * 0.56, 0.06, 0.34, bars); arm.rotation.x = 0.25;
  }
  mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.4, 8), metal, 0, -0.18, 0.02, bars);
    return { scene, cam: c, dur: 0.92, grade: { lift: [0.02, 0.03, 0.05], gain: [1.03, 1.0, 0.96], sat: 1.18, bloom: 0.25 },
    update(t) {
      const z = 2 - t * 11; c.position.set(0.6 + Math.sin(t * 9) * 0.02, yAt(z) + 1.45 + Math.abs(Math.sin(t * 14)) * 0.025, z);
      c.lookAt(0.3, yAt(z - 40) - 2.0, z - 40); c.rotateZ(Math.sin(t * 3) * 0.03);
    } };
});

// ---------------------------------------------------------------- 3. TAIKO drummers at a shrine festival (over-the-shoulder)
SHOTS.push(() => {
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog('#d8d0c0', 40, 600);
  sky(scene, '#5a90d8', '#b6d4ee', '#e0e4e8', V3(-0.8, 0.45, -0.4), '#fff0d0', 0.012, 0.25);
  lights(scene, V3(-0.8, 0.6, 0.5), '#ffe6c4', 1.1, '#c4d6ee', '#8a7a64', 0.7);
  plane(120, 120, lam(0xffffff, { map: groundTex('gravel', '#c4beb2', 0.22, [24, 24]) }), 0, 0, -20, scene);
  // shrine hall
  const wood = lam(0xffffff, { map: facadeTex('shrine', '#8a3a24', '#3a2418', 0, { cols: 5, rows: 2 }) });
  box(22, 6, 10, wood, 0, 3, -30, scene);
  const roof = mesh(new THREE.CylinderGeometry(9, 9, 26, 3), lam('#3d4f48'), 0, 10.5, -30, scene); roof.rotation.z = Math.PI / 2; roof.rotation.x = Math.PI / 2; roof.scale.set(1, 1, 0.45);
  box(23, 0.6, 11, lam('#2a2a2a'), 0, 6.2, -30, scene);
  for (let i = -3; i <= 3; i++) mesh(new THREE.CylinderGeometry(0.3, 0.3, 6, 8), lam('#c23a22'), i * 3.2, 3, -24.6, scene);
  torii(scene, -11, 0, -16, 1.05);
  for (let i = 0; i < 12; i++) { pine(scene, rr(-40, 40), 0, rr(-45, -36), rr(2.5, 4)); }
  // lantern strings
  for (const zz of [-8, -14]) {
    const pts = []; for (let x = -14; x <= 14; x += 1.6) pts.push(V3(x, 6.2 - 0.5 * Math.cos(x / 9), zz));
    wires(scene, pts, '#303030');
    pts.forEach((p, i) => { const l = mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.36, 10), lam(i % 2 ? '#e83a2a' : '#f4ece0', { emissive: C(i % 2 ? '#ff4020' : '#ffe0a0'), emissiveIntensity: 0.55 }), p.x, p.y - 0.4, p.z, scene); });
  }
  // drummers + drums
  const drummers = [];
  [-3.2, 0, 3.2].forEach((x, i) => {
    const d = person(scene, { shirt: '#24346e', happi: true, pants: '#f0ece4', shorts: true, headband: '#f4f4f4', skin: '#dcac86', sleeves: false }).place(x - 1.0, 0, -4, Math.PI / 2);
    const drum = new THREE.Group(); drum.position.set(x + 0.05, 1.05, -4); drum.rotation.z = Math.PI / 2; scene.add(drum);
    mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.8, 18), lam('#7a4a28'), 0, 0, 0, drum);
    mesh(new THREE.CylinderGeometry(0.64, 0.64, 0.05, 18), lam('#efe6d0'), 0, 0.42, 0, drum); mesh(new THREE.CylinderGeometry(0.64, 0.64, 0.05, 18), lam('#efe6d0'), 0, -0.42, 0, drum);
    box(1.1, 0.08, 0.08, lam('#3a2a1e'), 0.7, 0, 0.45, drum); box(1.1, 0.08, 0.08, lam('#3a2a1e'), 0.7, 0, -0.45, drum);
    const stick = (arm) => { const s = mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.45, 6), lam('#e8d8b0'), 0, -0.48, 0.12, arm.mid); s.rotation.x = 1.2; };
    stick(d.la); stick(d.ra);
    drummers.push({ d, ph: i * 0.7 });
  });
  // crowd ring
  srand(21);
  const crowd = [];
  for (let i = 0; i < 26; i++) {
    const a = Math.PI * (0.05 + 0.9 * (i / 25)), r = rr(6.5, 8.5);
    const x = Math.cos(a) * r * 1.4, z = -4 - Math.sin(a) * r;
    const p = person(scene, { shirt: pick(['#e8e0f0', '#3a4a7a', '#d86a8a', '#f2f2f2', '#2a6a5a', '#e8a040']), pants: pick(['#2a2a3a', '#3a4a6a', '#d8d0c8']),
      skin: pick(['#e6b892', '#dcae88', '#f0c8a8']), hair: pick(['#141010', '#2a1e18', '#3a2a20']), scale: rr(0.9, 1.05) }).place(x, 0, z, Math.atan2(-x, -4 - z) );
    crowd.push(p);
  }
  // foreground spectator (over-the-shoulder)
  const fg = person(scene, { shirt: '#8a3a2a', skin: '#d8a880', headband: '#2c4a8a', hair: '#141010' }).place(0.62, 0, 5.75, Math.PI);
  const c = cam(52);
  return { scene, cam: c, dur: 1.54, grade: { lift: [0.03, 0.02, 0.03], gain: [1.06, 1.0, 0.92], sat: 1.15, bloom: 0.35 },
    update(t) {
      c.position.set(1.15 - t * 0.12, 1.78, 6.6); c.lookAt(0.0, 1.35, -4);
      drummers.forEach(({ d, ph }) => {
        const s = Math.sin(t * 9 + ph), s2 = Math.sin(t * 9 + ph + Math.PI);
        d.pose({ laX: -1.9 + s * 1.1, raX: -1.9 + s2 * 1.1, leX: -0.5 + s * 0.4, reX: -0.5 + s2 * 0.4, crouch: 0.18, llX: -0.4, lkX: 0.5, rlX: 0.35, lean: 0.2 });
      });
      crowd.forEach((p, i) => p.pose({ laX: i % 3 === 0 ? -0.8 + Math.sin(t * 9 + i) * 0.3 : 0, raX: i % 3 === 0 ? -0.8 - Math.sin(t * 9 + i) * 0.3 : 0, leX: i % 3 === 0 ? -1.4 : 0, reX: i % 3 === 0 ? -1.4 : 0 }));
      fg.pose({ look: -0.15, nod: 0.05 });
    } };
});

// ---------------------------------------------------------------- 4. RIVERSIDE baseball, Skytree skyline
SHOTS.push(() => {
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog('#c4d8ea', 60, 3200);
  sky(scene, '#4d8ad8', '#aacff0', '#d4e6f2', V3(0.5, 0.5, -1), '#fff6dc', 0.012, 0.2);
  lights(scene, V3(0.4, 0.8, 0.6), '#fff2dc', 1.1, '#bcd6f2', '#8a7c62', 0.72);
  plane(200, 80, lam(0xffffff, { map: groundTex('grass', '#6a9a48', 0.2, [30, 12]) }), 0, 0, -10, scene);
  plane(26, 22, lam(0xffffff, { map: groundTex('dirt', '#b89068', 0.2, [6, 6]) }), 0, 0.02, -4, scene);
  plane(0.5, 0.5, basic('#f4f4f4'), 0, 0.04, -9, scene); plane(0.5, 0.5, basic('#f4f4f4'), 6, 0.04, -3, scene);
  const bank = mesh(new THREE.PlaneGeometry(4000, 30), lam('#5f8a40'), 0, -3, -58, scene); bank.rotation.x = -Math.PI / 2 - 0.3;
  plane(4000, 260, lam('#5280b0'), 0, -6, -190, scene);
  // bridge with train
  box(3000, 2.2, 10, lam('#8a8e94'), 0, 12, -230, scene);
  for (let x = -600; x <= 600; x += 60) box(5, 18, 6, lam('#7a7e84'), x, 3, -230, scene);
  const train = new THREE.Group(); scene.add(train);
  for (let i = 0; i < 8; i++) { box(19.4, 3.6, 3.2, lam('#e8eae8'), i * 20, 15, -230, train); box(19.4, 0.5, 3.25, lam('#2a8a4a'), i * 20, 14.6, -230, train); }
  cityField(scene, { x0: -1500, x1: 1500, z0: -330, z1: -1800, y: -6, count: 1100, seed: 12, tallFrac: 0.25, hTallMin: 30, hTallMax: 110, wMin: 10, wMax: 24 });
  // Tokyo Skytree (simplified: tapering shaft + two observation decks)
  const sk = new THREE.Group(); sk.position.set(-260, -6, -2100); scene.add(sk);
  mesh(new THREE.CylinderGeometry(9, 34, 600, 6), lam('#e4ecf2'), 0, 300, 0, sk);
  mesh(new THREE.CylinderGeometry(26, 26, 22, 16), lam('#cfd8e0'), 0, 350, 0, sk); mesh(new THREE.CylinderGeometry(16, 16, 14, 16), lam('#cfd8e0'), 0, 450, 0, sk);
  mesh(new THREE.CylinderGeometry(2, 5, 120, 6), lam('#e8eef2'), 0, 660, 0, sk);
  // players
  const batter = person(scene, { shirt: '#f4f4f4', pants: '#f0f0f0', cap: '#1e3a7a', skin: '#e2b48e' }).place(-1.2, 0, -9, Math.PI / 2);
  const bat = mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.85, 8), lam('#d0b07a'), 0, -0.6, 0.2, batter.la.mid); bat.rotation.x = 1.3;
  const fielder = person(scene, { shirt: '#1e3a7a', pants: '#f0f0f0', cap: '#1e3a7a', skin: '#e6b892' }).place(-0.7, 0, 2.6, Math.PI);
  box(0.16, 0.2, 0.08, lam('#7a4a20'), 0, -0.36, 0.04, fielder.la.mid);
  const runner = person(scene, { shirt: '#d84a3a', pants: '#2a2a3a', skin: '#e2b48e', scale: 0.95 }).place(4, 0, -6, -0.6);
  const catcher = person(scene, { shirt: '#3a3a4a', pants: '#3a3a4a', skin: '#e2b48e', cap: '#202020' }).place(-1.2, 0, -10.3, 0);
  catcher.pose({ crouch: 0.4, llX: -1.6, lkX: 1.9, rlX: -1.6, rkX: 1.9, laX: -1.2, raX: -0.6, lean: 0.4 });
  const ball = mesh(new THREE.SphereGeometry(0.13, 8, 6), basic('#ffffff'), 0, 0, 0, scene);
  const c = cam(55);
  return { scene, cam: c, dur: 1.38, grade: { lift: [0.02, 0.03, 0.05], gain: [1.04, 1.0, 0.95], sat: 1.15, bloom: 0.25 },
    update(t) {
      c.position.set(0.4 + t * 0.15, 1.6, 6.8); c.lookAt(-0.2, 3.2, -10);
      const sw = Math.min(1, t / 0.25);
      batter.pose({ twist: -1.2 + sw * 2.4, laX: -1.6, raX: -1.6, laZ: -0.4, raZ: 0.4, leX: -0.3, crouch: 0.08, llZ: 0.3, rlZ: 0.3 });
      const u = t; ball.position.set(-0.8 + u * 0.6, 1.1 + u * 7.5 - u * u * 3.0, -9 + u * 6.5);
      fielder.pose({ laX: -2.7, leX: -0.4, nod: -0.6, raX: -0.4, crouch: 0.05 });
      runner.root.position.x = 4 + t * 4; runner.pose({ llX: Math.sin(t * 14) * 0.9, rlX: -Math.sin(t * 14) * 0.9, lkX: 0.8, rkX: 0.8, laX: -Math.sin(t * 14) * 0.9, raX: Math.sin(t * 14) * 0.9, lean: 0.3 });
      train.position.x = -200 + t * 60;
    } };
});

// ---------------------------------------------------------------- 5. SHINKANSEN racing past Fuji through rice fields
SHOTS.push(() => {
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog('#c6dcea', 80, 3400);
  sky(scene, '#4888d8', '#a6ccee', '#d0e2ee', V3(-0.4, 0.6, -1), '#fffae8', 0.012, 0.2);
  lights(scene, V3(-0.3, 0.8, 0.7), '#fff4e0', 1.15, '#bcd6f2', '#7a8a5a', 0.7);
  const rice = groundTex('rice', '#5e9a3c', 0.15, [400, 60], (g) => { g.fillStyle = 'rgba(120,170,200,0.45)'; for (let x = 0; x < 64; x += 8) g.fillRect(x, 0, 2, 64); g.fillStyle = 'rgba(40,70,30,0.4)'; g.fillRect(0, 31, 64, 2); });
  plane(16000, 2400, lam(0xffffff, { map: rice }), 4000, 0, -1000, scene);
  // viaduct + track
  box(16000, 1.0, 12, lam('#9a9a98'), 4000, 7.5, 0, scene);
  for (let x = -400; x < 8000; x += 40) box(3, 7.5, 6, lam('#8c8c88'), x, 3.75, 0, scene);
  for (let x = -400; x < 8000; x += 50) { box(0.4, 7, 0.4, lam('#6a6a6a'), x, 11.5, 5.5, scene); box(0.3, 0.3, 11, lam('#6a6a6a'), x, 14.8, 0, scene); }
  // train: 6 cars + long duckbill nose
  const train = new THREE.Group(); scene.add(train);
  const white = lam('#f4f6f8'), blue = lam('#1e3e9a'), win = lam('#203040');
  for (let i = 0; i < 6; i++) {
    const x = -i * 25.5;
    box(25, 3.6, 3.4, white, x, 10.2, 0, train); box(25, 0.3, 3.45, blue, x, 9.3, 0, train);
    box(24, 0.6, 3.45, win, x, 11.0, 0, train);
  }
  const nose = mesh(new THREE.SphereGeometry(1.8, 16, 10), white, 12.5, 10.2, 0, train); nose.scale.set(6.5, 1.0, 0.95);
  const cab = mesh(new THREE.SphereGeometry(1.0, 12, 8), win, 15, 11.2, 0, train); cab.scale.set(2.4, 0.5, 1.2);
  // farmhouses + Fuji
  srand(31); for (let i = 0; i < 60; i++) { const x = rr(-200, 6000), z = rr(-120, -900); box(rr(6, 10), rr(4, 6), rr(6, 10), lam(pick(['#e8e0d0', '#d8d0c4'])), x, 2.5, z, scene); }
  for (let i = 0; i < 80; i++) pine(scene, rr(-200, 6000), 0, rr(-80, -500), rr(2, 3.5));
  fuji(scene, 700, -20, -2600, 1.15);
  const c = cam(46);
  return { scene, cam: c, dur: 0.92, grade: { lift: [0.02, 0.03, 0.05], gain: [1.03, 1.0, 0.95], sat: 1.2, bloom: 0.3 },
    update(t) {
      const tx = t * 85; train.position.x = tx;
      c.position.set(tx - 40 + t * 10, 17, 62); c.lookAt(tx + 10, 22, -300);
    } };
});

// ---------------------------------------------------------------- 6. SUNSET at the floating torii (Miyajima), deer on the shore
SHOTS.push(() => {
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog('#f0a070', 80, 1400);
  const sunDir = V3(0.12, 0.03, -1);
  sky(scene, '#3c3a7c', '#ff9850', '#ffb880', sunDir, '#fff0b0', 0.0045, 0.35);
  lights(scene, V3(0.1, 0.25, -1), '#ffb070', 1.2, '#8a70a0', '#5a3a30', 0.55);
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
  srand(41);
  for (let i = 0; i < 9; i++) { const h = mesh(new THREE.SphereGeometry(rr(80, 160), 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), lam(pick(['#4a3a62', '#3e3456', '#56406a'])), rr(-700, 700), -2, rr(-700, -1000), scene); h.scale.y = rr(0.35, 0.7); }
  const sand = plane(60, 16, lam(0xffffff, { map: groundTex('sand', '#c8a27a', 0.2, [8, 3]) }), 0, 0.15, 6, scene);
  for (let i = 0; i < 6; i++) { const r = mesh(new THREE.DodecahedronGeometry(rr(0.4, 1.0), 0), lam('#5a4a48'), (i % 2 ? 1 : -1) * rr(4, 9), 0.3, rr(0, 5), scene); r.scale.y = 0.6; }
  const p1 = person(scene, { shirt: '#f0f0f0', pants: '#2a3a5a', skin: '#e2b48e' }).place(-1.3, 0.15, 3.0, Math.PI); p1.pose(Object.assign({}, SIT, { look: 0.2 }));
  const p2 = person(scene, { shirt: '#e8a0a0', pants: '#3a3a4a', skin: '#ecc0a0', hair: '#2a1a16', scale: 0.95 }).place(-0.7, 0.15, 3.0, Math.PI); p2.pose(Object.assign({}, SIT, { look: -0.3, nod: 0.1 }));
  const cam_ = person(scene, { shirt: '#3a5a3a', pants: '#d8ccb8', skin: '#e2b48e' }).place(2.2, 0.15, 1.6, Math.PI - 0.2);
  box(0.12, 0.2, 0.02, basic('#101014'), 0, -0.34, 0.05, cam_.la.mid);
  // deer
  const deer = new THREE.Group(); deer.position.set(3.6, 0.15, 3.4); deer.rotation.y = -0.9; scene.add(deer);
  const fur = lam('#9a6a40');
  box(0.35, 0.4, 1.0, fur, 0, 0.75, 0, deer); const dn = box(0.16, 0.5, 0.18, fur, 0, 1.05, 0.45, deer); dn.rotation.x = 0.5;
  box(0.18, 0.18, 0.32, fur, 0, 1.32, 0.62, deer);
  for (const [x, z] of [[-0.12, 0.4], [0.12, 0.4], [-0.12, -0.4], [0.12, -0.4]]) box(0.07, 0.6, 0.07, fur, x, 0.3, z, deer);
  const c = cam(55);
  return { scene, cam: c, dur: 1.58, grade: { lift: [0.04, 0.0, 0.04], gain: [1.1, 0.95, 0.86], sat: 1.18, bloom: 0.45, thresh: 0.75, vign: 0.5 },
    update(t) {
      water.material.uniforms.time.value = t + 3;
      c.position.set(0.6 - t * 0.2, 1.55, 9.5); c.lookAt(0.3, 6.5, -60);
      cam_.pose({ laX: -1.5, raX: -1.4, leX: -0.6, reX: -0.6, laZ: -0.25, raZ: -0.25 });
      deer.children[1].rotation.x = 0.5 + Math.sin(t * 2) * 0.2;
    } };
});

// ---------------------------------------------------------------- 7. TOKYO rooftop at dusk, kids playing football (end shot → freeze)
SHOTS.push(() => {
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog('#e08a6a', 120, 2400);
  const sunDir = V3(-0.55, 0.06, -1);
  sky(scene, '#3a3a80', '#ff8c50', '#ffb27a', sunDir, '#fff0b8', 0.009, 0.8);
  lights(scene, V3(-0.6, 0.35, -0.6), '#ffb070', 1.1, '#8878b0', '#5a3e3a', 0.65);
  const RY = 40;
  plane(22, 16, lam(0xffffff, { map: groundTex('conc', '#a8a09a', 0.18, [5, 4]) }), 0, RY, -4, scene);
  box(22, RY, 16, lam(0xffffff, { map: facadeTex('roofbld', '#c8c0b8', '#3a4050', 0.4, { cols: 4, rows: 8, ac: true }) }), 0, RY / 2, -4, scene);
  for (const [w, d, x, z] of [[22, 0.2, 0, 4], [22, 0.2, 0, -12], [0.2, 16, 11, -4], [0.2, 16, -11, -4]]) box(w, 1.1, d, lam('#7a7a80'), x, RY + 0.55, z, scene);
  mesh(new THREE.CylinderGeometry(1.4, 1.4, 2.6, 14), lam('#6a8aa0'), -7.5, RY + 2.6, -9.5, scene);
  for (const [x, z] of [[-9, -10], [-6, -10]]) box(0.2, 1.4, 0.2, lam('#4a4a50'), x, RY + 0.7, z, scene);
  for (let i = 0; i < 3; i++) box(1.0, 0.8, 0.7, lam('#d8d8d4'), 7 + i * 1.3, RY + 0.4, -11, scene);
  box(1.6, 1.2, 0.05, lam('#e0a020'), 2, RY + 0.6, -11.8, scene);       // makeshift goal (crates)
  cityField(scene, { x0: -900, x1: 900, z0: 30, z1: -1500, y: 0, count: 1400, seed: 19, tallFrac: 0.35, hTallMin: 28, hTallMax: 85, wMin: 10, wMax: 26, lit: 0.45, skip: (x, z) => Math.abs(x) < 45 && z > -45, hCap: (x, z) => 30 + Math.max(0, Math.hypot(x, z) - 220) * 0.22,
    walls: ['#c8c0c8', '#b8b4c0', '#d8ccc4', '#a8a8b8'], roofs: ['#3a3a48', '#4a4050', '#2a2a36'] });
  tokyoTower(scene, -110, 0, -520, 1.0, 0.6);
  fuji(scene, 600, -40, -3600, 1.6, '#d8c0d0', '#4a3a62');
  srand(51);
  const kids = [
    person(scene, { shirt: '#f2f2f2', pants: '#2a3a5a', shorts: true, skin: '#e2b48e' }).place(-2.5, RY, -3, 0.6),
    person(scene, { shirt: '#e8c040', pants: '#2a2a3a', shorts: true, skin: '#e6b892', scale: 0.95 }).place(1.5, RY, -6.5, -2.4),
    person(scene, { shirt: '#d84a3a', pants: '#2a2a3a', shorts: true, skin: '#dcae88', scale: 0.92 }).place(4.0, RY, -1.0, -1.6),
    person(scene, { shirt: '#3a6ad0', pants: '#202030', shorts: true, skin: '#e2b48e' }).place(2.2, RY, -10.6, 0),
  ];
  const ball = mesh(new THREE.IcosahedronGeometry(0.13, 1), lam('#f4f4f4'), 0, 0, 0, scene);
  const c = cam(52);
  return { scene, cam: c, dur: 1.33, grade: { lift: [0.05, 0.01, 0.05], gain: [1.1, 0.95, 0.86], sat: 1.15, bloom: 0.65, thresh: 0.6, vign: 0.5 },
    update(t) {
      c.position.set(6.0 - t * 0.3, RY + 6.5, 8.5); c.lookAt(-1, RY + 2.0, -26);
      const k = Math.sin(t * 7);
      kids[0].pose({ rlX: -0.9 - 0.8 * Math.max(0, k), rkX: 0.4, llX: 0.3, laX: 0.5, raX: -0.6, lean: 0.1, laZ: 0.4, raZ: 0.4 });
      kids[1].pose({ llX: Math.sin(t * 12) * 0.7, rlX: -Math.sin(t * 12) * 0.7, lkX: 0.6, rkX: 0.6, laX: -Math.sin(t * 12) * 0.6, raX: Math.sin(t * 12) * 0.6, lean: 0.2 });
      kids[1].root.position.x = 1.5 - t * 1.5;
      kids[2].pose({ crouch: 0.1, laZ: 0.6, raZ: 0.6, lean: 0.2 });
      kids[3].pose({ crouch: 0.2, laZ: 0.9, raZ: 0.9, laX: -0.4, raX: -0.4, llZ: 0.3, rlZ: 0.3 });
      const u = t / 1.33; ball.position.set(lerp3(-2.2, 1.2, u), RY + 0.13 + Math.sin(u * Math.PI) * 1.6, lerp3(-2.6, -6.0, u));
    } };
});
function lerp3(a, b, t) { return a + (b - a) * t; }
