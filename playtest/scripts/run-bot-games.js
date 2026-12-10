#!/usr/bin/env node
// Bot-game runner for MurdleGamr. Spawns its own server (fast timers), plays N games through the HTTP API,
// checks invariants, and prints results + win counts by role.
//
// Usage:
//   node playtest/scripts/run-bot-games.js --mode team|ffa|ult-normal|ult-hard --players 6 --difficulty NORMAL --count 20
//        [--port 3101] [--data /tmp/scratch] [--parallel 6] [--timeout 120] [--host smart|passive|afk] [--json out.json]
//        [--no-spawn]   (use a server already running on --port; difficulty then comes from that server)
//        [--keeplog]    (store filtered log, suggestion history, solution, hands and names per game in --json)
//        [--rounds N]   (round limit; default = lobby default for the difficulty)
// The host is a guest human driven by this script (bots cannot host). --host smart (default) plays like a simple bot
// (suggest from candidates, accuse when sure), passive only answers and ends turns, afk never acts (tests timeouts).
'use strict';
const { spawn } = require('child_process');
const path = require('path'), fs = require('fs');

const args = {}; const av = process.argv.slice(2);
for (let i = 0; i < av.length; i++) { if (av[i].startsWith('--')) { const k = av[i].slice(2); const v = av[i + 1] && !av[i + 1].startsWith('--') ? av[++i] : true; args[k] = v; } }
const MODE = args.mode || 'team', N = +(args.players || 6), DIFF = String(args.difficulty || 'NORMAL').toUpperCase();
const COUNT = +(args.count || 10), PORT = +(args.port || 3101), PAR = +(args.parallel || 6), TIMEOUT = +(args.timeout || 150) * 1000;
const HOST = args.host || 'smart';
const DATA = args.data || path.join(require('os').tmpdir(), 'mm-runner-' + PORT);
const BASE = `http://127.0.0.1:${PORT}`;
const GAME = path.join(__dirname, '..', '..', 'game');
const CARDS = JSON.parse(fs.readFileSync(path.join(GAME, 'public', 'cards.json'), 'utf8'));
const IDS = { s: CARDS.s.map(c => c.id), w: CARDS.w.map(c => c.id), l: CARDS.l.map(c => c.id) };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const pick = a => a[Math.floor(Math.random() * a.length)];

let srv = null, srvErr = '', srvOut = '';
async function startServer() {
  fs.mkdirSync(DATA, { recursive: true });
  const env = { ...process.env, PORT: String(PORT), DIFFICULTY: DIFF, DATA_DIR: DATA, BOT_DELAY: args.botdelay || '50', CLASSIC_TURN: args.classicturn || '3000',
    ULT_TURN: '3000', ULT_TURN_NORMAL: '3000', ULT_WINDOW: '300', ULT_NIGHT: '1500', ULT_VOTE: '2000', ULT_ANSWER: '2000', RC_TIMEOUT: '2000' };
  srv = spawn(process.execPath, ['server.js'], { cwd: GAME, env });
  srv.stdout.on('data', d => (srvOut += d)); srv.stderr.on('data', d => (srvErr += d));
  for (let i = 0; i < 50; i++) { await sleep(100); try { await fetch(BASE + '/api/music'); return; } catch (e) {} }
  throw new Error('server did not start: ' + srvErr);
}
async function post(p, b) { const r = await fetch(BASE + p, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) }); return { status: r.status, body: await r.json().catch(() => ({})) }; }
async function state(c) { const r = await fetch(`${BASE}/api/state?code=${c.code}&token=${c.token}`); return r.json(); }
const act = (c, a) => post('/api/action', { code: c.code, token: c.token, ...a });

function hostMove(v, mem) {
  // returns an action or null
  if (v.phase !== 'play' || HOST === 'afk') return null;
  if (v.rc) return v.rc.mine ? null : { type: 'ready' };
  const ruled = new Set([...(v.hand || []), ...(v.seen || []).map(x => x.card)]);
  if (v.ult) Object.values(v.ult.revealed || {}).forEach(r => (r.hand || []).forEach(c => ruled.add(c)));
  const known = {}; (v.secrets || []).forEach(id => (known[id[0]] = id));
  Object.assign(known, mem.known);
  const cand = k => known[k] ? [known[k]] : IDS[k].filter(id => !ruled.has(id));
  if (mem.aw && !v.pending) { if ((v.seen || []).length === mem.aw.seenLen) for (const k of ['s', 'w', 'l']) if (!v.hand.includes(mem.aw[k])) mem.known[k] = mem.aw[k]; mem.aw = null; }
  if (v.pending) { if (v.pending.disprover === v.me && v.pending.match && v.pending.match.length) return { type: 'show', card: v.pending.match[0] }; return null; }
  if (v.ult) {
    if (v.ult.sub === 'vote' && v.ult.vote && v.ult.vote.can && !v.ult.vote.mine) return { type: 'ult_vote', target: 'abstain' };
    if (v.ult.sub === 'night' && v.ult.night && v.ult.night.amDet && !v.ult.night.picked) { const o = v.players.filter(p => p.id !== v.me && !p.elim); return o.length ? { type: 'ult_night', target: pick(o).id } : null; }
    if (v.ult.window || v.ult.sub !== 'turn') return null;
  }
  if (v.turnId !== v.me) return null;
  const me = v.players.find(p => p.id === v.me); if (me && me.elim) return null;
  const key = v.round + ':' + (v.turn ? v.turn.suggests : 0) + ':' + (v.hist || []).length;
  if (mem.lastKey === key && mem.tries++ > 3) return { type: 'end' };
  if (mem.lastKey !== key) { mem.lastKey = key; mem.tries = 0; }
  if (HOST === 'smart') {
    if (['s', 'w', 'l'].every(k => cand(k).length === 1) && !(v.myRole === 'accomplice')) return { type: 'accuse', s: cand('s')[0], w: cand('w')[0], l: cand('l')[0] };
    if (v.turn.suggests < v.turn.max) { const sg = { s: pick(cand('s')), w: pick(cand('w')), l: pick(cand('l')) }; mem.aw = { ...sg, seenLen: (v.seen || []).length }; return { type: 'suggest', ...sg }; }
  }
  return { type: 'end' };
}

function checkInvariants(v, issues) {
  const o = v.over; if (!o) return;
  const all = [].concat(...Object.values(o.hands));
  const dup = all.filter((c, i) => all.indexOf(c) !== i); if (dup.length) issues.push('card in two hands: ' + dup.join(','));
  const sol = [o.solution.s, o.solution.w, o.solution.l];
  if (sol.some(c => all.includes(c))) issues.push('solution card dealt');
  if (all.length + 3 !== IDS.s.length + IDS.w.length + IDS.l.length) issues.push('card count wrong: ' + all.length);
  const sizes = Object.values(o.hands).map(h => h.length); if (Math.max(...sizes) - Math.min(...sizes) > 1) issues.push('uneven hands ' + sizes);
  if (o.roles && (o.team === 'good' || o.team === 'bad')) {
    const BAD = r => r === 'accomplice';
    const wrong = o.winners.filter(id => (o.team === 'bad') !== BAD(o.roles[id])); if (wrong.length) issues.push(`winner on wrong team (${o.team}): ` + wrong.map(id => o.roles[id]).join(','));
  }
  if (o.team === 'solo' && o.winners.length !== 1) issues.push('solo with != 1 winner');
}
function checkLog(log, players, issues) {
  // eliminated players acting later
  const out = new Set();
  for (const l of log) {
    const en = l.en;
    for (const p of players) {
      if (out.has(p.name) && (en.startsWith(p.name + ' suggests') || en.startsWith(p.name + ' accuses') || en.startsWith(p.name + ' plays') || en.startsWith(p.name + ' (Police) arrests') || en.startsWith(p.name + ' interrogates') || en.startsWith(p.name + ' draws')))
        issues.push(`eliminated ${p.name} acted: ${en}`);
    }
    let mm = en.match(/^(.+?) takes a second turn in a row/) || en.match(/^Time's up! (.+?)'s turn ends/) || en.match(/^(.+?) ran out of time/);
    if (mm && out.has(mm[1])) issues.push(`eliminated ${mm[1]} got a turn: ${en}`);
    let m = en.match(/^Wrong! (.+?) is (eliminated|out)/) || en.match(/^(.+?) is out!/) || en.match(/^(.+?) is jailed/);
    if (m) out.add(m[1]);
    m = en.match(/Police (.+?) arrested the wrong person and is out/); if (m) out.add(m[1]);
  }
}

async function playOne(idx) {
  const t0 = Date.now(), issues = [];
  const cr = await post('/api/create', { name: 'Host' + idx });
  if (cr.status !== 200) return { idx, error: 'create ' + JSON.stringify(cr.body) };
  const c = { code: cr.body.code, token: cr.body.token, id: cr.body.id };
  const game = MODE.startsWith('ult') ? 'ultima' : 'classic';
  const v0 = await state(c);
  let r = await act(c, { type: 'settings', roles: true, mode: MODE === 'ffa' ? 'ffa' : 'team', maxRounds: args.rounds || v0.settings.maxRounds, game, ulevel: MODE === 'ult-normal' ? 'normal' : 'hard', theme: 'classic' });
  if (r.status !== 200) issues.push('settings: ' + JSON.stringify(r.body));
  for (let i = 1; i < N; i++) { r = await act(c, { type: 'addbot', lang: 'en' }); if (r.status !== 200) issues.push('addbot: ' + JSON.stringify(r.body)); }
  r = await act(c, { type: 'start' }); if (r.status !== 200) return { idx, error: 'start ' + JSON.stringify(r.body) };
  const mem = { known: {} }; let v, lastSig = '', lastChange = Date.now(), maxRound = 0;
  while (true) {
    v = await state(c);
    if (v.phase === 'over') break;
    const sig = JSON.stringify([v.round, v.turnId, v.pending && v.pending.disprover, v.hist && v.hist.length, v.ult && v.ult.sub, v.ult && v.ult.pile, (v.players || []).filter(p => p.elim).length]);
    if (sig !== lastSig) { lastSig = sig; lastChange = Date.now(); }
    maxRound = Math.max(maxRound, v.round || 0);
    if (Date.now() - lastChange > 15000) { issues.push('STUCK 15s: ' + sig + ' pending=' + JSON.stringify(v.pending)); break; }
    if (Date.now() - t0 > TIMEOUT) { issues.push('TIMEOUT ' + (TIMEOUT / 1000) + 's at round ' + v.round); break; }
    const a = hostMove(v, mem);
    if (a) { const res = await act(c, a); if (res.status !== 200 && a.type !== 'ready') issues.push(`host ${a.type} rejected: ${res.body.error && res.body.error.en}`); }
    await sleep(60);
  }
  if (v.phase === 'over') { checkInvariants(v, issues); checkLog(v.over.log || [], v.players, issues); }
  const roles = v.over && v.over.roles;
  const accs = [];
  if (v.over) { const byName = Object.fromEntries(v.players.map(p => [p.name, p.id])); let last = null;
    for (const l of v.over.log || []) { const m = l.en.match(/^(.+?) accuses:/); if (m) { last = { id: byName[m[1]], res: 'wrong' }; accs.push(last); continue; }
      if (last && /is right|seized the answer/.test(l.en)) last.res = 'right'; if (last && /free retry/.test(l.en)) last.res = 'free'; }
    accs.forEach(a => (a.role = roles ? roles[a.id] : (a.id === c.id ? 'host' : 'bot'))); }
  const res = { idx, code: c.code, ms: Date.now() - t0, round: v.round, over: v.phase === 'over', team: v.over && v.over.team, en: v.over && v.over.en,
    winners: v.over ? v.over.winners.map(id => ({ id, role: roles ? roles[id] : null, host: id === c.id, bot: !!(v.players.find(p => p.id === id) || {}).bot })) : [],
    accs, roles: roles ? Object.entries(roles).map(([id, role]) => ({ id, role, host: id === c.id })) : [], issues };
  // fully played log for debugging failed games
  if (args.keeplog && v.over) { res.fullLog = v.over.log.map(l => l.r + ' ' + l.en); res.hist = v.hist.map(h => [h.round, (v.players.find(p => p.id === h.by) || {}).name, h.s, h.w, h.l, h.ans ? 'ans' : 'none'].join(' ')); res.solution = v.over.solution; res.names = Object.fromEntries(v.players.map(p => [p.id, p.name])); res.hands = v.over.hands; }
  if (issues.length) res.log = (v.over ? v.over.log : []).slice(-15).map(l => l.en);
  return res;
}

(async () => {
  if (!args['no-spawn']) await startServer();
  const results = []; let next = 0;
  async function worker() { while (next < COUNT) { const i = next++; try { results.push(await playOne(i)); } catch (e) { results.push({ idx: i, error: String(e.stack || e) }); } } }
  await Promise.all(Array.from({ length: Math.min(PAR, COUNT) }, worker));
  results.sort((a, b) => a.idx - b.idx);
  // summary
  const accByRole = {};
  for (const r of results) for (const a of r.accs || []) { const k = a.role || '?'; accByRole[k] = accByRole[k] || { right: 0, wrong: 0, free: 0 }; accByRole[k][a.res]++; }
  const byTeam = {}, roleWins = {}, roleGames = {}, endings = {};
  for (const r of results) {
    if (r.error) continue;
    byTeam[r.team || 'unfinished'] = (byTeam[r.team || 'unfinished'] || 0) + 1;
    const why = (r.en || 'unfinished').replace(/^[^ ]+ (is right|accuses)/, 'X $1').replace(/^.*?(is the last one standing)/, 'X $1').replace(/^.*?(is right and wins)/, 'X $1').replace(/^.*?(seized the answer)/, 'Accomplice $1').replace(/^.*?(made the arrest)/, 'Police $1').replace(/^.*?(wins alone)/, 'Police $1');
    endings[why] = (endings[why] || 0) + 1;
    for (const x of r.roles) roleGames[x.role] = (roleGames[x.role] || 0) + 1;
    const seen = new Set(); for (const w of r.winners) { const k = w.role || (w.host ? 'host' : 'bot'); roleWins[k] = (roleWins[k] || 0) + 1; seen.add(k); }
    if (!r.roles.length) for (const w of r.winners) roleGames[w.host ? 'host' : 'bot'] = roleGames[w.host ? 'host' : 'bot'];
  }
  const avgMs = results.filter(r => r.over).reduce((s, r) => s + r.ms, 0) / Math.max(1, results.filter(r => r.over).length);
  const avgRound = results.filter(r => r.over).reduce((s, r) => s + r.round, 0) / Math.max(1, results.filter(r => r.over).length);
  const summary = { mode: MODE, players: N, difficulty: DIFF, host: HOST, games: results.length, finished: results.filter(r => r.over).length,
    errors: results.filter(r => r.error).length, withIssues: results.filter(r => r.issues && r.issues.length).length, byTeam, endings, roleWins, accByRole, roleGames, avgSeconds: +(avgMs / 1000).toFixed(1), avgFinalRound: +avgRound.toFixed(1) };
  for (const r of results) if (r.error || (r.issues && r.issues.length)) console.log(JSON.stringify(r));
  const serverErrors = srvErr.split('\n').filter(l => l.trim()).slice(0, 40);
  summary.serverStderrLines = srvErr.split('\n').filter(l => l.trim()).length;
  console.log(JSON.stringify(summary, null, 1));
  if (serverErrors.length) console.log('--- server stderr (first 40 lines) ---\n' + serverErrors.join('\n'));
  if (args.json) fs.writeFileSync(args.json, JSON.stringify({ summary, results, serverErrors }, null, 1));
  if (srv) srv.kill();
  process.exit(0);
})().catch(e => { console.error(e); if (srv) srv.kill(); process.exit(1); });
