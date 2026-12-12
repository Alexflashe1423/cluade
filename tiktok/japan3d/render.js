// node render.js stills            -> one mid-shot frame per shot into frames/_still_<i>.png
// node render.js full [shot ...]   -> every frame of the listed shots (default all) at 24 fps
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
(async () => {
  const mode = process.argv[2] || 'stills';
  const only = process.argv.slice(3).map(Number);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files'] });
  const p = await b.newPage({ viewport: { width: 720, height: 1280 } });
  p.on('console', m => { if (m.type() === 'error') console.log('PAGE:', m.text()); });
  p.on('pageerror', e => console.log('PAGEERR:', e.message));
  await p.goto('file://' + path.resolve(__dirname, 'index.html'));
  const n = await p.evaluate(() => SHOTS.length);
  fs.mkdirSync(path.join(__dirname, 'frames'), { recursive: true });
  for (let i = 0; i < n; i++) {
    if (only.length && !only.includes(i)) continue;
    const t0 = Date.now();
    const dur = await p.evaluate((i) => setupShot(i), i);
    const times = mode === 'stills' ? [dur * 0.5] : Array.from({ length: Math.round(dur * 24) }, (_, f) => f / 24);
    const dir = path.join(__dirname, 'frames', mode === 'stills' ? '' : 's' + i);
    fs.mkdirSync(dir, { recursive: true });
    for (let f = 0; f < times.length; f++) {
      const url = await p.evaluate((t) => renderAt(t), times[f]);
      const file = mode === 'stills' ? path.join(dir, `_still_${i}.png`) : path.join(dir, `f${String(f).padStart(3, '0')}.png`);
      fs.writeFileSync(file, Buffer.from(url.split(',')[1], 'base64'));
    }
    console.log(`shot ${i}: ${times.length} frames in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  }
  await b.close();
})();
