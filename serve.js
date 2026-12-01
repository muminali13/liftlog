// Tiny zero-dependency dev server: `node serve.js` → http://localhost:5174
// Serves the static files and, under /api/, the sync API (data in .server/data/).
const http = require('http');
const fs = require('fs');
const path = require('path');
const api = require('./.server/server.js');

const root = __dirname;
const port = Number(process.env.PORT) || 5174;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png' };

http.createServer((req, res) => {
  if (req.url.startsWith('/api/')) return api.handle(req, res);
  const url = decodeURIComponent(req.url.split('?')[0]);
  const file = path.normalize(path.join(root, url === '/' ? 'index.html' : url));
  if (!file.startsWith(root)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(data);
  });
}).listen(port, () => console.log(`Liftlog running at http://localhost:${port}`));
