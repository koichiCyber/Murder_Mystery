# Bugs

Template (copy for each bug):

```
## BUG-001: short title
- Status: open | fixed | cannot reproduce | needs rules decision
- Severity: blocker | major | minor
- Mode: classic team / classic FFA / Ultima normal / Ultima hard / UI / launcher
- Repro: steps or `playtest/scripts/...`
- Expected:
- Actual:
- Log:
- Fix (fixer fills in): cause, files, how verified
```

## BUG-001: Classic: a human who must answer a suggestion (or a Detective request) and never does freezes the game forever
- Status: fixed
- Severity: major
- Mode: classic team / classic FFA
- Repro: `node playtest/scripts/edge-cases.js --port 3101` (test "classic: AFK human disprover...") against a fast-timer server. Manual: host + 2 bots, roles off, start, press Ready, then do nothing. The first time a bot suggests a card the host holds, the game stops.
- Expected: like Ultima (`ULT_ANSWER`), an answer timeout that auto-shows a card (or skips the player), so one AFK or disconnected player cannot block the table.
- Actual: `g.pending.disprover` stays on the host forever. `classicTick` pauses the turn clock while `g.pending` is set (server.js ~line 459) and nothing ever resolves it. Bots cannot move. The same applies to a Detective `reveal` request aimed at an AFK human. Together with BUG-002 (Leave is client-only), any player who closes the tab in a classic game can freeze it for good.
- Log: `FAIL classic: AFK human disprover does not block the game forever (waited 12 s) -- {"phase":"play","round":1,"pending":{"disprover":"f414b7ec","kind":"suggest"}}`
- Fix (fixer fills in): fixed. Cause: classic had no answer timer; `classicTick` only paused the turn clock while `g.pending` was set, so a human disprover (or Detective reveal target) who never answers held the table forever. Fix: new `CLASSIC_ANSWER` timer (default 60 s, same as Ultima's `ULT_ANSWER`); when it runs out for a human disprover the server logs a bilingual notice and auto-shows their first matching card (like Ultima). Timer restarts per disprover (also after an Accomplice withhold). The answer prompt shows the countdown (`pending.ansLeft`). Files: game/server.js (`ANSWER_C`, `classicTick`, `view`), game/public/app.js (countdown span in the answer prompt). Verified: edge-cases.js on port 3103 with `CLASSIC_ANSWER=3000` -> `PASS classic: AFK human disprover does not block the game forever` (phase over); run-bot-games `--host afk` team 6p and ffa 5p, 10 games each, 0 stuck. Note: run-bot-games' 15 s stuck detector needs `CLASSIC_ANSWER` set below 15 s (env is passed through), otherwise the 60 s default shows as STUCK. cause, files, how verified

## BUG-002: "Leave" never reaches the server: the player keeps their seat, and the host role is never passed on
- Status: fixed
- Severity: major
- Mode: UI / classic / Ultima
- Repro: `node playtest/scripts/edge-cases.js --port 3101` (test "lobby: ... host leaves"). Manual: two browsers. The host presses Leave (Rời) in the lobby. The second player can never start, change settings or add bots. In a game, a player who left keeps getting turns.
- Expected: Leave (or a long disconnect) removes the player in the lobby and passes the host role to another human. In a game, the player is skipped or their seat is auto-played.
- Actual: `leave()` in app.js only clears localStorage. There is no `/api/leave`. `room.hostId` never changes. A player who left still sits in the room: in classic, each of their turns waits the full 45 s (`CLASSIC_TURN`), and if they hold a matching card the game freezes (BUG-001). In Ultima, every turn and answer of theirs waits for its timer (90 s per turn by default).
- Log: `FAIL lobby: ... -- {"hostId":"c0d0456b","host":"c0d0456b","note":"no /api/leave; host stays host forever"}`
- Fix (fixer fills in): fixed. Cause: no server-side leave; `leave()` only cleared localStorage. Fix: new `POST /api/leave` (`leaveRoom` in server.js). Lobby: the seat is freed. In a game (or over): a bot takes over the seat (`p.bot = true`, new Brain; marked ready if the ready check is running), with a bilingual log line, so turns and answers continue. The old token is invalidated and SSE closed. Host role passes to another human (connected first); if no humans remain the room is deleted and bot timers stopped. Long disconnect in the lobby: `hostTick` passes the host role after the host has been gone 30 s (same threshold as the 'off' status; SSE close now stamps `p.seen`, new players get `seen` at join). In-game long disconnects are covered by BUG-001's answer timer and the normal turn timer. app.js `leave()` now posts `/api/leave` (keepalive). Files: game/server.js, game/public/app.js. Verified: scratch test (lobby leave passes host + frees seat, old token 404, new host can add bots, last human leaving deletes the room; classic and Ultima Normal: host leaves mid-game, other human AFK -> host passes, seat becomes bot, game reaches game over; lobby host closes tab -> still host after 5 s, passed after ~30 s). edge-cases.js 'host leaves' check still FAILs by design: it checks 0.8 s after an SSE disconnect with no Leave press; passing that would kick hosts who refresh. Suggest the tester call `/api/leave` or wait 31 s.

## BUG-003: Ultima Hard: an eliminated player still takes their second "Frame" turn (the table waits a whole turn timer)
- Status: fixed
- Severity: major
- Mode: Ultima hard
- Repro: `node playtest/scripts/repro-ult-dead-turn.js` (no server needed). Also seen in 2 of 40 bot games at 9 and 12 players (`run-bot-games.js --mode ult-hard --players 9`). The runner reports `eliminated X got a turn`.
- Expected: when a Framed player (2 turns in a row) is eliminated in the first of those turns (wrong accusation, or a wrong Police arrest), the extra turn is dropped and play moves to the next live player.
- Actual: `nextTurn` in ultima.js runs `if (u.extra > 0) { u.extra--; beginTurn(room) ... }` before it checks `g.elim`, so the dead player gets the turn again. No bot acts for them, no timer is shown (view hides `turnLeft` for eliminated players), and the table sits idle for the full `ULT_TURN` (90 s by default) until the "Time's up!" auto-end. The log also prints "X takes a second turn in a row (framed)" for a player who is out.
- Log: repro output: `after wrong accusation: turn = P1 eliminated = true sub = turn turn ends in 90 s`. Bot game: `Wrong! Taylor is out.` / `Taylor is out! ...` / `Time's up! Taylor's turn ends automatically.`
- Fix (fixer fills in): fixed. Cause: ultima.js `nextTurn` granted the Frame extra turn (`u.extra`) before checking whether the current player was eliminated. Fix: drop `u.extra` when the current player is out. Files: game/ultima.js. Verified: repro-ult-dead-turn.js -> `OK: turn moved to a live player.`; run-bot-games ult-hard 9p and 12p, 30 games each (+10 at 8p), no 'eliminated X got a turn', 0 stuck, 0 server errors.

## BUG-004: Ultima Hard bot crashes (TypeError) when it plays a Blank-paper pair and no other live player has action cards
- Status: fixed
- Severity: minor
- Mode: Ultima hard
- Repro: `node playtest/scripts/repro-ult-bot-blankpair.js` (no server needed).
- Expected: the bot skips the pair play, or picks any live player as the target.
- Actual: in ultima.js `botStep`: `X.pick(others().filter(x => (u.acts[x.id] || []).length)).id || others()[0].id`. `X.pick([])` returns undefined, so `.id` throws before the `||` fallback can run. The server logs `bot error TypeError ...` and the bot loses a step (`botFails`). The game recovers because `botPlayed` is already set for that turn.
- Log: `BUG: botStep threw: Cannot read properties of undefined (reading 'id')`
- Fix (fixer fills in): fixed. Cause: `X.pick([])` returns undefined and `.id` was read before the `||` fallback. Fix: `(X.pick(...) || others()[0]).id`. Files: game/ultima.js. Verified: the repro no longer throws at that line (it now stops at `X.act is not a function` because the repro's stub context has no `act`); a copy of the repro with an `act` stub prints `act {"type":"ult_play","cards":["blank_A1","blank_A2"],"target":"p1"}` / `OK: no exception`. Bot games: 0 `bot error` lines.

## BUG-005: Classic role texts (role card + Rules) ignore the difficulty, so they state wrong rules on EASY and HARD
- Status: fixed
- Severity: minor
- Mode: classic team / classic FFA (rules text)
- Repro: start the server with `DIFFICULTY=EASY` or `DIFFICULTY=HARD`, start a classic game with roles, and open Rules or your role card.
- Expected: role abilities match `CFG` for the running difficulty.
- Actual: the texts come from the static `cards.json` `roles[].ab_en/ab_vi`:
  - Detective: "First wrong accusation is free". On HARD `detRetry=0`, so a wrong accusation eliminates.
  - Police: "If not, you are out". On EASY `policeWrong=SAFE`, so the Police only loses the power.
  - Accomplice: "See SUSPECT + WEAPON. Withhold a card once. From round 4 (FFA: 5)". On EASY the Accomplice sees no weapon, cannot withhold, and seizes from round 5 (FFA 6). On HARD the seize rounds are 2 (FFA 3).
  The small status note (app.js ~line 215) is correct for the Accomplice only.
- Log: n/a (text)
- Fix (fixer fills in): fixed. Cause: role card and Rules used the static NORMAL-preset text from cards.json. Fix: `classicRoleText()` in app.js builds the Detective, Police and Accomplice texts from `v.cfg` (detRetry, policeWrong, accWeapon, accWithhold, accSeizeTeam/Ffa), bilingual; used by `roleHTML` (classic only) and the classic Rules list; other roles keep the cards.json text. Files: game/public/app.js. Verified: evaluated `classicRoleText` with the EASY and HARD presets in VI and EN (EASY: no weapon, cannot withhold, rounds 5/6, Police loses the power; HARD: Detective has no free retry, rounds 2/3).

## BUG-006: Round limit falls back to 8 and ignores the difficulty preset (EASY 10 / HARD 5)
- Status: fixed
- Severity: minor
- Mode: classic (lobby settings)
- Repro: run the server with `DIFFICULTY=HARD` (preset 5 rounds). In the lobby, add bots to reach 6 players, pick Ultima (level Hard). The round field disappears and `setSettings()` sends `maxRounds: 8` (app.js ~line 480). Switch back to Classic: the round limit is now 8, not 5. Sending a settings action with a missing or invalid `maxRounds` through the API does the same.
- Expected: keep the current `room.settings.maxRounds`, or fall back to `CFG.rounds`.
- Actual: server.js `act('settings')`: `parseInt(a.maxRounds, 10) || 8`, and the client sends 8 whenever `#rounds` is not on the page.
- Log: edge-cases.js: settings with junk maxRounds gives `maxRounds: 8` on a NORMAL server (it would also give 8 on HARD or EASY).
- Fix (fixer fills in): fixed. Cause: server `parseInt(a.maxRounds) || 8` and client sends 8 when `#rounds` is hidden. Fix: server falls back to the current `room.settings.maxRounds`, then `CFG.rounds`; client sends `S.v.settings.maxRounds` when the field is hidden. Files: game/server.js, game/public/app.js. Verified: on a `DIFFICULTY=HARD` server (port 3103): default 5, settings without maxRounds -> 5, junk 'abc' -> 5, set 12 then missing -> 12. edge-cases junk-maxRounds check passes (NORMAL -> 8 = preset).

## BUG-007: Ultima: the village-vote result pop-up appears over the game-over screen, and its table rows render with a dark blurred overlay
- Status: fixed
- Severity: minor
- Mode: UI (Ultima hard)
- Repro: `node playtest/scripts/ui-flow.js --port 3101 --game ultima --bots 5 --lang en --out playtest/shots/round1/tester`. See `playtest/shots/round1/tester/desk-ultima-10-recap-tab1.png`.
- Expected: no vote pop-up once the game is over (or it shows before the end banner). Rows readable on plain paper.
- Actual: the game ended ("The evidence pile ran out!") and then the "Village vote result" modal opened on top of the recap and blocked the recap tabs until OK was pressed. The rows in `.tbl` have a heavy dark vignette or blur over them. The top bar also still shows a "⏱ 0s" pill after game over.
- Log: ui-flow: `recap tab N click failed: locator.click: Timeout` (blocked by the modal)
- Fix (fixer fills in): fixed. Cause: the vote popup key was `lastVote.round + ':' + v.round`, so the old result re-opened at every new round (over the night screen, and just before game over), and the modal was never closed when the game ended. Fix: key is once per vote (`lastVote.round` + this game's hand); `showVoteResult` does nothing outside phase play; `onState` closes a vote-result modal (`.vres`) when the phase leaves play. ⏱ pill: Ultima `view` only sets `turnLeft` while `room.phase === 'play'`. Row overlay: the vote table used class `tbl`, which also styles the green felt table (inset glow, gold border); the graphics artist has since moved it to its own `vtbl` class with styles in style.css. Files: game/public/app.js, game/ultima.js. Verified: ui-flow.js ultima 5 bots desktop + phone on port 3103: game over screen with no modal and no timer pill, recap tabs all clicked (no 'recap tab click failed'); Playwright check: vote modal count 0 after the phase switches to over.

## BUG-008: Phone (iPhone 13): the top bar wraps onto 3 rows, with "Leave/Rời" alone on its own row
- Status: open
- Severity: minor
- Mode: UI (mobile)
- Repro: ui-flow.js, phone run. See `playtest/shots/round1/tester/phone-classic-06-table.png`.
- Expected: the top bar fits on 1-2 rows. Room, language, Rules and Leave grouped compactly.
- Actual: the title takes one row, Room/VI-EN/Rules a second, and Leave sits alone on a third. Together with the Team badge and Notebook button, about 210 CSS px (a third of the 664 px viewport) go to chrome before the player row starts. Player names are cut off ("Hù...").
- Log: n/a
- Fix (fixer fills in):

## BUG-009: Ultima: the auto-notebook treats a False-testimony pass as "does not hold" and can star a wrong answer
- Status: fixed
- Severity: major
- Mode: Ultima hard (UI notebook)
- Repro: critic, playtest/feedback.md UX 2. A player holding Stone pestle (w3) passed with False testimony (history #28); the critic's notebook then starred two weapons, Stone pestle and Bronze drum (the critic's own Forensic secret). Screenshot `playtest/shots/round1/critic/27-ultima-gameover.png`.
- Expected: a False-testimony pass proves nothing; never star a card that conflicts with a role secret.
- Actual: `ult_false` pushes the player into `h.passed`, and `computeNB` marks every passed player "does not hold" all 3 cards. With the others ruled out, the card holder's own card became ★.
- Log: n/a (client deduction)
- Fix (fixer fills in): fixed. Cause: the history did not say which passes were False testimony (already public in the log), so the notebook could not tell them apart. Fix: ultima.js records `h.ft` (False-testimony passers) next to `passed`; server `view` sends `ft`; `computeNB` skips "no" marks for players in `h.ft`, and never stars a card (all-no or last-unknown rule) in a category where the player already has a role secret for another card. The classic Accomplice withhold is unchanged (it is meant to look like a pass). Files: game/ultima.js, game/server.js, game/public/app.js. Verified: unit test of `computeNB` extracted from app.js (3 players, Forensic secret w5, A uses False testimony on w3): A/w3 stays blank and only w5 is starred; with `ft` removed (old data) A/w3 = no but the secret guard still stops the wrong star. Ultima bot games (8/9/12p) ran clean.
  - Side note for the rules designer: in classic, the Accomplice withhold logs "X says they have none", a line that only ever appears for a withhold (normal passes are silent), so the table can see it was a lie.

## BUG-010: Lobby Rules button shows the Classic rules when Ultima is selected
- Status: fixed
- Severity: major
- Mode: UI (lobby)
- Repro: critic, playtest/feedback.md UX 3, `playtest/shots/round1/critic/16-ultima-rules.png`. In the lobby pick Ultima, press Rules.
- Expected: the Ultima rules (Hard or Normal, as it will start).
- Actual: "How to play" with Reporter/Innocent/Murderer; `showRules()` only checked `v.ult`, which exists after the game starts.
- Log: n/a
- Fix (fixer fills in): fixed. Cause: `showRules` keyed on `v.ult` only. Fix: in the lobby it also uses `v.settings.game === 'ultima'`; Hard vs Normal follows how the game will start (`ulevel` hard and at least 6 players, else Normal). Files: game/public/app.js. Verified: Playwright on port 3103: classic lobby -> "How to play"; Ultima with 1 player -> "Ultima Normal"; Ultima Hard with 6 players -> "Ultima Hard"; no page errors.
