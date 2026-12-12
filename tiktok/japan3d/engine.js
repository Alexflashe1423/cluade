// PS2/PS3-era "in-engine cutscene" renderer for the "how [country] must feel like:" series.
// Globals (no modules) so the page can be opened from file:// in headless Chromium.
THREE.ColorManagement.enabled = false;           // legacy, gamma-space colours like 2006 engines

const OUT_W = 720, OUT_H = 1280;                  // final canvas
const RT_W = 360, RT_H = 640;                     // internal render res (PS2-ish), bilinear upscaled

const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(OUT_W, OUT_H);
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);
const rt = new THREE.WebGLRenderTarget(RT_W, RT_H, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true });

// ------------------------------------------------------------------ post shader ("PS2 haze")
const POST = new THREE.ShaderMaterial({
  uniforms: {
    tDiffuse: { value: rt.texture }, res: { value: new THREE.Vector2(RT_W, RT_H) },
    lift: { value: new THREE.Vector3(0, 0, 0) }, gamma: { value: new THREE.Vector3(1, 1, 1) }, gain: { value: new THREE.Vector3(1, 1, 1) },
    sat: { value: 1.12 }, bloom: { value: 0.35 }, thresh: { value: 0.72 }, vign: { value: 0.35 }, time: { value: 0 },
    tint: { value: new THREE.Vector3(1, 1, 1) }, contrast: { value: 1.12 },
  },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform vec2 res; uniform vec3 lift, gamma, gain, tint; uniform float sat, bloom, thresh, vign, time, contrast;
    varying vec2 vUv;
    vec3 bright(vec2 uv){ vec3 c = texture2D(tDiffuse, uv).rgb; float l = max(c.r, max(c.g, c.b)); return c * smoothstep(thresh, 1.0, l); }
    float bayer(vec2 p){ int x = int(mod(p.x, 4.0)), y = int(mod(p.y, 4.0));
      int i = x + y * 4; float m[16];
      m[0]=0.;m[1]=8.;m[2]=2.;m[3]=10.;m[4]=12.;m[5]=4.;m[6]=14.;m[7]=6.;m[8]=3.;m[9]=11.;m[10]=1.;m[11]=9.;m[12]=15.;m[13]=7.;m[14]=13.;m[15]=5.;
      for (int k = 0; k < 16; k++) if (k == i) return m[k] / 16.0; return 0.0; }
    void main(){
      vec2 px = 1.0 / res;
      // PS2 softness: slight 5-tap blur (interlaced/field-render feel)
      vec3 c = texture2D(tDiffuse, vUv).rgb * 0.6
             + (texture2D(tDiffuse, vUv + vec2(px.x, 0.)).rgb + texture2D(tDiffuse, vUv - vec2(px.x, 0.)).rgb
             +  texture2D(tDiffuse, vUv + vec2(0., px.y)).rgb + texture2D(tDiffuse, vUv - vec2(0., px.y)).rgb) * 0.1;
      // cheap bloom: two rings of bright taps
      vec3 b = vec3(0.);
      for (int i = 0; i < 12; i++) { float a = float(i) * 0.5236;
        b += bright(vUv + vec2(cos(a), sin(a)) * px * 4.0);
        b += bright(vUv + vec2(cos(a + .26), sin(a + .26)) * px * 10.0) * 0.8; }
      c += b / 21.6 * bloom * 2.0;
      // grade: lift / gamma / gain, saturation, tint
      c = c * gain + lift * (1.0 - c);
      c = pow(max(c, 0.0), 1.0 / gamma);
      float l = dot(c, vec3(0.299, 0.587, 0.114));
      c = mix(vec3(l), c, sat) * tint;
      c = clamp((c - 0.5) * contrast + 0.5, 0., 1.); c = mix(c, c * c * (3. - 2. * c), 0.35);
      // vignette
      vec2 d = vUv - 0.5; c *= 1.0 - vign * dot(d * vec2(1.0, 0.8), d * vec2(1.0, 0.8)) * 1.6;
      // subtle 4x4 ordered dither to ~6 bits/channel (PS2 16-bit framebuffer flavour)
      c += (bayer(gl_FragCoord.xy * 0.5) - 0.5) / 64.0;
      gl_FragColor = vec4(floor(clamp(c, 0., 1.) * 63.0 + 0.5) / 63.0, 1.0);
    }`,
  depthTest: false, depthWrite: false,
});
const postScene = new THREE.Scene();
postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), POST));
const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

function grade(o) {
  const u = POST.uniforms;
  u.lift.value.set(...(o.lift || [0, 0, 0])); u.gamma.value.set(...(o.gamma || [1, 1, 1])); u.gain.value.set(...(o.gain || [1, 1, 1]));
  u.sat.value = o.sat ?? 1.12; u.bloom.value = o.bloom ?? 0.35; u.thresh.value = o.thresh ?? 0.72; u.vign.value = o.vign ?? 0.35;
  u.tint.value.set(...(o.tint || [1, 1, 1])); u.contrast.value = o.contrast ?? 1.12;
}

// ------------------------------------------------------------------ utils
let _seed = 1;
function srand(s) { _seed = s >>> 0 || 1; }
function rnd() { _seed ^= _seed << 13; _seed >>>= 0; _seed ^= _seed >> 17; _seed ^= _seed << 5; _seed >>>= 0; return (_seed % 100000) / 100000; }
function rr(a, b) { return a + (b - a) * rnd(); }
function pick(a) { return a[Math.floor(rnd() * a.length) % a.length]; }
const C = (h) => new THREE.Color(h);
const lam = (col, o = {}) => new THREE.MeshLambertMaterial(Object.assign({ color: col }, o));
const basic = (col, o = {}) => new THREE.MeshBasicMaterial(Object.assign({ color: col }, o));
function mesh(geo, mat, x = 0, y = 0, z = 0, parent) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (parent) parent.add(m); return m; }
function box(w, h, d, mat, x, y, z, parent) { return mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z, parent); }

const TEXCACHE = {};
function canvasTex(key, w, h, draw, repeat) {
  if (TEXCACHE[key]) return TEXCACHE[key];
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; if (repeat) t.repeat.set(...repeat);
  t.anisotropy = 1; TEXCACHE[key] = t; return t;
}
function noiseFill(g, w, h, base, vary, n = 400, size = 3, seed = 3) {
  srand(seed); g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < n; i++) { const v = rr(-vary, vary); g.fillStyle = `rgba(${v > 0 ? 255 : 0},${v > 0 ? 255 : 0},${v > 0 ? 255 : 0},${Math.abs(v)})`;
    g.fillRect(rr(0, w), rr(0, h), rr(1, size), rr(1, size)); }
}

// facade texture: grid of windows, optional balconies/laundry (low-res, blurry on purpose)
function facadeTex(key, wall, win, lit = 0, opts = {}) {
  return canvasTex(key, 64, 128, (g, w, h) => {
    noiseFill(g, w, h, wall, 0.08, 300, 3, key.length * 7);
    srand(key.length * 13 + 5);
    const cols = opts.cols || 3, rows = opts.rows || 6, mw = w / cols, mh = h / rows;
    for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) {
      const x = k * mw + mw * 0.2, y = r * mh + mh * 0.22;
      g.fillStyle = rnd() < lit ? '#ffd890' : win; g.fillRect(x, y, mw * 0.6, mh * 0.5);
      if (opts.laundry && rnd() < 0.3) { g.fillStyle = pick(['#e8e8f0', '#6a8ad0', '#d05050', '#f0d060']); g.fillRect(x, y + mh * 0.55, mw * 0.5, mh * 0.18); }
      if (opts.ac && rnd() < 0.35) { g.fillStyle = '#d8d8d0'; g.fillRect(x + mw * 0.45, y + mh * 0.5, mw * 0.3, mh * 0.2); }
    }
  });
}

// ------------------------------------------------------------------ sky dome + sun
function sky(scene, top, mid, bottom, sunDir, sunCol, sunSize = 0.02, glow = 0.25) {
  const mat = new THREE.ShaderMaterial({
    uniforms: { top: { value: C(top) }, mid: { value: C(mid) }, bot: { value: C(bottom) }, sd: { value: sunDir.clone().normalize() },
      sc: { value: C(sunCol) }, ss: { value: sunSize }, gl: { value: glow } },
    vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
    fragmentShader: `uniform vec3 top, mid, bot, sc, sd; uniform float ss, gl; varying vec3 vP;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
        return mix(mix(hash(i), hash(i + vec2(1,0)), f.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y); }
      void main(){ float h = vP.y; vec3 c = h > 0.0 ? mix(mid, top, pow(clamp(h * 1.6, 0., 1.), 0.7)) : mix(mid, bot, clamp(-h * 6., 0., 1.));
        float d = dot(normalize(vP), sd); c += sc * (smoothstep(1. - ss, 1. - ss * 0.6, d) * 1.1 + pow(max(d, 0.), 40.) * gl + pow(max(d,0.), 8.) * gl * 0.15);
        // painted clouds: fbm on a plane above the camera, fading toward the zenith and the horizon
        vec2 q = vP.xz / (vP.y + 0.12) * 1.6;
        float n = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { n += a * vnoise(q); q *= 2.1; a *= 0.5; }
        float cl = smoothstep(0.52, 0.78, n) * smoothstep(0.02, 0.12, h) * (1.0 - smoothstep(0.35, 0.7, h));
        c = mix(c, mix(vec3(1.0), sc, 0.35) * 0.95 + c * 0.15, cl * 0.75);
        gl_FragColor = vec4(c, 1.); }`,
    side: THREE.BackSide, depthWrite: false, fog: false,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(4000, 32, 16), mat); m.renderOrder = -1; scene.add(m); return m;
}

function lights(scene, sunDir, sunCol, sunI, ambSky, ambGround, ambI, sh) {
  const h = new THREE.HemisphereLight(ambSky, ambGround, ambI); scene.add(h);
  const d = new THREE.DirectionalLight(sunCol, sunI);
  const c = sh ? sh.c : new THREE.Vector3();
  d.position.copy(c).add(sunDir.clone().normalize().multiplyScalar(300)); d.target.position.copy(c); scene.add(d); scene.add(d.target);
  if (sh) {
    d.castShadow = true; d.shadow.mapSize.set(sh.map || 2048, sh.map || 2048);
    const cam = d.shadow.camera; cam.left = -sh.s; cam.right = sh.s; cam.top = sh.s; cam.bottom = -sh.s; cam.near = 1; cam.far = 900;
    d.shadow.bias = -0.0004; d.shadow.normalBias = 0.04; d.shadow.radius = 2;
  }
  return d;
}
// enable shadows on every lit mesh once a scene is built
function finalize(scene) {
  scene.traverse((o) => {
    if (!o.isMesh) return;
    const m = Array.isArray(o.material) ? o.material[0] : o.material;
    if (m && m.isMeshLambertMaterial) { o.castShadow = true; o.receiveShadow = true; }
  });
  return scene;
}

// ------------------------------------------------------------------ landmarks
function fuji(scene, x, y, z, s = 1, snow = '#f4f2f8', rock = '#7a88a6', haze = null, hazeAmt = 0) {
  const geo = new THREE.ConeGeometry(1150 * s, 300 * s, 64, 14, true);
  const pos = geo.attributes.position, cols = [];
  const cS = C(snow), cR = C(rock), tmp = new THREE.Color();
  srand(11);
  for (let i = 0; i < pos.count; i++) {
    const yy = pos.getY(i) / (420 * s) + 0.5;                 // 0 bottom .. 1 top
    const ang = Math.atan2(pos.getZ(i), pos.getX(i));
    const line = 0.66 + 0.08 * Math.sin(ang * 9) + 0.05 * Math.sin(ang * 23) + 0.03 * Math.sin(ang * 51);
    // concave Fuji profile: pull lower rings outward
    const k = Math.pow(1 - yy, 2.2) * 0.55; pos.setX(i, pos.getX(i) * (1 + k)); pos.setZ(i, pos.getZ(i) * (1 + k));
    if (yy > 0.96) { pos.setY(i, 0.46 * 300 * s); }        // flat crater top
    tmp.copy(yy > line ? cS : cR); if (yy <= line) tmp.lerp(C('#9aa6c0'), yy * 0.7);
    if (haze) tmp.lerp(C(haze), hazeAmt * (yy > line ? 0.45 : 1));
    cols.push(tmp.r, tmp.g, tmp.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); geo.computeVertexNormals();
  return mesh(geo, lam(0xffffff, { vertexColors: true }), x, y + 150 * s, z, scene);
}

function pagoda(parent, x, y, z, s = 1) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); parent.add(g);
  const red = lam('#c8402c'), roof = lam('#3a3a44'), white = lam('#e8e0d0');
  let h = 0;
  for (let i = 0; i < 5; i++) {
    const w = 6 - i * 0.8;
    box(w * 0.7, 2.2, w * 0.7, i % 2 ? red : red, 0, h + 1.1, 0, g);
    box(w * 0.5, 0.8, w * 0.72, white, 0, h + 1.5, 0, g);
    const r = mesh(new THREE.ConeGeometry(w * 0.95, 1.4, 4, 1, true), roof, 0, h + 2.7, 0, g); r.rotation.y = Math.PI / 4;
    const r2 = mesh(new THREE.ConeGeometry(w * 0.95, 0.25, 4), lam('#26262c'), 0, h + 2.05, 0, g); r2.rotation.y = Math.PI / 4;
    h += 2.7;
  }
  mesh(new THREE.CylinderGeometry(0.08, 0.15, 4, 6), lam('#b09050'), 0, h + 2, 0, g);
  return g;
}

function torii(parent, x, y, z, s = 1, col = '#d63a22') {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); parent.add(g);
  const red = lam(col), black = lam('#1e1a1a');
  for (const sx of [-2.2, 2.2]) { mesh(new THREE.CylinderGeometry(0.32, 0.38, 8, 10), red, sx, 4, 0, g); mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.6, 10), black, sx, 0.3, 0, g); }
  box(5.6, 0.45, 0.5, red, 0, 6.6, 0, g);                           // nuki
  const kas = box(7.6, 0.5, 0.8, red, 0, 7.9, 0, g);                  // kasagi
  box(8.0, 0.35, 0.9, black, 0, 8.3, 0, g);
  box(0.5, 1.3, 0.4, red, 0, 7.2, 0, g);                              // gakuzuka
  return g;
}

function tokyoTower(parent, x, y, z, s = 1, lit = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); parent.add(g);
  const o = lam('#e8532a', { emissive: C('#ff6a20'), emissiveIntensity: lit }), w = lam('#f0ece6', { emissive: C('#ffd0a0'), emissiveIntensity: lit * 0.6 });
  const segs = 10;
  for (let i = 0; i < segs; i++) {
    const t0 = i / segs, t1 = (i + 1) / segs;
    const r0 = 30 * Math.pow(1 - t0, 2.2) + 2, r1 = 30 * Math.pow(1 - t1, 2.2) + 2;
    const m = mesh(new THREE.CylinderGeometry(r1, r0, 333 / segs * 0.62, 4, 1, true), i % 2 ? w : o, 0, (t0 + 0.5 / segs) * 333 * 0.62, 0, g);
    m.rotation.y = Math.PI / 4; m.material.side = THREE.DoubleSide;
    m.material.wireframe = i < 4;                                     // lattice legs
  }
  box(14, 6, 14, w, 0, 125, 0, g); box(8, 4, 8, w, 0, 170, 0, g);
  mesh(new THREE.CylinderGeometry(0.6, 1.5, 120, 6), o, 0, 260, 0, g);
  return g;
}

function cherryTree(parent, x, y, z, s = 1, col = '#f4b6c8') {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); parent.add(g);
  mesh(new THREE.CylinderGeometry(0.15, 0.3, 3, 6), lam('#4a3430'), 0, 1.5, 0, g);
  const m = lam(col);
  for (let i = 0; i < 6; i++) mesh(new THREE.IcosahedronGeometry(rr(1.0, 1.6), 0), m, rr(-1.3, 1.3), rr(2.8, 4.0), rr(-1.3, 1.3), g);
  return g;
}

function pine(parent, x, y, z, s = 1, col = '#2f5a3a') {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); parent.add(g);
  mesh(new THREE.CylinderGeometry(0.12, 0.2, 2, 5), lam('#3e2c24'), 0, 1, 0, g);
  for (let i = 0; i < 3; i++) mesh(new THREE.ConeGeometry(1.4 - i * 0.35, 1.8, 7), lam(col), 0, 2 + i * 1.0, 0, g);
  return g;
}

// field of small Japanese houses/apartments via instancing (one draw call per material)
function cityField(scene, o) {
  srand(o.seed || 5);
  const n = o.count || 600; const geo = new THREE.BoxGeometry(1, 1, 1);
  const variants = 3, walls = [], counts = [0, 0, 0];
  const mats = [0, 1, 2].map((v) => lam(0xffffff, { map: wallTex('city' + v + (o.lit || 0) + (o.flat ? 'f' : ''),
    { base: '#ffffff', floors: o.flat ? 6 : 2, cols: o.flat ? 4 : 2, balcony: v !== 1, ac: true, lit: o.lit || 0 }) }));
  for (let v = 0; v < variants; v++) walls.push(new THREE.InstancedMesh(geo, mats[v], n));
  const roofGeo = o.flat ? new THREE.BoxGeometry(1, 1, 1) : hipRoofGeo(1.0, 0.72, 0.32);
  const roofMat = o.flat ? lam(0xffffff, { map: TEX.concrete([1, 1]) }) : lam(0xffffff, { map: TEX.roofTiles('#8a8a8a', 'city', [1, 1]) });
  const roofs = new THREE.InstancedMesh(roofGeo, roofMat, n);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), p = new THREE.Vector3(), col = new THREE.Color();
  const roofCols = o.roofs || (o.flat ? ['#a8a098', '#989088', '#b0a8a0'] : ['#5a6a88', '#4a5470', '#8a5040', '#7a7a7a', '#3e6a80', '#6a4e44']);
  const wallCols = o.walls || ['#ffffff', '#f6eedf', '#e6eaf0', '#f6ecdc', '#e0e6e0', '#f0e0cc'];
  for (let i = 0; i < n; i++) {
    let x = rr(o.x0, o.x1), z = rr(o.z0, o.z1);
    for (let k = 0; k < 20 && o.skip && o.skip(x, z); k++) { x = rr(o.x0, o.x1); z = rr(o.z0, o.z1); }
    const tall = rnd() < (o.tallFrac ?? 0.15);
    const w = rr(o.wMin || 6, o.wMax || 12), d = rr(6, 12); let h = tall ? rr(o.hTallMin || 20, o.hTallMax || 60) : rr(5, 10);
    if (o.hCap) h = Math.min(h, o.hCap(x, z));
    const y = (o.yAt ? o.yAt(x, z) : o.y || 0);
    const rot = (o.rot ?? 0) + (rnd() < 0.5 ? 0 : Math.PI / 2) * (o.jitterRot === false ? 0 : 1) * 0 + rr(-0.06, 0.06);
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rot);
    const v = i % variants, idx = counts[v]++;
    p.set(x, y + h / 2, z); sc.set(w, h, d); m.compose(p, q, sc); walls[v].setMatrixAt(idx, m); walls[v].setColorAt(idx, col.set(pick(wallCols)));
    if (o.flat || tall) { p.set(x, y + h + 0.3, z); sc.set(w * 1.02, 0.6, d * 1.02); }
    else { p.set(x, y + h, z); sc.set(w * 1.18, 5.5, d * 1.18 / 0.72); }
    m.compose(p, q, sc); roofs.setMatrixAt(i, m); roofs.setColorAt(i, col.set(pick(roofCols)));
  }
  walls.forEach((wm, v) => { wm.count = counts[v]; scene.add(wm); }); scene.add(roofs);
  return { walls, roofs };
}

// ------------------------------------------------------------------ low-poly person rig
function person(parent, o = {}) {
  const S = o.scale || 1;
  const skin = lam(o.skin || '#e0b090'), shirt = lam(o.shirt || '#f0f0f0'), pants = lam(o.pants || '#2a3a5a'), hair = lam(o.hair || '#1a1414'), shoe = lam(o.shoe || '#e8e8e8');
  const root = new THREE.Group(); root.scale.setScalar(S); parent.add(root);
  const hips = new THREE.Group(); hips.position.y = 0.92; root.add(hips);
  const pel = mesh(new THREE.CylinderGeometry(0.16, 0.17, 0.18, 10), pants, 0, 0, 0, hips); pel.scale.z = 0.7;
  const torso = new THREE.Group(); hips.add(torso);
  const ch = mesh(new THREE.CylinderGeometry(0.215, 0.165, 0.52, 10), shirt, 0, 0.3, 0, torso); ch.scale.z = 0.66;
  if (o.happi) { const tr = mesh(new THREE.CylinderGeometry(0.155, 0.155, 0.07, 10), lam('#f0ece0'), 0, 0.09, 0, torso); tr.scale.z = 0.66; }
  const neck = new THREE.Group(); neck.position.y = 0.58; torso.add(neck);
  mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.1, 8), skin, 0, 0.02, 0, neck);
  const head = new THREE.Group(); head.position.y = 0.17; head.scale.setScalar(1.12); neck.add(head);
  const hd = mesh(new THREE.SphereGeometry(0.115, 12, 10), skin, 0, 0, 0.0, head); hd.scale.set(0.92, 1.12, 1.0);
  mesh(new THREE.SphereGeometry(0.03, 6, 5), skin, 0, -0.01, 0.11, head);                            // nose
  for (const sx of [-0.04, 0.04]) box(0.025, 0.018, 0.01, basic('#1a1010'), sx, 0.02, 0.105, head);   // eyes
  const hr = mesh(new THREE.SphereGeometry(0.125, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52), hair, 0, 0.012, -0.012, head); hr.scale.set(0.96, 1.15, 1.04);
  const hb = mesh(new THREE.SphereGeometry(0.12, 10, 8), hair, 0, -0.01, -0.035, head); hb.scale.set(0.95, 1.05, 0.9);
  if (o.headband) { const hbd = mesh(new THREE.CylinderGeometry(0.118, 0.118, 0.04, 12), lam(o.headband), 0, 0.055, 0, head); hbd.scale.z = 1.05; }
  if (o.cap) { const cp = mesh(new THREE.SphereGeometry(0.128, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), lam(o.cap), 0, 0.02, -0.005, head); cp.scale.set(0.98, 1.0, 1.05);
    const br = box(0.2, 0.02, 0.13, lam(o.cap), 0, 0.03, 0.16, head); br.rotation.x = -0.15; }
  const limb = (side, isArm) => {
    const top = new THREE.Group(); top.position.set(side * (isArm ? 0.245 : 0.095), isArm ? 0.5 : -0.05, 0); (isArm ? torso : hips).add(top);
    const L = isArm ? 0.29 : 0.43, Wd = isArm ? 0.125 : 0.165;
    mesh(new THREE.CapsuleGeometry(Wd / 2, L - Wd * 0.6, 3, 8), isArm ? (o.sleeves === false ? skin : shirt) : pants, 0, -L / 2, 0, top);
    const mid = new THREE.Group(); mid.position.y = -L; top.add(mid);
    mesh(new THREE.CapsuleGeometry(Wd * 0.44, L - Wd * 0.6, 3, 8), isArm ? skin : (o.shorts ? skin : pants), 0, -L / 2, 0, mid);
    if (isArm) mesh(new THREE.SphereGeometry(0.048, 8, 6), skin, 0, -L - 0.03, 0, mid);
    else { const f = mesh(new THREE.CapsuleGeometry(0.055, 0.13, 3, 6), shoe, 0, -L - 0.03, 0.05, mid); f.rotation.x = Math.PI / 2; }
    return { top, mid };
  };
  const rig = { root, hips, torso, neck, head, la: limb(1, true), ra: limb(-1, true), ll: limb(1, false), rl: limb(-1, false) };
  rig.la.top.rotation.z = 0.08;
  const sh = mesh(new THREE.CircleGeometry(0.38, 14), basic('#000000', { transparent: true, opacity: 0.16, depthWrite: false }), 0, 0.02, 0, root);
  sh.rotation.x = -Math.PI / 2;
  rig.pose = (p) => {
    const g = (k) => p[k] || 0;
    hips.position.y = 0.92 - g('crouch'); torso.rotation.x = g('lean'); torso.rotation.y = g('twist'); head.rotation.x = g('nod'); head.rotation.y = g('look');
    rig.la.top.rotation.x = g('laX'); rig.la.top.rotation.z = 0.1 + g('laZ'); rig.la.mid.rotation.x = g('leX');
    rig.ra.top.rotation.x = g('raX'); rig.ra.top.rotation.z = -0.1 - g('raZ'); rig.ra.mid.rotation.x = g('reX');
    rig.ll.top.rotation.x = g('llX'); rig.ll.mid.rotation.x = g('lkX'); rig.rl.top.rotation.x = g('rlX'); rig.rl.mid.rotation.x = g('rkX');
    rig.ll.top.rotation.z = g('llZ'); rig.rl.top.rotation.z = -g('rlZ');
  };
  rig.place = (x, y, z, ry = 0) => { root.position.set(x, y, z); root.rotation.y = ry; return rig; };
  rig.pose({});
  return rig;
}
const SIT = { crouch: 0.42, llX: -1.5, lkX: 1.5, rlX: -1.5, rkX: 1.5, laX: -0.3, raX: -0.3, leX: -0.6, reX: -0.6 };

// ------------------------------------------------------------------ frame API used by the harness
let CUR = null;
window.setupShot = (i) => { CUR = SHOTS[i](); finalize(CUR.scene); grade(CUR.grade || {}); return CUR.dur; };
window.renderAt = (t) => {
  CUR.update(t);
  POST.uniforms.time.value = t;
  renderer.setRenderTarget(rt); renderer.render(CUR.scene, CUR.cam);
  renderer.setRenderTarget(null); renderer.render(postScene, postCam);
  return renderer.domElement.toDataURL('image/png');
};
