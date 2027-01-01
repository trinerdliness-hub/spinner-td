/* Spinner TD 5.1.0-alpha.1: Gamma Mode — Turn-Based Tactics MVP (Noll & Pip in Veyra) */
(function () {
  'use strict';

  const SAVE_KEY = 'spinner-td-tactics-v1';
  const COLS = 5, ROWS = 4;
  const COL_NAMES = ['A', 'B', 'C', 'D', 'E'];

  const SVG_ICONS = {
    longshot: '<svg viewBox="0 0 32 32"><rect width="32" height="32" rx="6" fill="#0f2d25"/><path d="M9 24 L23 8 M17 8 H23 V14" stroke="#34d399" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M8 10 Q18 16 8 22" stroke="#a7f3d0" stroke-width="2" fill="none"/></svg>',
    trapper: '<svg viewBox="0 0 32 32"><rect width="32" height="32" rx="6" fill="#2e1f0d"/><polygon points="7,23 11,11 16,20 21,11 25,23" fill="none" stroke="#fbbf24" stroke-width="2.4" stroke-linejoin="round"/><line x1="6" y1="24" x2="26" y2="24" stroke="#f59e0b" stroke-width="2.4"/></svg>',
    weaver: '<svg viewBox="0 0 32 32"><rect width="32" height="32" rx="6" fill="#1e1538"/><circle cx="16" cy="15" r="7" fill="none" stroke="#c084fc" stroke-width="2.3"/><circle cx="16" cy="15" r="2.8" fill="#fde047"/><path d="M16 5 V8 M16 22 V27" stroke="#c084fc" stroke-width="2"/></svg>',
    scrapling: '<svg viewBox="0 0 32 32"><rect width="32" height="32" rx="6" fill="#3a121b"/><circle cx="16" cy="16" r="8" fill="#ef4444"/><circle cx="13" cy="14" r="1.8" fill="#fef08a"/><circle cx="19" cy="14" r="1.8" fill="#fef08a"/><path d="M12 20 L16 18 L20 20" stroke="#1f2937" stroke-width="2" fill="none"/></svg>',
    ogre: '<svg viewBox="0 0 32 32"><rect width="32" height="32" rx="6" fill="#2c1d12"/><rect x="7" y="8" width="18" height="17" rx="5" fill="#b45309" stroke="#fde68a" stroke-width="1.5"/><circle cx="12" cy="14" r="2" fill="#fef2f2"/><circle cx="20" cy="14" r="2" fill="#fef2f2"/><path d="M11 21 H21" stroke="#451a03" stroke-width="2.5"/></svg>',
    slinger: '<svg viewBox="0 0 32 32"><rect width="32" height="32" rx="6" fill="#2d1a2e"/><path d="M16 25 V15 M16 15 L10 8 M16 15 L22 8" stroke="#f472b6" stroke-width="2.6" stroke-linecap="round"/><circle cx="16" cy="9" r="3" fill="#fde047"/></svg>',
    assassin: '<svg viewBox="0 0 32 32"><rect width="32" height="32" rx="6" fill="#3b0a1a"/><path d="M8 24 L24 8 M19 8 H24 V13" stroke="#fb7185" stroke-width="2.8" stroke-linecap="round"/><circle cx="12" cy="12" r="3" fill="#f43f5e"/></svg>',
    boss: '<svg viewBox="0 0 32 32"><rect width="32" height="32" rx="6" fill="#3d1414"/><circle cx="16" cy="17" r="9" fill="#f59e0b" stroke="#fef08a" stroke-width="2"/><polygon points="11,8 16,3 21,8" fill="#ef4444"/><circle cx="13" cy="15" r="2" fill="#111827"/><circle cx="19" cy="15" r="2" fill="#111827"/><polygon points="14,19 18,19 16,23" fill="#dc2626"/></svg>',
  };

  const RUNES = [
    { id: 'zone_amp', name: 'Barbed Calibration', desc: 'Kill zones deal +35% damage.' },
    { id: 'pierce_edge', name: 'Overpenetration Lens', desc: 'Longshot deals +20% base damage.' },
    { id: 'ember_spark', name: 'Ember Infusion', desc: 'Skills inflict Burn (6 dmg on enemy turn).' },
    { id: 'tide_chill', name: 'Tide Chiller', desc: 'Slowed enemies take +25% damage from all hits.' },
    { id: 'iron_guard', name: 'Bulwark Plate', desc: 'Firewall Brute +18 max HP & stronger intercept.' },
    { id: 'quick_boots', name: 'Haste Straps', desc: 'Party +1 movement range on Round 1 & 3.' },
  ];

  const PARTY_TEMPLATES = [
    {
      id: 'brute', name: 'Brute', fullName: 'Firewall Brute', role: 'Front Tank',
      img: 'img/portrait-firewall-brute-cut.png',
      maxHp: 58, ac: 4, mark: 11, move: 1, atkDmg: 14, range: 1,
      skillName: 'Push Bash', skillDesc: '18 dmg + pushes enemy 1 tile (into zones!)',
      startPos: [1, 1], face: 'front',
    },
    {
      id: 'longshot', name: 'Longshot', fullName: 'Longshot', role: 'Piercing Ranger',
      icon: 'longshot',
      maxHp: 34, ac: 7, mark: 10, move: 1, atkDmg: 16, range: 5,
      skillName: 'Piercing Volley', skillDesc: 'Pierces entire column (+25% per enemy hit)',
      startPos: [3, 0], face: 'front',
    },
    {
      id: 'sysadmin', name: 'SysAdmin', fullName: 'SysAdmin', role: 'Healer / Support',
      img: 'img/portrait-sysadmin-cut.png',
      maxHp: 42, ac: 6, mark: 12, move: 1, atkDmg: 10, range: 3,
      skillName: 'Patch & Shield', skillDesc: 'Heals ally 22 HP + grants 10 Shield',
      startPos: [2, 1], face: 'front',
    },
    {
      id: 'trapper', name: 'Trapper', fullName: 'Trapper', role: 'Zone Engineer',
      icon: 'trapper',
      maxHp: 38, ac: 6, mark: 12, move: 1, atkDmg: 11, range: 2,
      skillName: 'Lay Zone', skillDesc: 'Places Spike (14 dmg) or Caltrop (Slow) zone',
      startPos: [1, 3], face: 'front',
    },
    {
      id: 'weaver', name: 'Weaver', fullName: 'Lantern Weaver', role: 'Slow Controller',
      icon: 'weaver',
      maxHp: 36, ac: 7, mark: 11, move: 1, atkDmg: 12, range: 4,
      skillName: 'Tide Snare', skillDesc: 'Slows target + adjacent foes & amplifies zone dmg',
      startPos: [3, 3], face: 'front',
    },
  ];

  const BATTLES = [
    {
      id: 1, name: 'Nettleford Gate', xp: 60,
      subtitle: 'Formation, Cover & Kill Zones · 2 lanes + Bog Ogre',
      banter: [
        ['Noll', 'Wait — I wrote a friendly wandering merchant into this gate scene!'],
        ['Pip', 'The Bog Ogre ate him. Would you like to roll to inspect its loot table?'],
        ['Noll', 'Keep Longshot behind Brute for cover. Let\'s salvage this session!'],
      ],
      spawns: [
        { type: 'scrapling', col: 1, row: 0, lane: false },
        { type: 'scrapling', col: 2, row: 0, lane: false },
        { type: 'ogre', col: 2, lane: true },
        { type: 'scrapling', col: 3, lane: true },
        { type: 'scrapling', col: 1, lane: true },
      ],
      assassinSchedule: [],
      isBoss: false,
      dropsEgg: true,
    },
    {
      id: 2, name: 'Crowded Market Road', xp: 80,
      subtitle: 'Zones, Slows & Telegraphed Backdoor Assassin',
      banter: [
        ['Noll', 'Stay sharp! The alley behind Row 4 has a suspiciously neat chalk mark.'],
        ['Pip', 'That\'s a Backdoor Assassin entry. Block the tile, trap it, or turn around!'],
        ['Noll', 'If you face rear, backstab bonus vanishes. Rules-as-written saves lives.'],
      ],
      spawns: [
        { type: 'scrapling', col: 0, row: 0, lane: false },
        { type: 'scrapling', col: 2, row: 0, lane: false },
        { type: 'slinger', col: 3, lane: true },
        { type: 'scrapling', col: 4, lane: true },
        { type: 'ogre', col: 1, lane: true },
      ],
      assassinSchedule: [{ warnRound: 1, enterRound: 2, col: 4, row: 3 }],
      isBoss: false,
      dropsEgg: false,
    },
    {
      id: 3, name: 'Mother Marrow\'s Nest', xp: 120,
      subtitle: 'Pattern-Puzzle Boss · Dodge Nest Stamp to Expose for 2× DMG!',
      banter: [
        ['Noll', 'A giant clockwork hen guarding treasure chests? Who approved my notes?!'],
        ['Pip', 'Read her 3-step cycle above the grid. Dodge Nest Stamp or Slow her to Expose her!'],
        ['Noll', 'Exposed means double damage. Time to break our own boss fight.'],
      ],
      spawns: [
        { type: 'boss', col: 2, row: 0, lane: false },
        { type: 'scrapling', col: 0, row: 0, lane: false },
        { type: 'scrapling', col: 4, row: 0, lane: false },
      ],
      assassinSchedule: [{ warnRound: 2, enterRound: 3, col: 0, row: 3 }],
      isBoss: true,
      dropsEgg: false,
    },
  ];

  const ENEMY_TYPES = {
    scrapling: { name: 'Scrapling', hp: 22, ac: 8, dmg: 8, move: 2, range: 1, initBonus: 0, icon: 'scrapling' },
    ogre: { name: 'Bog Ogre', hp: 54, ac: 7, dmg: 14, move: 1, range: 1, initBonus: 4, icon: 'ogre', heavy: true },
    slinger: { name: 'Slinger', hp: 26, ac: 8, dmg: 10, move: 1, range: 4, initBonus: 2, icon: 'slinger', ranged: true },
    assassin: { name: 'Backdoor Assassin', hp: 28, ac: 6, dmg: 13, move: 2, range: 1, initBonus: 0, icon: 'assassin', assassin: true },
    boss: { name: 'Mother Marrow', hp: 165, ac: 6, dmg: 15, move: 1, range: 2, initBonus: 3, icon: 'boss', boss: true },
  };

  const BOSS_CYCLE = [
    { id: 'peck', name: 'Peck Sweep', desc: 'Hits Row 1–2 (14 dmg)' },
    { id: 'stamp', name: 'Nest Stamp', desc: '2×2 slam · Miss = EXPOSED!' },
    { id: 'flock', name: 'Flock Call', desc: 'Summons 2 Scraplings' },
  ];

  function defaultSave() {
    return {
      v: 1,
      cleared: [],
      runes: [],
      eggOwned: false,
      eggIdentified: false,
      whistleOwned: false,
      bossNotesSeen: false,
      banterOff: false,
      replayDay: {},
      answeredIds: {},
      activeRoundQ: null,
    };
  }

  function loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return defaultSave();
      const o = JSON.parse(raw);
      return Object.assign(defaultSave(), o && typeof o === 'object' ? o : {});
    } catch (e) { return defaultSave(); }
  }

  function writeSave(st) {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(st)); } catch (e) {}
  }

  let SAVE = loadSave();
  let ov = null;
  let view = 'hub'; // 'hub' | 'battle'
  let B = null; // live battle state
  let modal = null; // { type: 'question' | 'focus' | 'result' | 'rune' | 'item', ... }
  let qGuardUntil = 0;
  let qActiveAt = 0;
  let qGuardTimer = null;

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sfx = (n) => { try { window.SpinnerAudio && window.SpinnerAudio.play(n); } catch (e) {} };
  const hasRune = (id) => SAVE.runes.indexOf(id) >= 0;
  const dayKey = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };

  // Register audio provider
  function registerAudio() {
    if (!window.SpinnerAudio || !window.SpinnerAudio.configure) return;
    window.SpinnerAudio.configure('tactics', () => {
      if (!ov || ov.hidden) return null;
      if (view === 'hub' || !B) return { owner: 'tactics-hub', track: 'home', tension: false };
      const hasAssassin = B.enemies.some((e) => e.hp > 0 && e.type === 'assassin') || B.assassinWarns.length > 0;
      const track = B.def.isBoss ? 'tension' : (B.def.id === 1 ? 'tutorial' : 'battle1');
      return { owner: B, track, tension: !!(B.def.isBoss || hasAssassin), question: !!(modal && modal.type === 'question') };
    });
  }

  // Visibility guard for study question anti-farm (0.8s tap lock when returning to foreground)
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && modal && modal.type === 'question' && !modal.answered) {
      armQuestionGuard();
    }
  });

  function armQuestionGuard() {
    const now = performance.now();
    qGuardUntil = now + 800;
    qActiveAt = qGuardUntil;
    if (qGuardTimer) clearTimeout(qGuardTimer);
    qGuardTimer = setTimeout(() => {
      if (modal && modal.type === 'question') render();
    }, 820);
  }

  function nextId() { return 'u' + Math.random().toString(36).slice(2, 8); }

  function createBattle(battleId, restarted) {
    const def = BATTLES.find((x) => x.id === battleId) || BATTLES[0];
    const party = PARTY_TEMPLATES.map((t) => {
      const hpBonus = (t.id === 'brute' && hasRune('iron_guard')) ? 18 : 0;
      return {
        uid: t.id, id: t.id, name: t.name, fullName: t.fullName, role: t.role,
        img: t.img || null, icon: t.icon || null,
        hp: t.maxHp + hpBonus, maxHp: t.maxHp + hpBonus, shield: 0,
        ac: t.ac, mark: t.mark, move: t.move, atkDmg: t.atkDmg, range: t.range,
        skillName: t.skillName, skillDesc: t.skillDesc,
        row: t.startPos[0], col: t.startPos[1], face: t.face,
        moved: false, acted: false, overwatch: false, interceptUsed: false,
        extraMove: 0,
      };
    });

    const enemies = [];
    const lanes = [[], [], [], [], []];
    for (const sp of def.spawns) {
      const et = ENEMY_TYPES[sp.type];
      const e = {
        uid: nextId(), type: sp.type, name: et.name, icon: et.icon,
        hp: et.hp, maxHp: et.hp, ac: et.ac, dmg: et.dmg, move: et.move, range: et.range,
        initBonus: et.initBonus, heavy: !!et.heavy, ranged: !!et.ranged, assassin: !!et.assassin, boss: !!et.boss,
        row: sp.lane ? -1 : sp.row, col: sp.col,
        slow: 0, burn: 0, markVuln: false, zoneVuln: false, pushedThisRound: false,
        exposed: 0, init: 0,
      };
      if (sp.lane) lanes[sp.col].push(e);
      else enemies.push(e);
    }

    const battle = {
      def,
      round: 1,
      restarted: !!restarted,
      party,
      enemies,
      lanes,
      zones: [], // { row, col, kind: 'spike'|'caltrop', rounds: 3, triggers: 4 }
      assassinWarns: [], // { row, col, enterRound }
      focus: 0,
      focusPower: false,
      selectedUid: party[0].uid,
      mode: 'select', // 'select' | 'move' | 'attack' | 'skill' | 'zone_spike' | 'zone_caltrop'
      banterIdx: 0,
      banterClosed: !!SAVE.banterOff,
      log: 'Round 1 · ' + def.name + '. Answer the study question for +1 Focus, or act directly.',
      roundQDone: false,
      usedQIds: [],
      bossStepIdx: 0,
      bossStampCorner: 0,
      bossWarnCells: [],
      ended: false,
      won: false,
    };

    rollInitiatives(battle);
    scheduleRoundEvents(battle);
    return battle;
  }

  function rollInitiatives(b) {
    const all = b.enemies.filter((e) => e.hp > 0);
    for (const e of all) e.init = 1 + ((Math.random() * 10) | 0) + e.initBonus;
    all.sort((a, c) => a.init - c.init || a.col - c.col);
  }

  function scheduleRoundEvents(b) {
    for (const sc of b.def.assassinSchedule) {
      if (sc.warnRound === b.round) {
        if (!b.assassinWarns.some((w) => w.row === sc.row && w.col === sc.col)) {
          b.assassinWarns.push({ row: sc.row, col: sc.col, enterRound: sc.enterRound });
          b.log = '⚠ Backdoor Assassin marked ' + COL_NAMES[sc.col] + (sc.row + 1) + '! Block, trap, or face rear.';
        }
      }
    }
    if (b.def.isBoss) updateBossTelegraph(b);
  }

  function updateBossTelegraph(b) {
    const step = BOSS_CYCLE[b.bossStepIdx % BOSS_CYCLE.length];
    b.bossWarnCells = [];
    if (step.id === 'peck') {
      for (let r = 0; r <= 1; r++) for (let c = 0; c < COLS; c++) b.bossWarnCells.push(r + ',' + c);
    } else if (step.id === 'stamp') {
      const corners = [[0, 1], [0, 3], [2, 3], [2, 1]];
      const [sr, sc] = corners[b.bossStampCorner % corners.length];
      for (let dr = 0; dr < 2; dr++) for (let dc = 0; dc < 2; dc++) {
        const rr = Math.min(ROWS - 1, sr + dr), cc = Math.min(COLS - 1, sc + dc);
        b.bossWarnCells.push(rr + ',' + cc);
      }
    }
  }

  function livingParty() { return B ? B.party.filter((u) => u.hp > 0) : []; }
  function livingEnemies() { return B ? B.enemies.filter((e) => e.hp > 0) : []; }
  function laneEnemyCount() { return B ? B.lanes.reduce((s, l) => s + l.length, 0) : 0; }
  function partyAt(r, c) { return livingParty().find((u) => u.row === r && u.col === c) || null; }
  function enemyAt(r, c) { return livingEnemies().find((e) => e.row === r && e.col === c) || null; }
  function zoneAt(r, c) { return B.zones.find((z) => z.row === r && z.col === c) || null; }
  function selectedUnit() { return livingParty().find((u) => u.uid === B.selectedUid) || livingParty()[0] || null; }

  function isCovered(u) {
    if (u.row <= 0) return false;
    return livingParty().some((a) => a.uid !== u.uid && a.row === u.row - 1 && Math.abs(a.col - u.col) <= 1);
  }

  function moveBudget(u) {
    let m = u.move + (u.extraMove || 0);
    if (hasRune('quick_boots') && (B.round === 1 || B.round === 3)) m += 1;
    return m;
  }

  function rollHit(attackerMark, targetAc) {
    const need = attackerMark + (10 - targetAc);
    const rawPct = Math.round(((21 - need) / 20) * 100);
    const pct = Math.max(50, Math.min(95, rawPct));
    const roll = 1 + ((Math.random() * 20) | 0);
    const crit = roll === 20;
    const fumble = roll === 1;
    const hit = crit || (!fumble && (roll * 5 >= (100 - pct)));
    return { roll, pct, hit, crit, fumble };
  }

  function dealDamageToEnemy(e, baseDmg, opts) {
    opts = opts || {};
    let dmg = baseDmg;
    if (e.markVuln) { dmg = Math.round(dmg * 1.2); e.markVuln = false; }
    if (e.slow > 0 && hasRune('tide_chill')) dmg = Math.round(dmg * 1.25);
    if (opts.isZone) {
      if (e.zoneVuln) dmg = Math.round(dmg * 1.3);
      if (hasRune('zone_amp')) dmg = Math.round(dmg * 1.35);
      if (SAVE.eggIdentified) dmg = Math.round(dmg * 1.2);
    }
    if (e.boss && e.exposed > 0) dmg = Math.round(dmg * 2);
    if (opts.focusBoost) dmg = Math.round(dmg * 1.5);
    if (opts.crit) dmg = Math.round(dmg * 1.5);
    if (opts.graze) dmg = Math.max(1, Math.round(dmg * 0.5));
    e.hp = Math.max(0, e.hp - dmg);
    return dmg;
  }

  function triggerZoneOnEnemy(e) {
    const z = zoneAt(e.row, e.col);
    if (!z || e.hp <= 0) return '';
    let note = '';
    if (z.kind === 'spike') {
      const d = dealDamageToEnemy(e, 14, { isZone: true });
      z.triggers--;
      note = ' Spike zone dealt ' + d + '!';
    } else if (z.kind === 'caltrop') {
      const d = dealDamageToEnemy(e, 6, { isZone: true });
      e.slow = 2;
      z.triggers--;
      note = ' Caltrops dealt ' + d + ' & Slowed!';
      if (e.boss) { e.exposed = Math.max(e.exposed, 1); note += ' Boss EXPOSED!'; }
    }
    if (z.triggers <= 0) {
      B.zones = B.zones.filter((x) => x !== z);
      sfx('shutdown');
    }
    return note;
  }

  // Party actions
  function doMove(u, r, c) {
    const dist = Math.abs(u.row - r) + Math.abs(u.col - c);
    if (dist < 1 || dist > moveBudget(u) || enemyAt(r, c)) return false;
    const swap = partyAt(r, c);
    if (swap) {
      if (dist > 1) return false;
      swap.row = u.row; swap.col = u.col;
    }
    u.row = r; u.col = c;
    u.moved = true;
    B.mode = 'select';
    sfx('place');
    B.log = u.name + ' moved to ' + COL_NAMES[c] + (r + 1) + (swap ? ' (swapped with ' + swap.name + ')' : '') + '.';
    render();
    return true;
  }

  function doAttackTarget(u, e, isSkill) {
    const focusBoost = B.focusPower;
    B.focusPower = false;
    let msg = '';
    if (!isSkill) {
      const hr = rollHit(u.mark, e.ac);
      let base = u.atkDmg;
      if (u.id === 'longshot' && hasRune('pierce_edge')) base = Math.round(base * 1.2);
      const dealt = dealDamageToEnemy(e, base, { crit: hr.crit, graze: !hr.hit, focusBoost });
      if (u.id === 'sysadmin') e.markVuln = true;
      msg = u.name + ' rolled ' + hr.roll + (hr.crit ? ' CRIT!' : hr.hit ? ' hit' : ' graze') + ' on ' + e.name + ' for ' + dealt + ' dmg.';
      if (hr.fumble) msg += ' Pip: "The enemy is writing that 1 down in its diary."';
    } else if (u.id === 'brute') {
      const dealt = dealDamageToEnemy(e, 18, { focusBoost });
      msg = 'Brute Push Bash hit ' + e.name + ' for ' + dealt + '!';
      if (e.hp > 0 && (!e.heavy || e.pushedThisRound)) {
        const nr = Math.max(0, e.row - 1);
        if (nr !== e.row && !enemyAt(nr, e.col) && !partyAt(nr, e.col)) {
          e.row = nr; e.pushedThisRound = true;
          msg += ' Pushed to ' + COL_NAMES[e.col] + (nr + 1) + '!' + triggerZoneOnEnemy(e);
        }
      } else if (e.heavy) {
        e.pushedThisRound = true;
        msg += ' (Ogre braced first push.)';
      }
      if (hasRune('ember_spark') && e.hp > 0) e.burn = 2;
    } else if (u.id === 'longshot') {
      const col = e.col;
      const targets = livingEnemies().filter((x) => x.col === col).sort((a, c) => c.row - a.row);
      if (B.lanes[col].length) targets.push(B.lanes[col][0]);
      let count = 0, tot = 0;
      for (const t of targets) {
        const base = Math.round((hasRune('pierce_edge') ? 19 : 16) * (1 + 0.25 * count));
        const d = dealDamageToEnemy(t, base, { focusBoost });
        tot += d; count++;
        if (t.hp <= 0 && t.row === -1) B.lanes[col] = B.lanes[col].filter((x) => x !== t);
      }
      msg = 'Longshot Piercing Volley skewered ' + count + ' foe(s) in col ' + COL_NAMES[col] + ' for ' + tot + ' total dmg!';
    } else if (u.id === 'weaver') {
      const targets = livingEnemies().filter((x) => x.row === e.row && Math.abs(x.col - e.col) <= 1);
      if (!targets.includes(e)) targets.push(e);
      let tot = 0;
      for (const t of targets) {
        tot += dealDamageToEnemy(t, 12, { focusBoost });
        t.slow = 2; t.zoneVuln = true;
        if (t.boss) t.exposed = Math.max(t.exposed, 1);
        if (hasRune('ember_spark') && t.hp > 0) t.burn = 2;
      }
      msg = 'Weaver Tide Snare slowed ' + targets.length + ' foe(s) (' + tot + ' dmg)' + (targets.some((t) => t.boss) ? ' · Boss EXPOSED!' : '!');
    }
    u.acted = true;
    B.mode = 'select';
    sfx(isSkill ? 'overcharge' : 'tap');
    B.log = msg;
    checkBattleEnd();
    render();
  }

  function doHealAlly(u, ally) {
    const focusBoost = B.focusPower;
    B.focusPower = false;
    const heal = Math.round(22 * (focusBoost ? 1.5 : 1));
    ally.hp = Math.min(ally.maxHp, ally.hp + heal);
    ally.shield = Math.max(ally.shield, focusBoost ? 15 : 10);
    u.acted = true;
    B.mode = 'select';
    sfx('overcharge');
    B.log = 'SysAdmin patched ' + ally.name + ' (+' + heal + ' HP, +' + ally.shield + ' Shield).';
    render();
  }

  function doPlaceZone(u, r, c, kind) {
    if (enemyAt(r, c)) return false;
    const existing = zoneAt(r, c);
    if (existing) B.zones = B.zones.filter((z) => z !== existing);
    if (B.zones.length >= 4) B.zones.shift();
    const boost = B.focusPower;
    B.focusPower = false;
    B.zones.push({ row: r, col: c, kind, rounds: 3 + (boost ? 1 : 0), triggers: 4 + (boost ? 2 : 0) });
    u.acted = true;
    B.mode = 'select';
    sfx('place');
    B.log = 'Trapper laid ' + (kind === 'spike' ? 'Spike Zone' : 'Caltrop Zone') + ' at ' + COL_NAMES[c] + (r + 1) + '.';
    render();
    return true;
  }

  function canAttackEnemy(u, e, isSkill) {
    if (e.hp <= 0) return false;
    if (e.row === -1) {
      // Approach lane enemy: reachable by ranged units in same column or range >= 3
      return (u.id === 'longshot' && u.col === e.col) || (u.range >= 3 && u.row <= 1 && Math.abs(u.col - e.col) <= 1);
    }
    if (isSkill && u.id === 'longshot') return u.col === e.col;
    const dist = Math.abs(u.row - e.row) + Math.abs(u.col - e.col);
    return dist <= (isSkill && u.id === 'brute' ? 1 : u.range);
  }

  // Enemy Phase
  function endPartyTurn() {
    if (!B || B.ended) return;
    B.mode = 'select';
    B.focusPower = false;
    const notes = [];

    // 1. Assassin entries scheduled for this round
    for (let i = B.assassinWarns.length - 1; i >= 0; i--) {
      const w = B.assassinWarns[i];
      if (w.enterRound <= B.round + 1) {
        B.assassinWarns.splice(i, 1);
        const et = ENEMY_TYPES.assassin;
        const a = {
          uid: nextId(), type: 'assassin', name: et.name, icon: et.icon,
          hp: et.hp, maxHp: et.hp, ac: et.ac, dmg: et.dmg, move: et.move, range: 1,
          initBonus: 0, assassin: true, row: w.row, col: w.col,
          slow: 0, burn: 0, markVuln: false, zoneVuln: false, pushedThisRound: false, exposed: 0, init: 1,
          justEntered: true,
        };
        if (partyAt(w.row, w.col) || enemyAt(w.row, w.col)) {
          const rc = (Math.random() * COLS) | 0;
          a.row = -1; a.col = rc;
          B.lanes[rc].unshift(a);
          notes.push('Assassin entry at ' + COL_NAMES[w.col] + (w.row + 1) + ' was blocked! Rerouted to Lane ' + COL_NAMES[rc] + '.');
        } else {
          B.enemies.push(a);
          const zNote = triggerZoneOnEnemy(a);
          notes.push('Backdoor Assassin entered ' + COL_NAMES[w.col] + (w.row + 1) + '!' + zNote);
          sfx('wave');
        }
      }
    }

    // 2. Approach lanes advance into Row 0 if open
    for (let c = 0; c < COLS; c++) {
      if (!B.lanes[c].length) continue;
      const lead = B.lanes[c][0];
      if (lead.ranged) {
        const target = livingParty().filter((u) => u.col === c).sort((a, b) => a.row - b.row)[0];
        if (target) {
          let d = lead.dmg;
          if (isCovered(target)) d = Math.round(d * 0.7);
          damagePartyUnit(target, d, false, notes, 'Slinger');
        }
        continue;
      }
      if (!enemyAt(0, c) && !partyAt(0, c)) {
        B.lanes[c].shift();
        lead.row = 0; lead.col = c;
        B.enemies.push(lead);
        const zNote = triggerZoneOnEnemy(lead);
        notes.push(lead.name + ' entered ' + COL_NAMES[c] + '1.' + zNote);
      } else if (partyAt(0, c)) {
        damagePartyUnit(partyAt(0, c), lead.dmg, false, notes, lead.name);
      }
    }

    // 3. Board enemies act by initiative
    rollInitiatives(B);
    for (const e of livingEnemies()) {
      if (e.burn > 0) {
        e.hp = Math.max(0, e.hp - 6);
        e.burn--;
        if (e.hp <= 0) { notes.push(e.name + ' burned out!'); continue; }
      }
      if (e.justEntered) { e.justEntered = false; continue; }
      if (e.boss) {
        runBossStep(e, notes);
        continue;
      }
      const steps = e.slow > 0 ? (B.round % 2 === 0 ? Math.max(1, e.move - 1) : Math.max(0, e.move - 1)) : e.move;
      if (e.slow > 0) e.slow--;
      // Move toward nearest living party unit
      for (let s = 0; s < steps && e.hp > 0; s++) {
        const adj = livingParty().find((u) => Math.abs(u.row - e.row) + Math.abs(u.col - e.col) === 1);
        if (adj) break;
        const nearest = livingParty().sort((a, c) => (Math.abs(a.row - e.row) + Math.abs(a.col - e.col)) - (Math.abs(c.row - e.row) + Math.abs(c.col - e.col)))[0];
        if (!nearest) break;
        const dr = Math.sign(nearest.row - e.row), dc = Math.sign(nearest.col - e.col);
        const tries = dr !== 0 ? [[e.row + dr, e.col], [e.row, e.col + dc]] : [[e.row, e.col + dc], [e.row + dr, e.col]];
        for (const [nr, nc] of tries) {
          if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && !enemyAt(nr, nc) && !partyAt(nr, nc)) {
            e.row = nr; e.col = nc;
            const zn = triggerZoneOnEnemy(e);
            if (zn) notes.push(e.name + zn);
            // Check party overwatch
            const ow = livingParty().find((u) => u.overwatch && Math.abs(u.row - e.row) + Math.abs(u.col - e.col) <= u.range);
            if (ow && e.hp > 0) {
              ow.overwatch = false;
              const od = dealDamageToEnemy(e, ow.atkDmg, {});
              notes.push(ow.name + ' Overwatch hit ' + e.name + ' for ' + od + '!');
            }
            break;
          }
        }
      }
      if (e.hp <= 0) continue;
      // Attack adjacent party unit
      const target = livingParty().find((u) => Math.abs(u.row - e.row) + Math.abs(u.col - e.col) === 1);
      if (target) {
        const isRear = e.assassin && e.row >= target.row;
        let dmg = e.dmg;
        if (isRear && target.face === 'front') dmg = Math.round(dmg * 1.75);
        damagePartyUnit(target, dmg, isRear, notes, e.name);
      }
    }

    // 4. Cleanup & Next Round
    B.zones.forEach((z) => z.rounds--);
    B.zones = B.zones.filter((z) => z.rounds > 0 && z.triggers > 0);
    B.enemies = B.enemies.filter((e) => e.hp > 0);
    for (const u of livingParty()) {
      u.moved = false; u.acted = false; u.overwatch = false; u.interceptUsed = false; u.extraMove = 0;
    }
    for (const e of livingEnemies()) e.pushedThisRound = false;

    if (checkBattleEnd()) {
      render();
      return;
    }

    B.round++;
    B.roundQDone = false;
    SAVE.activeRoundQ = null;
    writeSave(SAVE);
    scheduleRoundEvents(B);
    B.log = notes.length ? notes.slice(0, 2).join(' ') : ('Round ' + B.round + ' begins.');
    render();
    openRoundQuestion();
  }

  function runBossStep(boss, notes) {
    const step = BOSS_CYCLE[B.bossStepIdx % BOSS_CYCLE.length];
    if (boss.exposed > 0) boss.exposed--;
    if (step.id === 'peck') {
      const hits = livingParty().filter((u) => u.row <= 1);
      if (hits.length) {
        for (const u of hits) damagePartyUnit(u, 14, false, notes, 'Mother Marrow Peck Sweep');
      } else {
        notes.push('Mother Marrow Peck Sweep missed everyone!');
      }
    } else if (step.id === 'stamp') {
      const warnSet = new Set(B.bossWarnCells);
      const hits = livingParty().filter((u) => warnSet.has(u.row + ',' + u.col));
      if (hits.length) {
        for (const u of hits) damagePartyUnit(u, 17, false, notes, 'Nest Stamp');
      } else {
        boss.exposed = 2;
        notes.push('★ Nest Stamp hit nobody! Mother Marrow is EXPOSED (2× DMG)!');
        sfx('overcharge');
      }
      B.bossStampCorner = (B.bossStampCorner + 1) % 4;
    } else if (step.id === 'flock') {
      let spawned = 0;
      for (const c of [0, 4]) {
        if (!enemyAt(0, c) && !partyAt(0, c)) {
          const et = ENEMY_TYPES.scrapling;
          B.enemies.push({
            uid: nextId(), type: 'scrapling', name: et.name, icon: et.icon,
            hp: et.hp, maxHp: et.hp, ac: et.ac, dmg: et.dmg, move: et.move, range: 1,
            initBonus: 0, row: 0, col: c, slow: 0, burn: 0, markVuln: false, zoneVuln: false, pushedThisRound: false, exposed: 0, init: 2,
          });
          spawned++;
        }
      }
      notes.push('Mother Marrow Flock Call summoned ' + spawned + ' Scrapling(s)!');
      sfx('wave');
    }
    B.bossStepIdx = (B.bossStepIdx + 1) % BOSS_CYCLE.length;
    updateBossTelegraph(B);
  }

  function damagePartyUnit(target, dmg, isRear, notes, srcName) {
    // Interception by Firewall Brute if orthogonally adjacent and facing attacker
    let victim = target;
    if (target.id !== 'brute') {
      const brute = livingParty().find((u) => u.id === 'brute' && !u.interceptUsed && Math.abs(u.row - target.row) + Math.abs(u.col - target.col) === 1);
      if (brute && ((isRear && brute.face === 'rear') || (!isRear && brute.face === 'front'))) {
        brute.interceptUsed = true;
        victim = brute;
        dmg = Math.max(1, Math.round(dmg * (hasRune('iron_guard') ? 0.7 : 0.85)));
        notes.push('Brute intercepted ' + srcName + ' for ' + target.name + '!');
      }
    }
    let rem = dmg;
    if (victim.shield > 0) {
      const soak = Math.min(victim.shield, rem);
      victim.shield -= soak; rem -= soak;
    }
    victim.hp = Math.max(0, victim.hp - rem);
    notes.push(srcName + ' hit ' + victim.name + ' for ' + dmg + (isRear && victim.face === 'front' ? ' (REAR!)' : '') + '.');
  }

  function checkBattleEnd() {
    if (!B || B.ended) return true;
    const foesLeft = livingEnemies().length + laneEnemyCount();
    const partyLeft = livingParty().length;
    if (foesLeft === 0) {
      B.ended = true; B.won = true;
      onBattleWon();
      return true;
    }
    if (partyLeft === 0) {
      B.ended = true; B.won = false;
      onBattleLost();
      return true;
    }
    return false;
  }

  function onBattleWon() {
    try { window.SpinnerAudio && window.SpinnerAudio.end(B, true); } catch (e) {}
    const id = B.def.id;
    const firstClear = SAVE.cleared.indexOf(id) < 0;
    if (firstClear) SAVE.cleared.push(id);
    let xpPaid = 0;
    if (!B.restarted) {
      if (firstClear) xpPaid = B.def.xp;
      else if (SAVE.replayDay[id] !== dayKey()) {
        SAVE.replayDay[id] = dayKey();
        xpPaid = Math.round(B.def.xp * 0.25);
      }
    }
    if (xpPaid > 0 && window.__TD && window.__TD.grantPreXp) {
      window.__TD.grantPreXp(xpPaid);
    }
    let lootNote = '';
    if (B.def.dropsEgg && !SAVE.eggOwned) {
      SAVE.eggOwned = true;
      lootNote = 'Found weird item: Lumpy Egg (Unidentified)! Spend Focus from a study question to identify it.';
    }
    if (B.def.isBoss && !SAVE.whistleOwned) {
      SAVE.whistleOwned = true;
      lootNote = 'Boss drop: Whistle of the Yard (+10% party attack accuracy)!';
    }
    SAVE.activeRoundQ = null;
    writeSave(SAVE);

    const availableRunes = RUNES.filter((r) => SAVE.runes.indexOf(r.id) < 0);
    const offers = availableRunes.sort(() => Math.random() - 0.5).slice(0, 3);
    modal = { type: 'result', won: true, xpPaid, lootNote, offers, pickedRune: null };
  }

  function onBattleLost() {
    try { window.SpinnerAudio && window.SpinnerAudio.end(B, false); } catch (e) {}
    if (B.def.isBoss) SAVE.bossNotesSeen = true;
    SAVE.activeRoundQ = null;
    writeSave(SAVE);
    modal = { type: 'result', won: false, xpPaid: 0, lootNote: B.def.isBoss ? 'Boss pattern notes saved for your retry.' : 'Your downed units recover back in Nettleford.', offers: [] };
  }

  // ---------------- Study Question per round + anti-farming ----------------
  function getQuestionPool() {
    try {
      if (window.__TD && window.__TD.tacticsQuestionPool) return window.__TD.tacticsQuestionPool();
    } catch (e) {}
    return [];
  }

  function pickRoundQuestion() {
    const pool = getQuestionPool();
    if (!pool.length) return null;
    // Restore exact saved question if reloaded mid-round
    if (SAVE.activeRoundQ && SAVE.activeRoundQ.battleId === B.def.id && SAVE.activeRoundQ.round === B.round) {
      const found = pool.find((q) => q.id === SAVE.activeRoundQ.id);
      if (found) return { q: found, order: SAVE.activeRoundQ.order };
    }
    const fresh = pool.filter((q) => B.usedQIds.indexOf(q.id) < 0);
    const src = fresh.length ? fresh : pool;
    const q = src[(Math.random() * src.length) | 0];
    const order = q.choices.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) {
      const j = (Math.random() * (i + 1)) | 0;
      const tmp = order[i]; order[i] = order[j]; order[j] = tmp;
    }
    B.usedQIds.push(q.id);
    SAVE.activeRoundQ = { battleId: B.def.id, round: B.round, id: q.id, order };
    writeSave(SAVE);
    return { q, order };
  }

  function openRoundQuestion() {
    if (!B || B.ended || B.roundQDone) return;
    const picked = pickRoundQuestion();
    if (!picked) {
      B.roundQDone = true;
      B.log = 'Question bank still loading — normal turn ready.';
      render();
      return;
    }
    modal = {
      type: 'question',
      q: picked.q,
      order: picked.order,
      answered: false,
      pickedIdx: -1,
      correct: false,
      fast: false,
      skipped: false,
    };
    armQuestionGuard();
    render();
  }

  function answerQuestion(displayIdx) {
    if (!modal || modal.type !== 'question' || modal.answered) return;
    const now = performance.now();
    if (now < qGuardUntil) return; // 0.8s anti-accidental-tap guard
    const origIdx = modal.order[displayIdx];
    const correct = origIdx === modal.q.answerIndex;
    const fast = correct && (now - qActiveAt) < 1500; // <1.5s fast-answer anti-farm guard
    modal.answered = true;
    modal.pickedIdx = displayIdx;
    modal.correct = correct;
    modal.fast = fast;

    // Record in existing study SRS without firing Classic streak XP
    try {
      if (window.__TD && window.__TD.recordTacticsAnswer) {
        window.__TD.recordTacticsAnswer(modal.q, correct);
      }
    } catch (e) {}

    if (correct && !fast) {
      B.focus = Math.min(2, B.focus + 1);
      sfx('correct');
      B.log = 'Correct! +1 Focus (' + B.focus + '/2).';
    } else if (correct && fast) {
      sfx('correct');
      B.log = 'Correct (under 1.5s — recorded in study stats, no Focus granted).';
    } else {
      sfx('wrong');
      B.log = 'Missed — full normal turn still available!';
    }
    B.roundQDone = true;
    SAVE.activeRoundQ = null;
    writeSave(SAVE);
    render();
  }

  function skipQuestion() {
    if (!modal || modal.type !== 'question' || modal.answered) return;
    B.roundQDone = true;
    SAVE.activeRoundQ = null;
    writeSave(SAVE);
    modal = null;
    B.log = 'Question skipped (no Focus, not counted as wrong). Normal turn ready.';
    render();
  }

  // ---------------- Focus spend ----------------
  function openFocusModal() {
    if (!B || B.focus <= 0) return;
    modal = { type: 'focus' };
    render();
  }

  function spendFocus(kind) {
    if (!B || B.focus <= 0) return;
    B.focus--;
    if (kind === 'power') {
      B.focusPower = true;
      B.log = '★ Focus spent: Next attack/skill/heal has +50% power!';
    } else if (kind === 'move') {
      const u = selectedUnit();
      if (u) u.extraMove = (u.extraMove || 0) + 2;
      B.log = '★ Focus spent: ' + (u ? u.name : 'Unit') + ' gained +2 movement this round!';
    } else if (kind === 'zone') {
      if (B.zones.length) {
        B.zones[0].triggers += 2; B.zones[0].rounds += 1;
        B.log = '★ Focus spent: Kill zone boosted (+2 triggers, +1 round)!';
      } else {
        B.focusPower = true;
        B.log = '★ Focus spent: Next Trapper zone will gain +2 triggers & +1 round!';
      }
    } else if (kind === 'identify' && SAVE.eggOwned && !SAVE.eggIdentified) {
      SAVE.eggIdentified = true;
      writeSave(SAVE);
      B.log = '★ Identified Lumpy Egg → Clockwork Hen Charm (+20% zone damage)!';
      sfx('upgrade');
      modal = null;
      render();
      return;
    }
    sfx('overcharge');
    modal = null;
    render();
  }

  // ---------------- Rendering ----------------
  function ensureOverlay() {
    if (ov) return ov;
    ov = document.createElement('div');
    ov.id = 'tacOverlay';
    ov.hidden = true;
    document.body.appendChild(ov);
    ov.addEventListener('click', onClick);
    return ov;
  }

  function unitVisual(u) {
    if (u.img) return '<div class="tacUnitIcon"><img src="' + u.img + '" alt="' + esc(u.name) + '"></div>';
    return '<div class="tacUnitIcon">' + (SVG_ICONS[u.icon] || '') + '</div>';
  }

  function renderHub() {
    const cleared = SAVE.cleared.length;
    const eggText = !SAVE.eggOwned
      ? 'No weird items yet — clear Battle 1 to loot the Lumpy Egg.'
      : SAVE.eggIdentified
        ? 'Clockwork Hen Charm (Identified) — +20% Kill Zone damage.'
        : 'Lumpy Egg (Unidentified) — Spend 1 Focus from a study question during battle to identify!';
    return '<div class="tacTop">' +
      '<div class="tacTopLeft"><button type="button" class="tacBackBtn" data-tac="home">← HOME</button><div><div class="tacTitle">GAMMA · TACTICS</div><div class="tacSub">Veyra · Nettleford Camp</div></div></div>' +
      '<span class="tacFocusPill">' + cleared + '/3 Cleared</span>' +
    '</div>' +
    '<div class="tacHub">' +
      '<div class="tacBanner"><h2>Noll &amp; Pip in Veyra</h2><p>The dice flew out of the tray and dropped Noll into his own half-mapped campaign. Protect Longshot, funnel foes into kill zones, answer 1 study question per round for Focus, and solve Mother Marrow\'s pattern.</p></div>' +
      '<div class="tacSecHead">Nettleford Battles (Alpha Test)</div>' +
      BATTLES.map((bt) => {
        const isCl = SAVE.cleared.indexOf(bt.id) >= 0;
        const unlocked = bt.id === 1 || SAVE.cleared.indexOf(bt.id - 1) >= 0;
        return '<button type="button" class="tacBattleCard' + (isCl ? ' cleared' : '') + (bt.isBoss ? ' boss' : '') + (!unlocked ? ' locked' : '') + '" data-tac="start" data-id="' + bt.id + '"' + (!unlocked ? ' disabled' : '') + '>' +
          '<div><b>Battle ' + bt.id + ': ' + esc(bt.name) + '</b><small>' + esc(bt.subtitle) + '</small></div>' +
          '<span class="tacBattleBadge">' + (isCl ? '✓ CLEARED' : unlocked ? '▶ FIGHT' : '🔒 LOCKED') + '</span>' +
        '</button>';
      }).join('') +
      '<div class="tacCard"><h3>Quirky Gear &amp; Weird Items</h3>' +
        '<div class="tacItemRow"><div><b>' + (SAVE.eggIdentified ? '🥚 Clockwork Hen Charm' : SAVE.eggOwned ? '❓ Lumpy Egg (Unidentified)' : '🎒 Empty Satchel') + '</b><small>' + esc(eggText) + '</small></div></div>' +
        (SAVE.whistleOwned ? '<div class="tacItemRow"><div><b>📣 Whistle of the Yard</b><small>Boss trophy · pulls Scraplings &amp; boosts accuracy.</small></div></div>' : '') +
      '</div>' +
      '<div class="tacCard"><h3>Party Runes (' + SAVE.runes.length + '/' + RUNES.length + ')</h3>' +
        (SAVE.runes.length ? '<div class="tacRuneChips">' + SAVE.runes.map((id) => { const r = RUNES.find((x) => x.id === id); return '<span class="tacRuneChip">' + esc(r ? r.name : id) + '</span>'; }).join('') + '</div>' : '<small style="color:#94a3b8">Win battles to draft 1 of 3 runes.</small>') +
      '</div>' +
    '</div>';
  }

  function renderBattle() {
    const u = selectedUnit();
    const boss = B.def.isBoss ? livingEnemies().find((e) => e.boss) : null;
    const warnSet = new Set(B.bossWarnCells);
    const banterLine = B.def.banter[B.banterIdx % B.def.banter.length];

    let bossHtml = '';
    if (boss) {
      const hpPct = Math.max(0, Math.round((boss.hp / boss.maxHp) * 100));
      const steps = [0, 1, 2].map((off) => BOSS_CYCLE[(B.bossStepIdx + off) % BOSS_CYCLE.length]);
      bossHtml = '<div class="tacBossBar" id="tacBossBar">' +
        '<div class="tacBossHead"><b>🐔 ' + esc(boss.name) + ' (' + boss.hp + '/' + boss.maxHp + ')</b>' +
        '<div class="tacBossHp"><i style="width:' + hpPct + '%"></i></div>' +
        (boss.exposed > 0 ? '<span class="tacExposedTag">EXPOSED 2×</span>' : '') + '</div>' +
        '<div class="tacPatternSteps">' + steps.map((st, idx) =>
          '<div class="tacStep' + (idx === 0 ? ' now' : '') + '"><b>' + (idx === 0 ? 'NOW: ' : 'NEXT: ') + esc(st.name) + '</b>' + esc(st.desc) + '</div>'
        ).join('') + '</div></div>';
    }

    const banterHtml = (!B.banterClosed && banterLine)
      ? '<div class="tacBanter"><div><b>' + esc(banterLine[0]) + ':</b> ' + esc(banterLine[1]) + '</div><button type="button" data-tac="banterNext" aria-label="Next line">▸</button><button type="button" data-tac="banterClose" aria-label="Close banter">✕</button></div>'
      : '';

    const approachHtml = '<div class="tacApproach">' + COL_NAMES.map((cn, c) => {
      const lane = B.lanes[c];
      const lead = lane[0];
      const canHit = lead && u && !u.acted && ((B.mode === 'attack' && canAttackEnemy(u, lead, false)) || (B.mode === 'skill' && canAttackEnemy(u, lead, true)));
      return '<div class="tacLane' + (canHit ? ' targetable' : '') + '" data-tac-lane="' + c + '">' +
        '<span class="tacLaneLbl">' + cn + '↓</span>' +
        (lead ? '<div style="font-weight:800;color:#fecaca">' + esc(lead.name.split(' ')[0]) + '</div><div class="tacLaneQ">' + lead.hp + ' HP' + (lane.length > 1 ? ' · +' + (lane.length - 1) : '') + '</div>' : '<span style="color:#475569">—</span>') +
      '</div>';
    }).join('') + '</div>';

    let gridHtml = '<div class="tacGrid" id="tacGrid">';
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const pu = partyAt(r, c);
        const en = enemyAt(r, c);
        const zn = zoneAt(r, c);
        const aw = B.assassinWarns.find((w) => w.row === r && w.col === c);
        const cls = ['tacCell', r < 2 ? 'front' : 'back'];
        if (u && pu && pu.uid === u.uid) cls.push('selected');
        if (warnSet.has(r + ',' + c)) cls.push('bossWarn');
        if (aw) cls.push('assassinWarn');

        if (u && B.mode === 'move' && !u.moved) {
          const d = Math.abs(u.row - r) + Math.abs(u.col - c);
          if (d >= 1 && d <= moveBudget(u) && !en && (!pu || d === 1)) cls.push('moveOpt');
        } else if (u && !u.acted && B.mode === 'attack' && en && canAttackEnemy(u, en, false)) {
          cls.push('atkOpt');
        } else if (u && !u.acted && B.mode === 'skill') {
          if (u.id === 'sysadmin' && pu) cls.push('healOpt');
          else if (u.id !== 'trapper' && en && canAttackEnemy(u, en, true)) cls.push('atkOpt');
        } else if (u && !u.acted && (B.mode === 'zone_spike' || B.mode === 'zone_caltrop') && !en) {
          cls.push('zoneOpt');
        }

        let inner = '<span class="tacCoord">' + COL_NAMES[c] + (r + 1) + '</span>';
        if (aw) inner += '<span class="tacWarnTag">⚠ R' + aw.enterRound + '</span>';
        if (pu) {
          const hpP = Math.max(0, Math.round((pu.hp / pu.maxHp) * 100));
          inner += '<div class="tacUnit' + (pu.acted ? ' acted' : '') + '">' +
            unitVisual(pu) +
            '<div class="tacUnitName">' + esc(pu.name) + '</div>' +
            '<div class="tacHpBar"><i style="width:' + hpP + '%"></i></div>' +
            '<span class="tacFaceBadge' + (pu.face === 'rear' ? ' rear' : '') + '">' + (pu.face === 'rear' ? '▼' : '▲') + '</span>' +
            (pu.overwatch ? '<span class="tacStatusDot">👁</span>' : '') +
          '</div>';
        } else if (en) {
          const hpP = Math.max(0, Math.round((en.hp / en.maxHp) * 100));
          inner += '<div class="tacUnit enemy">' +
            unitVisual(en) +
            '<div class="tacUnitName">' + esc(en.name.split(' ')[0]) + '</div>' +
            '<div class="tacHpBar"><i style="width:' + hpP + '%"></i></div>' +
            (en.slow > 0 ? '<span class="tacStatusDot">❄</span>' : en.exposed > 0 ? '<span class="tacStatusDot">★</span>' : '') +
          '</div>';
        }
        if (zn) inner += '<span class="tacZoneTag ' + zn.kind + '">' + (zn.kind === 'spike' ? '▲ SPIKE ' : '❄ SLOW ') + zn.triggers + '</span>';
        gridHtml += '<div class="' + cls.join(' ') + '" data-tac-cell="' + r + ',' + c + '">' + inner + '</div>';
      }
    }
    gridHtml += '</div>';

    const trapSkill = u && u.id === 'trapper';
    const deckHtml = '<div class="tacDeck">' +
      '<div class="tacUnitMeta">' +
        (u ? '<span><b>' + esc(u.fullName) + '</b> · ' + u.hp + '/' + u.maxHp + ' HP' + (u.shield ? ' (+' + u.shield + '🛡)' : '') + (isCovered(u) ? ' · Cover' : '') + '</span>' : '<span>No active unit</span>') +
        (u ? '<button type="button" class="tacMiniBtn" data-tac="face">Face: ' + (u.face === 'front' ? '▲ Front' : '▼ Rear') + '</button>' : '') +
      '</div>' +
      '<div class="tacCmdGrid">' +
        '<button type="button" class="tacCmd' + (B.mode === 'move' ? ' on' : '') + '" data-tac="cmd" data-cmd="move"' + (!u || u.moved ? ' disabled' : '') + '>MOVE<small>' + (u ? moveBudget(u) + ' tile' : '') + '</small></button>' +
        '<button type="button" class="tacCmd' + (B.mode === 'attack' ? ' on' : '') + '" data-tac="cmd" data-cmd="attack"' + (!u || u.acted ? ' disabled' : '') + '>ATTACK<small>' + (u ? u.atkDmg + ' dmg' : '') + '</small></button>' +
        (trapSkill
          ? '<button type="button" class="tacCmd' + (B.mode === 'zone_spike' || B.mode === 'zone_caltrop' ? ' on' : '') + '" data-tac="cmd" data-cmd="zone"' + (!u || u.acted ? ' disabled' : '') + '>ZONE<small>Spike / Slow</small></button>'
          : '<button type="button" class="tacCmd' + (B.mode === 'skill' ? ' on' : '') + '" data-tac="cmd" data-cmd="skill"' + (!u || u.acted ? ' disabled' : '') + '>' + esc(u ? u.skillName : 'SKILL') + '<small>Signature</small></button>') +
        '<button type="button" class="tacCmd focus" data-tac="focus"' + (B.focus <= 0 ? ' disabled' : '') + '>★ FOCUS (' + B.focus + ')<small>' + (B.focusPower ? 'ACTIVE +50%' : 'Boost / ID') + '</small></button>' +
        (!B.roundQDone
          ? '<button type="button" class="tacCmd qbtn" data-tac="openQ" id="tacQBtn">STUDY Q<small>+1 Focus</small></button>'
          : '<button type="button" class="tacCmd" data-tac="overwatch"' + (!u || u.acted ? ' disabled' : '') + '>OVERWATCH<small>Guard tile</small></button>') +
        '<button type="button" class="tacCmd end" data-tac="endTurn" id="tacEndTurn">END TURN<small>Enemy phase</small></button>' +
      '</div>' +
      '<div class="tacLog" id="tacLog">' + esc(B.log) + '</div>' +
    '</div>';

    return '<div class="tacTop">' +
      '<div class="tacTopLeft"><button type="button" class="tacBackBtn" data-tac="hub">← MAP</button><div><div class="tacTitle">' + esc(B.def.name) + '</div><div class="tacSub">Round ' + B.round + ' · ' + (livingEnemies().length + laneEnemyCount()) + ' foes left</div></div></div>' +
      '<span class="tacFocusPill' + (B.focus >= 2 ? ' full' : '') + '">★ Focus ' + B.focus + '/2</span>' +
    '</div>' +
    '<div class="tacBattleWrap">' +
      bossHtml + banterHtml +
      '<div class="tacIntentStrip"><span>Approach Lanes (A–E ↓)</span><span>' + (B.assassinWarns.length ? '<strong>⚠ Assassin incoming!</strong>' : 'Rear entries: Row 4') + '</span></div>' +
      approachHtml + gridHtml + deckHtml +
    '</div>';
  }

  function renderModal() {
    if (!modal) return '';
    if (modal.type === 'question') {
      const q = modal.q;
      const locked = !modal.answered && performance.now() < qGuardUntil;
      const packLbl = q.pack ? q.pack.toUpperCase() : (q.exam || 'STUDY');
      return '<div class="tacModalBg" id="tacQModal"><div class="tacModal">' +
        '<span class="tacQBadge">' + esc(packLbl) + ' · Round ' + B.round + ' Study Bonus</span>' +
        '<h3>Answer for +1 Focus</h3>' +
        '<div class="tacQText">' + esc(q.question) + '</div>' +
        (locked ? '<div class="tacGuardNote">Reading pause (0.8s tap guard)…</div>' : '') +
        '<div class="tacChoices">' + modal.order.map((origI, dispI) => {
          let cls = 'tacChoice';
          if (modal.answered) {
            if (origI === q.answerIndex) cls += ' right';
            else if (dispI === modal.pickedIdx) cls += ' wrong';
          }
          return '<button type="button" class="' + cls + '" data-tac-ans="' + dispI + '"' + (modal.answered || locked ? ' disabled' : '') + '>' + esc(q.choices[origI]) + '</button>';
        }).join('') + '</div>' +
        (modal.answered
          ? '<p><b>' + (modal.correct ? (modal.fast ? 'Correct (fast tap — no Focus)' : 'Correct! +1 Focus earned') : 'Not quite — full normal turn still yours!') + '</b><br>' + esc(q.explanation || '') + '</p>' +
            '<div class="tacModalBtns"><button type="button" class="pri" data-tac="closeModal" id="tacQCont">Continue Turn</button></div>'
          : '<div class="tacModalBtns"><button type="button" class="ghost" data-tac="skipQ">Skip (Normal Turn)</button></div>') +
      '</div></div>';
    }
    if (modal.type === 'focus') {
      const canId = SAVE.eggOwned && !SAVE.eggIdentified;
      return '<div class="tacModalBg"><div class="tacModal">' +
        '<h3>Spend 1 Focus (' + B.focus + '/2 available)</h3>' +
        '<p>Choose a tactical boost for this round, or identify a weird item.</p>' +
        '<div class="tacChoices">' +
          '<button type="button" class="tacChoice" data-tac-focus="power">⚡ +50% Power — Next attack, skill, or heal deals +50%</button>' +
          '<button type="button" class="tacChoice" data-tac-focus="move">🥾 +2 Movement — Selected unit moves +2 tiles</button>' +
          '<button type="button" class="tacChoice" data-tac-focus="zone">▲ Boost Kill Zone — +2 triggers &amp; +1 round</button>' +
          (canId ? '<button type="button" class="tacChoice" data-tac-focus="identify">🥚 Identify Lumpy Egg — Reveal its hidden effect!</button>' : '') +
        '</div>' +
        '<div class="tacModalBtns"><button type="button" class="ghost" data-tac="closeModal">Cancel</button></div>' +
      '</div></div>';
    }
    if (modal.type === 'result') {
      return '<div class="tacModalBg" id="tacResModal"><div class="tacModal">' +
        '<h3>' + (modal.won ? '★ VICTORY · ' + esc(B.def.name) : 'DEFEAT · ' + esc(B.def.name)) + '</h3>' +
        '<p>' + (modal.won ? ('Earned +' + modal.xpPaid + ' account XP.') : 'Your party fell, but downed units recover back at Nettleford.') + (modal.lootNote ? '<br><b>' + esc(modal.lootNote) + '</b>' : '') + '</p>' +
        (modal.won && modal.offers && modal.offers.length && !modal.pickedRune
          ? '<p><b>Choose 1 of 3 Runes:</b></p><div class="tacChoices">' + modal.offers.map((r) =>
              '<button type="button" class="tacChoice" data-tac-rune="' + r.id + '"><b>' + esc(r.name) + '</b> — ' + esc(r.desc) + '</button>'
            ).join('') + '</div>'
          : '') +
        '<div class="tacModalBtns">' +
          (!modal.won ? '<button type="button" class="pri" data-tac="retry">Retry Battle</button>' : '') +
          '<button type="button" class="' + (modal.won ? 'pri' : 'ghost') + '" data-tac="hub">Return to Nettleford</button>' +
        '</div>' +
      '</div></div>';
    }
    return '';
  }

  function render() {
    if (!ov || ov.hidden) return;
    ov.innerHTML = (view === 'battle' && B ? renderBattle() : renderHub()) + renderModal();
  }

  function onClick(ev) {
    const t = ev.target;
    if (!(t instanceof Element)) return;

    const ans = t.closest('[data-tac-ans]');
    if (ans) { answerQuestion(+ans.dataset.tacAns); return; }

    const foc = t.closest('[data-tac-focus]');
    if (foc) { spendFocus(foc.dataset.tacFocus); return; }

    const rn = t.closest('[data-tac-rune]');
    if (rn && modal && modal.type === 'result') {
      const id = rn.dataset.tacRune;
      if (SAVE.runes.indexOf(id) < 0) SAVE.runes.push(id);
      modal.pickedRune = id;
      writeSave(SAVE);
      sfx('upgrade');
      render();
      return;
    }

    const laneEl = t.closest('[data-tac-lane]');
    if (laneEl && B && !B.ended) {
      const c = +laneEl.dataset.tacLane;
      const lead = B.lanes[c][0];
      const u = selectedUnit();
      if (lead && u && !u.acted && (B.mode === 'attack' || B.mode === 'skill')) {
        if (canAttackEnemy(u, lead, B.mode === 'skill')) {
          doAttackTarget(u, lead, B.mode === 'skill');
          return;
        }
      }
    }

    const cellEl = t.closest('[data-tac-cell]');
    if (cellEl && B && !B.ended) {
      const [r, c] = cellEl.dataset.tacCell.split(',').map(Number);
      const u = selectedUnit();
      const pu = partyAt(r, c);
      const en = enemyAt(r, c);
      if (B.mode === 'move' && u && !u.moved) {
        if (doMove(u, r, c)) return;
      } else if (B.mode === 'attack' && u && !u.acted && en && canAttackEnemy(u, en, false)) {
        doAttackTarget(u, en, false); return;
      } else if (B.mode === 'skill' && u && !u.acted) {
        if (u.id === 'sysadmin' && pu) { doHealAlly(u, pu); return; }
        if (u.id !== 'trapper' && en && canAttackEnemy(u, en, true)) { doAttackTarget(u, en, true); return; }
      } else if ((B.mode === 'zone_spike' || B.mode === 'zone_caltrop') && u && !u.acted) {
        if (doPlaceZone(u, r, c, B.mode === 'zone_spike' ? 'spike' : 'caltrop')) return;
      }
      if (pu) {
        B.selectedUid = pu.uid;
        B.mode = 'select';
        sfx('tap');
        render();
        return;
      }
    }

    const btn = t.closest('[data-tac]');
    if (!btn) return;
    const act = btn.dataset.tac;
    if (act === 'home') { close(); return; }
    if (act === 'hub') { modal = null; B = null; view = 'hub'; render(); return; }
    if (act === 'start') { startBattle(+btn.dataset.id, false); return; }
    if (act === 'retry' && B) { startBattle(B.def.id, true); return; }
    if (act === 'closeModal') { modal = null; render(); return; }
    if (act === 'skipQ') { skipQuestion(); return; }
    if (act === 'openQ') { openRoundQuestion(); return; }
    if (act === 'focus') { openFocusModal(); return; }
    if (act === 'endTurn') { endPartyTurn(); return; }
    if (act === 'banterNext' && B) { B.banterIdx = (B.banterIdx + 1) % B.def.banter.length; render(); return; }
    if (act === 'banterClose' && B) { B.banterClosed = true; SAVE.banterOff = true; writeSave(SAVE); render(); return; }
    if (act === 'face' && B) {
      const u = selectedUnit();
      if (u) { u.face = u.face === 'front' ? 'rear' : 'front'; sfx('tap'); B.log = u.name + ' now faces ' + u.face.toUpperCase() + '.'; render(); }
      return;
    }
    if (act === 'overwatch' && B) {
      const u = selectedUnit();
      if (u && !u.acted) { u.overwatch = true; u.acted = true; B.mode = 'select'; sfx('tap'); B.log = u.name + ' set Overwatch.'; render(); }
      return;
    }
    if (act === 'cmd' && B) {
      const cmd = btn.dataset.cmd;
      if (cmd === 'zone') {
        B.mode = B.mode === 'zone_spike' ? 'zone_caltrop' : 'zone_spike';
        B.log = 'Tap any tile without an enemy to place ' + (B.mode === 'zone_spike' ? 'Spike Zone (14 dmg)' : 'Caltrop Zone (Slow)') + '. Tap ZONE again to switch.';
      } else {
        B.mode = B.mode === cmd ? 'select' : cmd;
        if (B.mode === 'move') B.log = 'Tap a green tile to move (or adjacent ally to swap).';
        else if (B.mode === 'attack') B.log = 'Tap a red highlighted enemy to attack.';
        else if (B.mode === 'skill') {
          const u = selectedUnit();
          B.log = u ? (u.skillName + ': ' + u.skillDesc) : '';
        }
      }
      sfx('tap');
      render();
    }
  }

  function startBattle(battleId, restarted) {
    view = 'battle';
    modal = null;
    B = createBattle(battleId, restarted);
    render();
    openRoundQuestion();
  }

  function open() {
    ensureOverlay();
    registerAudio();
    SAVE = loadSave();
    view = 'hub';
    B = null;
    modal = null;
    ov.hidden = false;
    document.documentElement.classList.add('b2Open');
    render();
  }

  function close() {
    if (ov) ov.hidden = true;
    document.documentElement.classList.remove('b2Open');
    B = null; modal = null; view = 'hub';
    try { window.__TD && window.__TD.screen && window.__TD.screen('home'); } catch (e) {}
  }

  function summary() {
    const s = loadSave();
    return { cleared: s.cleared.length, total: BATTLES.length, egg: s.eggIdentified ? 'Charm' : s.eggOwned ? 'Unid. Egg' : null };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', registerAudio);
  else registerAudio();

  window.__TACTICS = {
    open, close, startBattle, summary,
    state: () => B,
    save: () => SAVE,
    modal: () => modal,
    answerQuestion, skipQuestion, spendFocus, endPartyTurn,
    _forceWin: () => { if (!B) return; B.enemies.forEach((e) => { e.hp = 0; }); B.lanes.forEach((l) => { l.length = 0; }); checkBattleEnd(); render(); },
    _forceLose: () => { if (!B) return; B.party.forEach((u) => { u.hp = 0; }); checkBattleEnd(); render(); },
  };
})();
