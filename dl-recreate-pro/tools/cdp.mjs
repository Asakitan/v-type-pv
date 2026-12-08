// 极简 Chrome DevTools Protocol 客户端（Node 内置 WebSocket，零依赖）
// 启动无头 Chromium，打开页面，执行 JS。浏览器路径：环境变量 CHROME_PATH，或自动查找 Playwright 缓存 / Edge。
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export function findChrome() {
  if (process.env.CHROME_PATH && fs.existsSync(process.env.CHROME_PATH)) return process.env.CHROME_PATH;
  const pw = path.join(os.homedir(), 'AppData', 'Local', 'ms-playwright');
  const cands = [];
  if (fs.existsSync(pw)) {
    for (const d of fs.readdirSync(pw).sort().reverse()) {
      if (d.startsWith('chromium_headless_shell-')) cands.push(path.join(pw, d, 'chrome-headless-shell-win64', 'chrome-headless-shell.exe'));
    }
    for (const d of fs.readdirSync(pw).sort().reverse()) {
      if (d.startsWith('chromium-')) cands.push(path.join(pw, d, 'chrome-win64', 'chrome.exe'), path.join(pw, d, 'chrome-win', 'chrome.exe'));
    }
  }
  cands.push('C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe');
  const hit = cands.find(p => fs.existsSync(p));
  if (!hit) throw new Error('找不到 Chromium，请设置 CHROME_PATH');
  return hit;
}

// ---------------------------------------------------------------------------------------------------------------------------
// Guard rails (owner, 2026-11-16: two headless browsers sat at 35 % CPU each with no visible progress):
//  - GPU rendering always, unless DLR_FORCE_CPU=1. A caller's gpu:false / --cpu is ignored: software rendering of this
//    WebGL film takes seconds per frame and looks like a hang.
//  - every browser is registered in work/.cdp/<chromePid>.json; a browser whose owning node process is gone, or that is
//    older than DLR_CDP_MAX_S (default 900 s), is killed by the next launch or by `node tools/cdp.mjs --reap`.
//  - the owning process kills its browser on exit, and gives up (exit code 3) when the browser lived longer than the limit.
//  - a line on stderr every 30 s says the browser is alive and how many page calls it has answered.
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const REG = path.join(ROOT, 'work', '.cdp');
const MAX_S = Number(process.env.DLR_CDP_MAX_S) > 0 ? Number(process.env.DLR_CDP_MAX_S) : 900;
const alive = pid => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
const killTree = pid => { try { spawn('taskkill', ['/T', '/F', '/PID', String(pid)], { stdio: 'ignore', windowsHide: true }); } catch {} try { process.kill(pid); } catch {} };

export function reap({ log = false } = {}) {
  const out = { killed: [], alive: [] };
  let files = [];
  try { files = fs.readdirSync(REG).filter(f => f.endsWith('.json')); } catch { return out; }
  for (const f of files) {
    const p = path.join(REG, f);
    let rec; try { rec = JSON.parse(fs.readFileSync(p, 'utf8')); } catch { try { fs.rmSync(p); } catch {} continue; }
    const age = (Date.now() - rec.started) / 1000;
    const chromeAlive = alive(rec.chrome), ownerAlive = alive(rec.node);
    if (!chromeAlive) { try { fs.rmSync(p); } catch {} continue; }
    if (!ownerAlive || age > MAX_S * 1.2) {
      killTree(rec.chrome); try { fs.rmSync(p); } catch {}
      out.killed.push({ ...rec, age: Math.round(age), why: ownerAlive ? 'older than the limit' : 'its owner is gone' });
    } else out.alive.push({ ...rec, age: Math.round(age) });
  }
  if (log) {
    for (const k of out.killed) console.log(`[cdp] killed browser ${k.chrome} (${k.why}, ${k.age} s, started by: ${k.cmd})`);
    for (const a of out.alive) console.log(`[cdp] alive browser ${a.chrome}, ${a.age} s, owner ${a.node}: ${a.cmd}`);
    if (!out.killed.length && !out.alive.length) console.log('[cdp] no registered browser');
  }
  return out;
}

//  - at most DLR_CDP_SLOTS (default 6) browsers render at the same time on this machine: a launch waits for a free slot
//    (work/.cdp/slot_<k>.lock holds the owner's pid; a slot whose owner is gone is free) and says so on stderr every 15 s.
const SLOTS = Number(process.env.DLR_CDP_SLOTS) > 0 ? Number(process.env.DLR_CDP_SLOTS) : 6;
async function takeSlot() {
  const t0 = Date.now();
  let told = 0;
  for (;;) {
    for (let k = 0; k < SLOTS; k++) {
      const p = path.join(REG, `slot_${k}.lock`);
      try {
        const pid = Number(fs.readFileSync(p, 'utf8'));
        const old = (Date.now() - fs.statSync(p).mtimeMs) / 1000 > MAX_S * 1.2 + 60;
        if ((pid > 0 && !alive(pid)) || old) fs.rmSync(p);
      } catch {}
      try { fs.writeFileSync(p, String(process.pid), { flag: 'wx' }); return p; } catch {}
    }
    const w = (Date.now() - t0) / 1000;
    if (w >= told + 15) { told = w; console.error(`[cdp] all ${SLOTS} render slots are busy, waiting (${Math.round(w)} s so far) ...`); }
    if (w > 900) throw new Error(`[cdp] no free render slot after 900 s (work/.cdp/slot_*.lock): run "node tools/cdp.mjs --reap" and look at who holds them`);
    await new Promise(r => setTimeout(r, 400 + (process.pid % 7) * 40));
  }
}

export async function launch({ width = 1920, height = 1080, gpu = true } = {}) {
  gpu = process.env.DLR_FORCE_CPU === '1' ? false : true;      // see the guard rails above
  try { fs.mkdirSync(REG, { recursive: true }); } catch {}
  reap();
  const slotFile = await takeSlot();
  const freeSlot = () => { try { fs.rmSync(slotFile); } catch {} };
  const exe = findChrome();
  const shell = /headless-shell/i.test(exe);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pv-cdp-'));
  const args = [
    ...(shell ? [] : ['--headless=new']),
    '--remote-debugging-port=0', `--user-data-dir=${dir}`, '--no-first-run', '--no-default-browser-check',
    '--hide-scrollbars', '--mute-audio', '--disable-background-timer-throttling', '--disable-renderer-backgrounding',
    '--disable-backgrounding-occluded-windows', `--window-size=${width},${height}`, '--force-device-scale-factor=1',
    ...(gpu ? ['--enable-gpu', '--use-angle=d3d11', '--enable-gpu-rasterization', '--ignore-gpu-blocklist'] : ['--disable-gpu']),
    'about:blank',
  ];
  const proc = spawn(exe, args, { stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true });
  const regFile = path.join(REG, proc.pid + '.json');
  const startedAt = Date.now();
  let calls = 0;
  try { fs.writeFileSync(regFile, JSON.stringify({ chrome: proc.pid, node: process.pid, started: startedAt, cmd: process.argv.slice(1).join(' ').slice(0, 200) })); } catch {}
  const unregister = () => { try { fs.rmSync(regFile); } catch {} freeSlot(); };
  const onExit = () => { try { proc.kill(); } catch {} unregister(); };
  process.once('exit', onExit);
  for (const sig of ['SIGINT', 'SIGTERM', 'SIGBREAK']) process.once(sig, () => { onExit(); process.exit(130); });
  const beat = setInterval(() => { if (!process.env.DLR_CDP_QUIET) console.error(`[cdp] browser ${proc.pid} alive ${Math.round((Date.now() - startedAt) / 1000)} s, ${calls} page calls answered`); }, 30000);
  beat.unref();
  const limit = setTimeout(() => {
    console.error(`[cdp] TIMEOUT: the browser has been open for ${MAX_S} s (limit DLR_CDP_MAX_S). Killing it and stopping. Split the job into smaller batches.`);
    killTree(proc.pid); unregister(); process.exit(3);
  }, MAX_S * 1000);
  limit.unref();
  proc.once('exit', () => { clearInterval(beat); clearTimeout(limit); unregister(); });
  const wsUrl = await new Promise((resolve, reject) => {
    let buf = '';
    const to = setTimeout(() => reject(new Error('Chromium 启动超时')), 30000);
    proc.stderr.on('data', d => {
      buf += d.toString();
      const m = buf.match(/DevTools listening on (ws:\/\/\S+)/);
      if (m) { clearTimeout(to); resolve(m[1]); }
    });
    proc.on('exit', c => reject(new Error('Chromium 退出 ' + c + '\n' + buf.slice(-800))));
  });
  const ws = new WebSocket(wsUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let id = 0;
  const pending = new Map(), listeners = [];
  let stderrTail = '';
  proc.stderr.on('data', d => { stderrTail = (stderrTail + d.toString()).slice(-2000); });
  const failAll = why => { for (const { reject } of pending.values()) reject(new Error(why)); pending.clear(); };
  ws.onclose = () => failAll('CDP 连接断开（浏览器退出？）\n' + stderrTail);
  proc.on('exit', code => failAll(`Chromium 进程退出 code=${code}\n` + stderrTail));
  ws.onmessage = ev => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      calls++;
      const { resolve, reject } = pending.get(msg.id); pending.delete(msg.id);
      msg.error ? reject(new Error(msg.error.message + ' ' + (msg.error.data || ''))) : resolve(msg.result);
    } else if (msg.method) listeners.forEach(l => l(msg));
  };
  const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
    const mid = ++id; pending.set(mid, { resolve, reject });
    ws.send(JSON.stringify({ id: mid, method, params, ...(sessionId ? { sessionId } : {}) }));
  });
  const { targetId } = await send('Target.createTarget', { url: 'about:blank', width, height });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const page = {
    send: (m, p) => send(m, p, sessionId),
    async goto(url) {
      await page.send('Page.enable');
      await page.send('Runtime.enable');
      await page.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
      await page.send('Page.navigate', { url });
    },
    async eval(expression, { timeout = 600000 } = {}) {
      let timer;      // 用完就清掉：原来每次 eval 留下一个 10 分钟的定时器，脚本干完活也退不出去（除非自己 process.exit）
      try {
        const r = await Promise.race([
          page.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }),
          new Promise((_, j) => { timer = setTimeout(() => j(new Error('eval timeout')), timeout); }),
        ]);
        if (r.exceptionDetails) throw new Error('page error: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
        return r.result.value;
      } finally { clearTimeout(timer); }
    },
    async waitFor(expr, timeout = 60000) {
      const t0 = Date.now();
      while (Date.now() - t0 < timeout) {
        try { if (await page.eval(expr, { timeout: 5000 })) return true; } catch (e) { if (/page error/.test(e.message)) throw e; }
        await new Promise(r => setTimeout(r, 150));
      }
      throw new Error('waitFor timeout: ' + expr);
    },
    onConsole(fn) { listeners.push(m => { if (m.method === 'Runtime.consoleAPICalled' && m.sessionId === sessionId) fn(m.params.type, m.params.args.map(a => a.value ?? a.description).join(' ')); if (m.method === 'Runtime.exceptionThrown' && m.sessionId === sessionId) fn('exception', m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text); }); },
  };
  const close = async () => {
    try { await send('Browser.close'); } catch {}
    try { ws.close(); } catch {}
    await new Promise(r => setTimeout(r, 300));
    try { proc.kill(); } catch {}
    clearInterval(beat); clearTimeout(limit); unregister();
    try { fs.rmSync(dir, { recursive: true, force: true }); } catch {}
  };
  return { page, close, exe };
}

// node tools/cdp.mjs --reap   -> kill browsers whose owner is gone or that outlived the limit; list the rest
if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')) && process.argv.includes('--reap')) {
  reap({ log: true });
}


