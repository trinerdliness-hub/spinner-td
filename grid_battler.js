/* Spinner TD v5.0.0-alpha.5: 2D Grid-Battler mode + Offline Patrol (Study Quick Patrol). Self-contained. */
(function () {
  'use strict';
  const COLS = 7, ROWS = 7, DAYS = 10;
  // v5.1.0-alpha.1: Paper Grid campaign stages can shorten a run (6 / 8 / 10 days).
  const daysMax = () => (GB && GB.maxDays) || DAYS;
  const CARDS = {
    warriors:  { id: 'warriors',  icon: '\u2694\uFE0F', name: 'Help Desk Squad', sub: 'Warriors', kind: 'unit',  color: '#38bdf8', desc: 'Spawns balanced melee units that march up and clash with the wave.' },
    archers:   { id: 'archers',   icon: '\u{1F3F9}', name: 'Packet Rangers',  sub: 'Archers',  kind: 'unit',  color: '#34d399', desc: 'Spawns ranged units that fire from behind the melee line.' },
    cannon:    { id: 'cannon',    icon: '\u{1F4A3}', name: 'Firewall Cannon', sub: 'Cannon',   kind: 'tower', color: '#fb923c', desc: 'Fires exploding AoE shells from its grid cell.' },
    laser:     { id: 'laser',     icon: '\u{1F52E}', name: 'Prism Beam',      sub: 'Crystal Laser', kind: 'tower', color: '#c084fc', desc: 'Fires continuous piercing beams from its grid cell.' },
    smith:     { id: 'smith',     icon: '\u{1F5A5}\uFE0F', name: 'Server Rack', sub: 'Blacksmith', kind: 'buff', color: '#facc15', desc: 'Neighbors gain +10% ATK every Day!' },
    mirror:    { id: 'mirror',    icon: '\u{1FA9E}', name: 'Load Balancer',   sub: 'Mirror',   kind: 'buff',  color: '#f472b6', desc: 'Duplicates tower shots & spawns a bonus copy of an adjacent unit.' },
  };
  // v5.0.0-alpha.8: Hero & Card Collection bonuses (Lv.1 cards = 1.0, so base balance is unchanged).
  const a8GridBonus = (cardId) => { try { const c = window.__TD && window.__TD.collectionA8; return c && c.gridBonus ? (c.gridBonus(cardId) || 1) : 1; } catch (e) { return 1; } };
  const CARD_IDS = Object.keys(CARDS);
  const RUNES = [
    { id: 'expand', icon: '\u{1F5FA}\uFE0F', name: 'Expand Rune',  desc: 'Unlocks 3 adjacent cells around your grid!' },
    { id: 'speed',  icon: '\u26A1', name: 'Speed Rune',   desc: '2\u00D7 unit spawn speed.' },
    { id: 'damage', icon: '\u{1F4A5}', name: 'Damage Rune',  desc: '2\u00D7 unit DMG.' },
    { id: 'units',  icon: '\u{1F465}', name: 'Units Rune',   desc: 'Doubles units in 1 random cell.' },
    { id: 'shards', icon: '\u{1F48E}', name: 'Shards Rune',  desc: '+5 Shards.' },
    { id: 'bounty', icon: '\u{1F4B0}', name: 'Bounty Deal',  desc: 'Spend up to 5 \u{1F48E} Shards (+25% DMG each).' },
  ];
  const RUNE_DAYS = [2, 4, 6, 8];

  let GB = null, gbRaf = 0, patrolTimer = 0;
  const P = () => (window.__TD && window.__TD.P) || null;
  const save = () => { if (window.__TD && window.__TD.save) window.__TD.save(); };
  const gainXp = (n) => {
    const p = P(); if (!p || !(n > 0)) return;
    p.xp = (p.xp || 0) + n; p.totalXp = (p.totalXp || 0) + n;
  };
  const shards = () => { const p = P(); return p ? (p.heroShardsA2 || 0) : 0; };
  // v5.0.0-alpha.9: run shards are REAL Shards (P.heroShardsA2). Every change to GB.runShards is mirrored into the
  // saved Shard pool immediately (GB.banked = amount of this run already credited), so the HUD, the end screen and home agree.
  function bankShards() {
    if (!GB) return;
    const p = P(); if (!p) return;
    const rs = Math.max(0, Math.floor(GB.runShards));
    const d = rs - (GB.banked || 0);
    if (!d) return;
    p.heroShardsA2 = Math.max(0, (p.heroShardsA2 || 0) + d);
    GB.banked = rs; save();
    const el = document.getElementById('gbShardTxt'); if (el) { const nEl = document.getElementById('gbShardNumA11'); if (nEl) nEl.textContent = shards(); else el.textContent = '\u{1F48E} ' + shards(); }
  }
  const addShards = (n) => { const p = P(); if (p) p.heroShardsA2 = (p.heroShardsA2 || 0) + n; };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const stars = (n) => '\u2605'.repeat(Math.max(1, Math.min(3, n)));
  const rnd = (a) => a[(Math.random() * a.length) | 0];
  function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }

  // ---------- CSS ----------
  const css = document.createElement('style');
  css.id = 'a5Styles';
  css.textContent = [
".cdLvPillA5{position:absolute;top:74px;left:50%;transform:translateX(-50%);z-index:6;padding:9px 18px;min-height:40px;border-radius:999px;border:2px solid #fde047;background:linear-gradient(180deg,#f59e0b,#b45309);color:#1f1300;font-weight:900;font-size:14px;box-shadow:0 0 14px rgba(250,204,21,.85);animation:lvPulseA5 1.1s ease-in-out infinite;cursor:pointer}",
".cdLvPillA5[hidden]{display:none}",
"@keyframes lvPulseA5{0%,100%{box-shadow:0 0 8px rgba(250,204,21,.6)}50%{box-shadow:0 0 22px rgba(250,204,21,1)}}",
".cdPeekBtnA5{font-size:13px;font-weight:800;padding:8px 16px;border-radius:10px;border:1px solid #67e8f9;background:#0c2a3a;color:#a5f3fc;cursor:pointer;min-height:38px}",
"#cdModalA4.peekA5{background:transparent!important;pointer-events:none;align-items:flex-end!important}",
"#cdModalA4.peekA5 .cdLevelUpCardA4{opacity:.16;pointer-events:none;transform:scale(.96);transition:opacity .2s}",
"#cdModalA4.peekA5 .cdPeekRowA5{pointer-events:auto;position:fixed;bottom:18px;left:0;right:0;z-index:3}",
"#cdModalA4.peekA5 .cdPeekBtnA5{pointer-events:auto;opacity:1;box-shadow:0 0 12px rgba(103,232,249,.8)}",
"#coreRigA4 .rigModNameA4{white-space:normal;overflow:visible;text-overflow:clip;font-size:10.5px;line-height:1.2;word-break:normal;overflow-wrap:normal;hyphens:none}",
".a5HomeCard{border:1px solid #3b4a7a;border-radius:14px;padding:12px;margin:10px 0;background:linear-gradient(135deg,#111a36,#1a1440)}",
".a5HomeRow{display:flex;gap:8px;margin-top:8px}",
".a5HomeRow button{flex:1;min-height:44px;border-radius:11px;font-weight:800;cursor:pointer}",
".a5GridBtn{background:linear-gradient(180deg,#7c3aed,#5b21b6);color:#fff;border:none}",
".a5PatrolBtn{background:linear-gradient(180deg,#0e7490,#155e75);color:#fff;border:none}",
"#coreExpeditionA4 .expGridA4{padding-bottom:28px}","#gbOverlayA5{position:fixed;inset:0;z-index:70;background:#0b1020;color:#e5e7eb;font-family:inherit;overflow:hidden}",
"#gbOverlayA5[hidden]{display:none}",
".gbWrapA5{position:absolute;inset:0;display:flex;flex-direction:column;max-width:480px;margin:0 auto}",
".gbTopA5{display:flex;align-items:center;gap:3px;padding:8px 4px 6px;font-weight:800;font-size:11px;overflow:hidden}",
".gbTopA5>*{flex-shrink:0;white-space:nowrap}",
".gbTopA5 .gbShardLblA11{font-size:9px;letter-spacing:.2px;opacity:.85;margin-left:2px}",
".gbTopA5 .pill{background:#172042;border:1px solid #33427a;border-radius:999px;padding:5px 5px;white-space:nowrap;flex-shrink:0;font-size:11px}",
".gbTopA5 .hp{flex:1 0 56px;min-width:56px;position:relative;height:24px;border-radius:999px;background:#2a1530;border:1px solid #7f1d3a;overflow:hidden}",
".gbTopA5 .hp i{position:absolute;inset:0 auto 0 0;background:linear-gradient(90deg,#ef4444,#fb7185)}",
".gbTopA5 .hp span{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:12px}",
".gbTopA5 button{min-width:30px;min-height:34px;padding:0 4px;border-radius:9px;border:1px solid #33427a;background:#172042;color:#e5e7eb;font-weight:800;cursor:pointer;flex-shrink:0}",
"#gbOverlayA5 .gbTopA5 button.gbHomeA10{min-width:58px;min-height:36px;padding:3px 5px;font-size:12px;border-radius:999px;border:2px solid #e5e7eb;background:#1f2a52;color:#fff;font-size:14px;font-weight:900;white-space:nowrap}","#gbCanvasA5{flex:1;width:100%;display:block;touch-action:none}",".gbHandA5{touch-action:none}",".gbCardA5{touch-action:none}","#gbDragGhostA51{position:fixed;z-index:120;pointer-events:none;width:64px;height:64px;margin:-32px 0 0 -32px;border-radius:14px;border:3px solid #fde047;background:rgba(18,26,54,.92);display:flex;align-items:center;justify-content:center;font-size:30px;box-shadow:0 6px 18px rgba(0,0,0,.45);transform:translateY(-28px)}",".gbCampRewA51{text-align:center;font-weight:800;color:#86efac;margin:4px 0 8px}",
".gbBottomA5{padding:6px 10px calc(10px + env(safe-area-inset-bottom,0px));background:rgba(8,12,26,.92);border-top:1px solid #26325c}",
".gbHandA5{display:flex;gap:7px;overflow-x:auto;padding:2px 0 6px;min-height:78px}",
".gbCardA5{flex:0 0 92px;min-height:74px;border-radius:11px;border:2px solid #33427a;background:#121a36;color:#e5e7eb;padding:5px 4px;text-align:center;cursor:pointer;font-size:11px;font-weight:800}",
".gbCardA5.sel{border-color:#fde047;box-shadow:0 0 12px rgba(253,224,71,.7)}",
".gbCardA5 .ic{font-size:22px;display:block}",
".gbCardA5 small{display:block;color:#fde047;font-size:11px}",
".gbActA5{display:flex;gap:8px;align-items:center}",
".gbActA5 .fight{flex:1;min-height:54px;border-radius:14px;border:none;background:linear-gradient(180deg,#f97316,#dc2626);color:#fff;font-size:20px;font-weight:900;letter-spacing:.5px;cursor:pointer;box-shadow:0 4px 0 #7f1d1d}",
".gbActA5 .fight:disabled{filter:grayscale(.7);opacity:.6}",
".gbActA5 .sell{min-width:78px;min-height:50px;border-radius:13px;border:1px solid #64748b;background:#1e293b;color:#e2e8f0;font-weight:800;cursor:pointer}",
".gbActA5 .sell.on{border-color:#fb7185;background:#4c0519;color:#fecdd3}",
".gbHintA5{font-size:11px;color:#94a3b8;text-align:center;min-height:15px;margin-bottom:3px}",
".gbModalA5{position:absolute;inset:0;z-index:5;background:rgba(3,6,16,.78);display:flex;align-items:center;justify-content:center;padding:14px}",
".gbModalA5[hidden]{display:none}",
".gbModalA5.peek{background:transparent;pointer-events:none;align-items:flex-end}",
".gbModalA5.peek .gbSheetA5{opacity:.12;pointer-events:none}",
".gbModalA5.peek .gbFootA5{pointer-events:auto}",
".gbSheetA5{width:100%;max-width:370px;border-radius:16px;padding:14px;background:#10183a;border:2px solid #4f5fa8;transition:opacity .2s}",
".gbSheetA5.runes{background-color:#0a0a12;border-color:#7c6a2a;background-image:linear-gradient(rgba(255,255,255,.035) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.035) 1px,transparent 1px);background-size:22px 22px}",
".gbTitleA5{font-size:19px;font-weight:900;text-align:center;margin-bottom:10px}",
".gbSheetA5.runes .gbTitleA5{color:#fde68a;letter-spacing:.4px}",
".gbOptA5{display:flex;gap:10px;align-items:center;width:100%;text-align:left;margin:7px 0;padding:10px;border-radius:12px;border:2px solid #33427a;background:#172042;color:#e5e7eb;cursor:pointer;min-height:62px}",
".gbSheetA5.runes .gbOptA5{border-color:#6b5a24;background:rgba(30,26,14,.92)}",
".gbOptA5 .ic{font-size:28px;flex:0 0 38px;text-align:center}",
".gbOptA5 b{display:block;font-size:14px}",
".gbOptA5 span.st{color:#fde047;font-size:12px}",
".gbOptA5 p{margin:2px 0 0;font-size:12px;color:#cbd5e1}",
".gbFootA5{display:flex;gap:8px;justify-content:center;margin-top:10px}",
".gbFootA5 button{min-height:44px;padding:8px 16px;border-radius:11px;font-weight:800;cursor:pointer;border:1px solid #67e8f9;background:#0c2a3a;color:#a5f3fc}",
".gbFootA5 .study{border-color:#a78bfa;background:#2e1065;color:#ddd6fe}",
"#patrolModalA5{position:fixed;inset:0;z-index:88;background:rgba(3,6,16,.8);display:flex;align-items:center;justify-content:center;padding:14px}",
"#patrolModalA5[hidden]{display:none}",
".ptSheetA5{width:100%;max-width:370px;border-radius:16px;padding:16px;background:#0f1733;border:2px solid #0e7490;color:#e5e7eb}",
".ptSheetA5 h3{margin:0 0 4px;text-align:center;font-size:20px}",
".ptTimerA5{font-size:30px;font-weight:900;text-align:center;color:#67e8f9;font-variant-numeric:tabular-nums;margin:6px 0}",
".ptRatesA5,.ptRewA5{display:flex;gap:8px;margin:8px 0}",
".ptRatesA5 div,.ptRewA5 div{flex:1;text-align:center;background:#172042;border:1px solid #33427a;border-radius:11px;padding:8px 4px;font-size:12px}",
".ptRatesA5 b,.ptRewA5 b{display:block;font-size:17px;color:#fde047}",
".ptBtnsA5{display:flex;flex-direction:column;gap:8px;margin-top:10px}",
".ptBtnsA5 button{min-height:48px;border-radius:12px;font-weight:900;font-size:15px;cursor:pointer;border:none}",
".ptClaimA5{background:linear-gradient(180deg,#22c55e,#15803d);color:#fff}",
".ptQuickA5{background:linear-gradient(180deg,#7c3aed,#5b21b6);color:#fff}",
".ptBtnsA5 button:disabled{opacity:.5;filter:grayscale(.6)}"
  ].join('\n');
  document.head.appendChild(css);

  // ======================= GRID BATTLER =======================
  function key(c, r) { return c + ',' + r; }
  function newGrid() {
    const cells = {};
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) cells[key(c, r)] = { c, r, unlocked: false, card: null, stars: 0, atkBonus: 0, dbl: 1 };
    for (let r = 2; r <= 4; r++) for (let c = 2; c <= 4; c++) cells[key(c, r)].unlocked = true;
    return cells;
  }
  function neighbors(c, r) { return [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dc, dr]) => [c + dc, r + dr]).filter(([x, y]) => x >= 0 && y >= 0 && x < COLS && y < ROWS); }

  function startGrid(opts) {
    exitGrid();
    const ov = document.createElement('div');
    ov.id = 'gbOverlayA5';
    ov.innerHTML =
      '<div class="gbWrapA5">' +
        '<div class="gbTopA5">' +
          '<button data-gb="exit" class="gbHomeA10" aria-label="Home">\u2190 Home</button>' +
          '<div class="hp"><i id="gbHpFill"></i><span id="gbHpTxt">\u2764 100</span></div>' +
          '<div class="pill" id="gbDayTxt" title="Day 1 of 10">D1/10</div>' +
          '<div class="pill" id="gbShardTxt" title="Shards (saved)">\u{1F48E} <span id="gbShardNumA11">0</span><small class="gbShardLblA11">SHARDS</small></div>' +
          '<button data-gb="speed" id="gbSpeedBtn">1x</button>' +
          '<button data-gb="skin" id="gbSkinBtn" title="Notebook / Cyber">\u{1F4D3}</button>' +
        '</div>' +
        '<canvas id="gbCanvasA5"></canvas>' +
        '<div class="gbBottomA5">' +
          '<div class="gbHintA5" id="gbHintA5">Drag a card onto the grid, or tap a card then a cell. Drag units to move or merge \u2605.</div>' +
          '<div class="gbHandA5" id="gbHandA5"></div>' +
          '<div class="gbActA5"><button class="sell" data-gb="sell" id="gbSellBtn">\u{1F4B0} Sell</button><button class="fight" data-gb="fight" id="gbFightBtn">\u2694 Fight</button></div>' +
        '</div>' +
        '<div class="gbModalA5" id="gbModalA5" hidden></div>' +
      '</div>';
    document.body.appendChild(ov);
    const canvas = ov.querySelector('#gbCanvasA5');
    GB = {
      ov, canvas, ctx: canvas.getContext('2d'), cells: newGrid(), day: 1, phase: 'place', hp: 100, maxHp: 100,
      runShards: 3, banked: 0, speed: 1,
      // v5.1.0-alpha.1: campaign stage config (days, difficulty, reflect/boss gates)
      maxDays: (opts && opts.days) || DAYS, campStage: (opts && opts.campStage) || 0, hpMul: (opts && opts.hpMul) || 1,
      allowReflect: !(opts && opts.reflect === false), allowBoss: !(opts && opts.boss === false), drag: null, dragHover: null, skin: (opts && opts.skin) || 'notebook', hand: [], sel: -1, sellMode: false, selCell: null,
      units: [], enemies: [], shots: [], pops: [], fx: [], queue: [], spawnT: 0, t: 0, fightT: 0,
      dmgMul: 1, spawnMul: 1, reflectSeen: false, reflectBanner: 0, modal: null, won: false, kills: 0,
      W: 390, H: 600, layout: null,
    };
    // v5.0.0-alpha.9: starting hand always has at least 2 fighting cards (units/towers), never 3 buffs.
    GB.hand = shuffle(CARD_IDS).slice(0, 3);
    const fighters = ['warriors', 'archers', 'cannon', 'laser'];
    let guard = 0;
    while (GB.hand.filter((id) => fighters.includes(id)).length < 2 && guard++ < 20) {
      const bi = GB.hand.findIndex((id) => !fighters.includes(id));
      const pool = fighters.filter((id) => !GB.hand.includes(id));
      if (bi < 0 || !pool.length) break;
      GB.hand[bi] = rnd(pool);
    }
    bankShards(); // credit the 3 starting Shards
    resizeGrid();
    canvas.addEventListener('pointerdown', onGridPointerDownA51);
    canvas.addEventListener('pointermove', onGridPointerMoveA51);
    canvas.addEventListener('pointerup', onGridPointerUpA51);
    canvas.addEventListener('pointercancel', cancelDragA51);
    renderHand(); updateHud();
    try { history.pushState({ tdGridA5: 1 }, ''); } catch (e) {}
    let last = performance.now();
    const tick = (now) => {
      if (!GB) return;
      try {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (GB.phase === 'fight') { let n = GB.speed; while (n-- > 0 && GB.phase === 'fight') stepFight(dt); }
      GB.t += dt;
      if (GB.phase === 'fight') { const mm = document.getElementById('gbModalA5'); if (mm && (!mm.hidden || mm.classList.contains('peek')) && !(GB.modal && GB.modal.type === 'end')) hideGridModalA10(true); }
      drawGrid();
      } catch (err) {
        // v5.0.0-alpha.11: one bad frame can never kill the loop (freeze/crash on mobile); log at most 5 times.
        if (GB) { GB.frameErrsA11 = (GB.frameErrsA11 || 0) + 1; if (GB.frameErrsA11 <= 5) console.error('[GridBattler frame]', err); }
      }
      if (GB) gbRaf = requestAnimationFrame(tick);
    };
    gbRaf = requestAnimationFrame(tick);
  }

  // v5.0.0-alpha.10: Home closes Grid-Battler and lands on the Home screen (home_a6), clearing stuck overlays.
  function goHomeA10() {
    exitGrid();
    const pm = document.getElementById('patrolModalA5'); if (pm) pm.hidden = true;
    try { if (window.__TD && window.__TD.homeA6 && window.__TD.homeA6.render) window.__TD.homeA6.render(); } catch (e) {}
    // leave the pushed tdGridA5 history entry: popping it would fire game.js's Back handler and could exit the PWA.
  }
  function exitGrid() {
    bankShards(); // v5.0.0-alpha.9: keep any un-mirrored run Shards when leaving mid-run
    if (gbRaf) cancelAnimationFrame(gbRaf); gbRaf = 0;
    const ov = document.getElementById('gbOverlayA5'); if (ov) ov.remove();
    GB = null;
  }

  function resizeGrid() {
    if (!GB) return;
    const cv = GB.canvas, dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = Math.max(300, Math.round(cv.clientWidth || window.innerWidth));
    const H = Math.max(360, Math.round(cv.clientHeight || 560));
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    GB.W = W; GB.H = H; GB.dpr = dpr;
    const cell = Math.floor(Math.min((W - 20) / COLS, (H - 150) / ROWS));
    const gw = cell * COLS, gh = cell * ROWS;
    GB.layout = { cell, x0: Math.round((W - gw) / 2), y0: Math.round(78 + Math.max(0, (H - 150 - gh) / 2)), gw, gh };
  }
  window.addEventListener('resize', () => { if (GB) resizeGrid(); });

  function cellCenter(c, r) { const L = GB.layout; return { x: L.x0 + (c + 0.5) * L.cell, y: L.y0 + (r + 0.5) * L.cell }; }
  function castleY() { const L = GB.layout; return L.y0 + L.gh + 34; }

  function updateHud() {
    if (!GB) return;
    const f = document.getElementById('gbHpFill'), t = document.getElementById('gbHpTxt');
    if (f) f.style.width = Math.max(0, GB.hp / GB.maxHp * 100) + '%';
    if (t) t.textContent = '\u2764 ' + Math.ceil(GB.hp);
    const d = document.getElementById('gbDayTxt'); if (d) d.textContent = 'D' + Math.min(GB.day, daysMax()) + '/' + daysMax(); d.title = 'Day ' + Math.min(GB.day, daysMax()) + ' of ' + daysMax();
    const s = document.getElementById('gbShardTxt'); bankShards();
    if (s) { const nEl = document.getElementById('gbShardNumA11'); if (nEl) nEl.textContent = shards(); else s.textContent = '\u{1F48E} ' + shards(); s.title = 'Shards (saved)'; }
    const sp = document.getElementById('gbSpeedBtn'); if (sp) sp.textContent = GB.speed + 'x';
    const sk = document.getElementById('gbSkinBtn'); if (sk) sk.textContent = GB.skin === 'cyber' ? '\u{1F4BB}' : '\u{1F4D3}';
    const fb = document.getElementById('gbFightBtn');
    if (fb) { fb.disabled = GB.phase !== 'place'; fb.textContent = GB.phase === 'fight' ? '\u2694 Fighting\u2026' : '\u2694 Fight'; }
    const sb = document.getElementById('gbSellBtn'); if (sb) sb.classList.toggle('on', GB.sellMode);
  }

  function renderHand() {
    if (!GB) return;
    const h = document.getElementById('gbHandA5'); if (!h) return;
    h.innerHTML = GB.hand.length ? GB.hand.map((id, i) => {
      const c = CARDS[id];
      return '<button class="gbCardA5' + (GB.sel === i ? ' sel' : '') + '" data-gb-card="' + i + '" style="border-color:' + (GB.sel === i ? '#fde047' : c.color) + '"><span class="ic">' + c.icon + '</span>' + esc(c.name) + '<small>\u2605 ' + esc(c.sub) + '</small></button>';
    }).join('') : '<div style="color:#94a3b8;font-size:12px;padding:20px 6px">' + (GB.phase === 'place' ? 'No cards in hand. Tap \u2694 Fight when ready!' : 'Watch the clash!') + '</div>';
    updateHud();
  }

  function hint(msg) { const h = document.getElementById('gbHintA5'); if (h) h.textContent = msg; }

  function onGridTap(ev) {
    if (!GB || GB.phase !== 'place') return;
    const rect = GB.canvas.getBoundingClientRect();
    const x = (ev.clientX - rect.left) * (GB.W / rect.width), y = (ev.clientY - rect.top) * (GB.H / rect.height);
    const L = GB.layout;
    const c = Math.floor((x - L.x0) / L.cell), r = Math.floor((y - L.y0) / L.cell);
    if (c < 0 || r < 0 || c >= COLS || r >= ROWS) return;
    const cell = GB.cells[key(c, r)];
    if (!cell.unlocked) { hint('Locked cell. Pick an Expand Rune to unlock more cells!'); return; }
    if (GB.sellMode) {
      if (cell.card) { GB.runShards += cell.stars; bankShards(); cell.card = null; cell.stars = 0; cell.dbl = 1; hint('Sold for shards.'); }
      GB.selCell = null; renderHand(); return;
    }
    GB.selCell = key(c, r);
    if (GB.sel < 0) { hint(cell.card ? CARDS[cell.card].name + ' ' + stars(cell.stars) + ' \u00B7 tap Sell to remove' : 'Pick a card from the tray first.'); updateHud(); return; }
    const id = GB.hand[GB.sel];
    if (!cell.card) { cell.card = id; cell.stars = 1; GB.hand.splice(GB.sel, 1); GB.sel = -1; hint('Placed ' + CARDS[id].name + '.'); }
    else if (cell.card === id) {
      if (cell.stars >= 3) { hint('Already \u2605\u2605\u2605!'); return; }
      cell.stars++; GB.hand.splice(GB.sel, 1); GB.sel = -1; hint(CARDS[id].name + ' upgraded to ' + stars(cell.stars) + '!');
    } else { hint('Cell occupied by ' + CARDS[cell.card].name + '. Stack the same card or Sell it.'); return; }
    renderHand();
  }

  // ---------- combat ----------
  function smithBonusFor(c, r) {
    let b = 0;
    for (const [x, y] of neighbors(c, r)) { const n = GB.cells[key(x, y)]; if (n.card === 'smith') b += 0.10 * n.stars * GB.day * a8GridBonus('smith'); }
    return b;
  }
  function mirrorAdjacent(c, r) { return neighbors(c, r).some(([x, y]) => GB.cells[key(x, y)].card === 'mirror'); }

  // v5.0.0-alpha.10: hard-close the card/rune modal (also clears the Peek ghost state)
  function hideGridModalA10(clearState) {
    const m = document.getElementById('gbModalA5');
    if (m) { m.classList.remove('peek'); m.hidden = true; m.style.display = 'none'; }
    if (clearState && GB && GB.modal && GB.modal.type !== 'end') GB.modal = null;
  }
  function startFight() {
    if (!GB || GB.phase !== 'place') return;
    hideGridModalA10(true);
    GB.phase = 'fight'; GB.sellMode = false; GB.sel = -1; GB.fightT = 0; GB.spawnT = 0.3;
    GB.units = []; GB.enemies = []; GB.shots = []; GB.pops = []; GB.fx = [];
    for (const k in GB.cells) { const cl = GB.cells[k]; cl.atkBonus = cl.card && cl.card !== 'smith' ? smithBonusFor(cl.c, cl.r) : 0; cl.beam = null; }
    for (const k in GB.cells) {
      const cl = GB.cells[k];
      if (cl.card !== 'warriors' && cl.card !== 'archers') continue;
      let n = cl.stars * (cl.dbl > 1 ? 2 : 1);
      if (mirrorAdjacent(cl.c, cl.r)) n += 1;
      const p = cellCenter(cl.c, cl.r);
      for (let i = 0; i < n; i++) {
        const ranged = cl.card === 'archers';
        const hp = (ranged ? 22 : 40) * (1 + 0.5 * (cl.stars - 1)) * a8GridBonus(cl.card);
        GB.units.push({ type: ranged ? 'archer' : 'warrior', x: p.x + (i - (n - 1) / 2) * 12, y: p.y + (ranged ? 10 : -4),
          hp, maxHp: hp, dmg: (ranged ? 7 : 9) * (1 + 0.6 * (cl.stars - 1)) * (1 + cl.atkBonus) * GB.dmgMul * a8GridBonus(cl.card), hpMulA8: a8GridBonus(cl.card), atkT: Math.random() * 0.4, r: 11 });
      }
    }
    for (const k in GB.cells) GB.cells[k].fireT = 0.6;
    GB.queue = [];
    const day = GB.day;
      // v5.0.0-alpha.9: smaller early waves (Day 1: 4, Day 2: 6, Day 3: 7, Day 4: 9, Day 5: 10), ramping to the old count by Day 8+
      const cnt = day <= 5 ? [0, 4, 6, 7, 9, 10][day] : (day < 8 ? 4 + day * 2 : 5 + day * 2);
    for (let i = 0; i < cnt; i++) {
      let type = 'grunt';
      if (day >= 2 && i % 3 === 2) type = 'ranged';
      if (day >= 4 && i % 4 === 3 && GB.allowReflect) type = 'reflect'; // v5.0.0-alpha.9: reflect enemies start Day 4
      GB.queue.push(type);
    }
    if ((day === 5 || day === 10) && GB.allowBoss) GB.queue.push('boss');
    GB.reflectBanner = 0;
    hint('Day ' + day + ' \u00B7 watch the clash!');
    renderHand();
  }

  // v5.0.0-alpha.7: horizontal bounds of the unlocked grid columns (inset slightly)
  function activeBoundsA7() {
    const L = GB.layout; let c0 = COLS, c1 = -1;
    for (const k in GB.cells) { const c = GB.cells[k]; if (c.unlocked) { c0 = Math.min(c0, c.c); c1 = Math.max(c1, c.c); } }
    if (c1 < 0) { c0 = 0; c1 = COLS - 1; }
    const inset = Math.min(12, L.cell * 0.22);
    return { minX: L.x0 + c0 * L.cell + inset, maxX: L.x0 + (c1 + 1) * L.cell - inset, c0, c1 };
  }

  // v5.0.0-alpha.11: spawn gap 1.20s on Day 1, easing down ~0.05s per day to a 0.80s floor (was 0.67s -> 0.40s).
  function spawnGapA11(day) { return Math.max(0.80, 1.25 - 0.05 * day); }

  function spawnEnemy(type) {
    const L = GB.layout;
    // v5.0.0-alpha.7: spawn strictly inside the active (unlocked) grid columns
    const B = activeBoundsA7();
    const x = B.minX + Math.random() * Math.max(1, B.maxX - B.minX);
    const day = GB.day;
    // v5.0.0-alpha.9: enemy HP scale 0.60 / 0.70 / 0.80 / 0.88 / 0.94 on Days 1-5, old scale from Day 6
    const hpScaleA9 = [1, 0.60, 0.70, 0.80, 0.88, 0.94][day] || 1;
    let base = { grunt: 70, ranged: 55, reflect: 90, boss: 900 }[type] * (1 + 0.22 * (day - 1)) * hpScaleA9 * (GB.hpMul || 1);
    // v5.0.0-alpha.11: Day 5 boss 1591 -> ~748 HP (x0.47), Day 10 boss x0.75 so a normal board can finish it.
    if (type === 'boss') base *= day <= 5 ? 0.47 : 0.75;
    GB.enemies.push({ type, x, y: L.y0 - 26 - Math.random() * 20, hp: base, maxHp: base, r: type === 'boss' ? 24 : 11,
      spd: type === 'boss' ? (day <= 5 ? 8 : 10) : (type === 'ranged' ? 17 : 21), /* v5.0.0-alpha.11: slower boss (was 11) */ dmg: (type === 'boss' ? 9 : 5) * (1 + 0.12 * day) * ([1, 0.7, 0.8, 0.85, 0.9, 0.95][day] || 1), atkT: 0.5, reflect: type === 'reflect' });
    if (type === 'reflect' && !GB.reflectSeen) { GB.reflectSeen = true; GB.reflectBanner = 3.2; }
  }

  function pop(x, y, txt, col, heavy) { GB.pops.push({ x, y, txt, col, t: 0.9, heavy: !!heavy }); }

  function hitEnemy(e, dmg, col, fromProjectile) {
    if (e.hp <= 0) return;
    // v5.0.0-alpha.10: Reflect enemies used to subtract reflected damage straight from the Castle HP (GB.hp),
    // wherever they were. Now a Reflect enemy only shrugs off 30% of projectile damage (spark fx only); the Castle
    // loses HP ONLY when an enemy physically reaches the Castle line (leak check in stepFight).
    if (e.reflect && fromProjectile) { dmg *= 0.7; GB.fx.push({ x: e.x, y: e.y, vx: 0, vy: 0, t: 0.18, col: '#67e8f9' }); }
    e.hp -= dmg; e.hitT = 0.12;
    pop(e.x + (Math.random() - 0.5) * 10, e.y - e.r - 4, String(Math.round(dmg)), col || '#fff', dmg >= 14 || e.type === 'boss' && dmg >= 10);
    if (e.hp <= 0) {
      GB.kills++; GB.runShards += e.type === 'boss' ? 3 : (Math.random() < 0.25 ? 1 : 0); bankShards();
      for (let i = 0; i < 8; i++) GB.fx.push({ x: e.x, y: e.y, vx: (Math.random() - 0.5) * 120, vy: (Math.random() - 0.5) * 120, t: 0.45, col: e.reflect ? '#67e8f9' : '#f87171' });
    }
  }

  function stepFight(dt) {
    const L = GB.layout;
    GB.fightT += dt;
    if (GB.reflectBanner > 0) GB.reflectBanner -= dt;
    GB.spawnT -= dt;
    if (GB.queue.length && GB.spawnT <= 0) { spawnEnemy(GB.queue.shift()); GB.spawnT = spawnGapA11(GB.day); } // v5.0.0-alpha.11: readable spacing

    for (const k in GB.cells) {
      const cl = GB.cells[k];
      if (cl.card !== 'cannon' && cl.card !== 'laser') continue;
      const p = cellCenter(cl.c, cl.r);
      const live = GB.enemies.filter((e) => e.hp > 0);
      if (!live.length) { cl.beam = null; continue; }
      const mul = (1 + 0.6 * (cl.stars - 1)) * (1 + cl.atkBonus) * GB.dmgMul * a8GridBonus(cl.card);
      if (cl.card === 'cannon') {
        cl.fireT -= dt;
        if (cl.fireT <= 0) {
          cl.fireT = 1.5;
          const tgt = live.slice().sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
          const mk = () => ({ kind: 'shell', x: p.x, y: p.y, tx: tgt.x, ty: tgt.y, t: 0, dmg: 16 * mul });
          GB.shots.push(mk());
          if (mirrorAdjacent(cl.c, cl.r)) { const s = mk(); s.tx += 18; GB.shots.push(s); }
        }
      } else {
        const tgt = live.slice().sort((a, b) => a.y - b.y).pop();
        cl.beam = tgt; cl.beamMirror = mirrorAdjacent(cl.c, cl.r);
        cl.fireT -= dt;
        if (cl.fireT <= 0) {
          cl.fireT = 0.3;
          const dx = tgt.x - p.x, dy = tgt.y - p.y, len = Math.hypot(dx, dy) || 1;
          for (const e of live) {
            const ex = e.x - p.x, ey = e.y - p.y;
            const proj = (ex * dx + ey * dy) / len;
            const perp = Math.abs(ex * dy - ey * dx) / len;
            if (proj > 0 && perp < e.r + 7) hitEnemy(e, 4.2 * mul * (cl.beamMirror ? 1 + 0.6 * a8GridBonus('mirror') : 1), '#e9d5ff', true);
          }
        }
      }
    }

    for (let i = GB.shots.length - 1; i >= 0; i--) {
      const s = GB.shots[i]; s.t += dt;
      if (s.kind === 'shell') {
        const dx = s.tx - s.x, dy = s.ty - s.y, d = Math.hypot(dx, dy);
        const step = 330 * dt;
        if (d <= step) {
          for (const e of GB.enemies) if (e.hp > 0 && Math.hypot(e.x - s.tx, e.y - s.ty) <= 42) hitEnemy(e, s.dmg, '#fdba74', true);
          GB.fx.push({ boom: true, x: s.tx, y: s.ty, t: 0.35, col: '#fb923c' });
          GB.shots.splice(i, 1);
        } else { s.x += dx / d * step; s.y += dy / d * step; }
      } else if (s.kind === 'arrow' || s.kind === 'eshot') {
        const tgt = s.tgt;
        if (!tgt || tgt.hp <= 0) { GB.shots.splice(i, 1); continue; }
        const dx = tgt.x - s.x, dy = tgt.y - s.y, d = Math.hypot(dx, dy), step = 380 * dt;
        if (d <= step + tgt.r) {
          if (s.kind === 'arrow') hitEnemy(tgt, s.dmg, '#bbf7d0', true);
          else { tgt.hp -= s.dmg; pop(tgt.x, tgt.y - 12, String(Math.round(s.dmg)), '#fca5a5'); }
          GB.shots.splice(i, 1);
        } else { s.x += dx / d * step; s.y += dy / d * step; }
      }
    }

    const liveE = () => GB.enemies.filter((e) => e.hp > 0);
    for (const u of GB.units) {
      if (u.hp <= 0) continue;
      u.atkT -= dt;
      let tgt = null, bd = 1e9;
      for (const e of liveE()) { const d = Math.hypot(e.x - u.x, e.y - u.y); if (d < bd) { bd = d; tgt = e; } }
      const range = u.type === 'archer' ? 150 : 20;
      if (tgt && bd <= range + tgt.r) {
        if (u.atkT <= 0) {
          u.atkT = u.type === 'archer' ? 0.9 : 0.75;
          if (u.type === 'archer') GB.shots.push({ kind: 'arrow', x: u.x, y: u.y, tgt, dmg: u.dmg });
          else hitEnemy(tgt, u.dmg, '#bae6fd', false);
        }
      } else if (tgt) {
        const dx = tgt.x - u.x, dy = tgt.y - u.y, d = Math.hypot(dx, dy) || 1;
        const sp = (u.type === 'archer' ? 46 : 62) * GB.spawnMul * dt;
        u.x += dx / d * sp; u.y += dy / d * sp;
      } else if (u.y > L.y0 + 10) {
        u.y -= 40 * GB.spawnMul * dt;
      }
      u.x = Math.max(L.x0 - 10, Math.min(L.x0 + L.gw + 10, u.x));
    }

    const cy = castleY();
    for (const e of GB.enemies) {
      if (e.hp <= 0) continue;
      if (e.hitT > 0) e.hitT -= dt;
      e.atkT -= dt;
      let tgt = null, bd = 1e9;
      for (const u of GB.units) { if (u.hp <= 0) continue; const d = Math.hypot(u.x - e.x, u.y - e.y); if (d < bd) { bd = d; tgt = u; } }
      const range = e.type === 'ranged' ? 120 : e.r + 12;
      if (tgt && bd <= range) {
        if (e.atkT <= 0) {
          e.atkT = 0.9;
          if (e.type === 'ranged') GB.shots.push({ kind: 'eshot', x: e.x, y: e.y, tgt, dmg: e.dmg * 0.8 });
          else { tgt.hp -= e.dmg; pop(tgt.x, tgt.y - 12, String(Math.round(e.dmg)), '#fca5a5'); }
        }
      } else if (tgt && bd < 170 && e.y > L.y0 - 10) {
        const dx = tgt.x - e.x, dy = tgt.y - e.y, d = Math.hypot(dx, dy) || 1;
        e.x += dx / d * e.spd * dt; e.y += dy / d * e.spd * dt;
      } else {
        e.y += e.spd * dt;
      }
      // v5.0.0-alpha.7: keep & steer enemies inside the active grid columns toward the Castle
      {
        const B = activeBoundsA7();
        if (e.x < B.minX) e.x = Math.min(B.minX, e.x + e.spd * 1.2 * dt);
        else if (e.x > B.maxX) e.x = Math.max(B.maxX, e.x - e.spd * 1.2 * dt);
        else if (e.y > L.y0 - 10 && !(tgt && bd <= range)) {
          const mid = (B.minX + B.maxX) / 2;
          if (e.laneX === undefined) e.laneX = e.x;
          const want = Math.max(B.minX, Math.min(B.maxX, e.laneX * 0.7 + mid * 0.3));
          e.x += (want - e.x) * Math.min(1, dt * 0.6);
        }
      }
      if (e.y >= cy - 16) { // v5.0.0-alpha.10: the ONLY place Castle HP is reduced
        GB.hp = Math.max(0, GB.hp - (e.type === 'boss' ? 30 : (GB.day <= 3 ? 5 : 8))); // v5.0.0-alpha.9: leaks cost 5 on Days 1-3
        { const lg = (GB.hpLogA10 = GB.hpLogA10 || []); if (lg.length < 50) lg.push({ y: Math.round(e.y), line: Math.round(cy - 16), day: GB.day }); } // v5.0.0-alpha.11: capped
        e.hp = 0;
        GB.fx.push({ boom: true, x: e.x, y: cy - 10, t: 0.35, col: '#ef4444' });
      }
    }

    // v5.0.0-alpha.11: drop NaN/Infinity entities so a bad number can never poison positions or loops
    const finA11 = (o) => Number.isFinite(o.x) && Number.isFinite(o.y) && Number.isFinite(o.hp);
    GB.enemies = GB.enemies.filter((e) => e.hp > 0 && finA11(e));
    GB.units = GB.units.filter((u) => u.hp > 0 && finA11(u));
    if (GB.shots.length > 300) GB.shots.splice(0, GB.shots.length - 300);
    if (GB.pops.length > 80) GB.pops.splice(0, GB.pops.length - 80);
    if (GB.fx.length > 240) GB.fx.splice(0, GB.fx.length - 240);
    if (!Number.isFinite(GB.hp)) GB.hp = GB.maxHp;
    for (let i = GB.pops.length - 1; i >= 0; i--) { const q = GB.pops[i]; q.t -= dt; q.y -= 26 * dt; if (q.t <= 0) GB.pops.splice(i, 1); }
    for (let i = GB.fx.length - 1; i >= 0; i--) { const q = GB.fx[i]; q.t -= dt; if (!q.boom) { q.x += q.vx * dt; q.y += q.vy * dt; } if (q.t <= 0) GB.fx.splice(i, 1); }

    if (GB.hp <= 0) { endGridRun(false); return; }
    if (GB.fightT > 120) { for (const e of GB.enemies) e.y += 200 * dt; }
    if (!GB.queue.length && !GB.enemies.length) waveCleared();
  }

  function clearFightEntities() {
    if (!GB) return;
    GB.units = []; GB.enemies = []; GB.shots = []; GB.fx = []; GB.pops = []; GB.reflectBanner = 0;
    for (const k in GB.cells) { GB.cells[k].beam = null; GB.cells[k].beamMirror = false; }
  }
  function waveCleared() {
    clearFightEntities();
    GB.runShards += 2; bankShards();
    if (GB.day >= daysMax()) { endGridRun(true); return; }
    GB.day += 1;
    GB.phase = 'draft';
    openCardDraft();
  }

  // ---------- drafts ----------
  function rollCards3() { return shuffle(CARD_IDS).slice(0, 3); }
  function rollRunes3() {
    const lockedLeft = Object.values(GB.cells).some((c) => !c.unlocked);
    const list = shuffle(RUNES).filter((r) => r.id !== 'expand' || lockedLeft);
    if (lockedLeft && !list.slice(0, 3).some((r) => r.id === 'expand')) list.splice(1, 1, RUNES[0]);
    return list.slice(0, 3);
  }

  function openCardDraft() { GB.modal = { type: 'card', opts: rollCards3(), msg: '' }; renderGridModal(); }
  function openRuneDraft() { GB.modal = { type: 'rune', opts: rollRunes3(), msg: '' }; renderGridModal(); }

  function renderGridModal() {
    const m = document.getElementById('gbModalA5'); if (!m || !GB) return;
    if (!GB.modal) { m.hidden = true; m.style.display = 'none'; m.classList.remove('peek'); return; }
    // v5.0.0-alpha.10: never show a card/rune draft while combat is running
    if (GB.phase === 'fight' && GB.modal.type !== 'end') { GB.modal = null; m.hidden = true; m.style.display = 'none'; m.classList.remove('peek'); return; }
    m.hidden = false; m.style.display = '';
    const mo = GB.modal;
    if (mo.type === 'end') {
      m.classList.remove('peek');
      m.innerHTML = '<div class="gbSheetA5"><div class="gbTitleA5">' + (GB.won ? '\u{1F3C6} Grid Secured!' : '\u{1F480} Castle Fell') + '</div>' +
        '<p style="text-align:center;margin:4px 0 10px">Reached Day ' + mo.reached + ' / ' + daysMax() + ' \u00B7 \u2620 ' + GB.kills + ' \u00B7 Cells ' + unlockedCount() + '</p>' +
        '<div class="ptRewA5"><div>Shards<b>\u{1F48E} +' + mo.shards + '</b></div><div>XP<b>+' + mo.xp + '</b></div><div>Best<b>Day ' + ((P() && P().gridBestStage) || 0) + '</b></div></div>' +
        '<div class="gbFootA5"><button class="study" data-gb="again">\u21BB Play Again</button><button data-gb="close">Home</button></div></div>';
      return;
    }
    const rune = mo.type === 'rune';
    const opts = mo.opts.map((o, i) => {
      const c = rune ? o : CARDS[o];
      return '<button class="gbOptA5" data-gb-pick="' + i + '"><span class="ic">' + c.icon + '</span><span><b>' + esc(c.name) + (rune ? '' : ' <span class="st">\u2605 ' + esc(c.sub) + '</span>') + '</b><p>' + esc(c.desc) + '</p></span></button>';
    }).join('');
    m.innerHTML = '<div class="gbSheetA5' + (rune ? ' runes' : '') + '" id="' + (rune ? 'gbRuneModalA5' : 'gbCardModalA5') + '">' +
      '<div class="gbTitleA5">' + (rune ? '\u{1F52E} Ancient Runes Awaken \u2014 Select one rune' : '\u{1F0CF} Select a Card') + '</div>' +
      '<div style="text-align:center;font-size:12px;color:#94a3b8">Day ' + GB.day + (mo.msg ? ' \u00B7 <b style="color:#67e8f9">' + esc(mo.msg) + '</b>' : '') + '</div>' +
      opts +
      '<div class="gbFootA5"><button data-gb="peek" id="gbPeekBtnA5">\u{1F441} Peek</button><button class="study" data-gb="reroll" id="gbRerollBtnA5">\u{1F4DA} Study Reroll</button></div>' +
      '</div>';
  }

  function afterCardPick() {
    if (RUNE_DAYS.includes(GB.day)) { openRuneDraft(); return; }
    GB.modal = null; renderGridModal();
    GB.phase = 'place';
    hint('Day ' + GB.day + ' \u00B7 place cards, then tap \u2694 Fight.');
    renderHand();
  }

  function applyRune(rn) {
    if (rn.id === 'expand') expandGrid(3);
    else if (rn.id === 'speed') GB.spawnMul *= 2;
    else if (rn.id === 'damage') GB.dmgMul *= 2;
    else if (rn.id === 'units') {
      const occ = Object.values(GB.cells).filter((c) => c.card === 'warriors' || c.card === 'archers');
      if (occ.length) rnd(occ).dbl = 2;
    } else if (rn.id === 'shards') { GB.runShards += 5; bankShards(); }
    else if (rn.id === 'bounty') { const n = Math.max(0, Math.min(5, Math.floor(GB.runShards), Math.floor(shards()))); /* v5.0.0-alpha.10: cap 5 */ GB.dmgMul *= 1 + 0.25 * n; GB.runShards -= n; bankShards(); }
  }

  function expandGrid(n) {
    for (let k = 0; k < n; k++) {
      const frontier = [];
      for (const kk in GB.cells) {
        const c = GB.cells[kk];
        if (c.unlocked) continue;
        if (neighbors(c.c, c.r).some(([x, y]) => GB.cells[key(x, y)].unlocked)) frontier.push(c);
      }
      if (!frontier.length) break;
      rnd(frontier).unlocked = true;
    }
  }
  function unlockedCount() { return Object.values(GB.cells).filter((c) => c.unlocked).length; }

  function endGridRun(won) {
    clearFightEntities(); cancelDragA51();
    GB.phase = 'end'; GB.won = won;
    const reached = won ? daysMax() : GB.day;
    bankShards();
    const bonusEnd = won ? 6 : 1;
    const rw = { shards: Math.max(0, Math.floor(GB.runShards)) + bonusEnd, xp: (won ? 80 : 20) + reached * 6 };
    addShards(bonusEnd); gainXp(rw.xp);
    const p = P();
    if (p) p.gridBestStage = Math.max(p.gridBestStage || 0, won ? daysMax() : Math.max(0, GB.day - 1));
    save();
    GB.modal = { type: 'end', reached, shards: rw.shards, xp: rw.xp };
    // v5.1.0-alpha.1: report campaign result
    try { if (GB.campStage && window.__V51 && window.__V51.onPaperEnd) { const extra = window.__V51.onPaperEnd(GB.campStage, won, reached); if (extra) { GB.modal.camp = extra; } } } catch (e) {}
    renderGridModal(); updateHud();
    if (GB.modal && GB.modal.camp) { const mm = document.getElementById('gbModalA5'); const pp = mm && mm.querySelector('p'); if (pp) pp.insertAdjacentHTML('afterend', '<div class="gbCampRewA51">' + GB.modal.camp + '</div>'); }
  }

  // ---------- drawing ----------
  function drawGrid() {
    if (!GB) return;
    const cv = GB.canvas;
    if (cv.clientWidth && Math.round(cv.clientWidth) !== GB.W) resizeGrid();
    const { ctx, W, H, dpr, layout: L } = GB;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const cyber = GB.skin === 'cyber';
    if (cyber) {
      ctx.fillStyle = '#04080f'; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(34,211,238,.08)'; ctx.lineWidth = 1;
      for (let x = 0; x < W; x += 18) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
      for (let y = 0; y < H; y += 18) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    } else {
      ctx.fillStyle = '#f6f1df'; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(96,140,200,.28)'; ctx.lineWidth = 1;
      for (let y = 24; y < H; y += 24) { ctx.beginPath(); ctx.moveTo(0, y + 0.5); ctx.lineTo(W, y + 0.5); ctx.stroke(); }
      ctx.strokeStyle = 'rgba(220,80,80,.35)'; ctx.beginPath(); ctx.moveTo(34, 0); ctx.lineTo(34, H); ctx.stroke();
    }
    const ink = cyber ? '#67e8f9' : '#2b2b3a';
    ctx.fillStyle = cyber ? '#94a3b8' : '#6b6b7a'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillText(GB.phase === 'fight' ? '\u25BC incoming wave \u25BC' : (cyber ? 'CYBER GRID' : 'NOTEBOOK SKETCH'), W / 2, Math.max(14, L.y0 - 40));

    for (const k in GB.cells) {
      const c = GB.cells[k];
      const x = L.x0 + c.c * L.cell, y = L.y0 + c.r * L.cell, s = L.cell;
      if (c.unlocked) {
        ctx.fillStyle = cyber ? 'rgba(8,30,44,.85)' : 'rgba(255,255,255,.72)';
        ctx.fillRect(x + 1, y + 1, s - 2, s - 2);
        ctx.strokeStyle = cyber ? '#22d3ee' : '#3b3b4f'; ctx.lineWidth = 2;
        ctx.strokeRect(x + 1.5, y + 1.5, s - 3, s - 3);
        if (GB.phase === 'place' && GB.sel >= 0 && !GB.sellMode) { ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 2; ctx.setLineDash([5, 4]); ctx.strokeRect(x + 4, y + 4, s - 8, s - 8); ctx.setLineDash([]); }
        if (GB.sellMode && c.card) { ctx.fillStyle = 'rgba(244,63,94,.18)'; ctx.fillRect(x + 2, y + 2, s - 4, s - 4); }
      } else {
        ctx.strokeStyle = cyber ? 'rgba(34,211,238,.16)' : 'rgba(60,60,80,.18)'; ctx.lineWidth = 1;
        ctx.setLineDash([3, 4]); ctx.strokeRect(x + 2.5, y + 2.5, s - 5, s - 5); ctx.setLineDash([]);
      }
      if (c.card === 'smith') {
        for (const [nx, ny] of neighbors(c.c, c.r)) {
          const n = GB.cells[key(nx, ny)];
          if (!n.unlocked) continue;
          ctx.fillStyle = 'rgba(250,204,21,.18)'; ctx.fillRect(L.x0 + nx * L.cell + 3, L.y0 + ny * L.cell + 3, L.cell - 6, L.cell - 6);
        }
      }
    }
    // v5.1.0-alpha.1: live drop-target highlight while dragging
    if (GB.dragHover && GB.drag) {
      const hv = GB.dragHover, hx = L.x0 + hv.c * L.cell, hy = L.y0 + hv.r * L.cell;
      ctx.save();
      const ok = hv.kind !== 'bad';
      ctx.fillStyle = ok ? 'rgba(74,222,128,.38)' : 'rgba(248,113,113,.38)';
      ctx.fillRect(hx + 2, hy + 2, L.cell - 4, L.cell - 4);
      ctx.strokeStyle = ok ? '#16a34a' : '#dc2626'; ctx.lineWidth = 3; ctx.setLineDash(hv.kind === 'merge' ? [6, 4] : []);
      ctx.strokeRect(hx + 3, hy + 3, L.cell - 6, L.cell - 6);
      ctx.restore();
    }
    for (const k in GB.cells) {
      const c = GB.cells[k];
      if (!c.card) continue;
      const p = cellCenter(c.c, c.r), cd = CARDS[c.card];
      ctx.save();
      ctx.fillStyle = cd.color; ctx.globalAlpha = 0.22;
      ctx.beginPath(); ctx.arc(p.x, p.y - 2, L.cell * 0.36, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
      ctx.font = Math.round(L.cell * 0.42) + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(cd.icon, p.x, p.y - 3);
      ctx.font = 'bold ' + Math.max(9, Math.round(L.cell * 0.19)) + 'px sans-serif';
      ctx.fillStyle = cyber ? '#fde047' : '#b45309';
      ctx.fillText(stars(c.stars) + (c.dbl > 1 ? ' \u00D72' : ''), p.x, p.y + L.cell * 0.33);
      if (c.atkBonus > 0) { ctx.font = 'bold 9px sans-serif'; ctx.fillStyle = '#ca8a04'; ctx.fillText('+' + Math.round(c.atkBonus * 100) + '%', p.x + L.cell * 0.27, p.y - L.cell * 0.3); }
      ctx.restore();
      if (GB.phase === 'fight' && c.card === 'laser' && c.beam && c.beam.hp > 0) {
        ctx.save(); ctx.strokeStyle = c.beamMirror ? '#f0abfc' : '#c084fc'; ctx.lineWidth = c.beamMirror ? 5 : 3; ctx.shadowColor = '#c084fc'; ctx.shadowBlur = 10;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(c.beam.x, c.beam.y); ctx.stroke(); ctx.restore();
      }
    }

    const cy = castleY();
    ctx.font = '34px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('\u{1F3F0}', W / 2, cy);
    ctx.font = 'bold 11px sans-serif'; ctx.fillStyle = ink;
    ctx.fillText(cyber ? 'MAINFRAME' : 'CASTLE', W / 2, cy + 26);

    if (GB.phase === 'fight') {
    for (const u of GB.units) drawUnit(ctx, u.x, u.y, u.r, u.type === 'archer' ? '#10b981' : '#0ea5e9', u.type === 'archer' ? '\u{1F3F9}' : '\u{1F6E1}', u.hp / u.maxHp, cyber, false);
    for (const e of GB.enemies) {
      const col = e.type === 'boss' ? '#7c3aed' : e.type === 'reflect' ? '#06b6d4' : e.type === 'ranged' ? '#f59e0b' : '#ef4444';
      drawUnit(ctx, e.x, e.y, e.r, col, e.type === 'boss' ? '\u{1F47E}' : e.type === 'reflect' ? '\u{1FA9E}' : e.type === 'ranged' ? '\u{1F3F9}' : '\u{1F47F}', e.hp / e.maxHp, cyber, true);
      if (e.reflect) { ctx.strokeStyle = '#67e8f9'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(e.x, e.y, e.r + 4, 0, Math.PI * 2); ctx.stroke(); }
    }
    for (const s of GB.shots) {
      if (s.kind === 'shell') { ctx.fillStyle = '#1f2937'; ctx.beginPath(); ctx.arc(s.x, s.y - Math.sin(Math.min(1, s.t) * Math.PI) * 14, 5, 0, Math.PI * 2); ctx.fill(); }
      else { ctx.strokeStyle = s.kind === 'arrow' ? '#16a34a' : '#dc2626'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x, s.y + (s.kind === 'arrow' ? 8 : -8)); ctx.stroke(); }
    }
    for (const f of GB.fx) {
      if (f.boom) { ctx.globalAlpha = Math.max(0, f.t / 0.35); ctx.strokeStyle = f.col; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(f.x, f.y, 10 + (1 - f.t / 0.35) * 34, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1; }
      else { ctx.fillStyle = f.col; ctx.fillRect(f.x, f.y, 3, 3); }
    }
    ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center';
    for (const q of GB.pops) { ctx.globalAlpha = Math.max(0, q.t / 0.9); ctx.lineWidth = 3; ctx.strokeStyle = cyber ? '#000' : 'rgba(255,253,245,.95)'; ctx.strokeText(q.txt, q.x, q.y); ctx.fillStyle = cyber ? q.col : (q.heavy ? '#991b1b' : '#1e293b'); ctx.fillText(q.txt, q.x, q.y); ctx.globalAlpha = 1; }
    }
    if (GB.reflectBanner > 0) {
      const bw = Math.min(W - 30, 330), bx = (W - bw) / 2, by = L.y0 + 8;
      ctx.fillStyle = 'rgba(8,47,73,.94)'; ctx.strokeStyle = '#67e8f9'; ctx.lineWidth = 2;
      ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(bx, by, bw, 40, 10); else ctx.rect(bx, by, bw, 40); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#cffafe'; ctx.font = 'bold 13px sans-serif'; ctx.textBaseline = 'middle';
      ctx.fillText('\u{1FA9E} REFLECT enemy! Bounces 30% of projectile DMG', W / 2, by + 20);
    }
  }

  function drawUnit(ctx, x, y, r, col, icon, hpFrac, cyber, enemy) {
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 1.5; ctx.strokeStyle = cyber ? '#e0f2fe' : '#1f2937'; ctx.stroke();
    ctx.font = Math.round(r * 1.2) + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(icon, x, y + 1);
    if (hpFrac < 1) { ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(x - r, y - r - 6, r * 2, 3); ctx.fillStyle = enemy ? '#fb7185' : '#4ade80'; ctx.fillRect(x - r, y - r - 6, r * 2 * Math.max(0, hpFrac), 3); }
  }

  // ======================= v5.1.0-alpha.1: touch drag-and-drop =======================
  // Pointer Events drag: hand card -> grid cell (place / stack), placed unit -> other cell (move / merge).
  // A quick tap without movement falls through to the original tap-to-select / tap-to-place logic.
  const DRAG_THRESH_A51 = 9;
  function cellAtClientA51(cx, cy) {
    if (!GB) return null;
    const rect = GB.canvas.getBoundingClientRect(), L = GB.layout;
    const x = (cx - rect.left) * (GB.W / rect.width), y = (cy - rect.top) * (GB.H / rect.height);
    const c = Math.floor((x - L.x0) / L.cell), r = Math.floor((y - L.y0) / L.cell);
    if (c < 0 || r < 0 || c >= COLS || r >= ROWS) return null;
    return { c, r, cell: GB.cells[key(c, r)] };
  }
  function ghostA51(icon, x, y) {
    let g = document.getElementById('gbDragGhostA51');
    if (!g) { g = document.createElement('div'); g.id = 'gbDragGhostA51'; document.body.appendChild(g); }
    g.textContent = icon; g.style.left = x + 'px'; g.style.top = y + 'px'; g.hidden = false;
  }
  function removeGhostA51() { const g = document.getElementById('gbDragGhostA51'); if (g) g.remove(); }
  function cancelDragA51() { if (GB) { GB.drag = null; GB.dragHover = null; } removeGhostA51(); }
  function dropKindA51(d, t) {
    if (!t || !t.cell.unlocked) return 'bad';
    const tc = t.cell;
    if (d.kind === 'hand') {
      if (!tc.card) return 'place';
      if (tc.card === d.card && tc.stars < 3) return 'stack';
      return 'bad';
    }
    if (t.c === d.c && t.r === d.r) return 'same';
    if (!tc.card) return 'move';
    if (tc.card === d.card && tc.stars === d.stars && tc.stars < 3) return 'merge';
    if (tc.card === d.card && tc.stars + d.stars <= 3) return 'merge';
    return 'swap';
  }
  function beginDragA51(d, ev) {
    d.x0 = ev.clientX; d.y0 = ev.clientY; d.active = false; d.pid = ev.pointerId;
    GB.drag = d;
  }
  function moveDragA51(ev) {
    const d = GB && GB.drag; if (!d || (d.pid != null && ev.pointerId !== d.pid)) return;
    if (!d.active && Math.hypot(ev.clientX - d.x0, ev.clientY - d.y0) < DRAG_THRESH_A51) return;
    if (!d.active) { d.active = true; try { (d.el || GB.canvas).setPointerCapture(ev.pointerId); } catch (e) {} }
    if (ev.cancelable) ev.preventDefault();
    ghostA51(CARDS[d.card].icon, ev.clientX, ev.clientY);
    const t = cellAtClientA51(ev.clientX, ev.clientY);
    GB.dragHover = t ? { c: t.c, r: t.r, kind: dropKindA51(d, t) } : null;
  }
  function endDragA51(ev) {
    const d = GB && GB.drag; if (!d) return false;
    GB.drag = null; GB.dragHover = null; removeGhostA51();
    if (!d.active) return false; // tap: let the normal tap logic run
    GB.suppressClickA51 = d.kind === 'hand' ? performance.now() : 0;
    const t = cellAtClientA51(ev.clientX, ev.clientY);
    const k = dropKindA51(d, t);
    if (d.kind === 'hand') {
      const idx = GB.hand.indexOf(d.card) >= 0 && GB.hand[d.handIdx] === d.card ? d.handIdx : GB.hand.indexOf(d.card);
      if (idx < 0) return true;
      if (k === 'place' || k === 'stack') {
        const tc = t.cell;
        if (k === 'place') { tc.card = d.card; tc.stars = 1; } else tc.stars++;
        GB.hand.splice(idx, 1); GB.sel = -1;
        hint((k === 'place' ? 'Placed ' : 'Upgraded ') + CARDS[d.card].name + (k === 'stack' ? ' to ' + stars(tc.stars) : '') + '.');
      } else if (t && !t.cell.unlocked) hint('Locked cell. Pick an Expand Rune to unlock more cells!');
      else if (t) hint('Cell occupied by ' + CARDS[t.cell.card].name + '. Drop the same card to stack \u2605.');
    } else {
      const src = GB.cells[key(d.c, d.r)];
      if (src.card !== d.card) return true;
      if (k === 'move') { t.cell.card = src.card; t.cell.stars = src.stars; t.cell.dbl = src.dbl; src.card = null; src.stars = 0; src.dbl = 1; hint('Moved ' + CARDS[d.card].name + '.'); }
      else if (k === 'merge') { t.cell.stars = Math.min(3, t.cell.stars + src.stars); src.card = null; src.stars = 0; src.dbl = 1; hint('Merged ' + CARDS[d.card].name + ' to ' + stars(t.cell.stars) + '!'); }
      else if (k === 'swap') { const tc = t.cell; const tmp = { card: tc.card, stars: tc.stars, dbl: tc.dbl }; tc.card = src.card; tc.stars = src.stars; tc.dbl = src.dbl; src.card = tmp.card; src.stars = tmp.stars; src.dbl = tmp.dbl; hint('Swapped ' + CARDS[tc.card].name + ' and ' + CARDS[src.card].name + '.'); }
      GB.selCell = null;
    }
    renderHand();
    return true;
  }
  function onGridPointerDownA51(ev) {
    if (!GB || GB.phase !== 'place') return;
    if (GB.sellMode) return;
    const t = cellAtClientA51(ev.clientX, ev.clientY);
    if (t && t.cell.unlocked && t.cell.card && GB.sel < 0) beginDragA51({ kind: 'cell', c: t.c, r: t.r, card: t.cell.card, stars: t.cell.stars, el: GB.canvas }, ev);
    else GB.drag = null;
  }
  function onGridPointerMoveA51(ev) { moveDragA51(ev); }
  function onGridPointerUpA51(ev) {
    if (!GB) return;
    if (endDragA51(ev)) return;
    onGridTap(ev);
  }
  document.addEventListener('pointerdown', (ev) => {
    const t = ev.target; if (!(t instanceof Element) || !GB || GB.phase !== 'place') return;
    GB.suppressClickA51 = 0; // a new press ends the post-drag click suppression
    const card = t.closest('[data-gb-card]');
    if (!card || GB.sellMode) return;
    const i = +card.dataset.gbCard; if (!GB.hand[i]) return;
    beginDragA51({ kind: 'hand', handIdx: i, card: GB.hand[i], el: card }, ev);
  }, true);
  document.addEventListener('pointermove', (ev) => { if (GB && GB.drag && GB.drag.kind === 'hand') moveDragA51(ev); }, true);
  document.addEventListener('pointerup', (ev) => { if (GB && GB.drag && GB.drag.kind === 'hand') endDragA51(ev); }, true);
  document.addEventListener('pointercancel', () => { if (GB && GB.drag && GB.drag.kind === 'hand') cancelDragA51(); }, true);

  // ---------- grid events ----------
  document.addEventListener('click', (ev) => {
    const t = ev.target;
    if (!(t instanceof Element) || !GB) return;
    const card = t.closest('[data-gb-card]');
    if (GB.suppressClickA51 && performance.now() - GB.suppressClickA51 < 700) { GB.suppressClickA51 = 0; if (card) return; }
    if (card && GB.phase === 'place') { const i = +card.dataset.gbCard; GB.sel = GB.sel === i ? -1 : i; GB.sellMode = false; hint(GB.sel >= 0 ? 'Now tap an unlocked grid cell.' : 'Tap a card, then tap a grid cell.'); renderHand(); return; }
    const pick = t.closest('[data-gb-pick]');
    if (pick && GB.modal && (GB.modal.type === 'card' || GB.modal.type === 'rune')) {
      const i = +pick.dataset.gbPick, mo = GB.modal;
      if (mo.type === 'card') { GB.hand.push(mo.opts[i]); GB.modal = null; const mm = document.getElementById('gbModalA5'); if (mm) mm.classList.remove('peek'); afterCardPick(); }
      else { applyRune(mo.opts[i]); GB.modal = null; hideGridModalA10(false); renderGridModal(); GB.phase = 'place'; hint('Day ' + GB.day + ' \u00B7 ' + mo.opts[i].name + ' applied!'); renderHand(); }
      return;
    }
    const b = t.closest('[data-gb]');
    if (!b) return;
    const a = b.dataset.gb;
    if (a === 'fight') startFight();
    else if (a === 'sell') { if (GB.phase === 'place') { GB.sellMode = !GB.sellMode; GB.sel = -1; hint(GB.sellMode ? 'Sell mode: tap a placed card to sell it for shards.' : 'Tap a card, then tap a grid cell.'); renderHand(); } }
    else if (a === 'speed') { GB.speed = GB.speed === 1 ? 2 : 1; updateHud(); }
    else if (a === 'skin') { GB.skin = GB.skin === 'cyber' ? 'notebook' : 'cyber'; updateHud(); }
    else if (a === 'exit' || a === 'close') goHomeA10();
    else if (a === 'again') { const sk = GB.skin; startGrid({ skin: sk }); }
    else if (a === 'peek') { const m = document.getElementById('gbModalA5'); m.classList.toggle('peek'); b.textContent = m.classList.contains('peek') ? '\u{1F441} Show' : '\u{1F441} Peek'; }
    else if (a === 'reroll' && GB.modal) {
      const type = GB.modal.type;
      if (window.__TD && window.__TD.askStudyQ) {
        window.__TD.askStudyQ('Study Reroll', 'Answer 1 study question to reroll these ' + (type === 'rune' ? 'runes' : 'cards') + '!', () => {
          if (!GB || !GB.modal || GB.modal.type !== type) return;
          GB.modal.opts = type === 'rune' ? rollRunes3() : rollCards3();
          GB.modal.msg = 'Rerolled via Study!';
          const m = document.getElementById('gbModalA5'); if (m) m.classList.remove('peek');
          renderGridModal();
        });
      }
    }
  }, false);

  window.addEventListener('popstate', () => {
    if (GB) exitGrid();
    const pm = document.getElementById('patrolModalA5');
    if (pm && !pm.hidden) closePatrol();
  });

  // ======================= OFFLINE PATROL =======================
  const PATROL_CAP_H = 24, QUICK_PER_DAY = 3;
  function todayKey() { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function ensurePatrol() {
    const p = P(); if (!p) return null;
    if (typeof p.patrolLastClaim !== 'number' || !(p.patrolLastClaim > 0)) p.patrolLastClaim = Date.now() - 2 * 3600 * 1000;
    if (!p.patrolQuick || typeof p.patrolQuick !== 'object') p.patrolQuick = { day: '', used: 0 };
    if (p.patrolQuick.day !== todayKey()) p.patrolQuick = { day: todayKey(), used: 0 };
    return p;
  }
  function highestStage() {
    const p = P(); if (!p) return 1;
    let cleared = 0;
    for (const k in (p.missions || {})) if (p.missions[k] && p.missions[k].clears) cleared++;
    let best = cleared;
    if (p.coreStage) best = Math.max(best, (p.coreStage['3d'] || 1) - 1, (p.coreStage['4d'] || 1) - 1);
    best = Math.max(best, p.gridBestStage || 0);
    return Math.max(1, best);
  }
  function patrolRates() { const s = highestStage(); return { exp: 20 + 6 * s, shards: +(0.5 + 0.15 * s).toFixed(2), stage: s }; }
  function patrolElapsedH() { const p = ensurePatrol(); if (!p) return 0; return Math.max(0, Math.min(PATROL_CAP_H, (Date.now() - p.patrolLastClaim) / 3600000)); }
  function patrolRewards(h) {
    const r = patrolRates();
    return { exp: Math.floor(r.exp * h), shards: Math.floor(r.shards * h), bonus: h >= 1 ? (h >= 8 ? 2 : 1) : 0 };
  }
  function fmtHMS(h) { const s = Math.floor(h * 3600); return [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60].map((n) => String(n).padStart(2, '0')).join(':'); }
  function grantPatrol(rw) {
    const p = P(); if (!p) return;
    gainXp(rw.exp); addShards(rw.shards);
    if (rw.bonus > 0 && !(window.SPINNER_FLAGS && window.SPINNER_FLAGS.enable3D4D === false)) { if (!Array.isArray(p.coreChips)) p.coreChips = []; for (let i = 0; i < rw.bonus; i++) p.coreChips.push({ id: 'ch_pt_' + Date.now() + '_' + i, kind: 'dmg', tier: 1, name: 'Patrol Cache Chip' }); }
    save();
  }

  function openPatrol() {
    ensurePatrol();
    let m = document.getElementById('patrolModalA5');
    if (!m) { m = document.createElement('div'); m.id = 'patrolModalA5'; document.body.appendChild(m); }
    m.hidden = false;
    renderPatrol();
    if (patrolTimer) clearInterval(patrolTimer);
    patrolTimer = setInterval(() => { const mm = document.getElementById('patrolModalA5'); if (!mm || mm.hidden) { clearInterval(patrolTimer); patrolTimer = 0; return; } const msgEl = document.getElementById('patrolMsgA5'); renderPatrol(msgEl ? msgEl.textContent : ''); }, 1000);
  }
  function closePatrol() { const m = document.getElementById('patrolModalA5'); if (m) m.hidden = true; if (patrolTimer) clearInterval(patrolTimer); patrolTimer = 0; }
  function renderPatrol(msg) {
    const m = document.getElementById('patrolModalA5'); if (!m || m.hidden) return;
    const p = ensurePatrol(); if (!p) return;
    const h = patrolElapsedH(), r = patrolRates(), rw = patrolRewards(h);
    const left = QUICK_PER_DAY - (p.patrolQuick.used || 0);
    m.innerHTML = '<div class="ptSheetA5" id="patrolSheetA5">' +
      '<h3>\u{1F6E1} Offline Patrol</h3>' +
      '<div style="text-align:center;font-size:12px;color:#94a3b8">Patrols while you\u2019re away \u00B7 highest stage ' + r.stage + ' \u00B7 caps at 24h</div>' +
      '<div class="ptTimerA5" id="patrolTimerA5">' + fmtHMS(h) + '</div>' +
      '<div class="ptRatesA5"><div>EXP / hour<b id="patrolExpRate">' + r.exp + '</b></div><div>Shards / hour<b id="patrolShardRate">' + r.shards + '</b></div></div>' +
      '<div style="font-size:12px;color:#94a3b8;text-align:center">Accumulated rewards</div>' +
      '<div class="ptRewA5"><div>EXP<b id="patrolExpR">+' + rw.exp + '</b></div><div>Shards<b id="patrolShardR">\u{1F48E} +' + rw.shards + '</b></div><div>Bonus Chip<b>+' + rw.bonus + '</b></div></div>' +
      (msg ? '<div id="patrolMsgA5" style="text-align:center;color:#86efac;font-weight:800;font-size:13px">' + esc(msg) + '</div>' : '') +
      '<div class="ptBtnsA5">' +
        '<button class="ptClaimA5" data-pt="claim" id="patrolClaimBtn"' + (h < 1 / 60 ? ' disabled' : '') + '>Claim</button>' +
        '<button class="ptQuickA5" data-pt="quick" id="patrolQuickBtn"' + (left <= 0 ? ' disabled' : '') + '>\u{1F4DA} Quick Patrol (8h \u00B7 1 Study Q) \u00B7 Left: ' + left + '/' + QUICK_PER_DAY + '</button>' +
        '<button data-pt="close" style="background:#1e293b;color:#cbd5e1;min-height:40px">Close</button>' +
      '</div></div>';
  }

  document.addEventListener('click', (ev) => {
    const t = ev.target;
    if (!(t instanceof Element)) return;
    if (t.closest('[data-a5-grid]')) { startGrid(); return; }
    if (t.closest('[data-a5-patrol]')) { openPatrol(); return; }
    const b = t.closest('[data-pt]');
    if (!b) return;
    const a = b.dataset.pt;
    if (a === 'close') closePatrol();
    else if (a === 'claim') {
      const p = ensurePatrol(); const h = patrolElapsedH(); const rw = patrolRewards(h);
      grantPatrol(rw);
      p.patrolLastClaim = Date.now(); save();
      renderPatrol('Claimed +' + rw.exp + ' EXP, +' + rw.shards + ' Shards!');
    } else if (a === 'quick') {
      const p = ensurePatrol();
      if ((p.patrolQuick.used || 0) >= QUICK_PER_DAY) return;
      if (window.__TD && window.__TD.askStudyQ) {
        window.__TD.askStudyQ('Quick Patrol', 'Answer 1 study question to instantly claim 8 hours of patrol rewards!', () => {
          const pp = ensurePatrol();
          pp.patrolQuick.used = (pp.patrolQuick.used || 0) + 1;
          const rw = patrolRewards(8);
          grantPatrol(rw);
          renderPatrol('Quick Patrol: +' + rw.exp + ' EXP, +' + rw.shards + ' Shards, +' + rw.bonus + ' Chip!');
        });
      }
    }
  });

  // ======================= HOME + EXPEDITION LAUNCHERS =======================
  function injectLaunchers() {
    const home = document.getElementById('coreDefenseCardA4');
    if (home && !document.getElementById('gridCardA5')) {
      const card = document.createElement('div');
      card.className = 'a5HomeCard'; card.id = 'gridCardA5';
      card.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center"><b>\u2694 Grid Battler \u00B7 3\u00D73 \u2192 Expand</b><span style="font-size:10px;background:#4c1d95;color:#ddd6fe;border-radius:6px;padding:2px 6px;font-weight:800">NEW</span></div>' +
        '<div style="font-size:12px;color:#94a3b8;margin-top:2px">Place unit & Server Rack cards, tap \u2694 Fight, and watch the clash uninterrupted. Card & Ancient Rune drafts between days.</div>' +
        '<div class="a5HomeRow"><button class="a5GridBtn" data-a5-grid="1" id="gridLaunchHomeA5">\u2694 Grid Battler</button><button class="a5PatrolBtn" data-a5-patrol="1" id="patrolBtnHomeA5">\u{1F6E1} Patrol</button></div>';
      home.insertAdjacentElement('afterend', card);
    }
    const exp = document.querySelector('#coreExpeditionA4 .expGridA4');
    if (exp && !document.getElementById('gridExpA5')) {
      const card = document.createElement('div');
      card.className = 'expCardA4'; card.id = 'gridExpA5';
      card.innerHTML = '<div class="expBadgeA4">GRID BATTLER \u00B7 10 DAYS</div><h3>\u2694 Grid Battler \u00B7 3\u00D73 \u2192 Expand</h3><p class="muted">Notebook / Cyber grid tactics: spawn squads, buff neighbors with Server Racks, and draft Ancient Runes between days.</p>' +
        '<div class="a5HomeRow"><button class="a5GridBtn" data-a5-grid="1" id="gridLaunchExpA5">\u2694 Launch Grid Battler</button><button class="a5PatrolBtn" data-a5-patrol="1">\u{1F6E1} Patrol</button></div>';
      exp.appendChild(card);
    }
  }
  const mobs = new MutationObserver(() => injectLaunchers());
  const boot = () => { injectLaunchers(); mobs.observe(document.body, { childList: true, subtree: true }); };
  if (document.body) boot(); else document.addEventListener('DOMContentLoaded', boot);

  // ======================= TEST HOOKS =======================
  const expose = () => {
    if (!window.__TD) { setTimeout(expose, 80); return; }
    window.__TD.grid = {
      start: (o) => startGrid(o), drag: () => GB ? { drag: GB.drag ? { kind: GB.drag.kind, active: GB.drag.active } : null, hover: GB.dragHover } : null, cellPoint: (c, r) => { if (!GB) return null; const p = cellCenter(c, r), rect = GB.canvas.getBoundingClientRect(); return { x: rect.left + p.x * rect.width / GB.W, y: rect.top + p.y * rect.height / GB.H }; }, exit: () => exitGrid(),
      state: () => GB ? { day: GB.day, phase: GB.phase, hp: GB.hp, shards: GB.runShards, unlocked: unlockedCount(), hand: GB.hand.slice(), speed: GB.speed, skin: GB.skin,
        units: GB.units.length, enemies: GB.enemies.length, queued: GB.queue.length, modal: GB.modal ? GB.modal.type : null, modalOpts: GB.modal && GB.modal.opts ? GB.modal.opts.map((o) => o.id || o) : null,
        cells: Object.values(GB.cells).filter((c) => c.card).map((c) => ({ c: c.c, r: c.r, card: c.card, stars: c.stars, atkBonus: +c.atkBonus.toFixed(2) })), dmgMul: GB.dmgMul, won: GB.won,
        modalOpen: (() => { const mm = document.getElementById('gbModalA5'); return !!mm && !mm.hidden && getComputedStyle(mm).display !== 'none'; })(), hpLog: (GB.hpLogA10 || []).slice(), enemyTypes: GB.enemies.map((e) => e.type), queued: GB.queue.length } : null,
      place: (handIdx, c, r) => { if (!GB) return false; GB.sel = handIdx; const p = cellCenter(c, r), rect = GB.canvas.getBoundingClientRect(); onGridTap({ clientX: rect.left + p.x * rect.width / GB.W, clientY: rect.top + p.y * rect.height / GB.H }); return true; },
      setHand: (ids) => { if (GB) { GB.hand = ids.slice(); renderHand(); } },
      fight: () => startFight(),
      step: (sec) => { if (!GB) return; let n = Math.round(sec / 0.05); while (n-- > 0 && GB && GB.phase === 'fight') stepFight(0.05); if (GB) drawGrid(); },
      setDay: (d) => { if (GB) { GB.day = d; updateHud(); } },
      clearWave: () => { if (GB) { GB.phase = 'fight'; GB.queue = []; GB.enemies = []; waveCleared(); } },
      openRunes: () => { if (GB) { GB.phase = 'draft'; openRuneDraft(); } },
      expand: (n) => { if (GB) expandGrid(n || 3); },
    };
    window.__TD.patrol = {
      open: () => openPatrol(), close: () => closePatrol(),
      state: () => { const p = ensurePatrol(); return p ? { lastClaim: p.patrolLastClaim, elapsedH: patrolElapsedH(), rates: patrolRates(), rewards: patrolRewards(patrolElapsedH()), quickUsed: p.patrolQuick.used, shards: shards(), xpTotal: p.totalXp } : null; },
      setElapsedH: (h) => { const p = ensurePatrol(); p.patrolLastClaim = Date.now() - h * 3600000; save(); renderPatrol(); },
    };
  };
  expose();
})();
