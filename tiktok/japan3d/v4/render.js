// node render.js stills [shot...] | node render.js full [shot...]   (serves ../ over http so ES modules + importmap work)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const MIME = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.hdr': 'application/octet-stream', '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json', '.bin': 'application/octet-stream' };
const srv = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); });
(async () => {
  await new Promise((ok) => srv.listen(8765, ok));
  const mode = process.argv[2] || 'stills', only = process.argv.slice(3).map(Number);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 720, height: 1280 } });
  p.on('console', (m) => { const t = m.text(); if (m.type() === 'error' || t.startsWith('SIZES') || t.startsWith('LOG')) console.log('PAGE:', t.slice(0, 2000)); });
  p.on('pageerror', (e) => console.log('PAGEERR:', e.message));
  await p.goto('http://localhost:8765/v4/index.html'); if (process.env.DBG) await p.evaluate(() => { window.DBG = 1; }); if (process.env.NOBLOOM) await p.evaluate(() => { window.NOBLOOM = 1; }); if (process.env.SUNY) await p.evaluate((v) => { window.SUNY = v; }, +process.env.SUNY);
  await p.waitForFunction(() => window.APP_READY === true, null, { timeout: 120000 });
  const n = await p.evaluate(() => import('./shots.js').then((m) => m.SHOTS.length));
  const out = path.join(__dirname, 'frames'); fs.mkdirSync(out, { recursive: true });
  for (let i = 0; i < n; i++) {
    if (only.length && !only.includes(i)) continue;
    const t0 = Date.now();
    const dur = await p.evaluate((i) => window.setupShot(i), i);
    const times = mode === 'stills' ? [dur * 0.5] : Array.from({ length: Math.round(dur * 24) }, (_, f) => f / 24);
    const dir = mode === 'stills' ? out : path.join(out, 's' + i); fs.mkdirSync(dir, { recursive: true });
    for (let f = 0; f < times.length; f++) {
      const url = await p.evaluate((t) => window.renderAt(t), times[f]);
      fs.writeFileSync(mode === 'stills' ? path.join(dir, `_still_${i}.png`) : path.join(dir, `f${String(f).padStart(3, '0')}.png`), Buffer.from(url.split(',')[1], 'base64'));
    }
    console.log(`shot ${i}: ${times.length} frames in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  }
  await b.close(); srv.close();
})();
