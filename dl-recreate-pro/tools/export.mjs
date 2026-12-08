// Multi-worker export: N headless Chromium instances each render a run of frames -> PNG posted back here -> one ffmpeg per run -> concat -> MP4.
//   node tools/export.mjs [--workers 4] [--from 0] [--to 454] [--out out/dl_recreate_pro.mp4] [--audio assets/audio/ref_audio.wav | --noaudio] [--acodec flac|aac|both] [--port 8800]
// Frame i is the film at t = i / 30 (original numbering: frame n = i + 1) = audio file time i / 30 (the track starts with frame 0).
// SOUND: the default track is assets/audio/ref_audio.wav (the soundtrack of dl.mp4, 48 kHz stereo 16 bit, 15.147 s, audible until 13.15 s). It is muxed as FLAC (lossless, bit for bit): the owner's rule is
// one MP4 with a lossless track and no AAC copy. FLAC in MP4 plays in Chrome / Edge / Firefox, VLC, PotPlayer, mpv; Windows' own Media Player shows the picture without sound.
//   --acodec aac   AAC 320 kbit/s instead (plays everywhere, lossy)    --acodec both   <out>.mp4 (FLAC) and <out>_aac.mp4 (AAC)    --noaudio   silent video    --audio <wav>   another track (same timing: starts at frame 0)
// Colour: BT.709 matrix + tags (same as the owner's other exporter), H.264 crf 14.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { startServer, ROOT, argPort } from './server.mjs';
import { launch } from './cdp.mjs';

const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : d; };
const FPS = 30, TOTAL = 454;
const WORKERS = Number(opt('workers', Math.max(2, Math.min(4, Math.floor(os.cpus().length / 4)))));
const from = Number(opt('from', 0)), to = Math.min(Number(opt('to', TOTAL)), TOTAL);
const OUTFILE = path.resolve(ROOT, opt('out', 'out/dl_recreate_720x1280.mp4'));
const DEFAULT_AUDIO = path.join(ROOT, 'assets', 'audio', 'ref_audio.wav');
const AUDIO = argv.includes('--noaudio') ? null : opt('audio') ? path.resolve(ROOT, opt('audio')) : (fs.existsSync(DEFAULT_AUDIO) ? DEFAULT_AUDIO : null);
const ACODEC = opt('acodec', 'flac');
if (AUDIO && !fs.existsSync(AUDIO)) { console.error('audio file not found: ' + AUDIO); process.exit(1); }
const TMP = path.join(ROOT, 'out', 'export_tmp'); fs.mkdirSync(TMP, { recursive: true }); fs.mkdirSync(path.dirname(OUTFILE), { recursive: true });
const COLOR_VF = 'scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p,setparams=color_primaries=bt709:color_trc=bt709';
const COLOR_TAGS = ['-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv'];

const t0 = Date.now(), segs = [];
const srv = await startServer({ port: argPort(8800), quiet: false, onSink: async (key, buf) => {
  const s = segs[Number(key.split('/')[0])]; if (!s.proc.stdin.write(buf)) await once(s.proc.stdin, 'drain'); s.done++;
} });
const total = to - from, per = Math.ceil(total / WORKERS);
for (let w = 0; w < WORKERS; w++) {
  const a = from + w * per, b = Math.min(to, a + per); if (a >= b) break;
  const file = path.join(TMP, `seg_${String(w).padStart(2, '0')}.mp4`);
  const proc = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'png', '-i', '-', '-vf', COLOR_VF,
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '14', '-profile:v', 'high', '-pix_fmt', 'yuv420p', ...COLOR_TAGS, '-g', '60', '-r', String(FPS), file], { stdio: ['pipe', 'inherit', 'inherit'] });
  segs.push({ w, a, b, file, proc, done: 0 });
}
const prog = setInterval(() => process.stdout.write(`\r  rendered ${segs.reduce((s, x) => s + x.done, 0)}/${total}   `), 1000);
await Promise.all(segs.map(async s => {
  const b = await launch({ width: 720, height: 1280 });
  try {
    await b.page.goto(srv.url + '/player/render.html');
    await b.page.waitFor('window.__ready === true || !!window.__error', 120000);
    const err = await b.page.eval('window.__error || null'); if (err) throw new Error(err);
    for (let i = s.a; i < s.b; i++) await b.page.eval(`sinkFrame(${(i / FPS).toFixed(6)}, '${s.w}/${i}')`);
  } finally { await b.close(); }
  s.proc.stdin.end(); await once(s.proc, 'close');
}));
clearInterval(prog); srv.server.close();
const list = path.join(TMP, 'list.txt');
fs.writeFileSync(list, segs.map(s => `file '${s.file.replace(/\\/g, '/')}'`).join('\n'));
const A_AAC = ['-c:a', 'aac', '-b:a', '320k'], A_FLAC = ['-c:a', 'flac', '-compression_level', '8'];
const AAC_FILE = OUTFILE.replace(/(\.[^.\/]+)$/, '_aac$1');
const outs = !AUDIO ? [[OUTFILE, null]] : ACODEC === 'aac' ? [[OUTFILE, A_AAC]] : ACODEC === 'both' ? [[OUTFILE, A_FLAC], [AAC_FILE, A_AAC]] : [[OUTFILE, A_FLAC]];
if (!AUDIO) console.log('\n! no audio track: writing the video without sound');
for (const [file, aArgs] of outs) {
  // no -shortest: the track is 14 ms longer than the picture, and -shortest would drop the last video frame (FLAC packets are long); -t keeps the sound inside the rendered range
  const mux = spawnSync('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', list,
    ...(aArgs ? ['-ss', String(from / FPS), '-t', String(total / FPS), '-i', AUDIO, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', ...aArgs] : ['-map', '0:v', '-c:v', 'copy']),
    '-movflags', '+faststart', file], { stdio: 'inherit' });
  if (mux.status !== 0) { console.error('mux failed: ' + file); process.exit(1); }
  console.log(`\n[ok] ${path.relative(ROOT, file)}  ${((Date.now() - t0) / 1000).toFixed(1)}s${aArgs ? '  audio ' + (aArgs[1] === 'flac' ? 'FLAC' : 'AAC') : '  (silent)'}`);
}
process.exit(0);
