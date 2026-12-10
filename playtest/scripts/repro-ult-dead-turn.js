#!/usr/bin/env node
// Repro: in Ultima Hard, a player who is Framed (takes 2 turns) and is eliminated during the first of those
// turns (wrong accusation or wrong Police arrest) gets the second turn anyway. No server needed.
// Usage: node playtest/scripts/repro-ult-dead-turn.js
'use strict';
const path = require('path');
process.env.ULT_TURN = '90000';
const U = require(path.join(__dirname, '..', '..', 'game', 'ultima.js'));
const CARDS = require(path.join(__dirname, '..', '..', 'game', 'public', 'cards.json'));
const logs = [];
const ctx = {
  CARDS, pub: (room, vi, en) => logs.push(en), byId: (room, id) => room.players.find(p => p.id === id), nameOf: (room, id) => (room.players.find(p => p.id === id) || {}).name,
  shuffle: a => a.slice(), pick: a => a[0], ri: n => 0, E: (vi, en) => ({ error: { vi, en } }), okCard: (k, id) => CARDS[k].some(c => c.id === id), nm: id => ({ vi: id, en: id }),
  finish: (room, team, winners, vi, en) => { room.phase = 'over'; logs.push('FINISH ' + en); }, findDisprover: () => {}
};
U.init(ctx);
const players = Array.from({ length: 6 }, (_, i) => ({ id: 'p' + i, name: 'P' + i, conns: new Set(), bot: false }));
const room = { players, settings: { ulevel: 'hard', maxRounds: 8 }, log: [] };
U.start(room);
const g = room.g;
// force roles: P1 is a villager, accomplice somewhere else
players.forEach((p, i) => (g.roles[p.id] = i === 5 ? 'accomplice' : 'villager'));
g.ult.sub = 'turn'; g.ult.night = null; g.round = 3;
// P0 plays Frame -> P1 takes 2 turns
g.turn = 0; g.ult.acts.p0 = ['frame_1']; g.ult.pile = Array(30).fill('blank_A1');
U.act(room, players[0], { type: 'ult_play', card: 'frame_1' });
g.ult.window.until = 0; U.tick(room); // resolve the counter window
console.log('after Frame: turn =', room.players[g.turn].name, 'extra =', g.ult.extra);
// P1 accuses wrongly in the first of the two turns
const wrong = { type: 'accuse', s: CARDS.s.find(c => c.id !== g.solution.s).id, w: g.solution.w, l: g.solution.l };
U.act(room, players[1], wrong);
const cur = room.players[g.turn];
console.log('after wrong accusation: turn =', cur.name, 'eliminated =', !!g.elim[cur.id], 'sub =', g.ult.sub, 'turn ends in', Math.round((g.ult.turnUntil - Date.now()) / 1000), 's');
console.log(g.elim[cur.id] ? 'BUG: an eliminated player holds the turn (the table waits for the full turn timer).' : 'OK: turn moved to a live player.');
