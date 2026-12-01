'use strict';
/* Liftlog sync API. Zero dependencies.
 *   POST /liftlog/api/sync   body = the device's full data; merges it into the server copy and returns the result
 *   GET  /liftlog/api/state  the server copy
 *   GET  /liftlog/api/health
 * Data lives in $DATA_DIR/liftlog.json, with a daily snapshot in $DATA_DIR/backups (last 30 kept).
 * Run directly (`node .server/server.js`) it listens on $PORT and exits when a new deploy lands
 * ($APP_DIR/.deployed changes), so Docker's restart policy brings it back on the new code. */
const http = require('http');
const fs = require('fs');
const path = require('path');

const APP = process.env.APP_DIR || path.join(__dirname, '..');
const DATA = process.env.DATA_DIR || path.join(__dirname, 'data');
const FILE = path.join(DATA, 'liftlog.json');
const BACKUPS = path.join(DATA, 'backups');
const MAX_BODY = 20 * 1024 * 1024;
const { merge } = require(path.join(APP, 'js', 'merge.js'));

let state = null;
function load() {
  if (state) return state;
  fs.mkdirSync(BACKUPS, { recursive: true });
  try {
    state = JSON.parse(fs.readFileSync(FILE, 'utf8'));
  } catch (err) {
    if (err.code !== 'ENOENT') throw err; // never overwrite a file we couldn't read
    state = { version: 2, categories: [], exercises: [], sets: [], notes: {}, noteU: {}, dead: {}, settingsU: 0 };
  }
  return state;
}
function persist(next) {
  const day = new Date().toISOString().slice(0, 10);
  const snap = path.join(BACKUPS, `liftlog-${day}.json`);
  if (fs.existsSync(FILE) && !fs.existsSync(snap)) {
    fs.copyFileSync(FILE, snap);
    const old = fs.readdirSync(BACKUPS).filter((f) => f.endsWith('.json')).sort().slice(0, -30);
    for (const f of old) fs.rmSync(path.join(BACKUPS, f), { force: true });
  }
  const tmp = `${FILE}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(next));
  fs.renameSync(tmp, FILE);
  state = next;
}

const looksValid = (s) => s && typeof s === 'object' && ['categories', 'exercises', 'sets'].every((k) => Array.isArray(s[k]));
function send(res, code, body) {
  res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(body));
}

function handle(req, res) {
  const route = req.url.split('?')[0].replace(/^\/liftlog/, '');
  try {
    if (req.method === 'GET' && route === '/api/health') return send(res, 200, { ok: true });
    if (req.method === 'GET' && route === '/api/state') return send(res, 200, load());
    if (req.method === 'POST' && route === '/api/sync') {
      const chunks = [];
      let size = 0;
      req.on('data', (c) => {
        size += c.length;
        if (size > MAX_BODY) { send(res, 413, { error: 'too large' }); req.destroy(); } else chunks.push(c);
      });
      req.on('end', () => {
        if (res.writableEnded) return;
        let incoming;
        try { incoming = JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { return send(res, 400, { error: 'bad json' }); }
        if (!looksValid(incoming)) return send(res, 400, { error: 'not liftlog data' });
        try {
          const cur = load();
          const next = merge(cur, incoming);
          if (JSON.stringify(next) !== JSON.stringify(cur)) persist(next);
          send(res, 200, state);
        } catch (err) {
          console.error(err);
          send(res, 500, { error: 'could not save' });
        }
      });
      return;
    }
    send(res, 404, { error: 'not found' });
  } catch (err) {
    console.error(err);
    send(res, 500, { error: 'server error' });
  }
}

module.exports = { handle };

if (require.main === module) {
  load();
  const port = Number(process.env.PORT) || 8080;
  http.createServer(handle).listen(port, () => console.log(`Liftlog sync API on :${port}, data in ${FILE}`));
  const stamp = () => { try { return fs.readFileSync(path.join(APP, '.deployed'), 'utf8'); } catch { return ''; } };
  const boot = stamp();
  setInterval(() => {
    const s = stamp();
    if (s && s !== boot) { console.log('New deploy found, restarting'); process.exit(0); }
  }, 15000);
}
