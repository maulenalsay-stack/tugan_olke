/* Ертең — әкімші панелі: шолу, өтінімдер, мұғалімдер, контент, көрнекілік, үлгілер банкі, баға мен баптаулар */
"use strict";
(() => {
const { rpc, fileReq, toast, modal, confirmBox, esc, money, shell, go, pub, ICON, SUBJ, SUBJ_SHORT, GRADES, ROUTES, $, $$ } = SL;
const T = () => SL.S.token;
const STATUS = { new: ["Жаңа", "warn"], paid: ["Төленді", "gold"], done: ["Орындалды", "ok"], rejected: ["Бас тартылды", "bad"] };
const TABS = [["", "Шолу"], ["leads", "Өтінімдер"], ["teachers", "Мұғалімдер"], ["content", "Сабақтар"], ["visuals", "Көрнекіліктер"], ["bank", "БЖБ үлгілері"], ["settings", "Баға мен баптаулар"]];

ROUTES["admin"] = async (main, [tab = "", ...rest]) => {
  const c = shell(main, "admin");
  await pub(true);
  c.innerHTML = `<div class="page-h"><div><h1>Басқару панелі</h1><p>Ертең әкімшісі</p></div></div>
    <div class="seg" style="margin-bottom:22px">${TABS.map(([k, t]) => `<button aria-pressed="${k === tab}" data-go="admin${k ? "/" + k : ""}">${t}</button>`).join("")}</div><div id="adm"></div>`;
  const box = $("#adm");
  box.innerHTML = `<div style="padding:40px;text-align:center"><div class="spin dk"></div></div>`;
  try { await ({ "": overview, leads, teachers, content, visuals, bank, settings }[tab] || overview)(box, rest); }
  catch (e) { box.innerHTML = `<div class="err">${esc(e.message)}</div>`; }
};

/* ---------- ШОЛУ ---------- */
async function overview(box) {
  const o = await rpc("admin_overview", { p_token: T() });
  const subj = SL.subjProducts();
  box.innerHTML = `<div class="grid4">
      <div class="kpi"><small>Мұғалімдер</small><b>${o.teachers}</b><span>оның ішінде төлегені: ${o.paying}</span></div>
      <div class="kpi"><small>Жаңа өтінім</small><b style="color:${o.leads_new ? "var(--warn)" : "var(--navy)"}">${o.leads_new}</b><span><a href="#admin/leads">өтінімдерге өту</a></span></div>
      <div class="kpi"><small>Түсім (барлығы)</small><b>${money(o.revenue)}</b><span>соңғы 30 күн: ${money(o.revenue_30)}</span></div>
      <div class="kpi"><small>Белсенділік (7 күн)</small><b>${o.active_7}</b><span>адам · ${o.downloads_7} ашу/жүктеу</span></div></div>
    <div class="grid2" style="margin-top:20px;align-items:start">
      <div class="card" style="padding:20px"><h3 style="font-size:18px;margin-bottom:12px">Контент және сатылым</h3>
        <div class="tbl-w" style="border:0"><table class="tbl"><tr><th>Пән</th><th>Сабақ</th><th>Сатып алған</th></tr>
        ${subj.map(p => `<tr><td><span class="tag ${p.subject}">${p.grade}-сынып · ${SUBJ_SHORT[p.subject]}${p.pk ? " · " + esc(p.publisher) : ""}</span></td><td>${o.content["g" + p.grade + "-" + p.subject + (p.pk ? "-" + p.pk : "")] || `<span class="muted">0</span>`}</td><td>${o.by_product[p.id] || 0}</td></tr>`).join("")}</table></div>
        <p class="muted small" style="margin-top:10px">Барлығы: ${o.lessons} сабақ · ${o.visuals} көрнекілік · ${o.bjb} мұғалім құрастырған БЖБ</p></div>
      <div class="card" style="padding:20px"><h3 style="font-size:18px;margin-bottom:12px">Соңғы әрекеттер</h3>
        ${o.recent.length ? `<div style="display:grid;gap:8px;max-height:520px;overflow:auto">${o.recent.map(e => `<div class="row" style="gap:8px;font-size:14px"><span class="tag">${{ login: "кірді", open: "ашты", download: "жүктеді", bjb: "БЖБ жасады" }[e.kind] || e.kind}</span><b>${esc(e.name || "—")}</b><span class="muted" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:220px">${esc(e.ref || "")}</span><span class="sp"></span><span class="muted small">${SL.fmtDate(e.at)}</span></div>`).join("")}</div>` : `<p class="muted">Әзірге әрекет жоқ.</p>`}</div></div>`;
}

/* ---------- ӨТІНІМДЕР ---------- */
let LEAD_F = "";
async function leads(box) {
  const L = await rpc("admin_leads", { p_token: T(), p_status: LEAD_F });
  const st = SL.PUB.settings;
  box.innerHTML = `<div class="toolbar"><div class="seg" id="lf">${[["", "Барлығы"], ["new", "Жаңа"], ["paid", "Төленді"], ["done", "Орындалды"], ["rejected", "Бас тартылды"]].map(([k, t]) => `<button aria-pressed="${k === LEAD_F}" data-s="${k}">${t}</button>`).join("")}</div>
      <span class="sp"></span><button class="btn gold sm" id="newT">${ICON.plus} Мұғалімді қолмен қосу</button></div>
    ${L.length ? `<div class="tbl-w"><table class="tbl"><tr><th>№</th><th>Мұғалім</th><th>Таңдағаны</th><th>Сомасы</th><th>Күйі</th><th></th></tr>
    ${L.map(l => `<tr><td><b>${l.id}</b><div class="muted small">${SL.fmtDate(l.created_at)}</div></td>
      <td><b>${esc(l.name)}</b><div class="small"><a href="${SL.waLink(l.phone, `Сәлеметсіз бе, ${l.name}! Ертең өтінімі №${l.id} бойынша жазып отырмын.`)}" target="_blank" rel="noopener">${esc(SL.fmtPhone(l.phone))}</a></div><div class="muted small">${esc(l.school || "")}</div>${l.user_login ? `<span class="tag navy">аккаунт: ${esc(l.user_login)}</span>` : ""}</td>
      <td>${l.items.map(id => { const p = SL.prodById(id); return `<span class="tag ${p && p.subject || ""}" style="margin:2px">${esc(p ? p.title : id)}</span>` }).join("")}</td>
      <td><b>${money(l.total)}</b></td><td><span class="tag ${STATUS[l.status][1]}">${STATUS[l.status][0]}</span>${l.note ? `<div class="muted small">${esc(l.note)}</div>` : ""}</td>
      <td><div class="lact">
        ${l.status !== "done" ? (l.user_id ? `<button class="btn ok xs" data-grant="${l.id}">${ICON.check} Пәндерді ашу</button>` : `<button class="btn ok xs" data-acc="${l.id}">${ICON.user} Аккаунт ашу</button>`) : ""}
        ${l.status === "new" ? `<button class="btn light xs" data-st="${l.id}:paid">Төленді</button>` : ""}
        ${l.status !== "done" && l.status !== "rejected" ? `<button class="btn light xs" data-st="${l.id}:rejected">Бас тарту</button>` : ""}
        <button class="btn danger xs" data-del="${l.id}" title="Өшіру">${ICON.x}</button></div></td></tr>`).join("")}</table></div>`
      : `<div class="empty"><h3>Өтінім жоқ</h3><p>Мұғалімдер басты беттен өтінім қалдырғанда осы жерде көрінеді.</p></div>`}`;
  $$("#lf button", box).forEach(b => b.onclick = () => { LEAD_F = b.dataset.s; leads(box) });
  $("#newT", box).onclick = () => teacherForm(null, () => leads(box));
  $$("[data-acc]", box).forEach(b => b.onclick = () => teacherForm(L.find(l => l.id == b.dataset.acc), () => leads(box)));
  $$("[data-grant]", box).forEach(b => b.onclick = async () => {
    const l = L.find(x => x.id == b.dataset.grant);
    if (!await confirmBox(`${l.user_name || l.name} аккаунтына ${l.items.length} өнім ашылсын ба?`, "Ашу")) return;
    await rpc("admin_set_access", { p_token: T(), p_id: l.user_id, p_products: l.items, p_on: true, p_lead: l.id });
    toast("Пәндер ашылды", "ok");
    const msg = `Сәлеметсіз бе, ${l.name}! Ертең: төлеміңіз қабылданды, жаңа пәндер кабинетіңізде ашылды.\n${l.items.map(id => "• " + (SL.prodById(id) || {}).title).join("\n")}\nСайт: ${siteUrl()}`;
    sendModal(l.phone, msg); leads(box);
  });
  $$("[data-st]", box).forEach(b => b.onclick = async () => { const [id, s] = b.dataset.st.split(":"); await rpc("admin_set_lead", { p_token: T(), p_id: +id, p_status: s }); leads(box) });
  $$("[data-del]", box).forEach(b => b.onclick = async () => { if (await confirmBox("Өтінімді өшіресіз бе?", "Өшіру", true)) { await rpc("admin_delete_lead", { p_token: T(), p_id: +b.dataset.del }); leads(box) } });
}
const siteUrl = () => location.origin + location.pathname;
function sendModal(phone, msg) {
  const wa = SL.waLink(phone, msg);
  const m = modal(`<div class="mh"><div><h2>Мұғалімге жіберу</h2><p class="muted">Хабарламаны WhatsApp арқылы жіберіңіз немесе көшіріп алыңыз.</p></div><button class="icon-btn" data-close>${ICON.x}</button></div>
    <textarea class="inp" rows="9" id="msgT">${esc(msg)}</textarea>
    <div class="mf"><button class="btn light" id="msgC">${ICON.copy} Көшіру</button>${wa ? `<a class="btn ok" href="${wa}" target="_blank" rel="noopener">${ICON.wa} WhatsApp-қа жіберу</a>` : ""}</div>`, { sticky: true });
  $("#msgC", m.el).onclick = () => SL.copyText($("#msgT", m.el).value);
}
function teacherForm(lead, done) {
  const subj = SL.subjProducts(), pre = new Set(lead ? expand(lead.items) : []);
  const name = lead ? lead.name : "";
  const m = modal(`<div class="mh"><div><h2>${lead ? "Өтінім №" + lead.id + " · аккаунт ашу" : "Жаңа мұғалім"}</h2><p class="muted">Логин мен құпиясөз өзі толтырылды, қажет болса өзгертіңіз.</p></div><button class="icon-btn" data-close>${ICON.x}</button></div>
    <div id="tfE"></div>
    <div class="grid2" style="gap:12px"><label class="field"><span>Аты-жөні</span><input class="inp" id="tfN" value="${esc(name)}"></label>
      <label class="field"><span>Телефон (WhatsApp)</span><input class="inp" id="tfP" value="${esc(lead ? lead.phone : "")}"></label>
      <label class="field"><span>Мектеп</span><input class="inp" id="tfS" value="${esc(lead ? lead.school : "")}"></label>
      <label class="field"><span>Қала / аудан</span><input class="inp" id="tfC"></label>
      <label class="field"><span>Логин</span><input class="inp" id="tfL" value="${esc(SL.translit(name) || "")}" autocapitalize="none" spellcheck="false"></label>
      <label class="field"><span>Құпиясөз</span><div class="row" style="flex-wrap:nowrap"><input class="inp" id="tfW" value="${SL.genPass()}"><button class="btn light sm" id="tfG" type="button" title="Жаңа құпиясөз">↻</button></div></label></div>
    <p style="font-weight:700;font-size:14px;margin:6px 0 8px">Ашылатын пәндер</p>
    <div class="grid2" style="gap:8px">${subj.map(p => `<label class="chk ${p.subject}"><input type="checkbox" value="${p.id}" ${pre.has(p.id) ? "checked" : ""}><span class="box">${ICON.check}</span><span class="t"><b>${p.grade}-сынып · ${SUBJ_SHORT[p.subject]}</b><small>${esc(p.publisher || "")}</small></span></label>`).join("")}</div>
    <div class="mf"><button class="btn ghost" data-close>Бас тарту</button><button class="btn gold" id="tfGo">Аккаунт ашу</button></div>`, { wide: true });
  $("#tfN", m.el).oninput = e => { $("#tfL", m.el).value = SL.translit(e.target.value) };
  $("#tfG", m.el).onclick = () => { $("#tfW", m.el).value = SL.genPass() };
  $("#tfGo", m.el).onclick = async () => {
    const prods = $$("input[type=checkbox]:checked", m.el).map(i => i.value);
    const a = { p_token: T(), p_name: $("#tfN", m.el).value.trim(), p_login: $("#tfL", m.el).value.trim(), p_password: $("#tfW", m.el).value.trim(),
      p_phone: $("#tfP", m.el).value, p_school: $("#tfS", m.el).value, p_city: $("#tfC", m.el).value, p_products: prods, p_lead: lead ? lead.id : null };
    try {
      const u = await rpc("admin_create_teacher", a); m.close(); toast("Аккаунт ашылды", "ok");
      const msg = `Сәлеметсіз бе, ${u.name}! Ертең кабинетіңіз ашылды.\nСайт: ${siteUrl()}\nЛогин: ${u.login}\nҚұпиясөз: ${a.p_password}\nАшық пәндер:\n${prods.map(id => "• " + SL.prodById(id).title).join("\n") || "—"}\nКірген соң құпиясөзді «Профиль» бөлімінде өзгерте аласыз.`;
      sendModal(u.phone, msg); done && done();
    } catch (e) { $("#tfE", m.el).innerHTML = `<div class="err">${esc(e.message)}</div>` }
  };
}
function expand(items) { const out = new Set(); for (const id of items) { const p = SL.prodById(id); if (!p) continue; if (p.kind === "bundle") p.includes.forEach(x => out.add(x)); else out.add(id); } return [...out]; }

/* ---------- МҰҒАЛІМДЕР ---------- */
let TQ = "";
async function teachers(box) {
  box.innerHTML = `<div class="toolbar"><label class="search">${ICON.search}<input class="inp sm" id="tq" placeholder="Аты, логин, мектеп, телефон" value="${esc(TQ)}"></label><span class="sp"></span><button class="btn gold sm" id="newT">${ICON.plus} Жаңа мұғалім</button></div><div id="tl"></div>`;
  let timer;
  const load = async () => {
    const U = await rpc("admin_teachers", { p_token: T(), p_q: TQ });
    $("#tl", box).innerHTML = U.length ? `<div class="tbl-w"><table class="tbl"><tr><th>Мұғалім</th><th>Логин</th><th>Пәндері</th><th>Соңғы кіруі</th><th>7 күн</th></tr>
      ${U.map(u => `<tr class="click" data-u="${u.id}"><td><b>${esc(u.name)}</b>${u.role === "admin" ? ` <span class="tag navy">әкімші</span>` : ""}${u.blocked ? ` <span class="tag bad">бұғатталған</span>` : ""}<div class="muted small">${esc(u.school || "")}${u.city ? ", " + esc(u.city) : ""}</div></td>
        <td>${esc(u.login)}<div class="muted small">${esc(SL.fmtPhone(u.phone))}</div></td>
        <td>${u.access.length ? u.access.map(id => `<span class="tag ${id.slice(-2)}" style="margin:2px">${id.slice(1, 2)}·${SUBJ_SHORT[id.slice(-2)]}</span>`).join("") : `<span class="muted">—</span>`}</td>
        <td class="small">${SL.fmtDate(u.last_login)}</td><td>${u.events_7}</td></tr>`).join("")}</table></div>` : `<div class="empty"><h3>Мұғалім табылмады</h3></div>`;
    $$("[data-u]", box).forEach(r => r.onclick = () => teacherCard(+r.dataset.u, load));
  };
  $("#tq", box).oninput = e => { TQ = e.target.value; clearTimeout(timer); timer = setTimeout(load, 250) };
  $("#newT", box).onclick = () => teacherForm(null, load);
  load();
}
async function teacherCard(id, reload) {
  const u = await rpc("admin_teacher_detail", { p_token: T(), p_id: id });
  const acc = new Set(u.access), subj = SL.subjProducts();
  const m = modal(`<div class="mh"><span class="avatar" style="width:48px;height:48px">${esc(SL.initials(u.name))}</span><div><h2>${esc(u.name)}</h2><p class="muted">Логин: <b>${esc(u.login)}</b> · тіркелген: ${SL.fmtDate(u.created_at)}</p></div><button class="icon-btn" data-close>${ICON.x}</button></div>
    <div class="grid2" style="gap:12px"><label class="field"><span>Аты-жөні</span><input class="inp sm" data-p="name" value="${esc(u.name)}"></label><label class="field"><span>Телефон</span><input class="inp sm" data-p="phone" value="${esc(u.phone)}"></label>
      <label class="field"><span>Мектеп</span><input class="inp sm" data-p="school" value="${esc(u.school)}"></label><label class="field"><span>Қала</span><input class="inp sm" data-p="city" value="${esc(u.city)}"></label></div>
    <p style="font-weight:700;font-size:14px;margin:4px 0 8px">Ашық пәндер (басқанда бірден сақталады)</p>
    <div class="grid2" style="gap:8px">${subj.map(p => `<label class="chk ${p.subject}"><input type="checkbox" data-acc="${p.id}" ${acc.has(p.id) ? "checked" : ""}><span class="box">${ICON.check}</span><span class="t"><b>${p.grade}-сынып · ${SUBJ_SHORT[p.subject]}</b><small>${esc(p.publisher || "")}</small></span></label>`).join("")}</div>
    <p style="font-weight:700;font-size:14px;margin:16px 0 8px">Соңғы әрекеттері</p>
    <div style="max-height:160px;overflow:auto;font-size:13.5px;display:grid;gap:4px">${u.events.slice(0, 30).map(e => `<div class="row" style="gap:8px"><span class="tag">${e.kind}</span><span class="muted">${esc(e.ref || "")}</span><span class="sp"></span><span class="muted">${SL.fmtDate(e.at)}</span></div>`).join("") || `<span class="muted">жоқ</span>`}</div>
    <div class="mf" style="justify-content:space-between"><div class="row"><button class="btn light sm" id="tPw">Құпиясөзді жаңарту</button><button class="btn light sm" id="tBl">${u.blocked ? "Бұғаттан шығару" : "Бұғаттау"}</button><button class="btn danger sm" id="tDel">Өшіру</button></div><button class="btn" id="tSave">Сақтау</button></div>`, { wide: true, onClose: reload });
  $$("[data-acc]", m.el).forEach(i => i.onchange = async () => { try { await rpc("admin_set_access", { p_token: T(), p_id: id, p_products: [i.dataset.acc], p_on: i.checked }); toast(i.checked ? "Ашылды" : "Жабылды", "ok") } catch (e) { toast(e.message, "bad"); i.checked = !i.checked } });
  $("#tSave", m.el).onclick = async () => { const p = {}; $$("[data-p]", m.el).forEach(i => p[i.dataset.p] = i.value); await rpc("admin_update_teacher", { p_token: T(), p_id: id, p_patch: p }); toast("Сақталды", "ok"); m.close(); };
  $("#tBl", m.el).onclick = async () => { await rpc("admin_update_teacher", { p_token: T(), p_id: id, p_patch: { blocked: !u.blocked } }); toast(u.blocked ? "Бұғаттан шықты" : "Бұғатталды"); m.close(); };
  $("#tDel", m.el).onclick = async () => { if (!await confirmBox(`${u.name} аккаунтын толық өшіресіз бе? Оның БЖБ жұмыстары да өшеді.`, "Өшіру", true)) return; await rpc("admin_delete_teacher", { p_token: T(), p_id: id }); toast("Өшірілді"); m.close(); };
  $("#tPw", m.el).onclick = async () => {
    const pw = SL.genPass(); if (!await confirmBox(`Жаңа құпиясөз: ${pw}. Ескі құпиясөз жұмыс істемей қалады.`, "Жаңарту")) return;
    await rpc("admin_reset_password", { p_token: T(), p_id: id, p_password: pw }); m.close();
    sendModal(u.phone, `Сәлеметсіз бе, ${u.name}! Ертең құпиясөзіңіз жаңартылды.\nСайт: ${siteUrl()}\nЛогин: ${u.login}\nЖаңа құпиясөз: ${pw}`);
  };
}

/* ---------- КОНТЕНТ: сабақтар ---------- */
let CF = { g: 5, s: "kt", p: "" };
// баспа: '' — негізгі (Арман-ПВ), 'ata' — Атамұра; сабақ, көрнекілік және файл жолы осыған байланады
const pubsOf = g => { const m = new Map(); (SL.PUB ? SL.PUB.products : []).filter(x => x.kind === "subject" && x.grade === g).forEach(x => { if (!m.has(x.pk || "")) m.set(x.pk || "", x.publisher || "Негізгі") }); if (!m.size) m.set("", ""); return [...m] };
const inCF = x => x.g === CF.g && x.s === CF.s && (x.p || "") === CF.p;
const pDir = () => `g${CF.g}/${CF.s}/${CF.p ? CF.p + "/" : ""}`;
function gsPicker(onch) {
  return `<div class="row" style="gap:8px"><div class="seg" id="cg">${GRADES.map(g => `<button aria-pressed="${CF.g === g}" data-g="${g}">${g}-сынып</button>`).join("")}</div>
    <div class="seg" id="cs"><button aria-pressed="${CF.s === "kt"}" data-s="kt">Қазақ тілі</button><button aria-pressed="${CF.s === "ad"}" data-s="ad">Әдебиет</button></div>
    ${pubsOf(CF.g).length > 1 ? `<div class="seg" id="cp">${pubsOf(CF.g).map(([k, t]) => `<button aria-pressed="${CF.p === k}" data-p="${k}">${esc(t)}</button>`).join("")}</div>` : ""}</div>`;
}
function bindGs(box, again) { $$("#cg button", box).forEach(b => b.onclick = () => { CF.g = +b.dataset.g; if (!pubsOf(CF.g).some(([k]) => k === CF.p)) CF.p = ""; again() }); $$("#cp button", box).forEach(b => b.onclick = () => { CF.p = b.dataset.p; again() }); $$("#cs button", box).forEach(b => b.onclick = () => { CF.s = b.dataset.s; again() }); }
// файл атынан тоқсан мен нөмірді табу: "5_Қазақ тілі_3т_01_Фантазия.html", "ҚМЖ_..._3т_01_...docx", "q3-01.html", "Көрнекілік_ҚТ_3т_№03_..."
function parseName(name) {
  let m = name.match(/(\d)\s*т_?№?(\d{1,2})(?:_(.+?))?\.(html?|docx)$/i) || name.match(/q(\d)-(\d{1,2})()\.(html?|docx)$/i);
  if (!m) return null;
  return { q: +m[1], n: +m[2], title: (m[3] || "").replace(/_/g, " ").trim(), ext: m[4].toLowerCase().startsWith("htm") ? "html" : "docx", kmzh: /^ҚМЖ|^kmzh|\/k\//i.test(name) || m[4].toLowerCase() === "docx" };
}
const lid = (g, s, q, n) => `g${g}-${s}-${CF.p ? CF.p + "-" : ""}${q}-${String(n).padStart(2, "0")}`;
async function readTitle(file) { try { const t = await file.slice(0, 4000).text(); const m = t.match(/<title>([^<]+)/i); return m ? m[1].split(/\s+[·|]\s+/)[0].trim() : ""; } catch (e) { return "" } }
async function putFile(path, blob, mime) {
  const { url } = await fileReq({ path, op: "put" });
  const r = await fetch(url, { method: "PUT", headers: { "x-upsert": "true", "Content-Type": mime || blob.type || "application/octet-stream" }, body: blob });
  if (!r.ok) throw new Error("Жүктелмеді: " + path + " (" + r.status + ")");
}

async function content(box) {
  await Promise.all([SL.lib(true), SL.pub()]);
  const draw = async () => {
    const L = SL.LIB.lessons.filter(inCF);
    box.innerHTML = `<div class="toolbar">${gsPicker()}<span class="sp"></span></div>
      <div class="drop" id="drop"><b>Сабақ файлдарын осында тастаңыз</b><span class="muted">HTML (слайд) және ҚМЖ (.docx) файлдарын бірге таңдауға болады. Тоқсан мен нөмір файл атынан анықталады: <code>…_3т_01_…</code> немесе <code>q3-01</code>.</span>
        <div style="margin-top:12px"><label class="btn light sm">Файл таңдау<input type="file" id="fi" multiple accept=".html,.htm,.docx" hidden></label></div></div>
      <div id="upl"></div>
      <div class="sec-h"><h3>${CF.g}-сынып · ${SUBJ[CF.s]}${CF.p ? " · " + esc((pubsOf(CF.g).find(([k]) => k === CF.p) || [])[1] || CF.p) : ""}: ${L.length} сабақ</h3></div>
      ${L.length ? `<div class="tbl-w"><table class="tbl"><tr><th>№</th><th>Атауы</th><th>Бөлім</th><th>Түрі</th><th>Файлдар</th><th>Тегін</th><th></th></tr>
      ${L.map(l => `<tr data-l="${l.id}"><td><b>${l.q}.${String(l.n).padStart(2, "0")}</b></td><td><input class="inp sm" data-e="title" value="${esc(l.t)}"></td>
        <td><input class="inp sm" data-e="section" value="${esc(l.sec || "")}" style="min-width:160px"></td>
        <td><select class="inp sm" data-e="kind">${Object.entries({ lesson: "Сабақ", bjb: "БЖБ", tjb: "ТЖБ", result: "Нәтиже" }).map(([k, t]) => `<option value="${k}" ${l.k === k ? "selected" : ""}>${t}</option>`).join("")}</select></td>
        <td class="small">${l.html ? `<button class="link" data-view="${l.id}">слайд</button>` : `<span class="tag bad">HTML жоқ</span>`} ${l.kmzh ? `<span class="tag ok">ҚМЖ</span>` : `<span class="tag warn">ҚМЖ жоқ</span>`}</td>
        <td><input type="checkbox" data-e="free" ${l.f ? "checked" : ""} title="Басты бетте тегін үлгі ретінде көрсету"></td>
        <td><button class="btn danger xs" data-rm="${l.id}">${ICON.x}</button></td></tr>`).join("")}</table></div>` : `<div class="empty"><h3>Сабақ әлі жоқ</h3><p>Файлдарды жоғарыдағы аймаққа тастаңыз.</p></div>`}`;
    bindGs(box, draw);
    const dz = $("#drop", box);
    ["dragenter", "dragover"].forEach(ev => dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.add("on") }));
    ["dragleave", "drop"].forEach(ev => dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.remove("on") }));
    dz.addEventListener("drop", e => stage([...e.dataTransfer.files]));
    $("#fi", box).onchange = e => stage([...e.target.files]);
    $$("[data-e]", box).forEach(i => i.onchange = async () => {
      const id = i.closest("tr").dataset.l, k = i.dataset.e, v = i.type === "checkbox" ? i.checked : i.value;
      try { await rpc("admin_set_lesson", { p_token: T(), p_id: id, p_patch: { [k]: v } }); toast("Сақталды", "ok"); await SL.lib(true); SL.pub(true); } catch (e) { toast(e.message, "bad") }
    });
    $$("[data-rm]", box).forEach(b => b.onclick = async () => {
      if (!await confirmBox("Сабақты және оның файлдарын өшіресіз бе?", "Өшіру", true)) return;
      const r = await rpc("admin_delete_lesson", { p_token: T(), p_id: b.dataset.rm });
      for (const p of [r && r.html, r && r.kmzh].filter(Boolean)) await fileReq({ path: p, op: "delete" }).catch(() => { });
      await SL.lib(true); draw();
    });
    $$("[data-view]", box).forEach(b => b.onclick = () => go("v/" + b.dataset.view));
  };
  async function stage(files) {
    const rows = {};
    for (const f of files) {
      const p = parseName(f.name); if (!p) { toast("Аты түсініксіз: " + f.name, "bad"); continue; }
      const id = lid(CF.g, CF.s, p.q, p.n), r = rows[id] = rows[id] || { id, q: p.q, n: p.n, title: "", html: null, kmzh: null };
      if (p.ext === "html") { r.html = f; r.title = r.title || p.title; const t = await readTitle(f); if (t) r.title = t; }
      else { r.kmzh = f; r.title = r.title || p.title; }
    }
    const R = Object.values(rows).sort((a, b) => a.q - b.q || a.n - b.n);
    if (!R.length) return;
    const ex = new Set(SL.LIB.lessons.map(l => l.id));
    $("#upl", box).innerHTML = `<div class="card" style="padding:18px;margin-top:16px"><div class="row"><h3 style="font-size:18px">${R.length} сабақ жүктеуге дайын · ${CF.g}-сынып · ${SUBJ[CF.s]}${CF.p ? " · " + esc((pubsOf(CF.g).find(([k]) => k === CF.p) || [])[1] || CF.p) : ""}</h3><span class="sp"></span><button class="btn ghost sm" id="upX">Бас тарту</button><button class="btn gold sm" id="upGo">Жүктеу</button></div>
      <p class="muted small" style="margin:6px 0 10px">Атауын тексеріп, қажет болса түзетіңіз. Бар сабақтың файлы жаңасымен ауыстырылады.</p>
      <div class="tbl-w"><table class="tbl"><tr><th>№</th><th>Атауы</th><th>HTML</th><th>ҚМЖ</th><th></th></tr>${R.map((r, i) => `<tr><td>${r.q}.${String(r.n).padStart(2, "0")}</td><td><input class="inp sm" data-t="${i}" value="${esc(r.title)}"></td><td>${r.html ? "✓" : "—"}</td><td>${r.kmzh ? "✓" : "—"}</td><td>${ex.has(r.id) ? `<span class="tag warn">жаңарту</span>` : `<span class="tag ok">жаңа</span>`}</td></tr>`).join("")}</table></div>
      <div class="prog" style="margin-top:12px"><i id="upP"></i></div><p class="muted small" id="upS" style="margin-top:6px"></p></div>`;
    $$("[data-t]", box).forEach(i => i.oninput = () => R[+i.dataset.t].title = i.value);
    $("#upX", box).onclick = () => $("#upl", box).innerHTML = "";
    $("#upGo", box).onclick = async () => {
      $("#upGo", box).disabled = true; let done = 0; const tot = R.reduce((a, r) => a + !!r.html + !!r.kmzh, 0);
      try {
        for (const r of R) {
          const base = `${pDir()}${r.q}/${String(r.n).padStart(2, "0")}`, row = { id: r.id, grade: CF.g, subject: CF.s, pk: CF.p, quarter: r.q, n: r.n, title: r.title || `${r.n}-сабақ` };
          if (/Нәтиже/i.test(row.title)) row.kind = "result";
          if (r.html) { $("#upS", box).textContent = "Жүктелуде: " + r.html.name; await putFile(base + ".html", r.html, "text/html"); row.html_path = base + ".html"; row.html_size = r.html.size; $("#upP", box).style.width = (++done / tot * 100) + "%"; }
          if (r.kmzh) { $("#upS", box).textContent = "Жүктелуде: " + r.kmzh.name; await putFile(base + ".docx", r.kmzh, "application/vnd.openxmlformats-officedocument.wordprocessingml.document"); row.kmzh_path = base + ".docx"; $("#upP", box).style.width = (++done / tot * 100) + "%"; }
          await rpc("admin_upsert_lessons", { p_token: T(), p_rows: [row] });
        }
        toast(R.length + " сабақ жүктелді", "ok"); await SL.lib(true); SL.pub(true); draw();
      } catch (e) { toast(e.message, "bad"); $("#upGo", box).disabled = false; }
    };
  }
  draw();
}

/* ---------- КӨРНЕКІЛІКТЕР ---------- */
async function thumbOf(file) {
  const bmp = await createImageBitmap(file); const s = Math.min(1, 640 / Math.max(bmp.width, bmp.height));
  const cv = document.createElement("canvas"); cv.width = Math.round(bmp.width * s); cv.height = Math.round(bmp.height * s);
  cv.getContext("2d").drawImage(bmp, 0, 0, cv.width, cv.height);
  return await new Promise(r => cv.toBlob(r, "image/webp", 0.82));
}
async function visuals(box) {
  await Promise.all([SL.lib(true), SL.pub()]);
  const draw = () => {
    const L = SL.LIB.lessons.filter(inCF), V = SL.LIB.visuals.filter(inCF);
    box.innerHTML = `<div class="toolbar">${gsPicker()}</div>
      <div class="drop" id="drop"><b>Көрнекіліктерді осында тастаңыз</b><span class="muted">Сурет (PNG, JPG, WEBP) немесе HTML көрнекілік. Файл атында <code>3т_№05</code> не <code>3т_05</code> болса, өз сабағына өзі байланады.</span>
        <div class="row" style="justify-content:center;margin-top:12px"><select class="inp sm" id="vL" style="max-width:340px"><option value="">Сабақ: файл атынан анықтау</option>${L.map(l => `<option value="${l.id}">${l.q}.${String(l.n).padStart(2, "0")} ${esc(l.t)}</option>`).join("")}</select>
        <label class="btn light sm">Файл таңдау<input type="file" id="fi" multiple accept="image/*,.html,.htm" hidden></label></div></div>
      <div id="upl"></div>
      <div class="sec-h"><h3>${CF.g}-сынып · ${SUBJ[CF.s]}${CF.p ? " · " + esc((pubsOf(CF.g).find(([k]) => k === CF.p) || [])[1] || CF.p) : ""}: ${V.length} көрнекілік</h3></div>
      ${V.length ? `<div class="tbl-w"><table class="tbl"><tr><th>Атауы</th><th>Сабақ</th><th>Түрі</th><th></th></tr>${V.map(v => { const l = L.find(x => x.id === v.lesson); return `<tr data-v="${v.id}"><td><input class="inp sm" data-e="title" value="${esc(v.t)}"></td>
        <td><select class="inp sm" data-e="lesson_id"><option value="">—</option>${L.map(x => `<option value="${x.id}" ${x.id === v.lesson ? "selected" : ""}>${x.q}.${String(x.n).padStart(2, "0")} ${esc(x.t.slice(0, 40))}</option>`).join("")}</select></td>
        <td>${/html/.test(v.mime) ? `<span class="tag">HTML</span>` : `<span class="tag">сурет</span>`}</td><td><button class="btn danger xs" data-rm="${v.id}">${ICON.x}</button></td></tr>` }).join("")}</table></div>` : `<div class="empty"><h3>Көрнекілік әлі жоқ</h3></div>`}`;
    bindGs(box, draw);
    const dz = $("#drop", box);
    ["dragenter", "dragover"].forEach(ev => dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.add("on") }));
    ["dragleave", "drop"].forEach(ev => dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.remove("on") }));
    dz.addEventListener("drop", e => upload([...e.dataTransfer.files]));
    $("#fi", box).onchange = e => upload([...e.target.files]);
    $$("[data-e]", box).forEach(i => i.onchange = async () => {
      const id = +i.closest("tr").dataset.v, k = i.dataset.e; const patch = { [k]: i.value };
      if (k === "lesson_id") { const l = L.find(x => x.id === i.value); patch.quarter = l ? l.q : ""; }
      try { await rpc("admin_update_visual", { p_token: T(), p_id: id, p_patch: patch }); toast("Сақталды", "ok"); await SL.lib(true) } catch (e) { toast(e.message, "bad") }
    });
    $$("[data-rm]", box).forEach(b => b.onclick = async () => {
      if (!await confirmBox("Көрнекілікті өшіресіз бе?", "Өшіру", true)) return;
      const p = await rpc("admin_delete_visual", { p_token: T(), p_id: +b.dataset.rm });
      if (p) { await fileReq({ path: p, op: "delete" }).catch(() => { }); await fileReq({ path: SL.thumbPath(p), op: "delete" }).catch(() => { }); }
      await SL.lib(true); draw();
    });
    async function upload(files) {
      const fixed = $("#vL", box).value; let i = 0;
      $("#upl", box).innerHTML = `<div class="card" style="padding:16px;margin-top:14px"><div class="prog"><i id="upP"></i></div><p class="muted small" id="upS" style="margin-top:6px"></p></div>`;
      try {
        for (const f of files) {
          const isHtml = /\.html?$/i.test(f.name), isImg = /^image\//.test(f.type);
          if (!isHtml && !isImg) { toast("Қолдау жоқ: " + f.name, "bad"); continue; }
          const p = parseName(f.name.replace(/\.(png|jpe?g|webp|gif)$/i, ".html"));
          const l = fixed ? L.find(x => x.id === fixed) : p ? L.find(x => x.q === p.q && x.n === p.n) : null;
          const ext = isHtml ? "html" : (f.name.split(".").pop() || "png").toLowerCase();
          const key = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
          const path = `${pDir()}vis/${l ? l.q + "-" + String(l.n).padStart(2, "0") + "-" : ""}${key}.${ext}`;
          $("#upS", box).textContent = "Жүктелуде: " + f.name;
          await putFile(path, f, isHtml ? "text/html" : f.type);
          if (isImg) { try { await putFile(SL.thumbPath(path), await thumbOf(f), "image/webp") } catch (e) { } }
          let title = isHtml ? (await readTitle(f)).replace(/^Көрнекілік\s*[·:-]?\s*/i, "") : "";
          if (isHtml && /·/.test(title)) title = title.split("·").pop().replace(/^\s*№\d+\s*/, "").trim();
          if (!title) title = f.name.replace(/\.[^.]+$/, "").replace(/^Көрнекілік_?(Қ[ТӘ]_)?\d?т?_?№?\d*_?/i, "").replace(/_/g, " ").trim() || (l ? l.t : "Көрнекілік");
          await rpc("admin_add_visual", { p_token: T(), p_row: { grade: CF.g, subject: CF.s, pk: CF.p, quarter: l ? l.q : "", lesson_id: l ? l.id : "", title, path, mime: isHtml ? "text/html" : f.type, size: f.size } });
          $("#upP", box).style.width = (++i / files.length * 100) + "%";
        }
        toast(i + " көрнекілік жүктелді", "ok"); await SL.lib(true); SL.pub(true); draw();
      } catch (e) { toast(e.message, "bad") }
    }
  };
  draw();
}

/* ---------- БЖБ ҮЛГІЛЕРІ ---------- */
async function bank(box) {
  const R = await rpc("bjb_list", { p_token: T() });
  box.innerHTML = `<div class="toolbar"><p class="muted">Банктегі үлгілер мұғалімдерге өз пәндері бойынша көрінеді. Мұғалім үлгіні ашып, өзгертіп, өзіне сақтайды.</p><span class="sp"></span>
      <button class="btn light sm" id="imp">Адал жобасының 12 үлгісін импорттау</button><button class="btn gold sm" data-go="bjb">${ICON.plus} Үлгі қосу / өңдеу</button></div>
    ${R.bank.length ? `<div class="tbl-w"><table class="tbl"><tr><th>Үлгі</th><th>Сынып · пән</th><th>Тоқсан</th><th>Тапсырма</th><th></th></tr>${R.bank.map(b => `<tr><td><b>${esc(b.kind)}${b.no ? " №" + b.no : ""}</b> ${esc(b.title)}</td><td><span class="tag ${b.s}">${b.g}-сынып · ${SUBJ_SHORT[b.s]}</span></td><td>${b.q}</td><td>${b.n}</td>
      <td><div class="lact"><button class="btn light xs" data-go="bjb/bank/${b.id}">Өңдеу</button><button class="btn danger xs" data-rm="${b.id}">${ICON.x}</button></div></td></tr>`).join("")}</table></div>` : `<div class="empty"><h3>Банк бос</h3><p>Адал жобасындағы дайын үлгілерді импорттаңыз немесе жаңасын жасаңыз.</p></div>`}`;
  $$("[data-rm]", box).forEach(b => b.onclick = async () => { if (await confirmBox("Үлгіні өшіресіз бе?", "Өшіру", true)) { await rpc("admin_bank_delete", { p_token: T(), p_id: +b.dataset.rm }); bank(box) } });
  $("#imp", box).onclick = async () => {
    try {
      if (!window.BJB_BANK) await new Promise((res, rej) => { const s = document.createElement("script"); s.src = "vendor/bank-seed.js"; s.onload = res; s.onerror = () => rej(new Error("bank-seed.js табылмады")); document.head.appendChild(s); });
      const have = new Set(R.bank.map(b => b.g + b.s + b.q + b.kind + b.title));
      let n = 0;
      for (const b of window.BJB_BANK) {
        const s = /әдеб/i.test(b.s) ? "ad" : "kt";
        if (have.has(b.g + s + b.q + b.kind + b.title)) continue;
        await rpc("admin_bank_save", { p_token: T(), p_doc: { grade: b.g, subject: s, quarter: b.q, kind: b.kind, no: "", title: b.title, section: "", minutes: b.minutes || 20, items: b.items, meta: {} } }); n++;
      }
      toast(n ? n + " үлгі қосылды" : "Барлығы бұрын қосылған", "ok"); bank(box);
    } catch (e) { toast(e.message, "bad") }
  };
}

/* ---------- БАҒА МЕН БАПТАУЛАР ---------- */
async function settings(box) {
  const P = await rpc("admin_products", { p_token: T() }), st = SL.PUB.settings || {};
  box.innerHTML = `<div class="grid2" style="align-items:start">
    <form class="card" style="padding:22px" id="stF"><h3 style="font-size:19px;margin-bottom:14px">Төлем және байланыс</h3>
      <label class="field"><span>Kaspi нөмірі</span><input class="inp" name="kaspi_phone" value="${esc(st.kaspi_phone || "")}" placeholder="87001234567"></label>
      <label class="field"><span>Kaspi-дегі аты (алушы)</span><input class="inp" name="kaspi_name" value="${esc(st.kaspi_name || "")}" placeholder="Мәулен Н."></label>
      <label class="field"><span>WhatsApp нөмірі (чек осыған келеді)</span><input class="inp" name="contact_phone" value="${esc(st.contact_phone || "")}"></label>
      <label class="field"><span>Байланыс мәтіні (сайттың төменгі жағында)</span><input class="inp" name="contact_text" value="${esc(st.contact_text || "")}"></label>
      <button class="btn">Сақтау</button></form>
    <div class="card" style="padding:22px"><h3 style="font-size:19px;margin-bottom:4px">Өнімдер мен бағалар</h3><p class="muted small" style="margin-bottom:12px">Өзгеріс бірден сақталады. Белсенді емес өнім сайтта көрінбейді.</p>
      <div class="tbl-w"><table class="tbl"><tr><th>Өнім</th><th>Баспа</th><th>Баға, ₸</th><th>Сатуда</th></tr>${P.map(p => `<tr data-p="${p.id}"><td><input class="inp sm" data-e="title" value="${esc(p.title)}">${p.kind === "bundle" ? `<div class="muted small">жиынтық: ${p.includes.length} пән</div>` : ""}</td>
        <td>${p.kind === "subject" ? `<input class="inp sm" data-e="publisher" value="${esc(p.publisher || "")}" style="width:110px">` : ""}</td>
        <td><input class="inp sm" type="number" min="0" step="100" data-e="price" value="${p.price}" style="width:100px"></td><td><input type="checkbox" data-e="active" ${p.active ? "checked" : ""}></td></tr>`).join("")}</table></div></div></div>`;
  $("#stF", box).onsubmit = async e => { e.preventDefault(); const v = Object.fromEntries(new FormData(e.target)); v.kaspi_phone = v.kaspi_phone.replace(/\D/g, ""); v.contact_phone = v.contact_phone.replace(/\D/g, ""); await rpc("admin_set_settings", { p_token: T(), p_v: v }); await pub(true); toast("Сақталды", "ok"); };
  $$("[data-e]", box).forEach(i => i.onchange = async () => {
    const id = i.closest("tr").dataset.p, k = i.dataset.e, v = i.type === "checkbox" ? i.checked : k === "price" ? +i.value : i.value;
    try { await rpc("admin_set_product", { p_token: T(), p_id: id, p_patch: { [k]: v } }); await pub(true); toast("Сақталды", "ok") } catch (e) { toast(e.message, "bad") }
  });
}
})();
