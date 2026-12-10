# Bot-game stats

## Round 1 (game-tester, 2026-12-10)

How these were made: `node playtest/scripts/run-bot-games.js --mode <team|ffa|ult-normal|ult-hard> --players N --difficulty D --count 30|20`, with fast timers (BOT_DELAY 50 ms, 3 s turns).
Each game is 1 guest host plus N-1 server bots. The host is driven by the script with the same simple strategy as the bots: it suggests from its remaining candidates and accuses when sure. The host never uses role powers, and a host Accomplice never seizes. Roles are counted for host and bots alike.
Caveat: the classic EASY and HARD rows ran with an 8-round limit, not the preset 10 / 5, because of a runner bug (now fixed: the runner keeps the lobby's default). Ultima Normal uses the 8-round limit (NORMAL preset).
In classic Team mode, "Good: x/y" counts each Good role as winning when the team wins.

Engine health: 700 games, 0 server exceptions, 0 stuck games, 0 card or deal violations (no card in two hands, the solution never dealt, hands differ by at most 1), 0 winners on the wrong team. 2 Ultima Hard games had an eliminated player get a turn (BUG-003).

Total games: 700

| Mode | Players | Diff | Games | Good | Bad | Solo | Nobody | Avg final round | How it ended |
|---|---|---|---|---|---|---|---|---|---|
| team | 3 | EASY | 30 | 30 | 0 | 0 | 0 | 4.9 | X is right! The Good team wins!: 29; The Accomplice is out. The Good team wins!: 1 |
| team | 3 | HARD | 30 | 12 | 18 | 0 | 0 | 4.5 | X is right! The Good team wins!: 12; Accomplice seized the answer! The Bad team wins!: 17; 8 rounds passed with no correct accusation. The Accomplice wins!: 1 |
| team | 3 | NORMAL | 30 | 15 | 15 | 0 | 0 | 4 | Accomplice seized the answer! The Bad team wins!: 15; X is right! The Good team wins!: 15 |
| team | 4 | EASY | 30 | 27 | 3 | 0 | 0 | 4.7 | X is right! The Good team wins!: 22; Accomplice seized the answer! The Bad team wins!: 3; Police made the arrest and the Good team wins!: 3; The Accomplice is out. The Good team wins!: 2 |
| team | 4 | HARD | 30 | 18 | 12 | 0 | 0 | 3.8 | Accomplice seized the answer! The Bad team wins!: 12; X is right! The Good team wins!: 17; Police made the arrest and the Good team wins!: 1 |
| team | 4 | NORMAL | 30 | 17 | 13 | 0 | 0 | 4.9 | X is right! The Good team wins!: 15; Accomplice seized the answer! The Bad team wins!: 12; Police made the arrest and the Good team wins!: 2; 8 rounds passed with no correct accusation. The Accomplice wins!: 1 |
| team | 6 | EASY | 30 | 27 | 3 | 0 | 0 | 4.8 | X is right! The Good team wins!: 22; Police made the arrest and the Good team wins!: 2; Accomplice seized the answer! The Bad team wins!: 3; The Accomplice is out. The Good team wins!: 3 |
| team | 6 | HARD | 30 | 11 | 19 | 0 | 0 | 4.4 | Accomplice seized the answer! The Bad team wins!: 17; The Accomplice is out. The Good team wins!: 1; X is right! The Good team wins!: 9; 8 rounds passed with no correct accusation. The Accomplice wins!: 2; Police made the arrest and the Good team wins!: 1 |
| team | 6 | NORMAL | 30 | 12 | 18 | 0 | 0 | 5.1 | Accomplice seized the answer! The Bad team wins!: 18; X is right! The Good team wins!: 11; Police made the arrest and the Good team wins!: 1 |
| ffa | 3 | EASY | 30 | 0 | 0 | 30 | 0 | 4.7 | X is right and wins!: 30 |
| ffa | 3 | HARD | 30 | 0 | 0 | 30 | 0 | 3.9 | X is right and wins!: 30 |
| ffa | 3 | NORMAL | 30 | 0 | 0 | 30 | 0 | 4.8 | X is right and wins!: 30 |
| ffa | 4 | EASY | 30 | 0 | 0 | 29 | 1 | 5.3 | X is right and wins!: 25; Police wins alone!: 4; 8 rounds passed. Nobody wins.: 1 |
| ffa | 4 | HARD | 30 | 0 | 0 | 30 | 0 | 4 | X is right and wins!: 30 |
| ffa | 4 | NORMAL | 30 | 0 | 0 | 29 | 1 | 4.8 | Police wins alone!: 4; X is right and wins!: 25; 8 rounds passed. Nobody wins.: 1 |
| ffa | 6 | EASY | 30 | 0 | 0 | 29 | 1 | 5.2 | Police wins alone!: 4; X is right and wins!: 25; 8 rounds passed. Nobody wins.: 1 |
| ffa | 6 | HARD | 30 | 0 | 0 | 29 | 1 | 4.4 | X is right and wins!: 28; 8 rounds passed. Nobody wins.: 1; Police wins alone!: 1 |
| ffa | 6 | NORMAL | 30 | 0 | 0 | 29 | 1 | 4.7 | X is right and wins!: 26; 8 rounds passed. Nobody wins.: 1; Police wins alone!: 3 |
| ult-normal | 3 | - | 20 | 0 | 0 | 5 | 15 | 8 | X is right and wins!: 5; 8 rounds passed. Nobody wins.: 15 |
| ult-normal | 6 | - | 20 | 0 | 0 | 8 | 12 | 7.8 | X is right and wins!: 8; 8 rounds passed. Nobody wins.: 12 |
| ult-normal | 9 | - | 20 | 0 | 0 | 7 | 13 | 7.5 | 8 rounds passed. Nobody wins.: 13; X is right and wins!: 7 |
| ult-normal | 12 | - | 20 | 0 | 0 | 12 | 8 | 6.6 | X is right and wins!: 12; 8 rounds passed. Nobody wins.: 8 |
| ult-hard | 3 | - | 20 | 0 | 0 | 9 | 11 | 7.8 | 8 rounds passed. Nobody wins.: 11; X is right and wins!: 9 |
| ult-hard | 6 | - | 20 | 14 | 6 | 0 | 0 | 4 | X is right! The Good team wins!: 11; Accomplice seized the answer! The Bad team wins!: 6; All Accomplices are out. The Good team wins!: 3 |
| ult-hard | 9 | - | 20 | 11 | 9 | 0 | 0 | 4.8 | Accomplice seized the answer! The Bad team wins!: 9; X is right! The Good team wins!: 10; All Accomplices are out. The Good team wins!: 1 |
| ult-hard | 12 | - | 20 | 14 | 6 | 0 | 0 | 3.3 | Accomplice seized the answer! The Bad team wins!: 6; X is right! The Good team wins!: 14 |

| Mode | Players | Diff | Wins by role (role: games won, out of games played with that role) |
|---|---|---|---|
| team | 3 | EASY | witness: 30/30, detective: 30/30 |
| team | 3 | HARD | detective: 12/30, witness: 12/30, accomplice: 18/30 |
| team | 3 | NORMAL | accomplice: 15/30, detective: 15/30, witness: 15/30 |
| team | 4 | EASY | police: 27/30, witness: 27/30, detective: 27/30, accomplice: 3/30 |
| team | 4 | HARD | accomplice: 12/30, witness: 18/30, police: 18/30, detective: 18/30 |
| team | 4 | NORMAL | detective: 17/30, witness: 17/30, police: 17/30, accomplice: 13/30 |
| team | 6 | EASY | witness: 27/30, reporter: 27/30, innocent: 27/30, detective: 27/30, police: 27/30, accomplice: 3/30 |
| team | 6 | HARD | accomplice: 19/30, detective: 11/30, innocent: 11/30, police: 11/30, witness: 11/30, reporter: 11/30 |
| team | 6 | NORMAL | accomplice: 18/30, police: 12/30, witness: 12/30, innocent: 12/30, detective: 12/30, reporter: 12/30 |
| ffa | 3 | EASY | detective: 6/30, witness: 21/30, accomplice: 3/30 |
| ffa | 3 | HARD | accomplice: 18/30, detective: 3/30, witness: 9/30 |
| ffa | 3 | NORMAL | witness: 13/30, accomplice: 10/30, detective: 7/30 |
| ffa | 4 | EASY | witness: 12/30, detective: 4/30, accomplice: 6/30, police: 7/30 |
| ffa | 4 | HARD | witness: 9/30, accomplice: 20/30, detective: 1/30 |
| ffa | 4 | NORMAL | police: 8/30, accomplice: 9/30, witness: 11/30, detective: 1/30 |
| ffa | 6 | EASY | police: 6/30, detective: 2/30, witness: 14/30, accomplice: 2/30, innocent: 2/30, reporter: 3/30 |
| ffa | 6 | HARD | detective: 2/30, witness: 11/30, accomplice: 13/30, police: 1/30, innocent: 2/30 |
| ffa | 6 | NORMAL | reporter: 2/30, accomplice: 10/30, police: 3/30, witness: 11/30, detective: 1/30, innocent: 2/30 |
| ult-normal | 3 | - | bot: 3/?, host: 2/? |
| ult-normal | 6 | - | host: 2/?, bot: 6/? |
| ult-normal | 9 | - | host: 1/?, bot: 6/? |
| ult-normal | 12 | - | bot: 11/?, host: 1/? |
| ult-hard | 3 | - | bot: 4/?, host: 5/? |
| ult-hard | 6 | - | detective: 14/20, villager: 28/40, forensic: 14/20, witness: 14/20, accomplice: 6/20 |
| ult-hard | 9 | - | accomplice: 18/40, detective: 11/20, forensic: 11/20, villager: 33/60, police: 11/20, witness: 11/20 |
| ult-hard | 12 | - | accomplice: 18/60, detective: 14/20, villager: 70/100, witness: 14/20, forensic: 14/20, police: 14/20 |

| Mode | Players | Accusations by role (right/wrong) |
|---|---|---|
| ult-normal | 12 | bot 11/0, host 1/0 |
| ult-hard | 3 | bot 4/0, host 5/0 |
| ult-hard | 6 | forensic 9/0, villager 1/2, accomplice 6/3, detective 1/0 |
| ult-hard | 9 | accomplice 9/6, forensic 2/1, witness 0/1, detective 1/2, police 3/1, villager 4/2 |
| ult-hard | 12 | accomplice 6/3, forensic 5/0, witness 0/1, police 7/2, villager 2/3 |

(Accusation counts exist only for runs made after that counter was added. One extra classic FFA 6-player NORMAL run of 40 games gave: accomplice 20 right / 0 wrong, witness 10/4, police 2/1, reporter 2/1, innocent 2/0, detective 1/0.)

### Observations for the rules designer
- Classic Team, EASY: Good wins 90-100% (3 players: 30/30). The Accomplice (no weapon, no withhold, seize from round 5) almost never wins.
- Classic Team, NORMAL and HARD, 6 players: Bad wins 60-63%, almost all through "Accomplice seized the answer". At 3-4 players it is closer to even.
- Classic FFA: the Accomplice dominates on HARD (18/30 at 3 players, 20/30 at 4). The Detective is the weakest role everywhere (1-7 wins out of 30) and almost never accuses (1 accusation in 40 FFA 6-player games), even though it suggests as often as other roles. Its power (a random player shows a card of the type with most candidates) adds little next to the Witness's free location or the Accomplice's suspect and weapon. Possibly also weak bot use of the power (bots target a random player).
- Ultima Normal: 40-75% of games end "8 rounds passed. Nobody wins." (3 players: 15/20). With no roles and 1 suggestion per turn, 8 rounds is too short. Consider a higher default limit for Ultima Normal, or a scaled one.
- Ultima Hard 6-12 players: Good wins 55-70%. At 12 players games end around round 3.3, before the 3 Accomplices can seize (from round 4). The Forensic (knows the weapon) is the top accuser: 16 right, 1 wrong.
- Ultima Hard with 3 players silently plays as Normal (the UI says so in the lobby). Rows "ult-hard 3" equal Normal.
