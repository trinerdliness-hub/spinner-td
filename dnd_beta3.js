/* Spinner TD v5.0.0-beta.4: D&D-style classes, 6 ability stats, 3 Zelda-style save slots,
   global study storage, Study Bonus Stat Boost, on-screen Beta Test drawer, quiet Auto-Win Questions. */
(function () {
  'use strict';
  const SLOTS_KEY = 'spinner-td-slots-v1';
  const GLOBAL_KEY = 'spinner-td-global-study-v1';
  const METRICS_KEY = 'spinner_td_study_metrics_v1';
  const STATS = ['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA'];
  const CLASSES = {
    firewall_brute: { id: 'firewall_brute', name: 'Firewall Brute', arch: '2e Fighter', prime: 'STR', img: 'img/portrait-firewall-brute.jpg',
      perk: 'Weapon Specialization', perkDesc: 'Direct-damage towers +15% base damage & +10% shield/armor shred.',
      tac: 'Hold the Chokepoint', tacDesc: 'Towers within 2 tiles of the Core deal +20% damage; enemies hitting the Core take 15% reflected damage.',
      blurb: 'Heavy frontline packet-smasher who hardens the perimeter.' },
    netmage: { id: 'netmage', name: 'NetMage', arch: '2e Mage', prime: 'INT', img: 'img/portrait-netmage.jpg',
      perk: 'Memorized Spells', perkDesc: 'Active abilities recharge 20% faster; AoE/status towers +15% radius or slow/debuff duration.',
      tac: 'Arcane Overclock', tacDesc: 'Every 3rd wave, your first active ability fires at +35% power for free.',
      blurb: 'Arcane code-weaver who bends packet routing and slows swarms.' },
    sysadmin: { id: 'sysadmin', name: 'SysAdmin', arch: '2e Cleric', prime: 'WIS', img: 'img/portrait-sysadmin.jpg',
      perk: 'Patch & Fortify', perkDesc: 'Restores 5% of max Core HP after each cleared wave; Study Bonus boosts last +1 wave.',
      tac: 'Root Access', tacDesc: 'Tower upgrades cost 10% less; towers near another tower gain +10% fire rate.',
      blurb: 'Network overseer who patches leaks and tunes tower routing.' },
  };
  const CLASS_ORDER = ['firewall_brute', 'netmage', 'sysadmin'];
  const STAT_INFO = {
    STR: 'Tower Damage', DEX: 'Fire Rate & Range', CON: 'Core Max HP', INT: 'Ability Power & Cooldown', WIS: 'XP & Study Boost', CHA: 'Gold & Sell Refund',
  };
  const TD = () => window.__TD;
  const P = () => window.__TD && window.__TD.P;
  const G = () => window.__TD && window.__TD.G;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const clampStat = (n) => Math.max(3, Math.min(18, Math.round(+n || 10)));

  // ---------------- storage ----------------
  let hadLegacySave = false;
  try { hadLegacySave = !!localStorage.getItem('spinner-td-save'); } catch (e) {}
  function readJSON(k) { try { const r = localStorage.getItem(k); return r ? JSON.parse(r) : null; } catch (e) { return null; } }
  function writeJSON(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  let SL = readJSON(SLOTS_KEY);
  const slotsExisted = !!(SL && Array.isArray(SL.slots));
  if (!slotsExisted) SL = { v: 1, activeSlot: -1, slots: [null, null, null], legacyOffer: hadLegacySave };
  while (SL.slots.length < 3) SL.slots.push(null);
  // QA fix: validate every slot record; quarantine corrupt ones so no renderer ever sees bad classId/stats.
  function statInt(v) {
    if (typeof v === 'string' && /^\s*\d+\s*$/.test(v)) v = +v; // clearly recoverable numeric string
    return (typeof v === 'number' && Number.isInteger(v) && v >= 3 && v <= 20) ? v : null;
  }
  function validStats(st) {
    if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
    const out = {};
    for (const k of STATS) { const v = statInt(st[k]); if (v == null) return null; out[k] = v; }
    return out;
  }
  function sanitizeSlot(s) {
    if (s == null) return null;
    if (typeof s !== 'object' || Array.isArray(s)) return null;
    if (typeof s.classId !== 'string' || !Object.prototype.hasOwnProperty.call(CLASSES, s.classId)) return null;
    const st = validStats(s.stats); if (!st) return null;
    for (const k of STATS) s.stats[k] = st[k];
    if (typeof s.name !== 'string') s.name = 'Pi';
    if (s.profile != null && (typeof s.profile !== 'object' || Array.isArray(s.profile))) delete s.profile;
    return s;
  }
  function slotOk(s) { return !!(s && typeof s === 'object' && typeof s.classId === 'string' && Object.prototype.hasOwnProperty.call(CLASSES, s.classId) && validStats(s.stats)); }
  function sanitizeDraft(d) {
    if (!d || typeof d !== 'object' || Array.isArray(d)) return null;
    const st = validStats(d.stats); if (!st) return null;
    const m = d.rollMethod === '3d6' ? '3d6' : '4d6';
    const ir = {};
    if (d.initialRolls && typeof d.initialRolls === 'object') for (const mm of ['4d6', '3d6']) { const v = validStats(d.initialRolls[mm]); if (v) ir[mm] = v; }
    if (!ir[m]) ir[m] = Object.assign({}, st);
    let left = Math.floor(+d.rerollsLeft); if (!Number.isFinite(left)) left = 3; left = Math.max(0, Math.min(3, left));
    return { slot: -1, name: typeof d.name === 'string' ? d.name.slice(0, 14) : 'Pi', classId: (typeof d.classId === 'string' && CLASSES[d.classId]) ? d.classId : null,
      rollMethod: m, stats: st, rerollsLeft: left, legacy: !!d.legacy, initialRolls: ir };
  }
  function sanitizeAll() {
    const before = JSON.stringify(SL.slots) + '|' + JSON.stringify(SL.activeSlot) + '|' + JSON.stringify(SL.drafts);
    SL.slots = SL.slots.slice(0, 3).map(sanitizeSlot);
    while (SL.slots.length < 3) SL.slots.push(null);
    const ai = SL.activeSlot;
    if (!(Number.isInteger(ai) && ai >= 0 && ai < 3 && SL.slots[ai])) {
      const next = SL.slots.findIndex((x) => !!x);
      SL.activeSlot = next >= 0 ? next : -1;
    }
    if (!Array.isArray(SL.drafts)) SL.drafts = [null, null, null];
    SL.drafts = SL.drafts.slice(0, 3).map((d, i) => (SL.slots[i] ? null : sanitizeDraft(d)));
    while (SL.drafts.length < 3) SL.drafts.push(null);
    return before !== JSON.stringify(SL.slots) + '|' + JSON.stringify(SL.activeSlot) + '|' + JSON.stringify(SL.drafts);
  }
  sanitizeAll();
  let GS = readJSON(GLOBAL_KEY);
  let syncing = false;

  const STUDY_KEYS = ['srs', 'stats', 'streak', 'settings', 'missed45'];
  function captureStudy() {
    const p = P(); if (!p) return;
    const g = {};
    for (const k of STUDY_KEYS) if (p[k] !== undefined) g[k] = clone(p[k]);
    g.metrics = localStorage.getItem(METRICS_KEY);
    GS = g; writeJSON(GLOBAL_KEY, GS);
  }
  function applyStudy() {
    const p = P(); if (!p || !GS) return;
    for (const k of STUDY_KEYS) if (GS[k] !== undefined) p[k] = clone(GS[k]);
    if (GS.metrics != null) { try { if (localStorage.getItem(METRICS_KEY) !== GS.metrics) localStorage.setItem(METRICS_KEY, GS.metrics); } catch (e) {} }
  }
  const activeSlot = () => (Number.isInteger(SL.activeSlot) && SL.activeSlot >= 0 && SL.activeSlot < 3 && slotOk(SL.slots[SL.activeSlot])) ? SL.slots[SL.activeSlot] : null;
  function slotProfileSnapshot() {
    const p = clone(P());
    for (const k of STUDY_KEYS) delete p[k];
    // QA fix: keep dndBoostPending so a Study Bonus earned on Home survives reload / slot switch.
    return p;
  }
  function storeActive() {
    const s = activeSlot(); if (!s || !P()) return;
    s.profile = slotProfileSnapshot();
    s.savedAt = Date.now();
  }
  function persistSlots() { writeJSON(SLOTS_KEY, SL); }
  function persistPreXp() {
    storeActive(); persistSlots();
    // XP is shared across classes; keep every existing class save consistent.
    const sh = sharedLevelXp();
    for (const s of SL.slots) if (slotOk(s) && s.profile) applySharedLevelXp(s.profile, sh);
    persistSlots();
    const park = readPark();
    if (park.length) { for (const s of park) if (s.profile) applySharedLevelXp(s.profile, sh); writePark(park); }
  }
  function beforeSave() { if (syncing) return; storeActive(); persistSlots(); captureStudy(); }
  function afterSave() {}
  function saveAll() { try { window.__TD.save(); } catch (e) { beforeSave(); } }

  function loadSlotIntoP(i) {
    const s = SL.slots[i]; if (!s) return false;
    if (activeSlot() && SL.activeSlot !== i) { storeActive(); captureStudy(); }
    syncing = true;
    try {
      const prof = clone(s.profile || {});
      prof.betaResetVersion = '5.0.0-beta.2'; prof.alphaResetVersion = '5.0.0-alpha.1';
      window.__TD.replaceProfile(prof);
      applyStudy();
      SL.activeSlot = i;
      pendingBoost = (P() && P().dndBoostPending) || null; // QA fix: pending boost belongs to the loaded slot
    } finally { syncing = false; }
    saveAll();
    return true;
  }

  // ---------------- beta.8d: one save slot per class, switchable from the home class picker ----------------
  const PARK_KEY = 'spinner-td-class-park-v1';
  const CLASS_DEFAULT_STATS = {
    firewall_brute: { STR: 16, DEX: 12, CON: 15, INT: 10, WIS: 10, CHA: 11 },
    sysadmin:       { STR: 11, DEX: 12, CON: 13, INT: 12, WIS: 16, CHA: 11 },
    netmage:        { STR: 9,  DEX: 13, CON: 10, INT: 16, WIS: 12, CHA: 12 },
  };
  function readPark() { const a = readJSON(PARK_KEY); return Array.isArray(a) ? a.map(sanitizeSlot).filter((x) => !!x) : []; }
  function writePark(a) { writeJSON(PARK_KEY, a); }
  function sharedLevelXp() { const p = P() || {}; return { level: p.level, xp: p.xp, totalXp: p.totalXp }; }
  function applySharedLevelXp(prof, sh) {
    if (!prof || typeof prof !== 'object') return prof;
    if (typeof sh.level === 'number') prof.level = sh.level;
    if (typeof sh.xp === 'number') prof.xp = sh.xp;
    if (typeof sh.totalXp === 'number') prof.totalXp = sh.totalXp;
    return prof;
  }
  function makeClassSlot(classId, name, sh) {
    let prof;
    syncing = true;
    try { prof = clone(window.__TD.freshProfile()); } finally { syncing = false; }
    for (const k of STUDY_KEYS) delete prof[k];
    applySharedLevelXp(prof, sh);
    return { name: name || 'Pi', classId, stats: clone(CLASS_DEFAULT_STATS[classId]), rollMethod: '4d6', rerollsLeft: 3, profile: prof, createdAt: Date.now() };
  }
  // Switch the active class for both modes. Existing slot data is never wiped: a displaced slot is parked, not deleted.
  function switchClass(classId) {
    if (!CLASSES[classId] || !P()) return false;
    const cur = activeSlot();
    if (cur && cur.classId === classId) return true;
    const sh = sharedLevelXp();
    const name = (cur && cur.name) || 'Pi';
    if (cur) { storeActive(); captureStudy(); }
    let idx = SL.slots.findIndex((s) => slotOk(s) && s.classId === classId);
    const park = readPark();
    if (idx < 0) {
      const pi = park.findIndex((s) => s.classId === classId);
      const rec = pi >= 0 ? park.splice(pi, 1)[0] : makeClassSlot(classId, name, sh);
      idx = SL.slots.findIndex((s) => !s);
      if (idx < 0) {
        idx = [0, 1, 2].find((i) => i !== SL.activeSlot && SL.slots[i]);
        if (idx == null) return false;
        park.push(clone(SL.slots[idx]));
      }
      if (rec.profile) applySharedLevelXp(rec.profile, sh);
      SL.slots[idx] = rec;
      if (Array.isArray(SL.drafts)) SL.drafts[idx] = null;
      writePark(park);
    } else if (SL.slots[idx].profile) {
      applySharedLevelXp(SL.slots[idx].profile, sh);
    }
    persistSlots();
    loadSlotIntoP(idx);
    try { paintHomeChar(); } catch (e) {}
    return true;
  }
  function openSlots() { confirmDelete = -1; renderSlots(); }

  // ---------------- character helpers ----------------
  const char = () => { const s = activeSlot(); return slotOk(s) ? s : null; };
  function boostState() {
    const g = G();
    if (g && !g.atk && document.getElementById('screen') && document.getElementById('screen').hidden) return g.dndBoost || null;
    const p = P(); return (p && p.dndBoostPending) || null;
  }
  function effStat(k) {
    const c = char(); if (!c) return 10;
    let v = clampStat(c.stats[k]);
    const b = boostState();
    if (b && b.stat === k && b.waves > 0 && !b.over) v = Math.min(18, v + b.amount);
    return v;
  }
  function overclockOn(k) { const b = boostState(); return !!(b && b.over && b.stat === k && b.waves > 0); }
  const OC = (k) => overclockOn(k) ? 1.10 : 1;
  function primeBonus() { const c = char(); return c && clampStat(c.stats[CLASSES[c.classId].prime]) >= 16 ? 1.10 : 1; }

  const M = {
    dmg() { const d = effStat('STR') - 10; return Math.max(0.70, 1 + d * 0.04) * OC('STR'); },
    rate() { const d = effStat('DEX') - 10; return Math.max(0.75, 1 + d * 0.03) * OC('DEX'); },
    range() { const d = effStat('DEX') - 10; return (1 + Math.max(0, d) * 0.02) * OC('DEX'); },
    hpDelta() { const d = effStat('CON') - 10; return Math.round(d * 5 * OC('CON')); },
    abilPow() { const d = effStat('INT') - 10; return Math.max(0.70, 1 + d * 0.05) * OC('INT'); },
    abilCd() { const d = effStat('INT') - 10; return Math.max(0.65, 1 - d * 0.025) / OC('INT'); },
    xp() { const d = effStat('WIS') - 10; return Math.max(0.80, 1 + d * 0.03) * OC('WIS') * primeBonus(); },
    potency() { const d = effStat('WIS') - 10; return 1 + Math.max(0, d) * 0.05; },
    gold() { const d = effStat('CHA') - 10; return Math.max(0.80, 1 + d * 0.03) * OC('CHA'); },
    sell() { const d = effStat('CHA') - 10; return Math.min(0.95, 0.70 + d * 0.02); },
  };
  function statPreview(k, v) {
    const d = v - 10, pct = (x) => (x >= 0 ? '+' : '') + Math.round(x * 100) + '%';
    if (k === 'STR') return pct(Math.max(0.70, 1 + d * 0.04) - 1) + ' dmg';
    if (k === 'DEX') return pct(Math.max(0.75, 1 + d * 0.03) - 1) + ' rate · ' + pct(Math.max(0, d) * 0.02) + ' range';
    if (k === 'CON') return (d * 5 >= 0 ? '+' : '') + d * 5 + ' Core HP';
    if (k === 'INT') return pct(Math.max(0.70, 1 + d * 0.05) - 1) + ' power · ' + pct(Math.max(0.65, 1 - d * 0.025) - 1) + ' CD';
    if (k === 'WIS') return pct(Math.max(0.80, 1 + d * 0.03) - 1) + ' XP · ' + pct(Math.max(0, d) * 0.05) + ' boost';
    return pct(Math.max(0.80, 1 + d * 0.03) - 1) + ' gold · ' + Math.round(Math.min(0.95, 0.70 + d * 0.02) * 100) + '% sell';
  }

  // ---------------- beta settings (global, inside shared settings) ----------------
  function bs() {
    const p = P(); if (!p) return {};
    const s = p.settings;
    if (s.betaAutoWin === undefined) s.betaAutoWin = false;
    if (s.betaAutoWinLimit === undefined) s.betaAutoWinLimit = 1000;
    if (s.betaAutoWinUsed === undefined) s.betaAutoWinUsed = 0;
    if (s.betaTestMode === undefined) s.betaTestMode = false;
    if (s.betaGod === undefined) s.betaGod = false;
    if (s.betaGod2x === undefined) s.betaGod2x = false;
    if (s.betaUnlockAll === undefined) s.betaUnlockAll = false;
    return s;
  }
  function betaAutoWinActive() { const s = bs(); return !!s.betaAutoWin && (s.betaAutoWinUsed || 0) < (s.betaAutoWinLimit || 0); }
  function resolveAutoWin(opts, cb) {
    const s = bs(); s.betaAutoWinUsed = (s.betaAutoWinUsed || 0) + 1;
    grantStudyBoost('auto');
    saveAll();
    if (typeof cb === 'function') setTimeout(() => { try { cb(true, { autoWin: true, correct: true }); } catch (e) { console.error(e); } }, 0);
  }

  // ---------------- Study Bonus Stat Boost ----------------
  let pendingBoost = null; // boost earned outside battle, applied at next mission start
  function inBattle() { const g = G(); const scr = document.getElementById('screen'); return !!(g && !g.atk && scr && scr.hidden && g.state !== 'done'); }
  function grantStudyBoost(src) {
    const c = char(); if (!c) return null;
    const cls = CLASSES[c.classId]; const k = cls.prime;
    const waves = c.classId === 'sysadmin' ? 3 : 2;
    const base = clampStat(c.stats[k]);
    const amount = Math.max(0, Math.round(2 * M.potency()));
    const b = { stat: k, amount, waves, over: base >= 18, src: src || 'study' };
    if (inBattle()) G().dndBoost = b; else { pendingBoost = b; const p = P(); if (p) p.dndBoostPending = b; saveAll(); } // QA fix: persist pending boost right away
    refreshBoostBadge();
    toast('⚡ Study Bonus: ' + (b.over ? k + ' 18/00 Overclock' : '+' + amount + ' ' + k) + ' · ' + waves + ' waves', '#fde047');
    return b;
  }
  function onQuestionDone(ok) { if (ok) grantStudyBoost('study'); }

  // ---------------- gameplay hooks ----------------
  function godOn() { const s = bs(); return !!s.betaTestMode && !!s.betaGod; }
  function corePos() { const g = G(); if (!g || !g.path) return null; const [c, r] = g.path.baseKey.split(',').map(Number); return { x: c + 0.5, y: r + 0.5 }; }
  const DIRECT = ['rapid', 'tesla', 'mine'];
  function towerDmg(t) {
    const c = char(); if (!c || !t || (G() && G().atk)) return 1;
    let m = 1;
    if (c.classId === 'firewall_brute') {
      if (DIRECT.includes(t.type) || t.type === 'splash') m *= 1.15;
      const cp = corePos(); if (cp && Math.hypot(t.x - cp.x, t.y - cp.y) <= 2.5) m *= 1.20;
    }
    return m;
  }
  function creditDmg(type) { const c = char(); if (!c || c.classId !== 'firewall_brute') return 1; return (DIRECT.includes(type) || type === 'splash' || type === 'fire') ? 1.15 : 1; }
  function hurtMult(e) { const c = char(); if (!c || !e || c.classId !== 'firewall_brute') return 1; return (e.armor > 0 || e.bossShield > 0) ? 1.10 : 1; }
  function towerRate(t) {
    const c = char(); const g = G(); if (!c || !t || !g || g.atk) return 1;
    if (c.classId !== 'sysadmin') return 1;
    for (const o of g.towers) if (o !== t && Math.hypot(o.x - t.x, o.y - t.y) <= 2.2) return 1.10;
    return 1;
  }
  function onMissionStart(snap) {
    const g = G(); if (!g || g.atk) return;
    const c = char();
    if (c) {
      const delta = M.hpDelta();
      if (!snap) { g.lives = Math.max(1, g.lives + delta); g.startLives = g.lives; }
      g.dndConDelta = delta;
      const p = P();
      if (pendingBoost || (p && p.dndBoostPending)) { g.dndBoost = pendingBoost || p.dndBoostPending; pendingBoost = null; if (p) delete p.dndBoostPending; }
      g.dndWaveNo = 0; g.dndOverclockUsedWave = -1;
    }
    if (godOn()) { g.lives = Math.max(g.lives, g.startLives); }
    refreshBoostBadge(); refreshCon();
  }
  function refreshCon() {
    const g = G(); const c = char(); if (!g || !c || g.atk || g.state === 'done') return;
    const delta = M.hpDelta(); const prev = g.dndConDelta || 0;
    if (delta !== prev) { const diff = delta - prev; g.startLives = Math.max(1, g.startLives + diff); g.lives = Math.max(1, g.lives + diff); g.dndConDelta = delta; try { } catch (e) {} }
  }
  function onWaveCleared() {
    const g = G(); if (!g || g.atk) return;
    const c = char();
    if (g.dndBoost && g.dndBoost.waves > 0) { g.dndBoost.waves--; if (g.dndBoost.waves <= 0) g.dndBoost = null; }
    if (c && c.classId === 'sysadmin' && g.lives > 0 && g.state !== 'done') { g.lives = Math.min(g.startLives, g.lives + Math.max(1, Math.round(g.startLives * 0.05))); }
    if (godOn()) g.lives = g.startLives;
    g.dndArcaneWave = (g.wave || 0) + 1;
    refreshBoostBadge();
  }
  function onBreach(e) {
    const c = char(); const g = G(); if (!c || !g || c.classId !== 'firewall_brute' || !e) return;
    const refl = Math.max(1, Math.round((e.maxHp || 0) * 0.15));
    e.hp -= refl;
    try { if (e.x != null) { /* visual only */ } } catch (x) {}
  }
  function abilityCast(k) {
    const c = char(); const g = G(); let power = M.abilPow(); let free = false;
    if (c && g && c.classId === 'netmage') {
      const waveNo = (g.wave || 0) + 1;
      if (waveNo % 3 === 0 && g.dndOverclockUsedWave !== waveNo) { g.dndOverclockUsedWave = waveNo; power *= 1.35; free = true; toast('✨ Arcane Overclock! +35% power, free cast', '#c4b5fd'); }
    }
    return { power, free };
  }
  function cooldownMult() { const c = char(); return M.abilCd() * (c && c.classId === 'netmage' ? 0.8 : 1); }

  function toast(t, col) { const el = document.getElementById('toast'); if (!el) return; el.textContent = t; if (col) el.style.color = col; el.classList.add('on'); clearTimeout(toast._t); toast._t = setTimeout(() => el.classList.remove('on'), 1800); } // beta.4: 'on' is the class the toast CSS shows

  window.__DND = {
    betaAutoWinActive, resolveAutoWin, onQuestionDone, dmgMult: () => { let m = char() ? M.dmg() : 1; const s = bs(); if (s.betaTestMode && s.betaGod && s.betaGod2x) m *= 2; return m; },
    rateMult: () => char() ? M.rate() : 1, rangeMult: () => char() ? M.range() : 1,
    upgradeCostMult: () => { const c = char(); return c && c.classId === 'sysadmin' ? 0.9 : 1; },
    towerDmg, towerRate, creditDmg, hurtMult, sellRefund: () => char() ? M.sell() : 0.7, goldMult: () => char() ? M.gold() : 1, xpMult: () => char() ? M.xp() : 1,
    onMissionStart, onWaveCleared, onBreach, abilityCast, cooldownMult, godOn, beforeSave, afterSave, persistPreXp,
    grantStudyBoost, classes: CLASSES, slots: () => SL, globalStudy: () => GS, effStat, mults: M, refreshCon,
    radiusMult: () => { const c = char(); return c && c.classId === 'netmage' ? 1.15 : 1; },
    switchClass, open: openSlots, parkedSlots: () => readPark(),
  };

  // ---------------- dice ----------------
  const d6 = () => 1 + ((Math.random() * 6) | 0);
  function roll4d6() { const a = [d6(), d6(), d6(), d6()].sort((x, y) => x - y); return a[1] + a[2] + a[3]; }
  function rollStats(method) { const o = {}; for (const k of STATS) o[k] = method === '3d6' ? d6() + d6() + d6() : roll4d6(); return o; }

  // ---------------- UI: overlay ----------------
  let ui = null;
  function overlay() {
    if (ui && ui.isConnected) return ui;
    ui = document.createElement('div'); ui.id = 'dndOverlay'; ui.hidden = true; document.body.appendChild(ui);
    ui.addEventListener('click', onUiClick);
    ui.addEventListener('input', (ev) => { if (ev.target && ev.target.id === 'dndName' && draft) { draft.name = ev.target.value.slice(0, 14); saveDraft(); } });
    return ui;
  }
  let draft = null; // {slot, name, classId, stats, rollMethod, rerollsLeft, legacy, initialRolls}  beta.4: initialRolls caches one roll per method
  let confirmDelete = -1;
  let confirmDeleteAt = 0; // QA fix: time the Delete tap armed the confirm
  const DEL_GUARD_MS = 500;

  function slotSummary(s) {
    const prof = (s && s.profile && typeof s.profile === 'object') ? s.profile : {};
    const dc = (prof.defCampaignV51 && prof.defCampaignV51.cleared) || {};
    const cleared = (dc && typeof dc === 'object') ? Object.keys(dc).filter((k) => dc[k] && +k >= 1 && +k <= 12).length : 0;
    return { level: prof.level || 1, cleared };
  }
  function renderSlots() {
    try { renderSlotsInner(); }
    catch (e) { console.error('[dnd] renderSlots failed', e); const o = overlay(); o.innerHTML = ''; o.hidden = true; } // QA fix: never leave a blank overlay blocking taps
  }
  function renderSlotsInner() {
    const o = overlay(); o.hidden = false;
    let h = '<div class="dndSheet" id="dndSlots"><div class="dndHead"><div class="dndHeadRow"><h2>Save Files</h2><button type="button" class="dndIntroBtn" data-dnd="introreplay" aria-label="Replay intro">🎬 Intro</button></div><p>3 character slots · study progress is shared across all slots</p></div><div class="dndSlotList">';
    for (let i = 0; i < 3; i++) {
      const s = SL.slots[i];
      if (slotOk(s)) {
        const cls = CLASSES[s.classId]; const sm = slotSummary(s);
        h += '<div class="dndSlot filled' + (i === SL.activeSlot ? ' active' : '') + '" data-slot="' + i + '">' +
          '<img class="dndPortrait" src="' + cls.img + '" alt="' + esc(cls.name) + ' portrait">' +
          '<div class="dndSlotInfo"><div class="dndSlotNo">Slot ' + (i + 1) + (i === SL.activeSlot ? ' · Active' : '') + '</div>' +
          '<div class="dndSlotName">' + esc(s.name) + '</div><div class="dndSlotClass">' + esc(cls.name) + ' · ' + esc(cls.arch) + '</div>' +
          '<div class="dndSlotMeta">Lv.' + sm.level + ' · ' + sm.cleared + '/12 campaign</div>' +
          '<div class="dndSlotStats">' + STATS.map((k) => '<span>' + k + ' ' + clampStat(s.stats[k]) + '</span>').join('') + '</div></div>' +
          '<div class="dndSlotBtns"><button class="dndPlay" data-dnd="play" data-i="' + i + '">Play</button>' +
          (confirmDelete === i
            ? '<button class="dndDel confirm" data-dnd="delconfirm" data-i="' + i + '"' + (Date.now() - confirmDeleteAt < DEL_GUARD_MS ? ' disabled aria-disabled="true"' : '') + '>Confirm Delete</button>' +
              '<button class="dndDel dndDelCancel" data-dnd="delcancel" data-i="' + i + '">Cancel</button>'
            : '<button class="dndDel" data-dnd="del" data-i="' + i + '">Delete</button>') + '</div></div>';
      } else {
        const legacy = i === 0 && SL.legacyOffer && !SL.slots.some((x) => x);
        h += '<div class="dndSlot empty" data-slot="' + i + '"><div class="dndSlotNo">Slot ' + (i + 1) + '</div>' +
          '<button class="dndCreate" data-dnd="create" data-i="' + i + '">+ Create Character</button>' +
          (legacy ? '<div class="dndLegacy">Your Beta save continues here (study progress kept)</div>' : '<div class="dndLegacy">Empty slot</div>') + '</div>';
      }
    }
    h += '</div>';
    if (activeSlot()) h += '<button class="dndClose" data-dnd="close">← Back to Game</button>';
    h += '</div>';
    o.innerHTML = h;
  }
  function renderCreate() {
    try { if (!draft) { renderSlots(); return; } renderCreateInner(); }
    catch (e) { console.error('[dnd] renderCreate failed', e); const o = overlay(); o.innerHTML = ''; o.hidden = true; }
  }
  function renderCreateInner() {
    const o = overlay(); o.hidden = false;
    const d = draft;
    let h = '<div class="dndSheet" id="dndCreate"><div class="dndHead"><h2>Create Character · Slot ' + (d.slot + 1) + '</h2></div>' +
      '<label class="dndNameRow">Name <input id="dndName" maxlength="14" value="' + esc(d.name) + '" autocomplete="off"></label>' +
      '<div class="dndClasses">';
    for (const id of CLASS_ORDER) {
      const c = CLASSES[id];
      h += '<button class="dndClass' + (d.classId === id ? ' sel' : '') + '" data-dnd="class" data-c="' + id + '">' +
        '<img class="dndPortrait" src="' + c.img + '" alt="' + esc(c.name) + ' portrait">' +
        '<span class="cn">' + esc(c.name) + '</span><span class="ca">' + esc(c.arch) + '</span><span class="cp">Prime: ' + c.prime + ' ≥ 9</span></button>';
    }
    h += '</div>';
    const cls = d.classId ? CLASSES[d.classId] : null;
    if (cls) h += '<div class="dndClassDetail" id="dndClassDetail"><b>' + esc(cls.perk) + ':</b> ' + esc(cls.perkDesc) + '<br><b>' + esc(cls.tac) + ':</b> ' + esc(cls.tacDesc) + '</div>';
    const mLock = d.rerollsLeft < 3 ? ' disabled title="Roll method locked after a reroll"' : ''; // beta.4: lock method once a reroll is spent
    h += '<div class="dndRollRow"><span class="dndRollLbl">Roll</span><button class="dndMethod' + (d.rollMethod === '4d6' ? ' sel' : '') + '" data-dnd="method" data-m="4d6"' + mLock + '>4d6 drop lowest</button>' +
      '<button class="dndMethod' + (d.rollMethod === '3d6' ? ' sel' : '') + '" data-dnd="method" data-m="3d6"' + mLock + '>Old-School 3d6</button></div>';
    h += '<div class="dndStats" id="dndStats">';
    for (const k of STATS) {
      const v = d.stats[k];
      const prime = cls && cls.prime === k;
      h += '<div class="dndStat' + (prime ? ' prime' : '') + '" data-stat="' + k + '"><span class="sn">' + k + (prime ? ' ★' : '') + '</span><span class="sv">' + v + '</span><span class="sbar"><i style="width:' + Math.round((v - 3) / 15 * 100) + '%"></i></span><span class="sp">' + esc(statPreview(k, v)) + '</span></div>';
    }
    h += '</div>';
    if (cls && d.stats[cls.prime] >= 16) h += '<div class="dndXpBadge" id="dndXpBadge">★ ' + cls.prime + ' ' + d.stats[cls.prime] + ' · +10% XP (Prime Requisite 16+)</div>';
    if (cls && d.stats[cls.prime] < 9) h += '<div class="dndWarn">' + cls.prime + ' is below the 2e minimum of 9 · reroll recommended</div>';
    h += '<div class="dndCreateBtns"><button class="dndReroll" data-dnd="reroll"' + (d.rerollsLeft <= 0 ? ' disabled' : '') + '>🎲 Reroll Stats (1 Study Q) · ' + d.rerollsLeft + ' left</button>' +
      '<button class="dndStart" data-dnd="start"' + (d.classId ? '' : ' disabled') + '>Start Adventure</button></div>' +
      '<button class="dndClose" data-dnd="backslots">← Save Files</button></div>';
    o.innerHTML = h;
  }
  // QA fix: persist in-progress creation drafts per slot so exit/re-entry/reload cannot farm free rolls.
  function saveDraft() {
    if (!draft || !(draft.slot >= 0 && draft.slot < 3)) return;
    if (!Array.isArray(SL.drafts)) SL.drafts = [null, null, null];
    const d = clone(draft); d.slot = draft.slot;
    SL.drafts[draft.slot] = d;
    persistSlots();
  }
  function clearDraft(i) { if (Array.isArray(SL.drafts) && i >= 0 && i < 3) SL.drafts[i] = null; }
  function startCreate(i) {
    if (!(i >= 0 && i < 3)) return;
    const saved = (!SL.slots[i] && Array.isArray(SL.drafts)) ? sanitizeDraft(SL.drafts[i]) : null;
    if (saved) { saved.slot = i; draft = saved; }
    else {
      const init4 = rollStats('4d6');
      draft = { slot: i, name: 'Pi', classId: null, rollMethod: '4d6', stats: clone(init4), rerollsLeft: 3, legacy: i === 0 && SL.legacyOffer && !SL.slots.some((x) => x),
        initialRolls: { '4d6': init4, '3d6': rollStats('3d6') } };
    }
    saveDraft();
    renderCreate();
  }
  function doReroll() {
    if (!draft || draft.rerollsLeft <= 0) return;
    const q = window.__TD.askStudyQ;
    q('Stat Reroll', 'Answer 1 study question to reroll your stats (keeps the higher of each stat).', (ok) => {
      if (!draft) return;
      if (ok) {
        const nr = rollStats(draft.rollMethod);
        for (const k of STATS) draft.stats[k] = Math.max(draft.stats[k], nr[k]);
        draft.rerollsLeft--;
        saveDraft();
        toast('🎲 Stats rerolled · kept the higher of each', '#fde047');
      } else toast('Reroll missed · stats unchanged', '#ff9f43');
      renderCreate();
    });
  }
  function finishCreate() {
    if (!draft || !draft.classId) return;
    const i = draft.slot;
    let prof;
    if (draft.legacy) { prof = slotProfileSnapshot(); }
    else { syncing = true; const fresh = window.__TD.freshProfile(); syncing = false; prof = clone(fresh); for (const k of STUDY_KEYS) delete prof[k]; }
    SL.slots[i] = { name: (draft.name || '').trim() || 'Pi', classId: draft.classId, stats: clone(draft.stats), rollMethod: draft.rollMethod, rerollsLeft: draft.rerollsLeft, profile: prof, createdAt: Date.now() };
    SL.legacyOffer = false;
    clearDraft(i);
    loadSlotIntoP(i);
    draft = null;
    overlay().hidden = true;
    try { window.__TD.showScreenB3('home'); } catch (e) {}
    paintHomeChar();
    toast('🔒 ' + CLASSES[SL.slots[i].classId].name + ' locked to Slot ' + (i + 1), '#9fe6ff');
  }
  function deleteSlot(i) {
    const wasActive = SL.activeSlot === i;
    SL.slots[i] = null; confirmDelete = -1; clearDraft(i);
    if (wasActive) {
      const next = SL.slots.findIndex((s) => slotOk(s));
      if (next >= 0) loadSlotIntoP(next); else { SL.activeSlot = -1; persistSlots(); }
    }
    persistSlots();
    renderSlots();
  }
  function onUiClick(ev) {
    const b = ev.target.closest('[data-dnd]'); if (!b) return;
    const a = b.dataset.dnd;
    if (a === 'create') startCreate(+b.dataset.i);
    else if (a === 'play') {
      const pi = +b.dataset.i; if (!slotOk(SL.slots[pi])) { renderSlots(); return; }
      const load = () => { if (pi === SL.activeSlot) storeActive(); loadSlotIntoP(pi); overlay().hidden = true; try { window.__TD.showScreenB3('home'); } catch (e) {} paintHomeChar(); return true; };
      const cur = activeSlot();
      if (cur && cur.classId !== SL.slots[pi].classId && window.__BETA2 && window.__BETA2.requestSavedClassSwitch) {
        const ok = window.__BETA2.requestSavedClassSwitch(SL.slots[pi].classId, load);
        if (!ok) toast('Finish or go HOME to change class using YOUR CLASS on Home.');
      } else load();
    }
    else if (a === 'del') {
      confirmDelete = +b.dataset.i; confirmDeleteAt = Date.now(); renderSlots();
      const armed = confirmDelete;
      setTimeout(() => { if (confirmDelete === armed && !overlay().hidden && document.getElementById('dndSlots')) renderSlots(); }, DEL_GUARD_MS + 20);
    }
    else if (a === 'delconfirm') {
      const di = +b.dataset.i;
      if (confirmDelete !== di || Date.now() - confirmDeleteAt < DEL_GUARD_MS) return; // QA fix: swallow the 2nd tap of a double-tap
      deleteSlot(di);
    }
    else if (a === 'delcancel') { confirmDelete = -1; renderSlots(); }
    else if (a === 'close') { overlay().hidden = true; }
    else if (a === 'introreplay') { // manga intro replay (one tap from Save Files)
      try { if (window.SpinnerMangaIntro && !document.querySelector('.std-intro')) window.SpinnerMangaIntro.mount(document.body, { imgBase: 'img/', muted: false, onIntroComplete: () => {} }); } catch (e) { console.warn('[intro] replay failed', e); }
    }
    else if (a === 'backslots') { draft = null; renderSlots(); }
    else if (a === 'class') { if (!draft || !CLASSES[b.dataset.c]) return; draft.classId = b.dataset.c; saveDraft(); renderCreate(); }
    else if (a === 'method') {
      // beta.4: toggling methods swaps between the two cached initial rolls (no free reroll); locked once any reroll is used.
      if (!draft || draft.rerollsLeft < 3) return;
      const m = b.dataset.m === '3d6' ? '3d6' : '4d6';
      if (draft.rollMethod !== m) {
        if (!draft.initialRolls) draft.initialRolls = { [draft.rollMethod]: clone(draft.stats) };
        if (!draft.initialRolls[m]) draft.initialRolls[m] = rollStats(m);
        draft.rollMethod = m; draft.stats = clone(draft.initialRolls[m]);
      }
      saveDraft();
      renderCreate();
    }
    else if (a === 'reroll') doReroll();
    else if (a === 'start') finishCreate();
  }

  // ---------------- Home character badge ----------------
  function paintHomeChar() {
    try { paintHomeCharInner(); } catch (e) { console.error('[dnd] paintHomeChar failed', e); }
  }
  function paintHomeCharInner() {
    const home = document.getElementById('homeA6'); if (!home) return;
    const card = document.getElementById('v51Defender');
    let el = document.getElementById('dndHomeChar');
    const c = char();
    if (!card || !c) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement('button'); el.id = 'dndHomeChar'; el.type = 'button'; el.addEventListener('click', () => { confirmDelete = -1; renderSlots(); }); }
    if (el.parentNode !== card) card.appendChild(el);
    const cls = CLASSES[c.classId]; if (!cls || !c.stats) { if (el) el.remove(); return; }
    const html = '<img class="dndPortrait" src="' + cls.img + '" alt="">' +
      '<span class="hcTxt"><b>' + esc(c.name) + '</b><small>' + esc(cls.name) + ' · Lv.' + (P().level || 1) + '</small>' +
      '<small class="hcStats">' + STATS.map((k) => k + ' ' + clampStat(c.stats[k])).join(' · ') + '</small></span>' +
      '<span class="hcSlot">💾 Save Files<br>Slot ' + (SL.activeSlot + 1) + '/3</span>';
    if (el.innerHTML !== html) el.innerHTML = html;
    paintBetaPill();
  }
  function paintCollectionChar() {
    const ov = document.getElementById('coreLoadoutOverlayA4'); const c = char();
    if (!ov || ov.hidden || !c || !CLASSES[c.classId] || !c.stats) return;
    let el = document.getElementById('dndCollChar');
    if (!el) { el = document.createElement('div'); el.id = 'dndCollChar'; }
    if (el.parentNode !== ov) ov.insertBefore(el, ov.firstChild);
    const cls = CLASSES[c.classId];
    const html = '<img class="dndPortrait" src="' + cls.img + '" alt=""><span><b>' + esc(c.name) + '</b> · ' + esc(cls.name) + ' (' + esc(cls.arch) + ')<br><small>' + STATS.map((k) => k + ' ' + clampStat(c.stats[k])).join(' · ') + '</small></span><span class="lock">🔒 Class locked to slot</span>';
    if (el.innerHTML !== html) el.innerHTML = html;
  }

  // ---------------- Beta Test drawer ----------------
  let drawerOpen = false;
  function paintBetaPill() {
    const s = bs();
    let pill = document.getElementById('dndBetaPill');
    if (!s.betaTestMode) { if (pill) pill.remove(); const dr = document.getElementById('dndBetaDrawer'); if (dr) dr.remove(); return; }
    if (!pill) { pill = document.createElement('button'); pill.id = 'dndBetaPill'; pill.type = 'button'; pill.textContent = '🧪 Beta'; pill.addEventListener('click', () => { drawerOpen = !drawerOpen; renderDrawer(); }); document.body.appendChild(pill); }
    renderDrawer();
  }
  function renderDrawer() {
    let dr = document.getElementById('dndBetaDrawer');
    if (!drawerOpen || !bs().betaTestMode) { if (dr) dr.remove(); return; }
    if (!dr) { dr = document.createElement('div'); dr.id = 'dndBetaDrawer'; document.body.appendChild(dr); dr.addEventListener('click', onDrawerClick); }
    const s = bs(); const c = char(); const g = G();
    let h = '<div class="bdHead"><b>🧪 Beta Test Mode</b><button data-bd="close">✕</button></div>';
    h += '<label class="bdRow"><span>God / Easy Mode</span><button data-bd="god" class="' + (s.betaGod ? 'on' : '') + '">' + (s.betaGod ? 'On' : 'Off') + '</button></label>';
    h += '<div class="bdRow"><button data-bd="gold">+5,000 gold</button><button data-bd="god2x" class="' + (s.betaGod2x ? 'on' : '') + '">2× damage: ' + (s.betaGod2x ? 'On' : 'Off') + '</button></div>';
    h += '<label class="bdRow"><span>Unlock All 12 Levels</span><button data-bd="unlock" class="' + (s.betaUnlockAll ? 'on' : '') + '">' + (s.betaUnlockAll ? 'On' : 'Off') + '</button></label>';
    if (c) {
      h += '<div class="bdClass" id="dndBetaClass">' + esc(CLASSES[c.classId].name) + ' <span class="lock">🔒 Class locked to slot</span></div>';
      for (const k of STATS) {
        const v = clampStat(c.stats[k]);
        h += '<div class="bdStat" data-stat="' + k + '"><button data-bd="dec" data-k="' + k + '">−</button><span class="sn">' + k + '</span><span class="sbar"><i style="width:' + Math.round((v - 3) / 15 * 100) + '%"></i></span><span class="sv">' + v + '</span><button data-bd="inc" data-k="' + k + '">+</button><small>' + esc(statPreview(k, v)) + '</small></div>';
      }
      if (g && !g.atk && document.getElementById('screen').hidden) h += '<div class="bdLive" id="dndBetaLive">Core HP ' + Math.ceil(g.lives) + '/' + g.startLives + ' · Gold ' + Math.floor(g.coins) + '</div>';
    } else h += '<div class="bdClass">No character in this slot yet</div>';
    h += '<button class="bdOff" data-bd="off">Turn Beta Test Mode off</button>';
    if (dr.innerHTML !== h) dr.innerHTML = h;
  }
  function onDrawerClick(ev) {
    const b = ev.target.closest('[data-bd]'); if (!b) return;
    const a = b.dataset.bd; const s = bs(); const c = char();
    if (a === 'close') { drawerOpen = false; }
    else if (a === 'god') { s.betaGod = !s.betaGod; const g = G(); if (s.betaGod && g && !g.atk) g.lives = g.startLives; }
    else if (a === 'god2x') s.betaGod2x = !s.betaGod2x;
    else if (a === 'gold') { const g = G(); if (g && document.getElementById('screen').hidden) { g.coins += 5000; toast('+5,000 gold', '#ffd24a'); } else toast('Start a battle to add gold', '#ffd24a'); }
    else if (a === 'unlock') { s.betaUnlockAll = !s.betaUnlockAll; try { window.__V51.repaint(); } catch (e) {} }
    else if (a === 'inc' || a === 'dec') { if (c) { const k = b.dataset.k; c.stats[k] = clampStat(c.stats[k] + (a === 'inc' ? 1 : -1)); refreshCon(); } }
    else if (a === 'off') { s.betaTestMode = false; drawerOpen = false; }
    saveAll(); renderDrawer(); paintBetaPill(); paintHomeChar(); injectSettings();
  }

  // ---------------- Settings: Beta section ----------------
  function injectSettings() {
    const scr = document.getElementById('screen'); if (!scr || scr.hidden) return;
    const h1 = scr.querySelector('h1'); if (!h1 || !/settings/i.test(h1.textContent)) return;
    let box = document.getElementById('dndBetaSettings');
    if (!box) { box = document.createElement('details'); box.id = 'dndBetaSettings'; box.className = 'set'; box.addEventListener('click', onSettingsClick); box.addEventListener('change', onSettingsChange); scr.appendChild(box); }
    const s = bs();
    const left = Math.max(0, (s.betaAutoWinLimit || 0) - (s.betaAutoWinUsed || 0));
    const html = '<summary>Beta</summary>' +
      '<div class="dndSetRow"><span>🧪 Beta Test Mode</span><button data-bs="test" class="' + (s.betaTestMode ? 'on' : '') + '">' + (s.betaTestMode ? 'On' : 'Off') + '</button></div>' +
      '<div class="dndSetRow"><span>Auto-Win Questions (Beta)</span><button data-bs="autowin" class="' + (s.betaAutoWin ? 'on' : '') + '">' + (s.betaAutoWin ? 'On' : 'Off') + '</button></div>' +
      '<div class="dndSetRow"><span>Auto-win limit</span><input id="dndAutoWinLimit" type="number" min="0" max="1000" value="' + (s.betaAutoWinLimit || 0) + '"><span>' + left + ' left</span></div>' +
      '<div class="hint">Auto-win skips the question and counts it as correct. Study stats are not changed.</div>';
    if (box.dataset.sig !== html) { const wasOpen = box.open; box.innerHTML = html; box.dataset.sig = html; box.open = wasOpen; }
  }
  function onSettingsClick(ev) {
    const b = ev.target.closest('[data-bs]'); if (!b) return;
    const s = bs();
    if (b.dataset.bs === 'test') { s.betaTestMode = !s.betaTestMode; if (!s.betaTestMode) drawerOpen = false; }
    if (b.dataset.bs === 'autowin') s.betaAutoWin = !s.betaAutoWin;
    saveAll(); injectSettings(); paintBetaPill();
  }
  function onSettingsChange(ev) {
    if (ev.target && ev.target.id === 'dndAutoWinLimit') { const s = bs(); s.betaAutoWinLimit = Math.max(0, Math.min(1000, Math.floor(+ev.target.value || 0))); saveAll(); injectSettings(); }
  }

  // ---------------- boost badge ----------------
  function refreshBoostBadge() {
    const b = boostState();
    let el = document.getElementById('dndBoostBadge');
    const scr = document.getElementById('screen');
    const show = !!(b && b.waves > 0 && scr && scr.hidden);
    if (!show) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement('div'); el.id = 'dndBoostBadge'; document.body.appendChild(el); }
    const txt = b.over ? '⚡ ' + b.stat + ' 18/00 · ' + b.waves + 'w' : '⚡ ' + b.stat + ' +' + b.amount + ' · ' + b.waves + 'w';
    if (el.textContent !== txt) el.textContent = txt;
  }

  // ---------------- god mode keeps core full ----------------
  setInterval(() => {
    try {
      const g = G();
      if (godOn() && g && !g.atk && g.state !== 'done' && g.lives < g.startLives) g.lives = g.startLives;
      paintHomeChar(); paintCollectionChar(); injectSettings(); refreshBoostBadge();
      if (drawerOpen) renderDrawer();
      const o = overlay();
      if (!activeSlot() && o.hidden) renderSlots();
    } catch (e) { console.error('[dnd]', e); }
  }, 400);

  // ---------------- boot ----------------
  function init() {
    if (!window.__TD || !window.__TD.P) { setTimeout(init, 50); return; }
    if (!GS) captureStudy(); else applyStudy();
    if (slotsExisted && activeSlot()) { loadSlotIntoP(SL.activeSlot); }
    persistSlots();
    if (!activeSlot()) renderSlots();
    paintHomeChar();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(init, 300)); else setTimeout(init, 300);
})();
