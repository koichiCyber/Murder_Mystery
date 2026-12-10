# Player feedback - Round 1

Played as a human (guest "Critic") against bots on a scratch server (port 3102, fast timers), desktop 1280x800 plus iPhone 13:
- Classic, Team mode, roles on, 5 players. I was the Detective. A bot Witness won with a correct accusation in **round 3**.
- Ultima Hard, 8 players. I was the Forensic. A bot Police won with a correct accusation in **round 4**. Nobody was jailed in either vote and the Accomplice never acted.
- Ultima Hard, 6 players on a phone (layout check only).

Screenshots: `playtest/shots/round1/critic/` (named `NN-*.png` below). No `playtest/stats.md` existed this round, so balance notes come from these games only.

## Rules / gameplay (for the rules designer)

1. **Games end before most roles matter.** (high)
   - Seen: classic 5p ended in round 3 (Witness bot). Ultima 8p ended in round 4 (Police bot, who knows the location). The Accomplice can seize only from round 4 and votes only from round 5, so in Ultima it never got a meaningful turn. The village vote ran twice and jailed nobody (`24-ultima-vote.png`, `27-ultima-gameover.png`). The evidence-pile win ("around round 6-7") never came close.
   - Why it matters: the Bad team's whole plan (the pile running out, votes, seizing) lands after the game is usually over. Bluffing has no time to build.
   - Suggestion: slow Good's info. For example, Police knows only "the location is one of 2" (like the Witness), or a correct accusation needs a round minimum (round 3+). Or move Accomplice seize/vote earlier (seize at round 3, vote from round 3). Ask the tester for win rate and game length by role over 100+ bot games to confirm.

2. **Knowledge roles can be stacked into a near-solve.** (high)
   - Seen: in Ultima, Forensic (weapon) + Police (location) + Witness (2 suspects) on the same team means two of three answers are known from turn 1. Only the suspect is left, and that falls in 2-3 suggestions.
   - Suggestion: at 6-8 players, deal only one of Forensic/Police. Or give each a "1 of 2" hint instead of the exact card.

3. **Votes are toothless.** (medium)
   - Seen: jailing needs more than half of those remaining. With most bots abstaining it never passed (2/2 votes: "Nobody is jailed").
   - Suggestion: use a plurality of non-abstain votes with a minimum of 3 votes. Or the top vote-getter must reveal their team or 1 card (soft jail). Bots should also abstain less.

4. **Night phase is dead time for most roles.** (medium)
   - Seen: only the Detective acts at night (35 s by default). Everyone else gets a dark screen, and here the previous vote popup was still sitting on it (`24-ultima-night.png`).
   - Suggestion: end the night as soon as the night roles have chosen. Or give the others a tiny night action (for example "watch a player: learn if they used an action card"). Cut the default to about 15 s.

5. **Hunch is weak.** (low)
   - Seen: Hunch showed "Blank paper, False testimony, Hunch" (`21-hunch-result.png`). Knowing the top of the pile rarely changes a decision.
   - Suggestion: after looking, the player may put 1 card at the bottom, or keep 1 of the 3.

6. **Classic turn timer vs Detective power.** (low)
   - Seen: the power, a 3-step suggestion wizard and reading the answer all share 45 s (I timed out on turn 1 with a 30 s test timer: "Critic ran out of time").
   - Suggestion: pause the clock while the Detective reveal resolves, or add +15 s on a player's first turn.

## UX / clarity

1. **Your hand, role power and action cards are below the fold on desktop.** (high)
   - Seen: at 1280x800, "YOUR CARDS", the Detective power selects ("Player… / Suspect / Make them show 1 card") and the action cards sit under the fixed action bar. You only see them by scrolling (`08-table-fullpage.png`, `19b-ultima-table-full.png`). The "Your turn" heading is cut by the bar.
   - Why it matters: new players never find their power, and Ultima players don't see their action cards.
   - Suggestion: dock the hand and action cards in the bottom bar (smaller cards, hover or tap to enlarge), and put the role power as a button in the bar ("Use Detective power").

2. **The auto-notebook marks a wrong answer after False testimony.** (high, also a bug for the tester/fixer)
   - Seen: Ultima game. A player holding Stone pestle (w3) passed using False testimony (history #28). My notebook then showed **two ★ weapons (Stone pestle and Bronze drum)**. Bronze drum was my own Forensic secret (`27-ultima-gameover.png`, weapons rows).
   - Why it matters: players trust the auto-notebook. A wrong ★ leads them into a losing accusation.
   - Suggestion: don't treat a False-testimony pass as "does not hold". Never star a card that conflicts with a role secret.

3. **Rules button in the lobby shows Classic rules when Ultima is selected.** (high)
   - Seen: `16-ultima-rules.png` shows "How to play" with Reporter/Innocent/Murderer even though Ultima is picked. The Ultima rules only appear once the game has started.
   - Suggestion: pick the rules text from `settings.game` in the lobby.

4. **Stale vote popup covers the game-over screen.** (medium)
   - Seen: `27-ultima-gameover.png`. The "Village vote result" modal sits on top of the winner banner. The same popup also covered the night screen.
   - Suggestion: close vote and other modals automatically when the phase changes or the game ends.

5. **Results of secret actions show up only as a small note under the notebook.** (medium)
   - Seen: "Quinn holds no weapon cards." (`09-detective-result.png`) and the Hunch result (`21-hunch-result.png`) appear as a line at the bottom of the notebook. The Detective "none" result is also **not written into the grid** (Quinn's weapon column stayed blank).
   - Suggestion: show a reveal popup like "Riley shows you" (`23-suggest-answered.png`), and write "none of type" results into the notebook.

6. **Onboarding.** (medium)
   - Seen: the landing page opens on the Log in tab and never says what the game is (`01-landing.png`). The lobby says "Difficulty: NORMAL (set in start.bat)", so players can't change it (`04-lobby.png`). The hand intro popup opens on top of the ready check, and with a short timer the game starts while you're still reading your role (`05-readycheck.png`, `06-role.png`).
   - Suggestion: default to the Guest tab and add a one-line pitch. Move difficulty into lobby settings. Keep the ready check running until everyone has pressed Ready (with a longer timeout) and make the intro popups part of it.

7. **Turn order dead time with many bots.** (low)
   - Seen: in Ultima 8p, 7 bots act before your first turn (History 7 when my turn came). At the default BOT_DELAY of 2.5 s plus answers, that's 30-60 s of watching.
   - Suggestion: let the human host go first, or show a "what's happening" ticker so watching is informative.

## Visuals (for the graphics agent)

1. **Phone: the player row overlaps.** (medium)
   - Seen: `32b-phone-table-full.png`. Card-count badges overlap neighbouring avatars, names are cut to "Ro…", the 6th player wraps to its own line, and the counter-window toast covers the Witness hint. The hand sits about 1,600 px down the page.
   - Suggestion: use smaller avatars in a horizontal scroller. Put the toast at the top. Add a sticky mini-hand.

2. **Vote result table glitch.** (low)
   - Seen: `24-ultima-vote.png`. A blurred grey-green glow box with a misaligned gold border sits behind the rows.
   - Suggestion: plain paper rows, and highlight the most-voted player.

3. **Notebook covers a third of the desktop table by default.** (low)
   - Seen: `07-table-myturn.png`.
   - Suggestion: dock it narrower, or start it collapsed, at widths up to 1280.

4. **Strong points to keep:**
   - The accusation spotlight and "CORRECT!" reveal (`13-accuse-reveal-mid.png`).
   - The case-file lobby and login (`04-lobby.png`).
   - The painted cards and "YOURS" dimming in the suggestion wizard (`10-suggest-wizard.png`).
   - The recap tabs (`14-gameover.png`).

## Top 5 changes

1. Bring the hand, role power and action cards above the fold (dock them in the bottom bar) on desktop and phone.
2. Stretch the game so Bad-team mechanics happen: weaken Police/Forensic exact knowledge or require round 3+ for accusations, and move Accomplice seize/vote earlier.
3. Fix the auto-notebook after False testimony (no wrong ★), and write Detective/Hunch results into the notebook with a clear popup.
4. Make votes matter (plurality with a minimum, or a soft jail) and cut night dead time (end early, shorter default).
5. Make the Rules button match the selected mode in the lobby, and auto-close stale modals (vote result over night or game over).

---
History: R1 (2026-12-10) - first critic pass: classic 5p + Ultima Hard 8p + phone; main issues: hand below fold, games end by round 3-4, notebook wrong star after False testimony.
