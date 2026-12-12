// High-detail procedural textures (256px canvases). Warm, saturated, PS2/PS3-game palette — never flat grey.
const JP_FONT = '"IPAGothic", "IPAPGothic", sans-serif';

function T(key, size, draw, repeat) {
  const base = canvasTex(key, size, size, (g, w, h) => { srand(hashStr(key)); draw(g, w, h); });
  if (!repeat) return base;
  const t = base.clone(); t.repeat.set(...repeat); t.needsUpdate = true; return t;
}
function hashStr(s) { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function rgba(r, g, b, a) { return `rgba(${r | 0},${g | 0},${b | 0},${a})`; }
function speckle(g, w, h, n, cols, sMin, sMax, alpha = 1) {
  for (let i = 0; i < n; i++) { const c = pick(cols); g.fillStyle = c; g.globalAlpha = alpha * rr(0.4, 1); const s = rr(sMin, sMax); g.fillRect(rr(0, w), rr(0, h), s, s * rr(0.6, 1.4)); }
  g.globalAlpha = 1;
}
function blotches(g, w, h, n, col, rMin, rMax, alpha) {
  for (let i = 0; i < n; i++) { const x = rr(0, w), y = rr(0, h), r = rr(rMin, rMax);
    const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col.replace('A', alpha)); gr.addColorStop(1, col.replace('A', 0));
    g.fillStyle = gr; for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { g.save(); g.translate(dx, dy); g.fillRect(x - r, y - r, 2 * r, 2 * r); g.restore(); } }
}

const TEX = {
  // warm stone-tile terrace with grout + moss in the joints
  stoneTiles: (rep) => T('stoneTiles', 256, (g, w, h) => {
    g.fillStyle = '#5c5444'; g.fillRect(0, 0, w, h);
    const rows = 6;
    for (let r = 0; r < rows; r++) { let x = (r % 2) * -20; const y = r * h / rows;
      while (x < w) { const bw = rr(34, 62); const base = pick(['#b8a88a', '#a89a7e', '#c4b496', '#9e9078', '#b0a084']);
        g.fillStyle = base; g.fillRect(x + 2, y + 2, bw - 4, h / rows - 4);
        g.fillStyle = 'rgba(255,240,210,0.18)'; g.fillRect(x + 2, y + 2, bw - 4, 3);
        g.fillStyle = 'rgba(40,30,20,0.18)'; g.fillRect(x + 2, y + h / rows - 6, bw - 4, 3);
        x += bw; } }
    speckle(g, w, h, 1800, ['#3a3226', '#d8c8a8', '#6a5c48'], 1, 2.5, 0.5);
    blotches(g, w, h, 18, 'rgba(70,96,40,A)', 6, 22, 0.45);                  // moss
    blotches(g, w, h, 14, 'rgba(30,24,18,A)', 10, 30, 0.22);                  // stains
  }, rep),
  asphalt: (rep) => T('asphalt', 256, (g, w, h) => {
    g.fillStyle = '#3e3e46'; g.fillRect(0, 0, w, h);
    speckle(g, w, h, 6000, ['#2a2a30', '#56565e', '#4a4850', '#6a6870'], 1, 2, 0.7);
    blotches(g, w, h, 10, 'rgba(20,20,26,A)', 20, 60, 0.35);
    g.strokeStyle = 'rgba(15,15,18,0.8)'; g.lineWidth = 1.2;
    for (let i = 0; i < 7; i++) { g.beginPath(); let x = rr(0, w), y = rr(0, h); g.moveTo(x, y);
      for (let k = 0; k < 6; k++) { x += rr(-18, 18); y += rr(-18, 18); g.lineTo(x, y); } g.stroke(); }
    g.fillStyle = 'rgba(30,30,36,0.6)'; g.fillRect(rr(0, 150), rr(0, 150), 70, 40);   // patch
  }, rep),
  sidewalk: (rep) => T('sidewalk', 256, (g, w, h) => {
    g.fillStyle = '#8a7c6c'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 32) for (let x = 0; x < w; x += 32) { g.fillStyle = pick(['#c2b29a', '#b4a48c', '#cbbca2', '#a8987e']); g.fillRect(x + 1, y + 1, 30, 30); }
    speckle(g, w, h, 2500, ['#7a6c5c', '#ddd0b8'], 1, 2, 0.5); blotches(g, w, h, 10, 'rgba(60,50,40,A)', 10, 30, 0.25);
  }, rep),
  grass: (rep) => T('grass', 256, (g, w, h) => {
    g.fillStyle = '#4e7a2e'; g.fillRect(0, 0, w, h);
    blotches(g, w, h, 30, 'rgba(110,150,50,A)', 15, 45, 0.5); blotches(g, w, h, 20, 'rgba(40,70,25,A)', 15, 40, 0.5);
    for (let i = 0; i < 9000; i++) { g.strokeStyle = pick(['#6a9a38', '#3e6a24', '#88b048', '#5a8a30', '#a8c060']); g.globalAlpha = rr(0.5, 1);
      const x = rr(0, w), y = rr(0, h); g.beginPath(); g.moveTo(x, y); g.lineTo(x + rr(-1.5, 1.5), y - rr(2, 5)); g.stroke(); }
    g.globalAlpha = 1;
  }, rep),
  mownGrass: (rep) => T('mown', 256, (g, w, h) => {
    g.drawImage(TEX.grass().image, 0, 0); for (let x = 0; x < w; x += 64) { g.fillStyle = (x / 64) % 2 ? 'rgba(255,255,200,0.10)' : 'rgba(0,30,0,0.10)'; g.fillRect(x, 0, 64, h); }
  }, rep),
  dirt: (rep) => T('dirt', 256, (g, w, h) => {
    g.fillStyle = '#b07a4c'; g.fillRect(0, 0, w, h);
    blotches(g, w, h, 30, 'rgba(150,96,56,A)', 15, 50, 0.5); blotches(g, w, h, 20, 'rgba(200,150,100,A)', 10, 40, 0.35);
    speckle(g, w, h, 3500, ['#8a5a34', '#d0a070', '#6a4428', '#e0b888'], 1, 3, 0.6);
    for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(90,60,35,0.25)'; g.beginPath(); g.ellipse(rr(0, w), rr(0, h), 5, 3, rr(0, 3), 0, 7); g.fill(); }
  }, rep),
  gravel: (rep) => T('gravel', 256, (g, w, h) => {
    g.fillStyle = '#b8ac98'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 4500; i++) { const r = rr(1, 3.2); g.fillStyle = pick(['#d8d0c0', '#a89c88', '#ece4d4', '#948870', '#c8bca8']);
      g.beginPath(); g.ellipse(rr(0, w), rr(0, h), r, r * rr(0.6, 1), rr(0, 3), 0, 7); g.fill(); }
    // raked lines (Japanese gravel garden detail)
    g.strokeStyle = 'rgba(80,70,55,0.12)'; for (let y = 0; y < h; y += 8) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  }, rep),
  ishidatami: (rep) => T('ishidatami', 256, (g, w, h) => {
    g.fillStyle = '#5a5248'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 42) { let x = rr(-30, 0); while (x < w) { const bw = rr(50, 80); g.fillStyle = pick(['#9a9286', '#a8a092', '#8e8678', '#b0a898']);
      g.fillRect(x + 3, y + 3, bw - 6, 36); g.fillStyle = 'rgba(255,250,240,0.12)'; g.fillRect(x + 3, y + 3, bw - 6, 3); x += bw; } }
    speckle(g, w, h, 1800, ['#4a4238', '#d0c8b8'], 1, 2, 0.5); blotches(g, w, h, 10, 'rgba(70,90,40,A)', 5, 16, 0.4);
  }, rep),
  sand: (rep) => T('sand', 256, (g, w, h) => {
    g.fillStyle = '#d6b080'; g.fillRect(0, 0, w, h);
    blotches(g, w, h, 25, 'rgba(190,140,90,A)', 15, 50, 0.4);
    g.strokeStyle = 'rgba(150,105,60,0.25)'; for (let y = 0; y < h; y += 9) { g.beginPath(); for (let x = 0; x <= w; x += 8) g.lineTo(x, y + Math.sin(x * 0.08 + y) * 2.5); g.stroke(); }
    speckle(g, w, h, 2500, ['#f0d0a0', '#a87a50', '#e8c090'], 1, 2, 0.5);
  }, rep),
  concrete: (rep) => T('concrete', 256, (g, w, h) => {
    g.fillStyle = '#a49a8e'; g.fillRect(0, 0, w, h);
    blotches(g, w, h, 20, 'rgba(70,62,54,A)', 15, 50, 0.3); blotches(g, w, h, 15, 'rgba(200,190,175,A)', 15, 40, 0.3);
    speckle(g, w, h, 3000, ['#8a8076', '#c0b6aa'], 1, 2, 0.5);
    g.strokeStyle = 'rgba(60,54,48,0.6)'; g.lineWidth = 2; for (let k = 0; k <= w; k += 128) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, h); g.moveTo(0, k); g.lineTo(w, k); g.stroke(); }
  }, rep),
  roofTiles: (col = '#4a5468', key = 'a', rep) => T('roof' + key + col, 256, (g, w, h) => {
    g.fillStyle = col; g.fillRect(0, 0, w, h);
    const c = C(col);
    for (let y = 0; y < h; y += 16) { for (let x = (y / 16 % 2) * 8; x < w; x += 16) {
      const gr = g.createLinearGradient(x, 0, x + 16, 0);
      gr.addColorStop(0, rgba(c.r * 160, c.g * 160, c.b * 160, 1)); gr.addColorStop(0.5, rgba(c.r * 300, c.g * 300, c.b * 300, 1)); gr.addColorStop(1, rgba(c.r * 170, c.g * 170, c.b * 170, 1));
      g.fillStyle = gr; g.fillRect(x, y, 15, 14); }
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(0, y + 13, w, 3); }
    blotches(g, w, h, 8, 'rgba(255,255,255,A)', 15, 40, 0.06);
  }, rep),
  wood: (rep) => T('wood', 256, (g, w, h) => {
    for (let x = 0; x < w; x += 32) { g.fillStyle = pick(['#7a4e2e', '#8a5a36', '#6e4426', '#946640']); g.fillRect(x, 0, 32, h);
      g.strokeStyle = 'rgba(40,22,10,0.35)'; for (let k = 0; k < 6; k++) { g.beginPath(); const xx = x + rr(3, 29); g.moveTo(xx, 0); g.bezierCurveTo(xx + rr(-4, 4), h / 3, xx + rr(-4, 4), 2 * h / 3, xx, h); g.stroke(); }
      g.fillStyle = 'rgba(20,10,5,0.6)'; g.fillRect(x, 0, 2, h); }
  }, rep),
  rice: (rep) => T('rice', 256, (g, w, h) => {
    g.fillStyle = '#4a7a3a'; g.fillRect(0, 0, w, h);                        // paddy (mostly green, a little water shine)
    blotches(g, w, h, 8, 'rgba(120,170,200,A)', 15, 40, 0.25);
    for (let y = 3; y < h; y += 5) for (let x = 2; x < w; x += 5) { g.strokeStyle = pick(['#5aa040', '#78b84a', '#4a8a34']); g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x - 1.5, y - 5); g.moveTo(x, y); g.lineTo(x + 1.5, y - 5); g.moveTo(x, y); g.lineTo(x, y - 6); g.stroke(); }
    g.fillStyle = '#6a5a3a'; g.fillRect(0, 0, w, 6); g.fillRect(0, 0, 6, h);  // levee paths
    g.fillStyle = '#5a8a34'; g.fillRect(0, 0, w, 2); g.fillRect(0, 0, 2, h);
  }, rep),
};

// plaster facade with aluminium windows, grime at the base, optional balcony rail + laundry + AC unit
function wallTex(key, o = {}) {
  return T('wall' + key, 256, (g, w, h) => {
    const base = o.base || '#efe6d4';
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    blotches(g, w, h, 20, 'rgba(120,100,80,A)', 15, 50, 0.12);
    speckle(g, w, h, 1500, ['#c8bca8', '#fffaf0'], 1, 2, 0.4);
    const gr = g.createLinearGradient(0, h * 0.75, 0, h); gr.addColorStop(0, 'rgba(60,50,40,0)'); gr.addColorStop(1, 'rgba(60,50,40,0.45)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const floors = o.floors || 2, cols = o.cols || 2;
    for (let f = 0; f < floors; f++) {
      const y0 = f * h / floors;
      if (o.siding) { g.fillStyle = 'rgba(0,0,0,0.06)'; for (let y = y0; y < y0 + h / floors; y += 6) g.fillRect(0, y, w, 1); }
      for (let k = 0; k < cols; k++) {
        const x = k * w / cols + w / cols * 0.18, ww = w / cols * 0.64, wy = y0 + h / floors * 0.2, wh = h / floors * 0.45;
        g.fillStyle = '#c8ccd0'; g.fillRect(x - 3, wy - 3, ww + 6, wh + 6);              // aluminium frame
        const lit = rnd() < (o.lit || 0);
        const wg = g.createLinearGradient(x, wy, x + ww, wy + wh); wg.addColorStop(0, lit ? '#ffe0a0' : '#6a8aa8'); wg.addColorStop(1, lit ? '#ffb860' : '#2e3e52');
        g.fillStyle = wg; g.fillRect(x, wy, ww, wh);
        g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(x + 2, wy + 2, ww * 0.3, wh - 4);
        g.fillStyle = '#b0b4b8'; g.fillRect(x + ww / 2 - 1, wy, 2, wh);
        if (rnd() < 0.5) { g.fillStyle = pick(['#e8e4d8', '#d8e0e8', '#f0e0c8']); g.fillRect(x + 2, wy + 2, ww / 2 - 3, wh * 0.6); }   // curtain
        if (o.balcony && f > 0) {
          g.fillStyle = 'rgba(60,60,64,0.9)'; g.fillRect(x - 6, wy + wh + 4, ww + 12, 3);
          for (let b = x - 6; b < x + ww + 6; b += 5) g.fillRect(b, wy + wh * 0.6, 1.5, wh * 0.45);
          if (rnd() < 0.6) for (let l = 0; l < 4; l++) { g.fillStyle = pick(['#f4f4f8', '#6a8ad0', '#e05a5a', '#f0d060', '#8ac080', '#f0a0c0']); g.fillRect(x + l * ww / 4 + 2, wy + wh * 0.35, ww / 4 - 4, wh * rr(0.3, 0.5)); }
        }
        if (o.ac && rnd() < 0.45) { g.fillStyle = '#e4e4e0'; g.fillRect(x + ww * 0.6, wy + wh + 6, ww * 0.4, 16); g.fillStyle = '#9a9a96'; g.beginPath(); g.arc(x + ww * 0.75, wy + wh + 14, 5, 0, 7); g.fill(); }
      }
    }
    if (o.door) { g.fillStyle = '#6a4a30'; g.fillRect(w * 0.08, h - h / floors * 0.62, w * 0.2, h / floors * 0.62); g.fillStyle = '#c8b060'; g.fillRect(w * 0.24, h - h / floors * 0.32, 3, 3); }
  });
}

// shop front: big sign with Japanese text, noren curtain, lit interior
function shopTex(key, sign, col) {
  return T('shop' + key, 256, (g, w, h) => {
    g.fillStyle = '#e8dcc4'; g.fillRect(0, 0, w, h);
    g.fillStyle = col; g.fillRect(0, h * 0.42, w, h * 0.16);
    g.fillStyle = '#fff'; g.font = `bold 36px ${JP_FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(sign, w / 2, h * 0.5);
    const ig = g.createLinearGradient(0, h * 0.6, 0, h); ig.addColorStop(0, '#ffe8b0'); ig.addColorStop(1, '#c89050'); g.fillStyle = ig; g.fillRect(w * 0.05, h * 0.6, w * 0.9, h * 0.4);
    for (let k = 0; k < 4; k++) { g.fillStyle = k % 2 ? '#20305a' : '#26386a'; g.fillRect(w * 0.15 + k * w * 0.18, h * 0.6, w * 0.16, h * 0.16); }
    g.fillStyle = '#fff'; g.font = `20px ${JP_FONT}`; g.fillText(sign[0], w / 2, h * 0.68);
    g.fillStyle = '#6a8aa8'; for (let k = 0; k < 3; k++) g.fillRect(w * 0.12 + k * w * 0.28, h * 0.08, w * 0.2, h * 0.24);
  });
}

function vendingTex() {
  return T('vending', 128, (g, w, h) => {
    g.fillStyle = '#e8eef4'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#d8402c'; g.fillRect(0, 0, w, 14); g.fillStyle = '#fff'; g.font = `bold 10px ${JP_FONT}`; g.fillText('つめた〜い', 8, 11);
    for (let r = 0; r < 3; r++) for (let k = 0; k < 6; k++) {
      g.fillStyle = '#fff8e8'; g.fillRect(6 + k * 19, 20 + r * 26, 16, 22);
      g.fillStyle = pick(['#d82020', '#2a6ad8', '#f0c020', '#30a050', '#e07020', '#8a3ad0', '#202020']); g.fillRect(9 + k * 19, 23 + r * 26, 10, 15);
      g.fillStyle = r === 1 ? '#e03030' : '#3060d0'; g.fillRect(9 + k * 19, 39 + r * 26, 10, 2);
    }
    g.fillStyle = '#20242a'; g.fillRect(8, 100, 70, 20); g.fillStyle = '#3a3e46'; g.fillRect(90, 96, 28, 12);
  });
}

function bannerTex(text, col, key) {   // nobori festival banner
  return T('nobori' + key, 64, (g, w, h) => {
    g.fillStyle = col; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.fillRect(4, 0, w - 8, h);
    g.fillStyle = col; g.font = `bold 15px ${JP_FONT}`; g.textAlign = 'center';
    [...text].forEach((ch, i) => g.fillText(ch, w / 2, 16 + i * 16));
  });
}

function roadMarkTex(text) {
  return T('mark' + text, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(245,245,240,0.92)'; g.font = `bold 40px ${JP_FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.save(); g.translate(w / 2, h / 2); g.scale(1, 2.6); [...text].forEach((ch, i) => g.fillText(ch, (i - (text.length - 1) / 2) * 40, 0)); g.restore();
  });
}
