/* Ертең — негізгі қосымша: API, бағыттау, басты бет, сатып алу, кіру, мұғалім кабинеті, сабақ көру, көрнекіліктер */
"use strict";
const CFG = window.SL_CONFIG;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const money = n => (+n || 0).toLocaleString("ru-RU").replace(/,/g, " ").replace(/ /g, " ") + " ₸";
const LS = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)) } catch (e) { return null } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) { } },
  del(k) { try { localStorage.removeItem(k) } catch (e) { } }
};
const SUBJ = { kt: "Қазақ тілі", ad: "Қазақ әдебиеті" };
const SUBJ_SHORT = { kt: "Тіл", ad: "Әдебиет" };
const KIND = { lesson: "", bjb: "БЖБ", tjb: "ТЖБ", result: "Нәтиже сабақ" };
const GRADES = [5, 6, 7, 8, 9];
const ICON = {
  play: '<svg viewBox="0 0 24 24"><path d="M7 5v14l11-7z"/></svg>',
  dl: '<svg viewBox="0 0 24 24"><path d="M12 4v11m0 0-4-4m4 4 4-4M5 19h14"/></svg>',
  doc: '<svg viewBox="0 0 24 24"><path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h6"/></svg>',
  img: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/></svg>',
  book: '<svg viewBox="0 0 24 24"><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5M8 7h7"/></svg>',
  test: '<svg viewBox="0 0 24 24"><path d="M9 4h6v3H9z"/><path d="M7 5H5v16h14V5h-2"/><path d="m9 13 2 2 4-4"/></svg>',
  cart: '<svg viewBox="0 0 24 24"><path d="M3 4h2l2.4 11h10.2L20 7H6"/><circle cx="9" cy="20" r="1.4"/><circle cx="17" cy="20" r="1.4"/></svg>',
  user: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>',
  shield: '<svg viewBox="0 0 24 24"><path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="m9 12 2 2 4-4"/></svg>',
  lock: '<svg viewBox="0 0 24 24"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>',
  search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>',
  ext: '<svg viewBox="0 0 24 24"><path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6"/></svg>',
  full: '<svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
  x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  left: '<svg viewBox="0 0 24 24"><path d="m15 5-7 7 7 7"/></svg>',
  right: '<svg viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="m5 12 5 5 9-10"/></svg>',
  wa: '<svg viewBox="0 0 24 24"><path d="M4 20l1.3-3.8A8 8 0 1 1 8 19z"/><path d="M9 9.5c.3 2 2.4 4.2 4.6 4.6l1-1.2 2 .9c-.2 1.3-1.3 2-2.6 1.8-3.5-.6-6-3.2-6.6-6.6-.2-1.3.5-2.4 1.8-2.6l.9 2z"/></svg>',
  copy: '<svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V4H4v12h4"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  home: '<svg viewBox="0 0 24 24"><path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/></svg>',
  gear: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
};

/* ================= API ================= */
const ERR = {
  BAD_LOGIN: "Логин немесе құпиясөз қате.", AUTH: "Сеанс аяқталды. Қайта кіріңіз.", BLOCKED: "Бұл аккаунт уақытша бұғатталған. Әкімшіге хабарласыңыз.",
  TOO_MANY: "Әрекет тым көп болды. 15 минуттан соң қайталаңыз.", BAD_INPUT: "Деректер толық емес. Тексеріп, қайта жіберіңіз.",
  LOGIN_TAKEN: "Бұл логин бос емес, басқасын жазыңыз.", BAD_LOGIN_FORMAT: "Логин 3–32 таңба: латын әріптері, сандар, нүкте, сызықша.",
  SHORT_PASSWORD: "Құпиясөз кемінде 6 таңба болуы керек.", BAD_PASSWORD: "Қазіргі құпиясөз қате.", BAD_NAME: "Аты-жөнін жазыңыз.",
  ADMIN_ONLY: "Бұл әрекетті тек әкімші жасай алады.", FORBIDDEN: "Бұл материалға рұқсатыңыз жоқ. Пәнді сатып алыңыз.",
  NOT_FOUND: "Табылмады.", LIMIT: "Шекке жеттіңіз.", TOO_BIG: "Құжат тым үлкен.", NOSERVER: "Сервер әлі қосылмаған. Әкімші config.js файлын толтыруы керек."
};
let S = LS.get("sl-session"); // {token, role, name}
async function rpc(fn, args) {
  if (!CFG.api) throw new Error(ERR.NOSERVER);
  let r;
  try {
    r = await fetch(CFG.api + "/rest/v1/rpc/" + fn, { method: "POST", headers: { apikey: CFG.key, "Content-Type": "application/json" }, body: JSON.stringify(args || {}) });
  } catch (e) { throw new Error("Интернет байланысын тексеріңіз.") }
  const t = await r.text(); let d = null; try { d = t ? JSON.parse(t) : null } catch (e) { }
  if (!r.ok) {
    const m = (d && d.message) || "";
    if (m === "AUTH") { logoutLocal(); go("login"); }
    const e = new Error(ERR[m] || ("Қате: " + (m || r.status))); e.code = m; throw e;
  }
  if (d && d.error) { const e = new Error(ERR[d.error] || d.error); e.code = d.error; throw e; }
  return d;
}
async function fileReq(body) {
  let r;
  try {
    r = await fetch(CFG.api + "/functions/v1/sl-file", { method: "POST", headers: { apikey: CFG.key, "Content-Type": "application/json" }, body: JSON.stringify({ token: S ? S.token : "", ...body }) });
  } catch (e) { throw new Error("Интернет байланысын тексеріңіз.") }
  const d = await r.json().catch(() => ({}));
  if (!r.ok) { if (d.message === "AUTH" && S) { logoutLocal(); go("login"); } throw new Error(ERR[d.message] || ("Файл қатесі: " + (d.message || r.status))); }
  return d;
}
async function downloadFile(path, name) {
  try {
    toast("Жүктеліп жатыр: " + name, "ok");
    const { url } = await fileReq({ path, op: "download", name });
    let href = url, blob = null;
    try { const r = await fetch(url); if (!r.ok) throw 0; blob = await r.blob(); href = URL.createObjectURL(blob) } catch (_) { }
    const a = document.createElement("a"); a.href = href; a.rel = "noopener"; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    if (blob) setTimeout(() => URL.revokeObjectURL(href), 4000);
  } catch (e) { toast(e.message, "bad") }
}

/* ================= UI көмекшілер ================= */
function toast(m, kind) {
  const t = document.createElement("div"); t.className = "toast " + (kind || ""); t.textContent = m;
  $("#toastRoot").appendChild(t); setTimeout(() => t.remove(), 3200);
}
function modal(html, opts = {}) {
  const bg = document.createElement("div"); bg.className = "modal-bg";
  bg.innerHTML = `<div class="modal ${opts.wide ? "wide" : ""}" role="dialog" aria-modal="true">${html}</div>`;
  const close = () => { bg.remove(); document.removeEventListener("keydown", onk); if (opts.onClose) opts.onClose(); };
  const onk = e => { if (e.key === "Escape") close() };
  bg.addEventListener("mousedown", e => { if (e.target === bg && !opts.sticky) close() });
  document.addEventListener("keydown", onk);
  $("#modalRoot").appendChild(bg);
  $$("[data-close]", bg).forEach(b => b.onclick = close);
  const f = $("input,select,textarea,button.btn", bg); if (f && !opts.nofocus) setTimeout(() => f.focus(), 30);
  return { el: bg, close };
}
function confirmBox(text, okText = "Иә", danger) {
  return new Promise(res => {
    const m = modal(`<h2>Растаңыз</h2><p class="muted" style="margin:6px 0 4px">${esc(text)}</p>
      <div class="mf"><button class="btn ghost" data-close>Бас тарту</button><button class="btn ${danger ? "danger" : ""}" id="cfOk">${esc(okText)}</button></div>`, { onClose: () => res(false) });
    $("#cfOk", m.el).onclick = () => { res(true); m.el.remove(); };
  });
}
function initials(n) { return String(n || "?").trim().split(/\s+/).slice(0, 2).map(w => w[0] || "").join("").toUpperCase() }
function waLink(phone, text) { let p = String(phone || "").replace(/\D/g, ""); if (p.length === 11 && p[0] === "8") p = "7" + p.slice(1); if (p.length === 10) p = "7" + p; return p ? `https://wa.me/${p}?text=${encodeURIComponent(text || "")}` : "" }
function fmtPhone(p) { p = String(p || "").replace(/\D/g, ""); if (p.length === 11) return `+7 ${p.slice(1, 4)} ${p.slice(4, 7)} ${p.slice(7, 9)} ${p.slice(9)}`; return p }
function fmtDate(d) { if (!d) return "—"; const x = new Date(d); return x.toLocaleDateString("ru-RU") + " " + String(x.getHours()).padStart(2, "0") + ":" + String(x.getMinutes()).padStart(2, "0") }
function genPass(n = 8) { const a = "abcdefghjkmnpqrstuvwxyz23456789"; let s = ""; for (const x of crypto.getRandomValues(new Uint32Array(n))) s += a[x % a.length]; return s }
function translit(name) {
  const m = { а: "a", ә: "a", б: "b", в: "v", г: "g", ғ: "g", д: "d", е: "e", ё: "e", ж: "zh", з: "z", и: "i", й: "i", к: "k", қ: "q", л: "l", м: "m", н: "n", ң: "n", о: "o", ө: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ұ: "u", ү: "u", ф: "f", х: "h", һ: "h", ц: "c", ч: "ch", ш: "sh", щ: "sh", ы: "y", і: "i", э: "e", ю: "yu", я: "ya", ь: "", ъ: "" };
  return name.toLowerCase().split(/\s+/).filter(Boolean).slice(0, 2).map(w => [...w].map(c => m[c] ?? (/[a-z0-9]/.test(c) ? c : "")).join("")).join(".").slice(0, 24);
}
async function copyText(t) { try { await navigator.clipboard.writeText(t); toast("Көшірілді", "ok") } catch (e) { toast("Көшіру мүмкін болмады", "bad") } }
const lessonNo = l => l.k === "lesson" ? String(l.n) : (KIND[l.k] || "").replace("Нәтиже сабақ", "Н");
function lessonFileName(l, ext) {
  const t = l.t.replace(/[«»"“”„'?!:;,.\\/|*<>]/g, "").replace(/\s+/g, "_").slice(0, 60);
  return `${l.g}-сынып_${SUBJ_SHORT[l.s]}_${l.q}т_${String(l.n).padStart(2, "0")}_${t}.${ext}`;
}

/* ================= деректер ================= */
let PUB = null, LIB = null, ME = null;
async function pub(force) {
  if (PUB && !force) return PUB;
  try { PUB = await rpc("public_info", {}) } catch (e) { PUB = { settings: {}, products: [], lessons: [], visual_counts: {}, offline: e.message } }
  PUB.settings = PUB.settings || {}; PUB.products = PUB.products || []; PUB.lessons = PUB.lessons || [];
  return PUB;
}
async function lib(force) { if (LIB && !force) return LIB; LIB = await rpc("my_library", { p_token: S.token }); return LIB; }
async function me(force) { if (ME && !force) return ME; ME = await rpc("me", { p_token: S.token }); return ME; }
const prodById = id => PUB.products.find(p => p.id === id);
const subjProducts = () => PUB.products.filter(p => p.kind === "subject");
// баспа: өнімнің pk-сы ('' — негізгі, 'ata' — Атамұра) сабақтың p-сына сәйкес келеді
const inProd = (x, p) => x.g === p.grade && x.s === p.subject && (x.p || "") === (p.pk || "");
const prodOf = x => subjProducts().find(p => inProd(x, p));
const prodLabel = p => `${p.grade}-сынып · ${SUBJ[p.subject]}${p.pk ? " · " + p.publisher : ""}`;
const pubLessons = p => PUB.lessons.filter(l => inProd(l, p));

/* баға: таңдалған пәндерге ең тиімді жиынтықты табу */
function quote(sel) {
  const subj = subjProducts(), price = id => (prodById(id) || {}).price || 0;
  const want = [...sel].filter(id => prodById(id));
  const full = want.reduce((a, id) => a + price(id), 0);
  const bundles = PUB.products.filter(p => p.kind === "bundle" && p.includes.length && p.includes.every(id => prodById(id)));
  const rest = new Set(want), items = [];
  bundles.sort((a, b) => b.includes.length - a.includes.length);
  for (const b of bundles) {
    if (b.includes.every(id => rest.has(id)) && b.price < b.includes.reduce((a, id) => a + price(id), 0)) {
      items.push(b.id); b.includes.forEach(id => rest.delete(id));
    }
  }
  for (const id of subj.map(p => p.id)) if (rest.has(id)) items.push(id);
  const total = items.reduce((a, id) => a + price(id), 0);
  return { items, total, full, save: full - total };
}

/* ================= сессия және навигация ================= */
function setTop() {
  const on = !!S;
  $("#tbLogin").hidden = on; $("#tbBuy").hidden = on; $("#tbUser").hidden = !on; $("#tbCab").hidden = !on || isCabinet();
  $("#tbNav").style.display = on || isCabinet() || !isLanding() ? "none" : "";
  if (on) { $("#tbName").textContent = S.name; $("#tbRole").textContent = S.role === "admin" ? "Әкімші" : "Мұғалім"; $("#tbAva").textContent = initials(S.name); }
}
const hash = () => decodeURIComponent(location.hash.slice(1));
const isLanding = () => hash() === "" || hash().startsWith("p/");
const isCabinet = () => /^(lib|vis|bjb|shop|me|admin)/.test(hash());
function logoutLocal() { S = null; LIB = null; ME = null; LS.del("sl-session"); setTop(); }
function go(h) { if (hash() === h) route(); else location.hash = h; }
$("#tbLogin").onclick = () => go("login");
$("#tbBuy").onclick = () => { if (hash() !== "") go(""); setTimeout(() => scrollToId("price"), 80) };
$("#tbCab").onclick = () => go(S && S.role === "admin" ? "admin" : "lib");
$("#tbUser").onclick = () => go("me");
$("#tbUser").style.cursor = "pointer";
document.addEventListener("click", e => {
  const a = e.target.closest("[data-go]"); if (a) { e.preventDefault(); go(a.dataset.go); return; }
  const sc = e.target.closest("[data-scroll]"); if (sc) { e.preventDefault(); if (hash() !== "") { location.hash = ""; setTimeout(() => scrollToId(sc.dataset.scroll), 150) } else scrollToId(sc.dataset.scroll); }
});
function scrollToId(id) { const el = document.getElementById(id); if (el) window.scrollTo({ top: el.getBoundingClientRect().top + scrollY - 70, behavior: "smooth" }) }
addEventListener("scroll", () => $("#topbar").classList.toggle("scrolled", scrollY > 8), { passive: true });
addEventListener("hashchange", route);

const ROUTES = {};
async function route() {
  const h = hash(), [head, ...rest] = h.split("/");
  closeViewer(true);
  setTop();
  const main = $("#main");
  const fn = ROUTES[head] || ROUTES[""];
  const needAuth = ["lib", "vis", "bjb", "shop", "me", "admin"].includes(head);
  if (needAuth && !S) { go("login"); return; }
  if (head === "admin" && S.role !== "admin") { go("lib"); return; }
  try { await fn(main, rest); }
  catch (e) { main.innerHTML = `<div class="wrap section"><div class="empty"><h3>Бет ашылмады</h3><p>${esc(e.message)}</p><button class="btn" data-go="">Басты бетке</button></div></div>`; }
  if (!h.startsWith("v/")) main.focus({ preventScroll: true });
}

/* ================= БАСТЫ БЕТ ================= */
ROUTES[""] = async (main) => {
  await pub();
  const st = PUB.settings, L = PUB.lessons;
  const ready = L.filter(l => l.k === "lesson" || l.k === "result").length;
  const subjReady = new Set(L.map(l => l.g + l.s)).size;
  const visN = Object.values(PUB.visual_counts || {}).reduce((a, b) => a + b, 0);
  main.innerHTML = `
  <section class="hero"><div class="wrap hero-g">
    <div>
      <span class="eyebrow">5–9-сынып · 3–4-тоқсан</span>
      <h1>Ертеңгі сабаққа <span class="serif">бәрі дайын</span>: слайд, ҚМЖ, көрнекілік, БЖБ</h1>
      <p class="lead">Қазақ тілі мен қазақ әдебиетінің әр сабағы Арман-ПВ оқулықтары бойынша жасалған. Ашасыз да, сабақ өткізесіз. Жүктеп алып, өз қалауыңызша өңдей аласыз.</p>
      <div class="hero-cta">
        <button class="btn gold lg" data-scroll="price">${ICON.cart} Пакет таңдау</button>
        ${L.some(l => l.f) ? `<button class="btn ghost lg" id="heroDemo">${ICON.play} Тегін сабақты көру</button>` : `<button class="btn ghost lg" data-scroll="catalog">${ICON.book} Сабақтар тізімі</button>`}
      </div>
      <div class="hero-stats">
        <div><b>${ready || "—"}</b><span>дайын сабақ</span></div>
        <div><b>${subjReady || "—"}</b><span>сынып-пән</span></div>
        <div><b>${money((prodById("g5-kt") || subjProducts()[0] || { price: 3000 }).price).replace(" ₸", "")}<small style="font-size:.55em"> ₸</small></b><span>бір пәннің 2 тоқсаны</span></div>
      </div>
    </div>
    <div class="hero-art" aria-hidden="true">
      <div class="mk-badge"><b>●</b> Сабақ 12 / 86</div>
      <div class="mk mk-slide"><div class="bar"><i></i><i></i><i></i><span>ЕРТЕҢ · 5-СЫНЫП</span></div>
        <div class="in"><div><div class="k">Жаңа тақырып</div><div class="t">Зат есімнің мағыналық түрлері</div><div class="ln"></div><div class="ln s"></div><div class="ln"></div></div><div class="pic"></div></div></div>
      <div class="mk mk-doc"><div class="h"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5"/></svg>ҚМЖ · Word</div>
        <table><tr><td>Оқу мақсаты</td><td>5.4.2.2</td></tr><tr><td>Бағалау</td><td>дескриптор</td></tr><tr><td>Саралау</td><td></td></tr><tr><td>Рефлексия</td><td></td></tr></table></div>
      <div class="mk mk-bjb"><div class="h"><span>БЖБ №1 · 6-бөлім</span><span>10 балл</span></div>
        <div class="q">1. Зат есімді белгіле.</div>
        <div class="o"><i></i>жүгірді</div><div class="o on"><i></i>қиял</div><div class="o"><i></i>көгілдір</div></div>
    </div>
  </div></section>

  <section class="section" id="inside" style="padding-top:20px"><div class="wrap">
    <span class="eyebrow">Ішінде не бар</span>
    <h2 class="h-sec">Әр сабақ — толық жинақ</h2>
    <p class="lead">Сабаққа дайындалуға кететін кешкі уақытыңызды өзіңізге қалдырыңыз. Материалдар оқулықтың мәтінімен салыстырылып тексерілген.</p>
    <div class="grid4" style="margin-top:36px">
      <div class="feat"><div class="ic c1"><svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4"/></svg></div><h3>Интерактивті слайд</h3><p>Браузерде ашылатын HTML-сабақ: тапсырмалар, таймер, ойындар, кері байланыс.</p><ul><li>Интернетсіз де ашылады</li><li>Компьютерге жүктеп алуға болады</li></ul></div>
      <div class="feat"><div class="ic c2"><svg viewBox="0 0 24 24"><path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h6"/></svg></div><h3>ҚМЖ (Word)</h3><p>Қысқа мерзімді жоспар: оқу мақсаты, бағалау критерийі, дескриптор, саралау.</p><ul><li>Word-та өңделеді</li><li>Сабақпен толық сәйкес</li></ul></div>
      <div class="feat"><div class="ic c3"><svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/></svg></div><h3>Көрнекілік</h3><p>Әр тақырыпқа арналған суреттер мен плакаттар: тақтаға шығаруға, басып шығаруға.</p><ul><li>Жоғары сапалы сурет</li><li>Тақырып бойынша топталған</li></ul></div>
      <div class="feat"><div class="ic c4"><svg viewBox="0 0 24 24"><path d="M9 4h6v3H9z"/><path d="M7 5H5v16h14V5h-2"/><path d="m9 13 2 2 4-4"/></svg></div><h3>БЖБ / ТЖБ құрастырғыш</h3><p>Бөлім бойынша жиынтық бағалауды бірнеше минутта жинайсыз.</p><ul><li>Дайын үлгілер банкі</li><li>Дескриптор мен жауап кілті</li><li>Оқушыға Word-пен таратасыз</li></ul></div>
    </div>
  </div></section>

  <section class="section dark" id="catalog"><div class="wrap">
    <span class="eyebrow">Сыныптар мен пәндер</span>
    <h2 class="h-sec">Сыныбыңызды таңдаңыз</h2>
    <p class="lead">Қазақ тілі мен әдебиет бөлек сатылады. Сатып алған пәндеріңіз ғана кабинетіңізде ашылады.</p>
    <div class="gtabs" role="tablist" id="gTabs">${GRADES.map((g, i) => `<button class="gtab" role="tab" aria-selected="${i === 0}" data-g="${g}">${g}-сынып</button>`).join("")}</div>
    <div class="grid2" id="gCards"></div>
  </div></section>

  <section class="section" id="price"><div class="wrap">
    <span class="eyebrow">Баға</span>
    <h2 class="h-sec">Қажет пәндеріңізді белгілеңіз</h2>
    <p class="lead">Бір пән — 3–4-тоқсанның барлық сабағы. Бір сыныптың екі пәнін немесе толық пакетті алсаңыз, жеңілдік өзі есептеледі.</p>
    <div class="price-g">
      <div class="card pick" id="pickBox"></div>
      <aside class="card cart" id="cartBox" aria-live="polite"></aside>
    </div>
  </div></section>

  <section class="section" style="padding-top:0"><div class="wrap">
    <span class="eyebrow">Қалай сатып аламын</span>
    <h2 class="h-sec">Төрт қадам</h2>
    <div class="steps">
      <div class="step"><h4>Пәнді таңдайсыз</h4><p>Жоғарыдан қажет сынып пен пәнді белгілеп, өтінім қалдырасыз.</p></div>
      <div class="step"><h4>Kaspi арқылы төлейсіз</h4><p>Көрсетілген нөмірге Kaspi аударымымен төлейсіз.</p></div>
      <div class="step"><h4>Чекті жібересіз</h4><p>Төлем чегін WhatsApp-қа бір батырмамен жібересіз.</p></div>
      <div class="step"><h4>Логин аласыз</h4><p>Төлем тексерілген соң жеке логин мен құпиясөз жіберіледі.</p></div>
    </div>
  </div></section>

  <section class="section" id="faq" style="padding-top:0"><div class="wrap">
    <span class="eyebrow">Сұрақтар</span>
    <h2 class="h-sec">Жиі қойылатын сұрақтар</h2>
    <div class="faq">
      <details><summary>Қай оқулықтар бойынша жасалған?</summary><p>Барлық сынып Арман-ПВ баспасының оқулықтары мен ҚТЖ бойынша жасалған. Сабақтар оқулықтың мәтіні мен тапсырмаларына сүйенеді.</p></details>
      <details><summary>Сабақты қалай өткіземін?</summary><p>Кабинетте «Ашу» батырмасын басасыз. Сабақ толық экранда ашылады. Оны компьютерге HTML файл ретінде жүктеп алсаңыз, интернетсіз де ашылады.</p></details>
      <details><summary>ҚМЖ-ны өзгертуге бола ма?</summary><p>Иә. ҚМЖ Word (.docx) форматында беріледі, оны өз сыныбыңызға қарай өңдей аласыз.</p></details>
      <details><summary>Барлық сабақ бірден дайын ба?</summary><p>Дайын сабақтардың саны каталогта көрсетілген. «Дайындалуда» деген пәндердің сабақтары кезең-кезеңімен қосылады. Пәнді сатып алсаңыз, жаңа сабақтар кабинетіңізде өзі пайда болады.</p></details>
      <details><summary>Логинді басқа мұғаліммен бөлісуге бола ма?</summary><p>Жоқ. Әр логин бір мұғалімге беріледі. Күдікті кіру байқалса, әкімші аккаунтты уақытша бұғаттауы мүмкін.</p></details>
      <details><summary>Төлегеннен кейін қанша уақытта ашылады?</summary><p>Әкімші чекті тексерген соң логин мен құпиясөзді WhatsApp арқылы жібереді. Әдетте бұл сол күні орындалады.</p></details>
    </div>
  </div></section>
  ${footer()}`;
  // сынып қойындылары
  const drawGrade = g => {
    $$("#gTabs .gtab").forEach(b => b.setAttribute("aria-selected", +b.dataset.g === g));
    $("#gCards").innerHTML = subjProducts().filter(p => p.grade === g).map(subjCard).join("");
  };
  $$("#gTabs .gtab").forEach(b => b.onclick = () => drawGrade(+b.dataset.g));
  drawGrade(5);
  drawPicker(new Set(LS.get("sl-cart") || []));
  const demo = $("#heroDemo"); if (demo) demo.onclick = () => { const f = PUB.lessons.find(l => l.f); if (f) openFree(f); };
  if (PUB.offline) toast(PUB.offline, "bad");
};

function subjCard(p) {
  const g = p.grade, s = p.subject;
  const L = pubLessons(p), q3 = L.filter(l => l.q === 3).length, q4 = L.filter(l => l.q === 4).length;
  const vis = (PUB.visual_counts || {})[g + "-" + s + (p.pk ? "-" + p.pk : "")] || 0;
  const free = L.find(l => l.f);
  return `<article class="subj ${s}">
    <div class="row"><span class="tag ${s}">${SUBJ[s]}</span>${p && p.publisher ? `<span class="tag">${esc(p.publisher)}</span>` : ""}${L.length ? `<span class="tag ok">Дайын</span>` : `<span class="tag warn">Дайындалуда</span>`}</div>
    <div><h3>${g}-сынып · ${SUBJ[s]}</h3><p class="pub">3–4-тоқсан${vis ? ` · ${vis} көрнекілік` : ""}</p></div>
    <div class="qbar"><div class="qb ${q3 ? "" : "soon"}"><small>3-тоқсан</small><b>${q3 ? q3 + " сабақ" : "жақында"}</b></div><div class="qb ${q4 ? "" : "soon"}"><small>4-тоқсан</small><b>${q4 ? q4 + " сабақ" : "жақында"}</b></div></div>
    ${L.length ? `<ul class="lst">${L.slice(0, 8).map(l => `<li><span>${l.q}.${lessonNo(l)}</span>${esc(l.t)}</li>`).join("")}</ul>` : `<p class="muted small">Сабақтар осы пәнге кезең-кезеңімен қосылады.</p>`}
    <div class="foot">
      ${p ? `<span class="price">${money(p.price)} <small>/ 2 тоқсан</small></span>` : ""}<span class="sp"></span>
      ${L.length ? `<button class="btn light sm" data-go="p/${p.id}">Тізімді көру</button>` : ""}
      ${free ? `<button class="btn ghost sm" onclick="openFree(PUB.lessons.find(l=>l.id==='${free.id}'))">${ICON.play} Тегін сабақ</button>` : ""}
      ${p ? `<button class="btn gold sm" onclick="addToCart('${p.id}')">Таңдау</button>` : ""}
    </div></article>`;
}
function addToCart(id) {
  const c = new Set(LS.get("sl-cart") || []); c.add(id); LS.set("sl-cart", [...c]);
  if ($("#pickBox")) { drawPicker(c); scrollToId("price"); } else { go(""); setTimeout(() => scrollToId("price"), 200); }
}

function drawPicker(sel, owned = new Set(), mount = { pick: "#pickBox", cart: "#cartBox" }, onBuy) {
  const pk = $(mount.pick), ct = $(mount.cart); if (!pk) return;
  const all = PUB.products.find(p => p.id === "b-all");
  const subjIds = subjProducts().map(p => p.id);
  const allFull = subjIds.reduce((a, id) => a + prodById(id).price, 0);
  const allOn = subjIds.filter(id => !owned.has(id)).every(id => sel.has(id)) && subjIds.some(id => !owned.has(id));
  const rows = []; for (const g of GRADES) for (const k of [...new Set(subjProducts().filter(p => p.grade === g).map(p => p.pk || ""))]) rows.push([g, k]);
  pk.innerHTML = rows.map(([g, k]) => {
    const row = ["kt", "ad"].map(s => {
      const p = subjProducts().find(x => x.grade === g && x.subject === s && (x.pk || "") === k); if (!p) return "<div></div>";
      const n = pubLessons(p).length, own = owned.has(p.id);
      return `<label class="chk ${s} ${n ? "" : "soon"}"><input type="checkbox" value="${p.id}" ${sel.has(p.id) || own ? "checked" : ""} ${own ? "disabled" : ""}><span class="box">${ICON.check}</span>
        <span class="t"><b>${SUBJ[s]}</b><small>${own ? "Сізде бар" : (n ? n + " сабақ · " : "дайындалуда · ") + money(p.price)}</small></span></label>`;
    }).join("");
    const pubr = (subjProducts().find(x => x.grade === g && (x.pk || "") === k) || {}).publisher || "";
    return `<div class="pick-row"><div class="g">${g}-сынып<small>${esc(pubr)}</small></div>${row}</div>`;
  }).join("") + (all && owned.size === 0 ? `<label class="pick-all"><input type="checkbox" id="pkAll" ${allOn ? "checked" : ""}><span class="box">${ICON.check}</span>
      <span><b>${esc(all.title)}</b><small>${esc(all.descr || "")}</small></span><span class="pr"><s>${money(allFull)}</s>${money(all.price)}</span></label>` : "");
  const upd = () => {
    const cur = new Set($$("input[type=checkbox][value]:checked:not(:disabled)", pk).map(i => i.value));
    LS.set("sl-cart", [...cur]);
    const q = quote(cur);
    ct.innerHTML = `<h3>Сіздің таңдауыңыз</h3>${q.items.length ? `<ul class="cart-l">${q.items.map(id => { const p = prodById(id); return `<li><span>${esc(p.title)}</span><span>${money(p.price)}</span></li>` }).join("")}</ul>` : `<div class="cart-empty">Пәндерді белгілеңіз</div>`}
      <div class="cart-tot"><span class="muted">Барлығы</span><b>${money(q.total)}</b></div>
      <div class="cart-save">${q.save > 0 ? "Үнемдеуіңіз: " + money(q.save) : ""}</div>
      <button class="btn gold lg" id="ctGo" ${q.items.length ? "" : "disabled"}>${ICON.cart} Өтінім қалдыру</button>
      <p class="note">Төлем Kaspi аударымымен. Логинді төлем тексерілген соң аласыз.</p>`;
    const pa = $("#pkAll", pk); if (pa) pa.checked = subjIds.every(id => cur.has(id));
    $("#ctGo", ct).onclick = () => (onBuy || buyModal)(q);
  };
  $$("input[type=checkbox][value]", pk).forEach(i => i.onchange = upd);
  const pa = $("#pkAll", pk);
  if (pa) pa.onchange = () => { $$("input[type=checkbox][value]:not(:disabled)", pk).forEach(i => i.checked = pa.checked); upd(); };
  upd();
}

function buyModal(q, forUser) {
  const st = PUB.settings;
  const m = modal(`<div class="mh"><div><h2>Өтінім қалдыру</h2><p class="muted">${q.items.map(id => esc(prodById(id).title)).join(", ")}</p></div><button class="icon-btn" data-close aria-label="Жабу">${ICON.x}</button></div>
    <div id="bErr"></div>
    ${forUser ? "" : `<label class="field"><span>Аты-жөніңіз</span><input class="inp" id="bName" autocomplete="name" placeholder="Мысалы: Айгүл Серікқызы"></label>
    <label class="field"><span>WhatsApp нөміріңіз</span><input class="inp" id="bPhone" inputmode="tel" autocomplete="tel" placeholder="+7 7__ ___ __ __"></label>
    <label class="field"><span>Мектебіңіз, қалаңыз</span><input class="inp" id="bSchool" placeholder="Мысалы: №12 мектеп-лицей, Шымкент"></label>`}
    <div class="cart-tot"><span class="muted">Төлейтін сома</span><b>${money(q.total)}</b></div>
    <div class="mf"><button class="btn ghost" data-close>Бас тарту</button><button class="btn gold" id="bGo">Жалғастыру</button></div>`);
  $("#bGo", m.el).onclick = async () => {
    const b = $("#bGo", m.el); b.disabled = true;
    try {
      const args = forUser ? { p_name: forUser.name, p_phone: forUser.phone || "0000000000", p_school: forUser.school || "", p_items: q.items, p_token: S.token }
        : { p_name: $("#bName", m.el).value, p_phone: $("#bPhone", m.el).value, p_school: $("#bSchool", m.el).value, p_items: q.items };
      if (!forUser && (args.p_name.trim().length < 2 || args.p_phone.replace(/\D/g, "").length < 10)) throw new Error("Аты-жөніңізді және телефон нөміріңізді толық жазыңыз.");
      const r = await rpc("lead_create", args);
      m.close(); LS.del("sl-cart"); payModal(r, args);
    } catch (e) { $("#bErr", m.el).innerHTML = `<div class="err">${esc(e.message)}</div>`; b.disabled = false; }
  };
}
function payModal(r, args) {
  const st = PUB.settings;
  const titles = r.items.map(id => prodById(id).title).join(", ");
  const msg = `Сәлеметсіз бе! Ертең өтінімі №${r.id}.\n${titles}\nСомасы: ${money(r.total)}.\nKaspi-мен аудардым, чекті жіберіп отырмын.\nАты-жөнім: ${args.p_name}${args.p_school ? ", " + args.p_school : ""}`;
  const wa = waLink(st.contact_phone, msg);
  modal(`<div class="mh"><div><span class="tag ok">Өтінім №${r.id} қабылданды</span><h2 style="margin-top:10px">Енді төлем жасаңыз</h2></div><button class="icon-btn" data-close aria-label="Жабу">${ICON.x}</button></div>
    ${st.kaspi_phone ? `<div class="kaspi"><small>Kaspi аударым · ${esc(st.kaspi_name || "")}</small><div class="copy"><b>${esc(fmtPhone(st.kaspi_phone) || st.kaspi_phone)}</b><button class="btn xs light" style="margin-left:auto" onclick="copyText('${esc(st.kaspi_phone)}')">${ICON.copy} Көшіру</button></div><small>Сомасы: ${money(r.total)}</small></div>`
      : `<div class="okbox">Төлем деректерін сізге WhatsApp арқылы жібереміз.</div>`}
    <ol style="margin:18px 0 0;padding-left:20px;display:grid;gap:8px;color:var(--ink2)">
      <li>Kaspi қосымшасында «Аударымдар → Kaspi клиентіне» бөлімін ашыңыз.</li>
      <li>Нөмірді енгізіп, <b>${money(r.total)}</b> аударыңыз.</li>
      <li>Чекті төмендегі батырма арқылы WhatsApp-қа жіберіңіз.</li>
    </ol>
    <div class="mf">${wa ? `<a class="btn ok lg" href="${wa}" target="_blank" rel="noopener">${ICON.wa} Чекті WhatsApp-қа жіберу</a>` : `<p class="muted">Әкімші сізге хабарласады.</p>`}</div>`, { sticky: true });
}
function footer() {
  const st = (PUB && PUB.settings) || {};
  const wa = waLink(st.contact_phone, "Сәлеметсіз бе! Ертең туралы сұрағым бар.");
  return `<footer class="foot"><div class="wrap"><div class="row">
    <div style="max-width:380px"><div class="logo" style="margin-bottom:10px">${$(".logo-word").outerHTML}</div>
      <p>Қазақ тілі мен әдебиеті мұғалімдеріне арналған дайын сабақтар платформасы.</p></div>
    <span class="sp"></span>
    <div><b style="color:#fff">Байланыс</b><p style="margin-top:8px">${st.contact_phone ? `<a href="${wa}" target="_blank" rel="noopener">WhatsApp: ${esc(fmtPhone(st.contact_phone))}</a>` : "WhatsApp нөмірі жақында қосылады"}</p><p>${esc(st.contact_text || "")}</p></div>
    <div><b style="color:#fff">Кабинет</b><p style="margin-top:8px"><a href="#login">Кіру</a></p></div>
  </div><p style="margin-top:28px;color:#7d8bb0;font-size:13px">© ${new Date().getFullYear()} Ертең. Материалдарды рұқсатсыз таратуға болмайды.</p></div></footer>`;
}

/* ---------- пәннің ашық тізімі ---------- */
ROUTES["p"] = async (main, [key]) => {
  await pub();
  // кілт: өнім id-сі (g5-kt, g5-kt-ata) немесе ескі «5-kt»
  const p = prodById(key || "") || prodById("g" + (key || "")); if (!p || p.kind !== "subject") { go(""); return; }
  const G = p.grade, s = p.subject, L = pubLessons(p);
  const byQ = [3, 4].map(q => ({ q, ls: L.filter(l => l.q === q) })).filter(x => x.ls.length);
  main.innerHTML = `<div class="wrap" style="padding-top:28px;padding-bottom:60px">
    <button class="btn ghost sm" data-go="">${ICON.left} Басты бет</button>
    <div class="page-h" style="margin-top:18px"><div><div class="row"><span class="tag ${s}">${SUBJ[s]}</span>${p.publisher ? `<span class="tag">${esc(p.publisher)}</span>` : ""}</div>
      <h1 style="margin-top:10px">${G}-сынып · ${SUBJ[s]}</h1><p>3–4-тоқсан · ${L.length} сабақ · әр сабақта слайд пен ҚМЖ</p></div><span class="sp"></span>
      <div class="row"><b style="font-size:24px;color:var(--navy)">${money(p.price)}</b><button class="btn gold" onclick="addToCart('${p.id}')">${ICON.cart} Таңдау</button></div></div>
    ${byQ.map(x => `<div class="sec-h"><h3>${x.q}-тоқсан</h3></div><div class="ls">${x.ls.map(l => `
      <div class="lrow ${s} ${l.k !== "lesson" ? "bjb" : ""}"><div class="lnum">${esc(lessonNo(l))}</div>
        <div><div class="ltit">${esc(l.t)}</div><div class="lmeta">${l.sec ? `<span class="tag">${esc(l.sec.slice(0, 60))}</span>` : ""}${l.m ? `<span class="tag">ҚМЖ</span>` : ""}${l.v ? `<span class="tag gold">${l.v} көрнекілік</span>` : ""}</div></div>
        <div class="lact">${l.f ? `<button class="btn sm ok" onclick="openFree(PUB.lessons.find(z=>z.id==='${l.id}'))">${ICON.play} Тегін көру</button>` : `<span class="tag">${ICON.lock.replace("<svg", '<svg width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"')} Сатып алғанда ашылады</span>`}</div>
      </div>`).join("")}</div>`).join("") || `<div class="empty"><h3>Сабақтар дайындалуда</h3></div>`}
  </div>${footer()}`;
};

/* ================= КІРУ ================= */
ROUTES["login"] = async (main) => {
  if (S) { go(S.role === "admin" ? "admin" : "lib"); return; }
  await pub();
  const st = PUB.settings;
  main.innerHTML = `<div class="auth">
    <div class="auth-side"><span class="eyebrow">Мұғалім кабинеті</span><h2>Сабақтарыңыз бір жерде</h2><p>Сатып алған пәндеріңіздің слайдтары, ҚМЖ-сы, көрнекіліктері және БЖБ құрастырғыш.</p>
      <ul><li><i>1</i>Сабақты бір батырмамен ашасыз</li><li><i>2</i>HTML мен ҚМЖ-ны жүктеп аласыз</li><li><i>3</i>БЖБ мен ТЖБ-ны Word-қа шығарасыз</li></ul></div>
    <div class="auth-main"><form class="auth-box" id="lf" autocomplete="on">
      <h1>Кіру</h1><p class="muted" style="margin-bottom:22px">Логин мен құпиясөзді төлемнен кейін әкімші береді.</p>
      <div id="lErr"></div>
      <label class="field"><span>Логин</span><input class="inp" id="lLogin" autocomplete="username" autocapitalize="none" spellcheck="false" required></label>
      <label class="field"><span>Құпиясөз</span><input class="inp" id="lPass" type="password" autocomplete="current-password" required></label>
      <button class="btn lg" style="width:100%;margin-top:6px" id="lBtn">Кіру</button>
      <p class="muted small" style="margin-top:18px;text-align:center">Аккаунтыңыз жоқ па? <button type="button" class="link" data-scroll="price">Пәнді таңдап, өтінім қалдырыңыз</button></p>
      ${st.contact_phone ? `<p class="muted small" style="text-align:center;margin-top:6px">Құпиясөзді ұмыттыңыз ба? <a class="link" href="${waLink(st.contact_phone, "Сәлеметсіз бе! Ертең құпиясөзімді ұмытып қалдым.")}" target="_blank" rel="noopener">Әкімшіге жазыңыз</a></p>` : ""}
    </form></div></div>`;
  $("#lf").onsubmit = async e => {
    e.preventDefault(); const b = $("#lBtn"); b.disabled = true; $("#lErr").innerHTML = "";
    try {
      const r = await rpc("login", { p_login: $("#lLogin").value.trim(), p_password: $("#lPass").value });
      S = { token: r.token, role: r.role, name: r.name }; LS.set("sl-session", S);
      go(r.role === "admin" ? "admin" : "lib");
    } catch (er) { $("#lErr").innerHTML = `<div class="err">${esc(er.message)}</div>`; b.disabled = false; }
  };
};

/* ================= КАБИНЕТ ҚАҢҚАСЫ ================= */
function shell(main, active, html) {
  const adm = S.role === "admin";
  const it = (h, ic, t) => `<a href="#${h}" ${active === h ? 'aria-current="page"' : ""}>${ICON[ic]}${t}</a>`;
  main.innerHTML = `<div class="shell"><aside class="side"><nav aria-label="Кабинет">
    ${adm ? `<div class="grp">Әкімші</div>${it("admin", "gear", "Басқару панелі")}` : ""}
    <div class="grp">Мұғалім</div>
    ${it("lib", "book", "Менің сабақтарым")}${it("vis", "img", "Көрнекіліктер")}${it("bjb", "test", "БЖБ / ТЖБ")}
    ${adm ? "" : it("shop", "cart", "Пән сатып алу")}${it("me", "user", "Профиль")}
    <a href="#" id="sideOut">${ICON.left}Шығу</a></nav>
    ${adm ? "" : `<div class="side-card"><b>Жаңа пән керек пе?</b><p>Басқа сыныптың сабақтарын да қосып алыңыз.</p><button class="btn gold sm" data-go="shop">Пән қосу</button></div>`}
  </aside><section class="content" id="cnt">${html || `<div style="padding:60px;text-align:center"><div class="spin dk"></div></div>`}</section></div>`;
  $("#sideOut").onclick = async e => { e.preventDefault(); try { await rpc("logout", { p_token: S.token }) } catch (x) { } logoutLocal(); go(""); };
  return $("#cnt");
}

/* ================= МЕНІҢ САБАҚТАРЫМ ================= */
let LIB_STATE = { prod: null, q: 0, find: "" };
function myProducts() {
  // қолжетімді сынып-пәндер: LIB-тегі сабақтар + сатып алынған өнімдер
  const acc = new Set((ME && ME.access) || []);
  const adm = S.role === "admin";
  return subjProducts().map(p => ({ ...p, own: adm || acc.has(p.id), n: LIB.lessons.filter(l => inProd(l, p)).length }));
}
ROUTES["lib"] = async (main, [pid]) => {
  const c = shell(main, "lib");
  await Promise.all([pub(), lib(), me()]);
  const prods = myProducts(), own = prods.filter(p => p.own);
  if (!own.length) {
    c.innerHTML = `<div class="page-h"><div><h1>Менің сабақтарым</h1><p>Сәлеметсіз бе, ${esc(ME.name)}!</p></div></div>
      <div class="empty"><h3>Әзірге ашық пән жоқ</h3><p>Пәнді таңдап, өтінім қалдырыңыз. Төлем тексерілген соң сабақтар осы жерде ашылады.</p><button class="btn gold" data-go="shop">${ICON.cart} Пән таңдау</button></div>`;
    return;
  }
  const cur = own.find(p => p.id === pid) || own.find(p => p.id === LIB_STATE.prod) || own.find(p => p.n) || own[0];
  LIB_STATE.prod = cur.id;
  const L = LIB.lessons.filter(l => inProd(l, cur));
  const vis = LIB.visuals.filter(v => inProd(v, cur));
  const qs = [...new Set(L.map(l => l.q))].sort();
  c.innerHTML = `<div class="page-h"><div><h1>Менің сабақтарым</h1><p>Сабақты ашу үшін атауын басыңыз. HTML мен ҚМЖ-ны компьютерге жүктеп алуға болады.</p></div></div>
    <div class="prod-tabs" role="tablist">${own.map(p => `<button class="ptab ${p.subject}" role="tab" aria-selected="${p.id === cur.id}" data-p="${p.id}"><i></i>${esc(prodLabel(p))} <small>${p.n}</small></button>`).join("")}
      ${prods.some(p => !p.own) && S.role !== "admin" ? `<button class="ptab lock" data-go="shop">${ICON.plus.replace("<svg", '<svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4"')}Пән қосу</button>` : ""}</div>
    <div class="toolbar">
      <div class="seg" id="qSeg"><button aria-pressed="${!LIB_STATE.q}" data-q="0">Барлығы</button>${qs.map(q => `<button aria-pressed="${LIB_STATE.q === q}" data-q="${q}">${q}-тоқсан</button>`).join("")}</div>
      <label class="search">${ICON.search}<input class="inp sm" id="lFind" placeholder="Тақырып бойынша іздеу" value="${esc(LIB_STATE.find)}"></label>
      <span class="sp"></span>
      ${vis.length ? `<button class="btn light sm" data-go="vis/${cur.id}">${ICON.img} Көрнекіліктер (${vis.length})</button>` : ""}
      <button class="btn light sm" data-go="bjb">${ICON.test} БЖБ құрастыру</button>
    </div>
    <div id="lList"></div>`;
  $$(".ptab[data-p]", c).forEach(b => b.onclick = () => { LIB_STATE.q = 0; go("lib/" + b.dataset.p) });
  $$("#qSeg button", c).forEach(b => b.onclick = () => { LIB_STATE.q = +b.dataset.q; $$("#qSeg button", c).forEach(x => x.setAttribute("aria-pressed", x === b)); draw(); });
  $("#lFind", c).oninput = e => { LIB_STATE.find = e.target.value; draw(); };
  function draw() {
    const f = LIB_STATE.find.trim().toLowerCase();
    const ls = L.filter(l => (!LIB_STATE.q || l.q === LIB_STATE.q) && (!f || l.t.toLowerCase().includes(f) || (l.sec || "").toLowerCase().includes(f)));
    if (!L.length) { $("#lList").innerHTML = `<div class="empty"><h3>Сабақтар дайындалуда</h3><p>Бұл пәннің сабақтары жақында қосылады. Қосылған кезде осы жерде өзі пайда болады.</p></div>`; return; }
    if (!ls.length) { $("#lList").innerHTML = `<div class="empty"><h3>Ештеңе табылмады</h3><p>Басқа сөзбен іздеп көріңіз.</p></div>`; return; }
    let html = "", lastQ = 0, lastSec = null;
    for (const l of ls) {
      if (l.q !== lastQ) { html += `${lastQ ? "</div>" : ""}<div class="sec-h"><h3>${l.q}-тоқсан</h3></div><div class="ls">`; lastQ = l.q; lastSec = null; }
      if (l.sec && l.sec !== lastSec) { html += `<p class="muted small" style="margin:10px 4px 2px;font-weight:700">${esc(l.sec.length > 110 ? l.sec.slice(0, 110) + "…" : l.sec)}</p>`; lastSec = l.sec; }
      const nv = vis.filter(v => v.lesson === l.id).length;
      html += `<div class="lrow ${l.s} ${l.k !== "lesson" ? "bjb" : ""}">
        <div class="lnum">${esc(lessonNo(l))}</div>
        <div><div class="ltit" data-open="${l.id}" tabindex="0" role="button">${esc(l.t)}</div>
          <div class="lmeta">${l.k !== "lesson" ? `<span class="tag gold">${KIND[l.k]}</span>` : ""}${nv ? `<span class="tag">${nv} көрнекілік</span>` : ""}</div></div>
        <div class="lact">
          ${l.html ? `<button class="btn sm" data-open="${l.id}">${ICON.play} Ашу</button><button class="btn light sm" data-dlh="${l.id}" title="Слайдты компьютерге жүктеу">${ICON.dl} HTML</button>` : ""}
          ${l.kmzh ? `<button class="btn light sm" data-dlk="${l.id}" title="ҚМЖ-ны Word-пен жүктеу">${ICON.doc} ҚМЖ</button>` : ""}
          ${nv ? `<button class="btn light sm" data-vis="${l.id}" title="Көрнекілік">${ICON.img} Көрнекілік</button>` : ""}
        </div></div>`;
    }
    $("#lList").innerHTML = html + "</div>";
    $$("[data-open]", c).forEach(b => { b.onclick = () => go("v/" + b.dataset.open); b.onkeydown = e => { if (e.key === "Enter") go("v/" + b.dataset.open) } });
    $$("[data-dlh]", c).forEach(b => b.onclick = () => { const l = L.find(x => x.id === b.dataset.dlh); downloadFile(l.html, lessonFileName(l, "html")) });
    $$("[data-dlk]", c).forEach(b => b.onclick = () => { const l = L.find(x => x.id === b.dataset.dlk); downloadFile(l.kmzh, "ҚМЖ_" + lessonFileName(l, "docx")) });
    $$("[data-vis]", c).forEach(b => b.onclick = () => {
      const vs = vis.filter(v => v.lesson === b.dataset.vis), l = L.find(x => x.id === b.dataset.vis);
      if (vs.length === 1 && /html/.test(vs[0].mime)) openVisual(vs[0], l); else go("vis/" + cur.id + "/" + b.dataset.vis);
    });
  }
  draw();
};

/* ================= САБАҚТЫ КӨРУ ================= */
let VIEW = null;
function closeViewer(silent) {
  if (!VIEW) return; VIEW.el.remove(); if (VIEW.url) URL.revokeObjectURL(VIEW.url); document.removeEventListener("keydown", VIEW.onk); VIEW = null;
  document.body.style.overflow = "";
}
ROUTES["v"] = async (main, [id]) => {
  if (!S) { go("login"); return; }
  await Promise.all([pub(), lib(), me()]);
  const l = LIB.lessons.find(x => x.id === id);
  if (!main.querySelector(".shell")) await ROUTES["lib"](main, [l ? (prodOf(l) || {}).id || "" : ""]);
  if (!l) { toast("Бұл сабаққа рұқсат жоқ", "bad"); go("lib"); return; }
  const sib = LIB.lessons.filter(x => x.g === l.g && x.s === l.s && (x.p || "") === (l.p || "") && x.html);
  openViewer(l, sib);
};
function openFree(l) { openViewer({ ...l, html: l.fp, t: l.t, free: true }, []); }
function openVisual(v, l) {
  const nm = (l ? `${l.g}-сынып_${SUBJ_SHORT[l.s]}_${l.q}т_${String(l.n).padStart(2, "0")}_` : "") + "Көрнекілік_" + v.t.replace(/[«»"“”„'?!:;,.\\/|*<>]/g, "").replace(/\s+/g, "_").slice(0, 50) + "." + v.path.split(".").pop();
  openViewer({ id: "vis" + v.id, html: v.path, t: v.t, g: v.g, s: v.s, q: v.q || (l && l.q), n: l && l.n, k: "lesson", isVis: true, dlName: nm }, []);
}
async function openViewer(l, sib) {
  closeViewer(true);
  const i = sib.findIndex(x => x.id === l.id), prev = sib[i - 1], next = sib[i + 1];
  const el = document.createElement("div"); el.className = "viewer"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", l.t);
  el.innerHTML = `<div class="vbar">
    <button class="icon-btn" id="vClose" aria-label="Жабу">${ICON.x}</button>
    <div class="t">${esc(l.t)}<small>${l.isVis ? "Көрнекілік · " : ""}${l.g}-сынып · ${SUBJ[l.s]}${l.q ? " · " + l.q + "-тоқсан" : ""}${l.n ? " · " + (l.k === "lesson" ? l.n + "-сабақ" : KIND[l.k]) : ""}${l.free ? " · тегін үлгі" : ""}</small></div>
    ${sib.length ? `<button class="btn light sm" id="vPrev" ${prev ? "" : "disabled"}>${ICON.left}<span class="hide-sm">Алдыңғы</span></button><button class="btn light sm" id="vNext" ${next ? "" : "disabled"}><span class="hide-sm">Келесі</span>${ICON.right}</button>` : ""}
    <button class="btn light sm" id="vFull" title="Толық экран">${ICON.full}</button>
    ${l.free ? `<button class="btn gold sm" id="vBuy">${ICON.cart} Сатып алу</button>` : `
    <button class="btn light sm" id="vNew" title="Жаңа бетте ашу">${ICON.ext}</button>
    ${l.isVis ? `<button class="btn light sm" id="vPr" title="Басып шығару">Басып шығару</button>` : ""}<button class="btn light sm" id="vDl">${ICON.dl} ${l.isVis ? "Жүктеу" : "HTML"}</button>${l.kmzh ? `<button class="btn gold sm" id="vK">${ICON.doc} ҚМЖ</button>` : ""}`}
  </div><div class="vframe"><div class="vload"><div><div class="spin"></div>Сабақ жүктеліп жатыр…</div></div></div>`;
  document.body.appendChild(el); document.body.style.overflow = "hidden";
  const onk = e => { if (e.target.tagName === "INPUT") return; if (e.key === "Escape" && !document.fullscreenElement) back(); };
  VIEW = { el, onk }; document.addEventListener("keydown", onk);
  const back = () => { closeViewer(); if (hash().startsWith("v/")) history.length > 1 ? history.back() : go("lib"); };
  $("#vClose", el).onclick = back;
  if (prev) $("#vPrev", el).onclick = () => location.replace("#v/" + prev.id);
  if (next) $("#vNext", el).onclick = () => location.replace("#v/" + next.id);
  $("#vFull", el).onclick = () => { const f = $(".vframe", el); (f.requestFullscreen || f.webkitRequestFullscreen).call(f) };
  if (l.free) $("#vBuy", el).onclick = () => { closeViewer(); addToCart(`g${l.g}-${l.s}`) };
  else {
    $("#vDl", el).onclick = () => downloadFile(l.html, l.dlName || lessonFileName(l, "html"));
    if (l.kmzh) $("#vK", el).onclick = () => downloadFile(l.kmzh, "ҚМЖ_" + lessonFileName(l, "docx"));
  }
  try {
    const { url } = await fileReq({ path: l.html, op: "get" });
    const html = await (await fetch(url)).text();
    if (!VIEW || VIEW.el !== el) return;
    const bu = URL.createObjectURL(new Blob([html], { type: "text/html;charset=utf-8" })); VIEW.url = bu;
    const fr = document.createElement("iframe");
    fr.setAttribute("sandbox", "allow-scripts allow-popups allow-modals allow-forms allow-downloads allow-pointer-lock");
    fr.setAttribute("allow", "fullscreen; autoplay; clipboard-write");
    fr.setAttribute("title", l.t); fr.src = bu;
    $(".vframe", el).replaceChildren(fr); setTimeout(() => fr.focus(), 300);
    const nw = $("#vNew", el); if (nw) nw.onclick = () => window.open(bu, "_blank");
    const pr = $("#vPr", el); if (pr) pr.onclick = () => { const w = window.open(bu, "_blank"); if (w) w.addEventListener("load", () => setTimeout(() => w.print(), 400)); };
  } catch (e) {
    $(".vframe", el).innerHTML = `<div class="vload"><div style="text-align:center;max-width:420px"><p style="margin-bottom:14px">${esc(e.message)}</p><button class="btn gold" onclick="closeViewer()">Жабу</button></div></div>`;
  }
}

/* ================= КӨРНЕКІЛІКТЕР ================= */
ROUTES["vis"] = async (main, [pid, lid]) => {
  const c = shell(main, "vis");
  await Promise.all([pub(), lib(), me()]);
  const own = myProducts().filter(p => p.own);
  const withVis = own.map(p => ({ ...p, v: LIB.visuals.filter(v => inProd(v, p)) }));
  const cur = withVis.find(p => p.id === pid) || withVis.find(p => p.v.length) || withVis[0];
  if (!cur) { c.innerHTML = `<div class="page-h"><div><h1>Көрнекіліктер</h1></div></div><div class="empty"><h3>Әзірге ашық пән жоқ</h3><button class="btn gold" data-go="shop">Пән таңдау</button></div>`; return; }
  let V = cur.v; const lesson = lid ? LIB.lessons.find(l => l.id === lid) : null;
  if (lesson) V = V.filter(v => v.lesson === lid);
  c.innerHTML = `<div class="page-h"><div><h1>Көрнекіліктер</h1><p>${lesson ? "Сабақ: " + esc(lesson.t) : "Тақтаға шығаруға және басып шығаруға арналған суреттер"}</p></div>${lesson ? `<span class="sp"></span><button class="btn light sm" data-go="vis/${cur.id}">Барлық көрнекілік</button>` : ""}</div>
    <div class="prod-tabs">${withVis.map(p => `<button class="ptab ${p.subject}" aria-selected="${p.id === cur.id}" data-go="vis/${p.id}"><i></i>${esc(prodLabel(p))} <small>${p.v.length}</small></button>`).join("")}</div>
    <div id="gal"></div>`;
  if (!V.length) { $("#gal").innerHTML = `<div class="empty"><h3>Көрнекіліктер дайындалуда</h3><p>Бұл пәнге суреттер жақында қосылады.</p></div>`; return; }
  const groups = {}; for (const v of V) { const k = v.q ? v.q + "-тоқсан" : "Жалпы"; (groups[k] = groups[k] || []).push(v); }
  $("#gal").innerHTML = Object.entries(groups).map(([k, vs]) => `<div class="sec-h"><h3>${k}</h3></div><div class="gal">${vs.map(v => {
    const l = v.lesson ? LIB.lessons.find(x => x.id === v.lesson) : null;
    const h = /html/.test(v.mime);
    return `<div class="vis ${h ? "html" : ""}"><div class="im" data-im="${v.id}">${h ? `<div class="hv"><span>${l ? l.q + "." + lessonNo(l) : "A4"}</span><small>Көрнекілік · A4</small></div>` : `<span class="ph">жүктелуде…</span>`}</div><div class="b"><b>${esc(v.t)}</b>${l ? `<span class="muted small">${l.q}.${lessonNo(l)} · ${esc(l.t)}</span>` : ""}
      <div class="row">${h ? `<button class="btn xs" data-vop="${v.id}">${ICON.play} Ашу</button>` : ""}<button class="btn light xs" data-vdl="${v.id}">${ICON.dl} Жүктеу</button></div></div></div>`;
  }).join("")}</div>`).join("");
  // кішкентай суреттер (thumb) — бір сұраныспен
  const IV = V.filter(v => !/html/.test(v.mime));
  $$("[data-vop]", c).forEach(b => b.onclick = () => { const v = V.find(x => x.id == b.dataset.vop); openVisual(v, LIB.lessons.find(x => x.id === v.lesson)) });
  for (const v of V.filter(v => /html/.test(v.mime))) { const el = $(`[data-im="${v.id}"]`); if (el) el.onclick = () => openVisual(v, LIB.lessons.find(x => x.id === v.lesson)); }
  $$("[data-vdl]", c).forEach(b => b.onclick = () => { const v = V.find(x => x.id == b.dataset.vdl); downloadFile(v.path, v.t.replace(/[\\/:*?"<>|]/g, "") + "." + (v.path.split(".").pop())) });
  let urls = {};
  const HV = V.filter(v => /html/.test(v.mime));
  if (V.length) try { urls = (await fileReq({ op: "thumb", paths: [...V.map(v => thumbPath(v.path)), ...IV.map(v => v.path)] })).urls || {} } catch (e) { toast(e.message, "bad") }
  // HTML көрнекіліктің алдын ала көрінісі (бар болса): сурет жүктелсе ғана қойылады
  for (const v of HV) {
    const u = urls[thumbPath(v.path)], el = $(`[data-im="${v.id}"]`); if (!u || !el) continue;
    const im = new Image(); im.onload = () => { el.style.backgroundImage = `url("${u}")`; el.classList.add("shot"); el.innerHTML = ""; }; im.src = u;
  }
  for (const v of IV) {
    const el = $(`[data-im="${v.id}"]`); if (!el) continue;
    const u = urls[thumbPath(v.path)] || urls[v.path];
    if (u) { el.style.backgroundImage = `url("${u}")`; el.innerHTML = ""; } else el.innerHTML = `<span class="ph">сурет жоқ</span>`;
    el.onclick = () => lightbox(IV, IV.indexOf(v), urls);
  }
};
const thumbPath = p => p.replace(/\.[a-z0-9]+$/i, "") + ".t.webp";
function lightbox(V, i, urls) {
  const el = document.createElement("div"); el.className = "lb";
  const draw = () => {
    const v = V[i];
    el.innerHTML = `<div class="vbar" style="background:transparent"><button class="icon-btn" data-x aria-label="Жабу">${ICON.x}</button><div class="t">${esc(v.t)}<small>${i + 1} / ${V.length}</small></div>
      <button class="btn light sm" data-p ${i ? "" : "disabled"}>${ICON.left}</button><button class="btn light sm" data-n ${i < V.length - 1 ? "" : "disabled"}>${ICON.right}</button>
      <button class="btn gold sm" data-d>${ICON.dl} Жүктеу</button></div><div class="imw"><img alt="${esc(v.t)}" src="${urls[v.path] || urls[thumbPath(v.path)] || ""}"></div>`;
    $("[data-x]", el).onclick = close; $("[data-p]", el).onclick = () => { if (i) { i--; draw() } }; $("[data-n]", el).onclick = () => { if (i < V.length - 1) { i++; draw() } };
    $("[data-d]", el).onclick = () => downloadFile(v.path, v.t.replace(/[\\/:*?"<>|]/g, "") + "." + v.path.split(".").pop());
  };
  const onk = e => { if (e.key === "Escape") close(); if (e.key === "ArrowLeft" && i) { i--; draw() } if (e.key === "ArrowRight" && i < V.length - 1) { i++; draw() } };
  const close = () => { el.remove(); document.removeEventListener("keydown", onk) };
  document.addEventListener("keydown", onk); document.body.appendChild(el); draw();
}

/* ================= ПӘН САТЫП АЛУ (кабинет ішінен) ================= */
ROUTES["shop"] = async (main) => {
  const c = shell(main, "shop");
  await Promise.all([pub(), me(true)]);
  c.innerHTML = `<div class="page-h"><div><h1>Пән сатып алу</h1><p>Жаңа пәндерді белгілеңіз. Төлем тексерілген соң олар осы аккаунтта ашылады, жаңа логин қажет емес.</p></div></div>
    <div class="price-g" style="margin-top:0"><div class="card pick" id="spPick"></div><aside class="card cart" id="spCart"></aside></div>`;
  const owned = new Set(ME.access || []);
  drawPicker(new Set((LS.get("sl-cart") || []).filter(x => !owned.has(x))), owned, { pick: "#spPick", cart: "#spCart" }, q => buyModal(q, ME));
};

/* ================= ПРОФИЛЬ ================= */
ROUTES["me"] = async (main) => {
  const c = shell(main, "me");
  await Promise.all([pub(), me(true)]);
  const acc = (ME.access || []).map(id => prodById(id)).filter(Boolean);
  c.innerHTML = `<div class="page-h"><div><h1>Профиль</h1></div></div>
    <div class="grid2" style="align-items:start">
      <div class="card" style="padding:24px"><div class="row" style="margin-bottom:18px"><span class="avatar" style="width:56px;height:56px;font-size:20px">${esc(initials(ME.name))}</span><div><h3 style="font-size:20px">${esc(ME.name)}</h3><p class="muted">Логин: <b>${esc(ME.login)}</b></p></div></div>
        <p class="muted small">Мектеп</p><p style="margin-bottom:10px">${esc(ME.school || "—")}${ME.city ? ", " + esc(ME.city) : ""}</p>
        <p class="muted small">Телефон</p><p style="margin-bottom:10px">${esc(fmtPhone(ME.phone) || "—")}</p>
        <p class="muted small" style="margin-bottom:8px">Ашық пәндер</p><div class="row">${acc.length ? acc.map(p => `<span class="tag ${p.subject}">${esc(p.title)}</span>`).join("") : `<span class="muted">${ME.role === "admin" ? "Әкімші — барлығы ашық" : "жоқ"}</span>`}</div></div>
      <form class="card" style="padding:24px" id="pwF"><h3 style="font-size:20px;margin-bottom:14px">Құпиясөзді өзгерту</h3><div id="pwE"></div>
        <label class="field"><span>Қазіргі құпиясөз</span><input class="inp" type="password" id="pw0" autocomplete="current-password" required></label>
        <label class="field"><span>Жаңа құпиясөз</span><input class="inp" type="password" id="pw1" autocomplete="new-password" minlength="6" required><small>Кемінде 6 таңба</small></label>
        <button class="btn">Сақтау</button></form>
    </div>`;
  $("#pwF").onsubmit = async e => {
    e.preventDefault();
    try { await rpc("change_password", { p_token: S.token, p_old: $("#pw0").value, p_new: $("#pw1").value }); $("#pwE").innerHTML = `<div class="okbox" style="margin-bottom:12px">Құпиясөз өзгертілді.</div>`; e.target.reset(); }
    catch (er) { $("#pwE").innerHTML = `<div class="err">${esc(er.message)}</div>` }
  };
};

/* ================= ІСКЕ ҚОСУ ================= */
window.SL = { rpc, fileReq, downloadFile, toast, modal, confirmBox, esc, money, shell, go, pub, lib, me, ICON, SUBJ, SUBJ_SHORT, KIND, GRADES, ROUTES, $, $$, LS,
  get S() { return S }, get PUB() { return PUB }, get LIB() { return LIB }, set LIB(v) { LIB = v }, get ME() { return ME },
  fmtDate, fmtPhone, waLink, genPass, translit, copyText, initials, prodById, subjProducts, lessonNo, thumbPath, quote };
document.addEventListener("DOMContentLoaded", () => route());
if (document.readyState !== "loading") setTimeout(route, 0);
