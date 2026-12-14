/* Sabaq Lab — БЖБ / ТЖБ құрастырғыш: тізім, редактор, үлгілер банкі, Word экспорты, басып шығару */
"use strict";
(() => {
const { rpc, toast, modal, confirmBox, esc, shell, go, pub, lib, me, ICON, SUBJ, GRADES, ROUTES, $, $$ } = SL;
const LET = ["А", "Ә", "Б", "В", "Г", "Ғ", "Д", "Е"];
const TYPES = {
  info: { t: "Мәтін / ақпарат", d: "" },
  mc: { t: "Бір жауапты тест", d: "дұрыс жауапты таңдайды" },
  multi: { t: "Бірнеше жауапты тест", d: "дұрыс жауаптардың барлығын таңдайды" },
  tf: { t: "Дұрыс / бұрыс", d: "тұжырымдардың дұрыс не бұрыс екенін анықтайды" },
  match: { t: "Сәйкестендіру", d: "сәйкестікті дұрыс анықтайды" },
  order: { t: "Ретін табу", d: "дұрыс ретін анықтайды" },
  fill: { t: "Бос орынды толтыру", d: "бос орындарды дұрыс толтырады" },
  short: { t: "Қысқа жауап", d: "сұраққа дұрыс жауап береді" },
  open: { t: "Ашық сұрақ / жазылым", d: "" },
};
const blank = t => ({
  info: { t, q: "Мәтінді оқы.", x: "" },
  mc: { t, p: 1, q: "", o: ["", "", "", ""], c: 0 },
  multi: { t, p: 2, q: "", o: ["", "", "", ""], c: [] },
  tf: { t, p: 2, q: "Тұжырымдардың дұрыс не бұрыс екенін анықта.", s: [{ x: "", v: true }, { x: "", v: false }] },
  match: { t, p: 3, q: "Сәйкестендір.", l: ["", "", ""], r: ["", "", ""] },
  order: { t, p: 2, q: "Дұрыс ретке келтір.", o: ["", "", ""] },
  fill: { t, p: 2, q: "Бос орынды толтыр.", g: "" },
  short: { t, p: 1, q: "", a: [""] },
  open: { t, p: 3, q: "", d: "" },
}[t]);
const pts = it => it.t === "info" ? 0 : (+it.p || 0);
const total = D => D.items.reduce((a, it) => a + pts(it), 0);

/* ---------- тұрақты араластыру (оқушы нұсқасы үшін) ---------- */
function seeded(n, seed) {
  const a = [...Array(n).keys()]; let s = seed * 9301 + 49297;
  for (let i = n - 1; i > 0; i--) { s = (s * 9301 + 49297) % 233280; const j = Math.floor(s / 233280 * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  if (n > 1 && a.every((x, i) => x === i)) a.push(a.shift());
  return a;
}
// match: оң жақ бағанның көрінетін реті және кілті; order: көрінетін реті
function matchView(it, k) { const perm = seeded(it.r.length, k + 7); return { right: perm.map(i => it.r[i]), key: it.l.map((_, i) => perm.indexOf(i)) }; }
function orderView(it, k) { const perm = seeded(it.o.length, k + 3); return { shown: perm.map(i => it.o[i]), key: it.o.map((_, i) => perm.indexOf(i)) }; }

/* ---------- дескрипторлар ---------- */
function descRows(it) {
  if (it.t === "info") return [];
  if (it.t === "open") {
    const parts = String(it.d || "").split(/;|\n/).map(s => s.trim()).filter(Boolean);
    if (parts.length) return parts.map(s => { const m = s.match(/^(.*?)[\s–—-]+(\d+)\s*(балл)?$/); return m ? { d: m[1].trim(), p: +m[2] } : { d: s, p: "" } });
    return [{ d: "тапсырманы толық орындайды", p: pts(it) }];
  }
  if (it.d) return [{ d: it.d, p: pts(it) }];
  if (it.t === "tf" && it.s.length) { const per = pts(it) / it.s.length; return [{ d: TYPES.tf.d, p: pts(it) }].map(r => ({ ...r, d: r.d + (Number.isInteger(per) && per ? ` (әр тұжырым – ${per})` : "") })); }
  return [{ d: TYPES[it.t].d, p: pts(it) }];
}
function answerText(it, k) {
  switch (it.t) {
    case "mc": return LET[it.c] + ") " + (it.o[it.c] || "");
    case "multi": return (it.c || []).sort().map(i => LET[i] + ") " + it.o[i]).join("; ");
    case "tf": return it.s.map((s, i) => `${i + 1} – ${s.v ? "Д" : "Б"}`).join(", ");
    case "match": { const v = matchView(it, k); return it.l.map((_, i) => `${i + 1} – ${LET[v.key[i]]}`).join(", "); }
    case "order": { const v = orderView(it, k); return v.key.map(i => LET[i]).join(", "); }
    case "fill": return (String(it.g || "").match(/\[([^\]]+)\]/g) || []).map(x => x.slice(1, -1)).join("; ");
    case "short": return (it.a || []).filter(Boolean).join(" / ");
    case "open": return "Жауап дескриптор бойынша бағаланады";
    default: return "";
  }
}

/* ================= ТІЗІМ ================= */
let BJB_F = { g: 0, s: "" };
ROUTES["bjb"] = async (main, rest) => {
  if (rest[0] === "new") return editor(main, null);
  if (rest[0] === "bank" && rest[1]) return editor(main, { bank: +rest[1] });
  if (rest[0] === "tpl" && rest[1]) return editor(main, { tpl: +rest[1] });
  if (rest[0]) return editor(main, { id: +rest[0] });
  const c = shell(main, "bjb");
  await Promise.all([pub(), lib(), me()]);
  const R = await rpc("bjb_list", { p_token: SL.S.token });
  const adm = SL.S.role === "admin";
  const flt = a => a.filter(x => (!BJB_F.g || x.g === BJB_F.g) && (!BJB_F.s || x.s === BJB_F.s));
  const card = (x, bank) => `<div class="lrow ${x.s} bjb"><div class="lnum">${x.kind === "ТЖБ" ? "ТЖБ" : "БЖБ"}</div>
    <div><div class="ltit" data-${bank ? "tpl" : "ed"}="${x.id}" role="button" tabindex="0">${esc(x.title || "Атаусыз")}</div>
      <div class="lmeta"><span class="tag ${x.s}">${x.g}-сынып · ${SUBJ[x.s]}</span><span class="tag">${x.q}-тоқсан</span>${x.no ? `<span class="tag">№${x.no}</span>` : ""}<span class="tag">${x.n} тапсырма</span>${bank ? `<span class="tag gold">Үлгі</span>` : `<span class="tag">${SL.fmtDate(x.updated)}</span>`}</div></div>
    <div class="lact">${bank ? `<button class="btn sm" data-tpl="${x.id}">${ICON.plus} Осыдан бастау</button>${adm ? `<button class="btn light sm" data-bank="${x.id}">Өңдеу</button>` : ""}`
      : `<button class="btn sm" data-ed="${x.id}">Ашу</button><button class="btn light sm" data-del="${x.id}" title="Өшіру">${ICON.x}</button>`}</div></div>`;
  const draw = () => {
    const mine = flt(R.mine), bank = flt(R.bank);
    $("#bjbBody").innerHTML = `<div class="sec-h"><h3>Менің жұмыстарым (${mine.length})</h3></div>
      ${mine.length ? `<div class="ls">${mine.map(x => card(x, false)).join("")}</div>` : `<div class="empty" style="padding:28px"><p>Әзірге жұмыс жоқ. Үлгіден бастаңыз немесе жаңасын құрастырыңыз.</p></div>`}
      <div class="sec-h"><h3>Дайын үлгілер банкі (${bank.length})</h3></div>
      ${bank.length ? `<div class="ls">${bank.map(x => card(x, true)).join("")}</div>` : `<div class="empty" style="padding:28px"><p>Сіздің пәндеріңізге үлгілер әлі қосылмаған.</p></div>`}`;
    $$("[data-ed]", c).forEach(b => b.onclick = () => go("bjb/" + b.dataset.ed));
    $$("[data-tpl]", c).forEach(b => b.onclick = () => go("bjb/tpl/" + b.dataset.tpl));
    $$("[data-bank]", c).forEach(b => b.onclick = () => go("bjb/bank/" + b.dataset.bank));
    $$("[data-del]", c).forEach(b => b.onclick = async () => {
      if (!await confirmBox("Бұл жұмысты өшіресіз бе?", "Өшіру", true)) return;
      await rpc("bjb_delete", { p_token: SL.S.token, p_id: +b.dataset.del }); R.mine = R.mine.filter(x => x.id != b.dataset.del); draw(); toast("Өшірілді");
    });
  };
  const gs = [...new Set([...R.mine, ...R.bank].map(x => x.g))].sort();
  c.innerHTML = `<div class="page-h"><div><h1>БЖБ / ТЖБ құрастырғыш</h1><p>Бөлім бойынша жиынтық бағалау: тапсырма, балл, дескриптор және жауап кілті. Дайын жұмысты Word-қа шығарып, оқушыларға таратасыз.</p></div><span class="sp"></span>
      <button class="btn gold" data-go="bjb/new">${ICON.plus} Жаңа жұмыс</button>${adm ? `<button class="btn light" id="newBank">${ICON.plus} Банкке үлгі қосу</button>` : ""}</div>
    <div class="toolbar"><div class="seg" id="fG"><button aria-pressed="${!BJB_F.g}" data-g="0">Барлық сынып</button>${gs.map(g => `<button aria-pressed="${BJB_F.g === g}" data-g="${g}">${g}-сынып</button>`).join("")}</div>
      <div class="seg" id="fS"><button aria-pressed="${!BJB_F.s}" data-s="">Екі пән</button><button aria-pressed="${BJB_F.s === "kt"}" data-s="kt">Тіл</button><button aria-pressed="${BJB_F.s === "ad"}" data-s="ad">Әдебиет</button></div></div>
    <div id="bjbBody"></div>`;
  $$("#fG button", c).forEach(b => b.onclick = () => { BJB_F.g = +b.dataset.g; $$("#fG button", c).forEach(x => x.setAttribute("aria-pressed", x === b)); draw() });
  $$("#fS button", c).forEach(b => b.onclick = () => { BJB_F.s = b.dataset.s; $$("#fS button", c).forEach(x => x.setAttribute("aria-pressed", x === b)); draw() });
  if (adm) $("#newBank").onclick = () => editor(main, { newBank: true });
  draw();
};

/* ================= РЕДАКТОР ================= */
let DOC = null, DIRTY = false;
addEventListener("beforeunload", e => { if (DIRTY && /^#bjb\//.test(location.hash)) { e.preventDefault(); e.returnValue = ""; } });
async function editor(main, src) {
  const c = shell(main, "bjb");
  await Promise.all([pub(), lib(), me()]);
  const adm = SL.S.role === "admin";
  const own = SL.subjProducts().filter(p => adm || (SL.ME.access || []).includes(p.id));
  if (!own.length) { c.innerHTML = `<div class="empty"><h3>Алдымен пән сатып алыңыз</h3><p>БЖБ құрастырғыш сатып алған пәндеріңізге ашылады.</p><button class="btn gold" data-go="shop">Пән таңдау</button></div>`; return; }
  let bankMode = false;
  if (src && src.id) { const r = await rpc("bjb_get", { p_token: SL.S.token, p_id: src.id }); DOC = norm(r); }
  else if (src && src.bank) { const r = await rpc("bjb_get", { p_token: SL.S.token, p_id: src.bank, p_bank: true }); DOC = norm(r); bankMode = true; }
  else if (src && src.tpl) { const r = await rpc("bjb_get", { p_token: SL.S.token, p_id: src.tpl, p_bank: true }); DOC = norm(r); DOC.id = null; DIRTY = true; }
  else { const p = own[0]; DOC = { id: null, grade: p.grade, subject: p.subject, quarter: 3, kind: "БЖБ", no: 1, title: "", section: "", minutes: 20, items: [], meta: { goals: "", crit: "", level: "Білу және түсіну, қолдану" } }; bankMode = !!(src && src.newBank); DIRTY = false; }
  if (src && src.newBank) bankMode = true;
  if (!src || src.id || src.bank) DIRTY = false;
  render();

  function norm(r) { return { id: r.id, grade: r.grade, subject: r.subject, quarter: r.quarter, kind: r.kind, no: r.no || "", title: r.title || "", section: r.section || "", minutes: r.minutes || 20, items: r.items || [], meta: Object.assign({ goals: "", crit: "", level: "" }, r.meta || {}) }; }
  function mark() { DIRTY = true; const s = $("#saveState"); if (s) s.textContent = "Сақталмаған өзгеріс бар"; }

  function render() {
    const secs = [...new Set(SL.LIB.lessons.filter(l => l.g === DOC.grade && l.s === DOC.subject && l.q === DOC.quarter && l.sec).map(l => l.sec))];
    c.innerHTML = `<div class="page-h"><div><button class="btn ghost sm" data-go="bjb">${ICON.left} Тізімге</button>
        <h1 style="margin-top:12px">${bankMode ? "Банк үлгісі" : DOC.id ? "Жұмысты өңдеу" : "Жаңа жұмыс"}</h1><p id="saveState">${DIRTY ? "Сақталмаған өзгеріс бар" : DOC.id ? "Сақталған" : ""}</p></div><span class="sp"></span>
      <div class="row"><button class="btn light" id="bPrev">Алдын ала қарау</button>
        <button class="btn light" id="bWordS">${ICON.dl} Оқушыға (Word)</button><button class="btn light" id="bWordT">${ICON.doc} Мұғалімге (Word)</button>
        <button class="btn gold" id="bSave">${bankMode ? "Банкке сақтау" : "Сақтау"}</button></div></div>
    <div class="bjb-g">
      <aside class="card bjb-meta">
        <div class="bjb-total"><span id="tot">${total(DOC)}</span><small>балл · ${DOC.items.filter(i => i.t !== "info").length} тапсырма</small></div>
        <hr style="border:0;border-top:1px solid var(--line);margin:16px 0">
        <div class="grid2" style="gap:10px"><label class="field"><span>Түрі</span><select class="inp sm" data-f="kind"><option ${DOC.kind === "БЖБ" ? "selected" : ""}>БЖБ</option><option ${DOC.kind === "ТЖБ" ? "selected" : ""}>ТЖБ</option></select></label>
          <label class="field"><span>Нөмірі</span><input class="inp sm" type="number" min="1" max="9" data-f="no" value="${esc(DOC.no)}"></label></div>
        <label class="field"><span>Сынып және пән</span><select class="inp sm" id="gs">${own.map(p => `<option value="${p.grade}|${p.subject}" ${p.grade === DOC.grade && p.subject === DOC.subject ? "selected" : ""}>${p.grade}-сынып · ${SUBJ[p.subject]}</option>`).join("")}</select></label>
        <div class="grid2" style="gap:10px"><label class="field"><span>Тоқсан</span><select class="inp sm" data-f="quarter">${[1, 2, 3, 4].map(q => `<option value="${q}" ${q === DOC.quarter ? "selected" : ""}>${q}-тоқсан</option>`).join("")}</select></label>
          <label class="field"><span>Уақыты, мин</span><input class="inp sm" type="number" min="5" max="90" data-f="minutes" value="${esc(DOC.minutes)}"></label></div>
        <label class="field"><span>Атауы</span><input class="inp sm" data-f="title" value="${esc(DOC.title)}" placeholder="Мысалы: «Қиял әлемі» бөлімі бойынша"></label>
        <label class="field"><span>Бөлім</span><input class="inp sm" data-f="section" list="secList" value="${esc(DOC.section)}" placeholder="Бөлімді таңдаңыз немесе жазыңыз"><datalist id="secList">${secs.map(s => `<option value="${esc(s)}">`).join("")}</datalist></label>
        <label class="field"><span>Оқу мақсаттары</span><textarea class="inp sm" data-m="goals" rows="3" placeholder="5.1.1.1 – ...">${esc(DOC.meta.goals)}</textarea></label>
        <label class="field"><span>Бағалау критерийлері</span><textarea class="inp sm" data-m="crit" rows="3" placeholder="Білім алушы ...">${esc(DOC.meta.crit)}</textarea></label>
        <label class="field"><span>Ойлау дағдыларының деңгейі</span><input class="inp sm" data-m="level" value="${esc(DOC.meta.level)}"></label>
      </aside>
      <div><div id="tasks"></div>
        <div class="add-menu"><b style="width:100%;font-size:14px;color:var(--ink2)">Тапсырма қосу:</b>${Object.entries(TYPES).map(([k, v]) => `<button class="btn light sm" data-add="${k}">${ICON.plus} ${v.t}</button>`).join("")}
          <button class="btn ghost sm" id="bPaste">Мәтіннен жылдам енгізу</button></div></div>
    </div>`;
    // мета өрістер
    $$("[data-f]", c).forEach(i => i.oninput = () => { const f = i.dataset.f; DOC[f] = ["no", "quarter", "minutes"].includes(f) ? (i.value === "" ? "" : +i.value) : i.value; mark(); if (f === "quarter") render(); });
    $$("[data-m]", c).forEach(i => i.oninput = () => { DOC.meta[i.dataset.m] = i.value; mark(); });
    $("#gs", c).onchange = e => { const [g, s] = e.target.value.split("|"); DOC.grade = +g; DOC.subject = s; mark(); render(); };
    $$("[data-add]", c).forEach(b => b.onclick = () => { DOC.items.push(blank(b.dataset.add)); mark(); drawTasks(); const t = $$(".task", c).pop(); if (t) { const f = $("[data-k=q]", t); f && f.focus({ preventScroll: true }); t.scrollIntoView({ behavior: "smooth", block: "center" }); } });
    $("#bPaste", c).onclick = pasteModal;
    $("#bSave", c).onclick = save;
    $("#bPrev", c).onclick = preview;
    $("#bWordS", c).onclick = () => exportWord(false);
    $("#bWordT", c).onclick = () => exportWord(true);
    drawTasks();
  }
  function upTot() { $("#tot").textContent = total(DOC); }

  function drawTasks() {
    let k = 0;
    $("#tasks").innerHTML = DOC.items.map((it, i) => {
      const no = it.t === "info" ? "i" : ++k;
      return `<div class="task ${it.t === "info" ? "info" : ""}" data-i="${i}">
        <div class="task-h"><span class="no">${no}</span><span class="ty">${TYPES[it.t].t}</span><span class="sp"></span>
          ${it.t !== "info" ? `<label class="pts">Балл <input class="inp sm" type="number" min="0" max="20" data-k="p" value="${esc(it.p)}"></label>` : ""}
          <button class="icon-btn" data-mv="-1" title="Жоғары" aria-label="Жоғары">${ICON.left.replace("m15 5-7 7 7 7", "m5 15 7-7 7 7")}</button>
          <button class="icon-btn" data-mv="1" title="Төмен" aria-label="Төмен">${ICON.left.replace("m15 5-7 7 7 7", "m5 9 7 7 7-7")}</button>
          <button class="icon-btn" data-dup title="Көшірме" aria-label="Көшірме">${ICON.copy}</button>
          <button class="icon-btn" data-rm title="Өшіру" aria-label="Өшіру" style="color:var(--bad)">${ICON.x}</button></div>
        ${body(it, i)}
        ${it.t !== "info" && it.t !== "open" ? `<details style="margin-top:10px"><summary class="muted small" style="cursor:pointer">Дескриптор (міндетті емес): ${esc(it.d || TYPES[it.t].d)}</summary><input class="inp sm" style="margin-top:8px" data-k="d" value="${esc(it.d || "")}" placeholder="${esc(TYPES[it.t].d)}"></details>` : ""}
      </div>`;
    }).join("") || `<div class="empty" style="margin-bottom:12px"><h3>Тапсырма әлі жоқ</h3><p>Төмендегі батырмалармен тапсырма қосыңыз немесе Word-тағы сұрақтарды «Мәтіннен жылдам енгізу» арқылы көшіріп қойыңыз.</p></div>`;
    bindTasks(); upTot();
  }
  function body(it, i) {
    const q = `<textarea class="inp sm" rows="2" data-k="q" placeholder="Тапсырманың шарты">${esc(it.q)}</textarea>`;
    const opts = (arr, key, mark) => arr.map((o, j) => `<div class="opt"><button class="mark" type="button" ${mark ? `data-mark="${j}" aria-pressed="${mark(j)}"` : "disabled"}>${LET[j]}</button>
      <input class="inp sm" data-arr="${key}" data-j="${j}" value="${esc(o)}" placeholder="${key === "r" ? "Оң жақ" : key === "l" ? "Сол жақ" : "Нұсқа"}"><button class="icon-btn" data-rmo="${key}" data-j="${j}" aria-label="Өшіру">${ICON.x}</button></div>`).join("") +
      (arr.length < 8 ? `<button class="btn ghost xs" data-addo="${key}">${ICON.plus} Қосу</button>` : "");
    switch (it.t) {
      case "info": return `<input class="inp sm" data-k="q" value="${esc(it.q)}" placeholder="Тақырыбы"><textarea class="inp sm" style="margin-top:8px" rows="6" data-k="x" placeholder="Мәтін">${esc(it.x)}</textarea>`;
      case "mc": return q + `<p class="muted small" style="margin:10px 0 4px">Дұрыс жауаптың әрпін басыңыз:</p>` + opts(it.o, "o", j => it.c === j);
      case "multi": return q + `<p class="muted small" style="margin:10px 0 4px">Дұрыс жауаптардың бәрін белгілеңіз:</p>` + opts(it.o, "o", j => (it.c || []).includes(j));
      case "tf": return q + `<div style="margin-top:10px">${it.s.map((s, j) => `<div class="opt"><button class="mark" type="button" data-tf="${j}" aria-pressed="${s.v}" style="width:auto;padding:0 10px">${s.v ? "Дұрыс" : "Бұрыс"}</button><input class="inp sm" data-tfx="${j}" value="${esc(s.x)}" placeholder="Тұжырым"><button class="icon-btn" data-rmtf="${j}" aria-label="Өшіру">${ICON.x}</button></div>`).join("")}<button class="btn ghost xs" data-addtf>${ICON.plus} Тұжырым қосу</button></div>`;
      case "match": return q + `<p class="muted small" style="margin:10px 0 4px">Әр жолда дұрыс жұпты жазыңыз. Оқушы нұсқасында оң жақ баған өзі араласады. Оң жаққа артық нұсқа да қосуға болады.</p><div class="pairs"><div>${opts(it.l, "l")}</div><div>${opts(it.r, "r")}</div></div>`;
      case "order": return q + `<p class="muted small" style="margin:10px 0 4px">Дұрыс ретімен жазыңыз. Оқушы нұсқасында өзі араласады.</p>` + opts(it.o, "o");
      case "fill": return q + `<textarea class="inp sm" style="margin-top:8px" rows="4" data-k="g" placeholder="Мәтін. Жауапты тік жақшаға алыңыз: Жұрнақ арқылы жасалған сөз [туынды] сөз деп аталады.">${esc(it.g)}</textarea>`;
      case "short": return q + `<input class="inp sm" style="margin-top:8px" data-ans value="${esc((it.a || []).join("; "))}" placeholder="Дұрыс жауап (бірнеше нұсқа болса, «;» арқылы)">`;
      case "open": return q + `<textarea class="inp sm" style="margin-top:8px" rows="3" data-k="d" placeholder="Дескрипторлар: Тақырыпқа сай 5 сөйлем жазады – 1; синонимді қолданады – 1; ...">${esc(it.d)}</textarea>`;
    }
  }
  function bindTasks() {
    $$(".task", c).forEach(el => {
      const i = +el.dataset.i, it = DOC.items[i];
      const re = () => { mark(); drawTasks(); };
      $$("[data-k]", el).forEach(f => f.oninput = () => { const k = f.dataset.k; it[k] = k === "p" ? (f.value === "" ? "" : +f.value) : f.value; mark(); if (k === "p") upTot(); });
      $$("[data-arr]", el).forEach(f => f.oninput = () => { it[f.dataset.arr][+f.dataset.j] = f.value; mark(); });
      $$("[data-mark]", el).forEach(b => b.onclick = () => { const j = +b.dataset.mark; if (it.t === "mc") it.c = j; else { const s = new Set(it.c || []); s.has(j) ? s.delete(j) : s.add(j); it.c = [...s].sort(); } re(); });
      $$("[data-addo]", el).forEach(b => b.onclick = () => { it[b.dataset.addo].push(""); re(); });
      $$("[data-rmo]", el).forEach(b => b.onclick = () => { const a = it[b.dataset.rmo], j = +b.dataset.j; if (a.length <= 2) return toast("Кемінде екі нұсқа керек"); a.splice(j, 1);
        if (it.t === "mc" && b.dataset.rmo === "o") it.c = it.c === j ? 0 : it.c > j ? it.c - 1 : it.c;
        if (it.t === "multi") it.c = (it.c || []).filter(x => x !== j).map(x => x > j ? x - 1 : x); re(); });
      $$("[data-tf]", el).forEach(b => b.onclick = () => { it.s[+b.dataset.tf].v = !it.s[+b.dataset.tf].v; re(); });
      $$("[data-tfx]", el).forEach(f => f.oninput = () => { it.s[+f.dataset.tfx].x = f.value; mark(); });
      $$("[data-rmtf]", el).forEach(b => b.onclick = () => { if (it.s.length > 1) { it.s.splice(+b.dataset.rmtf, 1); re(); } });
      $$("[data-addtf]", el).forEach(b => b.onclick = () => { it.s.push({ x: "", v: true }); re(); });
      $$("[data-ans]", el).forEach(f => f.oninput = () => { it.a = f.value.split(";").map(s => s.trim()).filter(Boolean); mark(); });
      $("[data-rm]", el).onclick = async () => { if (await confirmBox("Тапсырманы өшіресіз бе?", "Өшіру", true)) { DOC.items.splice(i, 1); re(); } };
      $("[data-dup]", el).onclick = () => { DOC.items.splice(i + 1, 0, JSON.parse(JSON.stringify(it))); re(); };
      $$("[data-mv]", el).forEach(b => b.onclick = () => { const j = i + +b.dataset.mv; if (j < 0 || j >= DOC.items.length) return; [DOC.items[i], DOC.items[j]] = [DOC.items[j], DOC.items[i]]; re(); });
    });
  }

  function validate() {
    const bad = [];
    DOC.items.forEach((it, i) => {
      const n = i + 1;
      if (it.t !== "info" && !String(it.q || "").trim()) bad.push(`${n}-тапсырманың шарты бос`);
      if ((it.t === "mc" || it.t === "multi") && it.o.some(o => !o.trim())) bad.push(`${n}-тапсырмада бос нұсқа бар`);
      if (it.t === "multi" && !(it.c || []).length) bad.push(`${n}-тапсырмада дұрыс жауап белгіленбеген`);
      if (it.t === "fill" && !/\[[^\]]+\]/.test(it.g || "")) bad.push(`${n}-тапсырмада [жауап] белгіленбеген`);
    });
    return bad;
  }
  async function save() {
    const b = $("#bSave"); b.disabled = true;
    try {
      const doc = { ...DOC, id: DOC.id || "" };
      if (bankMode) {
        const id = await rpc("admin_bank_save", { p_token: SL.S.token, p_doc: doc }); DOC.id = id; DIRTY = false; toast("Банкке сақталды", "ok");
        history.replaceState(null, "", "#bjb/bank/" + id);
      } else {
        const r = await rpc("bjb_save", { p_token: SL.S.token, p_doc: doc }); const fresh = !DOC.id; DOC.id = r.id; DIRTY = false; toast("Сақталды", "ok");
        if (fresh) history.replaceState(null, "", "#bjb/" + r.id);
      }
      $("#saveState").textContent = "Сақталған";
    } catch (e) { toast(e.message, "bad") }
    b.disabled = false;
  }
  c.onkeydown = e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") { e.preventDefault(); save(); } };

  function pasteModal() {
    const m = modal(`<div class="mh"><div><h2>Мәтіннен жылдам енгізу</h2><p class="muted">Word-тағы сұрақтарды осы үлгімен көшіріп қойыңыз. Дұрыс жауаптың алдына * қойыңыз. Балды жақшаға жазыңыз.</p></div><button class="icon-btn" data-close>${ICON.x}</button></div>
      <pre style="background:#f6f4ee;border-radius:12px;padding:12px;font-size:13px;white-space:pre-wrap;margin:0 0 12px">1. Зат есімді тап. (1)\nА) жүгірді\n*Б) қиял\nВ) көгілдір\n\n2. «Қиял» сөзіне 3 сөйлем құра. (3)</pre>
      <textarea class="inp" rows="10" id="pTxt" placeholder="Сұрақтарды осында қойыңыз"></textarea>
      <div class="mf"><button class="btn ghost" data-close>Бас тарту</button><button class="btn" id="pGo">Қосу</button></div>`, { wide: true });
    $("#pGo", m.el).onclick = () => { const add = parseText($("#pTxt", m.el).value); if (!add.length) return toast("Сұрақ табылмады", "bad"); DOC.items.push(...add); mark(); drawTasks(); m.close(); toast(add.length + " тапсырма қосылды", "ok"); };
  }

  async function preview() {
    const m = modal(`<div class="mh"><div><h2>Алдын ала қарау</h2></div><div class="seg"><button aria-pressed="true" data-v="s">Оқушы</button><button aria-pressed="false" data-v="t">Мұғалім</button></div><button class="btn light sm" id="pvPrint">Басып шығару</button><button class="icon-btn" data-close>${ICON.x}</button></div><div id="pvBody"></div>`, { wide: true, nofocus: true });
    m.el.querySelector(".modal").style.maxWidth = "900px";
    const draw = t => { $("#pvBody", m.el).innerHTML = `<div class="doc-prev print-area">${docHTML(DOC, t)}</div>`; };
    $$("[data-v]", m.el).forEach(b => b.onclick = () => { $$("[data-v]", m.el).forEach(x => x.setAttribute("aria-pressed", x === b)); draw(b.dataset.v === "t") });
    $("#pvPrint", m.el).onclick = () => window.print();
    draw(false);
  }
  async function exportWord(teacher) {
    const bad = validate(); if (bad.length && !await confirmBox("Ескерту: " + bad.slice(0, 3).join("; ") + ". Соған қарамастан жүктейсіз бе?", "Иә, жүктеу")) return;
    try { await buildDocx(DOC, teacher); } catch (e) { console.error(e); toast("Word файлы жасалмады: " + e.message, "bad") }
  }
}

/* ---------- мәтінді талдау ---------- */
function parseText(txt) {
  const out = []; let cur = null;
  const flush = () => {
    if (!cur) return;
    if (cur.o.length >= 2) {
      const cs = cur.o.map((o, i) => o.star ? i : -1).filter(i => i >= 0);
      if (cs.length > 1) out.push({ t: "multi", p: cur.p || cs.length, q: cur.q, o: cur.o.map(o => o.x), c: cs });
      else out.push({ t: "mc", p: cur.p || 1, q: cur.q, o: cur.o.map(o => o.x), c: Math.max(0, cs[0] ?? 0) });
    } else out.push({ t: "open", p: cur.p || 2, q: cur.q, d: "" });
    cur = null;
  };
  for (let line of String(txt).split(/\r?\n/)) {
    line = line.trim(); if (!line) continue;
    let m;
    if ((m = line.match(/^(\d{1,2})[.)]\s*(.+)$/))) {
      flush(); let q = m[2], p = 0; const pm = q.match(/\((\d{1,2})\s*(балл|б)?\.?\)\s*$/i); if (pm) { p = +pm[1]; q = q.slice(0, pm.index).trim(); }
      cur = { q, p, o: [] };
    } else if (cur && (m = line.match(/^(\*?)\s*([A-EА-ЕӘҒa-eа-еәғ])[).]\s*(.+)$/))) {
      let x = m[3], star = !!m[1]; if (x.endsWith("*")) { star = true; x = x.slice(0, -1).trim(); }
      cur.o.push({ x, star });
    } else if (cur) { if (cur.o.length) cur.o[cur.o.length - 1].x += " " + line; else cur.q += " " + line; }
  }
  flush(); return out;
}

/* ---------- құжаттың HTML нұсқасы (алдын ала қарау, басып шығару) ---------- */
function head(D) {
  const S2 = { kt: "Қазақ тілі", ad: "Қазақ әдебиеті" }[D.subject];
  return { title: `${D.kind === "ТЖБ" ? "Тоқсандық жиынтық бағалау" : "Бөлім бойынша жиынтық бағалау"}${D.no ? " №" + D.no : ""}`, sub: `${S2} · ${D.grade}-сынып · ${D.quarter}-тоқсан` };
}
function docHTML(D, teacher) {
  const h = head(D); let k = 0, html = `<h2>${esc(h.title)}</h2><p style="text-align:center;margin:2px 0 10px">${esc(h.sub)}</p>`;
  const rowT = (a, b) => b ? `<tr><td style="width:32%"><b>${esc(a)}</b></td><td>${esc(b).replace(/\n/g, "<br>")}</td></tr>` : "";
  html += `<table>${rowT("Бөлім", D.section)}${rowT("Тақырып", D.title)}${rowT("Оқу мақсаттары", D.meta.goals)}${rowT("Бағалау критерийлері", D.meta.crit)}${rowT("Ойлау дағдыларының деңгейі", D.meta.level)}${rowT("Орындау уақыты", D.minutes ? D.minutes + " минут" : "")}</table>`;
  html += `<p style="margin:10px 0 14px">Білім алушының аты-жөні: ______________________________ Сыныбы: ______ Күні: __________</p>`;
  D.items.forEach((it, idx) => {
    if (it.t === "info") { html += `<p style="margin-top:12px"><b>${esc(it.q)}</b></p><table><tr><td>${esc(it.x).replace(/\n/g, "<br>")}</td></tr></table>`; return; }
    k++; const key = teacher ? `<p style="color:#0a6b2e;margin:4px 0"><i>Жауабы: ${esc(answerText(it, idx))}</i></p>` : "";
    html += `<p style="margin-top:14px"><b>${k}-тапсырма.</b> ${esc(it.q)} <i>(${pts(it)} балл)</i></p>`;
    if (it.t === "mc" || it.t === "multi") html += it.o.map((o, j) => `<p style="margin:2px 0 2px 18px">${LET[j]}) ${esc(o)}</p>`).join("");
    if (it.t === "tf") html += `<table><tr><th>№</th><th>Тұжырым</th><th>Дұрыс</th><th>Бұрыс</th></tr>${it.s.map((s, j) => `<tr><td>${j + 1}</td><td>${esc(s.x)}</td><td></td><td></td></tr>`).join("")}</table>`;
    if (it.t === "match") { const v = matchView(it, idx); const n = Math.max(it.l.length, v.right.length); html += `<table>${[...Array(n)].map((_, j) => `<tr><td>${it.l[j] != null ? (j + 1) + ". " + esc(it.l[j]) : ""}</td><td>${v.right[j] != null ? LET[j] + ") " + esc(v.right[j]) : ""}</td></tr>`).join("")}</table><p>Жауабы: ${it.l.map((_, j) => (j + 1) + " – ___").join(", ")}</p>`; }
    if (it.t === "order") { const v = orderView(it, idx); html += v.shown.map((o, j) => `<p style="margin:2px 0 2px 18px">${LET[j]}) ${esc(o)}</p>`).join("") + `<p>Дұрыс реті: ${v.shown.map(() => "___").join("  ")}</p>`; }
    if (it.t === "fill") html += `<p style="margin-left:18px">${esc(it.g).replace(/\[[^\]]+\]/g, "______________")}</p>`;
    if (it.t === "short") html += `<p style="margin-left:18px">Жауабы: ______________________________________</p>`;
    if (it.t === "open") html += `<p style="margin-left:18px;line-height:2">${"_".repeat(70)}<br>${"_".repeat(70)}<br>${"_".repeat(70)}<br>${"_".repeat(70)}</p>`;
    html += key;
  });
  html += `<p style="margin-top:20px"><b>Дескрипторлар және балл қою кестесі</b></p><table><tr><th>Тапсырма</th><th>Дескриптор. Білім алушы</th><th>Балл</th></tr>`;
  k = 0; D.items.forEach(it => { if (it.t === "info") return; k++; const rows = descRows(it); rows.forEach((r, j) => html += `<tr>${j === 0 ? `<td rowspan="${rows.length}">${k}</td>` : ""}<td>${esc(r.d)}</td><td style="text-align:center">${r.p}</td></tr>`); });
  html += `<tr><td colspan="2" style="text-align:right"><b>Жалпы балл</b></td><td style="text-align:center"><b>${total(D)}</b></td></tr></table>`;
  return html;
}

/* ---------- Word (.docx) ---------- */
let docxP = null;
function loadDocx() { if (window.docx) return Promise.resolve(window.docx); if (!docxP) docxP = new Promise((res, rej) => { const s = document.createElement("script"); s.src = "vendor/docx.js"; s.onload = () => res(window.docx); s.onerror = () => rej(new Error("docx кітапханасы жүктелмеді")); document.head.appendChild(s); }); return docxP; }
async function buildDocx(D, teacher) {
  toast("Word файлы дайындалып жатыр…");
  const X = await loadDocx();
  const { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, AlignmentType, BorderStyle, ShadingType } = X;
  const FONT = "Times New Roman", W = 9638; // A4, 2 см жиек
  const P = (runs, o = {}) => new Paragraph({ spacing: { after: o.after ?? 60, before: o.before ?? 0, line: 276 }, alignment: o.align, keepNext: o.keep, indent: o.indent ? { left: o.indent } : undefined, children: (Array.isArray(runs) ? runs : [runs]).map(r => typeof r === "string" ? new TextRun({ text: r, font: FONT, size: 24 }) : r) });
  const R = (text, o = {}) => new TextRun({ text, font: FONT, size: o.size || 24, bold: o.b, italics: o.i, color: o.color });
  const bd = { style: BorderStyle.SINGLE, size: 4, color: "000000" };
  const borders = { top: bd, bottom: bd, left: bd, right: bd, insideHorizontal: bd, insideVertical: bd };
  const cell = (content, w, o = {}) => new TableCell({ width: { size: w, type: WidthType.DXA }, rowSpan: o.rowSpan, columnSpan: o.span, shading: o.shade ? { type: ShadingType.CLEAR, fill: "EDEDED", color: "auto" } : undefined,
    margins: { top: 60, bottom: 60, left: 100, right: 100 }, children: (Array.isArray(content) ? content : [content]).map(x => x instanceof Paragraph ? x : P(typeof x === "string" ? R(x, { b: o.b }) : x, { after: 0, align: o.align })) });
  const table = (cols, rows) => new Table({ width: { size: W, type: WidthType.DXA }, columnWidths: cols, borders, rows: rows.map(r => new TableRow({ children: r })) });
  const lines = s => String(s || "").split("\n").map(t => P(t, { after: 0 }));
  const h = head(D), body = [];
  body.push(P(R(h.title, { b: true, size: 28 }), { align: AlignmentType.CENTER, after: 40 }));
  body.push(P(R(h.sub, { size: 24 }), { align: AlignmentType.CENTER, after: 160 }));
  const meta = [["Бөлім", D.section], ["Тақырып", D.title], ["Оқу мақсаттары", D.meta.goals], ["Бағалау критерийлері", D.meta.crit], ["Ойлау дағдыларының деңгейі", D.meta.level], ["Орындау уақыты", D.minutes ? D.minutes + " минут" : ""]].filter(x => x[1]);
  if (meta.length) body.push(table([3000, W - 3000], meta.map(([a, b]) => [cell(R(a, { b: true }), 3000, { shade: true }), cell(lines(b), W - 3000)])));
  body.push(P("Білім алушының аты-жөні: ____________________________  Сыныбы: _____  Күні: _________", { before: 160, after: 160 }));
  let k = 0;
  D.items.forEach((it, idx) => {
    if (it.t === "info") {
      body.push(P(R(it.q || "", { b: true }), { before: 160 }));
      body.push(table([W], [[cell(lines(it.x), W)]]));
      return;
    }
    k++;
    body.push(P([R(`${k}-тапсырма. `, { b: true }), R(it.q || ""), R(`  (${pts(it)} балл)`, { i: true })], { before: 200 }));
    if (it.t === "mc" || it.t === "multi") it.o.forEach((o, j) => body.push(P(`${LET[j]}) ${o}`, { indent: 360, after: 20 })));
    if (it.t === "tf") body.push(table([600, W - 2600, 1000, 1000], [[cell("№", 600, { b: true, shade: true }), cell("Тұжырым", W - 2600, { b: true, shade: true }), cell("Дұрыс", 1000, { b: true, shade: true, align: AlignmentType.CENTER }), cell("Бұрыс", 1000, { b: true, shade: true, align: AlignmentType.CENTER })],
      ...it.s.map((s, j) => [cell(String(j + 1), 600), cell(s.x, W - 2600), cell("", 1000), cell("", 1000)])]));
    if (it.t === "match") {
      const v = matchView(it, idx), n = Math.max(it.l.length, v.right.length), hw = W / 2;
      body.push(table([hw, hw], [...Array(n)].map((_, j) => [cell(it.l[j] != null ? `${j + 1}. ${it.l[j]}` : "", hw), cell(v.right[j] != null ? `${LET[j]}) ${v.right[j]}` : "", hw)])));
      body.push(P("Жауабы: " + it.l.map((_, j) => `${j + 1} – ___`).join(",  "), { before: 80 }));
    }
    if (it.t === "order") { const v = orderView(it, idx); v.shown.forEach((o, j) => body.push(P(`${LET[j]}) ${o}`, { indent: 360, after: 20 }))); body.push(P("Дұрыс реті: " + v.shown.map(() => "____").join("   "), { before: 80 })); }
    if (it.t === "fill") body.push(P(String(it.g || "").replace(/\[[^\]]+\]/g, "______________"), { indent: 360 }));
    if (it.t === "short") body.push(P("Жауабы: ________________________________________________", { indent: 360, before: 60 }));
    if (it.t === "open") for (let j = 0; j < 5; j++) body.push(P("_".repeat(78), { after: 120 }));
    if (teacher) body.push(P(R("Жауабы: " + answerText(it, idx), { i: true, color: "0A6B2E" }), { before: 40 }));
  });
  // дескрипторлар кестесі
  body.push(P(R("Дескрипторлар және балл қою кестесі", { b: true }), { before: 300, after: 100, keep: true }));
  const rows = [[cell("Тапсырма", 1500, { b: true, shade: true, align: AlignmentType.CENTER }), cell("Дескриптор. Білім алушы", W - 2600, { b: true, shade: true }), cell("Балл", 1100, { b: true, shade: true, align: AlignmentType.CENTER })]];
  k = 0;
  D.items.forEach(it => {
    if (it.t === "info") return; k++;
    const dr = descRows(it);
    dr.forEach((r, j) => rows.push([...(j === 0 ? [cell(String(k), 1500, { rowSpan: dr.length, align: AlignmentType.CENTER })] : []), cell(r.d, W - 2600), cell(String(r.p), 1100, { align: AlignmentType.CENTER })]));
  });
  rows.push([cell(R("Жалпы балл", { b: true }), W - 1100, { span: 2, align: AlignmentType.RIGHT }), cell(R(String(total(D)), { b: true }), 1100, { align: AlignmentType.CENTER })]);
  body.push(table([1500, W - 2600, 1100], rows));
  const doc = new Document({ creator: "Sabaq Lab", title: h.title, styles: { default: { document: { run: { font: FONT, size: 24 } } } },
    sections: [{ properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1134, bottom: 1134, left: 1134, right: 1134 } } }, children: body }] });
  const blob = await Packer.toBlob(doc);
  const nm = `${D.kind}${D.no ? "_№" + D.no : ""}_${D.grade}-сынып_${SL.SUBJ_SHORT[D.subject]}_${D.quarter}т${teacher ? "_мұғалім" : ""}.docx`;
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = nm; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  toast("Жүктелді: " + nm, "ok");
}

SL.BJB = { parseText, docHTML, buildDocx, descRows, answerText, TYPES };
})();
