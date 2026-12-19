// ============================================================ Spinner TD v5.0.0-alpha.4: 3D Orbital Core Defense, 4D Tesseract Rift Defense & Planet Defense-Style Weapon Card Loadout
(function coreDefenseAlpha4() {
  const WEAPONS = [
    { id: 'missile', name: 'Missile', short: 'Missile', icon: '\u{1F680}', color: '#fb923c', cd: 2.2, dmg: 32, count: 3, radius: 34, desc: 'Homing multi-missile salvos with AoE blasts.' },
    { id: 'beam',    name: 'Beam',    short: 'Beam',    icon: '\u26A1',     color: '#38bdf8', cd: 2.8, dmg: 26, dur: 1.5, splits: 1, desc: 'Sweeping cyan energy beam that refracts across targets.' },
    { id: 'field',   name: 'Force Field', short: 'Field', icon: '\u{1F6E1}', color: '#60a5fa', cd: 4.5, dmg: 22, dur: 2.6, radius: 118, desc: 'Expanding glowing dome that damages & slows all nearby threats.' },
    { id: 'laser',   name: 'Laser',   short: 'Laser',   icon: '\u{1F52B}', color: '#22d3ee', cd: 2.5, dmg: 44, count: 1, width: 10, desc: 'High-energy piercing beam lances slicing across space.' },
    { id: 'rad',     name: 'Radiation Zone', short: 'Rad Zone', icon: '\u2622', color: '#c084fc', cd: 3.8, dmg: 18, dur: 4.0, radius: 58, desc: 'Persistent purple AoE hazard fields with ramping damage.' },
  ];
  const WEAPON_BY_ID = Object.fromEntries(WEAPONS.map((w) => [w.id, w]));

  const CARDS = {
    missile: [
      { id: 'm_amp',     name: 'Blast Amplifier',    type: 'normal', owned: true,  stat: '+45% DMG', eff: { dmg: 0.45 } },
      { id: 'm_volley',  name: 'Missile Volley',     type: 'normal', owned: true,  stat: '+2 Missiles', eff: { count: 2 } },
      { id: 'm_concuss', name: 'Concussion Warhead', type: 'normal', owned: true,  stat: '+30% Radius · Slow', eff: { radius: 0.3, slow: 1 } },
      { id: 'm_cluster', name: 'Cluster Barrage',    type: 'super',  owned: true,  stat: '+3 Missiles · +35% DMG', eff: { count: 3, dmg: 0.35 } },
      { id: 'm_swarm',   name: 'Smart Swarm',        type: 'normal', owned: true,  pre: 'm_volley', stat: '+40% DMG · -15% CD', eff: { dmg: 0.4, cd: -0.15 } },
      { id: 'm_nova',    name: 'Nova Payload',       type: 'super',  owned: false, cost: 4, stat: '+85% DMG · Giant Blast', eff: { dmg: 0.85, radius: 0.45 } },
    ],
    beam: [
      { id: 'b_focus',   name: 'Focus Lens',         type: 'normal', owned: true,  stat: '+50% DMG', eff: { dmg: 0.5 } },
      { id: 'b_refract', name: 'Beam Refractor',     type: 'normal', owned: true,  stat: 'Refracts +2 targets', eff: { splits: 2 } },
      { id: 'b_cryo',    name: 'Cryo Beam',          type: 'normal', owned: true,  stat: 'Slows 30%', eff: { slow: 1 } },
      { id: 'b_annihil', name: 'Sustained Annihilation', type: 'super', owned: true, stat: '+80% DMG · +35% Dur', eff: { dmg: 0.8, dur: 0.35 } },
      { id: 'b_prism',   name: 'Prism Matrix',       type: 'normal', owned: true,  pre: 'b_refract', stat: '+2 Splits · +25% DMG', eff: { splits: 2, dmg: 0.25 } },
      { id: 'b_hyper',   name: 'Hyper Ionizer',      type: 'super',  owned: false, cost: 4, stat: '+75% DMG · Vulnerable', eff: { dmg: 0.75, vuln: 1 } },
    ],
    field: [
      { id: 'f_reinf',   name: 'Reinforced Dome',    type: 'normal', owned: true,  stat: '+40% DMG · +20% Size', eff: { dmg: 0.4, radius: 0.2 } },
      { id: 'f_grav',    name: 'Gravity Well',       type: 'normal', owned: true,  stat: 'Pulls & Slows 40%', eff: { pull: 1, slow: 1 } },
      { id: 'f_inner',   name: 'Inner Laser',        type: 'normal', owned: true,  stat: 'Spinning Inner Laser', eff: { innerLaser: 1, dmg: 0.25 } },
      { id: 'f_aegis',   name: 'Aegis Overcharge',   type: 'super',  owned: true,  stat: '+60% DMG · +3 Core HP', eff: { dmg: 0.6, heal: 3 } },
      { id: 'f_singul',  name: 'Singularity Pulse',  type: 'normal', owned: true,  pre: 'f_grav', stat: '+50% Collapse Burst', eff: { dmg: 0.5 } },
      { id: 'f_omega',   name: 'Omega Barrier',      type: 'super',  owned: false, cost: 4, stat: '+90% DMG · -20% CD', eff: { dmg: 0.9, cd: -0.2 } },
    ],
    laser: [
      { id: 'l_power',   name: 'Power Laser',        type: 'normal', owned: true,  stat: '+60% DMG', eff: { dmg: 0.6 } },
      { id: 'l_wider',   name: 'Wider Laser',        type: 'normal', owned: true,  stat: '+30% Width · +30% DMG', eff: { width: 0.3, dmg: 0.3 } },
      { id: 'l_salvo',   name: 'Laser Salvo',        type: 'normal', owned: true,  stat: '+1 Laser · -20% DMG', eff: { count: 1, dmg: -0.2 } },
      { id: 'l_weak',    name: 'Weakpoint Laser',    type: 'super',  owned: true,  stat: 'Inflicts [Vulnerable]', eff: { vuln: 1, dmg: 0.35 } },
      { id: 'l_cascade', name: 'Cascade Laser',      type: 'normal', owned: true,  pre: 'l_wider', stat: '+2 Side Lances', eff: { count: 2, dmg: 0.2 } },
      { id: 'l_prism',   name: 'Prism Obliterator',  type: 'super',  owned: false, cost: 4, stat: '+100% DMG · Piercing', eff: { dmg: 1.0, width: 0.4 } },
    ],
    rad: [
      { id: 'r_atomic',  name: 'Atomic Lock',        type: 'normal', owned: true,  stat: 'Ramping +50% DMG', eff: { dmg: 0.5 } },
      { id: 'r_spread',  name: 'Isotope Spread',     type: 'normal', owned: true,  stat: '+35% Radius · +2s Dur', eff: { radius: 0.35, dur: 0.4 } },
      { id: 'r_melt',    name: 'Meltdown Core',      type: 'normal', owned: true,  stat: 'Inflicts [Irradiated]', eff: { irrad: 1, dmg: 0.25 } },
      { id: 'r_super',   name: 'Supercritical Field',type: 'super',  owned: true,  stat: '+1 Rad Zone · +45% DMG', eff: { count: 1, dmg: 0.45 } },
      { id: 'r_fallout', name: 'Fallout Zone',       type: 'normal', owned: true,  pre: 'r_atomic', stat: 'Lingering Fallout +40%', eff: { dmg: 0.4, dur: 0.3 } },
      { id: 'r_decay',   name: 'Half-Life Nova',     type: 'super',  owned: false, cost: 4, stat: '+95% DMG · Slow', eff: { dmg: 0.95, slow: 1 } },
    ],
  };

  const DEFAULT_LOADOUTS = {
    missile: ['m_amp', 'm_volley', 'm_concuss', 'm_cluster'],
    beam:    ['b_focus', 'b_refract', 'b_cryo', 'b_annihil'],
    field:   ['f_reinf', 'f_grav', 'f_inner', 'f_aegis'],
    laser:   ['l_power', 'l_wider', 'l_salvo', 'l_weak'],
    rad:     ['r_atomic', 'r_spread', 'r_melt', 'r_super'],
  };

  function getP() { return window.__TD && window.__TD.P; }
  function saveP() { if (window.__TD && window.__TD.save) window.__TD.save(); }
  function escHtml(s) { return String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

  function ensureCoreState() {
    const P = getP(); if (!P) return null;
    if (!P.coreLoadouts || typeof P.coreLoadouts !== 'object') P.coreLoadouts = JSON.parse(JSON.stringify(DEFAULT_LOADOUTS));
    for (const w of WEAPONS) {
      if (!Array.isArray(P.coreLoadouts[w.id])) P.coreLoadouts[w.id] = (DEFAULT_LOADOUTS[w.id] || [null, null, null, null]).slice();
      while (P.coreLoadouts[w.id].length < 8) P.coreLoadouts[w.id].push(null);
    }
    if (!P.coreCardsOwned || typeof P.coreCardsOwned !== 'object') {
      P.coreCardsOwned = {};
      for (const wid in CARDS) for (const c of CARDS[wid]) if (c.owned) P.coreCardsOwned[c.id] = true;
    }
    if (!P.coreStage || typeof P.coreStage !== 'object') P.coreStage = { '3d': 1, '4d': 1 };
    if (!P.coreModules) {
      P.coreModules = {
        turret: { lv: 1, tier: 1 },
        capacitor: { lv: 1, tier: 1 },
        thruster: { lv: 1, tier: 1 },
        dish: { lv: 1, tier: 1 },
        shield: { lv: 1, tier: 1 },
        reactor: { lv: 1, tier: 1 },
      };
    }
    if (!Array.isArray(P.coreChips)) {
      P.coreChips = [
        { id: 'ch_1', kind: 'dmg', tier: 1, name: 'Plasma Amp Chip' },
        { id: 'ch_2', kind: 'dmg', tier: 1, name: 'Plasma Amp Chip' },
        { id: 'ch_3', kind: 'dmg', tier: 1, name: 'Plasma Amp Chip' },
        { id: 'ch_4', kind: 'cd', tier: 2, name: 'Quantum Sync Chip' },
      ];
    }
    if (!P.corePity) P.corePity = { nova: 5, omega: 5 };
    if (typeof P.coreStudyKeys !== 'number') P.coreStudyKeys = 1;
    if (typeof P.coreRow2Unlocked !== 'boolean') P.coreRow2Unlocked = false;
    return P;
  }

  function equippedCards(wid) {
    const P = ensureCoreState(); if (!P) return [];
    const slots = P.coreLoadouts[wid] || [];
    const maxSlots = P.coreRow2Unlocked ? 8 : 4;
    const byId = Object.fromEntries(CARDS[wid].map((c) => [c.id, c]));
    return slots.slice(0, maxSlots).filter(Boolean).map((id) => byId[id]).filter(Boolean);
  }

  // v5.0.0-alpha.5 pacing: Lv.1 weapons fire ~45% slower so fights stay watchable; gate fades out by Lv.5.
  function lvCdGate() { const lv = CD && CD.runLevel ? CD.runLevel : 1; return 1 + 0.45 * Math.max(0, 1 - (lv - 1) / 4); }
  function xpNeedForLevel(lv) { const L = Math.max(0, lv - 1); return 30 + 18 * L + 3 * L * L; }
  function weaponStats(wid) {
    const base = WEAPON_BY_ID[wid];
    const eq = equippedCards(wid);
    let dmgMul = 1, cdMul = 1, radMul = 1, durMul = 1, widthMul = 1;
    let countAdd = 0, splitsAdd = 0, heal = 0;
    let slow = false, vuln = false, irrad = false, pull = false, innerLaser = false;
    for (const c of eq) {
      const e = c.eff || {};
      if (e.dmg) dmgMul += e.dmg;
      if (e.cd) cdMul += e.cd;
      if (e.radius) radMul += e.radius;
      if (e.dur) durMul += e.dur;
      if (e.width) widthMul += e.width;
      if (e.count) countAdd += e.count;
      if (e.splits) splitsAdd += e.splits;
      if (e.heal) heal += e.heal;
      if (e.slow) slow = true;
      if (e.vuln) vuln = true;
      if (e.irrad) irrad = true;
      if (e.pull) pull = true;
      if (e.innerLaser) innerLaser = true;
    }
    const rig = coreRigBonuses();
    dmgMul *= rig.dmgMul;
    cdMul *= rig.cdMul;
    if (CD && CD.draftMods) {
      dmgMul *= CD.draftMods.dmgMul;
      cdMul *= CD.draftMods.cdMul;
      if (wid === 'missile') countAdd += CD.draftMods.extraMissiles;
      if (wid === 'laser') countAdd += CD.draftMods.extraLasers;
      if (wid === 'field' && CD.draftMods.gravityPull) pull = true;
    }
    return {
      dmg: Math.max(4, Math.round(base.dmg * Math.max(0.4, dmgMul))),
      cd: Math.max(0.6, +(base.cd * Math.max(0.45, cdMul) * lvCdGate()).toFixed(2)),
      count: (base.count || 1) + countAdd,
      radius: Math.round((base.radius || 40) * radMul),
      dur: +((base.dur || 1.5) * durMul).toFixed(2),
      width: Math.round((base.width || 10) * widthMul),
      splits: (base.splits || 1) + splitsAdd,
      heal, slow, vuln, irrad, pull, innerLaser,
      cardsCount: eq.length,
    };
  }

  // ============================================================ Weapon Card Loadout UI
  let loadoutWeapon = 'laser';
  let loadoutReturnToCore = false;

  function rowNormalCount(slots, row) {
    const base = row * 4;
    return [0, 1, 2].filter((o) => !!slots[base + o]).length;
  }
  function cardStatus(wid, card) {
    const P = ensureCoreState();
    const slots = P.coreLoadouts[wid];
    const maxSlots = P.coreRow2Unlocked ? 8 : 4;
    const rows = P.coreRow2Unlocked ? [0, 1] : [0];
    const eqIds = slots.slice(0, maxSlots).filter(Boolean);
    if (eqIds.includes(card.id)) return { ok: true, equipped: true, reason: 'Equipped' };
    if (card.pre && !eqIds.includes(card.pre)) {
      const preCard = CARDS[wid].find((x) => x.id === card.pre);
      return { ok: false, equipped: false, reason: 'Chain Pre-Card Required', detail: preCard ? preCard.name : card.pre };
    }
    const wantSuper = card.type === 'super';
    if (wantSuper) {
      const readyRow = rows.find((r) => rowNormalCount(slots, r) === 3 && !slots[r * 4 + 3]);
      if (readyRow !== undefined) return { ok: true, equipped: false, freeIdx: readyRow * 4 + 3, reason: 'Tap to Super Upgrade' };
      const bestNorm = Math.max(...rows.map((r) => rowNormalCount(slots, r)));
      if (bestNorm < 3) return { ok: false, equipped: false, reason: '3 Normal Cards Required (' + bestNorm + '/3)' };
      return { ok: false, equipped: false, reason: 'Super Card Slot Required' };
    }
    const indices = maxSlots === 8 ? [0, 1, 2, 4, 5, 6] : [0, 1, 2];
    const freeIdx = indices.find((i) => !slots[i]);
    if (freeIdx === undefined) return { ok: false, equipped: false, reason: 'Normal Card Slot Required' };
    return { ok: true, equipped: false, freeIdx, reason: 'Tap to Equip' };
  }

  function equipOrUnequip(wid, cardId) {
    const P = ensureCoreState(); if (!P) return { ok: false, reason: 'No save' };
    const card = CARDS[wid].find((c) => c.id === cardId); if (!card) return { ok: false, reason: 'Unknown card' };
    if (!P.coreCardsOwned[cardId]) return { ok: false, reason: 'Not Owned' };
    const slots = P.coreLoadouts[wid];
    const maxSlots = P.coreRow2Unlocked ? 8 : 4;
    const curIdx = slots.slice(0, maxSlots).indexOf(cardId);
    if (curIdx >= 0) {
      // Unequipping a pre-card also unequips any dependent chain card, and enforces 3-Normal-until-Super per row
      slots[curIdx] = null;
      for (let i = 0; i < maxSlots; i++) {
        const c2 = CARDS[wid].find((x) => x.id === slots[i]);
        if (c2 && c2.pre === cardId) slots[i] = null;
      }
      for (const r of [0, 1]) {
        if (rowNormalCount(slots, r) < 3) slots[r * 4 + 3] = null;
      }
      saveP();
      renderLoadoutModal();
      return { ok: true, action: 'unequipped' };
    }
    const st = cardStatus(wid, card);
    if (!st.ok) return { ok: false, reason: st.reason };
    slots[st.freeIdx] = cardId;
    saveP();
    renderLoadoutModal();
    return { ok: true, action: 'equipped', slot: st.freeIdx };
  }

  function ensureOverlayEl(id) {
    let el = document.getElementById(id);
    if (!el) {
      el = document.createElement('div');
      el.id = id;
      document.body.appendChild(el);
    }
    return el;
  }

  function closeLoadoutModal() {
    const el = document.getElementById('coreLoadoutOverlayA4');
    if (el) el.hidden = true;
    if (loadoutReturnToCore && CD) { CD.paused = false; loadoutReturnToCore = false; }
  }

  function renderLoadoutModal() {
    const P = ensureCoreState(); if (!P) return;
    const el = ensureOverlayEl('coreLoadoutOverlayA4');
    el.hidden = false;
    const w = WEAPON_BY_ID[loadoutWeapon];
    const st = weaponStats(loadoutWeapon);
    const slots = P.coreLoadouts[loadoutWeapon];
    const byId = Object.fromEntries(CARDS[loadoutWeapon].map((c) => [c.id, c]));
    const shards = P.heroShardsA2 || 0;

    const tabsHtml = WEAPONS.map((x) =>
      '<button class="cdTabA4' + (x.id === loadoutWeapon ? ' on' : '') + '" data-cd-tab="' + x.id + '">' +
        '<span>' + x.icon + '</span><small>' + escHtml(x.short) + '</small>' +
      '</button>'
    ).join('');

    const slotHtml = (idx, locked) => {
      const isSuper = idx === 3 || idx === 7;
      const row = idx < 4 ? 0 : 1;
      const nCnt = rowNormalCount(slots, row);
      const superLocked = isSuper && !locked && nCnt < 3;
      const cid = (locked || superLocked) ? null : slots[idx];
      const c = cid ? byId[cid] : null;
      return '<button class="cdSlotA4 ' + (isSuper ? 'super' : 'norm') + (c ? ' filled' : '') + ((locked || superLocked) ? ' locked' : '') + (isSuper && !locked && nCnt === 3 && !c ? ' superReady' : '') + '"' +
        (c ? ' data-cd-card="' + c.id + '"' : '') + ((locked || superLocked) ? ' disabled' : '') + '>' +
        '<span class="cdSlotTag">' + (isSuper ? (nCnt === 3 ? '\u2605 3/3 SUPER' : '\u{1F512} ' + nCnt + '/3 SUPER') : 'NORMAL') + '</span>' +
        (locked ? '<div class="cdSlotName">\u{1F512} Row 2</div>'
                : superLocked ? '<div class="cdSlotName">3 Normal needed (' + nCnt + '/3)</div>'
                : (c ? '<div class="cdSlotName">' + escHtml(c.name) + '</div><div class="cdSlotStat">' + escHtml(c.stat) + '</div>'
                     : (isSuper ? '<div class="cdSlotEmpty readyTxt">3/3 · Super Ready!</div>' : '<div class="cdSlotEmpty">+ Empty</div>'))) +
      '</button>';
    };

    const ownedCards = CARDS[loadoutWeapon].filter((c) => P.coreCardsOwned[c.id]);
    const unownedCards = CARDS[loadoutWeapon].filter((c) => !P.coreCardsOwned[c.id]);

    const collHtml = ownedCards.map((c) => {
      const cs = cardStatus(loadoutWeapon, c);
      return '<button class="cdCardTileA4 ' + (c.type === 'super' ? 'super' : 'norm') + (cs.equipped ? ' eq' : '') + (!cs.ok ? ' blocked' : '') + '" data-cd-card="' + c.id + '">' +
        '<div class="cdCardTop"><span class="cdTypePill">' + (c.type === 'super' ? '\u2605 SUPER' : 'NORMAL') + '</span>' + (cs.equipped ? '<span class="cdEqPill">EQUIPPED</span>' : '') + '</div>' +
        '<div class="cdCardNm">' + escHtml(c.name) + '</div>' +
        '<div class="cdCardSt">' + escHtml(c.stat) + '</div>' +
        (c.pre ? '<div class="cdPreTag">Chain: ' + escHtml((byId[c.pre] && byId[c.pre].name) || c.pre) + '</div>' : '') +
        (!cs.ok ? '<div class="cdBlockOverlay">' + escHtml(cs.reason) + '</div>' : '') +
      '</button>';
    }).join('');

    const notOwnedHtml = unownedCards.map((c) =>
      '<button class="cdCardTileA4 unowned ' + (c.type === 'super' ? 'super' : 'norm') + '" data-cd-buy="' + c.id + '">' +
        '<div class="cdCardTop"><span class="cdTypePill">' + (c.type === 'super' ? '\u2605 SUPER' : 'NORMAL') + '</span><span class="cdCostPill">\u{1F48E} ' + (c.cost || 4) + '</span></div>' +
        '<div class="cdCardNm">' + escHtml(c.name) + '</div>' +
        '<div class="cdCardSt">' + escHtml(c.stat) + '</div>' +
        '<div class="cdBlockOverlay">Not Owned · Tap to Unlock</div>' +
      '</button>'
    ).join('');

    el.innerHTML =
      '<div class="cdLoadoutSheetA4" id="coreLoadoutScreen">' +
        '<div class="cdLTop">' +
          '<button class="ghost" data-cd-lback="1">\u2190 Back</button>' +
          '<div class="cdLTitle">\u{1F680} Weapon Loadout</div>' +
          '<span class="cdShardPill">\u{1F48E} ' + shards + '</span>' +
        '</div>' +
        '<div class="cdTabsA4">' + tabsHtml + '</div>' +
        '<div class="cdWepSummaryA4" style="border-color:' + w.color + '">' +
          '<div class="cdWepHead"><span>' + w.icon + ' <b>' + escHtml(w.name) + '</b></span><span class="cdStatLine">DMG <b>' + st.dmg + '</b> · CD <b>' + st.cd + 's</b> · Cards <b>' + st.cardsCount + '/' + (P.coreRow2Unlocked ? 8 : 4) + '</b></span></div>' +
          '<div class="muted" style="font-size:11.5px">' + escHtml(w.desc) + '</div>' +
        '</div>' +
        '<div class="cdSecHdr">LOADOUT 1 · 3 NORMAL CARDS UNLOCK 1 PURPLE SUPER</div>' +
        '<div class="cdGrid4A4" id="cdLoadoutGrid">' +
          [0, 1, 2, 3].map((i) => slotHtml(i, false)).join('') +
          [4, 5, 6, 7].map((i) => slotHtml(i, !P.coreRow2Unlocked)).join('') +
        '</div>' +
        (!P.coreRow2Unlocked ? '<button class="cdUnlockRowBtn" data-cd-unlockrow="1">\u{1F513} Unlock Row 2 (4 extra slots) · \u{1F48E} 4 shards</button>' : '') +
        '<div class="cdSecHdr">COLLECTION (TAP TO EQUIP / UNEQUIP)</div>' +
        '<div class="cdCollGridA4" id="cdCollectionGrid">' + collHtml + '</div>' +
        '<div class="cdSecHdr">NOT OWNED</div>' +
        '<div class="cdCollGridA4">' + notOwnedHtml + '</div>' +
      '</div>';
  }

  function openLoadoutModal(fromCore) {
    loadoutReturnToCore = !!fromCore;
    if (fromCore && CD) CD.paused = true;
    renderLoadoutModal();
  }

  // ============================================================ 3D Orbital & 4D Tesseract Simulation + Renderer
  let CD = null; // active Core Defense run state
  let cdRaf = 0;

  // Real 4D Hypercube (Tesseract): 16 vertices in [-1,1]^4, 32 edges

  // ====== CYBER PASS: Space / Cyberspace theme + radial sockets + Server Rack synergy ======
  let coreThemeMem = null;
  function coreTheme() {
    if (coreThemeMem) return coreThemeMem;
    try { coreThemeMem = localStorage.getItem('spinner_td_core_theme_a4') === 'cyber' ? 'cyber' : 'space'; } catch (e) { coreThemeMem = 'space'; }
    return coreThemeMem;
  }
  function setCoreTheme(t) {
    coreThemeMem = t === 'cyber' ? 'cyber' : 'space';
    try { localStorage.setItem('spinner_td_core_theme_a4', coreThemeMem); } catch (e) {}
    if (CD) { CD.theme = coreThemeMem; renderCore(); }
    const mn = document.getElementById('cdModeNote');
    if (mn && CD) mn.textContent = coreModeNote(CD.mode, CD.bossChallenge);
    const b = document.getElementById('cdThemeBtn');
    if (b) b.textContent = coreThemeMem === 'cyber' ? '\u{1F4BB}' : '\u{1F30C}';
    refreshSocketTray();
    document.querySelectorAll('[data-core-theme]').forEach((x) => { x.textContent = coreThemeMem === 'cyber' ? '\u{1F4BB} Cyberspace' : '\u{1F30C} Space'; });
  }
  const SOCK_KINDS = {
    computer: { cost: 25, space: '\u{1F6F0} Drone Node', cyber: '\u{1F4BB} Computer', color: '#22d3ee' },
    firewall: { cost: 30, space: '\u{1F6E1} Shield Buoy', cyber: '\u{1F9F1} Firewall', color: '#f59e0b' },
    router:   { cost: 35, space: '\u26A1 Relay Turret', cyber: '\u{1F4E1} Router', color: '#a78bfa' },
  };
  const sockLabel = (k) => SOCK_KINDS[k][coreTheme() === 'cyber' ? 'cyber' : 'space'];
  function makeSockets() {
    const s = [];
    for (let i = 0; i < 6; i++) s.push({ i, kind: null, lv: 1, cd: 0.4 + i * 0.1, pulse: 0 });
    return s;
  }
  function socketPos(i) {
    const R = Math.min(CD.W * 0.36, CD.H * 0.24);
    const a = -Math.PI / 2 + i * Math.PI / 3;
    return { x: CD.cx + Math.cos(a) * R, y: CD.cy + Math.sin(a) * R, a, R };
  }
  function socketTrayHtml() {
    if (!CD) return '';
    return '<div class="cdBwPillA4" id="cdBwPillA4">\u26A1 ' + Math.floor(CD.bw) + ' BW</div>' +
      ['computer', 'firewall', 'router'].map((k) =>
        '<button class="cdSockBtnA4' + (CD.buildKind === k ? ' on' : '') + '" data-cd-build="' + k + '">' + sockLabel(k) + '<small>' + SOCK_KINDS[k].cost + ' BW</small></button>'
      ).join('');
  }
  function refreshSocketTray() {
    const t = document.getElementById('cdSockTrayA4');
    if (t && CD) t.innerHTML = socketTrayHtml();
  }
  function serverClusters() {
    const s = CD.sockets, comp = s.map((x) => x.kind === 'computer');
    const seen = new Array(6).fill(false), clusters = [];
    for (let i = 0; i < 6; i++) {
      if (!comp[i] || seen[i]) continue;
      const group = [i]; seen[i] = true;
      // extend forward while adjacent computers; handle full ring
      let j = (i + 1) % 6;
      while (comp[j] && !seen[j]) { group.push(j); seen[j] = true; j = (j + 1) % 6; }
      clusters.push(group);
    }
    return clusters;
  }
  function linkedNeighbors(i) {
    if (CD.sockets[i].kind !== 'computer') return 0;
    let n = 0;
    if (CD.sockets[(i + 5) % 6].kind === 'computer') n++;
    if (CD.sockets[(i + 1) % 6].kind === 'computer') n++;
    return n;
  }
  function tapSocket(i) {
    if (!CD || CD.done) return false;
    const s = CD.sockets[i];
    if (!s.kind) {
      const k = CD.buildKind || 'computer';
      const cost = SOCK_KINDS[k].cost;
      if (CD.bw < cost) { addPop(socketPos(i).x, socketPos(i).y - 20, 'Need ' + cost + ' BW', '#f87171'); return false; }
      CD.bw -= cost; s.kind = k; s.lv = 1; s.cd = 0.2;
      const p = socketPos(i);
      burstCore(p.x, p.y, SOCK_KINDS[k].color, 10);
      if (k === 'computer' && linkedNeighbors(i) > 0) addPop(p.x, p.y - 24, 'SERVER RACK LINKED', '#34d399');
    } else if (s.lv < 3) {
      const cost = 15 * s.lv;
      if (CD.bw < cost) { addPop(socketPos(i).x, socketPos(i).y - 20, 'Need ' + cost + ' BW', '#f87171'); return false; }
      CD.bw -= cost; s.lv += 1;
      addPop(socketPos(i).x, socketPos(i).y - 22, 'Lv.' + s.lv, '#fde047');
    }
    refreshSocketTray();
    return true;
  }
  function buildOnSocket(i, kind) {
    if (!CD) return false;
    if (kind) CD.buildKind = kind;
    if (CD.sockets[i].kind) { CD.sockets[i].kind = null; }
    return tapSocket(i);
  }
  function stepSockets(dt) {
    if (!CD) return;
    CD.bw = Math.min(999, CD.bw + dt * 2.2);
    const live = CD.enemies.filter((e) => e.hp > 0);
    for (const s of CD.sockets) {
      if (!s.kind) continue;
      if (s.pulse > 0) s.pulse -= dt;
      s.cd -= dt;
      if (s.cd > 0 || !live.length) continue;
      const p = socketPos(s.i);
      const lvMul = 1 + (s.lv - 1) * 0.45;
      if (s.kind === 'computer') {
        const linked = linkedNeighbors(s.i);
        const rate = (1 / 0.9) * (1 + 0.25 * linked) * (1 + (s.lv - 1) * 0.3);
        s.cd = 1 / rate;
        const tgt = live.slice().sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
        CD.bolts.push({ x: p.x, y: p.y, tgt, dmg: 16 * lvMul * (linked ? 1.15 : 1), chain: linked > 0, t: 2, server: linked > 0 });
      } else if (s.kind === 'router') {
        s.cd = 0.55 / (1 + (s.lv - 1) * 0.25);
        const tgt = live.slice().sort((a, b) => Math.hypot(a.x - CD.cx, a.y - CD.cy) - Math.hypot(b.x - CD.cx, b.y - CD.cy))[0];
        CD.bolts.push({ x: p.x, y: p.y, tgt, dmg: 11 * lvMul, chain: false, t: 2, router: true });
      } else if (s.kind === 'firewall') {
        s.cd = 1.1;
        s.pulse = 0.4;
        for (const e of CD.enemies) {
          if (e.hp <= 0 || e.mega) continue;
          if (Math.hypot(e.x - p.x, e.y - p.y) <= 78 + s.lv * 8) { e.slowT = Math.max(e.slowT, 1.6); damageCoreEnemy(e, 5 * lvMul, 'Blocked', '#fbbf24', 'server'); }
        }
      }
    }
    for (let i = CD.bolts.length - 1; i >= 0; i--) {
      const b = CD.bolts[i]; b.t -= dt;
      if (!b.tgt || b.tgt.hp <= 0) b.tgt = CD.enemies.find((e) => e.hp > 0);
      if (!b.tgt || b.t <= 0) { CD.bolts.splice(i, 1); continue; }
      const dx = b.tgt.x - b.x, dy = b.tgt.y - b.y, d = Math.hypot(dx, dy) || 1;
      const sp = (b.router ? 520 : 380) * dt;
      if (d <= sp + b.tgt.r) {
        damageCoreEnemy(b.tgt, b.dmg, '', b.server ? '#34d399' : '#67e8f9', 'server');
        if (b.chain) spawnChainLightning(b.tgt, b.dmg * 0.6, 3);
        CD.bolts.splice(i, 1); continue;
      }
      b.x += dx / d * sp; b.y += dy / d * sp;
    }
    const pill = document.getElementById('cdBwPillA4');
    if (pill) pill.textContent = '\u26A1 ' + Math.floor(CD.bw) + ' BW';
  }
  function drawCyberBackdrop(ctx, W, H) {
    ctx.save();
    ctx.strokeStyle = 'rgba(34,211,238,0.10)'; ctx.lineWidth = 1;
    const g = 32;
    for (let x = 0; x <= W; x += g) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 0; y <= H; y += g) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(52,211,153,0.28)'; ctx.lineWidth = 1.6;
    for (let k = 0; k < 7; k++) {
      const y0 = ((k * 97 + CD.t * 18) % (H + 60)) - 30;
      const x0 = (k * 131) % W;
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 + 40, y0); ctx.lineTo(x0 + 56, y0 + 16); ctx.lineTo(x0 + 120, y0 + 16); ctx.stroke();
      ctx.fillStyle = 'rgba(52,211,153,0.55)'; ctx.beginPath(); ctx.arc(x0 + 120, y0 + 16, 2.2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  function drawSockets() {
    if (!CD) return;
    const { ctx } = CD;
    const cyber = CD.theme === 'cyber';
    // data-bus arcs between adjacent computers (Server Rack)
    const clusters = serverClusters();
    CD.serverLinks = clusters.filter((c) => c.length >= 2).length;
    ctx.save();
    for (const c of clusters) {
      if (c.length < 2) continue;
      ctx.lineCap = 'round';
      for (let k = 0; k < c.length - (c.length === 6 ? 0 : 1); k++) {
        const a = socketPos(c[k]), b = socketPos(c[(k + 1) % 6]);
        const grad = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
        grad.addColorStop(0, '#22d3ee'); grad.addColorStop(1, '#34d399');
        ctx.strokeStyle = 'rgba(34,211,238,0.35)'; ctx.lineWidth = 9;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        ctx.strokeStyle = grad; ctx.lineWidth = 3.5;
        ctx.setLineDash([8, 6]); ctx.lineDashOffset = -CD.t * 40;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        ctx.setLineDash([]);
      }
      const mid = socketPos(c[Math.floor(c.length / 2)]);
      const mx = (mid.x + CD.cx) / 2 + (mid.x - CD.cx) * 0.25, my = (mid.y + CD.cy) / 2 + (mid.y - CD.cy) * 0.25;
      const txt = 'SERVER x' + c.length;
      ctx.font = 'bold 10px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const tw = ctx.measureText(txt).width + 12;
      ctx.fillStyle = 'rgba(6,40,34,0.92)'; ctx.strokeStyle = '#34d399'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.roundRect ? ctx.roundRect(mx - tw / 2, my - 8, tw, 16, 6) : ctx.rect(mx - tw / 2, my - 8, tw, 16); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#6ee7b7'; ctx.fillText(txt, mx, my);
    }
    ctx.restore();
    // sockets
    for (const s of CD.sockets) {
      const p = socketPos(s.i);
      ctx.save(); ctx.translate(p.x, p.y);
      if (!s.kind) {
        const pulse = 0.55 + 0.25 * Math.sin(CD.t * 3 + s.i);
        ctx.strokeStyle = cyber ? 'rgba(52,211,153,' + pulse + ')' : 'rgba(125,211,252,' + pulse + ')';
        ctx.lineWidth = 2; ctx.setLineDash([4, 3]);
        ctx.beginPath(); ctx.arc(0, 0, 17, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(10,20,44,0.7)'; ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = cyber ? '#6ee7b7' : '#bae6fd'; ctx.font = 'bold 18px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('+', 0, 1);
      } else {
        const col = SOCK_KINDS[s.kind].color;
        if (s.kind === 'firewall' && s.pulse > 0) {
          ctx.strokeStyle = 'rgba(251,191,36,' + (s.pulse / 0.4) + ')'; ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.arc(0, 0, 30 + (1 - s.pulse / 0.4) * 50, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.fillStyle = '#0b1530'; ctx.strokeStyle = col; ctx.lineWidth = 2.2;
        ctx.beginPath();
        if (cyber) ctx.rect(-16, -14, 32, 28); else ctx.arc(0, 0, 18, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.font = '17px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        const ic = s.kind === 'computer' ? (cyber ? '\u{1F4BB}' : '\u{1F6F0}') : s.kind === 'firewall' ? (cyber ? '\u{1F9F1}' : '\u{1F6E1}') : (cyber ? '\u{1F4E1}' : '\u26A1');
        ctx.fillText(ic, 0, 0);
        ctx.font = 'bold 9px system-ui, sans-serif'; ctx.fillStyle = '#fde047';
        ctx.fillText('Lv.' + s.lv, 0, 24);
      }
      ctx.restore();
    }
    // bolts
    for (const b of CD.bolts) {
      ctx.fillStyle = b.server ? '#34d399' : (b.router ? '#c4b5fd' : '#67e8f9');
      ctx.beginPath(); ctx.arc(b.x, b.y, 3.4, 0, Math.PI * 2); ctx.fill();
    }
  }
  function onCoreCanvasTap(ev) {
    if (!CD || CD.done || CD.paused) return;
    const c = CD.canvas, r = c.getBoundingClientRect();
    const x = (ev.clientX - r.left) * (CD.W / r.width), y = (ev.clientY - r.top) * (CD.H / r.height);
    for (let i = 0; i < 6; i++) {
      const p = socketPos(i);
      if (Math.hypot(x - p.x, y - p.y) <= 26) { tapSocket(i); renderCore(); ev.preventDefault(); return; }
    }
  }

  // ====== SYSTEM 4: CORE MODULES, CHIPS & POWER RATING ======
  const CORE_MODULES = [
    { id: 'turret',    name: 'Turret Core',         icon: '\u{1F52B}', stat: '+8% Weapon DMG / Lv' },
    { id: 'capacitor', name: 'Tesseract Capacitor', icon: '\u{1F537}', stat: '-3% Cooldown / Lv' },
    { id: 'thruster',  name: 'Thruster Array',      icon: '\u{1F680}', stat: '+5% Crit & Speed / Lv' },
    { id: 'dish',      name: 'Orbital Dish',        icon: '\u{1F4E1}', stat: '+6% Range & Chain / Lv' },
    { id: 'shield',    name: 'Shield Matrix',       icon: '\u{1F6E1}', stat: '+15 Core Max HP / Lv' },
    { id: 'reactor',   name: 'Reactor Coil',        icon: '\u269B',    stat: '+6% All DMG & XP / Lv' },
  ];
  const CHIP_TIERS = {
    1: { label: 'Common',    cls: 't1', color: '#38bdf8', power: 45, bonus: '+4% DMG' },
    2: { label: 'Epic',      cls: 't2', color: '#c084fc', power: 135, bonus: '+11% DMG' },
    3: { label: 'Legendary', cls: 't3', color: '#facc15', power: 360, bonus: '+24% DMG' },
  };
  let rigSubTab = 'chip';
  let rigToast = '';
  let armoryToast = '';
  let activeBottomTab = 'battle';

  function coreRigBonuses() {
    const P = ensureCoreState();
    if (!P) return { hpBonus: 0, dmgMul: 1, cdMul: 1 };
    const m = P.coreModules || {};
    const tLv = (m.turret && m.turret.lv) || 1;
    const cLv = (m.capacitor && m.capacitor.lv) || 1;
    const sLv = (m.shield && m.shield.lv) || 1;
    const rLv = (m.reactor && m.reactor.lv) || 1;
    let chipDmg = 0, chipCd = 0;
    for (const ch of (P.coreChips || [])) {
      const t = ch.tier || 1;
      if (ch.kind === 'cd') chipCd += t * 0.025;
      else chipDmg += t === 3 ? 0.14 : (t === 2 ? 0.07 : 0.03);
    }
    return {
      hpBonus: (sLv - 1) * 15,
      dmgMul: 1 + (tLv - 1) * 0.08 + (rLv - 1) * 0.06 + Math.min(1.2, chipDmg),
      cdMul: Math.max(0.55, 1 - (cLv - 1) * 0.03 - Math.min(0.25, chipCd)),
    };
  }

  function computeCorePower() {
    const P = ensureCoreState();
    if (!P) return 1000;
    let pwr = 600;
    for (const mod of CORE_MODULES) {
      const st = (P.coreModules && P.coreModules[mod.id]) || { lv: 1, tier: 1 };
      pwr += st.lv * 95 + (st.tier - 1) * 180;
    }
    for (const ch of (P.coreChips || [])) pwr += (CHIP_TIERS[ch.tier] ? CHIP_TIERS[ch.tier].power : 45);
    for (const w of WEAPONS) {
      const sl = (P.coreLoadouts && P.coreLoadouts[w.id]) || [];
      for (const cid of sl) if (cid) pwr += 65;
    }
    return Math.round(pwr);
  }

  function upgradeCoreModule(modId) {
    const P = ensureCoreState();
    if (!P || !P.coreModules || !P.coreModules[modId]) return false;
    const st = P.coreModules[modId];
    const cost = 2;
    if ((P.heroShardsA2 || 0) < cost) { rigToast = 'Need ' + cost + ' shards to upgrade!'; renderCoreRig(); return false; }
    P.heroShardsA2 -= cost;
    st.lv += 1;
    st.tier = Math.min(4, 1 + Math.floor((st.lv - 1) / 3));
    saveP();
    const def = CORE_MODULES.find((x) => x.id === modId);
    rigToast = 'Upgraded ' + (def ? def.name : modId) + ' to Lv.' + st.lv + ' (T' + st.tier + ')!';
    renderCoreRig();
    return true;
  }

  function quickMergeChips() {
    const P = ensureCoreState();
    if (!P || !Array.isArray(P.coreChips)) return 0;
    let merges = 0;
    for (let tier = 1; tier <= 2; tier++) {
      while (true) {
        const idx = [];
        for (let i = 0; i < P.coreChips.length; i++) if ((P.coreChips[i].tier || 1) === tier) idx.push(i);
        if (idx.length < 3) break;
        const picked = idx.slice(0, 3).sort((a, b) => b - a);
        const kind = P.coreChips[picked[0]].kind || 'dmg';
        for (const k of picked) P.coreChips.splice(k, 1);
        const nt = tier + 1;
        P.coreChips.push({
          id: 'ch_m_' + Date.now() + '_' + merges,
          kind,
          tier: nt,
          name: nt === 3 ? 'Nova Core Chip' : (kind === 'cd' ? 'Quantum Sync Chip' : 'Hyper Plasma Chip'),
        });
        merges++;
      }
    }
    if (merges > 0) {
      saveP();
      rigToast = '\u26A1 Quick Merged ' + merges + 'x into higher-tier Chip' + (merges > 1 ? 's' : '') + '!';
    } else {
      rigToast = 'Need 3 chips of the same tier (Common or Epic) to merge.';
    }
    renderCoreRig();
    return merges;
  }

  function drawArmillaryMini(canvas) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height, cx = W / 2, cy = H / 2, R = 36;
    ctx.clearRect(0, 0, W, H);
    const bg = ctx.createRadialGradient(cx, cy, 4, cx, cy, W * 0.55);
    bg.addColorStop(0, '#1e3a6e'); bg.addColorStop(0.65, '#0b1530'); bg.addColorStop(1, '#060a18');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    // Golden armillary rings
    ctx.save(); ctx.translate(cx, cy);
    for (const [rx, ry, ang, col] of [[R * 1.55, R * 0.48, 0.35, '#facc15'], [R * 1.45, R * 0.52, -0.52, '#fbbf24'], [R * 1.25, R * 0.38, 1.15, '#38bdf8']]) {
      ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.globalAlpha = 0.85;
      ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, ang, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore(); ctx.globalAlpha = 1;
    const sg = ctx.createRadialGradient(cx - 10, cy - 10, 4, cx, cy, R);
    sg.addColorStop(0, '#7dd3fc'); sg.addColorStop(0.5, '#1d4ed8'); sg.addColorStop(1, '#0b1538');
    ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
  }

  function renderCoreRig() {
    const P = ensureCoreState();
    const el = ensureOverlayEl('coreRigA4');
    el.hidden = false;
    const pwr = computeCorePower();
    const shards = (P && P.heroShardsA2) || 0;
    const bon = coreRigBonuses();
    const modsHtml = CORE_MODULES.map((m) => {
      const st = (P.coreModules && P.coreModules[m.id]) || { lv: 1, tier: 1 };
      return '<button class="rigModCardA4" data-rig-up="' + m.id + '">' +
        '<div class="rigModTopA4"><span>' + m.icon + '</span><span class="rigTierA4">T' + st.tier + '</span></div>' +
        '<div class="rigModNameA4" title="' + escHtml(m.name) + '">' + escHtml(m.name) + '</div>' +
        '<div class="rigModLvA4">Lv.' + st.lv + ' · \u{1F48E} 2</div>' +
      '</button>';
    }).join('');

    const chips = (P.coreChips || []).slice().sort((a, b) => (b.tier || 1) - (a.tier || 1));
    const chipsHtml = chips.map((ch) => {
      const t = CHIP_TIERS[ch.tier] || CHIP_TIERS[1];
      return '<div class="rigChipCardA4 ' + t.cls + '">' +
        '<div class="rigChipTierA4" style="color:' + t.color + '">' + t.label + '</div>' +
        '<div class="rigChipNameA4">' + escHtml(ch.name) + '</div>' +
        '<div class="rigChipBonA4">' + t.bonus + '</div>' +
      '</div>';
    }).join('');

    const modListHtml = CORE_MODULES.map((m) => {
      const st = (P.coreModules && P.coreModules[m.id]) || { lv: 1, tier: 1 };
      return '<div class="rigModRowA4"><div><b>' + m.icon + ' ' + escHtml(m.name) + '</b> <span class="rigTierA4">T' + st.tier + ' · Lv.' + st.lv + '</span><div class="muted" style="font-size:11px">' + m.stat + '</div></div>' +
        '<button class="pri" data-rig-up="' + m.id + '" style="flex:0 0 auto;padding:7px 11px;font-size:11px">Upgrade \u{1F48E}2</button></div>';
    }).join('');

    el.innerHTML =
      '<div class="cdShellA4" style="padding-bottom:84px">' +
        '<div class="cdLoadTopA4">' +
          '<button class="ghost" data-bnav="battle">\u2190 Battle</button>' +
          '<h2>\u{1F310} Core Rig</h2>' +
          '<div class="cdShardPillA4">\u{1F48E} ' + shards + '</div>' +
        '</div>' +
        '<div class="rigHeroGridA4">' +
          '<div class="rigCorePaneA4">' +
            '<canvas id="coreRigCanvasA4" width="136" height="136"></canvas>' +
            '<div class="rigPowerPillA4">\u2694 Power ' + pwr.toLocaleString() + '</div>' +
            '<div class="muted" style="font-size:10px;text-align:center">+' + bon.hpBonus + ' HP · +' + Math.round((bon.dmgMul - 1) * 100) + '% DMG · -' + Math.round((1 - bon.cdMul) * 100) + '% CD</div>' +
          '</div>' +
          '<div class="rigModGridA4">' + modsHtml + '</div>' +
        '</div>' +
        (rigToast ? '<div class="rigToastA4">' + escHtml(rigToast) + '</div>' : '') +
        '<div class="rigSubBarA4">' +
          '<button class="rigSubBtnA4' + (rigSubTab === 'chip' ? ' on' : '') + '" data-rig-tab="chip">\u{1F9E9} Chip (' + chips.length + ')</button>' +
          '<button class="rigSubBtnA4' + (rigSubTab === 'module' ? ' on' : '') + '" data-rig-tab="module">\u2699 Module (6)</button>' +
          '<button class="rigMergeBtnA4" data-rig-merge="1">\u26A1 Quick Merge</button>' +
        '</div>' +
        (rigSubTab === 'chip' ? '<div class="rigChipGridA4">' + chipsHtml + '</div>' : '<div class="rigModListA4">' + modListHtml + '</div>') +
      '</div>';
    drawArmillaryMini(document.getElementById('coreRigCanvasA4'));
  }

  // ====== SYSTEM 5: SHARD ARMORY CHESTS, EXPEDITION HUB & 5-TAB BOTTOM NAV ======
  function openArmoryChest(kind) {
    const P = ensureCoreState();
    if (!P) return null;
    const isOmega = kind === 'omega';
    let paidBy = '';
    if (!isOmega && (P.coreStudyKeys || 0) >= 1) {
      P.coreStudyKeys -= 1; paidBy = '1 Study Key';
    } else {
      const cost = isOmega ? 8 : 3;
      if ((P.heroShardsA2 || 0) < cost) {
        armoryToast = 'Need ' + cost + ' shards' + (!isOmega ? ' or 1 Study Key' : '') + '!';
        renderArmory();
        return null;
      }
      P.heroShardsA2 -= cost; paidBy = cost + ' shards';
    }

    P.corePity[kind] = Math.max(0, (P.corePity[kind] || 5) - 1);
    const hitPity = P.corePity[kind] === 0;
    if (hitPity) P.corePity[kind] = 5;

    // Grant unowned card OR high-tier chip (zero real-money IAPs)
    const unownedSuper = [];
    const unownedAny = [];
    for (const w of WEAPONS) {
      for (const c of CARDS[w.id]) {
        if (!P.coreCardsOwned[c.id]) {
          unownedAny.push(c);
          if (c.kind === 'super') unownedSuper.push(c);
        }
      }
    }
    let rewardTxt = '';
    if (isOmega && unownedSuper.length) {
      const c = unownedSuper[0];
      P.coreCardsOwned[c.id] = true;
      rewardTxt = '\u2605 Super Card Unlocked: ' + c.name + '!';
    } else if (!isOmega && hitPity && unownedAny.length) {
      const c = unownedAny[0];
      P.coreCardsOwned[c.id] = true;
      rewardTxt = '\u{1F0CF} Card Unlocked: ' + c.name + '!';
    } else {
      const tier = isOmega ? (Math.random() < 0.45 ? 3 : 2) : (hitPity || Math.random() < 0.4 ? 2 : 1);
      const chipKind = Math.random() < 0.4 ? 'cd' : 'dmg';
      const chip = {
        id: 'ch_a_' + Date.now() + '_' + Math.floor(Math.random() * 999),
        kind: chipKind,
        tier,
        name: tier === 3 ? 'Nova Core Chip' : (tier === 2 ? (chipKind === 'cd' ? 'Quantum Sync Chip' : 'Hyper Plasma Chip') : 'Plasma Amp Chip'),
      };
      P.coreChips.push(chip);
      rewardTxt = (CHIP_TIERS[tier].label) + ' Chip: ' + chip.name + '!';
    }
    saveP();
    armoryToast = 'Opened ' + (isOmega ? 'Omega' : 'Nova') + ' Chest (' + paidBy + ') \u2192 ' + rewardTxt;
    renderArmory();
    return rewardTxt;
  }

  function renderArmory() {
    const P = ensureCoreState();
    const el = ensureOverlayEl('coreArmoryA4');
    el.hidden = false;
    const shards = (P && P.heroShardsA2) || 0;
    const keys = (P && P.coreStudyKeys) || 0;
    const novaPity = (P && P.corePity && P.corePity.nova) || 5;
    const omegaPity = (P && P.corePity && P.corePity.omega) || 5;
    el.innerHTML =
      '<div class="cdShellA4" style="padding-bottom:84px">' +
        '<div class="cdLoadTopA4">' +
          '<button class="ghost" data-bnav="battle">\u2190 Battle</button>' +
          '<h2>\u{1F3EA} Shard Armory</h2>' +
          '<div class="cdShardPillA4">\u{1F48E} ' + shards + ' · \u{1F511} ' + keys + '</div>' +
        '</div>' +
        '<div class="muted" style="font-size:12px;margin-bottom:10px">100% ad-free & zero IAPs. Earn Shards & Study Keys from battles and Study Questions.</div>' +
        (armoryToast ? '<div class="rigToastA4">' + escHtml(armoryToast) + '</div>' : '') +
        '<div class="armChestCardA4 nova">' +
          '<div class="armChestHeadA4"><div><div class="armChestTitleA4">\u{1F4E6} Nova Chest</div><div class="muted" style="font-size:11px">Guaranteed Rare Chip or Weapon Card</div></div><span class="armPityA4">' + novaPity + ' more for Rare</span></div>' +
          '<div class="armChestFootA4"><span class="muted" style="font-size:11px">Cost: 1 \u{1F511} Study Key or 3 \u{1F48E} Shards</span><button class="pri" data-arm-open="nova" style="flex:0 0 auto;padding:8px 14px">' + (keys > 0 ? 'Open (\u{1F511} 1 Key)' : 'Open (\u{1F48E} 3)') + '</button></div>' +
        '</div>' +
        '<div class="armChestCardA4 omega">' +
          '<div class="armChestHeadA4"><div><div class="armChestTitleA4">\u{1F49C} Omega Chest</div><div class="muted" style="font-size:11px">Guaranteed Epic/Super Card or High-Tier Chip</div></div><span class="armPityA4">' + omegaPity + ' more for Legend</span></div>' +
          '<div class="armChestFootA4"><span class="muted" style="font-size:11px">Cost: 8 \u{1F48E} Shards</span><button class="cdBtn4dA4" data-arm-open="omega" style="flex:0 0 auto;padding:8px 14px;border-radius:10px;border:none;color:#fff;font-weight:800;cursor:pointer">Open (\u{1F48E} 8)</button></div>' +
        '</div>' +
        '<div class="armChestCardA4" style="border-color:#2c4276">' +
          '<div class="armChestHeadA4"><div><div class="armChestTitleA4">\u{1F4DA} Earn Free Study Key</div><div class="muted" style="font-size:11px">Answer 1 study question to mint +1 \u{1F511} Study Key</div></div></div>' +
          '<div class="armChestFootA4"><span class="muted" style="font-size:11px">Replaces ad-chest rolls</span><button class="cdStudyBtnA4" data-arm-key="1" style="flex:0 0 auto;padding:8px 14px">\u{1F4DA} Study for Key</button></div>' +
        '</div>' +
      '</div>';
  }

  function renderExpedition() {
    const P = ensureCoreState();
    const el = ensureOverlayEl('coreExpeditionA4');
    el.hidden = false;
    const st3 = (P && P.coreStage && P.coreStage['3d']) || 1;
    const st4 = (P && P.coreStage && P.coreStage['4d']) || 1;
    el.innerHTML =
      '<div class="cdShellA4" style="padding-bottom:84px">' +
        '<div class="cdLoadTopA4">' +
          '<button class="ghost" data-bnav="battle">\u2190 Battle</button>' +
          '<h2>\u{1F480} Expedition</h2>' +
          '<div class="cdShardPillA4">\u2694 ' + computeCorePower().toLocaleString() + '</div>' +
        '</div>' +
        '<div class="expGridA4">' +
          '<div class="expCardA4 boss"><div class="expBadgeA4">MEGA-BOSS · x10 HP</div><h3>\u{1F480} Boss Challenge: The Penitent</h3><p class="muted">Rootkit Dreadnought with 3 Boss Affixes (Rad Resist, Speed Surge, Shield Pulse). High shard drop.</p><button class="pri" data-exp-go="boss">\u2694 Fight The Penitent</button></div>' +
          '<div class="expCardA4 orb"><div class="expBadgeA4">3D ORBITAL · STAGE ' + st3 + '</div><h3>\u{1F30D} 3D Orbital Endless</h3><p class="muted">360\u00B0 radial defense around your Armillary Space Core with 5 orbital weapons & roguelike Level-Up drafts.</p><button class="cdBtn3dA4" data-exp-go="3d" style="width:100%;padding:10px;border-radius:10px;border:none;color:#fff;font-weight:800;cursor:pointer">\u{1F30D} Launch 3D Orbital</button></div>' +
          '<div class="expCardA4 tess"><div class="expBadgeA4">4D TESSERACT · STAGE ' + st4 + '</div><h3>\u{1F537} 4D Tesseract Rift</h3><p class="muted">Defend a rotating 4D Hypercube against W-shifting rift swarms with Refracting Lasers & Chain Lightning.</p><button class="cdBtn4dA4" data-exp-go="4d" style="width:100%;padding:10px;border-radius:10px;border:none;color:#fff;font-weight:800;cursor:pointer">\u{1F537} Enter 4D Rift</button></div>' +
          '<div class="expRow2A4">' +
            '<div class="expCardA4"><h3>\u26A1 Study Blitz</h3><p class="muted">Rapid-fire CompTIA, ASL, Python & AI drills.</p><button data-exp-go="blitz" style="width:100%;padding:9px;border-radius:10px">Start Blitz</button></div>' +
            '<div class="expCardA4"><h3>\u{1F9E9} Daily Puzzle</h3><p class="muted">Tactical defense puzzle for bonus XP.</p><button data-exp-go="puzzle" style="width:100%;padding:9px;border-radius:10px">Open Puzzle</button></div>' +
          '</div>' +
        '</div>' +
      '</div>';
  }

  function closeAllTabOverlays() {
    for (const id of ['coreRigA4', 'coreArmoryA4', 'coreExpeditionA4', 'coreLoadoutOverlayA4']) {
      const el = document.getElementById(id);
      if (el) el.hidden = true;
    }
  }

  function switchBottomTab(tab) {
    activeBottomTab = tab;
    closeAllTabOverlays();
    if (tab === 'armory') renderArmory();
    else if (tab === 'core') renderCoreRig();
    else if (tab === 'loadout') openLoadoutModal(false);
    else if (tab === 'expedition') renderExpedition();
    else {
      if (window.__TD && __TD.screen) __TD.screen('home');
    }
    syncBottomNav();
  }

  function ensureBottomNav() {
    let nav = document.getElementById('bottomNavA4');
    if (!nav) {
      nav = document.createElement('nav');
      nav.id = 'bottomNavA4';
      nav.className = 'bottomNavA4';
      nav.innerHTML =
        '<button data-bnav="armory"><span>\u{1F3EA}</span><small>Armory</small></button>' +
        '<button data-bnav="core"><span>\u{1F310}</span><small>Core</small></button>' +
        '<button data-bnav="battle" class="on"><span>\u{1F680}</span><small>Battle</small></button>' +
        '<button data-bnav="loadout"><span>\u{1F0CF}</span><small>Loadout</small></button>' +
        '<button data-bnav="expedition"><span>\u{1F480}</span><small>Expedition</small></button>';
      document.body.appendChild(nav);
    }
    return nav;
  }

  function ensureLauncherThemeBtn() {
    const row = document.querySelector('#coreDefenseCardA4 .coreBtnsA4');
    if (row && !row.querySelector('[data-core-theme]')) {
      const b = document.createElement('button');
      b.setAttribute('data-core-theme', '1');
      b.textContent = coreTheme() === 'cyber' ? '\u{1F4BB} Cyberspace' : '\u{1F30C} Space';
      b.style.cssText = 'flex:1 1 100%;padding:7px;border-radius:10px;font-weight:800;font-size:12px';
      row.appendChild(b);
    }
  }
  function syncBottomNav(scrName) {
    ensureLauncherThemeBtn();
    const nav = ensureBottomNav();
    const modal = document.getElementById('modal');
    const modalOpen = modal && !modal.hidden;
    const live2d = scrName === 'play' || (document.getElementById('screen') && document.getElementById('screen').hidden && !CD && activeBottomTab === 'battle');
    const hide = Boolean(CD || modalOpen || live2d);
    nav.hidden = hide;
    if (!hide) {
      nav.querySelectorAll('button[data-bnav]').forEach((b) => b.classList.toggle('on', b.dataset.bnav === activeBottomTab));
    }
  }

  // ====== SYSTEM 1: IN-RUN ROGUELIKE LEVEL-UP DRAFT ======
  const DRAFT_POOL = [
    { id: 'd_refract',  wid: 'laser',   name: 'Refract Laser',    tag: 'CHAIN', desc: 'Lasers refract off first hit to strike 2 extra targets (+20% DMG)' },
    { id: 'd_chain',    wid: 'beam',    name: 'Chain Lightning',  tag: 'CHAIN', desc: 'Beams & hits arc jagged electric lightning across 4 nearby enemies' },
    { id: 'd_enh_mis',  wid: 'missile', name: 'Enhanced Missile', tag: 'UPGRADE', desc: '+1 Missile & +22% all weapon DMG' },
    { id: 'd_volley',   wid: 'missile', name: 'Missile Volley',   tag: 'CHAIN', desc: '+2 Missiles & -12% weapon cooldowns' },
    { id: 'd_ionic',    wid: 'beam',    name: 'Ionic Flux',       tag: 'UPGRADE', desc: '-15% all weapon cooldowns & +10% DMG' },
    { id: 'd_grav',     wid: 'field',   name: 'Gravity Pull',     tag: 'CHAIN', desc: 'Force Field pulls enemies inward & +18% DMG' },
    { id: 'd_wres',     wid: 'rad',     name: 'W-Resonance',      tag: 'CHAIN', desc: 'Rad Zone +25% DMG & +15 Core HP restore' },
    { id: 'd_twin_las', wid: 'laser',   name: 'Prism Split',      tag: 'UPGRADE', desc: '+1 Laser beam & Refract Laser enabled' },
    { id: 'd_aegis',    wid: 'field',   name: 'Aegis Overcharge', tag: 'UPGRADE', desc: 'Restore +25 Core HP & +15% all DMG' },
    { id: 'd_atomic',   wid: 'rad',     name: 'Atomic Surge',     tag: 'UPGRADE', desc: '+25% DMG & -10% cooldowns' },
  ];

  function rollDraftCards() {
    const pool = DRAFT_POOL.slice();
    for (let i = pool.length - 1; i > 0; i--) {
      const j = (Math.random() * (i + 1)) | 0;
      const tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp;
    }
    return pool.slice(0, 4);
  }

  function applyDraftCard(card) {
    if (!CD || !card) return;
    const m = CD.draftMods;
    if (card.wid && m.weaponStars[card.wid] !== undefined) m.weaponStars[card.wid] = Math.min(5, m.weaponStars[card.wid] + 1);
    if (card.id === 'd_refract') { m.refract = true; m.dmgMul *= 1.2; }
    else if (card.id === 'd_chain') { m.chainLightning += 1; }
    else if (card.id === 'd_enh_mis') { m.extraMissiles += 1; m.dmgMul *= 1.22; }
    else if (card.id === 'd_volley') { m.extraMissiles += 2; m.cdMul *= 0.88; }
    else if (card.id === 'd_ionic') { m.cdMul *= 0.85; m.dmgMul *= 1.1; }
    else if (card.id === 'd_grav') { m.gravityPull = true; m.dmgMul *= 1.18; }
    else if (card.id === 'd_wres') { m.wResonance = true; m.dmgMul *= 1.25; CD.hp = Math.min(CD.maxHp, CD.hp + 15); }
    else if (card.id === 'd_twin_las') { m.extraLasers += 1; m.refract = true; }
    else if (card.id === 'd_aegis') { CD.hp = Math.min(CD.maxHp, CD.hp + 25); m.dmgMul *= 1.15; }
    else if (card.id === 'd_atomic') { m.dmgMul *= 1.25; m.cdMul *= 0.9; }
  }

  function syncLvPill() {
    const b = document.getElementById('cdLvPillA5');
    if (!b || !CD) return;
    const n = CD.pendingLevelUps || 0;
    b.hidden = !(n > 0 && !CD.done);
    b.textContent = '\u2B06 Lv UP' + (n > 1 ? ' (' + n + ')' : '');
  }
  function openPendingLevelUp() {
    if (!CD || CD.done || !(CD.pendingLevelUps > 0)) return;
    CD.pendingLevelUps -= 1;
    CD.draft = null;
    openLevelUpDraft('');
  }
  function finishDraftA5() {
    CD.draft = null;
    const m = document.getElementById('cdModalA4');
    if (m) { m.hidden = true; m.classList.remove('peekA5'); }
    if (CD.pendingLevelUps > 0) { openPendingLevelUp(); return; }
    CD.paused = false;
    syncLvPill();
  }

  function openLevelUpDraft(rerolledMsg) {
    if (!CD || CD.done) return;
    CD.paused = true;
    if (!CD.draft || !CD.draft.cards.length) {
      CD.draft = { cards: rollDraftCards(), picks: [], maxPicks: 2, msg: rerolledMsg || '' };
    } else if (rerolledMsg) {
      CD.draft.msg = rerolledMsg;
    }
    renderLevelUpDraft();
  }

  function renderLevelUpDraft() {
    if (!CD || !CD.draft) return;
    const m = document.getElementById('cdModalA4');
    if (!m) return;
    m.hidden = false;
    const d = CD.draft;
    const strip = WEAPONS.map((w) => {
      const st = CD.draftMods.weaponStars[w.id] || 1;
      return '<div class="cdLvWepA4"><span>' + w.icon + '</span><small>' + '\u2605'.repeat(st) + '</small></div>';
    }).join('');
    const cardsHtml = d.cards.map((c, idx) => {
      const sel = d.picks.includes(idx);
      const w = WEAPONS.find((x) => x.id === c.wid) || WEAPONS[0];
      return '<button class="cdDraftCardA4' + (sel ? ' sel' : '') + (c.tag === 'CHAIN' ? ' chain' : '') + '" data-cd-dpick="' + idx + '">' +
        '<div class="cdDraftHeadA4"><span>' + w.icon + ' ' + escHtml(c.name) + '</span><span class="cdDraftTagA4">' + c.tag + '</span></div>' +
        '<div class="cdDraftDescA4">' + escHtml(c.desc) + '</div>' +
      '</button>';
    }).join('');
    m.innerHTML =
      '<div class="cdModalCardA4 cdLevelUpCardA4" id="cdLevelUpA4">' +
        '<div class="cdLvBannerA4">\u2B06 LEVEL UP · Lv.' + CD.runLevel + '</div>' +
        '<div class="cdLvStripA4">' + strip + '</div>' +
        '<div class="muted" style="font-size:11px;margin:4px 0 8px">Pick up to ' + d.maxPicks + ' tactical upgrades' + (d.msg ? ' · <b style="color:#67e8f9">' + escHtml(d.msg) + '</b>' : '') + '</div>' +
        '<div class="cdDraftGridA4">' + cardsHtml + '</div>' +
        '<div class="btns" style="margin-top:10px">' +
          '<button class="cdStudyBtnA4" data-cd-drefresh="1">\u{1F4DA} Study Refresh</button>' +
          '<button class="pri" data-cd-dclaim="1"' + (d.picks.length ? '' : ' disabled') + '>Claim (' + d.picks.length + '/' + d.maxPicks + ')</button>' +
        '</div>' +
        '<div class="cdPeekRowA5" style="display:flex;justify-content:center;gap:8px;margin-top:8px"><button class="cdPeekBtnA5" data-cd-peek="1">\u{1F441} Peek</button><button class="ghost" data-cd-dskip="1" style="font-size:11px;padding:6px 12px">Skip</button></div>' +
      '</div>';
  }

  // ====== 3D ORBITAL & 4D TESSERACT CORE DEFENSE ENGINE ======
  const TESS_VERTS = [];
  for (let i = 0; i < 16; i++) TESS_VERTS.push([i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1, i & 8 ? 1 : -1]);
  const TESS_EDGES = [];
  for (let i = 0; i < 16; i++) {
    for (let b = 0; b < 4; b++) {
      const j = i ^ (1 << b);
      if (i < j) TESS_EDGES.push([i, j, b]);
    }
  }

  function fmtNum(n) {
    n = Math.round(n || 0);
    if (n >= 1000000) return (n / 1000000).toFixed(1) + 'M';
    if (n >= 1000) return (n / 1000).toFixed(1) + 'K';
    return String(n);
  }

  function coreModeNote(mMode, bossChallenge) {
    if (bossChallenge) return 'Mega-Boss: The Penitent';
    if (coreTheme() === 'cyber') return mMode === '4d' ? '4D Cyber Rift' : 'Cyberspace Mainframe';
    return mMode === '4d' ? '4D Hypercube · W-Shift' : '3D Armillary Core';
  }
  function startCoreDefense(mode, stageNum, opts) {
    const P = ensureCoreState();
    closeAllTabOverlays();
    const mMode = mode === '4d' ? '4d' : '3d';
    const stage = stageNum || (P && P.coreStage && P.coreStage[mMode]) || 1;
    const bossChallenge = Boolean(opts && opts.bossChallenge);
    const rig = coreRigBonuses();
    const el = ensureOverlayEl('coreOverlayA4');
    el.hidden = false;
    el.innerHTML =
      '<div class="cdArenaA4">' +
        '<div class="cdHudTopA4">' +
          '<div class="cdHpWrapA4"><div class="cdHpFillA4" id="cdHpFill"></div><span id="cdHpTxt">HP 100/100</span></div>' +
          '<div class="cdStageTagA4">' + (bossChallenge ? 'BOSS' : (mMode === '4d' ? '4D' : '3D')) + ' S' + stage + '</div>' +
          '<div class="cdXpWrapA4"><span id="cdLvTxt">Lv.1</span><div class="cdXpBarA4"><div id="cdXpFill"></div></div></div>' +
          '<button class="cdMiniBtnA4 cdThemeBtnA4" id="cdThemeBtn" data-cd-theme="1">' + (coreTheme() === 'cyber' ? '\u{1F4BB}' : '\u{1F30C}') + '</button>' +
          '<button class="cdMiniBtnA4" id="cdSpeedBtn" data-cd-speed="1">1x</button>' +
          '<button class="cdMiniBtnA4 cdExitBtnA4" id="cdPauseBtn" data-cd-pause="1">\u275A\u275A</button>' +
          '<button class="cdLvPillA5" id="cdLvPillA5" data-cd-lvup="1" hidden>\u2B06 Lv UP</button>' +
        '</div>' +
        '<div class="cdHudSubA4">' +
          '<span id="cdTimerTxt">00:00</span>' +
          '<span id="cdKillsTxt">\u2620 0 / 35</span>' +
          '<span id="cdModeNote">' + coreModeNote(mMode, bossChallenge) + '</span>' +
        '</div>' +
        '<div id="cdBossBarA4" class="cdBossBarA4" hidden></div>' +
        '<canvas id="cdCanvasA4"></canvas>' +
        '<div class="cdRightBtnsA4">' +
          '<button class="cdPillBtnA4 on" id="cdAutoBtn" data-cd-auto="1">AUTO</button>' +
          '<button class="cdPillBtnA4 full" id="cdFullBtn" data-cd-full="1">FULL 0%</button>' +
        '</div>' +
        '<div class="cdSockTrayA4" id="cdSockTrayA4">' + socketTrayHtml() + '</div>' +
        '<div class="cdWepBarA4">' +
          WEAPONS.map((w) =>
            '<button class="cdWepTileA4" data-cd-fire="' + w.id + '" style="border-color:' + w.color + '">' +
              '<div class="cdWepCdA4" data-cd-bar="' + w.id + '"></div>' +
              '<span class="cdWepIcoA4">' + w.icon + '</span>' +
              '<span class="cdWepNmA4">' + w.name + '</span>' +
            '</button>'
          ).join('') +
        '</div>' +
        '<div id="cdModalA4" class="cdModalA4" hidden></div>' +
      '</div>';

    const canvas = document.getElementById('cdCanvasA4');
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const arenaEl = canvas.parentElement;
    const W = Math.max(300, Math.round(canvas.clientWidth || (arenaEl && arenaEl.clientWidth) || window.innerWidth));
    const H = Math.max(300, Math.round(canvas.clientHeight || (window.innerHeight - 190)));
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    canvas.style.width = '100%';
    canvas.addEventListener('pointerdown', onCoreCanvasTap);

    const stars = [];
    for (let i = 0; i < 95; i++) stars.push({ x: Math.random() * W, y: Math.random() * H, r: 0.6 + Math.random() * 1.6, sp: 6 + Math.random() * 20, a: 0.35 + Math.random() * 0.65, hue: i % 5 === 0 ? '#7dd3fc' : (i % 7 === 0 ? '#e879f9' : '#ffffff') });

    const maxHp = 100 + rig.hpBonus;
    CD = {
      mode: mMode, stage, bossChallenge, canvas, ctx: canvas.getContext('2d'), W, H, dpr,
      cx: W / 2, cy: H * 0.50, coreR: mMode === '4d' ? 38 : 40,
      hp: maxHp, maxHp, t: 0, kills: 0, targetKills: bossChallenge ? 16 : (40 + stage * 8),
      speed: 1, auto: true, paused: false, done: false, fullCharge: 25,
      rot: 0, wPhase: 0, wPulse: 0, spawnT: 0.4,
      bossSpawned: false, bossKilled: false, megaBoss: null,
      runXp: 0, runXpNeed: xpNeedForLevel(1), runLevel: 1, draft: null, pendingLevelUps: 0,
      draftMods: { dmgMul: 1, cdMul: 1, extraMissiles: 0, extraLasers: 0, refract: true, chainLightning: 1, gravityPull: false, wResonance: false, weaponStars: { missile: 1, beam: 1, field: 1, laser: 1, rad: 1 } },
      weaponDmg: { missile: 0, beam: 0, field: 0, laser: 0, rad: 0, lightning: 0, server: 0 },
      theme: coreTheme(), bw: 60, buildKind: 'computer', sockets: makeSockets(), bolts: [], serverLinks: 0,
      rewards: null, doubled: false,
      cd: { missile: 0.2, beam: 0.6, field: 1.0, laser: 0.4, rad: 1.2 },
      fired: { missile: 0, beam: 0, field: 0, laser: 0, rad: 0 },
      enemies: [], missiles: [], beams: [], fields: [], lasers: [], rads: [], lightnings: [], pops: [], parts: [], stars,
    };

    for (let i = 0; i < 4; i++) spawnCoreEnemy((i / 4) * Math.PI * 2 + 0.4);
    if (bossChallenge) spawnMegaBoss();
    syncBottomNav();
    try { history.pushState({ tdCoreA4: 1 }, ''); } catch (e) {}

    if (cdRaf) cancelAnimationFrame(cdRaf);
    let last = performance.now();
    const tick = (now) => {
      if (!CD) return;
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (!CD.paused && !CD.done) stepCore(dt * CD.speed);
      renderCore();
      cdRaf = requestAnimationFrame(tick);
    };
    cdRaf = requestAnimationFrame(tick);
  }

  function spawnCoreEnemy(angle, kind) {
    if (!CD) return;
    const a = angle !== undefined ? angle : Math.random() * Math.PI * 2;
    const dist = Math.max(CD.W, CD.H) * 0.54;
    const isElite = kind === 'cruiser';
    const hpBase = isElite ? (140 + CD.stage * 30) : (64 + CD.stage * 14);
    CD.enemies.push({
      x: CD.cx + Math.cos(a) * dist, y: CD.cy + Math.sin(a) * dist,
      angle: a + Math.PI, kind: kind || 'scout', boss: false, mega: false, elite: isElite,
      hp: hpBase, maxHp: hpBase,
      spd: isElite ? 26 : 38 + Math.random() * 9,
      r: isElite ? 13 : 8.5,
      w: CD.mode === '4d' ? (Math.random() * 2 - 1) : 0,
      wDir: Math.random() < 0.5 ? 1 : -1,
      slowT: 0, vulnT: 0, irradT: 0, hitT: 0,
    });
  }

  function spawnMegaBoss() {
    if (!CD || CD.bossSpawned) return null;
    CD.bossSpawned = true;
    const names = ['The Penitent', 'Rootkit Dreadnought', 'Null-Pointer Leviathan', 'Hyper-Rift Sovereign'];
    const name = CD.bossChallenge ? 'The Penitent' : names[(CD.stage - 1) % names.length];
    const barHp = 220 + CD.stage * 80;
    const totalHp = barHp * 10;
    const boss = {
      x: CD.cx, y: 110, targetY: 110,
      angle: Math.PI / 2, kind: 'megaboss', boss: true, mega: true, elite: true,
      name, bars: 10, barHp, hp: totalHp, maxHp: totalHp,
      affixes: [
        { icon: '\u2622', label: 'Rad Resist' },
        { icon: '\u26A1', label: 'Speed Surge' },
        { icon: '\u{1F6E1}', label: 'Shield Pulse' },
      ],
      spd: 26, r: 34, w: 0, wDir: 1,
      slowT: 0, vulnT: 0, irradT: 0, hitT: 0, shootT: 2.2,
    };
    CD.enemies.push(boss);
    CD.megaBoss = boss;
    if (CD.theme === 'cyber' && !CD.bossChallenge) boss.name = 'Rootkit Boss';
    return boss;
  }

  function addPop(x, y, text, color) {
    if (!CD || CD.pops.length > 40) return;
    const estHalf = Math.min(84, String(text || '').length * 4.1 + 8);
    const cx = Math.max(estHalf + 8, Math.min(CD.W - estHalf - 8, x));
    let py = y;
    for (const o of CD.pops) if (Math.abs(o.x - cx) < 48 && Math.abs(o.y - py) < 14) py -= 15;
    CD.pops.push({ x: cx, y: Math.max(24, Math.min(CD.H - 24, py)), text: String(text), color, t: 0.75, max: 0.75 });
  }

  function burstCore(x, y, color, n) {
    if (!CD) return;
    for (let i = 0; i < (n || 8); i++) {
      if (CD.parts.length > 140) break;
      const a = Math.random() * Math.PI * 2, sp = 35 + Math.random() * 95;
      CD.parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, color, r: 1.5 + Math.random() * 2.5, t: 0.35 + Math.random() * 0.25, max: 0.55 });
    }
  }

  function spawnChainLightning(sourceEnemy, dmg, maxJumps) {
    if (!CD || !sourceEnemy) return;
    const visited = new Set([sourceEnemy]);
    const pts = [{ x: sourceEnemy.x, y: sourceEnemy.y }];
    let cur = sourceEnemy;
    const jumps = maxJumps || 4;
    for (let j = 0; j < jumps; j++) {
      let best = null, bestD = 165;
      for (const e of CD.enemies) {
        if (e.hp <= 0 || visited.has(e)) continue;
        const d = Math.hypot(e.x - cur.x, e.y - cur.y);
        if (d < bestD) { bestD = d; best = e; }
      }
      if (!best) break;
      visited.add(best);
      pts.push({ x: best.x, y: best.y });
      damageCoreEnemy(best, dmg, '', '#38bdf8', 'lightning');
      cur = best;
    }
    if (pts.length > 1) {
      CD.lightnings.push({ pts, t: 0.34, max: 0.34 });
    }
  }

  function damageCoreEnemy(e, dmg, tag, color, srcWid) {
    if (!e || e.hp <= 0) return;
    let mul = e.vulnT > 0 ? 1.4 : 1;
    if (e.mega && srcWid === 'rad') mul *= 0.8; // Boss Affix: Rad Resist
    const dealt = Math.max(1, Math.round(dmg * mul));
    e.hp -= dealt; e.hitT = 0.12;
    if (srcWid && CD.weaponDmg[srcWid] !== undefined) CD.weaponDmg[srcWid] += dealt;
    addPop(e.x, e.y - e.r - 4, tag ? (dealt + ' ' + tag) : String(dealt), color || '#ffffff');
    if (e.hp <= 0) {
      CD.kills++;
      CD.fullCharge = Math.min(100, CD.fullCharge + (e.boss ? 45 : e.elite ? 12 : 6));
      CD.bw = Math.min(999, (CD.bw || 0) + (e.boss ? 30 : e.elite ? 8 : 4));
      CD.runXp += (e.boss ? 24 : e.elite ? 7 : 4);
      burstCore(e.x, e.y, e.boss ? '#facc15' : '#38bdf8', e.boss ? 28 : 9);
      if (e.boss) { CD.bossKilled = true; CD.megaBoss = null; }
      while (CD.runXp >= CD.runXpNeed && !CD.done) {
        CD.runXp -= CD.runXpNeed;
        CD.runLevel += 1;
        CD.runXpNeed = xpNeedForLevel(CD.runLevel);
        // v5.0.0-alpha.5: never interrupt combat; queue the level-up behind the Lv UP pill
        CD.pendingLevelUps = (CD.pendingLevelUps || 0) + 1;
      }
      syncLvPill();
    }
  }

  function fireCoreWeapon(wid) {
    if (!CD || CD.done || !CD.enemies.length) return false;
    const st = weaponStats(wid);
    CD.cd[wid] = st.cd;
    CD.fired[wid] = (CD.fired[wid] || 0) + 1;
    const sorted = CD.enemies.filter((e) => e.hp > 0).sort((a, b) => Math.hypot(a.x - CD.cx, a.y - CD.cy) - Math.hypot(b.x - CD.cx, b.y - CD.cy));
    if (!sorted.length) return false;

    if (wid === 'missile') {
      for (let i = 0; i < st.count; i++) {
        const tgt = sorted[i % sorted.length];
        const ang = (i / Math.max(1, st.count)) * Math.PI * 2 + CD.rot;
        CD.missiles.push({ x: CD.cx + Math.cos(ang) * 20, y: CD.cy + Math.sin(ang) * 20, vx: Math.cos(ang) * 140, vy: Math.sin(ang) * 140, tgt, dmg: st.dmg, radius: st.radius, slow: st.slow, t: 3.2, trail: [] });
      }
    } else if (wid === 'beam') {
      const targets = sorted.slice(0, Math.min(sorted.length, 1 + st.splits));
      CD.beams.push({ targets, dmg: st.dmg, t: st.dur, max: st.dur, tick: 0.05, slow: st.slow, vuln: st.vuln });
      if (CD.draftMods.chainLightning > 0 && targets[0]) {
        spawnChainLightning(targets[0], st.dmg * 0.55, 3 + CD.draftMods.chainLightning);
      }
    } else if (wid === 'field') {
      CD.fields.push({ r: CD.coreR, maxR: st.radius, dmg: st.dmg, t: st.dur, max: st.dur, tick: 0.08, slow: st.slow, pull: st.pull, innerLaser: st.innerLaser, ang: 0 });
      if (st.heal) CD.hp = Math.min(CD.maxHp, CD.hp + st.heal);
    } else if (wid === 'laser') {
      for (let i = 0; i < st.count; i++) {
        const tgt = sorted[i % sorted.length];
        const ang = Math.atan2(tgt.y - CD.cy, tgt.x - CD.cx);
        const segs = [{ x1: CD.cx, y1: CD.cy, x2: tgt.x, y2: tgt.y }];
        // Refracting Laser: bounce at sharp angle to 1-2 secondary enemies!
        const refractOn = CD.draftMods.refract || st.width > 11;
        if (refractOn) {
          const others = sorted.filter((o) => o !== tgt && o.hp > 0).slice(0, 2);
          if (others.length) {
            for (const o of others) {
              segs.push({ x1: tgt.x, y1: tgt.y, x2: o.x, y2: o.y });
              if (st.vuln) o.vulnT = Math.max(o.vulnT, 2.5);
              damageCoreEnemy(o, st.dmg * 0.65, 'Refract', '#67e8f9', 'laser');
            }
          } else {
            const rAng = ang + 0.85;
            segs.push({ x1: tgt.x, y1: tgt.y, x2: tgt.x + Math.cos(rAng) * 140, y2: tgt.y + Math.sin(rAng) * 140 });
          }
        }
        CD.lasers.push({ ang, segs, width: st.width, t: 0.45, max: 0.45 });
        for (const e of sorted) {
          const dx = e.x - CD.cx, dy = e.y - CD.cy;
          const proj = dx * Math.cos(ang) + dy * Math.sin(ang);
          const perp = Math.abs(-dx * Math.sin(ang) + dy * Math.cos(ang));
          if (proj > 0 && perp <= e.r + st.width * 0.7) {
            if (st.vuln) e.vulnT = Math.max(e.vulnT, 3);
            damageCoreEnemy(e, st.dmg, st.vuln ? 'Vulnerable' : '', '#22d3ee', 'laser');
          }
        }
      }
    } else if (wid === 'rad') {
      const tgt = sorted[0];
      CD.rads.push({ x: tgt.x, y: tgt.y, r: st.radius, dmg: st.dmg, t: st.dur, max: st.dur, tick: 0.1, irrad: st.irrad, slow: st.slow });
    }
    return true;
  }

  function triggerFullBurst() {
    if (!CD || CD.done) return;
    CD.fullCharge = 0; CD.wPulse = 1.0;
    for (const w of WEAPONS) { CD.cd[w.id] = 0; fireCoreWeapon(w.id); }
    for (const e of CD.enemies) { if (e.hp > 0) damageCoreEnemy(e, 28 + CD.stage * 8, CD.mode === '4d' ? 'W-Shift' : 'Surge', '#facc15', 'lightning'); }
    if (CD.enemies[0]) spawnChainLightning(CD.enemies[0], 35 + CD.stage * 6, 5);
  }

  function stepCore(dt) {
    if (!CD || CD.done || CD.paused) return;
    CD.t += dt; CD.rot += dt * 0.75; CD.wPhase += dt * 0.85;
    if (CD.wPulse > 0) CD.wPulse = Math.max(0, CD.wPulse - dt * 1.4);
    CD.fullCharge = Math.min(100, CD.fullCharge + dt * 3.5);

    // Spawn waves + Mega-Boss at 65% progress
    CD.spawnT -= dt;
    if (CD.spawnT <= 0 && CD.enemies.length < 28) {
      if (!CD.bossSpawned && CD.kills >= Math.floor(CD.targetKills * 0.65)) spawnMegaBoss();
      else spawnCoreEnemy(undefined, Math.random() < 0.24 ? 'cruiser' : 'scout');
      CD.spawnT = Math.max(0.7, 1.25 - CD.stage * 0.04);
    }

    // Weapon cooldowns & AUTO fire
    for (const w of WEAPONS) {
      if (CD.cd[w.id] > 0) CD.cd[w.id] = Math.max(0, CD.cd[w.id] - dt);
      if (CD.auto && CD.cd[w.id] <= 0 && CD.enemies.length) fireCoreWeapon(w.id);
    }

    // Move enemies & Mega-Boss
    for (const e of CD.enemies) {
      if (e.hp <= 0) continue;
      if (e.hitT > 0) e.hitT -= dt;
      if (e.slowT > 0) e.slowT -= dt;
      if (e.vulnT > 0) e.vulnT -= dt;
      if (e.irradT > 0) {
        e.irradT -= dt;
        const tickD = 10 * dt;
        e.hp -= tickD; CD.weaponDmg.rad += tickD;
        if (e.hp <= 0) { CD.kills++; burstCore(e.x, e.y, '#c084fc', 7); if (e.boss) { CD.bossKilled = true; CD.megaBoss = null; } continue; }
      }
      if (e.mega) {
        // Capital-ship Boss hovers near top & strafes horizontally while firing plasma bursts
        e.x = CD.cx + Math.sin(CD.t * 0.9) * (CD.W * 0.22);
        e.y += (e.targetY - e.y) * Math.min(1, dt * 2);
        e.shootT -= dt;
        if (e.shootT <= 0) {
          e.shootT = 2.6;
          spawnCoreEnemy(-Math.PI / 2 + (Math.random() - 0.5) * 0.9, 'scout');
        }
        continue;
      }
      if (CD.mode === '4d') {
        e.w += e.wDir * dt * 0.55;
        if (e.w > 1) { e.w = 1; e.wDir = -1; } else if (e.w < -1) { e.w = -1; e.wDir = 1; }
      }
      const dx = CD.cx - e.x, dy = CD.cy - e.y, d = Math.hypot(dx, dy) || 1;
      const spd = e.spd * (e.slowT > 0 ? 0.55 : 1) * ((CD.twist === 'overclock' || CD.twist === 'flood') ? 1.25 : 1); // alpha.7 Twisted Rules
      e.x += (dx / d) * spd * dt; e.y += (dy / d) * spd * dt;
      if (d <= CD.coreR + e.r) {
        CD.hp = Math.max(0, CD.hp - (e.elite ? 10 : 5));
        burstCore(e.x, e.y, '#ff5d7a', 10);
        e.hp = 0;
      }
    }

    // Update missiles
    for (let i = CD.missiles.length - 1; i >= 0; i--) {
      const m = CD.missiles[i]; m.t -= dt;
      if (!m.tgt || m.tgt.hp <= 0) m.tgt = CD.enemies.find((e) => e.hp > 0);
      if (m.tgt) {
        const dx = m.tgt.x - m.x, dy = m.tgt.y - m.y, d = Math.hypot(dx, dy) || 1;
        m.vx += (dx / d * 280 - m.vx) * Math.min(1, dt * 6);
        m.vy += (dy / d * 280 - m.vy) * Math.min(1, dt * 6);
        if (d < m.tgt.r + 12) {
          for (const e of CD.enemies) {
            if (e.hp > 0 && Math.hypot(e.x - m.x, e.y - m.y) <= m.radius) {
              if (m.slow) e.slowT = Math.max(e.slowT, 2.2);
              damageCoreEnemy(e, m.dmg, m.slow ? 'Slow' : '', '#fb923c', 'missile');
            }
          }
          burstCore(m.x, m.y, '#fb923c', 8);
          CD.missiles.splice(i, 1); continue;
        }
      }
      m.x += m.vx * dt; m.y += m.vy * dt;
      m.trail.push([m.x, m.y]); if (m.trail.length > 7) m.trail.shift();
      if (m.t <= 0) CD.missiles.splice(i, 1);
    }

    // Update beams
    for (let i = CD.beams.length - 1; i >= 0; i--) {
      const b = CD.beams[i]; b.t -= dt; b.tick -= dt;
      if (b.tick <= 0) {
        b.tick = 0.25;
        for (const e of b.targets) {
          if (e.hp > 0) {
            if (b.slow) e.slowT = Math.max(e.slowT, 1.5);
            if (b.vuln) e.vulnT = Math.max(e.vulnT, 2.5);
            damageCoreEnemy(e, b.dmg * 0.35, b.slow ? 'Slow' : '', '#38bdf8', 'beam');
          }
        }
      }
      if (b.t <= 0) CD.beams.splice(i, 1);
    }

    // Update force fields
    for (let i = CD.fields.length - 1; i >= 0; i--) {
      const f = CD.fields[i]; f.t -= dt; f.tick -= dt; f.ang += dt * 3.8;
      f.r = CD.coreR + (f.maxR - CD.coreR) * Math.min(1, (f.max - f.t) / 0.35);
      if (f.tick <= 0) {
        f.tick = 0.35;
        for (const e of CD.enemies) {
          if (e.hp <= 0 || e.mega) continue;
          const d = Math.hypot(e.x - CD.cx, e.y - CD.cy);
          if (d <= f.r + e.r) {
            if (f.slow) e.slowT = Math.max(e.slowT, 1.8);
            if (f.pull && d > CD.coreR + 28) { e.x += (CD.cx - e.x) * 0.08; e.y += (CD.cy - e.y) * 0.08; }
            damageCoreEnemy(e, f.dmg * 0.4, f.slow ? 'Slow' : '', '#60a5fa', 'field');
          }
        }
      }
      if (f.t <= 0) CD.fields.splice(i, 1);
    }

    // Update lasers & chain lightnings
    for (let i = CD.lasers.length - 1; i >= 0; i--) { CD.lasers[i].t -= dt; if (CD.lasers[i].t <= 0) CD.lasers.splice(i, 1); }
    for (let i = CD.lightnings.length - 1; i >= 0; i--) { CD.lightnings[i].t -= dt; if (CD.lightnings[i].t <= 0) CD.lightnings.splice(i, 1); }

    // Update radiation zones
    for (let i = CD.rads.length - 1; i >= 0; i--) {
      const r = CD.rads[i]; r.t -= dt; r.tick -= dt;
      if (r.tick <= 0) {
        r.tick = 0.45;
        const ramp = 1 + (1 - r.t / r.max) * 0.6;
        for (const e of CD.enemies) {
          if (e.hp > 0 && Math.hypot(e.x - r.x, e.y - r.y) <= r.r + e.r) {
            if (r.irrad) e.irradT = Math.max(e.irradT, 3);
            if (r.slow) e.slowT = Math.max(e.slowT, 1.4);
            damageCoreEnemy(e, r.dmg * 0.45 * ramp, r.irrad ? 'Irradiated' : '', '#c084fc', 'rad');
          }
        }
      }
      if (r.t <= 0) CD.rads.splice(i, 1);
    }

    CD.enemies = CD.enemies.filter((e) => e.hp > 0);
    for (let i = CD.pops.length - 1; i >= 0; i--) { CD.pops[i].t -= dt; CD.pops[i].y -= 24 * dt; if (CD.pops[i].t <= 0) CD.pops.splice(i, 1); }
    for (let i = CD.parts.length - 1; i >= 0; i--) { const p = CD.parts[i]; p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.t <= 0) CD.parts.splice(i, 1); }

    stepSockets(dt);
    if (CD.hp <= 0) finishCoreRun(false);
    else if (CD.bossChallenge ? CD.bossKilled : (CD.kills >= CD.targetKills && (!CD.bossSpawned || CD.bossKilled))) finishCoreRun(true);
  }

  function renderCore() {
    if (!CD) return;
    const { ctx, W, H, dpr, cx, cy, coreR, mode } = CD;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Deep-space nebula background
    const bg = ctx.createRadialGradient(cx, cy, 15, cx, cy, Math.max(W, H) * 0.72);
    if (mode === '4d') { bg.addColorStop(0, '#1e1042'); bg.addColorStop(0.55, '#0c0824'); bg.addColorStop(1, '#050412'); }
    else { bg.addColorStop(0, '#102448'); bg.addColorStop(0.55, '#081126'); bg.addColorStop(1, '#040814'); }
    if (CD.theme === 'cyber') { ctx.fillStyle = '#030a0c'; ctx.fillRect(0, 0, W, H); drawCyberBackdrop(ctx, W, H); }
    else { ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H); }

    // Parallax stars
    for (const s of CD.stars) {
      s.y = (s.y + s.sp * 0.016) % H;
      ctx.globalAlpha = s.a; ctx.fillStyle = s.hue;
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;

    // v5.0.0-alpha.7: distinct arenas
    if (mode === '3d' && window.__a7draw3d) window.__a7draw3d(ctx);
    if (mode === '4d' && window.__a7draw4d) window.__a7draw4d(ctx);

    // Radiation zones
    for (const r of CD.rads) {
      const a = Math.min(1, r.t / 0.6);
      const rg = ctx.createRadialGradient(r.x, r.y, 4, r.x, r.y, r.r);
      rg.addColorStop(0, 'rgba(192,132,252,' + (0.45 * a) + ')');
      rg.addColorStop(0.7, 'rgba(147,51,234,' + (0.24 * a) + ')');
      rg.addColorStop(1, 'rgba(147,51,234,0)');
      ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(216,180,254,' + (0.75 * a) + ')'; ctx.lineWidth = 2; ctx.setLineDash([6, 4]);
      ctx.beginPath(); ctx.arc(r.x, r.y, r.r * 0.92, CD.rot, CD.rot + Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    }

    // Force fields
    for (const f of CD.fields) {
      const a = Math.min(1, f.t / 0.5);
      const fg = ctx.createRadialGradient(cx, cy, coreR * 0.6, cx, cy, f.r);
      fg.addColorStop(0, 'rgba(56,189,248,0.03)');
      fg.addColorStop(0.75, 'rgba(59,130,246,' + (0.22 * a) + ')');
      fg.addColorStop(1, 'rgba(125,211,252,' + (0.58 * a) + ')');
      ctx.fillStyle = fg; ctx.beginPath(); ctx.arc(cx, cy, f.r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(147,197,253,' + (0.9 * a) + ')'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(cx, cy, f.r, 0, Math.PI * 2); ctx.stroke();
      if (f.innerLaser) {
        ctx.strokeStyle = '#67e8f9'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(f.ang) * f.r, cy + Math.sin(f.ang) * f.r); ctx.stroke();
      }
    }

    // Shockwave pulse
    if (CD.wPulse > 0) {
      const pr = (1 - CD.wPulse) * Math.max(W, H) * 0.6;
      ctx.strokeStyle = mode === '4d' ? 'rgba(232,121,249,' + CD.wPulse + ')' : 'rgba(250,204,21,' + CD.wPulse + ')';
      ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(cx, cy, pr, 0, Math.PI * 2); ctx.stroke();
    }

    // Central Core: 3D Armillary Space Sphere OR 4D Hypercube Tesseract
    if (mode === '3d') {
      const halo = ctx.createRadialGradient(cx, cy, coreR * 0.8, cx, cy, coreR * 1.75);
      halo.addColorStop(0, 'rgba(56,189,248,0.45)'); halo.addColorStop(0.6, 'rgba(250,204,21,0.12)'); halo.addColorStop(1, 'rgba(56,189,248,0)');
      ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(cx, cy, coreR * 1.75, 0, Math.PI * 2); ctx.fill();
      // Rotating GOLDEN ARMILLARY RINGS (System 3 upgrade!)
      ctx.save(); ctx.translate(cx, cy);
      ctx.rotate(CD.rot * 0.35);
      ctx.strokeStyle = 'rgba(250,204,21,0.85)'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.ellipse(0, 0, coreR * 1.62, coreR * 0.52, 0.32, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(253,224,71,0.72)'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.ellipse(0, 0, coreR * 1.48, coreR * 0.44, -0.58, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(125,211,252,0.6)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.ellipse(0, 0, coreR * 1.32, coreR * 0.64, 1.15, 0, Math.PI * 2); ctx.stroke();
      // Golden orbital nodes
      for (let k = 0; k < 3; k++) {
        const na = CD.rot * 1.4 + k * 2.1;
        ctx.fillStyle = '#fde047';
        ctx.beginPath(); ctx.arc(Math.cos(na) * coreR * 1.56, Math.sin(na) * coreR * 0.5, 3, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
      // Shaded 3D Planet Core sphere
      const sg = ctx.createRadialGradient(cx - coreR * 0.3, cy - coreR * 0.3, 4, cx, cy, coreR);
      sg.addColorStop(0, '#7dd3fc'); sg.addColorStop(0.45, '#1d4ed8'); sg.addColorStop(1, '#0b1538');
      ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(cx, cy, coreR, 0, Math.PI * 2); ctx.fill();
      ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, coreR, 0, Math.PI * 2); ctx.clip();
      ctx.strokeStyle = 'rgba(186,230,253,0.42)'; ctx.lineWidth = 1.2;
      for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.ellipse(cx, cy + i * 11, coreR, Math.max(2, coreR * 0.25), 0, 0, Math.PI * 2); ctx.stroke(); }
      for (let j = 0; j < 4; j++) { const rx = Math.abs(Math.cos(CD.rot + j * Math.PI / 4)) * coreR; ctx.beginPath(); ctx.ellipse(cx, cy, Math.max(2, rx), coreR, 0, 0, Math.PI * 2); ctx.stroke(); }
      ctx.restore();
      ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(cx, cy, coreR, 0, Math.PI * 2); ctx.stroke();
    } else {
      const aXW = CD.wPhase * 0.85, aYW = CD.wPhase * 0.55, aZW = CD.wPhase * 0.4, aXY = CD.rot * 0.45;
      const cXW = Math.cos(aXW), sXW = Math.sin(aXW), cYW = Math.cos(aYW), sYW = Math.sin(aYW);
      const cZW = Math.cos(aZW), sZW = Math.sin(aZW), cXY = Math.cos(aXY), sXY = Math.sin(aXY);
      const proj = TESS_VERTS.map(([x, y, z, w]) => {
        let x1 = x * cXW - w * sXW, w1 = x * sXW + w * cXW;
        let y1 = y * cYW - w1 * sYW, w2 = y * sYW + w1 * cYW;
        let z1 = z * cZW - w2 * sZW, w3 = z * sZW + w2 * cZW;
        let x2 = x1 * cXY - y1 * sXY, y2 = x1 * sXY + y1 * cXY;
        const d4 = 2.75 / (3.5 - w3);
        const px3 = x2 * d4, py3 = y2 * d4, pz3 = z1 * d4;
        const s3 = 52 / (3.4 - pz3);
        return { x: cx + px3 * s3, y: cy + py3 * s3, w: w3, z: pz3 };
      });
      const h4 = ctx.createRadialGradient(cx, cy, 6, cx, cy, 78);
      h4.addColorStop(0, 'rgba(232,121,249,0.34)'); h4.addColorStop(0.6, 'rgba(56,189,248,0.18)'); h4.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = h4; ctx.beginPath(); ctx.arc(cx, cy, 78, 0, Math.PI * 2); ctx.fill();
      for (const [i, j, axis] of TESS_EDGES) {
        const p1 = proj[i], p2 = proj[j];
        const avgW = (p1.w + p2.w) * 0.5;
        ctx.strokeStyle = axis === 3 ? '#facc15' : (avgW < 0 ? '#38bdf8' : '#e879f9');
        ctx.lineWidth = axis === 3 ? 2.2 : (avgW < 0 ? 1.8 : 2.5);
        ctx.globalAlpha = 0.55 + Math.max(0, (avgW + 1.2) * 0.2);
        ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      for (const p of proj) { ctx.fillStyle = p.w < 0 ? '#7dd3fc' : '#f0abfc'; ctx.beginPath(); ctx.arc(p.x, p.y, p.w < 0 ? 2.4 : 3.4, 0, Math.PI * 2); ctx.fill(); }
    }

    // Refracting Multi-Layered Lasers (System 3!)
    for (const l of CD.lasers) {
      const a = l.t / l.max;
      ctx.save(); ctx.globalAlpha = a; ctx.lineCap = 'round';
      const segs = l.segs && l.segs.length ? l.segs : [{ x1: cx, y1: cy, x2: cx + Math.cos(l.ang) * Math.max(W, H), y2: cy + Math.sin(l.ang) * Math.max(W, H) }];
      for (let si = 0; si < segs.length; si++) {
        const s = segs[si];
        const w = (si === 0 ? l.width : l.width * 0.65) * a;
        ctx.strokeStyle = si === 0 ? 'rgba(34,211,238,0.45)' : 'rgba(103,232,249,0.45)';
        ctx.lineWidth = w + 6;
        ctx.beginPath(); ctx.moveTo(s.x1, s.y1); ctx.lineTo(s.x2, s.y2); ctx.stroke();
        ctx.strokeStyle = si === 0 ? '#22d3ee' : '#38bdf8';
        ctx.lineWidth = Math.max(2, w);
        ctx.beginPath(); ctx.moveTo(s.x1, s.y1); ctx.lineTo(s.x2, s.y2); ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(1.5, w * 0.35);
        ctx.beginPath(); ctx.moveTo(s.x1, s.y1); ctx.lineTo(s.x2, s.y2); ctx.stroke();
      }
      ctx.restore();
    }

    // Beams
    for (const b of CD.beams) {
      const live = b.targets.filter((e) => e.hp > 0);
      if (!live.length) continue;
      ctx.save(); ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 4; ctx.globalAlpha = 0.85;
      ctx.beginPath(); ctx.moveTo(cx, cy);
      for (const e of live) ctx.lineTo(e.x, e.y);
      ctx.stroke();
      ctx.strokeStyle = '#e0f2fe'; ctx.lineWidth = 1.8; ctx.stroke();
      ctx.restore();
    }

    // Jagged Electric-Blue Chain Lightning Arcs (System 3!)
    for (const ln of CD.lightnings) {
      const a = ln.t / ln.max;
      ctx.save(); ctx.globalAlpha = a;
      for (let i = 0; i < ln.pts.length - 1; i++) {
        const p1 = ln.pts[i], p2 = ln.pts[i + 1];
        const steps = 5;
        ctx.beginPath(); ctx.moveTo(p1.x, p1.y);
        for (let k = 1; k < steps; k++) {
          const frac = k / steps;
          const jx = (Math.sin(CD.t * 45 + i * 7 + k * 13)) * 11;
          const jy = (Math.cos(CD.t * 45 + i * 5 + k * 11)) * 11;
          ctx.lineTo(p1.x + (p2.x - p1.x) * frac + jx, p1.y + (p2.y - p1.y) * frac + jy);
        }
        ctx.lineTo(p2.x, p2.y);
        ctx.strokeStyle = 'rgba(56,189,248,0.6)'; ctx.lineWidth = 6; ctx.stroke();
        ctx.strokeStyle = '#7dd3fc'; ctx.lineWidth = 2.6; ctx.stroke();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.2; ctx.stroke();
      }
      ctx.restore();
    }

    // Missiles
    for (const m of CD.missiles) {
      if (m.trail.length > 1) {
        ctx.strokeStyle = 'rgba(251,146,60,0.75)'; ctx.lineWidth = 2.5;
        ctx.beginPath(); m.trail.forEach(([tx, ty], idx) => idx ? ctx.lineTo(tx, ty) : ctx.moveTo(tx, ty)); ctx.stroke();
      }
      ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(m.x, m.y, 4, 0, Math.PI * 2); ctx.fill();
    }

    // Enemies & Capital-Ship Mega-Boss
    for (const e of CD.enemies) {
      ctx.save(); ctx.translate(e.x, e.y);
      if (e.mega) {
        // Massive top-mounted Capital-Ship Dreadnought!
        ctx.fillStyle = e.hitT > 0 ? '#ffffff' : '#311b47';
        ctx.strokeStyle = '#f43f5e'; ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(0, 32); ctx.lineTo(44, 6); ctx.lineTo(62, -14); ctx.lineTo(28, -24);
        ctx.lineTo(0, -16); ctx.lineTo(-28, -24); ctx.lineTo(-62, -14); ctx.lineTo(-44, 6);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        // Glowing core & twin thrusters
        const bg2 = ctx.createRadialGradient(0, 2, 2, 0, 2, 16);
        bg2.addColorStop(0, '#fde047'); bg2.addColorStop(0.5, '#f43f5e'); bg2.addColorStop(1, 'rgba(244,63,94,0)');
        ctx.fillStyle = bg2; ctx.beginPath(); ctx.arc(0, 2, 16, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(-38, -20, 10, 6); ctx.fillRect(28, -20, 10, 6);
        ctx.restore();
        continue;
      }
      if (mode === '4d' && window.__a7drawCat && window.__a7drawCat(ctx, e)) { ctx.restore(); continue; }
      const wScale = mode === '4d' ? (0.78 + (e.w + 1) * 0.22) : 1;
      const r = e.r * wScale;
      ctx.fillStyle = e.hitT > 0 ? '#ffffff' : (e.elite ? '#a855f7' : (mode === '4d' && e.w < 0 ? '#38bdf8' : '#ef4444'));
      ctx.beginPath();
      if (e.elite) { for (let k = 0; k < 6; k++) { const ka = k * Math.PI / 3; ctx.lineTo(Math.cos(ka) * r, Math.sin(ka) * r); } ctx.closePath(); }
      else ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 1.2; ctx.stroke();
      const bw = r * 2.2;
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(-bw / 2, -r - 7, bw, 3.5);
      ctx.fillStyle = '#22c55e'; ctx.fillRect(-bw / 2, -r - 7, bw * Math.max(0, e.hp / e.maxHp), 3.5);
      ctx.restore();
    }

    drawSockets();
    if (window.__a7drawPost) window.__a7drawPost(ctx);
    if (CD.theme === 'cyber') {
      ctx.font = 'bold 9px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#6ee7b7';
      for (const e of CD.enemies) {
        if (e.mega) continue;
        ctx.fillText(e.elite ? 'DDoS Swarm' : 'Phish Bot', e.x, e.y + e.r + 12);
      }
    }

    // Particles
    for (const p of CD.parts) {
      ctx.globalAlpha = Math.max(0, p.t / p.max); ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Floating combat numbers & status tags (horizontally clamped inside [halfW+8, W-halfW-8]!)
    ctx.font = 'bold 11px system-ui, sans-serif'; ctx.textAlign = 'center';
    for (const p of CD.pops) {
      const halfW = ctx.measureText(p.text).width * 0.5;
      const px = Math.max(halfW + 8, Math.min(W - halfW - 8, p.x));
      p.x = px;
      ctx.globalAlpha = Math.min(1, p.t / 0.3);
      ctx.fillStyle = 'rgba(0,0,0,0.65)'; ctx.fillText(p.text, px + 1, p.y + 1);
      ctx.fillStyle = p.color; ctx.fillText(p.text, px, p.y);
    }
    ctx.globalAlpha = 1;

    // Low-HP Red Hexagonal Danger Vignette when Core HP < 40% (System 3!)
    if (CD.hp / CD.maxHp < 0.4) {
      const pulse = 0.28 + Math.sin(CD.t * 8) * 0.14;
      const vig = ctx.createRadialGradient(cx, cy, Math.min(W, H) * 0.32, cx, cy, Math.max(W, H) * 0.65);
      vig.addColorStop(0, 'rgba(239,68,68,0)');
      vig.addColorStop(1, 'rgba(239,68,68,' + pulse + ')');
      ctx.fillStyle = vig; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(248,113,113,' + (pulse * 0.9) + ')'; ctx.lineWidth = 3;
      ctx.strokeRect(4, 4, W - 8, H - 8);
    }

    // Update DOM HUD counters + XP + Mega-Boss x10 HP Bar
    const hpF = document.getElementById('cdHpFill'), hpT = document.getElementById('cdHpTxt');
    if (hpF) hpF.style.width = Math.max(0, (CD.hp / CD.maxHp) * 100) + '%';
    if (hpT) hpT.textContent = 'HP ' + Math.ceil(CD.hp) + '/' + CD.maxHp;
    const lvT = document.getElementById('cdLvTxt'), xpF = document.getElementById('cdXpFill');
    if (lvT) lvT.textContent = 'Lv.' + CD.runLevel;
    if (xpF) xpF.style.width = Math.min(100, Math.round((CD.runXp / CD.runXpNeed) * 100)) + '%';
    const tm = document.getElementById('cdTimerTxt'), kl = document.getElementById('cdKillsTxt'), fb = document.getElementById('cdFullBtn');
    if (tm) { const s = Math.floor(CD.t); tm.textContent = String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); }
    if (kl) kl.textContent = '\u2620 ' + CD.kills + ' / ' + CD.targetKills;
    if (fb) { const pct = Math.round(CD.fullCharge); fb.textContent = pct >= 100 ? 'FULL!' : 'FULL ' + pct + '%'; fb.classList.toggle('ready', pct >= 100); }

    const bBar = document.getElementById('cdBossBarA4');
    if (bBar) {
      if (CD.megaBoss && CD.megaBoss.hp > 0) {
        const b = CD.megaBoss;
        const curBar = Math.max(1, Math.ceil(b.hp / b.barHp));
        const frac = ((b.hp - (curBar - 1) * b.barHp) / b.barHp) * 100;
        const cols = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#38bdf8', '#a855f7'];
        const cTop = cols[(curBar - 1) % cols.length];
        const cUnder = curBar > 1 ? cols[(curBar - 2) % cols.length] : '#1f2937';
        bBar.hidden = false;
        bBar.innerHTML =
          '<div class="cdBossHeadA4"><span class="cdBossNameA4">\u{1F480} ' + escHtml(b.name) + '</span>' +
          '<div class="cdBossAffixesA4">' + b.affixes.map((ax) => '<span class="cdAffixA4" title="' + escHtml(ax.label) + '">' + ax.icon + '</span>').join('') + '</div></div>' +
          '<div class="cdBossTrackA4" style="background:' + cUnder + '"><div class="cdBossFillA4" style="width:' + Math.max(0, Math.min(100, frac)) + '%;background:' + cTop + '"></div><span class="cdBossXA4">x' + curBar + '</span></div>';
      } else {
        bBar.hidden = true;
      }
    }

    for (const w of WEAPONS) {
      const bar = document.querySelector('[data-cd-bar="' + w.id + '"]');
      if (bar) {
        const st = weaponStats(w.id);
        bar.style.height = Math.min(100, Math.round((CD.cd[w.id] / st.cd) * 100)) + '%';
      }
    }
  }

  function showCorePause() {
    if (!CD) return;
    CD.paused = true;
    const m = document.getElementById('cdModalA4');
    if (!m) return;
    m.hidden = false;
    m.innerHTML =
      '<div class="cdModalCardA4">' +
        '<h3>' + (CD.mode === '4d' ? '4D Tesseract Rift' : '3D Orbital Core') + ' · Paused</h3>' +
        '<p class="muted">Stage ' + CD.stage + ' · Lv.' + CD.runLevel + ' · \u2620 ' + CD.kills + '/' + CD.targetKills + '</p>' +
        '<div class="btns"><button class="pri" data-cd-resume="1">\u25B6 Resume</button></div>' +
        '<div class="btns"><button data-cd-inload="1">\u{1F680} Loadout</button><button class="exitMenuA2" data-cd-exit="1">\u23F9 Exit to Menu</button></div>' +
      '</div>';
  }

  // ====== SYSTEM 2: POST-MATCH WEAPON DMG/DPS BREAKDOWN + STUDY 2x REWARDS ======
  function renderCoreResults(won) {
    if (!CD) return;
    const m = document.getElementById('cdModalA4');
    if (!m) return;
    m.hidden = false;
    const secs = Math.max(1, CD.t);
    const allSrc = WEAPONS.concat([{ id: 'lightning', name: 'Chain Lightning', icon: '\u26A1', color: '#7dd3fc' }, { id: 'server', name: CD.theme === 'cyber' ? 'Server Rack / Nodes' : 'Drone Nodes / Rack', icon: '\u{1F5A5}', color: '#34d399' }]);
    const rows = allSrc.map((w) => {
      const dmg = Math.round(CD.weaponDmg[w.id] || 0);
      const stars = (CD.draftMods.weaponStars[w.id]) || 1;
      return { w, dmg, dps: dmg / secs, stars };
    }).sort((a, b) => b.dmg - a.dmg);

    const rw = CD.rewards || { shards: 1, chips: 1, xp: 30 };
    const tableHtml = rows.map((r) =>
      '<div class="cdDmgRowA4">' +
        '<span class="cdDmgWepA4">' + r.w.icon + ' ' + escHtml(r.w.name) + ' <small style="color:#facc15">' + '\u2605'.repeat(r.stars) + '</small></span>' +
        '<span class="cdDmgValA4">' + fmtNum(r.dmg) + '</span>' +
        '<span class="cdDpsValA4">' + fmtNum(r.dps) + '/s</span>' +
      '</div>'
    ).join('');

    m.innerHTML =
      '<div class="cdModalCardA4 cdResCardA4" id="cdResultsA4">' +
        '<h3 style="margin:0 0 2px">' + (won ? '\u{1F3C6} Victory · Stage ' + CD.stage : '\u{1F4A5} Defeat · Stage ' + CD.stage) + '</h3>' +
        '<div class="muted" style="font-size:11px;margin-bottom:8px">' + (CD.bossChallenge ? 'Boss Challenge: The Penitent' : (CD.mode === '4d' ? '4D Tesseract Rift' : '3D Orbital Core')) + ' · ' + Math.round(secs) + 's · \u2620 ' + CD.kills + '</div>' +
        '<div class="cdRewRowA4">' +
          '<div class="cdRewPillA4">\u{1F48E} +' + rw.shards + ' Shards</div>' +
          '<div class="cdRewPillA4">\u{1F9E9} +' + rw.chips + ' Chip</div>' +
          '<div class="cdRewPillA4">\u2B50 +' + rw.xp + ' XP</div>' +
        '</div>' +
        '<div class="cdDmgHeadA4"><span>WEAPON</span><span>DMG</span><span>DPS</span></div>' +
        '<div class="cdDmgTableA4">' + tableHtml + '</div>' +
        '<div class="btns" style="margin-top:10px">' +
          (CD.doubled
            ? '<button class="cdStudyBtnA4 claimed" disabled>\u2713 2\u00D7 Rewards Claimed!</button>'
            : '<button class="cdStudyBtnA4" data-cd-double="1">\u{1F4DA} 2\u00D7 Rewards (1 Study Q)</button>') +
        '</div>' +
        '<div class="btns" style="margin-top:6px">' +
          '<button data-cd-exit="1">\u2190 Back</button>' +
          (won ? '<button class="pri" data-cd-next="1">\u25B6 Next Stage</button>' : '<button class="pri" data-cd-retry="1">\u21BB Retry</button>') +
        '</div>' +
      '</div>';
  }

  function finishCoreRun(won) {
    if (!CD || CD.done) return;
    CD.done = true; CD.paused = true; CD.won = won;
    const P = ensureCoreState();
    const shardsGain = won ? (CD.bossChallenge ? 6 : 4) : 1;
    const chipsGain = won ? 1 : 0;
    const xpGain = won ? 60 : 25;
    CD.rewards = { shards: shardsGain, chips: chipsGain, xp: xpGain };
    if (P) {
      P.heroShardsA2 = (P.heroShardsA2 || 0) + shardsGain;
      if (chipsGain > 0) P.coreChips.push({ id: 'ch_r_' + Date.now(), kind: 'dmg', tier: 1, name: 'Plasma Amp Chip' });
      if (won && !CD.bossChallenge) P.coreStage[CD.mode] = Math.max(P.coreStage[CD.mode] || 1, CD.stage + 1);
      saveP();
    }
    renderCoreResults(won);
  }

  function exitCoreDefense() {
    if (window.__TD && window.__TD.twist && window.__TD.twist.active && (!CD || !CD.done)) window.__TD.twist.clear();
    if (cdRaf) { cancelAnimationFrame(cdRaf); cdRaf = 0; }
    CD = null;
    const el = document.getElementById('coreOverlayA4');
    if (el) { el.hidden = true; el.innerHTML = ''; }
    const l = document.getElementById('coreLoadoutOverlayA4');
    if (l) l.hidden = true;
    syncBottomNav();
  }

  // Global delegated click handlers
  document.addEventListener('click', (ev) => {
    const t = ev.target;
    if (t.closest('[data-core-theme]')) { ev.preventDefault(); ev.stopPropagation(); setCoreTheme(coreTheme() === 'cyber' ? 'space' : 'cyber'); return; }
    const bnav = t.closest('[data-bnav]');
    if (bnav) { ev.preventDefault(); ev.stopPropagation(); switchBottomTab(bnav.dataset.bnav); return; }

    const playBtn = t.closest('[data-a="coreplay"]');
    if (playBtn) { ev.preventDefault(); ev.stopPropagation(); startCoreDefense(playBtn.dataset.mode || '3d'); return; }
    const loadBtn = t.closest('[data-a="coreloadout"]');
    if (loadBtn) { ev.preventDefault(); ev.stopPropagation(); activeBottomTab = 'loadout'; openLoadoutModal(false); syncBottomNav(); return; }

    // Core Rig controls
    const rigUp = t.closest('[data-rig-up]');
    if (rigUp) { ev.preventDefault(); upgradeCoreModule(rigUp.dataset.rigUp); return; }
    const rigTab = t.closest('[data-rig-tab]');
    if (rigTab) { ev.preventDefault(); rigSubTab = rigTab.dataset.rigTab; renderCoreRig(); return; }
    if (t.closest('[data-rig-merge]')) { ev.preventDefault(); quickMergeChips(); return; }

    // Armory controls
    const armOpen = t.closest('[data-arm-open]');
    if (armOpen) { ev.preventDefault(); openArmoryChest(armOpen.dataset.armOpen); return; }
    if (t.closest('[data-arm-key]')) {
      ev.preventDefault();
      if (window.__TD && __TD.askStudyQ) {
        __TD.askStudyQ('Earn Free Study Key', 'Answer 1 study question to earn +1 Study Key for the Nova Chest!', () => {
          const P = ensureCoreState();
          if (P) { P.coreStudyKeys = (P.coreStudyKeys || 0) + 1; saveP(); }
          armoryToast = 'Earned +1 \u{1F511} Study Key!';
          renderArmory();
        });
      }
      return;
    }

    // Expedition controls
    const expGo = t.closest('[data-exp-go]');
    if (expGo) {
      ev.preventDefault();
      const k = expGo.dataset.expGo;
      if (k === 'boss') startCoreDefense('3d', 1, { bossChallenge: true });
      else if (k === '3d') startCoreDefense('3d');
      else if (k === '4d') startCoreDefense('4d');
      else if (k === 'blitz') { closeAllTabOverlays(); activeBottomTab = 'battle'; if (window.__TD && __TD.screen) __TD.screen('blitz'); }
      else if (k === 'puzzle') { closeAllTabOverlays(); activeBottomTab = 'battle'; if (window.__TD && __TD.openDailyPuzzle) __TD.openDailyPuzzle(); }
      return;
    }

    // Loadout overlay controls
    const tab = t.closest('[data-cd-tab]');
    if (tab) { ev.preventDefault(); loadoutWeapon = tab.dataset.cdTab; renderLoadoutModal(); return; }
    const lback = t.closest('[data-cd-lback]');
    if (lback) { ev.preventDefault(); closeLoadoutModal(); if (!CD) { activeBottomTab = 'battle'; syncBottomNav(); } return; }
    const cbtn = t.closest('[data-cd-card]');
    if (cbtn) { ev.preventDefault(); equipOrUnequip(loadoutWeapon, cbtn.dataset.cdCard); return; }
    const buy = t.closest('[data-cd-buy]');
    if (buy) {
      ev.preventDefault();
      const P = ensureCoreState(); const c = CARDS[loadoutWeapon].find((x) => x.id === buy.dataset.cdBuy);
      const cost = (c && c.cost) || 4;
      if (P && c && (P.heroShardsA2 || 0) >= cost) { P.heroShardsA2 -= cost; P.coreCardsOwned[c.id] = true; saveP(); renderLoadoutModal(); }
      return;
    }
    const ur = t.closest('[data-cd-unlockrow]');
    if (ur) {
      ev.preventDefault();
      const P = ensureCoreState();
      if (P && !P.coreRow2Unlocked && (P.heroShardsA2 || 0) >= 4) { P.heroShardsA2 -= 4; P.coreRow2Unlocked = true; saveP(); renderLoadoutModal(); }
      return;
    }

    // Core Defense live & overlay controls
    if (!CD) return;
    const dpick = t.closest('[data-cd-dpick]');
    if (dpick && CD.draft) {
      const idx = +dpick.dataset.cdDpick;
      const pos = CD.draft.picks.indexOf(idx);
      if (pos >= 0) CD.draft.picks.splice(pos, 1);
      else if (CD.draft.picks.length < CD.draft.maxPicks) CD.draft.picks.push(idx);
      renderLevelUpDraft(); return;
    }
    if (t.closest('[data-cd-peek]')) {
      const m = document.getElementById('cdModalA4');
      if (m) { m.classList.toggle('peekA5'); const pb = m.querySelector('[data-cd-peek]'); if (pb) pb.textContent = m.classList.contains('peekA5') ? '\u{1F441} Show Draft' : '\u{1F441} Peek'; }
      return;
    }
    if (t.closest('[data-cd-lvup]')) { openPendingLevelUp(); return; }
    if (t.closest('[data-cd-dclaim]') && CD.draft && CD.draft.picks.length) {
      for (const idx of CD.draft.picks) applyDraftCard(CD.draft.cards[idx]);
      finishDraftA5(); return;
    }
    if (t.closest('[data-cd-dskip]') && CD.draft) { finishDraftA5(); return; }
    if (t.closest('[data-cd-drefresh]') && CD.draft) {
      if (window.__TD && __TD.askStudyQ) {
        __TD.askStudyQ('Free Draft Refresh', 'Answer 1 study question to reroll all 4 Level-Up cards!', () => {
          if (!CD || !CD.draft) return;
          CD.draft.cards = rollDraftCards();
          CD.draft.picks = [];
          CD.draft.msg = 'Rerolled via Study!';
          renderLevelUpDraft();
        });
      }
      return;
    }
    if (t.closest('[data-cd-double]') && CD.done && !CD.doubled) {
      if (window.__TD && __TD.askStudyQ) {
        __TD.askStudyQ('2\u00D7 Match Rewards', 'Answer 1 study question to double your shards & chip rewards!', () => {
          if (!CD || CD.doubled) return;
          CD.doubled = true;
          const P = ensureCoreState();
          const rw = CD.rewards || { shards: 2, chips: 1, xp: 40 };
          if (P) {
            P.heroShardsA2 = (P.heroShardsA2 || 0) + rw.shards;
            P.coreChips.push({ id: 'ch_2x_' + Date.now(), kind: 'dmg', tier: 1, name: 'Plasma Amp Chip' });
            saveP();
          }
          rw.shards *= 2; rw.chips = Math.max(2, rw.chips * 2); rw.xp *= 2;
          renderCoreResults(CD.won);
        });
      }
      return;
    }

    if (t.closest('[data-cd-theme]')) { setCoreTheme(coreTheme() === 'cyber' ? 'space' : 'cyber'); return; }
    const bk = t.closest('[data-cd-build]');
    if (bk) { CD.buildKind = bk.dataset.cdBuild; refreshSocketTray(); return; }
        if (t.closest('[data-cd-speed]')) { CD.speed = CD.speed === 1 ? 2 : 1; document.getElementById('cdSpeedBtn').textContent = CD.speed + 'x'; return; }
    if (t.closest('[data-cd-auto]')) { CD.auto = !CD.auto; const b = document.getElementById('cdAutoBtn'); b.classList.toggle('on', CD.auto); b.textContent = CD.auto ? 'AUTO' : 'MANUAL'; return; }
    if (t.closest('[data-cd-full]')) { triggerFullBurst(); return; }
    const fw = t.closest('[data-cd-fire]');
    if (fw) { fireCoreWeapon(fw.dataset.cdFire); return; }
    if (t.closest('[data-cd-pause]')) { showCorePause(); return; }
    if (t.closest('[data-cd-inload]')) { const m = document.getElementById('cdModalA4'); if (m) m.hidden = true; openLoadoutModal(true); return; }
    if (t.closest('[data-cd-resume]')) { const m = document.getElementById('cdModalA4'); if (m) m.hidden = true; CD.paused = false; return; }
    if (t.closest('[data-cd-exit]')) { exitCoreDefense(); return; }
    if (t.closest('[data-cd-next]')) { const md = CD.mode, st = CD.stage + 1; exitCoreDefense(); startCoreDefense(md, st); return; }
    if (t.closest('[data-cd-retry]')) { const md = CD.mode, st = CD.stage, bc = CD.bossChallenge; exitCoreDefense(); startCoreDefense(md, st, { bossChallenge: bc }); return; }
  }, true);

  // Android Back safety
  window.addEventListener('popstate', () => {
    const lo = document.getElementById('coreLoadoutOverlayA4');
    if (lo && !lo.hidden) { closeLoadoutModal(); if (!CD) { activeBottomTab = 'battle'; syncBottomNav(); } return; }
    if (CD && CD.draft) { try { history.pushState({ tdCoreA4: 1 }, ''); } catch (e) {} return; }
    if (CD && !CD.done) {
      const m = document.getElementById('cdModalA4');
      if (m && !m.hidden) { m.hidden = true; CD.paused = false; }
      else showCorePause();
      try { history.pushState({ tdCoreA4: 1 }, ''); } catch (e) {}
    }
  });

  // Expose __TD.core hooks for testing & inspection
  const expose = () => {
    if (!window.__TD) { setTimeout(expose, 80); return; }
    ensureBottomNav();
    syncBottomNav('home');
    try { new MutationObserver(() => ensureLauncherThemeBtn()).observe(document.getElementById('screen') || document.body, { childList: true, subtree: true }); } catch (e) {}
    window.__TD.core = {
      start: (mode, stage, opts) => startCoreDefense(mode, stage, opts),
      exit: () => exitCoreDefense(),
      openLoadout: (wid) => { if (wid) loadoutWeapon = wid; openLoadoutModal(false); },
      closeLoadout: () => closeLoadoutModal(),
      equip: (wid, cid) => equipOrUnequip(wid, cid),
      stats: (wid) => weaponStats(wid),
      state: () => CD ? {
        mode: CD.mode, stage: CD.stage, hp: CD.hp, maxHp: CD.maxHp, kills: CD.kills, enemies: CD.enemies.length,
        fired: Object.assign({}, CD.fired), auto: CD.auto, speed: CD.speed, paused: CD.paused,
        runLevel: CD.runLevel, runXp: CD.runXp, draftOpen: Boolean(CD.draft),
        weaponDmg: Object.assign({}, CD.weaponDmg),
        megaBoss: CD.megaBoss ? { name: CD.megaBoss.name, hp: CD.megaBoss.hp, maxHp: CD.megaBoss.maxHp, affixes: CD.megaBoss.affixes.length } : null,
        lightnings: CD.lightnings.length, lasers: CD.lasers.length,
        popsOutOfBounds: CD.pops.filter((p) => p.x < 8 || p.x > CD.W - 8).length,
        tesseractVerts: TESS_VERTS.length, tesseractEdges: TESS_EDGES.length,
      } : null,
      step: (sec) => { if (!CD) return; let n = Math.round(sec / 0.05); while (n-- > 0 && CD && !CD.done && !CD.paused) stepCore(0.05); renderCore(); },
      fire: (wid) => fireCoreWeapon(wid),
      full: () => triggerFullBurst(),
      cardStatus: (wid, cid) => { const c = CARDS[wid].find((x) => x.id === cid); return c ? cardStatus(wid, c) : null; },
      // Systems 1-5 helpers
      triggerLevelUp: () => { if (!CD) return; CD.runLevel += 1; openLevelUpDraft(''); },
      openDraft: () => { if (!CD) return; CD.draft = CD.draft && CD.draft.cards.length ? CD.draft : null; if (CD.pendingLevelUps > 0) openPendingLevelUp(); else openLevelUpDraft(''); },
      pendingLevelUps: () => CD ? (CD.pendingLevelUps || 0) : 0,
      xpNeed: (lv) => xpNeedForLevel(lv || 1),
      spawnMegaBoss: () => spawnMegaBoss(),
      finishRun: (won) => finishCoreRun(won !== false),
      setLowHp: () => { if (CD) { CD.hp = Math.round(CD.maxHp * 0.25); renderCore(); } },
      switchTab: (tab) => switchBottomTab(tab),
      power: () => computeCorePower(),
      upgradeModule: (id) => upgradeCoreModule(id),
      quickMerge: () => quickMergeChips(),
      openChest: (k) => openArmoryChest(k),
      syncNav: (s) => syncBottomNav(s),
      theme: () => coreTheme(),
      setTheme: (t) => setCoreTheme(t),
      build: (i, kind) => buildOnSocket(i, kind),
      upgradeSocket: (i) => tapSocket(i),
      sockets: () => CD ? CD.sockets.map((s) => ({ i: s.i, kind: s.kind, lv: s.lv })) : null,
      bw: () => CD ? CD.bw : 0,
      serverRacks: () => CD ? serverClusters().filter((c) => c.length >= 2).map((c) => c.length) : [],
      canvasBox: () => { const c = document.getElementById('cdCanvasA4'); if (!c) return null; const r = c.getBoundingClientRect(); return { left: r.left, width: r.width, height: r.height, attrW: c.width, attrH: c.height, W: CD && CD.W, H: CD && CD.H, vw: window.innerWidth }; },
    };
  };
  expose();

  // ============================================================ v5.0.0-alpha.7: 3D one-tower-at-a-time, 4D Schrödinger / Entanglement, Twisted Rules
  (function alpha7() {
    const css7 = document.createElement('style');
    css7.id = 'a7Styles';
    css7.textContent = [
      '.cdWepTileA4.lockedA7{opacity:.42;filter:grayscale(.85);pointer-events:none}',
      '.cdWepTileA4 .cdLockA7{position:absolute;top:3px;right:4px;font-size:9px;font-weight:900;padding:1px 5px;border-radius:6px;background:#0b1226;border:1px solid #64748b;color:#cbd5e1;z-index:3}',
      '.cdWepTileA4.unlockedNewA7{animation:a7Unlock 1.2s ease-out 2}',
      '@keyframes a7Unlock{0%{box-shadow:0 0 0 rgba(253,224,71,0)}50%{box-shadow:0 0 18px rgba(253,224,71,.95)}100%{box-shadow:0 0 0 rgba(253,224,71,0)}}',
      '.twistPillA7{display:inline-block;margin-left:6px;padding:2px 8px;border-radius:999px;font-size:10px;font-weight:900;letter-spacing:.3px;background:linear-gradient(180deg,#f97316,#c2410c);color:#fff7ed;border:1px solid #fed7aa;white-space:nowrap;vertical-align:middle}',
      '.twistPillA7.gbA7{position:absolute;top:46px;left:50%;transform:translateX(-50%);z-index:4;margin:0}',
      '.twistPillA7.clA7{position:fixed;z-index:40;pointer-events:none}'
    ].join('\n');
    document.head.appendChild(css7);

    const ORDER3D = ['laser', 'missile', 'beam', 'field', 'rad'];
    const unlockLv = (wid) => ORDER3D.indexOf(wid) + 1;
    function weaponLockedA7(wid) { return !!(CD && CD.mode === '3d' && CD.runLevel < unlockLv(wid)); }
    const twist = () => (window.__TD && window.__TD.twist && window.__TD.twist.active) || null;
    const twistIs = (id) => { const t = twist(); return !!(t && t.id === id); };

    // ---------- HUD sync (runs every render) ----------
    function syncA7Hud() {
      if (!CD) return;
      if (CD.mode === '3d') {
        for (const w of WEAPONS) {
          const tile = document.querySelector('.cdWepTileA4[data-cd-fire="' + w.id + '"]');
          if (!tile) continue;
          const locked = weaponLockedA7(w.id);
          tile.classList.toggle('lockedA7', locked);
          let tag = tile.querySelector('.cdLockA7');
          if (locked && !tag) { tag = document.createElement('span'); tag.className = 'cdLockA7'; tile.appendChild(tag); }
          if (locked && tag) tag.textContent = '\u{1F512} Lv.' + unlockLv(w.id);
          if (!locked && tag) tag.remove();
        }
        if (CD.seenLevelA7 === undefined) CD.seenLevelA7 = CD.runLevel;
        if (CD.runLevel > CD.seenLevelA7) {
          for (let lv = CD.seenLevelA7 + 1; lv <= CD.runLevel; lv++) {
            const wid = ORDER3D[lv - 1];
            if (!wid) continue;
            const w = WEAPON_BY_ID[wid];
            addPop(CD.cx, CD.cy - CD.coreR * 2.6, '\u{1F513} ' + w.name.toUpperCase() + ' ONLINE!', '#fde047');
            const tile = document.querySelector('.cdWepTileA4[data-cd-fire="' + wid + '"]');
            if (tile) { tile.classList.add('unlockedNewA7'); setTimeout(() => tile.classList.remove('unlockedNewA7'), 2600); }
          }
          CD.seenLevelA7 = CD.runLevel;
        }
      }
      const t = twist();
      const sub = document.querySelector('#coreOverlayA4 .cdHudSubA4');
      let pill = document.getElementById('twistPillCoreA7');
      if (t && sub) {
        if (!pill) { pill = document.createElement('span'); pill.id = 'twistPillCoreA7'; pill.className = 'twistPillA7'; sub.appendChild(pill); }
        pill.textContent = '\u{1F300} ' + t.name;
      } else if (pill) pill.remove();
    }

    // ---------- 4D entanglement ----------
    function entPairsA7() {
      if (!CD || CD.mode !== '4d') return [];
      const built = CD.sockets.filter((s) => s.kind).map((s) => s.i);
      if (built.length < 2) return [];
      const used = new Set(), pairs = [];
      for (const i of built) { const o = (i + 3) % 6; if (!used.has(i) && !used.has(o) && built.includes(o)) { pairs.push([i, o]); used.add(i); used.add(o); } }
      for (const i of built) { if (used.has(i)) continue; for (const d of [1, 5]) { const j = (i + d) % 6; if (built.includes(j) && !used.has(j)) { pairs.push([i, j]); used.add(i); used.add(j); break; } } }
      return pairs;
    }
    function twinOfA7(i) { for (const [a, b] of entPairsA7()) { if (a === i) return b; if (b === i) return a; } return -1; }

    // ---------- Schrödinger collapse ----------
    function collapseA7(e) {
      e.sup = false;
      if (Math.random() < 0.5) {
        e.catKind = 'bonus'; e.hp *= 0.6; e.maxHp = Math.max(e.hp, e.maxHp * 0.6);
        CD.bw = Math.min(999, CD.bw + 5);
        // v5.0.0-alpha.9: MEOW +SHARD now really awards 1 Shard (was +5 BW only)
        { const Pc = getP(); if (Pc) { Pc.heroShardsA2 = (Pc.heroShardsA2 || 0) + 1; saveP(); } }
        addPop(e.x, e.y - e.r - 16, 'MEOW +1 \u{1F48E} SHARD', '#fde047');
      } else {
        e.catKind = 'spicy'; e.spd *= 1.7;
        addPop(e.x, e.y - e.r - 16, 'SPICY CAT!', '#fb7185');
      }
      addPop(e.x, e.y - e.r - 4, 'OBSERVED!', '#e9d5ff');
      burstCore(e.x, e.y, '#e879f9', 10);
    }

    // ---------- hooks ----------
    const _spawn = spawnCoreEnemy;
    spawnCoreEnemy = function (angle, kind) {
      const before = CD ? CD.enemies.length : 0;
      const r = _spawn(angle, kind);
      if (CD && CD.mode === '4d') {
        for (let i = before; i < CD.enemies.length; i++) { const e = CD.enemies[i]; if (!e.mega && e.sup === undefined) { e.sup = true; e.catKind = null; } }
        if (twistIs('catbox') || twistIs('surge')) for (let i = before; i < CD.enemies.length; i++) CD.enemies[i].sup = !CD.enemies[i].mega;
      }
      return r;
    };

    const _dmg = damageCoreEnemy;
    damageCoreEnemy = function (e, dmg, tag, color, srcWid) {
      if (CD && e && e.sup && e.hp > 0 && !e.mega) collapseA7(e);
      if (CD && twistIs('shard') && e && e.hp > 0 && e.hp - dmg <= 0 && Math.random() < 0.5) CD.twistBonusA7 = (CD.twistBonusA7 || 0) + 1;
      return _dmg(e, dmg, tag, color, srcWid);
    };

    const _fire = fireCoreWeapon;
    fireCoreWeapon = function (wid) {
      if (!CD) return false;
      const r = _fire(wid);
      // 4D: a weapon firing makes its entangled socket twin echo a quantum shot
      if (r && CD.mode === '4d' && !CD.echoGuardA7) {
        const built = CD.sockets.filter((s) => s.kind);
        if (built.length >= 2) {
          const src = built[(CD.echoIdxA7 = ((CD.echoIdxA7 || 0) + 1) % built.length)];
          echoFromA7(src.i);
        }
      }
      return r;
    };
    function echoFromA7(i) {
      const tw = twinOfA7(i);
      if (tw < 0) return;
      const live = CD.enemies.filter((e) => e.hp > 0);
      if (!live.length) return;
      const p = socketPos(tw);
      const tgt = live.slice().sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
      const mul = twistIs('entangle') ? 2 : 1;
      CD.echoesA7 = CD.echoesA7 || [];
      CD.echoesA7.push({ x: p.x, y: p.y, tgt, dmg: 12 * mul, t: 2 });
      CD.echoCountA7 = (CD.echoCountA7 || 0) + 1;
    }

    const _stepSock = stepSockets;
    stepSockets = function (dt) {
      if (CD && twistIs('entangle')) {
        // DOUBLE ENTANGLE: 2x Server Link fire-rate buff -> halve cooldown decay time by stepping twice? instead scale dt for linked computers
        for (const s of CD.sockets) if (s.kind === 'computer' && linkedNeighbors(s.i) > 0 && s.cd > 0) s.cd -= dt;
      }
      const before = CD ? CD.sockets.map((s) => s.cd) : [];
      _stepSock(dt);
      if (CD && CD.mode === '4d') {
        CD.sockets.forEach((s, i) => { if (s.kind && s.cd > before[i] + 1e-6) echoFromA7(i); });
      }
      if (CD && CD.echoesA7) {
        for (let i = CD.echoesA7.length - 1; i >= 0; i--) {
          const b = CD.echoesA7[i]; b.t -= dt;
          if (!b.tgt || b.tgt.hp <= 0) b.tgt = CD.enemies.find((e) => e.hp > 0);
          if (!b.tgt || b.t <= 0) { CD.echoesA7.splice(i, 1); continue; }
          const dx = b.tgt.x - b.x, dy = b.tgt.y - b.y, d = Math.hypot(dx, dy) || 1, sp = 560 * dt;
          if (d <= sp + b.tgt.r) { damageCoreEnemy(b.tgt, b.dmg, 'Echo', '#f0abfc', 'server'); CD.echoesA7.splice(i, 1); continue; }
          b.x += dx / d * sp; b.y += dy / d * sp;
        }
      }
    };

    const _step = stepCore;
    stepCore = function (dt) {
      if (CD && !CD.twistAppliedA7) {
        CD.twistAppliedA7 = true;
        const t = twist();
        CD.twist = t ? t.id : null;
        if (t && t.id === 'entangle' && CD.mode === '4d') {
          // seed two opposite sockets so the tether is live from the start
          CD.bw += 50; buildOnSocket(1, 'computer'); buildOnSocket(4, 'router'); refreshSocketTray();
        }
      }
      if (CD && twistIs('overclock')) {
        // +30% fire rate: extra cooldown decay; +25% enemy speed handled below
        for (const w of WEAPONS) if (CD.cd[w.id] > 0) CD.cd[w.id] = Math.max(0, CD.cd[w.id] - dt * 0.3);
      }
      if (CD && CD.mode === '3d') {
        // AUTO respects one-tower-at-a-time unlocks; manual taps on locked tiles are ignored; __TD.core.fire stays direct
        const saved = {};
        for (const w of WEAPONS) if (weaponLockedA7(w.id)) { saved[w.id] = CD.cd[w.id]; CD.cd[w.id] = 999; }
        _step(dt);
        for (const k in saved) CD.cd[k] = saved[k] > 0 ? Math.max(0, saved[k] - dt) : 0;
      } else _step(dt);
    };

    const _start = startCoreDefense;
    startCoreDefense = function (mode, stageNum, opts) {
      const r = _start(mode, stageNum, opts);
      if (CD) { CD.echoesA7 = []; CD.twistAppliedA7 = false; syncA7Hud(); }
      return r;
    };

    const _full = triggerFullBurst;
    triggerFullBurst = function () {
      if (CD && CD.mode === '3d') {
        const locked = WEAPONS.filter((w) => weaponLockedA7(w.id));
        const r = _full();
        return r;
      }
      return _full();
    };

    const _finish = finishCoreRun;
    finishCoreRun = function (won) {
      const wasDone = CD && CD.done, t = twist(), mode = CD && CD.mode, bonus = CD ? (CD.twistBonusA7 || 0) : 0;
      _finish(won);
      if (CD && !wasDone && CD.done) {
        if (bonus > 0) { const P = getP(); if (P) { P.heroShardsA2 = (P.heroShardsA2 || 0) + bonus; saveP(); } if (CD.rewards) CD.rewards.shards += bonus; }
        if (t && won && window.__TD.twist.complete) window.__TD.twist.complete(mode);
        else if (t && window.__TD.twist.clear) window.__TD.twist.clear();
      }
    };

    // manual fire on locked tiles ignored
    document.addEventListener('click', (ev) => {
      const t = ev.target instanceof Element ? ev.target.closest('[data-cd-fire]') : null;
      if (t && weaponLockedA7(t.dataset.cdFire)) { ev.stopImmediatePropagation(); ev.preventDefault(); addPop(CD.cx, CD.cy + CD.coreR * 2.4, 'Unlocks at Lv.' + unlockLv(t.dataset.cdFire), '#cbd5e1'); }
    }, true);

    // ---------- drawing ----------
    const _render = renderCore;
    renderCore = function () {
      _render();
      if (!CD) return;
      syncA7Hud();
    };

    // expose
    const hookExpose = () => {
      if (!window.__TD || !window.__TD.core) { setTimeout(hookExpose, 60); return; }
      window.__TD.core.unlocked = () => CD ? WEAPONS.filter((w) => !weaponLockedA7(w.id)).map((w) => w.id) : null;
      window.__TD.core.entangled = () => entPairsA7();
      window.__TD.core.echoes = () => CD ? (CD.echoCountA7 || 0) : 0;
      window.__TD.core.cats = () => CD ? CD.enemies.filter((e) => !e.mega).map((e) => ({ sup: !!e.sup, kind: e.catKind || null })) : null;
    };
    hookExpose();

    // ---------- v5.0.0-alpha.7 drawing ----------
    function ellipseRing(ctx, cx, cy, rx, ry, rot, col, lw, dash) {
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot);
      ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.setLineDash(dash || []);
      ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
    window.__a7draw3d = function (ctx) {
      const { cx, cy, W, H } = CD;
      const base = Math.min(W * 0.5, H * 0.46);
      // depth shading: lit upper-left, shadowed lower-right of the orbital plane
      const sh = ctx.createRadialGradient(cx - base * 0.3, cy - base * 0.35, base * 0.1, cx, cy, base * 1.15);
      sh.addColorStop(0, 'rgba(125,211,252,0.10)'); sh.addColorStop(0.6, 'rgba(15,23,42,0)'); sh.addColorStop(1, 'rgba(2,6,23,0.45)');
      ctx.fillStyle = sh; ctx.beginPath(); ctx.arc(cx, cy, base * 1.15, 0, Math.PI * 2); ctx.fill();
      // tilted orbital plane glow
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(-0.38);
      const pg = ctx.createLinearGradient(0, -base * 0.4, 0, base * 0.4);
      pg.addColorStop(0, 'rgba(56,189,248,0.02)'); pg.addColorStop(1, 'rgba(56,189,248,0.10)');
      ctx.fillStyle = pg; ctx.beginPath(); ctx.ellipse(0, 0, base * 1.02, base * 0.40, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      const rings = [
        { rx: base * 0.62, ry: base * 0.22, rot: -0.38, col: 'rgba(125,211,252,0.55)', sp: 0.9 },
        { rx: base * 0.82, ry: base * 0.31, rot: -0.38, col: 'rgba(250,204,21,0.55)', sp: -0.6 },
        { rx: base * 1.00, ry: base * 0.40, rot: -0.38, col: 'rgba(56,189,248,0.45)', sp: 0.4 },
      ];
      rings.forEach((rg, k) => {
        // back half dimmer (depth), front half brighter
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(rg.rot);
        ctx.strokeStyle = rg.col; ctx.lineWidth = 1.6; ctx.globalAlpha = 0.45;
        ctx.beginPath(); ctx.ellipse(0, 0, rg.rx, rg.ry, 0, Math.PI, Math.PI * 2); ctx.stroke();
        ctx.globalAlpha = 1; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.ellipse(0, 0, rg.rx, rg.ry, 0, 0, Math.PI); ctx.stroke();
        ctx.restore();
        // rotating orbital turret pods
        for (let j = 0; j < 2; j++) {
          const a = CD.t * rg.sp + k * 2.1 + j * Math.PI;
          const lx = Math.cos(a) * rg.rx, ly = Math.sin(a) * rg.ry;
          const px = cx + lx * Math.cos(rg.rot) - ly * Math.sin(rg.rot);
          const py = cy + lx * Math.sin(rg.rot) + ly * Math.cos(rg.rot);
          const front = Math.sin(a) >= 0, sz = front ? 7 : 5;
          ctx.save(); ctx.globalAlpha = front ? 1 : 0.55;
          ctx.fillStyle = '#0b1530'; ctx.strokeStyle = k === 1 ? '#fde047' : '#7dd3fc'; ctx.lineWidth = 1.8;
          ctx.beginPath(); ctx.roundRect ? ctx.roundRect(px - sz, py - sz * 0.75, sz * 2, sz * 1.5, 3) : ctx.rect(px - sz, py - sz * 0.75, sz * 2, sz * 1.5);
          ctx.fill(); ctx.stroke();
          const ta = Math.atan2(cy - py, cx - px) + Math.PI;
          ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + Math.cos(ta) * sz * 1.6, py + Math.sin(ta) * sz * 1.6); ctx.stroke();
          ctx.restore();
        }
      });
      // longitude (meridian) rings tilted in 3D around the core
      for (let m = 0; m < 3; m++) {
        const rot = 0.5 + m * 1.05 + CD.rot * 0.15;
        ellipseRing(ctx, cx, cy, CD.coreR * 2.05, CD.coreR * (0.55 + 0.25 * m), rot, 'rgba(186,230,253,0.22)', 1.2, [3, 5]);
      }
    };
    window.__a7draw4d = function (ctx) {
      const { cx, cy, W, H } = CD;
      // quantum phase grid: perspective lattice fading toward a horizon
      ctx.save();
      ctx.strokeStyle = 'rgba(232,121,249,0.16)'; ctx.lineWidth = 1;
      const hor = cy - H * 0.05;
      for (let i = -10; i <= 10; i++) {
        ctx.beginPath(); ctx.moveTo(cx + i * W * 0.05, hor); ctx.lineTo(cx + i * W * 0.22, H); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx + i * W * 0.05, hor); ctx.lineTo(cx + i * W * 0.22, 0); ctx.stroke();
      }
      for (let k = 1; k <= 9; k++) {
        const f = (k / 9) * (k / 9);
        const y1 = hor + (H - hor) * f, y2 = hor - hor * f;
        ctx.globalAlpha = 0.5 + f * 0.5;
        ctx.beginPath(); ctx.moveTo(0, y1); ctx.lineTo(W, y1); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, y2); ctx.lineTo(W, y2); ctx.stroke();
      }
      ctx.restore();
      // probability waves radiating from the core
      ctx.save();
      for (let wI = 0; wI < 3; wI++) {
        const R0 = CD.coreR * (2.2 + wI * 0.9) + Math.sin(CD.t * 1.3 + wI) * 4;
        ctx.strokeStyle = wI % 2 ? 'rgba(34,211,238,0.45)' : 'rgba(240,171,252,0.45)'; ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (let a = 0; a <= Math.PI * 2 + 0.01; a += 0.08) {
          const rr = R0 + Math.sin(a * (6 + wI * 2) + CD.t * (1.5 + wI * 0.4)) * 5;
          const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr;
          a === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      // W+ / W- phase labels + cat-in-box marker
      ctx.font = 'bold 10px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(240,171,252,0.75)'; ctx.fillText('W+ PHASE', Math.min(W - 40, cx + CD.coreR * 3.3), cy - CD.coreR * 2.9);
      ctx.fillStyle = 'rgba(103,232,249,0.75)'; ctx.fillText('W\u2212 PHASE', Math.max(40, cx - CD.coreR * 3.3), cy + CD.coreR * 2.9);
      ctx.restore();
    };
    function drawBox(ctx, x, y, s, alpha, col, q) {
      ctx.save(); ctx.globalAlpha = alpha; ctx.translate(x, y);
      ctx.fillStyle = 'rgba(30,16,60,0.85)'; ctx.strokeStyle = col; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-s, -s * 0.8, s * 2, s * 1.7, 3) : ctx.rect(-s, -s * 0.8, s * 2, s * 1.7);
      ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-s * 1.15, -s * 0.8); ctx.lineTo(0, -s * 1.35); ctx.lineTo(s * 1.15, -s * 0.8); ctx.stroke();
      ctx.fillStyle = col; ctx.font = 'bold ' + Math.round(s * 1.25) + 'px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(q, 0, 1);
      ctx.restore();
    }
    window.__a7drawCat = function (ctx, e) {
      const s = e.elite ? 15 : 11;
      if (e.sup) {
        const shim = 0.5 + 0.25 * Math.sin(CD.t * 6 + e.x * 0.05);
        // probability ghost twin
        const gx = e.x + Math.cos(CD.t * 2.2 + e.y) * 14, gy = e.y + Math.sin(CD.t * 2.6 + e.x) * 10;
        ctx.save(); ctx.setLineDash([3, 3]);
        drawBox(ctx, gx - e.x, gy - e.y, s, 0.35 + 0.15 * Math.sin(CD.t * 5), '#67e8f9', '\u{1F431}');
        ctx.restore();
        drawBox(ctx, 0, 0, s, shim + 0.25, '#f0abfc', '?');
      } else if (e.catKind === 'spicy') {
        drawBox(ctx, 0, 0, s, 1, '#fb7185', '\u{1F63E}');
      } else if (e.catKind === 'bonus') {
        drawBox(ctx, 0, 0, s, 1, '#fde047', '\u{1F638}');
      } else {
        drawBox(ctx, 0, 0, s, 1, '#e9d5ff', '\u{1F431}');
      }
      const bw = s * 2.2;
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(-bw / 2, -s * 1.5 - 8, bw, 3.5);
      ctx.fillStyle = '#22c55e'; ctx.fillRect(-bw / 2, -s * 1.5 - 8, bw * Math.max(0, e.hp / e.maxHp), 3.5);
      return true;
    };
    window.__a7drawPost = function (ctx) {
      if (CD.mode === '4d') {
        const pairs = entPairsA7();
        ctx.save();
        for (const [i, j] of pairs) {
          const a = socketPos(i), b = socketPos(j);
          const g = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
          g.addColorStop(0, '#e879f9'); g.addColorStop(1, '#22d3ee');
          ctx.strokeStyle = 'rgba(232,121,249,0.25)'; ctx.lineWidth = 9;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          ctx.strokeStyle = g; ctx.lineWidth = 2.6; ctx.setLineDash([10, 5]); ctx.lineDashOffset = -CD.t * 50;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.setLineDash([]);
          for (const p of [a, b]) { ctx.strokeStyle = '#f0abfc'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p.x, p.y, 23 + Math.sin(CD.t * 4) * 2, 0, Math.PI * 2); ctx.stroke(); }
          const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
          const txt = '\u269B ENTANGLED';
          ctx.font = 'bold 10px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          const tw = ctx.measureText(txt).width + 12;
          ctx.fillStyle = 'rgba(40,8,56,0.92)'; ctx.strokeStyle = '#e879f9'; ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.roundRect ? ctx.roundRect(mx - tw / 2, my - 8, tw, 16, 6) : ctx.rect(mx - tw / 2, my - 8, tw, 16); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#f5d0fe'; ctx.fillText(txt, mx, my);
        }
        ctx.restore();
        for (const b of (CD.echoesA7 || [])) {
          ctx.save(); ctx.shadowColor = '#f0abfc'; ctx.shadowBlur = 10;
          ctx.fillStyle = '#f5d0fe'; ctx.beginPath(); ctx.arc(b.x, b.y, 4.2, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#22d3ee'; ctx.lineWidth = 1.5; ctx.stroke();
          ctx.restore();
        }
      }
    };
    window.__a7 = { entPairsA7, syncA7Hud };
  })();

})();
