'use strict';
/*
 * Локальный сервер модуля товаров (один рабочий компьютер, без облаков).
 * Запуск: node server.js   (или двойной клик по start.bat)
 * Открывать модуль: http://localhost:4173
 *
 * Данные живут рядом, в папке data\ :
 *   data\stores.json              — профили магазинов
 *   data\settings.json            — настройки по магазинам (скидка, ссылка Диска)
 *   data\active.json              — какой магазин активный
 *   data\<StoreID>\products.json  — база товаров магазина
 *   data\<StoreID>\photos\        — локально загруженные фото файлами
 *   data\<StoreID>\backups\       — копии базы перед перезаписью (последние 20)
 * Копия всего хранилища = обычная копия папки data\.
 * Требуется только Node.js (встроенные модули, ничего устанавливать не нужно).
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');

const ROOT = __dirname;
const DATA = process.env.MODULE_DATA_DIR ? path.resolve(process.env.MODULE_DATA_DIR) : path.join(ROOT, 'data');
const PORT = process.env.PORT ? Number(process.env.PORT) : 4173;
const HOST = process.env.HOST || '127.0.0.1';
const MAX_BODY = 100 * 1024 * 1024;
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.gif': 'image/gif', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.mp4': 'video/mp4', '.webm': 'video/webm', '.mov': 'video/quicktime', '.m4v': 'video/x-m4v'
};

function safeUid(u) {
  const v = String(u || '').replace(/[^A-Za-z0-9_-]/g, '');
  return v || null;
}
function storeDir(uid) { return path.join(DATA, uid); }
function ensureStoreDir(uid) {
  fs.mkdirSync(path.join(storeDir(uid), 'photos'), { recursive: true });
  fs.mkdirSync(path.join(storeDir(uid), 'backups'), { recursive: true });
}
function readJson(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch (_) { return fallback; }
}
function writeJsonAtomic(file, obj) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(obj, null, 2), 'utf8');
  fs.renameSync(tmp, file);
}
function backupDbFile(file, dir) {
  try {
    if (!fs.existsSync(file)) return;
    fs.mkdirSync(dir, { recursive: true });
    const ts = new Date().toISOString().replace(/[:.]/g, '-');
    fs.copyFileSync(file, path.join(dir, 'products-' + ts + '.json'));
    const files = fs.readdirSync(dir).filter(f => f.startsWith('products-')).sort();
    while (files.length > 20) { try { fs.unlinkSync(path.join(dir, files.shift())); } catch (_) {} }
  } catch (_) {}
}
function sendJson(res, code, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(body);
}
function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    const chunks = []; let size = 0;
    req.on('data', c => {
      size += c.length;
      if (size > (limit || MAX_BODY)) { reject(new Error('body too large')); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}
async function readJsonBody(req) {
  const buf = await readBody(req);
  return JSON.parse(buf.toString('utf8'));
}
function safeFileName(name) {
  let base = path.basename(String(name || 'photo.jpg')).replace(/[^\wа-яёА-ЯЁ0-9.-]+/gi, '_').replace(/^\.+/, '');
  if (!/\.(jpg|jpeg|png|webp|gif|mp4|mov|webm|m4v)$/i.test(base)) base += '.jpg';
  return base || 'photo.jpg';
}
function dedupeName(dir, name) {
  const ext = path.extname(name), stem = name.slice(0, name.length - ext.length);
  let result = name, i = 1;
  while (fs.existsSync(path.join(dir, result))) { result = stem + '-' + i + ext; i++; }
  return result;
}
function serveFile(res, file) {
  const ext = path.extname(file).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  fs.createReadStream(file).pipe(res);
}

const server = http.createServer(async (req, res) => {
  try {
    const u = new URL(req.url, 'http://127.0.0.1');
    const p = decodeURIComponent(u.pathname);
    const method = req.method || 'GET';

    // --- служебные файлы модуля ---
    if (p === '/api/health' && method === 'GET') return sendJson(res, 200, { ok: true, mode: 'local-server' });
    if (p === '/api/tilda-proxy' && method === 'GET') {
      let target;
      try { target = new URL(u.searchParams.get('url') || ''); } catch (_) { return sendJson(res, 400, { error: 'bad url' }); }
      const okHost = target.hostname === 'store.tildaapi.com' || target.hostname === 'store.tildacdn.com';
      if (!okHost || !target.pathname.startsWith('/api/')) return sendJson(res, 400, { error: 'only Tilda Store API allowed' });
      try {
        const r = await fetch(target.href, { headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' } });
        const text = await r.text();
        res.writeHead(r.status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
        return res.end(text);
      } catch (e) { return sendJson(res, 502, { error: String((e && e.message) || e) }); }
    }
    if (p === '/api/stores' && method === 'GET') return sendJson(res, 200, readJson(path.join(DATA, 'stores.json'), { stores: [] }));
    if (p === '/api/stores' && method === 'PUT') {
      const body = await readJsonBody(req);
      const stores = Array.isArray(body) ? body : (body && Array.isArray(body.stores) ? body.stores : null);
      if (!stores) return sendJson(res, 400, { error: 'stores array required' });
      stores.forEach(st => { const uid = safeUid(st && st.uid); if (uid) ensureStoreDir(uid); });
      writeJsonAtomic(path.join(DATA, 'stores.json'), { stores });
      return sendJson(res, 200, { ok: true });
    }
    if (p === '/api/active' && method === 'GET') return sendJson(res, 200, readJson(path.join(DATA, 'active.json'), { uid: null }));
    if (p === '/api/active' && method === 'PUT') {
      const body = await readJsonBody(req);
      const uid = safeUid(body && body.uid);
      if (!uid) return sendJson(res, 400, { error: 'uid required' });
      writeJsonAtomic(path.join(DATA, 'active.json'), { uid });
      return sendJson(res, 200, { ok: true });
    }
    if (p === '/api/settings' && method === 'GET') return sendJson(res, 200, readJson(path.join(DATA, 'settings.json'), {}));
    if (p === '/api/settings' && method === 'PUT') {
      const body = await readJsonBody(req);
      if (!body || typeof body !== 'object') return sendJson(res, 400, { error: 'object required' });
      writeJsonAtomic(path.join(DATA, 'settings.json'), body);
      return sendJson(res, 200, { ok: true });
    }
    let m = p.match(/^\/api\/settings\/([^/]+)$/);
    if (m) {
      const uid = safeUid(m[1]); if (!uid) return sendJson(res, 400, { error: 'bad uid' });
      const all = readJson(path.join(DATA, 'settings.json'), {});
      if (method === 'GET') return sendJson(res, 200, all[uid] || {});
      if (method === 'PUT') {
        const body = await readJsonBody(req);
        all[uid] = Object.assign({}, all[uid] || {}, body || {});
        writeJsonAtomic(path.join(DATA, 'settings.json'), all);
        return sendJson(res, 200, all[uid]);
      }
    }
    m = p.match(/^\/api\/db\/([^/]+)$/);
    if (m) {
      const uid = safeUid(m[1]); if (!uid) return sendJson(res, 400, { error: 'bad uid' });
      const file = path.join(storeDir(uid), 'products.json');
      if (method === 'GET') {
        if (!fs.existsSync(file)) return sendJson(res, 404, { error: 'no db' });
        return sendJson(res, 200, readJson(file, null));
      }
      if (method === 'PUT') {
        const body = await readJsonBody(req);
        if (!body || !Array.isArray(body.products)) return sendJson(res, 400, { error: 'products array required' });
        ensureStoreDir(uid);
        backupDbFile(file, path.join(storeDir(uid), 'backups'));
        writeJsonAtomic(file, body);
        return sendJson(res, 200, { ok: true });
      }
    }
    m = p.match(/^\/api\/photos\/([^/]+)$/);
    if (m && method === 'POST') {
      const uid = safeUid(m[1]); if (!uid) return sendJson(res, 400, { error: 'bad uid' });
      ensureStoreDir(uid);
      const dir = path.join(storeDir(uid), 'photos');
      const buf = await readBody(req, 25 * 1024 * 1024);
      const finalName = dedupeName(dir, safeFileName(u.searchParams.get('name') || 'photo.jpg'));
      fs.writeFileSync(path.join(dir, finalName), buf);
      return sendJson(res, 200, { ok: true, path: '/files/' + uid + '/photos/' + encodeURIComponent(finalName), name: finalName });
    }
    m = p.match(/^\/files\/([^/]+)\/photos\/([^/]+)$/);
    if (m && method === 'GET') {
      const uid = safeUid(m[1]); if (!uid) return sendJson(res, 400, { error: 'bad uid' });
      const dir = path.resolve(storeDir(uid), 'photos');
      const file = path.resolve(dir, path.basename(decodeURIComponent(m[2])));
      if (!file.startsWith(dir + path.sep) || !fs.existsSync(file)) return sendJson(res, 404, { error: 'no file' });
      return serveFile(res, file);
    }

    // --- статика из папки модуля (без data\ и без самого сервера) ---
    if (method !== 'GET') return sendJson(res, 405, { error: 'method not allowed' });
    const rel = p === '/' ? 'index.html' : p.replace(/^\/+/, '');
    const firstSeg = rel.split('/')[0];
    if (firstSeg === 'data' || rel === 'server.js' || rel === 'start.bat') return sendJson(res, 404, { error: 'not found' });
    const file = path.resolve(ROOT, rel);
    if (!file.startsWith(ROOT + path.sep) && file !== ROOT) return sendJson(res, 404, { error: 'not found' });
    if (!fs.existsSync(file) || !fs.statSync(file).isFile()) return sendJson(res, 404, { error: 'not found' });
    return serveFile(res, file);
  } catch (e) {
    console.error(e);
    try { sendJson(res, 500, { error: String(e && e.message || e) }); } catch (_) {}
  }
});

server.listen(PORT, HOST, () => {
  console.log('Модуль товаров: http://localhost:' + PORT + '  (данные: ' + DATA + ')');
  console.log('Остановка: Ctrl+C');
});
