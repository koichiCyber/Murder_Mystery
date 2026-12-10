'use strict';
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let CARDS = null, BY = {}, ROLES = {};
const S = { session: null, v: null, lang: (localStorage.mm_lang === 'en' ? 'en' : 'vi'), sel: { s: null, w: null, l: null }, es: null, nb: {}, pw: { target: '', cat: 's' }, prevPhase: null, prevSeen: 0, shownRole: false };
try { S.session = JSON.parse(localStorage.mm_session || 'null'); } catch (e) {}

function T(vi, en) { return esc(S.lang === 'en' ? en : vi); }
const TL = (vi, en) => (S.lang === 'en' ? en : vi);
const LN = c => (S.lang === 'en' ? c.en : c.vi);
const TAG_EN = { 'Người thừa kế cả cơ ngơi.': 'Heir to the whole estate.', 'Dao thớt không rời tay.': 'Never without his cleaver.', 'Biết quá nhiều bí mật.': 'Knows far too many secrets.', 'Nắm đất nào cũng có chuyện.': 'Every patch of soil has a story.', 'Tay vững, lời khai càng vững.': 'Steady hands, steadier testimony.', 'Quen sóng gió sông Cửu Long.': 'Used to the storms of the Mekong.',
  'Đồng nặng, còn ấm hơi lửa.': 'Heavy brass, still warm from the flame.', 'Một chén là đủ.': 'One cup is enough.', 'Chắc, thô, một nút thắt.': 'Strong, rough, one knot.', 'Đá nặng, giã cả đời.': 'Heavy stone, pounded for a lifetime.', 'Bản to, lưỡi sắc.': 'Broad blade, sharp edge.', 'Tiếng vang cả làng.': 'Echoes across the village.',
  'Im lặng, gần như vậy.': 'Quiet, almost.', 'Nơi lửa và dao gặp nhau.': 'Where fire and knives meet.', 'Mặt nước giấu nhiều chuyện.': 'The water hides much.', 'Lạnh, tối, men say.': 'Cold, dark, heady with wine.', 'Khói hương và lời thề.': 'Incense smoke and vows.', 'Nơi mọi chuyện đều lộ ra.': 'Where everything comes to light.', 'Bụi và những rương cũ.': 'Dust and old trunks.', 'Mùi xăng nhớt.': 'The smell of petrol and oil.', 'Tiếng chuông, tiếng thì thầm.': 'Bells and whispers.' };
const KA = { s: ['NGHI PHẠM', 'SUSPECT'], w: ['HUNG KHÍ', 'WEAPON'], l: ['ĐỊA ĐIỂM', 'LOCATION'] };
function toast(vi, en) {
  const d = document.createElement('div'); d.innerHTML = T(vi, en); $('#toast').appendChild(d);
  setTimeout(() => d.remove(), 3500);
}
const KIND = { s: { c: '#A3212B', a: 'NGHI PHẠM', b: 'SUSPECT' }, w: { c: '#23366B', a: 'HUNG KHÍ', b: 'WEAPON' }, l: { c: '#1F6E5C', a: 'ĐỊA ĐIỂM', b: 'LOCATION' } };
const CATN = { s: ['Nghi phạm', 'Suspects'], w: ['Hung khí', 'Weapons'], l: ['Địa điểm', 'Locations'] };

function cardHTML(id, scale = 1, cls = '', onclick = '') {
  const c = BY[id], k = KIND[id[0]];
  return `<div class="cw ${cls}" data-cid="${id}" ${onclick ? `onclick="${onclick}"` : ''} style="width:${232 * scale}px;height:${325 * scale}px"><div class="card" style="--c:${k.c};transform:scale(${scale})"><div class="hd"><span>${KA[id[0]][S.lang === 'en' ? 1 : 0]}</span></div><div class="art">${c.svg}</div><div class="bd"><div class="nm">${esc(LN(c))}</div><div class="rule"></div><div class="tg">${esc(S.lang === 'en' ? (c.tag_en || TAG_EN[c.tag] || '') : c.tag)}</div></div></div></div>`;
}
function roleHTML(rid, scale = 1, teamMode = true) {
  const r = ROLES[rid]; if (!r) return '';
  const en = S.lang === 'en';
  const team = r.team === 'none' ? (en ? 'NOT DEALT' : 'KHÔNG PHÁT') : !teamMode ? (en ? 'SOLO' : 'MỘT MÌNH') : r.team === 'good' ? (en ? 'GOOD TEAM' : 'PHE THIỆN') : (en ? 'BAD TEAM' : 'PHE ÁC');
  return `<div class="cw" style="width:${232 * scale}px;height:${325 * scale}px"><div class="card" style="--c:#4B2E5E;transform:scale(${scale})"><div class="hd"><span>${en ? 'ROLE' : 'VAI TRÒ'}</span><span>${team}</span></div><div class="art r">${r.svg}</div><div class="bd"><div class="nm">${esc(en ? r.en : r.vi)}</div><div class="rule"></div><div class="ab">${esc(S.v && S.v.ult && S.v.ult.hard && ultRoleText(rid) ? ultRoleText(rid) : (!(S.v && S.v.ult) && classicRoleText(rid)) || (en ? r.ab_en : r.ab_vi))}</div></div></div></div>`;
}
const ACT = {
  counter: { i: '✋', c: '#B3261E', vi: 'Phản đối!', en: 'Counter!', dv: 'Hủy 1 lá hành động vừa chơi. Phản đối được Phản đối.', de: 'Cancels the action card just played. Can be countered.' },
  dodge: { i: '🫥', c: '#3B6E8F', vi: 'Lánh mặt', en: 'Lie low', dv: 'Kết thúc lượt mà không rút bài.', de: 'End your turn without drawing.' },
  frame: { i: '🪤', c: '#7A4B8F', vi: 'Đổ tội', en: 'Frame', dv: 'Kết thúc lượt không rút bài; người kế tiếp đi 2 lượt.', de: 'End turn without drawing; the next player takes 2 turns.' },
  intuition: { i: '🔮', c: '#5B5BA8', vi: 'Linh cảm', en: 'Hunch', dv: 'Bí mật xem 3 lá trên cùng chồng bằng chứng.', de: 'Secretly look at the top 3 cards of the evidence pile.' },
  shuffle: { i: '🌀', c: '#2F8F83', vi: 'Xáo trộn hiện trường', en: 'Scene shuffle', dv: 'Xáo ngẫu nhiên chồng bằng chứng.', de: 'Shuffle the evidence pile.' },
  interrogate: { i: '🔦', c: '#B8862F', vi: 'Thẩm vấn', en: 'Interrogate', dv: 'Chọn 1 người: họ bí mật cho bạn xem 1 lá manh mối do họ chọn.', de: 'Pick a player: they secretly show you 1 clue card of their choice.' },
  false: { i: '🤥', c: '#8F3B3B', vi: 'Lời khai giả', en: 'False testimony', dv: 'Khi phải bác bỏ giả thuyết: không cho xem gì. Không dùng được với Thám tử.', de: 'When you must refute: show nothing. Not usable by the Detective.' },
  extra: { i: '➕', c: '#3B8F4B', vi: 'Giả thuyết thêm', en: 'Extra suggestion', dv: 'Được đưa thêm 1 giả thuyết trong lượt này.', de: 'One more suggestion this turn.' },
  blank: { i: '⬜', c: '#8a8a8a', vi: 'Giấy trắng', en: 'Blank paper', dv: 'Không có tác dụng. Đánh một cặp cùng màu: rút ngẫu nhiên 1 lá hành động của người khác.', de: 'No effect. Play a same-colour pair: take 1 random action card from another player.' }
};
const atype = id => String(id).split('_')[0];
function actHTML(id, o = {}) {
  const t = atype(id), a = ACT[t], col = t === 'blank' ? (id.split('_')[1][0] === 'A' ? '#6b8ec9' : '#c98f6b') : a.c, en = S.lang === 'en';
  return `<div class="act ${o.cls || ''} ${o.sel ? 'sel' : ''}" data-aid="${id}" style="--c:${col}" ${o.click ? `onclick="${o.click}"` : ''} title="${esc(en ? a.de : a.dv)}"><div class="ai"><img src="art/a_${t}.jpg" alt="${a.i}" draggable="false"></div><div class="an">${esc(en ? a.en : a.vi)}</div>${t === 'blank' ? `<div class="ad">${id.split('_')[1][0]}</div>` : `<div class="ad">${esc(en ? a.de : a.dv)}</div>`}</div>`;
}
function targetModal(title, cb) {
  const v = S.v; S.tcb = cb;
  $('#modal').innerHTML = `<div class="back" onclick="if(event.target===this)closeModal()"><div class="box"><h3>${esc(title)}</h3><div class="tgl">${v.players.map((p, i) => p.id !== v.me && !p.elim ? `<button class="btn sec" onclick="closeModal();S.tcb('${p.id}')">${avatar(i, 26)} ${esc(p.name)}</button>` : '').join('')}</div><div style="text-align:center;margin-top:10px"><button class="btn sec" onclick="closeModal()">${T('Hủy', 'Cancel')}</button></div></div></div>`;
}
function playAct(id) {
  const v = S.v, t = atype(id);
  if (t === 'interrogate') return targetModal(T('Thẩm vấn ai?', 'Interrogate whom?'), x => api('ult_play', { card: id, target: x }));
  if (t === 'blank') { S.blankSel = S.blankSel || []; const i = S.blankSel.indexOf(id); if (i >= 0) S.blankSel.splice(i, 1); else S.blankSel.push(id); if (S.blankSel.length > 2) S.blankSel.shift(); return render(); }
  api('ult_play', { card: id });
}
function playPair() { const cs = S.blankSel.slice(); S.blankSel = []; targetModal(T('Lấy bài của ai?', 'Take a card from whom?'), x => api('ult_play', { cards: cs, target: x })); render(); }
function counterNow() { api('ult_counter'); }
function falseNow() { api('ult_false'); }
function nightPick(id) { api('ult_night', { target: id }); }
function voteFor(id) { api('ult_vote', { target: id }); }
function arrestUlt() { targetModal(T('Bắt giữ ai? (1 lần, sai thì bạn bị loại)', 'Arrest whom? (once; wrong = you are out)'), x => api('ult_arrest', { target: x })); }
function ultRoleText(r) {
  const en = S.lang === 'en', m = {
    detective: ['Thiện · Mỗi đêm soi 1 người: nếu họ giữ nghi phạm, bạn biết các nghi phạm đó không phải hung thủ. Không biết gì khi bắt đầu.', 'Good · Each night inspect 1 player: any suspects they hold are not the murderer. Knows nothing at the start.'],
    forensic: ['Thiện · Biết HUNG KHÍ. Không có quyền ban đêm.', 'Good · Knows the WEAPON. No night power.'],
    police: ['Thiện · Biết ĐỊA ĐIỂM. 1 lần/ván, ban ngày: bắt 1 người. Đúng Đồng phạm thì họ bị loại, sai thì bạn bị loại.', 'Good · Knows the LOCATION. Once per game, by day: arrest 1 player. Right = they are out; wrong = you are out.'],
    witness: ['Thiện · Biết hung thủ là 1 trong 2 nghi phạm được gợi ý.', 'Good · Knows the murderer is one of 2 hinted suspects.'],
    villager: ['Thiện · Không biết gì, không có quyền. Chơi bằng thẻ hành động, giả thuyết và lá phiếu.', 'Good · Knows nothing, no power. Plays with action cards, suggestions and the vote.'],
    accomplice: ['Ác · Biết NGHI PHẠM; từ vòng 5 biết thêm HUNG KHÍ. Từ vòng 4 có thể chiếm đáp án bằng buộc tội (sai thì bị loại). Chỉ được bỏ phiếu từ vòng 5.', 'Bad · Knows the SUSPECT; from round 5 also the WEAPON. From round 4 may seize the answer by accusing (wrong = out). May only vote from round 5.']
  };
  return m[r] ? m[r][en ? 1 : 0] : '';
}
function classicRoleText(r) { // classic abilities that depend on the server difficulty (cards.json text is the NORMAL preset)
  const c = S.v && S.v.cfg; if (!c) return '';
  const en = S.lang === 'en', m = {
    detective: ['Mỗi vòng: bắt 1 người cho xem 1 lá thuộc 1 loại.' + (c.detRetry ? ' Sai lần đầu không bị loại.' : ' Buộc tội sai là bị loại như mọi người.'), 'Each round: make 1 player show 1 card of a type.' + (c.detRetry ? ' First wrong accusation is free.' : ' A wrong accusation eliminates you, like everyone else.')],
    police: ['1 lần: bắt giữ 1 người. Đúng Đồng phạm = bạn thắng. ' + (c.policeWrong === 'SAFE' ? 'Sai = bạn mất quyền bắt giữ (không bị loại).' : 'Sai = bạn bị loại.'), 'Once: arrest 1 player. If they are the Accomplice, you win. ' + (c.policeWrong === 'SAFE' ? 'If not, you lose the power (you stay in).' : 'If not, you are out.')],
    accomplice: [`Xem NGHI PHẠM${c.accWeapon ? ' + HUNG KHÍ' : ''}.${c.accWithhold ? ' 1 lần giấu lá.' : ' Không được giấu lá.'} Từ vòng ${c.accSeizeTeam} (Tự do: ${c.accSeizeFfa}) đoán đúng thì thắng.`, `See SUSPECT${c.accWeapon ? ' + WEAPON' : ''}.${c.accWithhold ? ' Withhold a card once.' : ' Cannot withhold cards.'} From round ${c.accSeizeTeam} (FFA: ${c.accSeizeFfa}) seize the answer to win.`]
  };
  return m[r] ? m[r][en ? 1 : 0] : '';
}
const cname = id => BY[id] ? esc(LN(BY[id])) : '';

// ---------- network ----------
async function api(type, data = {}) {
  const r = await fetch('/api/action', { method: 'POST', body: JSON.stringify({ ...data, type, code: S.session.code, token: S.session.token }) });
  const j = await r.json();
  if (j.error) toast(j.error.vi, j.error.en);
  return j;
}
function saveSession(s) { S.session = s; localStorage.mm_session = JSON.stringify(s); }
function stopLive() { if (S.es) S.es.close(); S.es = null; if (S.poll) clearInterval(S.poll); S.poll = null; }
function leave() { if (S.session) fetch('/api/leave', { method: 'POST', keepalive: true, body: JSON.stringify({ code: S.session.code, token: S.session.token }) }).catch(() => {}); stopLive(); S.session = null; S.v = null; S.raw = ''; localStorage.removeItem('mm_session'); render(); }
function applyRaw(txt) {
  if (txt === S.raw) return; S.raw = txt;
  const k = txt.replace(/"(left|turnLeft|ansLeft)":[0-9.]+/g, '"$1":0'); S.recvAt = Date.now();
  if (k === S.rawKey && S.v) { S.v = JSON.parse(txt); return; }
  S.rawKey = k; S.v = JSON.parse(txt); onState();
}
function cdVal(path) { let o = S.v; for (const p of path.split('.')) { if (!o) return null; o = o[p]; } return typeof o === 'number' ? o : null; }
setInterval(() => document.querySelectorAll('.cd').forEach(el => { const l = cdVal(el.dataset.cd); if (l === null) return; el.textContent = Math.max(0, l - (Date.now() - (S.recvAt || Date.now())) / 1000).toFixed(el.dataset.int ? 0 : 1) + 's'; }), 200);
async function pollOnce() {
  if (!S.session) return;
  const { code, token } = S.session;
  try {
    const r = await fetch(`/api/state?code=${code}&token=${token}`, { cache: 'no-store' });
    if (r.status === 404) { toast('Phòng không còn tồn tại.', 'That room no longer exists.'); return leave(); }
    if (r.ok) applyRaw(await r.text());
  } catch (e) {}
}
function connect() {
  stopLive();
  const { code, token } = S.session;
  // Cloudflare Quick Tunnels do not support Server-Sent Events, so poll there.
  const tunnel = /trycloudflare\.com$/i.test(location.hostname);
  if (!tunnel && window.EventSource) {
    S.es = new EventSource(`/api/events?code=${code}&token=${token}`);
    S.es.onmessage = e => applyRaw(e.data);
    S.es.onerror = () => { pollOnce(); };
  }
  pollOnce();
  S.poll = setInterval(pollOnce, tunnel ? 1500 : 5000);
}
async function createRoom() {
  const r = await fetch('/api/create', { method: 'POST', body: JSON.stringify({ acct: S.acct && S.acct.acct, name: S.guest }) }); const j = await r.json();
  if (j.error) { if (r.status === 401) authLost(); return toast(j.error.vi, j.error.en); } saveSession(j); connect();
}
async function joinRoom() {
  const code = $('#code').value.trim().toUpperCase();
  const r = await fetch('/api/join', { method: 'POST', body: JSON.stringify({ acct: S.acct && S.acct.acct, name: S.guest, code }) }); const j = await r.json();
  if (j.error) { if (r.status === 401) authLost(); return toast(j.error.vi, j.error.en); } saveSession(j); connect();
}

// ---------- account (stored on the host PC) ----------
try { S.acct = JSON.parse(localStorage.mm_acct || 'null'); } catch (e) { S.acct = null; }
S.authTab = 'login'; S.me = null; S.guest = localStorage.mm_guest || '';
function authLost() { S.acct = null; S.me = null; localStorage.removeItem('mm_acct'); render(); }
async function loadMe() {
  if (!S.acct) return render();
  try { const r = await fetch('/api/me?acct=' + encodeURIComponent(S.acct.acct)); if (r.status === 401) return authLost(); if (r.ok) { S.me = await r.json(); S.acct.name = S.me.name; } } catch (e) {}
  render();
}
function setAuthTab(t) { S.authTab = t; render(); }
function doGuest() {
  const name = $('#an').value.replace(/[<>&"'\\/]/g, '').trim().slice(0, 16);
  if (name.length < 2) return toast('Tên cần ít nhất 2 ký tự.', 'Name needs at least 2 characters.');
  S.guest = name; localStorage.mm_guest = name; render();
}
function leaveGuest() { S.guest = ''; localStorage.removeItem('mm_guest'); render(); }
async function doAuth() {
  if (S.authTab === 'guest') return doGuest();
  const name = $('#an').value, password = $('#ap').value;
  const r = await fetch('/api/' + (S.authTab === 'reg' ? 'register' : 'login'), { method: 'POST', body: JSON.stringify({ name, password }) }); const j = await r.json();
  if (j.error) return toast(j.error.vi, j.error.en);
  S.acct = { acct: j.acct, name: j.name }; localStorage.mm_acct = JSON.stringify(S.acct); loadMe();
}
async function logoutAcct() { try { await fetch('/api/logout', { method: 'POST', body: JSON.stringify({ acct: S.acct.acct }) }); } catch (e) {} closeModal(); authLost(); }
async function changePw() {
  const r = await fetch('/api/password', { method: 'POST', body: JSON.stringify({ acct: S.acct.acct, oldPassword: $('#opw').value, newPassword: $('#npw').value }) }); const j = await r.json();
  if (j.error) return toast(j.error.vi, j.error.en); $('#opw').value = ''; $('#npw').value = ''; toast('Đã đổi mật khẩu.', 'Password changed.');
}
const pct = (w, p) => p ? Math.round(100 * w / p) + '%' : '–';
function showProfile() {
  const m = S.me; if (!m) return;
  const st = m.stats, en = S.lang === 'en';
  const modes = Object.entries(st.byMode).map(([k, x]) => `<tr><td>${k === 'ultima' ? 'Ultima' : T('Cổ điển', 'Classic')}</td><td>${x.played}</td><td>${x.won}</td><td>${pct(x.won, x.played)}</td></tr>`).join('');
  const roles = Object.entries(st.byRole).map(([k, x]) => `<tr><td>${ROLES[k] ? esc(LN(ROLES[k])) : '–'}</td><td>${x.played}</td><td>${x.won}</td><td>${pct(x.won, x.played)}</td></tr>`).join('');
  const games = m.games.map(g => { const me = g.players.find(p => p.name.toLowerCase() === m.name.toLowerCase()) || {}; return `<div style="margin:4px 0">${me.won ? '🏆' : '✖'} ${new Date(g.t).toLocaleDateString(en ? 'en-US' : 'vi-VN')} · ${g.mode === 'ultima' ? 'Ultima' : T('Cổ điển', 'Classic')} · ${ROLES[me.role] ? esc(LN(ROLES[me.role])) : ''}</div>`; }).join('') || `<div class="tip">${T('Chưa có ván nào.', 'No games yet.')}</div>`;
  const tb = (rows) => rows ? `<table style="width:100%;text-align:left;margin:6px 0"><tr><th></th><th>${T('Ván', 'Played')}</th><th>${T('Thắng', 'Won')}</th><th>%</th></tr>${rows}</table>` : '';
  $('#modal').innerHTML = `<div class="back" onclick="if(event.target===this)closeModal()"><div class="box"><h3>👤 ${esc(m.name)}</h3>
  <p><b>${st.played}</b> ${T('ván', 'games')} · <b>${st.won}</b> ${T('thắng', 'won')} · <b>${pct(st.won, st.played)}</b></p>${tb(modes)}${tb(roles)}
  <h3 style="font-size:16px;margin-top:12px">${T('Ván gần đây', 'Recent games')}</h3>${games}
  <h3 style="font-size:16px;margin-top:12px">${T('Đổi mật khẩu', 'Change password')}</h3>
  <input type="password" id="opw" placeholder="${T('Mật khẩu cũ', 'Old password')}"><div style="height:6px"></div><input type="password" id="npw" placeholder="${T('Mật khẩu mới', 'New password')}">
  <div class="row" style="margin-top:8px"><button class="btn sec" onclick="changePw()">${T('Đổi', 'Change')}</button><button class="btn sec" onclick="logoutAcct()">${T('Đăng xuất', 'Log out')}</button><button class="btn" onclick="closeModal()">${T('Đóng', 'Close')}</button></div>
  <p class="tip" style="font-size:12px">${T('Dữ liệu được lưu trên máy tính của chủ game, không đưa lên internet.', 'Data is saved on the game host’s computer, not uploaded anywhere.')}</p></div></div>`;
}

// ---------- state hooks ----------
function nbKey() { return `mm_nb_${S.session.code}_${S.session.id}`; }
function onState() {
  const v = S.v;
  if (v.phase === 'play') {
    const gk = 'mm_game_' + v.code, sig = (v.hand || []).join(',');
    if (localStorage.getItem(gk) !== sig) { localStorage.setItem(gk, sig); S.nb = {}; localStorage.removeItem(nbKey()); S.sel = { s: null, w: null, l: null }; S.shownRole = false; S.prevSeen = v.seen.length; S.lastAns = null; }
  }
  if (v.phase === 'play') {
    const h = (v.hist || [])[(v.hist || []).length - 1], key = h && h.ans ? h.n + ':' + h.ans : '';
    if (key && key !== S.lastAns && S.prevPhase === 'play' && S.lastAns !== undefined) flyBack(h);
    S.lastAns = key || (h ? h.n + ':' : '');
  }
  if (v.phase === 'play' && !S.shownRole) { S.shownRole = true; const fk = 'mm_intro_' + v.code + '_' + (v.hand || []).join(''); if (!sessionStorage.getItem(fk)) { sessionStorage.setItem(fk, 1); showHandIntro(); } }
  if (v.phase === 'play' && S.prevPhase === 'play' && v.seen.length > S.prevSeen) { const s = v.seen[v.seen.length - 1]; setTimeout(() => revealCard(s.card, s.byName), 1700); }
  if (v.phase === 'play') S.prevSeen = v.seen.length;
  { const la = v.lastAccuse, cur = la ? la.n : 0;
    if (S.seenAcc === undefined || !la) S.seenAcc = cur;
    else if (cur > S.seenAcc) { S.seenAcc = cur; showAccuseScene(la); } }
  if (v.phase !== 'play' && document.querySelector('#modal .vres')) closeModal(); // stale vote result must not cover the game-over screen
  S.prevPhase = v.phase;
  render();
}
function revealCard(id, by) {
  let el = document.getElementById('reveal'); if (el) el.remove();
  el = document.createElement('div'); el.id = 'reveal';
  el.innerHTML = `<div class="rv-box"><div class="rv-t">${T(`${esc(by)} cho bạn xem`, `${esc(by)} shows you`)}</div><div class="rv-flip"><div class="rv-in"><div class="rv-back"><span>?</span></div><div class="rv-front">${cardHTML(id, 1)}</div></div></div><div class="rv-n">${cname(id)}</div><div class="rv-h">${T('Chạm để đóng', 'Tap to close')}</div></div>`;
  el.onclick = () => { el.classList.add('out'); setTimeout(() => el.remove(), 350); };
  document.body.appendChild(el);
  setTimeout(() => { if (el.isConnected) el.onclick(); }, 5000);
}
function nbLoad() { try { S.nb = JSON.parse(localStorage.getItem(nbKey()) || '{}'); } catch (e) { S.nb = {}; } }

// ---------- modals ----------
function closeModal() { $('#modal').innerHTML = ''; }
function zoomCard(id) { $('#modal').innerHTML = `<div class="back" onclick="closeModal()"><div class="zoomc">${cardHTML(id, Math.min(1.3, (innerHeight - 120) / 325, (innerWidth - 40) / 232))}<div class="zh">${T('Chạm để đóng', 'Tap to close')}</div></div></div>`; }
function showHandIntro() {
  const v = S.v; if (!v) return;
  $('#modal').innerHTML = `<div class="back intro"><div class="box wide"><h2>${T('Manh mối trong tay bạn', 'Clues in your hand')}</h2><div class="sub"><b>${T('Không phải đáp án', 'Not the answer')}</b>, ${T('sổ tay đã gạch.', 'already crossed out in your notebook.')}</div><div class="hgrid">${v.hand.map((id, i) => `<div class="hc" style="animation-delay:${i * 0.12}s">${cardHTML(id, innerWidth < 600 ? 0.4 : 0.62)}</div>`).join('')}</div><div class="tipbox"><b>${T('Mẹo:', 'Tip:')}</b> ${T('hỏi về những lá chưa bị gạch.', 'ask about cards that are not crossed out.')}</div><button class="btn big" onclick="closeModal();api('ready');${v.myRole ? 'showRole()' : ''}">${v.myRole ? T('Xem vai trò bí mật', 'See my secret role') : T('Bắt đầu', 'Start')}</button></div></div>`;
}
function showRole() {
  const v = S.v; if (!v || !v.myRole) return;
  const sec = v.secrets.map(id => cardHTML(id, 0.55)).join('');
  const why = v.myRole === 'witness' ? T('Bạn đã thấy hiện trường: đây là ĐỊA ĐIỂM của vụ án.', 'You saw the scene: this is the crime LOCATION.')
    : v.myRole === 'accomplice' && v.ult ? T('Bạn biết Hung thủ (NGHI PHẠM); từ vòng 5 bạn biết thêm HUNG KHÍ. Từ vòng 4 có thể chiếm đáp án (sai thì bị loại). Chỉ được bỏ phiếu từ vòng 5.', 'You know the Murderer (SUSPECT); from round 5 you also learn the WEAPON. You may seize the answer from round 4 (wrong = out). You may only vote from round 5.')
    : v.myRole === 'accomplice' ? T(`Bạn biết Hung thủ (NGHI PHẠM)${v.cfg.accWeapon ? ' và HUNG KHÍ' : ''} của vụ án. Chỉ được chiếm đáp án từ vòng ${v.teamMode ? v.cfg.accSeizeTeam : v.cfg.accSeizeFfa}.${v.cfg.accWithhold ? '' : ' Không được giấu lá.'}`, `You know the Murderer (SUSPECT)${v.cfg.accWeapon ? ' and the WEAPON' : ''}. You may seize the answer from round ${v.teamMode ? v.cfg.accSeizeTeam : v.cfg.accSeizeFfa}.${v.cfg.accWithhold ? '' : ' You cannot withhold cards.'}`) : '';
  $('#modal').innerHTML = `<div class="back" onclick="if(event.target===this)closeModal()"><div class="box"><h3 style="margin-bottom:10px">${T('Vai trò bí mật của bạn', 'Your secret role')}</h3><div class="row" style="align-items:flex-start;justify-content:center">${roleHTML(v.myRole, 0.9, v.teamMode)}</div>${sec ? `<div style="margin-top:12px">${why}</div><div class="cards" style="margin-top:8px;justify-content:center">${sec}</div>` : ''}<div style="margin-top:14px;text-align:center"><button class="btn" onclick="closeModal()">${T('Đã hiểu — ẩn đi', 'Got it — hide')}</button></div></div></div>`;
}
function askConfirm(o) {
  S.cfmCb = o.cb;
  $('#modal').innerHTML = `<div class="back cfm" onclick="if(event.target===this)closeModal()"><div class="box cfmbox ${o.danger ? 'danger' : ''}"><h3>${o.title}</h3>${o.html || ''}<div class="cfmbar"><button class="btn sec" onclick="closeModal()">${o.cancel || T('Hủy', 'Cancel')}</button><button class="btn ${o.danger ? 'red' : ''}" onclick="closeModal();S.cfmCb&&S.cfmCb()">${o.ok || 'OK'}</button></div></div></div>`;
}
function leaveAsk() { askConfirm({ title: T('Rời phòng?', 'Leave room?'), html: `<p class="cfmw">${T('Bạn sẽ thoát khỏi ván đang chơi.', 'You will leave the current game.')}</p>`, ok: T('Rời phòng', 'Leave'), danger: true, cb: leave }); }
function arrestAsk() {
  const safe = S.v.cfg.policeWrong === 'SAFE';
  askConfirm({ title: T('Bắt giữ Đồng phạm?', 'Arrest the Accomplice?'), html: `<p class="cfmw">${safe ? T('Bắt người này? Sai là mất quyền bắt giữ.', 'Arrest this player? Wrong = you lose the power.') : T('Bắt người này? Sai là bạn bị loại.', 'Arrest this player? Wrong = you are out.')}</p>`, ok: T('Bắt giữ', 'Arrest'), danger: true, cb: doPower });
}
function sfx(kind) {
  try {
    if (localStorage.mm_sfx === '0') return;
    const A = S.ac || (S.ac = new (window.AudioContext || window.webkitAudioContext)()), t = A.currentTime;
    const tone = (f, d, t0, type = 'sine', g = .12) => { const o = A.createOscillator(), n = A.createGain(); o.type = type; o.frequency.value = f; n.gain.setValueAtTime(0, t + t0); n.gain.linearRampToValueAtTime(g, t + t0 + .01); n.gain.exponentialRampToValueAtTime(.0001, t + t0 + d); o.connect(n); n.connect(A.destination); o.start(t + t0); o.stop(t + t0 + d + .05); };
    if (kind === 'thud') tone(90, .28, 0, 'triangle', .3);
    else if (kind === 'drum') for (let i = 0; i < 11; i++) tone(75 + i * 5, .09, i * .13, 'triangle', .12 + i * .012);
    else if (kind === 'right') [523, 659, 784, 1047].forEach((f, i) => tone(f, .5, i * .13, 'triangle', .14));
    else if (kind === 'wrong') { tone(196, .4, 0, 'sawtooth', .1); tone(147, .7, .22, 'sawtooth', .1); }
  } catch (e) {}
}
function closeAccuse() { const el = document.getElementById('accscene'); if (!el) return; (el._tm || []).forEach(clearTimeout); el.classList.add('out'); setTimeout(() => el.remove(), 350); }
function showAccuseScene(la) {
  const v = S.v, P = v.players, by = P.find(p => p.id === la.by), bi = P.findIndex(p => p.id === la.by), me = la.by === v.me;
  const who = me ? T('Bạn', 'You') : esc(by ? by.name : '?'), sc = Math.max(0.36, Math.min(0.62, (innerWidth - 40) / 740));
  const old = document.getElementById('accscene'); if (old) { (old._tm || []).forEach(clearTimeout); old.remove(); }
  const el = document.createElement('div'); el.id = 'accscene'; el.className = 'accs'; el._tm = [];
  el.innerHTML = `<div class="rays"></div><div class="beam"></div><div class="accw"><div class="acctop"><span class="aav">${avatar(bi < 0 ? 0 : bi, 72)}</span><h2>${T(`${who} buộc tội!`, me ? 'You accuse!' : `${who} accuses!`)}</h2></div><div class="acccards">${[la.s, la.w, la.l].map((id, i) => `<div class="ac">${cardHTML(id, sc)}</div>`).join('')}</div><div class="accmsg">${T('Hồ sơ mật đang được mở…', 'The sealed file is being opened…')}</div><div class="accverdict"></div></div><button class="btn sec accskip" onclick="closeAccuse()">${T('Bỏ qua', 'Skip')} ▸</button><div class="flash"></div>`;
  document.body.appendChild(el);
  const at = (ms, f) => el._tm.push(setTimeout(f, ms)), cs = el.querySelectorAll('.ac');
  [900, 1700, 2500].forEach((ms, i) => at(ms, () => { cs[i].classList.add('in'); sfx('thud'); }));
  at(3500, () => { el.querySelector('.accmsg').classList.add('on'); sfx('drum'); });
  at(5100, () => {
    const vd = el.querySelector('.accverdict'), msg = el.querySelector('.accmsg'); msg.classList.remove('on'); msg.style.opacity = 0;
    if (la.res === 'right') {
      el.classList.add('right'); sfx('right');
      vd.innerHTML = `<div class="vt">${T('ĐÚNG RỒI!', 'CORRECT!')}</div><div class="vs">${T(`${who} đã tìm ra đáp án!`, me ? 'You found the answer!' : `${who} found the answer!`)}</div>`;
      for (let i = 0; i < 46; i++) { const c = document.createElement('i'); c.className = 'cf'; c.style.cssText = `left:${Math.random() * 100}%;background:${['#ffd36b', '#e0484f', '#4fb3a0', '#8fa8ff', '#fff'][i % 5]};--d:${2.2 + Math.random() * 2}s;animation-delay:${Math.random() * .8}s;transform:rotate(${Math.random() * 360}deg)`; el.appendChild(c); }
    } else {
      el.classList.add('wrong'); sfx('wrong');
      vd.innerHTML = `<div class="vt">${T('SAI RỒI!', 'WRONG!')}</div><div class="vs">${la.res === 'free' ? T(`${who} sai, nhưng Thám tử còn 1 lượt thử lại.`, me ? 'Wrong, but as Detective you get a free retry.' : `${who} is wrong, but the Detective gets a free retry.`) : T(`${who} bị loại.`, me ? 'You are out.' : `${who} is out.`)}</div>`;
    }
  });
  at(9200, closeAccuse);
}
function rcHTML(v) {
  const n = v.players.filter(p => v.rc.ready[p.id]).length;
  return `<div class="ovl rcw"><div class="ob"><h2>${T('Chuẩn bị bắt đầu', 'Get ready')}</h2><p>${T('Xem bài và vai trò của bạn, rồi bấm Sẵn sàng. Ván bắt đầu khi mọi người sẵn sàng.', 'Check your cards and role, then press Ready. The game starts when everyone is ready.')}</p><div class="rcl">${v.players.map((p, i) => `<div class="rcp ${v.rc.ready[p.id] ? 'ok' : ''}">${avatar(i, 44)}<b>${p.id === v.me ? T('Bạn', 'You') : esc(p.name)}</b><i>${v.rc.ready[p.id] ? '✓ ' + T('Sẵn sàng', 'Ready') : '… ' + T('Đang xem', 'Looking')}</i></div>`).join('')}</div><div class="rcn">${n}/${v.players.length} ${T('sẵn sàng', 'ready')} · <span class="cd" data-cd="rc.left" data-int="1"></span></div>${v.rc.mine ? `<div class="en">${T('Đang chờ những người còn lại…', 'Waiting for the others…')}</div>` : `<button class="btn big" onclick="api('ready')">${T('Sẵn sàng!', "I'm ready!")}</button><div style="margin-top:8px"><button class="btn sec" onclick="showHandIntro()">${T('Xem lại bài', 'Look at my cards again')}</button></div>`}</div></div>`;
}
function showVoteResult() {
  const v = S.v, lv = v.ult && v.ult.lastVote; if (!lv || v.phase !== 'play') return;
  const nm = id => id === v.me ? T('Bạn', 'You') : esc((v.players.find(p => p.id === id) || {}).name);
  $('#modal').innerHTML = `<div class="back" onclick="closeModal()"><div class="box vres"><h3>🗳️ ${T('Kết quả họp làng', 'Village vote result')}</h3><table class="vtbl">${(() => { const cnt = {}; Object.values(lv.votes).forEach(b => { if (b !== 'abstain') cnt[b] = (cnt[b] || 0) + 1; }); const mx = Math.max(0, ...Object.values(cnt)); return Object.entries(lv.votes).map(([a, b]) => `<tr class="${mx && cnt[b] === mx ? 'top' : ''}"><td>${nm(a)}</td><td>→ ${b === 'abstain' ? T('Bỏ qua', 'Abstain') : `${nm(b)} <small>(${cnt[b]})</small>`}</td></tr>`).join(''); })()}</table><div class="win" style="font-size:18px;margin-top:10px">${lv.jailed ? T(`${nm(lv.jailed)} bị giam và bị loại!`, `${nm(lv.jailed)} is jailed and out!`) : T('Không ai bị giam.', 'Nobody is jailed.')}</div><div style="text-align:center;margin-top:10px"><button class="btn" onclick="closeModal()">OK</button></div></div></div>`;
}
function showRules() {
  const v = S.v;
  if (v && (v.ult || (v.phase === 'lobby' && v.settings.game === 'ultima'))) {
    const en = S.lang === 'en', P = (a, b) => `<p>${en ? b : a}</p>`;
    const hard = v.ult ? v.ult.hard : v.settings.ulevel !== 'normal' && v.players.length >= 6;
    const roles = hard ? ['detective', 'forensic', 'police', 'witness', 'villager', 'accomplice'].map(r => `<div style="margin:6px 0"><b>${esc(LN(ROLES[r]))}</b><div>${esc(ultRoleText(r))}</div></div>`).join('') : '';
    const acts = hard ? Object.entries(ACT).map(([t, a]) => `<div style="margin:5px 0">${a.i} <b>${esc(en ? a.en : a.vi)}</b>: ${esc(en ? a.de : a.dv)}</div>`).join('') : '';
    $('#modal').innerHTML = `<div class="back" onclick="if(event.target===this)closeModal()"><div class="box"><h3>Ultima ${hard ? T('Khó', 'Hard') : T('Bình thường', 'Normal')}</h3>
    ${P('Hồ Sơ Mật: mỗi ván có 1 nghi phạm, 1 hung khí, 1 địa điểm bí mật. Đưa giả thuyết; người kế tiếp có lá trùng sẽ bí mật cho bạn xem 1 lá. Khi chắc chắn thì buộc tội: sai là bị loại, bài của bạn được lật cho cả bàn.', 'Secret case file: each game hides 1 suspect, 1 weapon, 1 location. Suggest; the next player holding a matching card secretly shows you 1. When sure, accuse: wrong = you are out and your cards are revealed to the table.')}
    ${hard ? P('Mỗi lượt có 90 giây. Chơi thẻ hành động tuỳ ý (mỗi lá chờ 5 giây để người khác Phản đối), tối đa 1 giả thuyết (2 nếu có Giả thuyết thêm), buộc tội tuỳ chọn, rồi kết thúc lượt: rút 1 thẻ hành động từ chồng bằng chứng (trừ khi đã Lánh mặt hoặc Đổ tội). Hết giờ: máy tự rút 1 lá và kết thúc lượt.', 'Each turn lasts 90 seconds. Play any action cards (each waits 5 seconds for a Counter), at most 1 suggestion (2 with Extra suggestion), optionally accuse, then end the turn: draw 1 action card from the evidence pile (unless you played Lie low or Frame). Out of time: the game draws 1 card and ends your turn.') : P('Mức Bình thường: không vai trò, không thẻ hành động. Mỗi lượt có 45 giây; hết giờ máy tự kết thúc lượt. Lượt kết thúc ngay sau khi giả thuyết được trả lời. Người cuối cùng còn lại thắng; hết số vòng mà chưa ai đúng thì không ai thắng.', 'Normal: no roles, no action cards. Each turn lasts 45 seconds; when time runs out the turn ends automatically. The turn ends right after the suggestion is answered. Last one standing wins; if the round limit passes with no correct accusation, nobody wins.')}
    ${hard ? `<h4>${T('Vai trò', 'Roles')}</h4>${roles}<h4>${T('Thẻ hành động', 'Action cards')}</h4>${acts}
    ${P('Họp làng: từ cuối vòng 2, sau lượt người cuối, cả làng bỏ phiếu giam 1 người (cần hơn một nửa số người còn lại). Đồng phạm chưa được bỏ phiếu trước vòng 5.', 'Village meeting: from the end of round 2, after the last player, everyone votes to jail 1 player (more than half of those remaining). Accomplices cannot vote before round 5.')}
    ${P('Phe Thiện thắng khi một người Thiện buộc tội đúng hoặc loại hết Đồng phạm. Phe Ác thắng khi hết chồng bằng chứng (khoảng vòng 6–7), khi số Đồng phạm bằng hoặc nhiều hơn người Thiện (từ vòng 3), hoặc khi một Đồng phạm chiếm đáp án đúng từ vòng 4.', 'Good wins when a Good player accuses correctly or all Accomplices are out. Bad wins when the evidence pile runs out (around round 6-7), when Accomplices equal or outnumber Good players (from round 3), or when an Accomplice seizes the correct answer from round 4.')}` : ''}
    <div style="text-align:center;margin-top:12px"><button class="btn" onclick="closeModal()">OK</button></div></div></div>`;
    return;
  }
  const rs = ['detective', 'witness', 'reporter', 'police', 'innocent', 'accomplice', 'murderer'].map(id => `<div style="margin:8px 0"><b>${esc(LN(ROLES[id]))}</b><div>${esc(classicRoleText(id) || (S.lang === 'en' ? ROLES[id].ab_en : ROLES[id].ab_vi))}</div></div>`).join('');
  $('#modal').innerHTML = `<div class="back" onclick="if(event.target===this)closeModal()"><div class="box"><h3>${T('Luật chơi', 'How to play')}</h3>
  <p>${T('Mỗi lượt: đưa ra một giả thuyết (nghi phạm + hung khí + địa điểm). Người kế tiếp có ít nhất một lá trùng sẽ bí mật cho bạn xem 1 lá. Khi chắc chắn, buộc tội: đúng thì thắng, sai thì bị loại (vẫn phải cho xem bài). Mỗi lượt có 45 giây; hết giờ lượt tự chuyển (đồng hồ dừng khi đang trả lời giả thuyết).', 'Each turn: make a suggestion (suspect + weapon + location). The next player holding a matching card secretly shows you one. When you are sure, accuse: right wins, wrong eliminates you (you still show cards). Each turn lasts 45 seconds; when time runs out the turn passes automatically (the clock pauses while a suggestion is being answered).')}</p>
  <p>${v && v.rolesOn && !v.teamMode ? T('Chế độ Một mình: không chia phe. Ai buộc tội đúng đầu tiên thắng một mình; sai thì bị loại. Còn lại một người cuối cùng thì người đó thắng. Hết số vòng mà chưa ai đúng thì không ai thắng. Vai trò vẫn có quyền như bình thường.', 'Free-for-all: no teams. The first correct accusation wins alone; a wrong one eliminates you. The last player standing wins. If the round limit passes, nobody wins. Roles keep their powers.') : T('Có vai trò: phe Thiện thắng khi có người buộc tội đúng. Đồng phạm thắng nếu hết số vòng mà chưa ai đúng, nếu phe Thiện bị loại hết, hoặc nếu Đồng phạm tự đoán đúng đáp án (chiếm đáp án). Đồng phạm bị loại thì phe Thiện thắng.', 'With roles: Good wins on a correct accusation. The Accomplice wins if the round limit passes, all Good players are out, or the Accomplice seizes the right answer. If the Accomplice is eliminated, Good wins.')}</p>${rs}
  <div style="text-align:center;margin-top:12px"><button class="btn" onclick="closeModal()">OK</button></div></div></div>`;
}
function toggleNB() { S.nbOpen = !S.nbOpen; render(); }

// ---------- notebook ----------
const AVC = [['#F2C9A0', '#2A2A33', '#2E9D7B'], ['#E8B792', '#7A3A1C', '#C23B3B'], ['#F6D3B3', '#E3B94E', '#23366B'], ['#C98F63', '#1B1A2E', '#8B5CF6'], ['#EBC19C', '#B3401E', '#E3B94E'], ['#D9A073', '#3A2A20', '#0EA5A5'], ['#F0C8A8', '#8A5A2B', '#D97706'], ['#B87B52', '#111827', '#DB2777'], ['#E9BE98', '#5B3A29', '#4D7C0F'], ['#CF9468', '#C9C2B8', '#1D4ED8'], ['#F4D2B6', '#7C2D12', '#0F766E'], ['#C08560', '#2B2B2B', '#9333EA']];
function avatar(i, px = 56) {
  const [sk, hr, sh] = AVC[i % AVC.length];
  return `<svg viewBox="0 0 56 56" width="${px}" height="${px}" style="display:block;border-radius:10px;background:#cfe3d6"><rect width="56" height="56" fill="${sh}" fill-opacity=".35"/><path d="M6 56 Q8 40 28 38 Q48 40 50 56Z" fill="${sh}"/><rect x="23" y="32" width="10" height="9" fill="${sk}"/><ellipse cx="28" cy="24" rx="12" ry="13" fill="${sk}"/><path d="M15 22 Q16 8 28 8 Q41 8 41 22 Q36 14 28 15 Q20 14 15 22Z" fill="${hr}"/><circle cx="23" cy="25" r="1.8" fill="#1B1A2E"/><circle cx="33" cy="25" r="1.8" fill="#1B1A2E"/><path d="M24 31 Q28 34 32 31" stroke="#8A3A32" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>`;
}
function computeNB(useManual = true) {
  const v = S.v, P = v.players, me = v.me;
  const cells = {}, holder = {}, solved = {};
  const all = [...CARDS.s, ...CARDS.w, ...CARDS.l].map(c => c.id);
  all.forEach(id => (cells[id] = {}));
  const setHas = (c, p) => { holder[c] = p; cells[c][p] = 'has'; };
  (v.hand || []).forEach(c => setHas(c, me));
  const seenSet = {};
  (v.seen || []).forEach(s => { seenSet[s.card + '|' + s.by] = 1; if (!holder[s.card]) setHas(s.card, s.by); });
  if (v.ult) Object.entries(v.ult.revealed || {}).forEach(([pid, r]) => (r.hand || []).forEach(c => { if (!holder[c]) setHas(c, pid); }));
  (v.secrets || []).forEach(c => (solved[c] = true));
  if (useManual) Object.entries(S.nb || {}).forEach(([k, val]) => { // your own marks feed the deduction
    const [c, p] = k.split('|'); if (!cells[c] || !P.some(x => x.id === p)) return;
    if (val === 'v' && !holder[c] && !solved[c] && cells[c][p] !== 'no') setHas(c, p);
    else if (val === 'x' && !cells[c][p]) cells[c][p] = 'no';
  });
  const hist = v.hist || [];
  for (let it = 0; it < 6; it++) {
    let ch = false;
    const mark = (c, p, val) => { if (!cells[c][p]) { cells[c][p] = val; ch = true; } };
    // passed = does not hold any of the three (a False-testimony pass proves nothing)
    hist.forEach(h => h.passed.forEach(p => { if (!(h.ft || []).includes(p)) [h.s, h.w, h.l].forEach(c => { if (cells[c][p] !== 'has') mark(c, p, 'no'); }); }));
    // known holder => everyone else no
    all.forEach(c => { if (holder[c]) P.forEach(p => { if (p.id !== holder[c]) mark(c, p.id, 'no'); }); });
    // solution cards: nobody holds them
    all.forEach(c => { if (solved[c]) P.forEach(p => mark(c, p.id, 'no')); });
    // full hands
    P.forEach(p => { const n = all.filter(c => cells[c][p.id] === 'has').length; if (n >= p.cards) all.forEach(c => mark(c, p.id, 'no')); });
    // answered suggestions
    hist.forEach(h => {
      if (!h.ans) return; const d = h.ans, cs = [h.s, h.w, h.l];
      if (cs.some(c => cells[c][d] === 'has')) return;
      const cand = cs.filter(c => cells[c][d] !== 'no' && (!holder[c] || holder[c] === d) && !solved[c]);
      if (cand.length === 1) { setHas(cand[0], d); ch = true; }
      else cand.forEach(c => { if (!cells[c][d]) { cells[c][d] = 'maybe'; ch = true; } });
    });
    // a card nobody can hold (all players no) => answer
    const secCat = c => (v.secrets || []).some(x => x[0] === c[0] && x !== c); // never star a card against a role secret
    all.forEach(c => { if (!holder[c] && !solved[c] && !secCat(c) && P.every(p => cells[c][p.id] === 'no')) { solved[c] = true; ch = true; } });
    // last unknown in category => answer
    for (const k of ['s', 'w', 'l']) {
      const un = CARDS[k].map(c => c.id).filter(c => !holder[c]);
      if (un.length === 1 && !solved[un[0]] && !secCat(un[0])) { solved[un[0]] = true; ch = true; }
    }
    if (!ch) break;
  }
  return { cells, holder, solved, seenSet };
}
function histHTML() {
  const v = S.v, P = v.players, f = S.histF || null, nm = id => (P.find(p => p.id === id) || {}).name || '?';
  const chip = id => `<span class="hch"><i class="mini">${avatar(P.findIndex(p => p.id === id), 18)}</i>${id === v.me ? T('Bạn', 'You') : esc(nm(id))}</span>`;
  const filt = `<div class="hfil"><button class="${!f ? 'on' : ''}" onclick="S.histF=null;render()">${T('Tất cả', 'All')}</button>${P.map((p, i) => `<button class="${f === p.id ? 'on' : ''}" onclick="S.histF='${p.id}';render()">${avatar(i, 26)}</button>`).join('')}</div>`;
  const list = (v.hist || []).filter(h => !f || h.by === f).slice().reverse();
  const row = h => {
    const cards = [h.s, h.l, h.w].map(id => `<span class="hcard k${id[0]}"><i>${BY[id].svg}</i><b>${esc(cname(id))}</b></span>`).join('');
    const res = [...(h.passed || []).map(id => `<span class="hr no">${esc(id === v.me ? T('Bạn', 'You') : nm(id))} ✗</span>`), h.ans ? `<span class="hr yes">${esc(h.ans === v.me ? T('Bạn', 'You') : nm(h.ans))} ✓</span>` : h.done ? `<span class="hr none">${T('Không ai có', 'No one had any')}</span>` : `<span class="hr wait">…</span>`].join('');
    return `<div class="hrow"><div class="hwho">${avatar(P.findIndex(p => p.id === h.by), 34)}<span><b>${h.by === v.me ? T('Bạn', 'You') : esc(nm(h.by))}</b> ${T('hỏi', 'asked')} <small>${T('Vòng', 'Rd')} ${h.round}</small></span></div><div class="hcards">${cards}</div><div class="hres">${res}</div></div>`;
  };
  return `<div class="hist">${filt}${list.length ? list.map(row).join('') : `<div class="hempty">${T('Chưa có câu hỏi nào.', 'No questions yet.')}</div>`}</div>`;
}
function notebookHTML() {
  const v = S.v, P = v.players;
  { // auto-correct: drop manual marks that contradict hard facts, or that are now implied
    const base = computeNB(false); let dirty = false;
    Object.entries(S.nb).forEach(([k, val]) => {
      const [c, p] = k.split('|'), st = base.cells[c] && base.cells[c][p];
      if (!base.cells[c] || !P.some(x => x.id === p) || st === 'has' || st === 'no' || (val === 'v' && base.holder[c] && base.holder[c] !== p) || (val === 'v' && base.solved[c])) { delete S.nb[k]; dirty = true; }
    });
    if (dirty) localStorage.setItem(nbKey(), JSON.stringify(S.nb));
  }
  const base0 = computeNB(false), { cells, holder, solved, seenSet } = computeNB(true);
  const pd = v.pending, wait = {};
  if (pd && pd.kind !== 'reveal') { const rest = [pd.disprover, ...pd.order.slice(pd.pos + 1)].filter(Boolean); [pd.s, pd.w, pd.l].forEach(c => rest.forEach(p => (wait[c + '|' + p] = 1))); }
  const nl = P.length > 7 ? 3 : P.length > 5 ? 4 : 5, short = (p, i) => { if (p.id === v.me) return T('Bạn', 'You'); const m = p.name.match(/^(.*?)[\s#]*(\d+)$/); return esc(m ? m[1].slice(0, Math.max(1, nl - m[2].length)) + m[2] : (p.name.length > nl ? p.name.slice(0, nl) : p.name)); };
  let h = `<div class="nbt n${P.length > 7 ? 'xs' : P.length > 5 ? 's' : 'm'}" style="--n:${P.length}"><div class="nbh"><span></span>${P.map((p, i) => `<span class="${p.elim ? 'el' : ''}">${avatar(i, 26)}<i>${short(p, i)}</i></span>`).join('')}</div>`;
  for (const k of ['s', 'l', 'w']) {
    h += `<div class="nbg g${k}">${T(CATN[k][0], CATN[k][1])}</div>`;
    for (const c of CARDS[k]) {
      const sol = solved[c.id], held = !!holder[c.id];
      h += `<div class="nbr ${held ? 'held' : ''} ${sol ? 'sol' : ''}"><span class="nm">${sol ? '★ ' : ''}${esc(LN(c))}</span>` + P.map(p => {
        const st = cells[c.id][p.id], man = S.nb[c.id + '|' + p.id], auto = st && !base0.cells[c.id][p.id];
        let sym = '', cl = '';
        if (man === 'v' && st === 'has') { sym = '✓'; cl = 'has man'; } else if (man === 'x' && st === 'no') { sym = '✕'; cl = 'no man'; }
        else if (st === 'has') { sym = seenSet[c.id + '|' + p.id] ? '🔍' : '✓'; cl = 'has' + (p.id === v.me ? ' me' : '') + (auto ? ' auto' : ''); } else if (st === 'no') { sym = '✕'; cl = 'no' + (auto ? ' auto' : ''); } else if (st === 'maybe') { sym = '?'; cl = 'maybe'; }
        else if (man === 'q') { sym = '?'; cl = 'maybe man'; }
        return `<button class="nbc ${cl} ${wait[c.id + '|' + p.id] ? 'wait' : ''}" onclick="nbCycle('${c.id}|${p.id}')">${sym}</button>`;
      }).join('') + '</div>';
    }
  }
  h += `</div><div class="nbl"><span><b class="has">✓</b> ${T('có lá', 'holds')}</span><span><b class="no">✕</b> ${T('không có', 'does not')}</span><span><b class="maybe">?</b> ${T('có thể có', 'maybe')}</span><span><b>★</b> ${T('đáp án', 'answer')}</span><span><s>${T('tên', 'name')}</s> ${T('đã có người giữ', 'held by someone')}</span></div>`;
  if (v.notes.length) h += `<div class="nbn">${v.notes.map(n => `<div class="note">${T(n.vi, n.en)}</div>`).join('')}</div>`;
  return h;
}
function nbCycle(id) {
  const o = ['', 'x', 'q', 'v'], cur = S.nb[id] || '';
  S.nb[id] = o[(o.indexOf(cur) + 1) % o.length];
  localStorage.setItem(nbKey(), JSON.stringify(S.nb)); render();
}
function pick(k, id) {
  S.sel[k] = S.sel[k] === id ? null : id;
  if (S.sel[k] && S.wiz) { const nx = ['s', 'l', 'w'].find(x => !S.sel[x]); S.wiz.step = nx || k; }
  render();
}
function wizOpen(mode) { S.wiz = { mode, step: 's' }; S.sel = { s: null, w: null, l: null }; render(); }
function wizClose() { S.wiz = null; S.sel = { s: null, w: null, l: null }; render(); }
function wizStep(k) { if (S.wiz) { S.wiz.step = k; render(); } }
function wizGo() { const m = S.wiz.mode; if (m === 'suggest') { doSuggest(); } else doAccuse(); }
function outSet() { // cards whose holder is already known (cannot be the answer)
  const v = S.v, nb = computeNB(), out = new Set(v.hand);
  Object.keys(nb.holder).forEach(c => out.add(c));
  return out;
}
function holderName(id) { const h = computeNB().holder[id], p = S.v.players.find(x => x.id === h); return p ? (p.id === S.v.me ? T('Bạn', 'You') : p.name) : '?'; }
function wizHTML(v) {
  const w = S.wiz, out = outSet(), mine = new Set(v.hand);
  const ord = ['s', 'l', 'w'], Q = { s: ['Ai?', 'Who?'], l: ['Ở đâu?', 'Where?'], w: ['Bằng gì?', 'With what?'] };
  const kn = { s: [T('Nghi phạm', 'Suspect'), 'NGHI PHẠM', 'SUSPECT'], l: [T('Địa điểm', 'Location')], w: [T('Hung khí', 'Weapon')] };
  const slots = ord.map(k => { const id = S.sel[k], c = id ? BY[id] : null, cur = w.step === k;
    return `<div class="slot ${cur ? 'cur' : ''} ${k}" onclick="wizStep('${k}')"><div class="sh">${T(CATN[k][0].toUpperCase(), CATN[k][1].toUpperCase())}</div><div class="sb">${c ? `<div class="sart">${c.svg}</div>` : '<span class="q">?</span>'}</div><div class="sn">${c ? esc(LN(c)) : T(Q[k][0], Q[k][1])}</div>${c ? '<i class="ok">✓</i>' : ''}</div>`; }).join('');
  const k = w.step, left = CARDS[k].filter(c => !out.has(c.id)).length;
  const lab = { s: [T('Chọn nghi phạm', 'Choose the suspect'), T('người', 'suspects')], l: [T('Chọn địa điểm', 'Choose the location'), T('nơi', 'locations')], w: [T('Chọn hung khí', 'Choose the weapon'), T('món', 'weapons')] }[k];
  const grid = CARDS[k].map(c => `<div class="wc ${S.sel[k] === c.id ? 'sel' : ''} ${out.has(c.id) ? 'out' : ''}" onclick="pick('${k}','${c.id}')">${cardHTML(c.id, 0.62)}${mine.has(c.id) ? `<b class="yours">${T('CỦA BẠN', 'YOURS')}</b>` : out.has(c.id) ? `<b class="yours known">${T('ĐÃ BIẾT', 'KNOWN')}: ${esc(holderName(c.id))}</b>` : ''}${S.sel[k] === c.id ? '<i class="tick">✓</i>' : ''}</div>`).join('');
  const seize = v.teamMode && v.myRole === 'accomplice', acc = w.mode === 'accuse';
  const go = acc ? (seize ? T('Chiếm đáp án', 'Seize the answer') : T('Buộc tội', 'Accuse')) : T('Đưa ra giả thuyết', 'Suggest');
  return `<div class="wiz"><div class="wt">${acc ? (seize ? T('Chiếm đáp án', 'Seize the answer') : T('Buộc tội', 'Accuse')) : T('Giả thuyết', 'Suggestion')}</div><div class="slots">${slots}</div>
  <div class="wp"><b>${lab[0]}</b>, ${T(`còn ${left} ${lab[1]} chưa bị loại (lá đã biết vẫn hiện, làm mờ)`, `${left} not yet ruled out (known cards stay visible, dimmed)`)}</div><div class="wgrid">${grid}</div>
  <div class="wbar"><button class="btn sec" onclick="wizClose()">${T('Quay lại', 'Back')}</button><button class="btn ${acc ? 'red' : ''}" ${selOK() ? '' : 'disabled'} onclick="wizGo()">${go}</button></div></div>`;
}
function selOK() { return S.sel.s && S.sel.w && S.sel.l; }
function doSuggest() { if (!selOK()) return toast('Chọn đủ 3 lá.', 'Pick all 3 cards.'); api('suggest', S.sel).then(j => { if (j.error) return; S.wiz = null; S.sel = { s: null, w: null, l: null }; render(); }); }
function doAccuse() {
  if (!selOK()) return toast('Chọn đủ 3 lá.', 'Pick all 3 cards.');
  const sel = { s: S.sel.s, w: S.sel.w, l: S.sel.l }, seize = S.v.teamMode && S.v.myRole === 'accomplice';
  askConfirm({ danger: true, title: seize ? T('Chiếm đáp án?', 'Seize the answer?') : T('Buộc tội?', 'Accuse?'), html: `<div class="cards cfmc">${[sel.s, sel.w, sel.l].map(id => cardHTML(id, 0.5)).join('')}</div><p class="cfmw">${T('Sai sẽ bị loại. Chắc chắn chứ?', 'Wrong = eliminated. Are you sure?')}</p>`, ok: seize ? T('Chiếm đáp án!', 'Seize it!') : T('Buộc tội!', 'Accuse!'), cb: () => api('accuse', sel).then(j => { if (j.error) return; S.wiz = null; S.sel = { s: null, w: null, l: null }; render(); }) });
}
function doEnd() { api('end'); }
function doPower() { const v = S.v; if (v.myRole === 'innocent') return api('power'); if (!S.pw.target) return toast('Chọn một người.', 'Pick a player.'); api('power', S.pw); }
function setPw(f, val) { S.pw[f] = val; }
function show(card) {
  const src = document.querySelector(`[data-cid="${card}"]`), v = S.v, pd = v.pending;
  if (src && pd) { S.flown = (v.hist[v.hist.length - 1] || {}).n; flyCard(src.getBoundingClientRect(), cardHTML(card, 1), pdTarget(pd.suggester), true); }
  api('show', { card });
}
function pdTarget(id) { const i = S.v.players.findIndex(p => p.id === id), el = document.querySelectorAll('.pstrip .pp')[i]; return el ? el.getBoundingClientRect() : { left: innerWidth / 2, top: 0, width: 10, height: 10 }; }
function flyBack(h) {
  if (S.flown === h.n && h.ans === S.v.me) { S.flown = null; return; }
  const i = S.v.players.findIndex(p => p.id === h.ans), el = document.querySelectorAll('.pstrip .pp')[i];
  const r = el ? el.getBoundingClientRect() : { left: innerWidth / 2, top: 0, width: 40, height: 40 };
  flyCard(r, null, pdTarget(h.by), false);
}
function flyCard(from, faceHTML, to, flip) {
  const W = 232, H = 325, cx = innerWidth / 2 - W / 2, cy = innerHeight / 2 - H / 2, el = document.createElement('div');
  el.className = 'flyc';
  el.innerHTML = `<div class="fi"><div class="fb"><span>?</span></div>${faceHTML ? `<div class="ff">${faceHTML}</div>` : ''}</div>`;
  el.style.cssText = `left:0;top:0;width:${W}px;height:${H}px`;
  document.body.appendChild(el);
  const sc = Math.max(0.12, Math.min(0.5, (from.width || 60) / W)), fx = from.left + (from.width - W) / 2, fy = from.top + (from.height - H) / 2;
  const tx = to.left + (to.width - W) / 2, ty = to.top + (to.height - H) / 2, ts = Math.max(0.1, Math.min(0.25, (to.width || 50) / W));
  const inner = el.firstChild;
  if (faceHTML) inner.style.transform = 'rotateY(180deg)'; // face-up first
  const T0 = `translate(${fx}px,${fy}px) scale(${sc})`, T1 = `translate(${cx}px,${cy}px) scale(1.15)`, T2 = `translate(${tx}px,${ty}px) scale(${ts})`;
  const a = el.animate([{ transform: T0, opacity: 0.9 }, { transform: T1, opacity: 1, offset: 0.35 }, { transform: T1, opacity: 1, offset: 0.65 }, { transform: T2, opacity: 0.2 }], { duration: 1600, easing: 'ease-in-out', fill: 'forwards' });
  if (faceHTML) inner.animate([{ transform: 'rotateY(180deg)' }, { transform: 'rotateY(180deg)', offset: 0.35 }, { transform: 'rotateY(0deg)', offset: 0.5 }, { transform: 'rotateY(0deg)' }], { duration: 1600, fill: 'forwards' });
  a.onfinish = () => el.remove();
}
function lie() { api('lie'); }
function setLang(l) { S.lang = l; localStorage.mm_lang = l; render(); }
function copyLink() {
  const u = `${location.origin}/?room=${S.v.code}`;
  (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(() => toast('Đã chép liên kết.', 'Link copied.')).catch(() => prompt('Link:', u));
}
function applyTheme(id) {
  const t = THEMES[id], keep = ['id'];
  for (const cid in BASEC) { const o = BY[cid]; if (!o) continue; Object.keys(o).forEach(k => { if (!keep.includes(k)) delete o[k]; }); Object.assign(o, BASEC[cid]); if (t && t.cards[cid]) Object.assign(o, t.cards[cid]); }
  S.themeApplied = id;
}
function themeNow() { return (S.v && S.v.settings && THEMES[S.v.settings.theme]) ? S.v.settings.theme : 'classic'; }
function setSettings() {
  const m = document.querySelector('input[name=mode]:checked'), g = document.querySelector('input[name=game]:checked'), l = document.querySelector('input[name=ulevel]:checked');
  const th = document.querySelector('input[name=theme]:checked');
  api('settings', { theme: th ? th.value : 'classic', roles: $('#roles') ? $('#roles').checked : true, mode: m ? m.value : 'team', maxRounds: $('#rounds') ? $('#rounds').value : S.v.settings.maxRounds, game: g ? g.value : 'classic', ulevel: l ? l.value : 'hard' });
}

// ---------- views ----------
// ---------- background music ----------
const M = { tracks: [], i: 0, a: null, on: false, muted: localStorage.mm_mute === '1', vol: +(localStorage.mm_vol || 0.35) };
function musicStart() {
  if (!M.tracks.length || M.on) return;
  M.a = new Audio(M.tracks[M.i]); M.a.volume = M.vol; M.a.muted = M.muted;
  M.a.onended = () => { M.i = (M.i + 1) % M.tracks.length; M.on = false; musicStart(); };
  M.a.play().then(() => { M.on = true; render(); }).catch(() => { M.on = false; });
}
function toggleMusic() {
  if (!M.on) { M.muted = false; localStorage.mm_mute = '0'; musicStart(); return; }
  M.muted = !M.muted; M.a.muted = M.muted; localStorage.mm_mute = M.muted ? '1' : '0'; render();
}
fetch('/api/music').then(r => r.json()).then(j => { M.tracks = j.tracks || []; if (M.tracks.length) { M.i = Math.floor(Math.random() * M.tracks.length); render(); } }).catch(() => {});
document.addEventListener('pointerdown', () => { if (!M.on && !M.muted) musicStart(); }, { once: false });
function topBar() {
  const MU = `<button class="pill" onclick="toggleMusic()" title="${T('Nhạc nền', 'Music')}">${M.on && !M.muted ? '🎵' : '🔇'}</button>`;
  const L = (k, t) => `<button class="pill ${S.lang === k ? 'on' : ''}" onclick="setLang('${k}')">${t}</button>`;
  const v = S.v;
  return `<div class="top"><h1>MurdleGamr</h1><div class="r">${v ? `<span class="pill room">${T('Phòng', 'Room')} <b>${esc(v.code)}</b></span>` : ''}${M.tracks.length ? MU : ''}<span class="seg">${L('vi', 'VI')}${L('en', 'EN')}</span>${v ? `<button class="pill rules" onclick="showRules()">${T('Luật', 'Rules')}</button><button class="pill leave" onclick="leaveAsk()">${T('Rời', 'Leave')}</button>` : ''}</div></div>`;
}
function loginView() {
  const reg = S.authTab === 'reg', guest = S.authTab === 'guest', tab = (k, t) => `<button class="ftab ${S.authTab === k ? 'on' : ''}" role="tab" aria-selected="${S.authTab === k}" onclick="setAuthTab('${k}')">${t}</button>`;
  const title = guest ? T('Vào nhanh', 'Quick entry') : reg ? T('Lập hồ sơ thám tử', 'Open a detective file') : T('Hồ sơ thám tử', 'Detective file');
  const sub = guest ? T('Chỉ cần một cái tên. Khách không có thống kê được lưu.', 'A name is all it takes. Guests don’t get saved stats.') : reg ? T('Thống kê của bạn được lưu trong hồ sơ này.', 'Your stats are kept in this file.') : T('Đăng nhập để mở lại hồ sơ của bạn.', 'Log in to reopen your file.');
  const go = guest ? T('Vào chơi', 'Play') : reg ? T('Lập hồ sơ', 'Create file') : T('Đăng nhập', 'Log in');
  return `<div class="wrap">${topBar()}<div class="home auth"><div class="dossier">
  <div class="ftabs" role="tablist">${tab('login', T('Đăng nhập', 'Log in'))}${tab('reg', T('Tạo hồ sơ', 'Sign up'))}${tab('guest', T('Khách', 'Guest'))}</div>
  <form class="sheet" onsubmit="doAuth();return false">
    <h2>${title}</h2><p class="ds">${sub}</p>
    <label class="line"><span>${T('Tên', 'Name')}</span><input type="text" id="an" maxlength="16" autocomplete="username" placeholder="Khải, Uyên…"></label>
    ${guest ? '' : `<label class="line"><span>${T('Mật khẩu', 'Password')}</span><input type="password" id="ap" autocomplete="${reg ? 'new-password' : 'current-password'}"></label>`}
    <div class="foot"><p class="tip">${guest ? '' : T('Lưu trên máy tính của chủ game, không đưa lên internet. Mật khẩu từ 4 ký tự.', 'Saved on the game host’s computer, not uploaded anywhere. Password: 4+ characters.')}</p><button type="submit" class="stamp">${go}</button></div>
  </form></div></div></div>`;
}
function homeView() {
  if (!S.acct && !S.guest) return loginView();
  if (!S.acct) {
    const room = new URLSearchParams(location.search).get('room') || '';
    return `<div class="wrap">${topBar()}<div class="home"><div class="panel"><h3 style="font-size:22px">${T('Xin chào', 'Hello')}, ${esc(S.guest)} <small style="font-size:14px;color:#a99fd0">(${T('khách', 'guest')})</small></h3>
  <div class="tip" style="margin-bottom:10px"><a href="#" onclick="leaveGuest();return false">${T('Đổi tên / Đăng nhập', 'Change name / Log in')}</a></div>
  <button class="btn" style="width:100%" onclick="createRoom()">${T('Tạo phòng mới', 'Create a new room')}</button>
  <div class="lab" style="margin-top:18px">${T('HOẶC NHẬP MÃ PHÒNG', 'OR ENTER A ROOM CODE')}</div>
  <div class="row"><input type="text" id="code" maxlength="4" value="${esc(room)}" placeholder="ABCD" style="flex:1;text-transform:uppercase"><button class="btn sec" onclick="joinRoom()">${T('Vào phòng', 'Join')}</button></div></div></div></div>`;
  }
  const room = new URLSearchParams(location.search).get('room') || '', st = S.me && S.me.stats;
  return `<div class="wrap">${topBar()}<div class="home"><div class="panel"><h3 style="font-size:22px">${T('Xin chào', 'Hello')}, ${esc(S.acct.name)}</h3>
  <div class="tip" style="margin-bottom:10px">${st ? `${st.played} ${T('ván', 'games')} · ${st.won} ${T('thắng', 'won')} · ${pct(st.won, st.played)}` : ''} <a href="#" onclick="showProfile();return false">${T('Hồ sơ', 'Profile')}</a> · <a href="#" onclick="logoutAcct();return false">${T('Đăng xuất', 'Log out')}</a></div>
  <button class="btn" style="width:100%" onclick="createRoom()">${T('Tạo phòng mới', 'Create a new room')}</button>
  <div class="lab" style="margin-top:18px">${T('HOẶC NHẬP MÃ PHÒNG', 'OR ENTER A ROOM CODE')}</div>
  <div class="row"><input type="text" id="code" maxlength="4" value="${esc(room)}" placeholder="ABCD" style="flex:1;text-transform:uppercase"><button class="btn sec" onclick="joinRoom()">${T('Vào phòng', 'Join')}</button></div></div></div></div>`;
}
function lobbyView() {
  const v = S.v, host = v.hostId === v.me, ult = v.settings.game === 'ultima', max = ult ? 12 : 6;
  const rolesOk = v.players.length >= 3, hue = (n) => { let h = 0; for (const c of n) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
  const pls = v.players.map(p => `<div class="seat ${p.connected ? '' : 'away'}"><span class="av" style="--h:${hue(p.name)}">${esc([...p.name][0] || '?').toUpperCase()}<i class="dot ${p.connected ? '' : 'off'}"></i></span><span class="sn"><b>${esc(p.name)}</b><small>${p.id === v.hostId ? '★ ' + T('chủ phòng', 'host') : p.bot ? '🤖 ' + T('máy', 'bot') : T('người chơi', 'player')}</small></span>${p.bot && host ? `<a href="#" class="x" title="${T('Xóa', 'Remove')}" onclick="api('removebot',{id:'${p.id}'});return false">✕</a>` : ''}</div>`).join('') +
    Array.from({ length: Math.max(0, max - v.players.length) }, () => `<div class="seat empty"><span class="av">+</span><span class="sn"><small>${T('Ghế trống', 'Empty seat')}</small></span></div>`).join('');
  const opt = (name, val, on, title, desc) => `<label class="opt ${on ? 'on' : ''}"><input type="radio" name="${name}" value="${val}" ${on ? 'checked' : ''} onchange="setSettings()"><span class="ot">${title}</span>${desc ? `<span class="od">${desc}</span>` : ''}</label>`;
  const themeOpts = [['classic', { icon: '🏮', vi: 'Cổ điển (tranh vẽ)', en: 'Classic (painted)' }], ...Object.entries(THEMES)].map(([id, t]) => `<label class="th ${themeNow() === id ? 'on' : ''}"><input type="radio" name="theme" value="${id}" ${themeNow() === id ? 'checked' : ''} onchange="setSettings()"><span class="ti">${t.icon}</span><span>${T(t.vi, t.en)}</span></label>`).join('');
  const rounds = `<label class="fld2">${T('Số vòng tối đa', 'Round limit')}<input type="number" id="rounds" min="4" max="20" value="${v.settings.maxRounds}" onchange="setSettings()"></label>`;
  const themeName = themeNow() === 'classic' ? T('Cổ điển', 'Classic') : (THEMES[themeNow()] ? T(THEMES[themeNow()].vi, THEMES[themeNow()].en) : '');
  let cfg;
  if (host) {
    cfg = `<div class="lab">${T('BỘ BÀI (CHỦ ĐỀ)', 'CARD THEME')}</div><div class="themes">${themeOpts}</div>
    <div class="lab">${T('LOẠI GAME', 'GAME')}</div><div class="opts">${opt('game', 'classic', !ult, T('Cổ điển', 'Classic'), T('2–6 người', '2–6 players'))}${opt('game', 'ultima', ult, 'Ultima', T('Luật v2 · 3–12 người', 'Rules v2 · 3–12 players'))}</div>`;
    if (ult) {
      cfg += `<div class="lab">${T('MỨC CHƠI', 'LEVEL')}</div><div class="opts">${opt('ulevel', 'hard', v.settings.ulevel !== 'normal', T('Khó', 'Hard'), T('Vai trò, thẻ hành động, ban đêm, họp làng (cần ≥6 người)', 'Roles, action cards, night, village vote (6+ players)'))}${opt('ulevel', 'normal', v.settings.ulevel === 'normal', T('Bình thường', 'Normal'), T('Chỉ Hồ Sơ Mật (Clue), người cuối cùng thắng', 'Clue only, last one standing wins'))}</div>`;
      if (v.settings.ulevel === 'normal' || v.players.length < 6) cfg += rounds;
      if (v.settings.ulevel !== 'normal' && v.players.length < 6) cfg += `<div class="en note">${T('Dưới 6 người: tự chơi như mức Bình thường.', 'Under 6 players: plays as Normal.')}</div>`;
    } else {
      cfg += `<div class="lab">${T('CHẾ ĐỘ', 'MODE')}</div><div class="opts">${opt('mode', 'team', v.settings.mode !== 'ffa', T('Chế độ Đội', 'Team mode'), T('Phe Thiện đấu Đồng phạm', 'Good vs the Accomplice'))}${opt('mode', 'ffa', v.settings.mode === 'ffa', T('Một mình', 'Free-for-all'), T('Ai cũng tự thắng, chỉ 1 người thắng', 'Every player alone, only 1 winner'))}</div>
      <label class="tgl"><input type="checkbox" id="roles" ${v.settings.roles ? 'checked' : ''} onchange="setSettings()"><span class="sw"></span><span>${T('Dùng thẻ vai trò (cần từ 3 người)', 'Use role cards (needs 3+ players)')}</span></label>${rounds}
      <div class="en note">${T('Độ khó', 'Difficulty')}: <b>${v.cfg.name}</b> (${T('chỉnh trong start.bat', 'set in start.bat')})</div>`;
    }
    if (!rolesOk && v.settings.roles && !ult) cfg += `<div class="en note">${T('Dưới 3 người sẽ tự tắt vai trò.', 'Under 3 players: roles are turned off automatically.')}</div>`;
    cfg += `<button class="btn gobtn" ${v.players.length < (ult ? 3 : 2) ? 'disabled' : ''} onclick="api('start')">${T('Bắt đầu ván', 'Start game')} <span aria-hidden="true">→</span></button>`;
  } else {
    const kv = (k, val) => `<div class="kv"><span>${k}</span><b>${val}</b></div>`;
    cfg = kv(T('Bộ bài', 'Card theme'), themeName) + (ult ? kv(T('Loại game', 'Game'), 'Ultima') + kv(T('Mức', 'Level'), v.settings.ulevel === 'normal' ? T('Bình thường', 'Normal') : T('Khó', 'Hard'))
      : kv(T('Chế độ', 'Mode'), v.settings.mode === 'ffa' ? T('Một mình', 'Free-for-all') : T('Đội', 'Team')) + kv(T('Vai trò', 'Roles'), v.settings.roles && rolesOk ? 'ON' : 'OFF') + kv(T('Số vòng', 'Rounds'), v.settings.maxRounds) + kv(T('Độ khó', 'Difficulty'), v.cfg.name))
      + `<div class="waitbar"><i></i>${T('Chờ chủ phòng bắt đầu…', 'Waiting for the host to start…')}</div>`;
  }
  const code = [...v.code].map(c => `<span class="ch">${esc(c)}</span>`).join('');
  return `<div class="wrap">${topBar()}<div class="lobby">
  <div class="lcol"><div class="gate invite"><div class="lab">${T('MÃ PHÒNG', 'ROOM CODE')}</div><div class="codebox">${code}</div><button class="btn sec" onclick="copyLink()">🔗 ${T('Chép liên kết mời bạn', 'Copy invite link')}</button></div>
  <div class="panel lpl"><h3>${T('Người chơi', 'Players')} <small>${v.players.length}/${max}</small></h3><div class="seats">${pls}</div>${host && v.players.length < max ? `<button class="btn sec addbot" onclick="api('addbot',{lang:S.lang})">🤖 ${T('Thêm máy', 'Add bot')}</button>` : ''}</div></div>
  <div class="panel lset"><h3>${T('Cài đặt', 'Settings')}</h3>${cfg}</div></div></div>`;
}
function pickers() {
  let h = '';
  for (const k of ['s', 'w', 'l']) {
    h += `<div class="lab">${T(CATN[k][0], CATN[k][1])}</div><div class="chips">` +
      CARDS[k].map(c => `<button class="chip ${S.sel[k] === c.id ? 'sel' : ''}" onclick="pick('${k}','${c.id}')"><div class="a">${c.svg}</div>${esc(LN(c))}</button>`).join('') + '</div>';
  }
  return h;
}
function powerHTML(v) {
  if (v.ult) return v.myRole === 'police' && !v.used.power ? `<button class="btn sec" onclick="arrestUlt()">🚔 ${T('Bắt giữ (1 lần)', 'Arrest (once)')}</button>` : '';
  const r = v.myRole; if (!v.rolesOn || !r) return '';
  if (r === 'detective' ? v.used.lastRound === v.round : v.used.power) return r === 'detective' ? `<div class="en">${T('Bạn đã dùng quyền Thám tử vòng này.', 'You used your Detective power this round.')}</div>` : '';
  if (r === 'innocent') return `<button class="btn sec" onclick="doPower()">${T('Dùng quyền: giả thuyết lần hai', 'Power: second suggestion')}</button>`;
  if (r === 'police') {
    const opts = v.players.filter(p => p.id !== v.me && !p.elim).map(p => `<option value="${p.id}" ${S.pw.target === p.id ? 'selected' : ''}>${esc(p.name)}</option>`).join('');
    return `<div class="row"><select style="width:auto" onchange="setPw('target',this.value)"><option value="">${S.lang === 'en' ? 'Suspect…' : 'Nghi can…'}</option>${opts}</select>
    <button class="btn" style="background:#8f1d27" onclick="arrestAsk()">${T('Bắt giữ Đồng phạm (1 lần)', 'Arrest the Accomplice (once)')}</button></div>`;
  }
  if (r === 'reporter' || r === 'detective') {
    const opts = v.players.filter(p => p.id !== v.me).map(p => `<option value="${p.id}" ${S.pw.target === p.id ? 'selected' : ''}>${esc(p.name)}</option>`).join('');
    return `<div class="row"><select style="width:auto" onchange="setPw('target',this.value)"><option value="">${S.lang === 'en' ? 'Player…' : 'Người chơi…'}</option>${opts}</select>
    <select style="width:auto" onchange="setPw('cat',this.value)"><option value="s" ${S.pw.cat === 's' ? 'selected' : ''}>${T('Nghi phạm', 'Suspect')}</option><option value="w" ${S.pw.cat === 'w' ? 'selected' : ''}>${T('Hung khí', 'Weapon')}</option><option value="l" ${S.pw.cat === 'l' ? 'selected' : ''}>${T('Địa điểm', 'Location')}</option></select>
    <button class="btn sec" onclick="doPower()">${r === 'reporter' ? T('Hỏi số lá', 'Ask how many') : r === 'detective' ? T('Bắt cho xem 1 lá', 'Make them show 1 card') : ''}</button></div>`;
  }
  return '';
}
function chainHTML(v) {
  const h = (v.hist || [])[(v.hist || []).length - 1]; if (!h) return '';
  const pd = v.pending && v.pending.kind !== 'reveal' ? v.pending : null;
  const P = v.players, i0 = P.findIndex(p => p.id === h.by), n = P.length, nameOf = id => (P.find(p => p.id === id) || {}).name;
  const idx = id => P.findIndex(p => p.id === id);
  const seq = []; for (let k = 1; k < n; k++) seq.push(P[(i0 + k) % n].id);
  let items = `<div class="ch"><div class="av">${avatar(i0, 40)}</div><b class="gold">${T('hỏi', 'asks')}</b></div>`;
  let ended = false;
  seq.forEach(id => {
    if (ended) return;
    let st = '';
    if (h.ans === id) { st = 'ans'; ended = true; }
    else if (h.passed.includes(id)) st = 'no';
    else if (pd && pd.disprover === id) st = 'cur';
    else if (pd) st = 'wait';
    else return;
    const sym = st === 'ans' ? '<span class="g">✓</span>' : st === 'no' ? '<span class="r">✕</span>' : st === 'cur' ? '<span class="dots">…</span>' : '<span class="w"></span>';
    items += `<div class="arr">›</div><div class="ch ${st}"><div class="av">${avatar(idx(id), 40)}</div>${sym}</div>`;
  });
  const cardsRow = [h.s, h.l, h.w].map(id => cardHTML(id, 0.5)).join('');
  let status;
  if (pd) status = pd.disprover === v.me ? T('Đến lượt bạn chọn lá để cho xem', 'Your turn to pick a card to show') : T(`${esc(nameOf(pd.disprover))} đang chọn lá…`, `${esc(nameOf(pd.disprover))} is choosing a card…`);
  else if (h.ans) status = h.ans === v.me ? T(`Bạn đã cho ${esc(nameOf(h.by))} xem 1 lá`, `You showed ${esc(nameOf(h.by))} a card`) : T(`${esc(nameOf(h.ans))} đã cho xem 1 lá`, `${esc(nameOf(h.ans))} showed a card`);
  else status = T('Không ai bác bỏ được!', 'Nobody could disprove it!');
  return `<div class="stage"><div class="ask">${avatar(i0, 28)} <b>${esc(nameOf(h.by))}</b> ${T('hỏi:', 'asks:')}</div><div class="cards3">${cardsRow}</div><div class="chain">${items}</div><div class="stat ${!pd && !h.ans ? 'none' : ''}">${status}</div></div>`;
}
function playView() {
  const v = S.v, me = v.players.find(p => p.id === v.me), myTurn = v.turnId === v.me && !me.elim && !v.over;
  if (S.nbOpen === undefined) S.nbOpen = typeof window === 'undefined' || window.innerWidth >= 1100;
  const pd = v.pending;
  const strip = v.players.map((p, i) => {
    const turn = p.id === v.turnId && !v.over, ans = pd && pd.disprover === p.id;
    return `<div class="pp ${turn ? 'turn' : ''} ${p.elim ? 'elim' : ''}"><div class="fr">${turn ? `<em>${T('LƯỢT', 'TURN')}</em>` : ''}${avatar(i, 56)}${p.elim ? '<b class="x">✕</b>' : ''}${ans ? '<b class="bub">…</b>' : ''}<u>${p.cards}</u>${v.ult && v.ult.hard && !p.elim ? `<s class="ac">🃏${p.acts}</s>` : ''}</div><div class="n"><span class="dot ${p.id === v.me ? '' : (p.status === 'away' ? 'away' : p.connected ? '' : 'off')}"></span>${p.id === v.me ? T('Bạn', 'You') : esc(p.name)}</div>${p.elim && v.ult && v.ult.revealed[p.id] && v.ult.revealed[p.id].role ? `<div class="rt">${esc(LN(ROLES[v.ult.revealed[p.id].role]))}</div>` : ''}</div>`;
  }).join('');
  let main = '';
  if (v.over) main += overView(v);
  else {
    main += chainHTML(v) || `<div class="stage"><div class="ask">${T('Chưa có giả thuyết nào', 'No suggestion yet')}</div></div>`;
    const turnName = (v.players.find(p => p.id === v.turnId) || {}).name;
    main += `<div class="turnline ${myTurn ? 'me' : ''}">${myTurn ? T('Đến lượt bạn!', 'Your turn!') : T(`Lượt của ${esc(turnName)}`, `${esc(turnName)}'s turn`)}</div>`;
  }
  // prompts
  if (!v.over && pd) {
    const sn = (v.players.find(p => p.id === pd.suggester) || {}).name;
    if (pd.kind === 'reveal') {
      const dn2 = (v.players.find(p => p.id === pd.disprover) || {}).name;
      if (!pd.cat) {
        const dn3 = (v.players.find(p => p.id === pd.disprover) || {}).name;
        main += pd.disprover === v.me ? `<div class="panel" style="border-color:var(--gold)"><h3>${T(`${esc(sn)} thẩm vấn bạn!`, `${esc(sn)} interrogates you!`)}</h3><div class="lab">${T('CHỌN 1 LÁ ĐỂ BÍ MẬT CHO XEM', 'PICK 1 CARD TO SHOW SECRETLY')} <span class="cd" data-cd="ult.ansLeft" data-int="1"></span></div><div class="cards">${pd.match.map(id => cardHTML(id, 0.6, 'pick', `show('${id}')`)).join('')}</div></div>` : `<div class="panel">${T(`${esc(sn)} đang thẩm vấn ${esc(dn3)}…`, `${esc(sn)} is interrogating ${esc(dn3)}…`)}</div>`;
      } else if (pd.disprover === v.me) main += `<div class="panel" style="border-color:var(--gold)"><h3>${T(`Thám tử ${esc(sn)} yêu cầu bạn cho xem 1 lá ${CATN[pd.cat][0].toLowerCase()}`, `Detective ${esc(sn)} wants to see 1 ${CATN[pd.cat][1].toLowerCase().replace(/s$/, '')} card`)}</h3><div class="lab">${T('CHỌN 1 LÁ ĐỂ BÍ MẬT CHO XEM', 'PICK 1 CARD TO SHOW SECRETLY')}</div><div class="cards">${pd.match.map(id => cardHTML(id, 0.6, 'pick', `show('${id}')`)).join('')}</div></div>`;
      else if (pd.cat) main += `<div class="panel">${T(`Thám tử ${esc(sn)} đang yêu cầu ${esc(dn2)} cho xem 1 lá ${CATN[pd.cat][0].toLowerCase()}…`, `Detective ${esc(sn)} is making ${esc(dn2)} show a ${CATN[pd.cat][1].toLowerCase().replace(/s$/, '')} card…`)}</div>`;
    } else if (pd.disprover === v.me) {
      main += `<div class="panel" style="border-color:var(--gold)"><h3>${T(`${esc(sn)} đang hỏi bạn!`, `${esc(sn)} is asking you!`)} ${v.ult ? '<span class="cd" data-cd="ult.ansLeft" data-int="1"></span>' : pd.ansLeft !== undefined ? '<span class="cd" data-cd="pending.ansLeft" data-int="1"></span>' : ''}</h3><div class="lab">${T('CHỌN 1 LÁ ĐỂ BÍ MẬT CHO XEM', 'PICK 1 CARD TO SHOW SECRETLY')}</div><div class="cards">${pd.match.map(id => cardHTML(id, 0.6, 'pick', `show('${id}')`)).join('')}</div>${v.ult && v.ult.hard && v.myRole !== 'detective' && v.ult.myActs.some(a => atype(a) === 'false') ? `<div style="margin-top:10px"><button class="btn sec" onclick="falseNow()">🤥 ${T('Dùng Lời khai giả: không cho xem gì', 'Use False testimony: show nothing')}</button></div>` : ''}${pd.canLie ? `<div style="margin-top:10px"><button class="btn sec" onclick="lie()">${T('Giấu lá (Đồng phạm, 1 lần): nói không có', 'Withhold (Accomplice, once): say none')}</button></div>` : ''}</div>`;
    }
  }
  let actionBar = '', pwrH = '';
  const uw = v.ult && v.ult.window, ubusy = v.ult && (v.ult.sub !== 'turn' || uw);
  if (myTurn && !pd && !ubusy) {
    const seize = v.teamMode && v.myRole === 'accomplice', left = v.turn.max - v.turn.suggests;
    if (S.wiz) main = wizHTML(v);
    else {
      pwrH = powerHTML(v); // role power lives in the bottom dock now (render only)
      actionBar = `<div class="abar"><div class="dk-turn">${T('Lượt của bạn!', 'Your turn!')} <span class="cd" data-cd="turnLeft" data-int="1"></span></div>${pwrH.includes('<button') ? `<button class="btn sec pwtg ${S.pwOpen ? 'on' : ''}" onclick="S.pwOpen=!S.pwOpen;render()">⚡ ${T('Quyền', 'Power')}</button>` : ''}<button class="btn sec" onclick="toggleNB()">${T('Sổ tay', 'Notebook')}</button><button class="btn" onclick="wizOpen('suggest')" ${left <= 0 ? 'disabled' : ''}>${T('Đặt giả thuyết', 'Suggest')}${left > 1 ? ` (${left})` : ''}</button><button class="btn red" onclick="wizOpen('accuse')">${seize ? T('Chiếm đáp án', 'Seize') : T('Buộc tội', 'Accuse')}</button><button class="btn sec" onclick="doEnd()">${T('Kết thúc lượt', 'End turn')}</button></div>`;
    }
  } else if (S.wiz) S.wiz = null;
  // docked hand: small cards with a readable caption, tap/click to enlarge (render only)
  const tsc = innerWidth < 700 ? 0.27 : 0.36, dkC = id => `<button class="dkc" onclick="zoomCard('${id}')" title="${cname(id)}">${cardHTML(id, tsc)}<i>${cname(id)}</i></button>`;
  const tray = `<div class="tray dk-hand"><div class="tab">${T('BÀI CỦA BẠN', 'YOUR CARDS')} (${v.hand.length})</div>${v.myRole ? `<button class="pill rolebtn" onclick="showRole()">${T('Vai trò', 'My role')}</button>` : ''}
  <div class="trow"><div class="cards">${v.hand.map(dkC).join('')}</div>
  ${v.secrets.length ? `<div class="sec"><div class="lab">${T('BÍ MẬT VAI TRÒ', 'ROLE SECRET')}</div><div class="cards">${v.secrets.map(dkC).join('')}</div></div>` : ''}</div></div>`;
  const nbPanel = S.nbOpen ? `<aside class="nbp"><div class="nbin"><div class="nbtop"><h3>${T('Sổ tay', 'Notebook')}</h3><div class="nbtabs"><button class="${S.nbTab !== 'hist' ? 'on' : ''}" onclick="S.nbTab='notes';render()">${T('Manh mối', 'Clues')}</button><button class="${S.nbTab === 'hist' ? 'on' : ''}" onclick="S.nbTab='hist';render()">${T('Lịch sử', 'History')} ${(v.hist || []).length}</button></div><button class="pill" onclick="toggleNB()">✕</button></div>${S.nbTab === 'hist' ? histHTML() : notebookHTML()}</div></aside>` : '';
  const info = v.ult ? `<span class="pill">Ultima ${v.ult.hard ? T('Khó', 'Hard') : T('Thường', 'Normal')}</span>${v.ult.hard ? `<span class="pill">📚 ${T('Chồng', 'Pile')} ${v.ult.pile}</span>` : ''}${v.turnLeft !== undefined ? `<span class="pill">⏱ <span class="cd" data-cd="turnLeft" data-int="1"></span></span>` : ''}` : `<span class="pill team">${v.teamMode ? T('Đội', 'Team') : T('Một mình', 'Solo')}</span>${v.turnLeft !== undefined ? `<span class="pill">⏱ <span class="cd" data-cd="turnLeft" data-int="1"></span></span>` : ''}`;
  let actTray = '', ovl = '';
  if (v.ult && v.ult.hard && !v.over) {
    const mine = v.ult.myActs, can = myTurn && !pd && !ubusy, bs = S.blankSel || [];
    const pairOk = bs.length === 2 && bs[0].split('_')[1][0] === bs[1].split('_')[1][0];
    actTray = `<div class="tray atray"><div class="tab">${T('THẺ HÀNH ĐỘNG', 'ACTION CARDS')} (${mine.length})</div><div class="trow"><div class="acts">${mine.length ? mine.map(id => { const t = atype(id), react = t === 'counter' || t === 'false'; return actHTML(id, { cls: react ? 'react' : (can ? 'ok' : 'dim'), sel: bs.includes(id), click: can && !react ? `playAct('${id}')` : '' }); }).join('') : `<div class="en">${T('Bạn chưa có thẻ hành động nào.', 'You have no action cards.')}</div>`}</div></div>${pairOk && can ? `<div style="text-align:center;margin-top:8px"><button class="btn" onclick="playPair()">${T('Chơi cặp Giấy trắng: lấy 1 lá', 'Play the Blank pair: take 1 card')}</button></div>` : ''}</div>`;
    if (uw) {
      const top = uw.chain[uw.chain.length - 1], nmx = id => id === v.me ? T('Bạn', 'You') : esc((v.players.find(p => p.id === id) || {}).name), cn = c => c.cards ? T('Giấy trắng ×2', 'Blank ×2') : esc(S.lang === 'en' ? ACT[atype(c.card)].en : ACT[atype(c.card)].vi);
      const hasC = mine.some(a => atype(a) === 'counter') && top.by !== v.me && !me.elim;
      ovl += `<div class="cwin"><div class="cwt">${uw.chain.map((c, i) => `<span class="cwc ${i ? 'ctr' : ''}">${nmx(c.by)}: ${cn(c)}</span>`).join(' → ')}</div><div class="cwb"><span class="cd" data-cd="ult.window.left"></span>${hasC ? `<button class="btn red" onclick="counterNow()">✋ ${T('PHẢN ĐỐI!', 'COUNTER!')}</button>` : ''}</div></div>`;
    }
    if (v.ult.night) {
      const n = v.ult.night;
      ovl += `<div class="ovl night"><div class="ob"><div class="moon">🌙</div><h2>${T('Đêm xuống', 'Night falls')}</h2><div class="cdbig"><span class="cd" data-cd="ult.night.left" data-int="1"></span></div>${n.amDet && !me.elim ? `<div class="lab" style="margin-top:14px">${T('THÁM TỬ: CHỌN 1 NGƯỜI ĐỂ SOI', 'DETECTIVE: PICK 1 PLAYER TO INSPECT')}</div><div class="tgl">${v.players.map((p, i) => p.id !== v.me && !p.elim ? `<button class="btn sec ${n.picked === p.id ? 'sel' : ''}" onclick="nightPick('${p.id}')">${avatar(i, 26)} ${esc(p.name)}</button>` : '').join('')}</div>${n.picked ? `<div class="en">✓ ${T('Đã chọn. Giữ bình tĩnh, đừng để lộ.', 'Chosen. Stay calm, do not give yourself away.')}</div>` : ''}` : `<p>${T('Nhắm mắt lại… Đừng nói gì và đừng cho ai biết bạn là ai.', 'Close your eyes… Stay silent and do not reveal who you are.')}</p>`}</div></div>`;
    }
    if (v.ult.vote) {
      const vt = v.ult.vote;
      ovl += `<div class="ovl vote"><div class="ob"><h2>🗳️ ${T('Họp làng', 'Village meeting')}</h2><div class="cdbig"><span class="cd" data-cd="ult.vote.left" data-int="1"></span></div><p>${T('Cần hơn một nửa số người còn lại cùng chọn 1 người để giam. Hòa phiếu hoặc bỏ qua: không ai bị giam.', 'More than half of the remaining players must pick the same person to jail them. Tie or abstain: nobody is jailed.')}</p>${vt.can ? `<div class="tgl">${v.players.map((p, i) => p.id !== v.me && !p.elim ? `<button class="btn sec ${vt.mine === p.id ? 'sel' : ''}" onclick="voteFor('${p.id}')">${avatar(i, 26)} ${esc(p.name)}</button>` : '').join('')}<button class="btn sec ${vt.mine === 'abstain' ? 'sel' : ''}" onclick="voteFor('abstain')">${T('Bỏ qua', 'Abstain')}</button></div>` : `<div class="en">${me.elim ? T('Bạn đã bị loại: chỉ được xem.', 'You are out: spectate only.') : T('Đồng phạm chưa được bỏ phiếu trước vòng 5 (tự động Bỏ qua).', 'Accomplices cannot vote before round 5 (auto Abstain).')}</div>`}<div class="en" style="margin-top:10px">${T('Đã bỏ phiếu', 'Voted')}: ${vt.voted.length}/${v.players.filter(p => !p.elim).length}</div></div></div>`;
    }
    if (v.ult.lastVote && S.seenVote !== v.ult.lastVote.round + ':' + v.hand.join()) { S.seenVote = v.ult.lastVote.round + ':' + v.hand.join(); setTimeout(showVoteResult, 50); } // once per vote (not again every new round)
  }
  if (v.rc) ovl = rcHTML(v);
  const hint = v.ult && v.ult.hint ? `<div class="hintbar">🕵️ ${T('Gợi ý Nhân chứng: hung thủ là', 'Witness hint: the murderer is')} <b>${v.ult.hint.map(id => cname(id)).join(` ${T('hoặc', 'or')} `)}</b></div>` : '';
  return `<div class="felt ${S.nbOpen ? 'withnb' : ''}">${nbPanel}<div class="tbl"><div class="rcorner ${v.maxRounds && v.round >= v.maxRounds ? 'last' : ''}"><small>${T('VÒNG', 'ROUND')}</small><b>${v.round}${v.maxRounds ? `<i>/${v.maxRounds}</i>` : ''}</b></div><div class="top2">${topBar()}<div class="r2">${info}${S.nbOpen ? '' : `<button class="pill on" onclick="toggleNB()">${T('Sổ tay', 'Notebook')}</button>`}</div></div><div class="pstrip">${strip}</div>${hint}${main}${S.wiz || v.over ? '' : `<div class="dock ${myTurn ? 'me' : ''} ${S.pwOpen ? 'pwopen' : ''}">${pwrH && actionBar ? `<div class="dk-pwr"><span class="lab">${T('QUYỀN VAI TRÒ', 'ROLE POWER')}</span>${pwrH}</div>` : ''}<div class="dk-row">${tray}${actTray}${actionBar || `<div class="abar wait"><span class="dkw">${me.elim ? T('Bạn đã bị loại: chỉ được xem', 'You are out: spectating') : pd && pd.disprover === v.me ? T('Chọn 1 lá ở trên để cho xem', 'Pick a card above to show') : T(`Đang chờ: lượt của ${(v.players.find(p => p.id === v.turnId) || {}).name || '…'}`, `Waiting: ${(v.players.find(p => p.id === v.turnId) || {}).name || '…'}'s turn`)}</span>${S.nbOpen ? '' : `<button class="btn sec" onclick="toggleNB()">${T('Sổ tay', 'Notebook')}</button>`}</div>`}</div></div>`}</div>${ovl}</div>`;
}
function recTab(t) { S.recTab = t; render(); }
function overView(v) {
  const o = v.over, host = v.hostId === v.me, sol = o.solution, tab = S.recTab || 'sum', P = v.players;
  const youWin = o.winners.includes(v.me), hist = v.hist || [];
  const pn = id => id === v.me ? T('Bạn', 'You') : esc((P.find(p => p.id === id) || {}).name || '?');
  const role = id => o.roles && ROLES[o.roles[id]] ? T(ROLES[o.roles[id]].vi, ROLES[o.roles[id]].en) : '';
  const tabs = [['sum', T('Tổng kết', 'Summary')], ['hands', T('Bài mọi người', 'All hands')], ['asks', T('Câu hỏi', 'Questions') + ' ' + hist.length], ['tl', T('Diễn biến', 'Timeline')]];
  let h = `<div class="win">${youWin ? '🏆 ' : ''}${T(o.vi, o.en)}</div><div class="nbtabs rectabs">${tabs.map(([k, l]) => `<button class="${tab === k ? 'on' : ''}" onclick="recTab('${k}')">${l}</button>`).join('')}</div>`;
  if (tab === 'sum') {
    h += `<div class="panel"><h3>${T('Đáp án vụ án', 'The solution')}</h3><div class="cards">${[sol.s, sol.w, sol.l].map(id => cardHTML(id, 0.62)).join('')}</div></div>`;
    h += `<div class="panel"><h3>${T('Người chơi', 'Players')}</h3><div class="rec">${P.map((p, i) => { const asks = hist.filter(x => x.by === p.id).length, ans = hist.filter(x => x.ans === p.id).length, pass = hist.reduce((n, x) => n + ((x.passed || []).includes(p.id) ? 1 : 0), 0), win = o.winners.includes(p.id);
      return `<div class="rrow ${win ? "rw" : ""} ${p.elim ? 'out' : ''}">${avatar(i, 40)}<div class="rn"><b>${pn(p.id)}${win ? ' 🏆' : ''}${p.elim ? ' ✕' : ''}</b><small>${role(p.id) || T('Không vai trò', 'No role')}</small></div><div class="rs"><span title="${T('Số câu hỏi', 'Questions asked')}">❓ ${asks}</span><span title="${T('Lần cho xem bài', 'Times shown a card')}">🃏 ${ans}</span><span title="${T('Lần không có lá nào', 'Times had nothing')}">🚫 ${pass}</span></div></div>`; }).join('')}</div><div class="rlg">❓ ${T('hỏi', 'asked')} · 🃏 ${T('cho xem bài', 'showed a card')} · 🚫 ${T('không có lá', 'had nothing')}</div></div>`;
  } else if (tab === 'hands') {
    h += `<div class="panel"><h3>${T('Bài trên tay mọi người', 'Everyone’s cards')}</h3>${P.map((p, i) => `<div class="rhand">${avatar(i, 34)}<div class="rn"><b>${pn(p.id)}</b><small>${role(p.id)}</small></div><div class="rcards">${(o.hands[p.id] || []).map(id => `<span class="hcard k${id[0]}"><i>${BY[id].svg}</i><b>${esc(cname(id))}</b></span>`).join('') || `<small>${T('Không có lá nào', 'No cards')}</small>`}</div></div>`).join('')}<div class="rhand sol"><div class="rn"><b>${T('Đáp án (không ai giữ)', 'Answer (nobody held)')}</b></div><div class="rcards">${[sol.s, sol.w, sol.l].map(id => `<span class="hcard k${id[0]}"><i>${BY[id].svg}</i><b>${esc(cname(id))}</b></span>`).join('')}</div></div></div>`;
  } else if (tab === 'asks') {
    h += `<div class="panel">${histHTML()}</div>`;
  } else {
    const log = o.log || []; let last = -1;
    h += `<div class="panel"><h3>${T('Diễn biến chính', 'Key moments')}</h3><div class="tlw">${log.length ? log.map(l => { const hd = l.r !== last ? `<div class="tlr">${T('Vòng', 'Round')} ${l.r}</div>` : ''; last = l.r; return hd + `<div class="tli">${esc(T(l.vi, l.en))}</div>`; }).join('') : `<div class="hempty">${T('Không có sự kiện.', 'No events.')}</div>`}</div></div>`;
  }
  h += `<div class="panel">${host ? `<button class="btn" onclick="api('reset')">${T('Ván mới (về phòng chờ)', 'New game (back to lobby)')}</button>` : `<div class="en">${T('Chờ chủ phòng bắt đầu ván mới…', 'Waiting for the host to start a new game…')}</div>`}</div>`;
  return h;
}
function render() {
  if (S.v && BASEC.s0 && S.themeApplied !== themeNow()) applyTheme(themeNow());
  const app = $('#app');
  const focus = document.activeElement && document.activeElement.id;
  if (S.session && S.v && S.v.phase === 'play') nbLoad();
  let html;
  if (!S.session || !S.v) html = homeView();
  else if (S.v.phase === 'lobby') html = lobbyView();
  else html = playView();
  app.innerHTML = html;
  if (focus && $('#' + focus)) $('#' + focus).focus();
  const dk = document.querySelector('.dock'); document.documentElement.style.setProperty('--dockh', (dk ? dk.offsetHeight : 0) + 'px'); // keep table content clear of the docked hand
}

let THEMES = {}, BASEC = {};
fetch('/themes.json').then(r => r.json()).then(t => { THEMES = t.themes || {}; if (S.v) render(); }).catch(() => {});
fetch('/cards.json').then(r => r.json()).then(c => {
  CARDS = c; for (const k of ['s', 'w', 'l']) c[k].forEach(x => { BY[x.id] = x; BASEC[x.id] = JSON.parse(JSON.stringify(x)); }); c.roles.forEach(r => (ROLES[r.id] = r));
  if (S.session) connect(); else render();
});

loadMe();
