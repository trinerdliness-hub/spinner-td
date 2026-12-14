# Spinner TD v3.0.0

Ad-free, offline PWA tower defense with collectible hero cards, rotating weekly themes, and play on either side (Hero = defend, Zombie = attack). Plain HTML5 Canvas 2D, no libraries, no build step.

## What's new in v3
1. Hero cards: 16 heroes (4 defenders + 4 attackers per theme), rarities Common/Rare/Epic/Legendary. Overdrive fires the chosen hero's superpower; each hero also has a passive. Duplicates level a hero up (max Lv 5, +15% power per level); max-level duplicates turn into XP.
2. Cards come from chests, first clears, star milestones, boss first clears and goals. Card Binder screen groups sets by theme and side.
3. Attacker mode: AI places the defense; you spend a budget (trickles in, plus a bonus per push) to deploy and upgrade three attacker unit types. Units claw at nearby defenses. Win by bringing the base HP to 0 before pushes run out. Stars depend on how few pushes you used.
4. Themes are data in themes.js (name, palette, skins/names, heroes for both sides, 7 missions, set rewards). Weekly theme rotates on Mondays; past themes stay replayable. Completing a set gives a spinner skin, +5% commander XP, or a bonus chest card.
5. Save screen: auto-save, 5 rotating timestamped backup snapshots with Restore, Back up now, Download backup (.json), Restore from file, copy/paste export/import, last saved and last backup times. v2 saves migrate forward (progress kept, starter heroes, cards for past clears, pre-migration copy kept).
6. Updates: a new service worker waits; the app shows "Update available, tap to reload", which sends skipWaiting and reloads. Settings shows the version and a Check for updates button. Cache: spinner-td-v3.
7. Study questions stay optional (study breaks, revive, double chest, practice).

## Run locally
    cd /workspace/game/app && python3 -m http.server 8000
Open http://localhost:8000 (service workers need https or localhost).

## Files
1. index.html: layout, styles, HUD/panel/modals, update banner, file input
2. themes.js: theme data (Network Defense, Zombie Outbreak)
3. game.js: engine, sim, attacker mode, heroes/cards/goals, rendering, UI, storage/backups, updates, questions + spaced repetition
4. questions.json: 120 questions
5. sw.js: offline cache + update flow (bump CACHE name on release)
6. manifest.webmanifest, icons/icon-192.png, icons/icon-512.png

## Tests (headless Chrome via Playwright, venv at ../testenv)
    ../testenv/bin/python ../tests/v3.py http://localhost:8765/   # v3 checks: modes, binder, migration, save round trips, update banner
