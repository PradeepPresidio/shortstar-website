// Serves ./out on five ports; each injects <html data-bg="N"> so the page shows background option N.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve('out');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.txt': 'text/plain', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png', '.ico': 'image/x-icon' };
const base = 3101;
for (let n = 1; n <= 5; n++) {
  http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p.endsWith('/')) p += 'index.html';
    let f = path.join(root, p);
    if (!f.startsWith(root)) { res.writeHead(403); return res.end(); }
    if (!fs.existsSync(f) && fs.existsSync(f + '.html')) f += '.html';
    if (!fs.existsSync(f)) { res.writeHead(404); return res.end('not found'); }
    const ext = path.extname(f);
    res.writeHead(200, { 'content-type': types[ext] || 'application/octet-stream' });
    if (ext === '.html') res.end(fs.readFileSync(f, 'utf8').replace('<html', `<html data-bg="${n}"`));
    else fs.createReadStream(f).pipe(res);
  }).listen(base + n - 1, () => console.log(`option ${n}: http://localhost:${base + n - 1}`));
}
