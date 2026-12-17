# Spinner TD v4.5.3

Ad-free, offline PWA tower defense with collectible hero cards, rotating weekly themes, and play on either side (Hero = defend, Zombie = attack). Plain HTML5 Canvas 2D, no libraries, no build step.

## What's new in v3
1. Hero cards: 16 heroes (4 defenders + 4 attackers per theme), rarities Common/Rare/Epic/Legendary. Overdrive fires the chosen hero's superpower; each hero also has a passive. Duplicates level a hero up (max Lv 5, +15% power per level); max-level duplicates turn into XP.
2. Cards come from chests, first clears, star milestones, boss first clears and goals. Card Binder screen groups sets by theme and side.
3. Attacker mode: AI places the defense; you spend a budget (trickles in, plus a bonus per push) to deploy and upgrade three attacker unit types. Units claw at nearby defenses. Win by bringing the base HP to 0 before pushes run out. Stars depend on how few pushes you used.
4. Themes are data in themes.js (name, palette, skins/names, heroes for both sides, 7 missions, set rewards). Weekly theme rotates on Mondays; past themes stay replayable. Completing a set gives a spinner skin, +5% commander XP, or a bonus chest card.
5. Save screen: auto-save, 5 rotating timestamped backup snapshots with Restore, Back up now, Download backup (.json), Restore from file, copy/paste export/import, last saved and last backup times. v2 saves migrate forward (progress kept, starter heroes, cards for past clears, pre-migration copy kept).
6. Updates: a new service worker waits; the app shows "Update available, tap to reload", which sends skipWaiting and reloads. Settings shows the version and a Check for updates button. Cache: spinner-td-v3.
7. Study questions stay optional (study breaks, revive, double chest, practice).

## What's new in v4
1. Graphics and sound: particles, glow, enemy walk/hit/death effects, procedural theme backgrounds, synthesized sound effects and music, volume sliders, and a Graphics Low/High setting that drops to Low if frames stay slow.
2. New defenses: Tesla Coil, Freeze, Fire and Mine traps, super weapons (Orbital Strike, EMP, Airstrike) and a hero ultimate. Attacker side gains a slow-immune unit, a trap-disarming unit and one super ability.
3. 12 missions per theme on both sides, with bosses on missions 4, 8 and 12. Difficulty: Relaxed, Normal, Veteran.
4. Daily quests (3 per day, banked up to 3 days), a login streak that pauses instead of resetting, mastery stars, and modifier quests that force d20 rules for one run.
5. d20 combat: hit rolls, crit chart on natural 20, fumble chart on natural 1, per-tier attacks per round. Seven toggles in Settings and under "Dice rules" in the pause menu.
6. Study focus settings (exams, topics, Weak areas only). "General" questions appear only in plain Mixed or when picked.
7. questions.json has 315 questions. Save version 4; v3 saves migrate and a pre-migration copy is kept. Cache: spinner-td-v4.

## What's new in v4.1–v4.5
1. v4.1: daily puzzle, chiptune music and jingles, God Mode, and vivid hero portraits with a battlefield badge.
2. v4.2: God Mode trap tray as a 2×4 grid, and Tier 4 defender tower branches.
3. v4.3: Tier 4 attacker branches, Endless Waves, Study Blitz, and the branch cost cut to Tier 3 × 1.2.
4. v4.3.1: overlap fixes (board canvas vs. panel layout, napalm patch timing).
5. v4.4: all 16 heroes redrawn in a toy style (big glossy heads, outlines, distinct hats, hair and props), cached sprites, idle blink, and a ULT pose with a sunburst on the battlefield badge; enemies and bosses in both themes get thick outlines and glossy shading; three new original chiptune tracks (overworld, cave, calm home) rotated by mission.
6. v4.5: Study Blitz "Review missed" mode that drills only questions you got wrong before, filtered by your Study focus, with an empty state that offers a normal Blitz; wrong answers in any Blitz mode join the missed list, and a question leaves it after 2 correct answers in a row; 133 new A+ and Network+ questions (315 to 448). Cache: spinner-td-v4-5.
7. v4.5.1: accuracy audit of the 315 older study questions: fixed one wrong explanation, two ambiguous stems and one invalid distractor, and corrected objective codes to the current exam outlines (IDs unchanged, so saved progress is kept). Change log: ../review/v451-audit.md. Cache: spinner-td-v4-5-1.

## What's new in v4.5.2
1. Leaked enemies (defense side) go back to the start of the path with their current HP and cleared slows, stuns and burns. They still cost lives each time, and a wave ends only when every enemy is killed.
2. A boss that reaches your base loops back instead of leaving, so a mission can't be won while the boss is alive. Its first breach costs 10 lives; each later loop costs 1 life, and reaching the base cracks its shield.
3. Boss decay: each time a boss loops back it loses a share of its max HP. The new Settings option "Boss decay per loop" sets the base rate: 1%, 2%, 3% or Off (default 1%). In missions, some waves add a +1% buff, up to 10% in total. Daily Puzzles use the base rate only. A tag under the boss HP bar shows the current decay, and a boss that reaches 0 HP dies.
4. Study questions are mandatory: there is no skip, and the Android back button can't close an open question.
5. New Settings option "Time between waves": 10s, 20s, 30s, 45s or Manual (default 20s). The countdown starts after any study question is closed, and "Start next wave now" starts the next wave early.
6. Daily Puzzle starting budget raised from 420 to 620 coins.
7. Eye button on the win and loss screens: hides the screen and overlays so the finished battlefield shows for a screenshot. Tap anywhere to bring the screen back.
8. Settings toggles now all read On | Off, and Sound and Haptics are separate rows in the pause menu.
9. Cache: spinner-td-v4-5-2.

## What's new in v4.5.3
1. When a mission ends in a win or loss, the field is cleared of enemies, shots and floating texts, so nothing stale shows behind the end screen or in the eye view.
2. The eye button on the win, loss and puzzle end screens now closes any open tower panel, hides the end card and the bottom tray, and shows a slim strip at the top: Victory or Defeat, map name, day or puzzle date, lives left, kills, version and the local date and time. Tap anywhere to bring the screen back.
3. Cache: spinner-td-v4-5-3.

## Run locally
    cd /workspace/game/app && python3 -m http.server 8000
Open http://localhost:8000 (service workers need https or localhost).

## Files
1. index.html: layout, styles, HUD/panel/modals, update banner, file input
2. themes.js: theme data (Network Defense, Zombie Outbreak)
3. game.js: engine, sim, attacker mode, heroes/cards/goals, rendering, UI, storage/backups, updates, questions + spaced repetition
4. questions.json: 448 questions
5. sw.js: offline cache + update flow (bump CACHE name on release)
6. manifest.webmanifest, icons/icon-192.png, icons/icon-512.png

## Tests (headless Chrome via Playwright, venv at ../testenv)
    ../testenv/bin/python ../tests/v4.py http://localhost:8765/    # v4 checks
    ../testenv/bin/python ../tests/d20.py http://localhost:8765/   # d20 combat
    ../testenv/bin/python ../tests/mod.py http://localhost:8765/   # modifier quests
