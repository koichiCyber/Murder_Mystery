#!/usr/bin/env node
// Repro: Ultima Hard bot holding a same-colour Blank paper pair throws a TypeError when no other live player
// has action cards (X.pick([]) is undefined -> .id). No server needed. Usage: node playtest/scripts/repro-ult-bot-blankpair.js
'use strict';
const path = require('path');
const U = require(path.join(__dirname, '..', '..', 'game', 'ultima.js'));
const CARDS = require(path.join(__dirname, '..', '..', 'game', 'public', 'cards.json'));
const pick = a => a[Math.floor(Math.random() * a.length)];
U.init({ CARDS, pub: () => {}, byId: (r, id) => r.players.find(p => p.id === id), nameOf: (r, id) => id, shuffle: a => a.slice(), pick, ri: n => 0,
  E: (vi, en) => ({ error: { en } }), okCard: () => true, nm: id => ({ vi: id, en: id }), finish: r => { r.phase = 'over'; }, findDisprover: () => {} });
const players = Array.from({ length: 6 }, (_, i) => ({ id: 'p' + i, name: 'P' + i, conns: new Set(), bot: true }));
const room = { players, settings: { ulevel: 'hard' }, log: [] }; room.phase = 'play';
U.start(room); room.phase = 'play';
const g = room.g; g.ult.sub = 'turn'; g.ult.night = null; g.turn = 0;
players.forEach(p => (g.roles[p.id] = 'villager'));
players.forEach(p => (g.ult.acts[p.id] = []));
g.ult.acts.p0 = ['blank_A1', 'blank_A2'];
Math.random = () => 0.1;
const brain = { sure: () => false, cand: k => CARDS[k].map(c => c.id), shown: {} };
try { U.botStep(room, players[0], { seen: [], pending: null }, brain); console.log('OK: no exception'); }
catch (e) { console.log('BUG: botStep threw:', e.message); }
