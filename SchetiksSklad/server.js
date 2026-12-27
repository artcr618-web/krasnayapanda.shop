'use strict';
/*
 * Локальный сервер модуля товаров (один рабочий компьютер, без облаков).
 * Запуск: node server.js   (или двойной клик по start.bat)
 * Открывать модуль: http://localhost:4173
 *
 * ВСЕ пользовательские данные живут в ОДНОЙ папке data\ — только её надо
 * беречь/копировать; других сохраняемых папок у модуля нет:
 *   data\stores.json              — профили магазинов
 *   data\settings.json            — настройки по магазинам (скидка, ссылка Диска)
 *   data\active.json              — какой магазин активный
 *   data\ui-settings.json         — зеркало настроек интерфейса из браузера (папка выгрузки, очередь печати и т.п.), чтобы не терялись при новом профиле браузера
 *   data\<StoreID>\products.json  — база товаров магазина
 *   data\backups\db\<StoreID>\    — копии базы перед перезаписью (последние 24 часа)
 *   data\backups\updates\<дата>\  — копии файлов программы перед обновлением модуля (кнопка «Обновить»)
 *   data\photos\<StoreID>\        — старые фото файлами от прежних версий (новые фото — только ссылками; папка сама не создаётся)
 * Копия всего хранилища = обычная копия папки data\.
 * Папка data\ пакетами (полными и обновлениями) никогда не перезаписывается.
 * Старые места (корневые update-backups\ и photos\, data\<StoreID>\backups\ и
 * data\<StoreID>\photos\) при старте автоматически переносятся внутрь data\.
 * Требуется только Node.js (встроенные модули, ничего устанавливать не нужно).
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const os = require('os');
const zlib = require('zlib');
const { spawn, execFile } = require('child_process');
const { URL } = require('url');

const ROOT = __dirname;
const DATA = process.env.MODULE_DATA_DIR ? path.resolve(process.env.MODULE_DATA_DIR) : path.join(ROOT, 'data');
const MODULE_VERSION = 'V1.4'; // версия модуля: держать в синхроне с APP_VERSION в index.html
function parseVerStr(v) {
  const m = String(v || '').match(/(\d+)\.(\d+)(?:-(\d+))?/);
  return m ? [+m[1], +m[2], +(m[3] || 0)] : null;
}
function compareVerStr(a, b) {
  const pa = parseVerStr(a), pb = parseVerStr(b);
  if (!pa || !pb) return 0;
  for (let i = 0; i < 3; i++) { if (pa[i] !== pb[i]) return pa[i] < pb[i] ? -1 : 1; }
  return 0;
}
function pkgVersionOf(man) {
  man = man || {};
  if (man.forModuleVersion && man.seq != null) return String(man.forModuleVersion) + '-' + String(man.seq).padStart(3, '0');
  if (man.version) return String(man.version);
  return '';
}
function currentInstalledVersion() {
  try {
    const f = path.join(DATA, 'update-info.json');
    if (fs.existsSync(f)) {
      const info = JSON.parse(fs.readFileSync(f, 'utf8'));
      const v = info && (info.version || pkgVersionOf(info));
      if (v && parseVerStr(v)) return v;
    }
  } catch (_) {}
  return MODULE_VERSION;
}
function versionBlockReason(pkg) {
  const upd = pkgVersionOf(pkg && pkg.manifest);
  if (!upd || !parseVerStr(upd)) return null;
  const cur = currentInstalledVersion();
  const cmp = compareVerStr(upd, cur);
  if (cmp === 0) return 'Установлена последняя версия ' + cur;
  if (cmp < 0) return 'Установлена более новая версия ' + cur;
  return null;
}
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
function dbBackupsDir(uid) { return path.join(DATA, 'backups', 'db', uid); }
function legacyDbBackupsDir(uid) { return path.join(storeDir(uid), 'backups'); }
function updatesBackupsDir() { return path.join(DATA, 'backups', 'updates'); }
function movePathMerge(src, dst) {
  try {
    if (!src || !dst || path.resolve(src) === path.resolve(dst)) return;
    if (!fs.existsSync(src)) return;
    fs.mkdirSync(dst, { recursive: true });
    for (const e of fs.readdirSync(src, { withFileTypes: true })) {
      const s = path.join(src, e.name), d = path.join(dst, e.name);
      if (e.isDirectory()) movePathMerge(s, d);
      else if (e.isFile()) {
        let to = d;
        if (fs.existsSync(to)) to = path.join(dst, dedupeName(dst, e.name));
        try { fs.renameSync(s, to); }
        catch (_) { fs.copyFileSync(s, to); fs.unlinkSync(s); }
      }
    }
    const pruneEmpty = (dir) => {
      try {
        for (const e of fs.readdirSync(dir, { withFileTypes: true })) if (e.isDirectory()) pruneEmpty(path.join(dir, e.name));
        if (!fs.readdirSync(dir).length) fs.rmdirSync(dir);
      } catch (_) {}
    };
    pruneEmpty(src);
  } catch (_) {}
}
function migratePhotosForUid(uid) {
  if (!uid) return;
  const dir = path.join(DATA, 'photos', uid);
  movePathMerge(path.join(ROOT, 'photos', uid), dir);
  movePathMerge(path.join(storeDir(uid), 'photos'), dir);
}
function migrateDbBackupsForUid(uid) {
  if (uid) movePathMerge(legacyDbBackupsDir(uid), dbBackupsDir(uid));
}
function migrateLegacyLayout() {
  try {
    movePathMerge(path.join(ROOT, 'update-backups'), updatesBackupsDir());
    movePathMerge(path.join(path.dirname(ROOT), 'SchetiksSklad-update-backups'), updatesBackupsDir());
    const uids = new Set();
    const rootPhotos = path.join(ROOT, 'photos');
    if (fs.existsSync(rootPhotos)) for (const e of fs.readdirSync(rootPhotos, { withFileTypes: true })) if (e.isDirectory()) uids.add(e.name);
    if (fs.existsSync(DATA)) for (const e of fs.readdirSync(DATA, { withFileTypes: true })) {
      if (!e.isDirectory() || e.name === 'backups' || e.name === 'photos') continue;
      uids.add(e.name);
      migrateDbBackupsForUid(e.name);
    }
    uids.forEach(uid => migratePhotosForUid(uid));
    try { if (fs.existsSync(rootPhotos) && !fs.readdirSync(rootPhotos).length) fs.rmdirSync(rootPhotos); } catch (_) {}
    try { const ru = path.join(ROOT, 'update-backups'); if (fs.existsSync(ru) && !fs.readdirSync(ru).length) fs.rmdirSync(ru); } catch (_) {}
  } catch (_) {}
}
function photosDir(uid) {
  migratePhotosForUid(uid);
  return path.join(DATA, 'photos', uid);
}
function ensureStoreDir(uid) {
  migratePhotosForUid(uid);
  migrateDbBackupsForUid(uid);
  fs.mkdirSync(dbBackupsDir(uid), { recursive: true });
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
const BACKUP_RETENTION_MS = 24 * 60 * 60 * 1000;
function backupDateFromName(name) {
  const m = String(name || '').match(/^products-(\d{4})-(\d{2})-(\d{2})T(\d{2})-(\d{2})-(\d{2})-(\d{3})Z\.json$/);
  if (!m) return null;
  const d = new Date(m[1] + '-' + m[2] + '-' + m[3] + 'T' + m[4] + ':' + m[5] + ':' + m[6] + '.' + m[7] + 'Z');
  return isNaN(d.getTime()) ? null : d;
}
function pruneBackups(dir) {
  try {
    if (!fs.existsSync(dir)) return;
    const cutoff = Date.now() - BACKUP_RETENTION_MS;
    for (const f of fs.readdirSync(dir)) {
      if (!f.startsWith('products-') || !f.endsWith('.json')) continue;
      const fp = path.join(dir, f);
      try {
        const st = fs.statSync(fp);
        const when = backupDateFromName(f) || st.mtime;
        if (when.getTime() < cutoff) fs.unlinkSync(fp);
      } catch (_) {}
    }
  } catch (_) {}
}
function listBackups(uid) {
  migrateDbBackupsForUid(uid);
  const dirs = [dbBackupsDir(uid), legacyDbBackupsDir(uid)];
  dirs.forEach(pruneBackups);
  const out = [];
  const seen = new Set();
  for (const dir of dirs) {
  if (!fs.existsSync(dir)) continue;
  for (const f of fs.readdirSync(dir)) {
    if (seen.has(f)) continue; seen.add(f);
    if (!f.startsWith('products-') || !f.endsWith('.json')) continue;
    const fp = path.join(dir, f);
    try {
      const st = fs.statSync(fp);
      const d = backupDateFromName(f) || st.mtime;
      let products = null;
      try { const j = JSON.parse(fs.readFileSync(fp, 'utf8')); if (j && Array.isArray(j.products)) products = j.products.length; } catch (_) {}
      out.push({ name: f, date: d.toISOString(), size: st.size, products });
    } catch (_) {}
  }
  }
  out.sort((a, b) => (a.date < b.date ? 1 : -1));
  return out;
}
function backupDbFile(file, dir) {
  try {
    if (!fs.existsSync(file)) return;
    fs.mkdirSync(dir, { recursive: true });
    pruneBackups(dir);
    const current = fs.readFileSync(file, 'utf8');
    const existing = fs.readdirSync(dir).filter(f => f.startsWith('products-')).sort();
    if (existing.length) {
      try { if (fs.readFileSync(path.join(dir, existing[existing.length - 1]), 'utf8') === current) return; } catch (_) {}
    }
    const ts = new Date().toISOString().replace(/[:.]/g, '-');
    fs.copyFileSync(file, path.join(dir, 'products-' + ts + '.json'));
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

// --- обновление модуля из zip-архива (кнопка «Обновить» в Настройках) ---
// Архив: <папка>/manifest.json + <папка>/payload/{SchetiksSklad|Коды}/...
// Пути только SchetiksSklad\... или Коды\...; data\ запрещена на всех уровнях.
const CRC_TABLE = (() => { const t = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(buf) { let c = 0xffffffff; for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
function unzipEntries(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 22) throw new Error('Не похоже на zip-архив');
  let eocd = -1;
  const minPos = Math.max(0, buf.length - 22 - 65536);
  for (let i = buf.length - 22; i >= minPos; i--) { if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; } }
  if (eocd < 0) throw new Error('Не найден конец zip-архива');
  const count = buf.readUInt16LE(eocd + 10);
  if (count > 5000) throw new Error('Слишком много файлов в архиве');
  let off = buf.readUInt32LE(eocd + 16);
  const entries = new Map();
  let total = 0;
  for (let n = 0; n < count; n++) {
    if (off + 46 > buf.length || buf.readUInt32LE(off) !== 0x02014b50) throw new Error('Повреждён zip-архив (каталог файлов)');
    const method = buf.readUInt16LE(off + 10);
    const crc = buf.readUInt32LE(off + 16);
    const csize = buf.readUInt32LE(off + 20);
    const usize = buf.readUInt32LE(off + 24);
    const nlen = buf.readUInt16LE(off + 28), elen = buf.readUInt16LE(off + 30), clen = buf.readUInt16LE(off + 32);
    const lho = buf.readUInt32LE(off + 42);
    const name = buf.toString('utf8', off + 46, off + 46 + nlen).replace(/\\/g, '/');
    off += 46 + nlen + elen + clen;
    if (!name || name.endsWith('/')) continue;
    total += usize;
    if (total > 200 * 1024 * 1024) throw new Error('Архив слишком большой после распаковки');
    if (lho + 30 > buf.length || buf.readUInt32LE(lho) !== 0x04034b50) throw new Error('Повреждён zip-архив (файл ' + name + ')');
    const lnlen = buf.readUInt16LE(lho + 26), lelen = buf.readUInt16LE(lho + 28);
    const dstart = lho + 30 + lnlen + lelen;
    const data = buf.subarray(dstart, dstart + csize);
    let out;
    if (method === 0) out = Buffer.from(data);
    else if (method === 8) out = zlib.inflateRawSync(data);
    else throw new Error('Неподдерживаемый метод сжатия в zip: ' + name);
    if (out.length !== usize) throw new Error('Размер не совпадает: ' + name);
    if (crc32(out) !== crc) throw new Error('Контрольная сумма zip не совпадает: ' + name);
    entries.set(name, out);
  }
  return entries;
}
function safeUpdateRel(p) {
  if (typeof p !== 'string' || !p) return false;
  const parts = p.replace(/\\/g, '/').split('/');
  if (parts.some(x => x === '' || x === '.' || x === '..')) return false;
  if (!(p.startsWith('SchetiksSklad/') || p.startsWith('Коды/'))) return false;
  if (parts.includes('data')) return false;
  const firstInner = parts[0] === 'SchetiksSklad' ? parts[1] : parts[0];
  if (['data', 'photos', 'update-backups', 'backups'].includes(firstInner)) return false;
  return true;
}
function readUpdatePackage(buf) {
  const entries = unzipEntries(buf);
  let manifestKey = null;
  for (const k of entries.keys()) {
    if ((k === 'manifest.json' || k.endsWith('/manifest.json')) && k.split('/').length <= 2) { manifestKey = k; break; }
  }
  if (!manifestKey) throw new Error('В архиве нет manifest.json — это не архив обновления Счётик Склад');
  const prefix = manifestKey.slice(0, manifestKey.length - 'manifest.json'.length);
  let man;
  try { man = JSON.parse(entries.get(manifestKey).toString('utf8')); } catch (_) { throw new Error('manifest.json повреждён'); }
  if (!man || !Array.isArray(man.files) || !Array.isArray(man.deletes)) throw new Error('manifest.json: нет списков files/deletes');
  const files = [];
  for (const f of man.files) {
    const p = f && f.path;
    if (!safeUpdateRel(p)) throw new Error('Запрещённый путь в обновлении: ' + p);
    const data = entries.get(prefix + 'payload/' + p);
    if (!data) throw new Error('В архиве нет файла из manifest: ' + p);
    const h = crypto.createHash('sha256').update(data).digest('hex');
    if (h !== String(f.sha256 || '').toLowerCase()) throw new Error('Контрольная сумма не совпадает: ' + p);
    files.push({ path: p, data });
  }
  const deletes = [];
  for (const p of man.deletes) {
    if (!safeUpdateRel(p)) throw new Error('Запрещённый путь в удалении: ' + p);
    deletes.push(p);
  }
  const restartFiles = ['SchetiksSklad/server.js', 'SchetiksSklad/Sklad.ps1', 'SchetiksSklad/Склад.bat', 'SchetiksSklad/start.bat'];
  return { manifest: man, files, deletes, needsRestart: files.some(f => restartFiles.includes(f.path)) };
}
function updateTargetPath(rel) {
  const parts = rel.split('/');
  if (parts[0] === 'SchetiksSklad') return path.join(ROOT, ...parts.slice(1));
  return path.join(path.dirname(ROOT), ...parts);
}
function applyUpdatePackage(pkg) {
  const guardRel = (rel) => {
    const parts = String(rel || '').replace(/\\/g, '/').split('/').filter(Boolean);
    const appParts = parts[0] === 'SchetiksSklad' ? parts.slice(1) : parts;
    if (['data', 'photos', 'update-backups', 'backups'].includes(appParts[0])) throw new Error('Отказ: пакет пытается изменить данные пользователя: ' + rel + ' (все данные лежат только в data\\ и обновлениями не трогаются)');
  };
  (pkg.files || []).forEach(f => guardRel(f.path));
  (pkg.deletes || []).forEach(guardRel);
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupRoot = path.join(DATA, 'backups', 'updates', stamp);
  fs.mkdirSync(backupRoot, { recursive: true });
  const applied = [], deleted = [];
  const backupOne = (rel) => {
    const t = updateTargetPath(rel);
    if (fs.existsSync(t) && fs.statSync(t).isFile()) {
      const b = path.join(backupRoot, ...rel.split('/'));
      fs.mkdirSync(path.dirname(b), { recursive: true });
      fs.copyFileSync(t, b);
    }
  };
  for (const f of pkg.files) {
    backupOne(f.path);
    const target = updateTargetPath(f.path);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    const tmp = target + '.tmp-update';
    fs.writeFileSync(tmp, f.data);
    fs.renameSync(tmp, target);
    applied.push(f.path);
  }
  for (const rel of pkg.deletes) {
    backupOne(rel);
    const target = updateTargetPath(rel);
    if (fs.existsSync(target) && fs.statSync(target).isFile()) { fs.unlinkSync(target); deleted.push(rel); }
  }
  let updateInfo = null;
  try {
    const man = pkg.manifest || {};
    let ver = '';
    if (man.forModuleVersion && man.seq != null) ver = String(man.forModuleVersion) + '-' + String(man.seq).padStart(3, '0');
    else if (man.version) ver = String(man.version);
    if (ver) {
      updateInfo = { version: ver, seq: man.seq != null ? man.seq : null, forModuleVersion: man.forModuleVersion || '', name: man.slug || '', note: man.note || '', appliedAt: new Date().toISOString() };
      writeJsonAtomic(path.join(DATA, 'update-info.json'), updateInfo);
      try {
        const hf = path.join(DATA, 'update-history.json');
        let hist = [];
        try { if (fs.existsSync(hf)) { const h = JSON.parse(fs.readFileSync(hf, 'utf8')); if (Array.isArray(h)) hist = h; } } catch (_) {}
        hist.push({ version: ver, appliedAt: updateInfo.appliedAt, files: applied, deleted });
        writeJsonAtomic(hf, hist);
      } catch (_) {}
    }
  } catch (_) {}
  return { applied, deleted, backupDir: 'data/backups/updates/' + stamp, needsRestart: pkg.needsRestart, updateInfo };
}

// --- полный выход по кнопке «Выход» в шапке ---
// Сервер отвечает, затем: (1) отложенно завершает хост трея (PowerShell с Sklad.ps1)
// и собственный процесс — окно программы, сервер и трей закрываются целиком.
// Если сервер запущен окном (start.bat), трея нет — завершится только сервер.
function shutdownEverything() {
  try {
    const ps = "Start-Sleep -Seconds 1; Get-CimInstance Win32_Process -Filter \"Name='powershell.exe' OR Name='pwsh.exe'\" | Where-Object { $_.CommandLine -like '*Sklad.ps1*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }; Stop-Process -Id " + process.pid + " -Force -ErrorAction SilentlyContinue";
    const enc = Buffer.from(ps, 'utf16le').toString('base64');
    const child = spawn('powershell.exe', ['-NoProfile', '-EncodedCommand', enc], { detached: true, stdio: 'ignore' });
    child.on('error', () => {});
    child.unref();
  } catch (_) {}
}


const SKIP_SEARCH_DIRS = new Set(['node_modules','.git','.cache','.local','AppData','$RECYCLE.BIN','System Volume Information','Program Files','Program Files (x86)','Windows','proc','sys','dev']);
function findFoldersByName(name, maxDepth) {
  const wanted = String(name || '').trim();
  if (!wanted || /[\\/:]/.test(wanted)) return [];
  let home = '';
  try { home = os.homedir(); } catch (_) { return []; }
  if (!home) return [];
  const found = []; const seen = new Set();
  const queue = [{ dir: home, depth: 0 }];
  let visited = 0;
  while (queue.length && visited < 20000 && found.length < 5) {
    const cur = queue.shift();
    let entries = [];
    try { entries = fs.readdirSync(cur.dir, { withFileTypes: true }); } catch (_) { continue; }
    visited++;
    for (const e of entries) {
      if (!e.isDirectory() || SKIP_SEARCH_DIRS.has(e.name)) continue;
      const full = path.join(cur.dir, e.name);
      if (e.name === wanted && !seen.has(full)) { seen.add(full); found.push(full); }
      if (cur.depth < (maxDepth || 5)) queue.push({ dir: full, depth: cur.depth + 1 });
    }
  }
  return found;
}
function pickFolderNative(label) {
  const _label = String(label || 'Папка выгрузки');
  return new Promise((resolve, reject) => {
    const done = (err, stdout, stderr) => {
      if (err) {
        const msg = String((stderr || '') + ' ' + (err.message || ''));
        if (/cancel|отмен|-128/i.test(msg)) return resolve('');
        return reject(err);
      }
      let v = String(stdout || '').trim();
      if (v.length > 3) v = v.replace(/[\\/]+$/, '');
      resolve(v);
    };
    if (process.platform === 'win32') {
      const ps = "Add-Type -AssemblyName System.Windows.Forms; $d = New-Object System.Windows.Forms.FolderBrowserDialog; $d.Description = '" + _label.replace(/'/g, "''") + "'; $d.ShowNewFolderButton = $true; if ($d.ShowDialog() -eq [System.Windows.Forms.DialogResult]::OK) { [Console]::Out.Write($d.SelectedPath) }";
      const enc = Buffer.from(ps, 'utf16le').toString('base64');
      execFile('powershell.exe', ['-NoProfile', '-STA', '-EncodedCommand', enc], { timeout: 10 * 60 * 1000, maxBuffer: 64 * 1024 }, done);
      return;
    }
    if (process.platform === 'darwin') {
      execFile('osascript', ['-e', 'POSIX path of (choose folder with prompt "' + _label.replace(/"/g, '') + '")'], { timeout: 10 * 60 * 1000, maxBuffer: 64 * 1024 }, done);
      return;
    }
    execFile('zenity', ['--file-selection', '--directory', '--title=' + _label], { timeout: 10 * 60 * 1000, maxBuffer: 64 * 1024 }, (err, stdout, stderr) => {
      if (err && err.code === 1) return resolve('');
      done(err, stdout, stderr);
    });
  });
}

function defaultUpdateFolder() { return path.join(os.homedir(), 'Downloads'); }
function updateFolderSetting() {
  try {
    const f = path.join(DATA, 'update-folder.json');
    if (fs.existsSync(f)) {
      const j = JSON.parse(fs.readFileSync(f, 'utf8'));
      const v = String((j && j.folder) || '').trim();
      if (v) return v;
    }
  } catch (_) {}
  return defaultUpdateFolder();
}
function scanUpdateFolder() {
  const folder = updateFolderSetting();
  const cur = currentInstalledVersion();
  let names = [];
  try { names = fs.readdirSync(folder); } catch (_) {}
  const cand = [];
  names.forEach(n => {
    if (!/\.zip$/i.test(String(n))) return;
    const m = String(n).match(/V\d+\.\d+(?:-\d+)?/i);
    if (!m) return;
    cand.push({ name: String(n), ver: m[0].toUpperCase() });
  });
  cand.sort((a, b) => compareVerStr(b.ver, a.ver) || String(a.name).localeCompare(String(b.name)));
  for (const c of cand) {
    try {
      const pkg = readUpdatePackage(fs.readFileSync(path.join(folder, c.name)));
      const ver = pkgVersionOf(pkg.manifest);
      if (!ver || !parseVerStr(ver)) continue;
      if (compareVerStr(ver, cur) <= 0) continue;
      return { folder, currentVersion: cur, found: { name: c.name, version: ver, state: 'new', needsRestart: !!pkg.needsRestart } };
    } catch (_) {}
  }
  return { folder, currentVersion: cur, found: null };
}

const server = http.createServer(async (req, res) => {
  try {
    const u = new URL(req.url, 'http://127.0.0.1');
    const p = decodeURIComponent(u.pathname);
    const method = req.method || 'GET';

    // --- служебные файлы модуля ---
    if (p === '/api/health' && method === 'GET') return sendJson(res, 200, { ok: true, mode: 'local-server' });
    if (p === '/api/update-folder' && method === 'GET') {
      return sendJson(res, 200, { ok: true, folder: updateFolderSetting(), defaultFolder: defaultUpdateFolder() });
    }
    if (p === '/api/update-folder/pick' && method === 'POST') {
      try {
        const picked = await pickFolderNative('Папка с обновлениями');
        const fp = String(picked || '').trim();
        if (!fp) return sendJson(res, 200, { ok: true, path: '' });
        let st;
        try { st = fs.statSync(fp); } catch (_) { return sendJson(res, 400, { error: 'Папка не найдена: ' + fp }); }
        if (!st.isDirectory()) return sendJson(res, 400, { error: 'Это не папка: ' + fp });
        try { writeJsonAtomic(path.join(DATA, 'update-folder.json'), { folder: fp }); } catch (_) {}
        return sendJson(res, 200, { ok: true, path: fp });
      } catch (e) {
        return sendJson(res, 400, { error: 'Не удалось открыть выбор папки на компьютере: ' + ((e && e.message) || e) });
      }
    }
    if (p === '/api/update-folder/scan' && method === 'GET') {
      return sendJson(res, 200, Object.assign({ ok: true }, scanUpdateFolder()));
    }
    if (p === '/api/update/apply-file' && method === 'POST') {
      let body;
      try { body = JSON.parse(await readBody(req, 1024 * 1024)); } catch (_) { return sendJson(res, 400, { error: 'bad body' }); }
      try {
        const rawName = String((body && body.name) || '');
        const base = path.basename(rawName);
        if (!base || base !== rawName || !/\.zip$/i.test(base)) return sendJson(res, 400, { error: 'Некорректное имя архива' });
        const full = path.join(updateFolderSetting(), base);
        if (!fs.existsSync(full) || !fs.statSync(full).isFile()) return sendJson(res, 404, { error: 'Архив не найден в папке обновлений' });
        const pkg = readUpdatePackage(fs.readFileSync(full));
        const _blocked = versionBlockReason(pkg);
        if (_blocked) return sendJson(res, 409, { error: _blocked });
        const result = applyUpdatePackage(pkg);
        return sendJson(res, 200, Object.assign({ ok: true }, result));
      } catch (e) { return sendJson(res, 400, { error: String((e && e.message) || e) }); }
    }
    if (p === '/api/update-info' && method === 'GET') {
      try {
        const f = path.join(DATA, 'update-info.json');
        if (fs.existsSync(f)) return sendJson(res, 200, { ok: true, info: JSON.parse(fs.readFileSync(f, 'utf8')) });
      } catch (_) {}
      return sendJson(res, 200, { ok: true, info: null });
    }
    if (p === '/api/open-folder' && method === 'POST') {
      let body;
      try { body = JSON.parse(await readBody(req, 64 * 1024)); } catch (_) { return sendJson(res, 400, { error: 'bad body' }); }
      let dirPath = String((body && body.path) || '').trim();
      const byName = String((body && body.name) || '').trim();
      if (!dirPath && byName) {
        const found = findFoldersByName(byName, 5);
        if (found.length === 1) dirPath = found[0];
        else if (found.length > 1) return sendJson(res, 400, { error: 'Найдено несколько папок с именем «' + byName + '» — откройте нужную через проводник или выберите папку выгрузки заново' });
        else return sendJson(res, 400, { error: 'Не нашлась папка «' + byName + '» — выберите папку выгрузки заново' });
      }
      if (!dirPath || dirPath.length > 1000) return sendJson(res, 400, { error: 'Не указана папка выгрузки' });
      const abs = path.resolve(dirPath);
      let st;
      try { st = fs.statSync(abs); } catch (_) { return sendJson(res, 400, { error: 'Папка не найдена: ' + abs }); }
      if (!st.isDirectory()) return sendJson(res, 400, { error: 'Это не папка: ' + abs });
      try {
        const opener = process.platform === 'win32' ? 'explorer.exe' : (process.platform === 'darwin' ? 'open' : 'xdg-open');
        const child = spawn(opener, [abs], { detached: true, stdio: 'ignore' });
        child.on('error', () => {});
        child.unref();
      } catch (_) { return sendJson(res, 500, { error: 'Не удалось открыть папку' }); }
      return sendJson(res, 200, { ok: true, opened: abs });
    }
    if (p === '/api/pick-export-folder' && method === 'POST') {
      try {
        const picked = await pickFolderNative();
        const fp = String(picked || '').trim();
        if (!fp) return sendJson(res, 200, { ok: true, path: '' });
        let st;
        try { st = fs.statSync(fp); } catch (_) { return sendJson(res, 400, { error: 'Папка не найдена: ' + fp }); }
        if (!st.isDirectory()) return sendJson(res, 400, { error: 'Это не папка: ' + fp });
        return sendJson(res, 200, { ok: true, path: fp });
      } catch (e) {
        return sendJson(res, 400, { error: 'Не удалось открыть выбор папки на компьютере: ' + ((e && e.message) || e) });
      }
    }
    if (p === '/api/save-export-file' && method === 'POST') {
      let body;
      try { body = JSON.parse(await readBody(req, 128 * 1024 * 1024)); } catch (_) { return sendJson(res, 400, { error: 'bad body' }); }
      const dirPath = String((body && body.path) || '').trim();
      const rawName = String((body && body.name) || '').trim();
      const dataB64 = String((body && body.dataBase64) || '');
      if (!dirPath || dirPath.length > 1000) return sendJson(res, 400, { error: 'Не указана папка выгрузки' });
      if (!rawName || rawName === '.' || rawName === '..' || /[\\/:*?"<>|\u0000-\u001f]/.test(rawName)) return sendJson(res, 400, { error: 'Некорректное имя файла' });
      const absDir = path.resolve(dirPath);
      let st;
      try { st = fs.statSync(absDir); } catch (_) { return sendJson(res, 400, { error: 'Папка не найдена: ' + absDir }); }
      if (!st.isDirectory()) return sendJson(res, 400, { error: 'Это не папка: ' + absDir });
      try {
        const target = path.join(absDir, rawName);
        if (path.dirname(target) !== absDir) return sendJson(res, 400, { error: 'Некорректное имя файла' });
        fs.writeFileSync(target, Buffer.from(dataB64, 'base64'));
        return sendJson(res, 200, { ok: true, saved: target });
      } catch (e) { return sendJson(res, 500, { error: 'Не удалось сохранить файл: ' + ((e && e.message) || e) }); }
    }
    if (p === '/api/ui-settings' && method === 'GET') {
      return sendJson(res, 200, readJson(path.join(DATA, 'ui-settings.json'), {}));
    }
    if (p === '/api/ui-settings' && method === 'POST') {
      let body;
      try { body = JSON.parse(await readBody(req, 4 * 1024 * 1024)); } catch (_) { return sendJson(res, 400, { error: 'bad body' }); }
      if (!body || typeof body !== 'object' || Array.isArray(body)) return sendJson(res, 400, { error: 'object required' });
      const clean = {};
      Object.keys(body).forEach(k => {
        if (!/^kp-[A-Za-z0-9_-]+$/.test(k) || k.length > 80) return;
        const v = body[k];
        if (typeof v === 'string' && v.length <= 200000) clean[k] = v;
      });
      try {
        fs.mkdirSync(DATA, { recursive: true });
        writeJsonAtomic(path.join(DATA, 'ui-settings.json'), clean);
        return sendJson(res, 200, { ok: true, count: Object.keys(clean).length });
      } catch (e) { return sendJson(res, 500, { error: 'Не удалось сохранить настройки интерфейса: ' + ((e && e.message) || e) }); }
    }
    if (p === '/api/char-dictionary' && method === 'GET') {
      try {
        const f = path.join(DATA, 'char-dictionary.json');
        if (fs.existsSync(f)) return sendJson(res, 200, { ok: true, dict: JSON.parse(fs.readFileSync(f, 'utf8')) });
      } catch (_) {}
      return sendJson(res, 200, { ok: true, dict: {} });
    }
    if (p === '/api/char-dictionary' && method === 'POST') {
      let body;
      try { body = JSON.parse(await readBody(req, 4 * 1024 * 1024)); } catch (_) { return sendJson(res, 400, { error: 'bad body' }); }
      try {
        const clean = {};
        let frozen = false;
        if (body && typeof body === 'object') {
          if (body._frozen === true) frozen = true;
          Object.keys(body).forEach(k => {
            const name = String(k || '').trim();
            if (!name || name.startsWith('_') || name.length > 120) return;
            const vals = Array.isArray(body[k]) ? body[k] : [];
            clean[name] = [...new Set(vals.map(v => String(v == null ? '' : v).trim()).filter(Boolean))].filter(v => v.length <= 300).sort((a, b) => a.localeCompare(b, 'ru')).slice(0, 500);
          });
        }
        const sorted = {};
        Object.keys(clean).sort((a, b) => a.localeCompare(b, 'ru')).forEach(k => { sorted[k] = clean[k]; });
        if (frozen) sorted._frozen = true;
        fs.mkdirSync(DATA, { recursive: true });
        writeJsonAtomic(path.join(DATA, 'char-dictionary.json'), sorted);
        return sendJson(res, 200, { ok: true, count: Object.keys(clean).length });
      } catch (e) { return sendJson(res, 500, { error: 'Не удалось сохранить словарь характеристик: ' + ((e && e.message) || e) }); }
    }
    if (p === '/api/shutdown' && method === 'POST') {
      sendJson(res, 200, { ok: true });
      shutdownEverything();
      setTimeout(() => process.exit(0), 250);
      return;
    }
    if ((p === '/api/update/inspect' || p === '/api/update/apply') && method === 'POST') {
      let buf;
      try { buf = await readBody(req, 64 * 1024 * 1024); } catch (_) { return sendJson(res, 400, { error: 'bad body' }); }
      try {
        const pkg = readUpdatePackage(buf);
        if (p.endsWith('/inspect')) {
          const _man = pkg.manifest || {};
          return sendJson(res, 200, { ok: true, note: _man.note || '', created: _man.created || '', updateVersion: pkgVersionOf(_man), currentVersion: currentInstalledVersion(), versionBlocked: versionBlockReason(pkg) || '', files: pkg.files.map(f => f.path), deletes: pkg.deletes, needsRestart: pkg.needsRestart });
        }
        const _blocked = versionBlockReason(pkg);
        if (_blocked) return sendJson(res, 409, { error: _blocked });
        const result = applyUpdatePackage(pkg);
        console.log('update applied:', result.applied.join(', '));
        return sendJson(res, 200, Object.assign({ ok: true }, result));
      } catch (e) { return sendJson(res, 400, { error: String((e && e.message) || e) }); }
    }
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
    const KINESCOPE_API_BASE = process.env.KINESCOPE_API_BASE || 'https://api.kinescope.io/v1';
    const KINESCOPE_UPLOADER_URL = process.env.KINESCOPE_UPLOADER_URL || 'https://uploader.kinescope.io/v2/video';
    if ((p === '/api/kinescope/projects' || p === '/api/kinescope/status') && method === 'POST') {
      let body; try { body = JSON.parse(await readBody(req, 64 * 1024)); } catch (_) { return sendJson(res, 400, { error: 'bad body' }); }
      const token = String((body && body.token) || '').trim();
      if (!token || token.length > 200) return sendJson(res, 400, { error: 'Нужен токен Kinescope' });
      let target;
      if (p.endsWith('/projects')) target = KINESCOPE_API_BASE + '/projects';
      else {
        const id = String((body && body.id) || '').trim();
        if (!id || !/^[A-Za-z0-9_-]+$/.test(id)) return sendJson(res, 400, { error: 'Нужен ID видео Kinescope' });
        target = KINESCOPE_API_BASE + '/videos/' + encodeURIComponent(id);
      }
      try {
        const r = await fetch(target, { headers: { Authorization: 'Bearer ' + token, Accept: 'application/json' } });
        const text = await r.text();
        res.writeHead(r.status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
        return res.end(text);
      } catch (e) { return sendJson(res, 502, { error: 'Kinescope недоступен: ' + String((e && e.message) || e) }); }
    }
    if (p === '/api/kinescope/upload-url' && method === 'POST') {
      let body; try { body = JSON.parse(await readBody(req, 64 * 1024)); } catch (_) { return sendJson(res, 400, { error: 'bad body' }); }
      const token = String((body && body.token) || '').trim();
      const parentId = String((body && body.parentId) || '').trim();
      const title = String((body && body.title) || 'Видео').trim().slice(0, 300);
      const url = String((body && body.url) || '').trim();
      if (!token || token.length > 200) return sendJson(res, 400, { error: 'Нужен токен Kinescope (Настройки → Контент)' });
      if (!parentId || !/^[A-Za-z0-9_-]+$/.test(parentId)) return sendJson(res, 400, { error: 'Выберите проект Kinescope в Настройках (Контент)' });
      if (!/^https:\/\//i.test(url)) return sendJson(res, 400, { error: 'Нужна прямая https-ссылка на видеофайл' });
      try {
        const r = await fetch(KINESCOPE_UPLOADER_URL, {
          method: 'POST',
          headers: {
            Authorization: 'Bearer ' + token,
            'X-Parent-ID': parentId,
            'X-Video-Title': title,
            'X-Video-URL': url
          }
        });
        const text = await r.text();
        res.writeHead(r.status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
        return res.end(text);
      } catch (e) { return sendJson(res, 502, { error: 'Kinescope недоступен: ' + String((e && e.message) || e) }); }
    }
    const PIXHOST_API_URL = process.env.PIXHOST_API_URL || 'https://api.pixhost.to/images';
    if (p === '/api/imghost/pixhost' && method === 'POST') {
      let body; try { body = JSON.parse(await readBody(req, 64 * 1024)); } catch (_) { return sendJson(res, 400, { error: 'bad body' }); }
      const url = String((body && body.url) || '').trim();
      const filename = String((body && body.filename) || 'photo.jpg').trim().slice(0, 120) || 'photo.jpg';
      if (!/^https?:\/\//i.test(url)) return sendJson(res, 400, { error: 'Нужна прямая ссылка на фото' });
      try {
        const dl = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
        if (!dl.ok) return sendJson(res, 502, { error: 'Сервер не смог скачать фото: HTTP ' + dl.status });
        const buf = Buffer.from(await dl.arrayBuffer());
        if (!buf.length) return sendJson(res, 502, { error: 'Фото скачалось пустым' });
        if (buf.length > 20 * 1024 * 1024) return sendJson(res, 413, { error: 'Фото больше 20 МБ — Pixhost не примет' });
        const fd = new FormData();
        fd.append('img', new Blob([buf], { type: dl.headers.get('content-type') || 'image/jpeg' }), filename);
        fd.append('content_type', '0');
        const up = await fetch(PIXHOST_API_URL, { method: 'POST', body: fd });
        const txt = await up.text();
        let j = null; try { j = JSON.parse(txt); } catch (_) {}
        const show = String((j && j.show_url) || '');
        const m = show.match(/pixhost\.to\/show\/(\d+)\/(.+)$/);
        if (!m) return sendJson(res, 502, { error: 'Pixhost не вернул ссылку: ' + txt.slice(0, 150) });
        const tm = String((j && j.th_url) || '').match(/t(\d+)\.pixhost\.to/);
        const direct = 'https://img' + (tm ? tm[1] : '3') + '.pixhost.to/images/' + m[1] + '/' + m[2];
        return sendJson(res, 200, { ok: true, direct, show });
      } catch (e) { return sendJson(res, 502, { error: 'Загрузка на Pixhost не удалась: ' + String((e && e.message) || e) }); }
    }
    if (p === '/api/imghost/head' && method === 'POST') {
      let body; try { body = JSON.parse(await readBody(req, 64 * 1024)); } catch (_) { return sendJson(res, 400, { error: 'bad body' }); }
      const url = String((body && body.url) || '').trim();
      if (!/^https?:\/\//i.test(url)) return sendJson(res, 400, { error: 'bad url' });
      try {
        let r = await fetch(url, { method: 'HEAD' });
        if (r.status === 405 || r.status === 501) r = await fetch(url, { headers: { Range: 'bytes=0-0' } });
        return sendJson(res, 200, { ok: r.ok, status: r.status });
      } catch (e) { return sendJson(res, 200, { ok: false, status: 0 }); }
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
        backupDbFile(file, dbBackupsDir(uid));
        writeJsonAtomic(file, body);
        return sendJson(res, 200, { ok: true });
      }
    }
    m = p.match(/^\/api\/backups\/([^/]+)(?:\/([^/]+))?$/);
    if (m) {
      const uid = safeUid(m[1]); if (!uid) return sendJson(res, 400, { error: 'bad uid' });
      if (method !== 'GET') return sendJson(res, 405, { error: 'method not allowed' });
      if (!m[2]) return sendJson(res, 200, { backups: listBackups(uid) });
      const name = path.basename(decodeURIComponent(m[2]));
      if (!/^products-[\w.-]+\.json$/.test(name)) return sendJson(res, 400, { error: 'bad backup name' });
      migrateDbBackupsForUid(uid);
      let file = path.join(dbBackupsDir(uid), name);
      if (!fs.existsSync(file)) file = path.join(storeDir(uid), 'backups', name);
      if (!fs.existsSync(file)) return sendJson(res, 404, { error: 'no backup' });
      const data = readJson(file, null);
      if (!data) return sendJson(res, 500, { error: 'backup unreadable' });
      return sendJson(res, 200, data);
    }
    m = p.match(/^\/files\/([^/]+)\/photos\/([^/]+)$/);
    if (m && method === 'GET') {
      const uid = safeUid(m[1]); if (!uid) return sendJson(res, 400, { error: 'bad uid' });
      const fname = path.basename(decodeURIComponent(m[2]));
      const dirs = [photosDir(uid), path.join(ROOT, 'photos', uid), path.join(storeDir(uid), 'photos')];
      for (const d0 of dirs) {
        const dir = path.resolve(d0);
        const file = path.resolve(dir, fname);
        if (file.startsWith(dir + path.sep) && fs.existsSync(file)) return serveFile(res, file);
      }
      return sendJson(res, 404, { error: 'no file' });
    }

    // --- статика из папки модуля (без data\ и без самого сервера) ---
    if (method !== 'GET') return sendJson(res, 405, { error: 'method not allowed' });
    const rel = p === '/' ? 'index.html' : p.replace(/^\/+/, '');
    const firstSeg = rel.split('/')[0];
    if (firstSeg === 'data' || firstSeg === 'photos' || firstSeg === 'update-backups' || firstSeg === 'backups' || rel === 'server.js' || rel === 'start.bat') return sendJson(res, 404, { error: 'not found' });
    const file = path.resolve(ROOT, rel);
    if (!file.startsWith(ROOT + path.sep) && file !== ROOT) return sendJson(res, 404, { error: 'not found' });
    if (!fs.existsSync(file) || !fs.statSync(file).isFile()) return sendJson(res, 404, { error: 'not found' });
    return serveFile(res, file);
  } catch (e) {
    console.error(e);
    try { sendJson(res, 500, { error: String(e && e.message || e) }); } catch (_) {}
  }
});

migrateLegacyLayout();
server.listen(PORT, HOST, () => {
  try {
    const dbRoot = path.join(DATA, 'backups', 'db');
    if (fs.existsSync(dbRoot)) for (const e of fs.readdirSync(dbRoot, { withFileTypes: true })) if (e.isDirectory()) pruneBackups(path.join(dbRoot, e.name));
    if (fs.existsSync(DATA)) for (const e of fs.readdirSync(DATA, { withFileTypes: true })) if (e.isDirectory() && e.name !== 'backups' && e.name !== 'photos') pruneBackups(path.join(DATA, e.name, 'backups'));
  } catch (_) {}
  console.log('Модуль товаров: http://localhost:' + PORT + '  (данные: ' + DATA + ')');
  console.log('Остановка: Ctrl+C');
});
