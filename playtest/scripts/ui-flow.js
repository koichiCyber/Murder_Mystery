#!/usr/bin/env node
// UI flow: guest login -> create room -> add bots -> start -> ready -> play to game over -> recap. Desktop + iPhone 13.
// Needs a running server (fast timers). Usage:
//   node playtest/scripts/ui-flow.js --port 3101 --out playtest/shots/round1/tester [--game classic|ultima] [--bots 3] [--lang vi|en]
'use strict';
const { chromium, devices } = require('playwright');
const fs = require('fs'), path = require('path');
const args = {}; const av = process.argv.slice(2);
for (let i = 0; i < av.length; i++) if (av[i].startsWith('--')) args[av[i].slice(2)] = av[i + 1] && !av[i + 1].startsWith('--') ? av[++i] : true;
const BASE = `http://127.0.0.1:${args.port || 3101}`, OUT = args.out || 'playtest/shots', GAME = args.game || 'classic', BOTS = +(args.bots || 3);
fs.mkdirSync(OUT, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const VI_RE = /[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i;
const EN_WORDS = /\b(the|turn|player|cards?|wins?|suggest(ion)?|accuse|round|ready|waiting|room)\b/i;

async function run(label, ctxOpts) {
  const browser = await chromium.launch();
  const ctx = await browser.newContext(ctxOpts);
  const page = await ctx.newPage();
  const errors = [], findings = [];
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  const shot = async n => page.screenshot({ path: path.join(OUT, `${label}-${n}.png`), fullPage: false });
  const overflow = async n => { const o = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, w: window.innerWidth })); if (o.sw > o.w + 2) findings.push(`${n}: horizontal overflow ${o.sw} > ${o.w}`); };
  const mixed = async n => {
    const txt = await page.evaluate(() => document.body.innerText);
    const lines = txt.split('\n').map(s => s.trim()).filter(Boolean);
    const bad = args.lang === 'en' ? lines.filter(l => VI_RE.test(l) && !/^(Khải|Uyên)/.test(l)) : lines.filter(l => !VI_RE.test(l) && EN_WORDS.test(l));
    if (bad.length) findings.push(`${n} (${args.lang || 'vi'}): possibly other-language lines: ` + JSON.stringify(bad.slice(0, 8)));
  };
  await page.goto(BASE);
  if (args.lang === 'en') { await page.evaluate(() => typeof setLang === 'function' && setLang('en')); }
  await sleep(300); await shot('01-login');
  await page.click('button.ftab:nth-child(3)'); // Guest tab
  await page.fill('#an', 'Tester' + label.slice(0, 3));
  await page.click('button.stamp');
  await sleep(400); await shot('02-home'); await overflow('home');
  await page.evaluate(() => createRoom()); await sleep(800);
  await shot('03-lobby'); await overflow('lobby');
  if (GAME === 'ultima') { await page.locator('label.opt:has(input[name=game][value=ultima])').click(); await sleep(400); }
  for (let i = 0; i < BOTS; i++) { await page.evaluate(() => api('addbot', { lang: S.lang })); await sleep(250); }
  await sleep(400); await shot('04-lobby-bots'); await overflow('lobby-bots'); await mixed('lobby');
  await page.evaluate(() => api('start')); await sleep(800); await shot('05-readycheck'); await overflow('readycheck');
  await page.evaluate(() => api('ready')); await sleep(700);
  // close any intro modal
  await page.evaluate(() => { try { closeModal(); } catch (e) {} });
  await shot('06-table'); await overflow('table'); await mixed('table');
  const t0 = Date.now(); let k = 0;
  while (Date.now() - t0 < 180000) {
    const st = await page.evaluate(() => ({ phase: S.v && S.v.phase, pend: S.v && S.v.pending && S.v.pending.disprover === S.v.me, my: S.v && S.v.turnId === S.v.me && !S.v.pending, vote: S.v && S.v.ult && S.v.ult.vote && S.v.ult.vote.can && !S.v.ult.vote.mine }));
    if (st.phase === 'over' || st.phase === 'lobby') break;
    if (st.pend) { await page.evaluate(() => api('show', { card: S.v.pending.match[0] })); }
    else if (st.my && k % 3 === 0) { await page.evaluate(() => api('end')).catch(() => {}); }
    if (k === 8) { await page.evaluate(() => { try { toggleNB(); } catch (e) {} }); await sleep(300); await shot('07-notebook'); await overflow('notebook'); await page.evaluate(() => { try { toggleNB(); } catch (e) {} }); }
    if (k === 12) { await page.evaluate(() => showRules()); await sleep(300); await shot('08-rules'); await overflow('rules'); await page.evaluate(() => closeModal()); }
    k++; await sleep(400);
  }
  await sleep(800); await shot('09-over'); await page.evaluate(() => { try { closeAccuse(); } catch (e) {} }); await sleep(500); await overflow('over'); await mixed('over');
  const phase = await page.evaluate(() => S.v && S.v.phase);
  if (phase !== 'over') findings.push('game did not reach game over in 180 s (phase ' + phase + ')');
  // recap tabs
  const nt = await page.locator('[onclick^="recTab("]').count();
  for (let i = 0; i < nt; i++) { await page.locator('[onclick^="recTab("]').nth(i).click({ timeout: 3000 }).catch(e => findings.push('recap tab ' + i + ' click failed: ' + e.message.split('\n')[0])); await sleep(250); await page.locator('[onclick^="recTab("]').nth(i).scrollIntoViewIfNeeded().catch(() => {}); await shot('10-recap-tab' + i); await overflow('recap-tab' + i); }
  await browser.close();
  return { label, errors: [...new Set(errors)], findings };
}

(async () => {
  const res = [];
  res.push(await run(`desk-${GAME}`, { viewport: { width: 1280, height: 800 } }));
  res.push(await run(`phone-${GAME}`, { ...devices['iPhone 13'] }));
  console.log(JSON.stringify(res, null, 1));
})().catch(e => { console.error(e); process.exit(1); });
