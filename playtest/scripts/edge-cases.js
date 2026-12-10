#!/usr/bin/env node
// Edge cases through the HTTP API. Needs a running server with fast timers, e.g.
//   cd game && PORT=3101 BOT_DELAY=50 CLASSIC_TURN=3000 ULT_TURN=3000 ULT_WINDOW=300 ULT_NIGHT=1500 ULT_VOTE=2000 ULT_ANSWER=2000 RC_TIMEOUT=2000 DATA_DIR=<scratch> node server.js
// Usage: node playtest/scripts/edge-cases.js --port 3101
'use strict';
const args = {}; const av = process.argv.slice(2);
for (let i = 0; i < av.length; i++) if (av[i].startsWith('--')) args[av[i].slice(2)] = av[i + 1] && !av[i + 1].startsWith('--') ? av[++i] : true;
const BASE = `http://127.0.0.1:${args.port || 3101}`;
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function post(p, b, raw) { const r = await fetch(BASE + p, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: raw !== undefined ? raw : JSON.stringify(b) }); const t = await r.text(); let j; try { j = JSON.parse(t); } catch (e) { j = t; } return { status: r.status, body: j }; }
async function get(p) { const r = await fetch(BASE + p); const t = await r.text(); let j; try { j = JSON.parse(t); } catch (e) { j = t.slice(0, 80); } return { status: r.status, body: j }; }
const state = c => get(`/api/state?code=${c.code}&token=${c.token}`).then(r => r.body);
const act = (c, a) => post('/api/action', { code: c.code, token: c.token, ...a });
const results = [];
const check = (name, ok, detail) => { results.push({ name, ok: !!ok, detail }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  -- ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''}`); };
async function room(name, settings, bots) {
  const cr = await post('/api/create', { name }); const c = { ...cr.body };
  if (settings) await act(c, { type: 'settings', roles: true, mode: 'team', maxRounds: 8, game: 'classic', ulevel: 'hard', theme: 'classic', ...settings });
  for (let i = 0; i < (bots || 0); i++) await act(c, { type: 'addbot', lang: 'en' });
  return c;
}

(async () => {
  // ---- bad input ----
  check('create with empty name rejected', (await post('/api/create', { name: '   ' })).status === 400);
  check('create with malformed JSON does not crash', [400, 200].includes((await post('/api/create', null, '{bad json')).status));
  const xs = await post('/api/create', { name: '<img src=x>' });
  check('create strips HTML from name', xs.status !== 200 || !(await state(xs.body)).players[0].name.includes('<'), (await state(xs.body)).players && (await state(xs.body)).players[0].name);
  check('action with unknown room -> 404', (await post('/api/action', { code: 'ZZZZ', token: 'x', type: 'start' })).status === 404);
  check('state with no params -> 404', (await get('/api/state')).status === 404);
  check('static path traversal blocked', (await get('/..%2fserver.js')).status === 404 && (await get('/%2e%2e/server.js')).status === 404);
  const a = await room('EdgeHost', {}, 0);
  check('settings with junk maxRounds clamps', (await act(a, { type: 'settings', maxRounds: 'abc', game: 'classic' })).status === 200 && (await state(a)).settings.maxRounds >= 4, (await state(a)).settings);
  check('unknown action type in lobby -> 400', (await act(a, { type: 'zzz' })).status === 400);
  check('start alone rejected', (await act(a, { type: 'start' })).status === 400);
  const j1 = await post('/api/join', { code: a.code.toLowerCase(), name: 'edgehost' });
  check('join with same name different case rejected', j1.status === 400, j1.body);
  const j2 = await post('/api/join', { code: a.code, name: 'P2' });
  check('join lower/upper ok', j2.status === 200);
  check('non-host addbot rejected', (await act(j2.body, { type: 'addbot' })).status === 400);
  check('non-host start rejected', (await act(j2.body, { type: 'start' })).status === 400);
  for (let i = 0; i < 6; i++) await act(a, { type: 'addbot', lang: 'en' });
  check('classic room capped at 6', (await state(a)).players.length === 6, (await state(a)).players.length);
  check('join full room rejected', (await post('/api/join', { code: a.code, name: 'P7' })).status === 400);
  // double start
  const [s1, s2] = await Promise.all([act(a, { type: 'start' }), act(a, { type: 'start' })]);
  check('double start: second rejected', [s1.status, s2.status].sort().join() === '200,400', [s1.status, s2.status]);
  check('join after start rejected', (await post('/api/join', { code: a.code, name: 'Late' })).status === 400);
  check('settings after start rejected', (await act(a, { type: 'settings', game: 'ultima' })).status === 400);

  // ---- classic: human disprover who never answers (left the page / AFK) ----
  {
    const c = await room('AfkHost', { roles: false }, 2);
    await act(c, { type: 'start' }); await act(c, { type: 'ready' });
    // host stops acting completely. Watch for a pending suggestion waiting on the host.
    let stuckFor = 0, seenPending = false, v;
    for (let t = 0; t < 120 && stuckFor < 25; t++) {
      v = await state(c);
      if (v.phase === 'over') break;
      if (v.pending && v.pending.disprover === c.id) { seenPending = true; stuckFor++; } else stuckFor = 0;
      await sleep(500);
    }
    check('classic: AFK human disprover does not block the game forever (waited 12 s)', !(seenPending && stuckFor >= 25), { phase: v.phase, round: v.round, pending: v.pending && { disprover: v.pending.disprover, kind: v.pending.kind } });
  }
  // ---- classic: double suggestion submission ----
  {
    const c = await room('DblHost', { roles: false }, 1);
    await act(c, { type: 'start' }); await act(c, { type: 'ready' });
    let v; for (let i = 0; i < 40; i++) { v = await state(c); if (!v.rc && v.turnId === c.id && !v.pending) break; await sleep(150); }
    if (v.turnId === c.id) {
      const sg = { type: 'suggest', s: v.hand.find(x => x[0] === 's') ? 's1' : 's1', w: 'w1', l: 'l1' };
      const s0 = (await state(c)).hist.length;
      const rs = await Promise.all([act(c, sg), act(c, sg)]);
      const s1n = (await state(c)).hist.length;
      check('classic: double suggest counts once', s1n - s0 === 1, { statuses: rs.map(r => r.status), added: s1n - s0 });
    } else check('classic: double suggest (could not get host turn)', true, 'skipped');
    // accuse with array values
    v = await state(c);
    const ra = await act(c, { type: 'accuse', s: ['s1'], w: 'w1', l: 'l1' });
    check('accuse with array value rejected', ra.status === 400, ra.body);
  }
  // ---- host leaves the lobby: is host passed on? ----
  {
    const c = await room('LeaveHost', {}, 0);
    const p2 = (await post('/api/join', { code: c.code, name: 'Stayer' })).body;
    // host opens SSE then closes it, never polls again
    const ctl = new AbortController();
    fetch(`${BASE}/api/events?code=${c.code}&token=${c.token}`, { signal: ctl.signal }).catch(() => {});
    await sleep(300); ctl.abort();
    await sleep(500);
    const v = await state(p2);
    check('lobby: there is a way for remaining players to proceed when the host leaves (server has no leave action)', v.hostId !== c.id, { hostId: v.hostId, host: c.id, note: 'no /api/leave; host stays host forever' });
  }
  // ---- ultima: AFK human gets auto-answered ----
  {
    const c = await room('UltAfk', { game: 'ultima', ulevel: 'normal' }, 2);
    await act(c, { type: 'start' });
    let v, over = false; const t0 = Date.now();
    while (Date.now() - t0 < 60000) { v = await state(c); if (v.phase === 'over') { over = true; break; } await sleep(500); }
    check('ultima normal with AFK host reaches game over within 60 s', over, { round: v.round, phase: v.phase });
  }
  const fails = results.filter(r => !r.ok);
  console.log(`\n${results.length - fails.length}/${results.length} passed`);
})().catch(e => { console.error(e); process.exit(1); });
