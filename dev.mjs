// Builds the game, rebuilds when a file changes, and serves it: npm run dev. Online features need the live server, so /api answers "offline" here.
import { spawn } from 'node:child_process'; import { createServer } from 'node:http'; import { readFile } from 'node:fs/promises'; import { extname, join, normalize, resolve, sep } from 'node:path';
const PORT = +(process.env.PORT || 8800), ROOT = resolve('dist'), TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8' };
const build = spawn(process.execPath, ['build.mjs', '--watch'], { stdio: 'inherit' }); process.on('exit', () => build.kill()); process.on('SIGINT', () => process.exit()); process.on('SIGTERM', () => process.exit());
createServer(async (req, res) => {
  let path; try { path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); } catch { res.writeHead(400).end(); return; }
  if (path.startsWith('/api/')) { const ok = path === '/api/rooms' ? '[]' : path === '/api/live' ? '{"today":0,"total":0}' : path === '/api/e' ? '{}' : null; res.writeHead(ok ? 200 : 503, { 'content-type': 'application/json' }).end(ok || '{"error":"Online play needs the live server. Play against bots here."}'); return; }
  const file = normalize(join(ROOT, path.endsWith('/') ? path + 'index.html' : path)); if (!file.startsWith(ROOT + sep)) { res.writeHead(403).end(); return; }
  try { const data = await readFile(file); res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' }).end(data); }
  catch { if (!extname(path) && !path.endsWith('/')) { res.writeHead(302, { location: path + '/' }).end(); return; } res.writeHead(404, { 'content-type': 'text/html; charset=utf-8' }).end(await readFile(join(ROOT, '404.html')).catch(() => 'Not found')); }
}).listen(PORT, '127.0.0.1', () => console.log(`Play at http://localhost:${PORT}/play/`));
