const { chromium } = require('playwright');
const { spawn } = require('child_process');
(async () => {
  const v = process.argv[2], out = process.argv[3], only = process.argv[4];
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  p.on('console', m => console.log('PAGE', m.text())); p.on('pageerror', e => console.log('ERR', e.message));
  await p.goto('file:///home/user/work/stage.html?v=' + v);
  await p.evaluate(() => window.preload());
  const dur = await p.evaluate(() => window.DUR);
  if (only) { for (const t of only.split(',')) { await p.evaluate(t => window.render(t), +t); await p.screenshot({ path: `/home/user/work/snap_${v}_${t}.jpg`, type: 'jpeg', quality: 80 }); } await b.close(); return; }
  const fps = 30, n = Math.round(dur * fps);
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', '30', '-i', '-', '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo',
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-crf', '18', '-preset', 'slow', '-c:a', 'aac', '-b:a', '128k', '-shortest', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let i = 0; i < n; i++) {
    await p.evaluate(t => window.render(t), i / fps);
    const buf = await p.screenshot({ type: 'jpeg', quality: 95 });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
  }
  ff.stdin.end(); await new Promise(r => ff.on('close', r)); await b.close(); console.log('done', n);
})();
