// Жергілікті сынақ сервері: Supabase-тің RPC, Storage және sl-file функциясын эмуляциялайды.
// node server.js <app_dir> <storage_dir> [port]
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const { Pool } = require('pg');
const APP = path.resolve(process.argv[2] || '../app'), STORE = path.resolve(process.argv[3] || './storage');
const PORT = +(process.argv[4] || 8790);
const pool = new Pool({ host: '/var/tmp', port: 5499, user: 'postgres', database: 'sl' });
const SECRET = 'dev-secret';
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', '.pdf': 'application/pdf', '.ico': 'image/x-icon' };
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-upsert',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, OPTIONS' };
const send = (res, code, body, h = {}) => { res.writeHead(code, { ...cors, 'Content-Type': 'application/json', ...h }); res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body)); };
const readBody = req => new Promise(r => { const c = []; req.on('data', d => c.push(d)); req.on('end', () => r(Buffer.concat(c))); });
const sign = p => crypto.createHmac('sha256', SECRET).update(p + '|' + Math.floor(Date.now() / 6e5)).digest('hex').slice(0, 32);
const ok = (p, t) => t === sign(p);

let sigs = null;
async function fnSig(name) {
  if (!sigs) {
    const r = await pool.query(`select p.proname, p.proargnames, array(select format_type(t, null) from unnest(p.proargtypes) t) types
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public'`);
    sigs = {}; for (const x of r.rows) sigs[x.proname] = { names: x.proargnames || [], types: x.types };
  }
  return sigs[name];
}
async function call(fn, args, role) {
  const s = await fnSig(fn); if (!s) throw { status: 404, message: 'Could not find the function ' + fn };
  const parts = [], vals = [];
  for (const [k, v] of Object.entries(args || {})) {
    const i = s.names.indexOf(k); if (i < 0) throw { status: 404, message: 'Could not find the function ' + fn + ' with arg ' + k };
    const t = s.types[i]; vals.push(v == null ? null : (t === 'jsonb' || t === 'json') ? JSON.stringify(v) : Array.isArray(v) ? v : v);
    parts.push(`${k} => $${vals.length}::${t}`);
  }
  const c = await pool.connect();
  try {
    await c.query('begin'); await c.query(`set local role ${role}`);
    const r = await c.query(`select to_jsonb(public.${fn}(${parts.join(', ')})) as r`, vals);
    await c.query('commit'); return r.rows[0].r;
  } catch (e) { await c.query('rollback').catch(() => {}); throw { status: 400, message: e.message }; }
  finally { c.release(); }
}

http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x');
  if (req.method === 'OPTIONS') return send(res, 204, '');
  try {
    if (u.pathname.startsWith('/rest/v1/rpc/')) {
      const fn = u.pathname.slice(13); const b = (await readBody(req)).toString() || '{}';
      const r = await call(fn, JSON.parse(b), 'anon'); return send(res, 200, r === null ? 'null' : r);
    }
    if (u.pathname === '/functions/v1/sl-file') {
      const b = JSON.parse((await readBody(req)).toString() || '{}');
      if (b.op === 'thumb') {
        const urls = {}, seen = {};
        for (const p of (b.paths || [])) {
          const pre = (p.match(/^g[5-9]\/(kt|ad)\//) || [''])[0]; if (!pre) continue;
          if (!(pre in seen)) { try { await call('sl_file_check', { p_token: b.token || '', p_path: p, p_op: 'thumb' }, 'service_role'); seen[pre] = true }
            catch (e) { if (e.message === 'AUTH') return send(res, 401, { message: 'AUTH' }); seen[pre] = false } }
          if (seen[pre] && fs.existsSync(path.join(STORE, p))) urls[p] = `http://${req.headers.host}/storage/v1/object/sign/content/${p}?token=${sign(p)}`;
        }
        return send(res, 200, { urls });
      }
      try { await call('sl_file_check', { p_token: b.token || '', p_path: b.path || '', p_op: b.op || 'get' }, 'service_role'); }
      catch (e) { return send(res, e.message === 'AUTH' ? 401 : 403, { message: e.message }); }
      const base = `http://${req.headers.host}/storage/v1/object`;
      if (b.op === 'put') return send(res, 200, { url: `${base}/upload/sign/content/${b.path}?token=${sign(b.path)}` });
      if (b.op === 'delete') { fs.rmSync(path.join(STORE, b.path), { force: true }); return send(res, 200, { ok: true }); }
      if (!fs.existsSync(path.join(STORE, b.path))) return send(res, 404, { message: 'NOT_FOUND' });
      const dl = b.op === 'download' ? `&download=${encodeURIComponent(b.name || path.basename(b.path))}` : '';
      return send(res, 200, { url: `${base}/sign/content/${b.path}?token=${sign(b.path)}${dl}` });
    }
    let m;
    if ((m = u.pathname.match(/^\/storage\/v1\/object\/upload\/sign\/content\/(.+)$/)) && req.method === 'PUT') {
      const p = decodeURIComponent(m[1]); if (!ok(p, u.searchParams.get('token'))) return send(res, 400, { message: 'bad sig' });
      const f = path.join(STORE, p); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, await readBody(req));
      return send(res, 200, { Key: 'content/' + p });
    }
    if ((m = u.pathname.match(/^\/storage\/v1\/object\/sign\/content\/(.+)$/))) {
      const p = decodeURIComponent(m[1]); if (!ok(p, u.searchParams.get('token'))) return send(res, 400, { message: 'bad sig' });
      const f = path.join(STORE, p); if (!fs.existsSync(f)) return send(res, 404, { message: 'not found' });
      const h = { 'Content-Type': (MIME[path.extname(f)] || 'application/octet-stream').replace('text/html; charset=utf-8', 'text/plain; charset=utf-8') };
      if (u.searchParams.get('download')) h['Content-Disposition'] = `attachment; filename*=UTF-8''${encodeURIComponent(u.searchParams.get('download'))}`;
      return send(res, 200, fs.readFileSync(f), h);
    }
    // статикалық файлдар
    let p = decodeURIComponent(u.pathname); if (p.endsWith('/')) p += 'index.html';
    const f = path.join(APP, p); if (!f.startsWith(APP) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return send(res, 404, 'not found', { 'Content-Type': 'text/plain' });
    return send(res, 200, fs.readFileSync(f), { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' });
  } catch (e) { return send(res, e.status || 500, { message: e.message || String(e) }); }
}).listen(PORT, () => console.log('dev server on', PORT));
