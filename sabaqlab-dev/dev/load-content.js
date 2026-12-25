// Ертең (бұрынғы Sabaq Lab): сабақтар мен көрнекіліктерді API арқылы жүктеу (әкімші логинімен).
// node load-content.js <api> <key> <login> <password> <grade> <lessons_dir> [visuals_dir] [lessons.json] [pk]
// pk: баспа кілті ('' — негізгі, 'ata' — Атамұра); id мен жол соған қарай: g5-kt-ata-3-01, g5/kt/ata/3/01.html
// lessons_dir ішіндегі файлдар: "5_Қазақ тілі_3т_01_....html", "ҚМЖ_5_Қазақ тілі_3т_01_....docx" (ішкі папкалар да қаралады)
// visuals_dir: "Көрнекілік_ҚТ_3т_№03_....html" (папка аты qazaq_tili_* / qazaq_adebieti_* пәнді анықтайды)
const fs = require('fs'), path = require('path');
const [api, key, login, password, grade, lessonsDir, visDir, metaFile, PK = ''] = process.argv.slice(2);
const PKI = PK ? PK + '-' : '', PKD = PK ? PK + '/' : '';
const G = +grade;
const H = { apikey: key, 'Content-Type': 'application/json' };
async function rpc(fn, a) {
  const r = await fetch(`${api}/rest/v1/rpc/${fn}`, { method: 'POST', headers: H, body: JSON.stringify(a) });
  const t = await r.text(); const d = t ? JSON.parse(t) : null;
  if (!r.ok || (d && d.error)) throw new Error(fn + ': ' + ((d && (d.message || d.error)) || r.status));
  return d;
}
let TOKEN;
// Сабақтағы @font-face ережелері сайтта ортақ файл ретінде тұрса (fonts/<hash>.css),
// файлдан алынып, орнына <style data-slf="hash"></style> белгісі қойылады (сайт ашқанда қайта салады).
const FONT_BASE = process.env.SL_FONT_BASE || 'https://olimpiadkz.github.io/sabaqlab/fonts/';
const FONT_OK = new Map();
async function fontKnown(k) {
  if (!FONT_OK.has(k)) FONT_OK.set(k, fetch(FONT_BASE + k + '.css', { method: 'HEAD' }).then(r => r.ok, () => false));
  return FONT_OK.get(k);
}
async function stripFonts(file) {
  const h = fs.readFileSync(file, 'utf8'), FF = /@font-face\s*\{[^}]*\}/g;
  const m = h.match(/<style[^>]*>([\s\S]*?)<\/style>/);
  if (!m || !m[1].includes('@font-face')) return Buffer.from(h);
  const k = require('crypto').createHash('sha1').update(m[1].match(FF).join('\n')).digest('hex').slice(0, 10);
  if (!(await fontKnown(k))) { console.warn('қаріп жиынтығы сайтта жоқ (' + k + '), қаріптер файлда қалады:', path.basename(file)); return Buffer.from(h); }
  const body = m[1].replace(FF, '').replace(/^\n+/, '');
  return Buffer.from(h.slice(0, m.index) + `<style data-slf="${k}"></style>\n` + m[0].replace(m[1], () => body) + h.slice(m.index + m[0].length));
}
async function put(p, file, mime) {
  const r0 = await fetch(`${api}/functions/v1/sl-file`, { method: 'POST', headers: H, body: JSON.stringify({ token: TOKEN, path: p, op: 'put' }) });
  const d = await r0.json(); if (!r0.ok) throw new Error('sl-file put: ' + d.message);
  const r = await fetch(d.url, { method: 'PUT', headers: { 'x-upsert': 'true', 'Content-Type': mime }, body: Buffer.isBuffer(file) ? file : fs.readFileSync(file) });
  if (!r.ok) throw new Error('upload ' + p + ': ' + r.status + ' ' + await r.text());
}
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const subjOf = s => /әдеб|adebiet/i.test(s) ? 'ad' : 'kt';
const pad = n => String(n).padStart(2, '0');
const titleOf = f => { const m = fs.readFileSync(f, 'utf8').slice(0, 5000).match(/<title>([^<]+)/i); return m ? m[1].trim() : ''; };
(async () => {
  // login '-' болса, password орнына дайын әкімші токені беріледі
  TOKEN = login === '-' ? password : (await rpc('login', { p_login: login, p_password: password })).token;
  const meta = metaFile ? JSON.parse(fs.readFileSync(metaFile, 'utf8')) : [];
  const secOf = (s, q, n) => (meta.find(x => subjOf(x.subject) === s && x.quarter === q && x.n === n) || {}).section || '';
  // ---- сабақтар ----
  const rows = {};
  for (const f of walk(lessonsDir)) {
    const b = path.basename(f), m = b.match(/^(ҚМЖ_)?\d+_(Қазақ тілі|Қазақ әдебиеті)_(\d)т_(\d{2})_.*\.(html|docx)$/);
    if (!m) continue;
    const s = subjOf(m[2]), q = +m[3], n = +m[4], id = `g${G}-${s}-${PKI}${q}-${pad(n)}`;
    const r = rows[id] = rows[id] || { id, grade: G, subject: s, quarter: q, n };
    if (m[5] === 'html') r.html = f; else r.docx = f;
  }
  const R = Object.values(rows).sort((a, b) => a.id.localeCompare(b.id));
  console.log('сабақ:', R.length);
  let i = 0;
  for (const r of R) {
    const base = `g${G}/${r.subject}/${PKD}${r.quarter}/${pad(r.n)}`, row = { id: r.id, grade: G, subject: r.subject, pk: PK, quarter: r.quarter, n: r.n, section: secOf(r.subject, r.quarter, r.n) };
    if (r.html) { const hb = await stripFonts(r.html); await put(base + '.html', hb, 'text/html'); row.html_path = base + '.html'; row.html_size = hb.length; row.title = titleOf(r.html).split(' · ')[0]; }
    if (r.docx) { await put(base + '.docx', r.docx, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'); row.kmzh_path = base + '.docx'; }
    if (!row.title) row.title = `${r.n}-сабақ`;
    if (/Нәтиже/i.test(row.title)) row.kind = 'result';
    await rpc('admin_upsert_lessons', { p_token: TOKEN, p_rows: [row] });
    process.stdout.write(`\r${++i}/${R.length} ${r.id}   `);
  }
  console.log();
  // ---- көрнекіліктер ----
  if (visDir) {
    const lib = await rpc('my_library', { p_token: TOKEN });
    const have = new Set(lib.visuals.map(v => v.lesson + '|' + v.t));
    let k = 0;
    for (const f of walk(visDir).filter(f => /\.html?$/i.test(f)).sort()) {
      const b = path.basename(f), dir = path.basename(path.dirname(f));
      const s = subjOf(dir), mq = dir.match(/(\d)t$/), m = b.match(/№(\d+)/) || b.match(/_(\d{1,2})_/);
      if (!mq || !m) { console.log('өткізілді:', b); continue; }
      const q = +mq[1], n = +m[1], lid = `g${G}-${s}-${PKI}${q}-${pad(n)}`;
      const l = lib.lessons.find(x => x.id === lid);
      let t = titleOf(f).split('·').pop().replace(/^\s*№\d+\s*/, '').trim() || (l ? l.t : b);
      if (have.has(lid + '|' + t)) continue;
      const p = `g${G}/${s}/${PKD}vis/${q}-${pad(n)}-k.html`;
      await put(p, f, 'text/html');
      await rpc('admin_add_visual', { p_token: TOKEN, p_row: { grade: G, subject: s, pk: PK, quarter: q, lesson_id: l ? lid : '', title: t, path: p, mime: 'text/html', size: fs.statSync(f).size } });
      process.stdout.write(`\rкөрнекілік ${++k} ${lid}   `);
    }
    console.log();
  }
  if (login !== '-') await rpc('logout', { p_token: TOKEN });
  console.log('дайын');
})().catch(e => { console.error('\nҚАТЕ:', e.message); process.exit(1); });
