// Client profile storage for the Behaviour Analyser. Plain files on this computer, no database.
//
//   <data dir>/clients/<clientId>/client.json            label, behaviour definitions, QABF ratings
//   <data dir>/clients/<clientId>/clips/<clipId>.json    one coded clip: events, analysis window, notes
//   <data dir>/clients/<clientId>/clips/<clipId>.<ext>   the video copy (optional)
//
// The data dir is OUTSIDE this repository by default so client information is never committed:
//   Windows  %LOCALAPPDATA%\BehaviourAnalyser      others  ~/.behaviour-analyser      (override with BA_DATA)
// Files are not encrypted: protect the computer (Windows sign-in, BitLocker) as you would any client record.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';

export const DATA_DIR = path.resolve(
  process.env.BA_DATA ||
    (process.platform === 'win32' && process.env.LOCALAPPDATA
      ? path.join(process.env.LOCALAPPDATA, 'BehaviourAnalyser')
      : path.join(os.homedir(), '.behaviour-analyser')),
);
const CLIENTS = path.join(DATA_DIR, 'clients');
const MAX_JSON = 8 * 1024 * 1024;
const MAX_VIDEO = (+process.env.BA_MAX_CLIP_MB || 1500) * 1024 * 1024;
const ID = /^[A-Za-z0-9-]{8,64}$/; // UUIDs; no dots or slashes, so no path traversal
const EXT = { 'video/mp4': 'mp4', 'video/webm': 'webm', 'video/quicktime': 'mov', 'video/x-matroska': 'mkv', 'video/ogg': 'ogv', 'video/x-m4v': 'm4v' };
const MIME = Object.fromEntries(Object.entries(EXT).map(([m, e]) => [e, m]));

const err = (status, message) => Object.assign(new Error(message), { status });
const cdir = (id) => { if (!ID.test(id || '')) throw err(400, 'Bad client id'); return path.join(CLIENTS, id); };
const clipPath = (id, cid, ext = 'json') => {
  if (!ID.test(cid || '')) throw err(400, 'Bad clip id');
  if (!/^[a-z0-9]{2,5}$/.test(ext)) throw err(400, 'Bad extension');
  return path.join(cdir(id), 'clips', `${cid}.${ext}`);
};
const readJson = (f, fallback) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return fallback; } };
function writeJson(f, obj) {
  fs.mkdirSync(path.dirname(f), { recursive: true });
  const tmp = f + '.' + crypto.randomBytes(4).toString('hex') + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(obj, null, 1));
  fs.renameSync(tmp, f); // atomic replace: a crash never leaves half a file
}
const clean = (s, n = 80) => String(s ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);

function readBody(req, max) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', (c) => { size += c.length; if (size > max) { reject(err(413, 'Request too large')); req.destroy(); return; } chunks.push(c); });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}
const json = (res, status, obj) => { res.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store' }); res.end(JSON.stringify(obj)); };

function listClips(id) {
  const d = path.join(cdir(id), 'clips');
  let names = [];
  try { names = fs.readdirSync(d).filter((n) => n.endsWith('.json')); } catch { /* none yet */ }
  return names.map((n) => readJson(path.join(d, n), null)).filter(Boolean).sort((a, b) => String(a.added).localeCompare(String(b.added)));
}
function videoFile(id, cid) {
  const d = path.join(cdir(id), 'clips');
  try { const n = fs.readdirSync(d).find((x) => x.startsWith(cid + '.') && !x.endsWith('.json') && !x.endsWith('.tmp') && !x.endsWith('.part')); return n ? path.join(d, n) : null; } catch { return null; }
}

// Returns true when the request was handled.
export async function handleStore(req, res, url) {
  if (!url.pathname.startsWith('/api/store/')) return false;
  const parts = url.pathname.slice('/api/store/'.length).split('/').filter(Boolean).map(decodeURIComponent);
  const m = req.method;

  if (parts[0] === 'info' && m === 'GET') return json(res, 200, { dir: DATA_DIR, maxClipMB: MAX_VIDEO / 1048576 }), true;
  if (parts[0] !== 'clients') throw err(404, 'Not found');

  if (parts.length === 1) {
    if (m === 'GET') {
      let ids = []; try { ids = fs.readdirSync(CLIENTS).filter((n) => ID.test(n)); } catch { /* none yet */ }
      const out = ids.map((id) => { const c = readJson(path.join(CLIENTS, id, 'client.json'), null); return c && { id, label: c.label, clips: listClips(id).length }; }).filter(Boolean)
        .sort((a, b) => a.label.localeCompare(b.label));
      return json(res, 200, out), true;
    }
    if (m === 'POST') {
      const b = JSON.parse(await readBody(req, MAX_JSON));
      const label = clean(b.label, 60); if (!label) throw err(400, 'A name or ID is needed');
      const id = crypto.randomUUID();
      const c = { id, label, created: new Date().toISOString(), defs: Array.isArray(b.defs) ? b.defs : [], qabf: {} };
      writeJson(path.join(cdir(id), 'client.json'), c);
      return json(res, 200, c), true;
    }
    throw err(405, 'Method not allowed');
  }

  const id = parts[1], file = path.join(cdir(id), 'client.json');
  const exists = fs.existsSync(file);

  if (parts.length === 2) {
    if (m === 'GET') { if (!exists) throw err(404, 'No such client'); return json(res, 200, { client: readJson(file, null), clips: listClips(id).map((c) => ({ ...c, hasVideo: !!videoFile(id, c.id) })) }), true; }
    if (m === 'PUT') {
      if (!exists) throw err(404, 'No such client');
      const b = JSON.parse(await readBody(req, MAX_JSON)), c = readJson(file, {});
      if (b.label != null) c.label = clean(b.label, 60) || c.label;
      if (Array.isArray(b.defs)) c.defs = b.defs;
      if (b.qabf && typeof b.qabf === 'object') c.qabf = b.qabf;
      c.updated = new Date().toISOString(); writeJson(file, c);
      return json(res, 200, { ok: true }), true;
    }
    if (m === 'DELETE') { // permanent: removes the profile, its codes and its stored videos
      if (!exists) throw err(404, 'No such client');
      fs.rmSync(cdir(id), { recursive: true, force: true });
      return json(res, 200, { ok: true }), true;
    }
    throw err(405, 'Method not allowed');
  }

  if (!exists) throw err(404, 'No such client');
  if (parts[2] !== 'clips' || parts.length < 4) throw err(404, 'Not found');
  const cid = parts[3];

  if (parts.length === 4) {
    if (m === 'PUT') {
      const b = JSON.parse(await readBody(req, MAX_JSON)), f = clipPath(id, cid), old = readJson(f, {});
      const clip = {
        id: cid, fileName: clean(b.fileName, 200), size: +b.size || 0, type: clean(b.type, 40), dur: +b.dur || 0,
        added: old.added || new Date().toISOString(), updated: new Date().toISOString(), note: clean(b.note, 300),
        win: b.win && typeof b.win === 'object' ? { in: +b.win.in || 0, out: +b.win.out || 0 } : { in: 0, out: 0 },
        events: Array.isArray(b.events) ? b.events : [],
      };
      writeJson(f, clip);
      return json(res, 200, { ok: true }), true;
    }
    if (m === 'DELETE') {
      for (const f of [clipPath(id, cid), videoFile(id, cid)]) if (f) fs.rmSync(f, { force: true });
      return json(res, 200, { ok: true }), true;
    }
    throw err(405, 'Method not allowed');
  }

  if (parts.length === 5 && parts[4] === 'video') {
    if (m === 'PUT') { // streamed to disk, never buffered in memory
      const type = clean(req.headers['content-type'], 60).split(';')[0];
      const ext = EXT[type]; if (!ext) throw err(415, 'Unsupported video type');
      const len = +req.headers['content-length'] || 0;
      if (len > MAX_VIDEO) throw err(413, `Clip is larger than the ${MAX_VIDEO / 1048576} MB limit`);
      const old = videoFile(id, cid); if (old) fs.rmSync(old, { force: true });
      const dest = clipPath(id, cid, ext), part = dest + '.part';
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      await new Promise((resolve, reject) => {
        const out = fs.createWriteStream(part); let n = 0, done = false;
        const fail = (e) => { if (done) return; done = true; out.destroy(); fs.rmSync(part, { force: true }); reject(e); };
        req.on('data', (c) => { n += c.length; if (n > MAX_VIDEO) { fail(err(413, 'Clip too large')); req.destroy(); } });
        req.on('aborted', () => fail(err(499, 'Upload cancelled')));
        req.on('error', fail); out.on('error', fail);
        out.on('finish', () => { if (done) return; done = true; fs.renameSync(part, dest); resolve(); });
        req.pipe(out);
      });
      return json(res, 200, { ok: true }), true;
    }
    if (m === 'GET') {
      const f = videoFile(id, cid); if (!f) throw err(404, 'No stored video');
      const size = fs.statSync(f).size, type = MIME[path.extname(f).slice(1)] || 'application/octet-stream';
      const r = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
      if (r) { // Range support so the player can seek
        let a = r[1] === '' ? Math.max(0, size - +r[2]) : +r[1], b = r[1] === '' || r[2] === '' ? size - 1 : Math.min(+r[2], size - 1);
        if (a > b || a >= size) { res.writeHead(416, { 'content-range': `bytes */${size}` }); return res.end(), true; }
        res.writeHead(206, { 'content-type': type, 'content-range': `bytes ${a}-${b}/${size}`, 'accept-ranges': 'bytes', 'content-length': b - a + 1, 'cache-control': 'no-store' });
        fs.createReadStream(f, { start: a, end: b }).pipe(res); return true;
      }
      res.writeHead(200, { 'content-type': type, 'accept-ranges': 'bytes', 'content-length': size, 'cache-control': 'no-store' });
      fs.createReadStream(f).pipe(res); return true;
    }
    if (m === 'DELETE') { const f = videoFile(id, cid); if (f) fs.rmSync(f, { force: true }); return json(res, 200, { ok: true }), true; }
  }
  throw err(404, 'Not found');
}
