// Ертең (бұрынғы Sabaq Lab): HTML көрнекіліктердің алдын ала көрінісін (<path>.t.webp) жасап, қоймаға жүктейді.
// node make-thumbs.js <api> <key> <login> <password> [--force | --force=<жол-префиксі>]
// Әр көрнекілік A4 енімен (794px) ашылып, жоғарғы 4:3 бөлігі суретке түсіріледі.
const { chromium } = require(process.env.PW || 'playwright');
const [api, key, login, password, flag] = process.argv.slice(2);
const H = { apikey: key, 'Content-Type': 'application/json' };
async function rpc(fn, a) {
  const r = await fetch(`${api}/rest/v1/rpc/${fn}`, { method: 'POST', headers: H, body: JSON.stringify(a) });
  const t = await r.text(); const d = t ? JSON.parse(t) : null;
  if (!r.ok || (d && d.error)) throw new Error(fn + ': ' + ((d && (d.message || d.error)) || r.status));
  return d;
}
let TOKEN;
async function file(body) {
  const r = await fetch(`${api}/functions/v1/sl-file`, { method: 'POST', headers: H, body: JSON.stringify({ token: TOKEN, ...body }) });
  const d = await r.json(); if (!r.ok) throw new Error('sl-file ' + body.op + ': ' + d.message); return d;
}
const thumbPath = p => p.replace(/\.[a-z0-9]+$/i, '') + '.t.webp';
(async () => {
  TOKEN = login === '-' ? password : (await rpc('login', { p_login: login, p_password: password })).token;
  const lib = await rpc('my_library', { p_token: TOKEN });
  let V = lib.visuals.filter(v => /html/.test(v.mime));
  // --force=<prefix>: тек осы жолдан басталатын көрнекіліктерді қайта жасау (мысалы --force=g6/ad/)
  if (flag && flag.startsWith('--force=')) V = V.filter(v => v.path.startsWith(flag.slice(8)));
  else if (flag !== '--force') {
    const have = (await file({ op: 'thumb', paths: V.map(v => thumbPath(v.path)) })).urls || {};
    V = V.filter(v => !have[thumbPath(v.path)]);
  }
  console.log('жасалады:', V.length);
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 794, height: 1123 }, deviceScaleFactor: 1 });
  let i = 0;
  for (const v of V) {
    const { url } = await file({ op: 'get', path: v.path });
    const html = await (await fetch(url)).text();
    await pg.setContent(html, { waitUntil: 'load', timeout: 60000 }).catch(() => { });
    await pg.evaluate(() => document.fonts && document.fonts.ready).catch(() => { });
    // көрнекіліктің өз құралдар жолағын (fixed/sticky) жасырамыз — суретте тек парақ көрінсін
    await pg.evaluate(() => { for (const e of document.querySelectorAll('body *')) { const p = getComputedStyle(e).position; if (p === 'fixed' || p === 'sticky') e.style.display = 'none'; } window.scrollTo(0, 0); }).catch(() => { });
    await pg.waitForTimeout(400);
    const png = await pg.screenshot({ clip: { x: 0, y: 0, width: 794, height: 596 } });
    // PNG → WebP (браузердің өзінде)
    const webp = await pg.evaluate(async b64 => {
      const im = new Image(); im.src = 'data:image/png;base64,' + b64; await im.decode();
      const c = document.createElement('canvas'); c.width = 640; c.height = Math.round(640 * im.height / im.width);
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      return c.toDataURL('image/webp', 0.82).split(',')[1];
    }, png.toString('base64'));
    const up = await file({ op: 'put', path: thumbPath(v.path) });
    const r = await fetch(up.url, { method: 'PUT', headers: { 'x-upsert': 'true', 'Content-Type': 'image/webp' }, body: Buffer.from(webp, 'base64') });
    if (!r.ok) throw new Error('upload ' + v.path + ': ' + r.status);
    process.stdout.write(`\r${++i}/${V.length} ${v.path}   `);
  }
  await b.close();
  if (login !== '-') await rpc('logout', { p_token: TOKEN });
  console.log('\nдайын');
})().catch(e => { console.error('\nҚАТЕ:', e.message); process.exit(1); });
