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
- Status: open
- Severity: major
- Mode: classic team / classic FFA
- Repro: `node playtest/scripts/edge-cases.js --port 3101` (test "classic: AFK human disprover...") against a fast-timer server. Manual: host + 2 bots, roles off, start, press Ready, then do nothing. The first time a bot suggests a card the host holds, the game stops.
- Expected: like Ultima (`ULT_ANSWER`), an answer timeout that auto-shows a card (or skips the player), so one AFK or disconnected player cannot block the table.
- Actual: `g.pending.disprover` stays on the host forever. `classicTick` pauses the turn clock while `g.pending` is set (server.js ~line 459) and nothing ever resolves it. Bots cannot move. The same applies to a Detective `reveal` request aimed at an AFK human. Together with BUG-002 (Leave is client-only), any player who closes the tab in a classic game can freeze it for good.
- Log: `FAIL classic: AFK human disprover does not block the game forever (waited 12 s) -- {"phase":"play","round":1,"pending":{"disprover":"f414b7ec","kind":"suggest"}}`
- Fix (fixer fills in):

## BUG-002: "Leave" never reaches the server: the player keeps their seat, and the host role is never passed on
- Status: open
- Severity: major
- Mode: UI / classic / Ultima
- Repro: `node playtest/scripts/edge-cases.js --port 3101` (test "lobby: ... host leaves"). Manual: two browsers. The host presses Leave (Rời) in the lobby. The second player can never start, change settings or add bots. In a game, a player who left keeps getting turns.
- Expected: Leave (or a long disconnect) removes the player in the lobby and passes the host role to another human. In a game, the player is skipped or their seat is auto-played.
- Actual: `leave()` in app.js only clears localStorage. There is no `/api/leave`. `room.hostId` never changes. A player who left still sits in the room: in classic, each of their turns waits the full 45 s (`CLASSIC_TURN`), and if they hold a matching card the game freezes (BUG-001). In Ultima, every turn and answer of theirs waits for its timer (90 s per turn by default).
- Log: `FAIL lobby: ... -- {"hostId":"c0d0456b","host":"c0d0456b","note":"no /api/leave; host stays host forever"}`
- Fix (fixer fills in):

## BUG-003: Ultima Hard: an eliminated player still takes their second "Frame" turn (the table waits a whole turn timer)
- Status: open
- Severity: major
- Mode: Ultima hard
- Repro: `node playtest/scripts/repro-ult-dead-turn.js` (no server needed). Also seen in 2 of 40 bot games at 9 and 12 players (`run-bot-games.js --mode ult-hard --players 9`). The runner reports `eliminated X got a turn`.
- Expected: when a Framed player (2 turns in a row) is eliminated in the first of those turns (wrong accusation, or a wrong Police arrest), the extra turn is dropped and play moves to the next live player.
- Actual: `nextTurn` in ultima.js runs `if (u.extra > 0) { u.extra--; beginTurn(room) ... }` before it checks `g.elim`, so the dead player gets the turn again. No bot acts for them, no timer is shown (view hides `turnLeft` for eliminated players), and the table sits idle for the full `ULT_TURN` (90 s by default) until the "Time's up!" auto-end. The log also prints "X takes a second turn in a row (framed)" for a player who is out.
- Log: repro output: `after wrong accusation: turn = P1 eliminated = true sub = turn turn ends in 90 s`. Bot game: `Wrong! Taylor is out.` / `Taylor is out! ...` / `Time's up! Taylor's turn ends automatically.`
- Fix (fixer fills in):

## BUG-004: Ultima Hard bot crashes (TypeError) when it plays a Blank-paper pair and no other live player has action cards
- Status: open
- Severity: minor
- Mode: Ultima hard
- Repro: `node playtest/scripts/repro-ult-bot-blankpair.js` (no server needed).
- Expected: the bot skips the pair play, or picks any live player as the target.
- Actual: in ultima.js `botStep`: `X.pick(others().filter(x => (u.acts[x.id] || []).length)).id || others()[0].id`. `X.pick([])` returns undefined, so `.id` throws before the `||` fallback can run. The server logs `bot error TypeError ...` and the bot loses a step (`botFails`). The game recovers because `botPlayed` is already set for that turn.
- Log: `BUG: botStep threw: Cannot read properties of undefined (reading 'id')`
- Fix (fixer fills in):

## BUG-005: Classic role texts (role card + Rules) ignore the difficulty, so they state wrong rules on EASY and HARD
- Status: open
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
- Fix (fixer fills in):

## BUG-006: Round limit falls back to 8 and ignores the difficulty preset (EASY 10 / HARD 5)
- Status: open
- Severity: minor
- Mode: classic (lobby settings)
- Repro: run the server with `DIFFICULTY=HARD` (preset 5 rounds). In the lobby, add bots to reach 6 players, pick Ultima (level Hard). The round field disappears and `setSettings()` sends `maxRounds: 8` (app.js ~line 480). Switch back to Classic: the round limit is now 8, not 5. Sending a settings action with a missing or invalid `maxRounds` through the API does the same.
- Expected: keep the current `room.settings.maxRounds`, or fall back to `CFG.rounds`.
- Actual: server.js `act('settings')`: `parseInt(a.maxRounds, 10) || 8`, and the client sends 8 whenever `#rounds` is not on the page.
- Log: edge-cases.js: settings with junk maxRounds gives `maxRounds: 8` on a NORMAL server (it would also give 8 on HARD or EASY).
- Fix (fixer fills in):

## BUG-007: Ultima: the village-vote result pop-up appears over the game-over screen, and its table rows render with a dark blurred overlay
- Status: open
- Severity: minor
- Mode: UI (Ultima hard)
- Repro: `node playtest/scripts/ui-flow.js --port 3101 --game ultima --bots 5 --lang en --out playtest/shots/round1/tester`. See `playtest/shots/round1/tester/desk-ultima-10-recap-tab1.png`.
- Expected: no vote pop-up once the game is over (or it shows before the end banner). Rows readable on plain paper.
- Actual: the game ended ("The evidence pile ran out!") and then the "Village vote result" modal opened on top of the recap and blocked the recap tabs until OK was pressed. The rows in `.tbl` have a heavy dark vignette or blur over them. The top bar also still shows a "⏱ 0s" pill after game over.
- Log: ui-flow: `recap tab N click failed: locator.click: Timeout` (blocked by the modal)
- Fix (fixer fills in):

## BUG-008: Phone (iPhone 13): the top bar wraps onto 3 rows, with "Leave/Rời" alone on its own row
- Status: open
- Severity: minor
- Mode: UI (mobile)
- Repro: ui-flow.js, phone run. See `playtest/shots/round1/tester/phone-classic-06-table.png`.
- Expected: the top bar fits on 1-2 rows. Room, language, Rules and Leave grouped compactly.
- Actual: the title takes one row, Room/VI-EN/Rules a second, and Leave sits alone on a third. Together with the Team badge and Notebook button, about 210 CSS px (a third of the 664 px viewport) go to chrome before the player row starts. Player names are cut off ("Hù...").
- Log: n/a
- Fix (fixer fills in):
