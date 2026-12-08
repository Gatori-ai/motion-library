#!/usr/bin/env node
// Serves this folder at http://localhost:4751 so the page, the gallery and your studio files load the same way
// in every browser. node bin/serve.mjs --open also opens the page. A second start opens the running page.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { spawn } from 'node:child_process';
import { root } from './page.mjs';

const PORT = +(process.env.PORT || 4751);
const URL = `http://localhost:${PORT}/`;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.md': 'text/plain; charset=utf-8', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.mov': 'video/quicktime', '.webm': 'video/webm' };

function open() {
  const cmd = process.platform === 'darwin' ? ['open', [URL]] : process.platform === 'win32' ? ['cmd', ['/c', 'start', '', URL]] : ['xdg-open', [URL]];
  spawn(cmd[0], cmd[1], { stdio: 'ignore', detached: true }).unref();
}

const server = createServer(async (req, res) => {
  try {
    let p = decodeURIComponent(new globalThis.URL(req.url, URL).pathname);
    if (p.endsWith('/')) p += 'index.html';
    const file = normalize(join(root, p));
    if (!file.startsWith(root + sep) && file !== root) { res.writeHead(403).end(); return; }
    const s = await stat(file);
    const type = TYPES[extname(file).toLowerCase()] || 'application/octet-stream';
    const range = req.headers.range && /bytes=(\d*)-(\d*)/.exec(req.headers.range);
    const body = await readFile(file);
    if (range) {   // video seeking
      const a = range[1] ? +range[1] : 0, b = range[2] ? +range[2] : s.size - 1;
      res.writeHead(206, { 'Content-Type': type, 'Content-Range': `bytes ${a}-${b}/${s.size}`, 'Accept-Ranges': 'bytes', 'Content-Length': b - a + 1 });
      res.end(body.subarray(a, b + 1));
      return;
    }
    res.writeHead(200, { 'Content-Type': type, 'Content-Length': s.size, 'Cache-Control': 'no-store' });
    res.end(body);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain' }).end('Not found');
  }
});
server.on('error', (e) => {
  if (e.code === 'EADDRINUSE') { console.log(`The Motion Library is already running at ${URL}`); if (process.argv.includes('--open')) open(); process.exit(0); }
  throw e;
});
server.listen(PORT, '127.0.0.1', () => {
  console.log(`Motion Library: ${URL}\nKeep this window open while you use it. Press Ctrl+C to stop.`);
  if (process.argv.includes('--open')) open();
});
