// Tiny static server (Range requests, correct MIME) plus a POST /sink?key=... endpoint used by the exporter.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.wav': 'audio/wav', '.mp4': 'video/mp4', '.svg': 'image/svg+xml' };
export function argPort(def) { const i = process.argv.indexOf('--port'); return i >= 0 ? Number(process.argv[i + 1]) : def; }

export function startServer({ port = 8761, onSink = null, quiet = true } = {}) {
  const server = http.createServer(async (req, res) => {
    try {
      const u = new URL(req.url, 'http://x');
      if (req.method === 'POST' && u.pathname === '/sink') {
        const chunks = []; for await (const c of req) chunks.push(c);
        if (onSink) await onSink(u.searchParams.get('key') || '', Buffer.concat(chunks));
        res.writeHead(200); res.end('ok'); return;
      }
      let p = path.join(ROOT, decodeURIComponent(u.pathname));
      if (!p.startsWith(ROOT)) { res.writeHead(403); res.end(); return; }
      if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, 'index.html');
      if (!fs.existsSync(p)) { res.writeHead(404); res.end('not found'); return; }
      const st = fs.statSync(p), type = MIME[path.extname(p).toLowerCase()] || 'application/octet-stream';
      const range = req.headers.range;
      if (range) {
        const m = /bytes=(\d*)-(\d*)/.exec(range); const a = m[1] ? +m[1] : 0, b = m[2] ? +m[2] : st.size - 1;
        res.writeHead(206, { 'Content-Type': type, 'Accept-Ranges': 'bytes', 'Content-Range': `bytes ${a}-${b}/${st.size}`, 'Content-Length': b - a + 1, 'Cache-Control': 'no-store' });
        fs.createReadStream(p, { start: a, end: b }).pipe(res);
      } else {
        res.writeHead(200, { 'Content-Type': type, 'Content-Length': st.size, 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-store' });
        fs.createReadStream(p).pipe(res);
      }
    } catch (e) { res.writeHead(500); res.end(String(e)); }
  });
  return new Promise((resolve, reject) => {
    let pt = port;
    const tryListen = () => server.listen(pt, '127.0.0.1');
    server.on('error', e => { if (e.code === 'EADDRINUSE') { pt++; tryListen(); } else reject(e); });
    server.on('listening', () => { const url = `http://127.0.0.1:${pt}`; if (!quiet) console.log('server', url); resolve({ server, url, port: pt }); });
    tryListen();
  });
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) { const s = await startServer({ port: argPort(8761), quiet: false }); console.log('player: ' + s.url + '/player/index.html'); }


