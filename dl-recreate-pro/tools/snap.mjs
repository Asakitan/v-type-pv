// Render chosen frames to PNG and build original-vs-ours comparison sheets.
//   node tools/snap.mjs --f 16,17,45            frames by ORIGINAL frame number (1-based, t = (n-1)/30)
//   node tools/snap.mjs --t 0.5,1.2             times in seconds
//   node tools/snap.mjs --range 29:59:3         original frame numbers a..b step s
//   options: --tag name (separate snapshot folder + sheet, REQUIRED when several people render at once)  --sheet out/cmp/name.png (default out/cmp/sheet.png)  --cols 3 (pairs per row)  --w 240 (px per image)  --single (also full-size pair per frame)  --nocmp (only render)
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { startServer, ROOT, argPort } from './server.mjs';
import { launch } from './cdp.mjs';

const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : d; };
const flag = (k) => argv.includes('--' + k);
const frames = [];
if (opt('f')) frames.push(...opt('f').split(',').map(Number));
if (opt('t')) frames.push(...opt('t').split(',').map(s => Math.round(Number(s) * 30) + 1));
if (opt('range')) { const [a, b, s = 1] = opt('range').split(':').map(Number); for (let n = a; n <= b; n += s) frames.push(n); }
if (!frames.length) { console.error('give --f / --t / --range'); process.exit(2); }

const TAG = opt('tag', '');          // give every parallel worker its own tag so snapshots do not collide
const SNAPDIR = 'snap' + (TAG ? '_' + TAG : '');
const OUT = path.join(ROOT, 'out', SNAPDIR); fs.mkdirSync(OUT, { recursive: true });
const srv = await startServer({ port: argPort(8771) });
const b = await launch({ width: 720, height: 1280 });
b.page.onConsole((type, text) => { if (type === 'error' || type === 'exception') console.error('[page]', text); });
try {
  await b.page.goto(srv.url + '/player/render.html');
  await b.page.waitFor('window.__ready === true || !!window.__error', 60000);
  const err = await b.page.eval('window.__error || null');
  if (err) { console.error(err); process.exitCode = 1; }
  else {
    for (const n of frames) {
      const t = (n - 1) / 30;
      const url = await b.page.eval(`frameDataURL(${t})`);
      fs.writeFileSync(path.join(OUT, `f${String(n).padStart(4, '0')}.png`), Buffer.from(url.split(',')[1], 'base64'));
    }
    console.log(`rendered ${frames.length} frames -> out/${SNAPDIR}`);
  }
} finally { await b.close(); srv.server.close(); }

if (!flag('nocmp') && !process.exitCode) {
  const sheet = opt('sheet', `out/cmp/sheet${TAG ? '_' + TAG : ''}.png`);
  const r = spawnSync('python', ['-I', path.join(ROOT, 'tools', 'compare.py'), '--frames', frames.join(','), '--sheet', path.join(ROOT, sheet), '--cols', opt('cols', '3'), '--snapdir', SNAPDIR, '--w', opt('w', '240'), ...(flag('single') ? ['--single'] : [])], { stdio: 'inherit' });
  if (r.status === 0) console.log('sheet ->', sheet);
}
process.exit(process.exitCode || 0);


