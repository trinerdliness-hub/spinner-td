/* Spinner TD v5.1.0-alpha.1: Milestone 1 merge. One game, two play types (Defender unified campaign = 2D Path + Paper Grid, Attacker).
   3D Core / 4D Quantum are disabled by window.SPINNER_FLAGS.enable3D4D === false (files stay on disk, reversible). */
(function () {
  'use strict';
  const FLAGS = (window.SPINNER_FLAGS = window.SPINNER_FLAGS || { enable3D4D: false });
  const OFF34 = FLAGS.enable3D4D === false;
  const OFFATK = FLAGS.enableAttacker === false;
  const P = () => window.__TD && window.__TD.P;
  const save = () => { try { window.__TD.save(); } catch (e) {} };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const shards = () => { const p = P(); return (p && p.heroShardsA2) || 0; };
  const coins = () => { const p = P(); if (!p) return 0; if (!p.collectionA8) { try { window.__TD.collectionA8.state(); } catch (e) {} } return (p.collectionA8 && p.collectionA8.coins) || 0; };
  const dayKey = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  function weekStartLabel() { const x = new Date(); const dow = (x.getDay() + 6) % 7; const m = new Date(x.getFullYear(), x.getMonth(), x.getDate() - dow); return (m.getMonth() + 1) + '/' + m.getDate(); }
  function weekKey() { const x = new Date(); const day = Math.floor(Date.UTC(x.getFullYear(), x.getMonth(), x.getDate()) / 86400000); return 'W' + Math.floor((day + 3) / 7); }
  function pop(t) { try { window.__TD.a6.rewardPop(t); } catch (e) {} }

  // ---------------- unified Defender campaign ----------------
  const MISSIONS = () => (window.__TD && window.__TD.missions) || [];
  const STAGES = [];
  // v5.0.0-beta.1 (2D focus): Defender Campaign = 12 pure 2D Path levels, 1:1 with the 12 classic missions.
  // Paper Grid is a separate 5-day test run from the small Home button (lower-left).
  for (let n = 1; n <= 12; n++) STAGES.push({ n, kind: 'path', missionIdx: n - 1 });
  const NLEV = 12;
  function camp() {
    const p = P(); if (!p) return { cleared: {} };
    if (!p.defCampaignV51 || typeof p.defCampaignV51 !== 'object') p.defCampaignV51 = { cleared: {} };
    const c = p.defCampaignV51; if (!c.cleared || typeof c.cleared !== 'object') c.cleared = {};
    if (!c.layout2d12) {
      // convert progress saved under the 15-level layout (Paper bosses at 5/10/15) to the 12-level 2D layout
      c.layout2d12 = true;
      if (c.migrated) {
        const old = c.cleared, map = { 1: 1, 2: 2, 3: 3, 4: 4, 6: 5, 7: 6, 8: 7, 9: 8, 11: 9, 12: 10, 13: 11, 14: 12 }, nc = {};
        for (const k in map) if (old[k]) nc[map[k]] = old[k];
        c.cleared = nc;
      }
    }
    if (!c.synced2d12) {
      // carry over every existing classic 2D clear, straight through all 12 levels (no Paper gate)
      c.synced2d12 = true; c.migrated = true;
      for (const s of STAGES) { const m = MISSIONS()[s.missionIdx]; if (m && p.missions && p.missions[m.id] && p.missions[m.id].clears) c.cleared[s.n] = c.cleared[s.n] || 1; }
      save();
    }
    if (false) {
      c.migrated = true;
      for (const s of STAGES) {
        if (s.n > 1 && !c.cleared[s.n - 1]) break;
        if (s.kind === 'path') { const m = MISSIONS()[s.missionIdx]; if (m && p.missions && p.missions[m.id] && p.missions[m.id].clears) c.cleared[s.n] = 1; else break; }
        else break;
      }
      save();
    }
    return c;
  }
  const isCleared = (n) => !!camp().cleared[n];
  const isUnlocked = (n) => n === 1 || isCleared(n - 1) || !!(P() && P().settings && P().settings.betaTestMode && P().settings.betaUnlockAll); // beta.3 test unlock
  function nextStage() { for (const s of STAGES) if (!isCleared(s.n) && isUnlocked(s.n)) return s; return STAGES[STAGES.length - 1]; }
  const clearedCount = () => STAGES.filter((s) => isCleared(s.n)).length;
  function stageName(s) {
    if (s.kind === 'path') { const m = MISSIONS()[s.missionIdx]; return m ? m.name : 'Mission ' + (s.missionIdx + 1); }
    return 'Paper Grid ' + s.paper + ' \u00B7 ' + s.days + ' Days';
  }
  const kindTag = (s) => s.kind === 'path' ? '\u{1F6E4}\uFE0F 2D Path' : '\u2694\uFE0F BOSS \u00B7 \u{1F4D3} Paper Grid';
  function rewardFor(n, first) { return first ? { coins: 60 + 20 * n, shards: 3 + Math.ceil(n / 2), xp: 30 + 10 * n } : { coins: 15, shards: 1, xp: 10 }; }
  function markCleared(n) {
    const c = camp(); const first = !c.cleared[n];
    c.cleared[n] = (c.cleared[n] || 0) + 1;
    const rw = rewardFor(n, first); const p = P();
    if (p) {
      p.heroShardsA2 = (p.heroShardsA2 || 0) + rw.shards;
      if (p.collectionA8) p.collectionA8.coins = (p.collectionA8.coins || 0) + rw.coins;
      try { window.__TD.a6.gainXp(rw.xp); } catch (e) {}
    }
    save();
    return { first, rw, unlockedNext: n < NLEV && first };
  }
  let activeStage = 0;
  function launchStage(n) {
    const s = STAGES[n - 1]; if (!s || !isUnlocked(n)) { pop('\u{1F512} Clear Level ' + (n - 1) + ' first'); return; }
    closeViews();
    if (s.kind === 'path') {
      const m = MISSIONS()[s.missionIdx]; if (!m) return;
      activeStage = n;
      const p = P(); if (p) p.snapshot = null;
      window.__TD.start(m.id, 'def');
    } else {
      activeStage = 0;
      window.__TD.grid.start({ skin: 'notebook', days: s.days, campStage: n, hpMul: s.hpMul, reflect: s.reflect, boss: s.boss });
      const d = document.getElementById('gbDayTxt'); if (d) d.textContent = 'D1/' + s.days;
      const h = document.getElementById('gbHintA5'); if (h && s.paper === 1) h.textContent = 'Level ' + n + ' \u00B7 ' + s.bossName + ' Paper Grid (' + s.days + ' days). Drag a card onto the grid!';
    }
    setTimeout(syncPlayHome, 50);
  }
  function onMissionEnd(won, m, atk, puzzle) {
    if (!activeStage || atk || puzzle || !m) return;
    const s = STAGES[activeStage - 1]; const mm = MISSIONS()[s.missionIdx];
    if (!mm || mm.id !== m.id) return;
    if (won) {
      const r = markCleared(activeStage);
      setTimeout(() => pop('Level ' + s.n + ' cleared! +' + r.rw.coins + ' \u{1FA99} \u00B7 +' + r.rw.shards + ' \u{1F48E}' + (r.unlockedNext ? ' \u00B7 Level ' + (s.n + 1) + ' unlocked' : '')), 400);
    }
    activeStage = 0;
  }
  function onPaperEnd(n, won, reached) {
    const s = STAGES[n - 1]; if (!s) return '';
    if (!won) return 'Level ' + n + ' \u00B7 reached Day ' + reached + '. Clear all ' + s.days + ' days to unlock Level ' + (n + 1) + '.';
    const r = markCleared(n);
    return '\u2705 Campaign Level ' + n + ' cleared! +' + r.rw.coins + ' \u{1FA99} Coins \u00B7 +' + r.rw.shards + ' \u{1F48E} Shards \u00B7 +' + r.rw.xp + ' XP' + (r.unlockedNext ? '<br>Level ' + (n + 1) + ' unlocked!' : '');
  }

  // ---------------- attacker (v5.0.0-beta.1: 15 levels, bosses at 5 / 10 / 15) ----------------
  const ATK = [];
  { const bossSrc = { 5: 3, 10: 6, 15: 11 }; let k = 0;
    for (let n = 1; n <= 15; n++) {
      if (bossSrc[n]) ATK.push({ n, missionIdx: bossSrc[n], boss: true, bossName: n === 15 ? 'Final Boss' : 'Mini-Boss ' + (n === 5 ? 1 : 2), hpMul: n === 5 ? 1.25 : n === 10 ? 1.4 : 1.6 });
      else ATK.push({ n, missionIdx: k++, boss: false });
    } }
  const atkMission = (a) => { const ms = MISSIONS(); return ms[Math.min(a.missionIdx, ms.length - 1)]; };
  function atkCamp() {
    const p = P(); if (!p) return { cleared: {} };
    if (!p.atkCampaignV51 || typeof p.atkCampaignV51 !== 'object') p.atkCampaignV51 = { cleared: {} };
    const c = p.atkCampaignV51; if (!c.cleared || typeof c.cleared !== 'object') c.cleared = {};
    if (!c.migrated) {
      // keep saved Attacker progress: non-boss levels map 1:1 onto the classic attacker missions, in order
      c.migrated = true;
      for (const a of ATK) {
        if (a.n > 1 && !c.cleared[a.n - 1]) break;
        const m = atkMission(a);
        if (!a.boss && m && p.atkMissions && p.atkMissions[m.id] && p.atkMissions[m.id].clears) c.cleared[a.n] = 1; else break;
      }
      save();
    }
    return c;
  }
  const atkCleared = (n) => !!atkCamp().cleared[n];
  const atkLevelUnlocked = (n) => n === 1 || atkCleared(n - 1);
  function atkProgress() { atkCamp(); return { cleared: ATK.filter((a) => atkCleared(a.n)).length, total: 15 }; }
  let activeAtk = 0;
  function showAttacker() {
    closeViews();
    const el = view('v51Attacker'); const pr = atkProgress();
    el.innerHTML = head('\u2694\uFE0F Attacker \u00B7 Breach & Raid', pr.cleared + '/' + pr.total + ' levels won') +
      '<div class="v51Legend"><span class="tag atk">\u2694\uFE0F Attacker</span><span class="tag boss">\u2694\uFE0F BOSS Breach</span><span class="muted">Deploy attacker units, break through the defenses and breach the core.</span></div>' +
      '<div class="v51Stages">' + ATK.map((a) => {
        const m = atkMission(a); const cl = atkCleared(a.n), un = atkLevelUnlocked(a.n);
        return '<button class="v51Stage atk' + (a.boss ? ' boss' : '') + (cl ? ' cleared' : '') + (un ? '' : ' locked') + '" data-v51="atk" data-n="' + a.n + '"' + (un ? '' : ' disabled') + '>' +
          '<span class="sn">Level ' + a.n + '</span><span class="tag ' + (a.boss ? 'boss' : 'atk') + '">' + (a.boss ? '\u2694\uFE0F BOSS \u00B7 ' + a.bossName : '\u2694\uFE0F Attacker') + '</span>' +
          '<span class="nm">' + esc(m ? m.name : '') + (a.boss ? ' \u00B7 reinforced breach' : '') + '</span><span class="st">' + (cl ? '\u2705 Cleared' : un ? '\u25B6 Play' : '\u{1F512} Locked') + '</span></button>';
      }).join('') + '</div>';
    el.scrollTop = 0;
  }
  function launchAttacker(n) {
    const a = ATK[n - 1]; if (!a) return;
    if (!atkLevelUnlocked(n)) { pop('\u{1F512} Clear Level ' + (n - 1) + ' first'); return; }
    const m = atkMission(a); if (!m) return;
    closeViews(); activeStage = 0; activeAtk = n;
    const p = P(); if (p) p.snapshot = null;
    window.__TD.start(m.id, 'atk');
    if (a.boss) setTimeout(() => {
      // boss breach: tougher fortress core + reinforced AI defenses
      const G = window.__TD.G; if (!G || !G.atk || G.v51Boss) return;
      G.v51Boss = a.n;
      if (typeof G.baseHp === 'number') { G.baseHp = Math.round(G.baseHp * a.hpMul); if (typeof G.baseMax === 'number') G.baseMax = Math.round(G.baseMax * a.hpMul); }
      for (const t of G.towers || []) { if (t.maxHp) { t.maxHp = Math.round(t.maxHp * a.hpMul); t.hp = t.maxHp; } if (t.dmg) t.dmg = t.dmg * (1 + (a.hpMul - 1) * 0.5); }
      G.dirtyUi = true;
    }, 30);
    setTimeout(syncPlayHome, 50);
  }
  function onAtkEnd(won, m) {
    if (!activeAtk || !m) return;
    const a = ATK[activeAtk - 1]; const mm = atkMission(a);
    if (mm && mm.id === m.id && won) {
      const c = atkCamp(); const first = !c.cleared[a.n]; c.cleared[a.n] = (c.cleared[a.n] || 0) + 1;
      const p = P(); const sh = first ? 3 + Math.ceil(a.n / 3) + (a.boss ? 3 : 0) : 1;
      if (p) p.heroShardsA2 = (p.heroShardsA2 || 0) + sh;
      save();
      setTimeout(() => pop('Attacker Level ' + a.n + ' won! +' + sh + ' \u{1F48E}' + (first && a.n < 15 ? ' \u00B7 Level ' + (a.n + 1) + ' unlocked' : '')), 400);
    }
    activeAtk = 0;
  }

  // ---------------- puzzles ----------------
  function pz() {
    const p = P(); if (!p) return {};
    if (!p.puzzlesV51 || typeof p.puzzlesV51 !== 'object') p.puzzlesV51 = {};
    return p.puzzlesV51;
  }
  function dailyDone() { try { const D = window.__TD.daily(); return !!(D.puzzle && D.puzzle.clearedDay === dayKey()); } catch (e) { return false; } }
  const weeklyDone = () => pz().weeklyCleared === weekKey();
  let pendingWeekly = null, dailyBefore = null;
  function startDailyPuzzle() { closeViews(); dailyBefore = dailyDone(); window.__V51_PUZZLE_KEY = null; window.__TD.puzzleStart(); setTimeout(syncPlayHome, 50); }
  function startWeeklyPuzzle() { closeViews(); const k = weekKey(); window.__V51_PUZZLE_KEY = k; pendingWeekly = k; window.__TD.puzzleStart(); setTimeout(syncPlayHome, 50); }
  function onPuzzleEnd(won, puzzle) {
    if (!puzzle) return;
    if (pendingWeekly && puzzle.key === pendingWeekly) {
      const k = pendingWeekly; pendingWeekly = null;
      if (won && pz().weeklyCleared !== k) {
        pz().weeklyCleared = k; const p = P(); p.heroShardsA2 = (p.heroShardsA2 || 0) + 15; save();
        setTimeout(() => pop('\u{1F5D3} Weekly Puzzle solved: +15 \u{1F48E} Shards'), 500);
      }
      return;
    }
    if (won && dailyBefore === false && dailyDone()) { const p = P(); p.heroShardsA2 = (p.heroShardsA2 || 0) + 3; save(); }
    dailyBefore = null;
  }

  // ---------------- views ----------------
  function view(id) {
    let el = document.getElementById(id);
    if (!el) { el = document.createElement('div'); el.id = id; el.className = 'v51View'; document.body.appendChild(el); }
    el.hidden = false; return el;
  }
  function closeViews() { for (const id of ['v51Campaign', 'v51Attacker', 'v51Puzzles']) { const el = document.getElementById(id); if (el) el.hidden = true; } }
  const puzzlesOpen = () => { const el = document.getElementById('v51Puzzles'); return !!el && !el.hidden; };
  const head = (title, sub) => '<div class="v51Head"><button class="v51Back" data-v51="home">\u2190 Home</button><div class="v51Title">' + title + (sub ? '<small>' + sub + '</small>' : '') + '</div><div class="v51Cur">\u{1F48E} ' + shards() + '</div></div>';

  function showCampaign() {
    closeViews(); camp();
    const el = view('v51Campaign');
    const server = window.__BETA2 && window.__BETA2.serverCampaign ? window.__BETA2.serverCampaign() : null;
    const nx = server ? STAGES[server.nextStage - 1] : nextStage();
    el.innerHTML = head(server ? 'Server Board Campaign' : '\u{1F6E1} Defender Campaign', server ? esc(server.name) + ' · ' + server.clearedStages.length + '/' + NLEV + ' cleared · Stage ' + server.nextStage + '/' + NLEV : clearedCount() + '/' + NLEV + ' levels cleared') +
      '<div class="v51Legend"><span class="tag path">\u{1F6E4}\uFE0F 2D Path</span><span class="muted">12 Levels</span><span class="muted">Clear a level to unlock the next.</span></div>' +
      '<div class="v51Stages">' + STAGES.map((s) => {
        const cl = server ? server.isCleared(s.n) : isCleared(s.n), un = server ? server.isUnlocked(s.n) : isUnlocked(s.n);
        const st = cl ? '\u2705 Cleared' : un ? (s.n === nx.n ? '\u25B6 Next' : '\u25B6 Play') : '\u{1F512} Locked';
        return '<button class="v51Stage ' + s.kind + (cl ? ' cleared' : '') + (un ? '' : ' locked') + (un && s.n === nx.n ? ' next' : '') + '" data-v51="stage" data-n="' + s.n + '"' + (un ? '' : ' disabled') + '>' +
          '<span class="sn">Level ' + s.n + '</span><span class="tag ' + s.kind + '">' + kindTag(s) + '</span>' +
          '<span class="nm">' + esc(stageName(s)) + (s.kind === 'paper' ? ' \u00B7 ' + s.bossName : '') + '</span><span class="st">' + st + '</span></button>';
      }).join('') + '</div>';
    el.scrollTop = 0;
  }
  function showPuzzles() {
    closeViews();
    const el = view('v51Puzzles');
    const dd = dailyDone(), wd = weeklyDone();
    let pzInfo = null; try { pzInfo = window.__TD.puzzle(dayKey()); } catch (e) {}
    el.innerHTML = head('\u{1F9E9} Puzzles', 'Daily & Weekly') +
      '<div class="v51PzCard daily"><div class="k">\u{1F9E9} Daily Puzzle' + (dd ? ' \u00B7 \u2705 solved today' : '') + '</div>' +
        '<div class="d">' + (pzInfo ? esc(pzInfo.mapName) + ' \u00B7 ' + pzInfo.waves + ' waves' : 'A fresh tactical puzzle every day.') + '</div>' +
        '<div class="r"><span class="pill">+100 XP</span><span class="pill">Rare card</span><span class="pill">+3 \u{1F48E} Shards</span></div>' +
        '<button class="go" data-v51="daily">' + (dd ? '\u21BB Replay Daily Puzzle' : '\u25B6 Play Daily Puzzle') + '</button></div>' +
      '<div class="v51PzCard weekly"><div class="k">\u{1F5D3} Weekly Puzzle' + (wd ? ' \u00B7 \u2705 solved this week' : '') + '</div>' +
        '<div class="d">One tougher puzzle per week (' + ('Week of ' + weekStartLabel()) + '). Fixed rules until Monday.</div>' +
        '<div class="r"><span class="pill">+15 \u{1F48E} Shards</span><span class="pill">+100 XP</span></div>' +
        '<button class="go" data-v51="weekly">' + (wd ? '\u21BB Replay Weekly Puzzle' : '\u25B6 Play Weekly Puzzle') + '</button></div>' +
      '<div class="v51PzRow"><button data-v51="patrol">\u{1F6E1} Offline Patrol</button><button data-v51="blitz">\u26A1 Study Blitz</button></div>';
  }

  // ---------------- Home rewrite ----------------
  let gearCache = null;
  function gearSvg() { if (gearCache) return gearCache; const g = document.querySelector('#homeA6 .a6Gear'); gearCache = g ? g.innerHTML : '\u2699'; return gearCache; }
  function homeHtml() {
    camp();
    const nx = nextStage(), ap = atkProgress();
    const p = P(); const snap = p && p.snapshot;
    const q = document.getElementById('a6QuestPill'); const qb = q ? q.textContent : 0;
    let loginReady = false; try { const D = window.__TD.daily(); loginReady = D.loginClaimed !== D.day; } catch (e) {}
    let patrolReady = false; try { const s = window.__TD.patrol && window.__TD.patrol.state(); patrolReady = !!s && s.elapsedH >= 1; } catch (e) {}
    const dd = dailyDone(), wd = weeklyDone();
    const dc = clearedCount();
    const canResume = !!(snap && !snap.puzzle);
    return '<div class="a6Top v51Top">' +
        '<button class="a6Quests" data-a6="quests" id="a6QuestsBtn" aria-label="Daily Quests"><span class="bang">!</span>' + (qb ? '<span class="a6Pill" id="a6QuestPill">' + qb + '</span>' : '') + '</button>' +
        '<div class="v51Curs"><div class="a6Shards v51Shard" id="a6ShardPill"><span class="gem">\u{1F48E}</span><span class="cnt" id="a6ShardCnt">' + shards().toLocaleString() + '</span><small>Shards</small></div>' +
        '<div class="v51Coin" id="v51CoinPill"><span>\u{1FA99}</span><span class="cnt" id="v51CoinCnt">' + coins().toLocaleString() + '</span><small>Coins</small></div></div>' +
        '<button class="a6Gear" data-a6="settings" id="a6SettingsBtn" aria-label="Settings">' + gearSvg() + '</button>' +
      '</div>' +
      '<div class="a6Quick">' +
        '<div class="a6QuickL">' +
          '<button class="a6Side daily" data-a6="daily" id="a6DailyBtn"><span class="ico">\u{1F4C5}</span><span class="lbl">Daily</span><span class="a6Dot"' + (loginReady ? '' : ' hidden') + '></span></button>' +
          '<button class="a6Side patrol" data-a5-patrol="1" id="patrolBtnHomeA5"><span class="ico">\u{1F6E1}</span><span class="lbl">Patrol</span><span class="a6Dot" id="a6PatrolDot"' + (patrolReady ? '' : ' hidden') + '></span></button>' +
        '</div>' +
        '<button class="a6Side earn" data-a6="earn" id="a6EarnBtn"><span class="ico">\u{1F4DA}</span><span class="lbl">Study Earn</span></button>' +
      '</div>' +
      (OFFATK ?
      '<div class="v51Plays solo" id="v51DefenderSolo">' +
        '<div class="v51Play def solo" id="v51Defender">' +
          '<div class="v51SoloHead"><span class="art">\u{1F6E1}\uFE0F</span><span class="tt"><span class="t">DEFENDER CAMPAIGN</span><span class="s">12 Levels \u00B7 \u{1F6E4}\uFE0F 2D Path</span></span></div>' +
          '<div class="v51SoloPrev" id="v51SoloPrev">' + [1,2,3,4,5].map((k) => { const n = Math.max(1, Math.min(NLEV - 4, nx.n - 2)) + k - 1; const st = STAGES[n-1]; return '<span class="pv' + (st.kind === 'paper' ? ' boss' : '') + (isCleared(n) ? ' done' : '') + (n === nx.n ? ' cur' : '') + (!isUnlocked(n) ? ' lk' : '') + '">' + (isCleared(n) ? '\u2713' : st.kind === 'paper' ? '\u2694' : n) + '</span>'; }).join('') + '</div>' +
          '<div class="v51Badge" id="v51DefBadge">Level ' + nx.n + '/' + NLEV + ' \u00B7 ' + kindTag(nx) + ' \u00B7 ' + esc(stageName(nx)) + '</div>' +
          '<div class="v51Bar"><i style="width:' + Math.round(dc / NLEV * 100) + '%"></i><span>' + dc + '/' + NLEV + ' cleared</span></div>' +
          '<div class="v51SoloBtns soloMapOnly"><button class="v51MapBtn" data-v51="campaign" id="v51MapBtn">\u{1F5FA}\uFE0F Campaign Map</button></div>' +
        '</div>' +
      '</div>'
      :
      '<div class="v51Plays">' +
        '<div class="v51Play def" id="v51Defender">' +
          '<button class="v51PlayMain" data-v51="defnext" id="v51DefenderBtn"><span class="art">\u{1F6E1}\uFE0F</span><span class="t">DEFENDER</span><span class="s">Unified Campaign</span></button>' +
          '<div class="v51Badge" id="v51DefBadge">Level ' + nx.n + '/' + NLEV + ' \u00B7 ' + kindTag(nx) + '</div>' +
          '<div class="v51Bar"><i style="width:' + Math.round(dc / NLEV * 100) + '%"></i><span>' + dc + '/' + NLEV + '</span></div>' +
          '<button class="v51MapBtn" data-v51="campaign" id="v51MapBtn">\u{1F5FA}\uFE0F Campaign Map</button>' +
        '</div>' +
        '<div class="v51Play atk" id="v51AttackerCard">' +
          '<button class="v51PlayMain" data-v51="attacker" id="v51AttackerBtn"><span class="art">\u2694\uFE0F</span><span class="t">ATTACKER</span><span class="s">Breach &amp; Raid</span></button>' +
          '<div class="v51Badge" id="v51AtkBadge">Levels ' + ap.cleared + '/' + ap.total + '</div>' +
          '<div class="v51Bar"><i style="width:' + Math.round(ap.cleared / ap.total * 100) + '%"></i><span>' + ap.cleared + '/' + ap.total + '</span></div>' +
          '<button class="v51MapBtn" data-v51="attacker" id="v51AtkMapBtn">\u{1F4DC} Mission Select</button>' +
        '</div>' +
      '</div>' ) +
      '<div class="v51PzBanner" id="v51PzBanner">' +
        '<div class="v51PzHead">\u{1F9E9} Daily &amp; Weekly Puzzles</div>' +
        '<div class="v51PzBtns">' +
          '<button data-v51="daily" id="v51DailyPz"><b>Daily Puzzle</b><span class="pill">' + (dd ? '\u2705 done' : '+3 \u{1F48E} \u00B7 +100 XP') + '</span></button>' +
          '<button data-v51="weekly" id="v51WeeklyPz"><b>Weekly Puzzle</b><span class="pill">' + (wd ? '\u2705 done' : '+15 \u{1F48E}') + '</span></button>' +
        '</div>' +
      '</div>' +
      '<div class="v51BottomRow"><button class="v51PaperBtn" data-v51="papertest" id="v51PaperBtn" aria-label="Paper Grid 5-day test"><span class="pi">\u{1F4D3}</span><span>Paper Grid</span><small>(5)</small></button>' +
      '<button class="v51Battle" data-v51="' + (canResume ? 'resume' : 'play') + '" id="v51BattleBtn">' +
        '<span class="bt">' + (canResume ? 'RESUME' : 'PLAY') + '</span>' +
        '<span class="bn">' + (canResume ? 'Resume saved run' : 'Level ' + nx.n + '/' + NLEV) + '</span>' +
        '<span class="br">\u{1F48E} +' + rewardFor(nx.n, !isCleared(nx.n)).shards + ' Shards</span>' +
      '</button></div>';
  }
  let painting = false;
  function paintHome() {
    if (!OFF34 || painting) return;
    const home = document.getElementById('homeA6'); const screen = document.getElementById('screen');
    if (!home || !screen || screen.hidden) return;
    if (home.querySelector('#b2StartScreen')) return;
    if (home.dataset.v51 === '1' && home.querySelector('#v51BattleBtn')) { refreshHomeCounts(); return; }
    painting = true;
    try {
      gearSvg();
      home.innerHTML = homeHtml();
      home.dataset.v51 = '1';
      home.classList.add('v51Home');
    } finally { painting = false; }
  }
  function repaintHome() { const home = document.getElementById('homeA6'); if (home) delete home.dataset.v51; paintHome(); }
  function refreshHomeCounts() {
    const a = document.getElementById('a6ShardCnt'); if (a && a.textContent !== shards().toLocaleString()) a.textContent = shards().toLocaleString();
    const b = document.getElementById('v51CoinCnt'); if (b && b.textContent !== coins().toLocaleString()) b.textContent = coins().toLocaleString();
  }

  // ---------------- bottom nav: 4 tabs ----------------
  function fixNav() {
    if (!OFF34) return;
    const nav = document.getElementById('bottomNavA4');
    if (!nav) return;
    if (nav.dataset.v51 !== '1') {
      nav.innerHTML = '<button data-bnav="armory"><span>\u{1F3EA}</span><small>Armory</small></button>' +
        '<button data-bnav="battle" class="on"><span>\u{1F680}</span><small>Battle</small></button>' +
        '<button data-bnav="loadout"><span>\u{1F0CF}</span><small>Collection</small></button>' +
        '<button data-bnav="expedition"><span>\u{1F9E9}</span><small>Puzzles</small></button>';
      nav.dataset.v51 = '1';
    }
    const lo = document.getElementById('coreLoadoutOverlayA4'), ar = document.getElementById('coreArmoryA4');
    let active = 'battle';
    if (lo && !lo.hidden) active = 'loadout'; else if (ar && !ar.hidden) active = 'armory'; else if (puzzlesOpen()) active = 'expedition';
    nav.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.bnav === active));
  }

  // ---------------- Collection / Armory cleanup ----------------
  function fixCollection() {
    if (!OFF34) return;
    const ov = document.getElementById('coreLoadoutOverlayA4');
    if (!ov || ov.hidden) return;
    const tabs = ov.querySelector(':scope > .a8SubTabs');
    if (tabs && tabs.dataset.v51 !== '1') {
      tabs.innerHTML = '<button class="v51Back" data-v51="home">\u2190 Home</button><div class="v51TabTitle">\u{1F9D9} Hero &amp; Card Collection</div>';
      tabs.dataset.v51 = '1'; tabs.classList.add('v51CollTabs');
    }
    if (!ov.classList.contains('a8ShowColl') && window.__TD.collectionA8) window.__TD.collectionA8.view('collection');
  }
  function fixArmory() {
    if (!OFF34) return;
    const ov = document.getElementById('coreArmoryA4');
    if (!ov || ov.hidden) return;
    ov.querySelectorAll('.armChestCardA4.nova, .armChestCardA4.omega').forEach((c) => { if (!c.hidden) c.hidden = true; });
    const back = ov.querySelector('.cdLoadTopA4 [data-bnav="battle"]');
    if (back && back.textContent !== '\u2190 Home') back.textContent = '\u2190 Home';
    const key = ov.querySelector('[data-arm-key]');
    if (key) {
      const card = key.closest('.armChestCardA4'); const d = card && card.querySelector('.armChestTitleA4');
      if (d && d.dataset.v51 !== '1') { d.textContent = '\u{1F4DA} Study for Shards'; d.dataset.v51 = '1'; const m = card.querySelector('.muted'); if (m) m.textContent = 'Answer 1 study question to earn +3 \u{1F48E} Shards for Rare & Epic Chests'; }
      if (key.textContent !== '\u{1F4DA} Study') key.textContent = '\u{1F4DA} Study';
    }
  }
  function studyForShards() {
    if (!window.__TD.askStudyQ) return;
    window.__TD.askStudyQ('Study for Shards', 'Answer 1 study question to earn +3 \u{1F48E} Shards for Rare & Epic Chests.', (ok) => {
      if (ok !== false) { const p = P(); p.heroShardsA2 = (p.heroShardsA2 || 0) + 3; save(); pop('+3 \u{1F48E} Shards \u00B7 nice studying!'); }
      try { window.__TD.core.switchTab('armory'); } catch (e) {}
    });
  }

  // ---------------- in-play ← Home for 2D Path / Attacker / Puzzles ----------------
  function syncPlayHome() {
    const hud = document.getElementById('hud'); if (!hud) return;
    const G = window.__TD && window.__TD.G;
    const scr = document.getElementById('screen');
    const live = !!G && !!scr && scr.hidden;
    let b = document.getElementById('v51PlayHome');
    if (live && !b) {
      b = document.createElement('button'); b.id = 'v51PlayHome'; b.type = 'button'; b.textContent = '\u2190 Home'; b.setAttribute('aria-label', 'Home');
      hud.insertBefore(b, hud.firstChild);
    }
    if (b && b.hidden !== !live) b.hidden = !live;
    hud.classList.toggle('v51Hud', live);
  }
  function goHomeFromPlay() {
    activeStage = 0; pendingWeekly = null;
    try { window.__TD.a6.closeModal(); } catch (e) {}
    const G = window.__TD.G;
    if (G && G.state !== 'done') {
      const pb = document.getElementById('bPause');
      if (pb) pb.click();
    }
    const q2 = document.querySelector('#modal [data-a="quit"]');
    if (q2) q2.click();
    try { window.__TD.screen('home'); } catch (e) {}
    closeViews();
    setTimeout(() => { repaintHome(); syncPlayHome(); fixNav(); }, 30);
  }

  // ---------------- events ----------------
  document.addEventListener('click', (ev) => {
    const t = ev.target; if (!(t instanceof Element)) return;
    if (t.closest('#v51PlayHome')) { ev.preventDefault(); ev.stopPropagation(); goHomeFromPlay(); return; }
    if (OFF34 && t.closest('[data-arm-key]')) { ev.preventDefault(); ev.stopImmediatePropagation(); studyForShards(); return; }
    const bn = t.closest('#bottomNavA4 [data-bnav]');
    if (bn && OFF34) {
      const k = bn.dataset.bnav;
      closeViews();
      if (k === 'expedition') { ev.preventDefault(); ev.stopImmediatePropagation(); try { window.__TD.core.switchTab('battle'); } catch (e) {} showPuzzles(); fixNav(); return; }
      if (k === 'loadout') { try { window.__TD.collectionA8.view('collection'); } catch (e) {} setTimeout(() => { fixCollection(); fixNav(); }, 0); }
      if (k === 'battle') { setTimeout(() => { repaintHome(); fixNav(); }, 0); }
      setTimeout(() => { fixArmory(); fixNav(); }, 0);
      return;
    }
    const b = t.closest('[data-v51]'); if (!b) return;
    ev.preventDefault();
    const a = b.dataset.v51;
    if (a === 'home') { closeViews(); try { window.__TD.core.switchTab('battle'); } catch (e) {} window.__TD.screen('home'); setTimeout(() => { repaintHome(); fixNav(); }, 0); }
    else if (a === 'campaign') showCampaign();
    else if (a === 'papertest') { closeViews(); activeStage = 0; window.__TD.grid.start({ skin: 'notebook', days: 5, campStage: 0 }); const d = document.getElementById('gbDayTxt'); if (d) d.textContent = 'D1/5'; }
    else if (a === 'stage') launchStage(+b.dataset.n);
    else if (a === 'defnext' || a === 'play') launchStage(nextStage().n);
    else if (a === 'resume') { const c = document.querySelector('#classicHomeA6 [data-a="continue"]'); if (c) c.click(); else launchStage(nextStage().n); }
    else if (a === 'attacker') { if (!OFFATK) showAttacker(); }
    else if (a === 'atk') { if (!OFFATK) launchAttacker(+b.dataset.n); }
    else if (a === 'daily') startDailyPuzzle();
    else if (a === 'weekly') startWeeklyPuzzle();
    else if (a === 'patrol') { try { window.__TD.patrol.open(); } catch (e) {} }
    else if (a === 'blitz') { closeViews(); window.__TD.screen('blitz'); }
    setTimeout(fixNav, 0);
  }, true);

  window.__V51 = {
    stages: STAGES, atkLevels: ATK, camp, nextStage, launchStage, showCampaign, showAttacker, showPuzzles, clearedCount, markCleared, isCleared, isUnlocked, closeViews,
    onMissionEnd: (won, m, atk, puzzle) => { if (puzzle) { onPuzzleEnd(won, puzzle); return; } if (atk) { onAtkEnd(won, m); return; } onMissionEnd(won, m, atk, puzzle); },
    onPaperEnd,
    active: () => activeStage,
    repaint: repaintHome,
  };

  let q = false;
  const mo = new MutationObserver(() => {
    if (q) return; q = true;
    requestAnimationFrame(() => { q = false; try { paintHome(); fixNav(); fixCollection(); fixArmory(); syncPlayHome(); } catch (e) { console.error('[v51]', e); } });
  });
  const boot = () => {
    if (OFF34) document.body.classList.add('v51No34');
    mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
    paintHome(); fixNav(); fixCollection(); fixArmory();
    setInterval(() => { refreshHomeCounts(); syncPlayHome(); }, 1000);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
