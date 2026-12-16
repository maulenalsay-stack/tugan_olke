// Ертең (бұрынғы Sabaq Lab): толық тексеру (Playwright). node e2e.js http://localhost:8790 OUTDIR
const { chromium } = require('playwright');
const fs = require('fs');
const [BASE, OUT] = [process.argv[2] || 'http://localhost:8790', process.argv[3] || '/tmp/sl-e2e'];
fs.mkdirSync(OUT, { recursive: true });
const errs = [];
const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) errs.push(m); };
(async () => {
  const b = await chromium.launch();
  const mk = async (opts) => { const ctx = await b.newContext({ acceptDownloads: true, ...opts }); const p = await ctx.newPage();
    p.on('pageerror', e => errs.push('pageerror: ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/fonts\.g|favicon|ERR_NAME|net::/.test(m.text())) errs.push('console: ' + m.text()) }); return p; };
  const hscroll = p => p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  // 1. басты бет
  let p = await mk({ viewport: { width: 1440, height: 900 } });
  await p.goto(BASE + '/'); await p.waitForSelector('.hero h1');
  await p.screenshot({ path: OUT + '/01-landing-desktop.png' });
  await p.screenshot({ path: OUT + '/02-landing-full.png', fullPage: true });
  ok(await hscroll(p) <= 0, 'компьютерде көлденең айналдыру жоқ');
  ok((await p.$$('#gCards .subj')).length === 2, 'каталог: 2 пән карточкасы');
  ok(/86/.test(await p.textContent('.hero-stats')), 'hero: 86 сабақ көрсетілді');
  // сатып алу
  await p.click('#pickBox input[value="g5-kt"]', { force: true }); await p.click('#pickBox input[value="g5-ad"]', { force: true });
  ok(/5 000/.test(await p.textContent('#cartBox')), 'себет: 5-сыныптың 2 пәні = 5 000 ₸ (жиынтық)');
  await p.click('#pkAll', { force: true });
  ok(/20 000/.test(await p.textContent('#cartBox')), 'себет: толық пакет = 20 000 ₸');
  await p.click('#pkAll', { force: true }); await p.click('#pickBox input[value="g5-kt"]', { force: true }); await p.click('#pickBox input[value="g7-ad"]', { force: true });
  await p.click('#ctGo'); await p.fill('#bName', 'Сынақ Мұғалім'); await p.fill('#bPhone', '8701' + String(Date.now()).slice(-7)); await p.fill('#bSchool', '№1 мектеп');
  await p.click('#bGo'); await p.waitForSelector('.modal .kaspi, .modal .okbox');
  await p.screenshot({ path: OUT + '/03-pay-modal.png' });
  ok(/Өтінім №\d+/.test(await p.textContent('.modal')), 'өтінім қабылданды');
  await p.keyboard.press('Escape'); await p.evaluate(() => document.querySelectorAll('.modal-bg').forEach(x => x.remove()));
  // тегін сабақ
  await p.click('#heroDemo'); await p.waitForSelector('.viewer iframe', { timeout: 15000 });
  const fr = p.frameLocator('.viewer iframe'); await fr.locator('section.slide').first().waitFor({ timeout: 15000 });
  await p.waitForTimeout(800); await p.screenshot({ path: OUT + '/04-free-lesson.png' });
  ok(true, 'тегін сабақ ашылды'); await p.click('#vClose');
  // ашық тізім беті
  await p.goto(BASE + '/#p/5-ad'); await p.waitForSelector('.lrow'); ok((await p.$$('.lrow')).length === 34, 'әдебиет 5: 34 сабақ тізімі');
  // мобильді
  const m = await mk({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await m.goto(BASE + '/'); await m.waitForSelector('.hero h1'); await m.screenshot({ path: OUT + '/05-landing-mobile.png' });
  ok(await hscroll(m) <= 0, 'телефонда көлденең айналдыру жоқ');
  await m.evaluate(() => document.getElementById('price').scrollIntoView()); await m.waitForTimeout(300); await m.screenshot({ path: OUT + '/06-price-mobile.png' });

  // 2. мұғалім
  p = await mk({ viewport: { width: 1440, height: 900 } });
  await p.goto(BASE + '/#login'); await p.fill('#lLogin', 'aigul.seit'); await p.fill('#lPass', 'newpass9'); await p.click('#lBtn');
  await p.waitForSelector('.lrow', { timeout: 10000 }); await p.screenshot({ path: OUT + '/07-teacher-lib.png' });
  const tabs = await p.$$eval('.ptab[data-p]', x => x.map(t => t.dataset.p)); ok(tabs.join() === 'g5-kt', 'мұғалімге тек сатып алған пәні көрінеді: ' + tabs.join());
  ok(await hscroll(p) <= 0, 'кабинетте көлденең айналдыру жоқ');
  await p.click('.lrow [data-open]'); await p.waitForSelector('.viewer iframe', { timeout: 15000 });
  await p.frameLocator('.viewer iframe').locator('section.slide').first().waitFor({ timeout: 15000 }); await p.waitForTimeout(600);
  await p.screenshot({ path: OUT + '/08-lesson-viewer.png' }); ok(/#v\//.test(p.url()), 'сабақ көрушісі ашылды');
  // ҚМЖ жүктеу
  // headless Chromium кирилл атауды "download" деп көрсетеді, сондықтан сілтемеге берілген атауды тексереміз
  await p.evaluate(() => { const c = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { if (this.download) window.__dl = this.download; return c.call(this) } });
  const [dk] = await Promise.all([p.waitForEvent('download', { timeout: 10000 }), p.click('#vK')]);
  await dk.saveAs(OUT + '/kmzh.docx'); const dn = await p.evaluate(() => window.__dl);
  ok(/^ҚМЖ_5-сынып_Тіл_3т_01/.test(dn) && /blob:/.test(dk.url()) && fs.statSync(OUT + '/kmzh.docx').size > 5000, 'ҚМЖ жүктелді: ' + dn);
  await p.click('#vClose'); await p.waitForSelector('.lrow');
  // көрнекілік
  await p.click('.lrow [data-vis]'); await p.waitForSelector('.viewer iframe'); await p.waitForTimeout(1200);
  await p.screenshot({ path: OUT + '/09-visual.png' }); ok(/Көрнекілік/.test(await p.textContent('.vbar')), 'көрнекілік ашылды'); await p.click('#vClose');
  await p.goto(BASE + '/#vis'); await p.waitForSelector('.vis'); ok((await p.$$('.vis')).length === 52, 'көрнекіліктер беті: 52 (тек тіл)');
  await p.screenshot({ path: OUT + '/10-visuals.png' });
  // басқа пәнге рұқсат жоқ
  const forb = await p.evaluate(async () => { try { await SL.fileReq({ path: 'g5/ad/3/01.html', op: 'get' }); return 'ашылды' } catch (e) { return e.message } });
  ok(/рұқсат/i.test(forb), 'сатып алмаған пәннің файлы ашылмайды: ' + forb);
  // БЖБ
  await p.goto(BASE + '/#bjb/new'); await p.waitForSelector('.bjb-meta');
  await p.fill('[data-f=title]', '«Қиял әлемі» бөлімі бойынша'); await p.selectOption('[data-f=quarter]', '3');
  await p.click('[data-add=info]'); await p.fill('.task:last-child [data-k=x]', 'Ер Төстік – қазақ ертегісінің батыр кейіпкері.');
  await p.click('[data-add=mc]'); await p.fill('.task:last-child [data-k=q]', 'Зат есімді белгіле.');
  const o = await p.$$('.task:last-child [data-arr=o]'); for (const [i, v] of ['жүгірді', 'қиял', 'көгілдір', 'тез'].entries()) await o[i].fill(v);
  await p.click('.task:last-child [data-mark="1"]');
  await p.click('[data-add=tf]'); const tf = await p.$$('.task:last-child [data-tfx]'); await tf[0].fill('Ер Төстік – батыр.'); await tf[1].fill('Ертегі – өлең.');
  await p.click('[data-add=match]'); const ml = await p.$$('.task:last-child [data-arr=l]'), mr = await p.$$('.task:last-child [data-arr=r]');
  for (const [i, v] of ['үлкен', 'алыс', 'көп'].entries()) await ml[i].fill(v); for (const [i, v] of ['кіші', 'жақын', 'аз'].entries()) await mr[i].fill(v);
  await p.click('[data-add=fill]'); await p.fill('.task:last-child [data-k=g]', 'Заттың атын білдіретін сөз [зат есім] деп аталады.');
  await p.click('#bPaste'); await p.fill('#pTxt', '1. Қиял сөзінің синонимін тап. (1)\nА) арман*\nБ) жүгіру\n\n2. «Қиял әлемі» тақырыбына 5 сөйлем жаз. (4)'); await p.click('#pGo');
  ok((await p.$$('.task')).length === 7, 'БЖБ: 7 блок (1 мәтін + 6 тапсырма)');
  const tot = await p.textContent('#tot'); ok(+tot === 1 + 2 + 3 + 2 + 1 + 4, 'БЖБ жалпы балл = ' + tot + ' [' + await p.$$eval('[data-k=p]', a => a.map(x => x.value).join(',')) + ']');
  await p.click('#bSave'); await p.waitForFunction(() => /#bjb\/\d+/.test(location.hash)); ok(true, 'БЖБ сақталды: ' + p.url().split('#')[1]);
  await p.screenshot({ path: OUT + '/11-bjb-editor.png', fullPage: true });
  await p.click('#bPrev'); await p.waitForSelector('.doc-prev'); await p.click('[data-v=t]'); await p.waitForTimeout(200);
  await p.screenshot({ path: OUT + '/12-bjb-preview.png' }); await p.keyboard.press('Escape');
  const [d1] = await Promise.all([p.waitForEvent('download', { timeout: 20000 }), p.click('#bWordS')]); await d1.saveAs(OUT + '/bjb-student.docx');
  const [d2] = await Promise.all([p.waitForEvent('download', { timeout: 20000 }), p.click('#bWordT')]); await d2.saveAs(OUT + '/bjb-teacher.docx');
  ok(fs.statSync(OUT + '/bjb-student.docx').size > 5000, 'БЖБ Word (оқушы) жасалды');
  await p.goto(BASE + '/#bjb'); await p.waitForSelector('.lrow'); await p.screenshot({ path: OUT + '/13-bjb-list.png' });
  // мұғалім телефонда
  const mt = await mk({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await mt.goto(BASE + '/'); await mt.evaluate(s => localStorage.setItem('sl-session', s), await p.evaluate(() => localStorage.getItem('sl-session')));
  await mt.goto(BASE + '/#lib'); await mt.reload(); await mt.waitForSelector('.lrow', { timeout: 15000 }); await mt.screenshot({ path: OUT + '/14-lib-mobile.png' }); ok(await hscroll(mt) <= 0, 'кабинет телефонда көлденең айналдырусыз');

  // 3. әкімші
  p = await mk({ viewport: { width: 1440, height: 900 } });
  await p.goto(BASE + '/#login'); await p.fill('#lLogin', 'admin'); await p.fill('#lPass', 'adminpass1'); await p.click('#lBtn');
  await p.waitForSelector('.kpi'); await p.screenshot({ path: OUT + '/15-admin-overview.png' });
  await p.goto(BASE + '/#admin/leads'); await p.waitForSelector('[data-acc]'); await p.screenshot({ path: OUT + '/16-admin-leads.png' });
  await p.click('[data-acc]'); await p.waitForSelector('#tfGo'); await p.fill('#tfL', 'synaq.mugalim' + Date.now() % 1000); await p.click('#tfGo');
  await p.waitForSelector('#msgT'); const msg = await p.inputValue('#msgT'); ok(/Логин: synaq/.test(msg) && /7-сынып · Қазақ әдебиеті/.test(msg), 'өтінімнен аккаунт ашылды, хабарлама дайын');
  await p.screenshot({ path: OUT + '/17-admin-created.png' }); await p.keyboard.press('Escape'); await p.evaluate(() => document.querySelectorAll('.modal-bg').forEach(x => x.remove()));
  for (const [t, f] of [['teachers', '18-admin-teachers'], ['content', '19-admin-content'], ['visuals', '20-admin-visuals'], ['settings', '21-admin-settings']]) {
    await p.goto(BASE + '/#admin/' + t); await p.waitForSelector('#adm .tbl, #adm .empty, #adm form', { timeout: 10000 }); await p.waitForTimeout(300); await p.screenshot({ path: OUT + '/' + f + '.png' });
  }
  await p.goto(BASE + '/#admin/bank'); await p.waitForSelector('#imp'); await p.click('#imp'); await p.waitForSelector('#adm .tbl', { timeout: 15000 });
  ok((await p.$$('#adm .tbl tr')).length === 13, 'банкке 12 үлгі импортталды'); await p.screenshot({ path: OUT + '/22-admin-bank.png' });
  await b.close();
  console.log(errs.length ? '\nҚАТЕЛЕР:\n' + errs.join('\n') : '\nБарлығы өтті');
})().catch(e => { console.error('ҚАТЕ:', e); process.exit(1); });
