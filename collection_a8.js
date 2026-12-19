/* Spinner TD v5.0.0-alpha.8: Notebook Hero & Card Collection, Card Upgrade sheet, Rare/Epic Pity-Counter Chests. 100% ad-free, zero IAP. */
(function () {
  'use strict';
  const P = () => (window.__TD && window.__TD.P) || null;
  const save = () => { if (window.__TD && window.__TD.save) window.__TD.save(); };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const MAX_LV = 10;

  // ---------------- Card roster (mapped to Grid-Battler / Core / 4D units) ----------------
  const CARDS = [
    { id: 'helpdesk', name: 'Help Desk Squad', hero: 'sysadmin', rarity: 'common', type: 'Unit', art: 'knight', grid: 'warriors', atk: 9, hp: 40, gb: 'Help Desk Squad units in Grid-Battler', desc: 'Frontline melee squad that marches up and holds the line against the wave.' },
    { id: 'rangers', name: 'Packet Rangers', hero: 'sysadmin', rarity: 'common', type: 'Unit', art: 'archer', grid: 'archers', atk: 7, hp: 22, gb: 'Packet Rangers units in Grid-Battler', desc: 'Ranged archers that fire packets from behind the melee line.' },
    { id: 'rack', name: 'Server Rack', hero: 'sysadmin', rarity: 'common', type: 'Support', art: 'rack', grid: 'smith', atk: 10, hp: 60, gb: 'Server Rack neighbor buff in Grid-Battler', desc: 'Neighbors gain +10% ATK every Day!' },
    { id: 'drone', name: 'Drone Node', hero: 'sysadmin', rarity: 'common', type: 'Tower', art: 'drone', atk: 12, hp: 50, core: 'computer', desc: 'Core socket turret. Adjacent Drone Nodes link into a Server Rack for faster fire.' },
    { id: 'patch', name: 'Patch Bot', hero: 'sysadmin', rarity: 'rare', type: 'Support', art: 'patch', atk: 6, hp: 70, desc: 'Rolls out hotfixes that patch up damaged defenses between waves.' },
    { id: 'firewall', name: 'Firewall Cannon', hero: 'firewall', rarity: 'rare', type: 'Tower', art: 'cannon', grid: 'cannon', atk: 16, hp: 80, gb: 'Firewall Cannon shells in Grid-Battler', desc: 'Fires exploding AoE shells from its grid cell.' },
    { id: 'buoy', name: 'Shield Buoy', hero: 'firewall', rarity: 'common', type: 'Tower', art: 'shield', atk: 8, hp: 90, core: 'firewall', desc: 'Core socket shield turret that soaks hits and slows nearby threats.' },
    { id: 'brute', name: 'Brute Guard', hero: 'firewall', rarity: 'rare', type: 'Unit', art: 'brute', atk: 14, hp: 110, desc: 'Heavy guardian that body-blocks fast packets before they reach the core.' },
    { id: 'gate', name: 'Port Gate', hero: 'firewall', rarity: 'epic', type: 'Support', art: 'gate', atk: 11, hp: 120, desc: 'Opens only cleared ports. Everything else bounces off with a clang.' },
    { id: 'prism', name: 'Prism Beam', hero: 'netmage', rarity: 'rare', type: 'Tower', art: 'prism', grid: 'laser', atk: 14, hp: 55, gb: 'Prism Beam damage in Grid-Battler', desc: 'Fires continuous piercing beams from its grid cell.' },
    { id: 'balancer', name: 'Load Balancer', hero: 'netmage', rarity: 'rare', type: 'Support', art: 'mirror', grid: 'mirror', atk: 8, hp: 45, gb: 'Load Balancer duplicate shots in Grid-Battler', desc: 'Duplicates tower shots and spawns a bonus copy of an adjacent unit.' },
    { id: 'relay', name: 'Relay Turret', hero: 'netmage', rarity: 'common', type: 'Tower', art: 'relay', atk: 13, hp: 48, core: 'router', desc: 'Core socket relay that routes chained shots across the ring.' },
    { id: 'cat', name: "Schrödinger Cat", hero: 'netmage', rarity: 'epic', type: 'Unit', art: 'cat', atk: 15, hp: 35, desc: '4D superposition box: the first hit collapses it into MEOW +SHARD or a fast SPICY CAT!' },
    { id: 'twin', name: 'Entangled Twin', hero: 'netmage', rarity: 'epic', type: 'Tower', art: 'twin', atk: 12, hp: 52, desc: '4D entangled sockets that mirror echo shots across the board.' },
  ];
  const BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));
  const HEROES = [
    { id: 'sysadmin', name: 'SysAdmin', role: 'Tech Knight', art: 'sysadmin', blurb: 'Keeps the racks humming and the tickets closed.' },
    { id: 'netmage', name: 'NetMage', role: 'Cyber Mage', art: 'netmage', blurb: 'Bends packets, prisms and quantum cats to her will.' },
    { id: 'firewall', name: 'Firewall Brute', role: 'Guardian', art: 'brutehero', blurb: 'Blocks every port that is not on the allow list.' },
  ];
  const STARTER = { helpdesk: [1, 12], rangers: [1, 5], rack: [1, 3], drone: [1, 2], firewall: [1, 4], buoy: [1, 1], prism: [1, 2], relay: [1, 0], balancer: [1, 1] };
  const RARE_COST = 50, EPIC_COST = 300, RARE_PITY = 8, EPIC_PITY = 4;

  const needCopies = (lv) => lv + 1;
  const coinCost = (c, lv) => ({ common: 100, rare: 200, epic: 400 }[c.rarity]) * lv;
  const heroNeed = (lv) => 3 * lv;
  const heroCoins = (lv) => 250 * lv;

  function ensure() {
    const p = P(); if (!p) return null;
    if (!p.collectionA8 || typeof p.collectionA8 !== 'object') {
      const cards = {};
      for (const c of CARDS) { const s = STARTER[c.id]; cards[c.id] = s ? { lv: s[0], copies: s[1], unlocked: true } : { lv: 0, copies: 0, unlocked: false }; }
      p.collectionA8 = { cards, heroes: { sysadmin: { lv: 1, copies: 2 }, netmage: { lv: 1, copies: 1 }, firewall: { lv: 1, copies: 4 } }, coins: 1500,
        pity: { rare: RARE_PITY, epic: EPIC_PITY }, runsSeen: (p.runs || 0) + ((p.gridBestStage || 0)), draws: 0 };
    }
    const C = p.collectionA8;
    if (!C.cards) C.cards = {};
    for (const c of CARDS) if (!C.cards[c.id]) C.cards[c.id] = { lv: 0, copies: 0, unlocked: false };
    if (!C.heroes) C.heroes = { sysadmin: { lv: 1, copies: 0 }, netmage: { lv: 1, copies: 0 }, firewall: { lv: 1, copies: 0 } };
    if (typeof C.coins !== 'number') C.coins = 1500;
    if (!C.pity) C.pity = { rare: RARE_PITY, epic: EPIC_PITY };
    if (typeof C.pity.rare !== 'number') C.pity.rare = RARE_PITY;
    if (typeof C.pity.epic !== 'number') C.pity.epic = EPIC_PITY;
    syncRunCoins(p, C);
    return C;
  }
  // Coins earned from runs: +40 coins per finished 2D mission run, +25 per Grid-Battler stage cleared.
  function runsCount(p) { return (p.runs || 0) + (p.gridBestStage || 0); }
  function syncRunCoins(p, C) {
    const now = runsCount(p);
    if (typeof C.runsSeen !== 'number') C.runsSeen = now;
    if (now > C.runsSeen) { C.coins += 40 * (now - C.runsSeen); C.runsSeen = now; save(); }
  }

  function power() {
    const C = ensure(); if (!C) return 0;
    let pw = 0;
    try { if (window.__TD.core && __TD.core.power) pw = __TD.core.power() || 0; } catch (e) {}
    for (const c of CARDS) { const s = C.cards[c.id]; if (s.unlocked) pw += ({ common: 40, rare: 70, epic: 110 }[c.rarity]) * s.lv; }
    for (const h of HEROES) pw += 60 * ((C.heroes[h.id] && C.heroes[h.id].lv) || 1);
    return Math.round(pw);
  }
  // Grid-Battler bonus: +6% per card level above 1 (Lv.1 = no change, so base balance is untouched).
  function cardBonus(id) { const C = ensure(); if (!C || !C.cards[id]) return 1; const s = C.cards[id]; return s.unlocked ? 1 + 0.06 * Math.max(0, s.lv - 1) : 1; }
  function gridBonus(gridId) {
    const c = CARDS.find((x) => x.grid === gridId); if (!c) return 1;
    const C = ensure(); const h = C && C.heroes[c.hero];
    return cardBonus(c.id) * (1 + 0.02 * Math.max(0, ((h && h.lv) || 1) - 1));
  }

  // ---------------- Doodle SVG art ----------------
  const S = 'stroke="#2b2b2b" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"';
  function face(x, y, r) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#fbe3c8" ' + S + '/><circle cx="' + (x - r * 0.35) + '" cy="' + (y - r * 0.1) + '" r="1.6" fill="#2b2b2b"/><circle cx="' + (x + r * 0.35) + '" cy="' + (y - r * 0.1) + '" r="1.6" fill="#2b2b2b"/><path d="M' + (x - r * 0.35) + ' ' + (y + r * 0.4) + ' Q' + x + ' ' + (y + r * 0.75) + ' ' + (x + r * 0.35) + ' ' + (y + r * 0.4) + '" fill="none" ' + S + ' stroke-width="1.8"/>'; }
  const ART = {
    sysadmin: () => '<path d="M36 14 L42 22 L50 12 L58 22 L64 14 L62 26 L38 26 Z" fill="#f6c945" ' + S + '/>' + face(50, 40, 14) +
      '<path d="M38 42 Q50 56 62 42 L62 50 Q50 60 38 50 Z" fill="#d9d9d9" ' + S + '/>' +
      '<rect x="32" y="56" width="36" height="34" rx="8" fill="#5aa9e6" ' + S + '/><rect x="40" y="56" width="20" height="34" fill="#f6c945" ' + S + '/>' +
      '<rect x="22" y="60" width="10" height="24" rx="5" fill="#5aa9e6" ' + S + '/><rect x="68" y="60" width="10" height="24" rx="5" fill="#5aa9e6" ' + S + '/>' +
      '<path d="M76 52 L86 84" ' + S + ' stroke-width="3"/><circle cx="75" cy="50" r="4" fill="#c0c0c0" ' + S + '/>',
    netmage: () => '<path d="M50 6 L66 34 L34 34 Z" fill="#8b5cf6" ' + S + '/><ellipse cx="50" cy="34" rx="24" ry="5" fill="#8b5cf6" ' + S + '/>' +
      face(50, 46, 12) + '<path d="M40 50 Q50 70 60 50 Q56 64 50 66 Q44 64 40 50Z" fill="#eeeeee" ' + S + '/>' +
      '<path d="M34 60 L66 60 L72 92 L28 92 Z" fill="#f6c945" ' + S + '/><path d="M44 60 L50 70 L56 60" fill="#8b5cf6" ' + S + '/>' +
      '<path d="M80 40 L80 90" ' + S + ' stroke-width="3"/><circle cx="80" cy="36" r="6" fill="#67e8f9" ' + S + '/>',
    brutehero: () => '<rect x="30" y="18" width="40" height="36" rx="10" fill="#b8c0cc" ' + S + '/><rect x="24" y="30" width="8" height="12" rx="3" fill="#f59e0b" ' + S + '/><rect x="68" y="30" width="8" height="12" rx="3" fill="#f59e0b" ' + S + '/>' +
      '<rect x="38" y="30" width="8" height="6" rx="2" fill="#2b2b2b"/><rect x="54" y="30" width="8" height="6" rx="2" fill="#2b2b2b"/><path d="M42 44 L58 44" ' + S + '/>' +
      '<rect x="28" y="56" width="44" height="34" rx="8" fill="#94a3b8" ' + S + '/><rect x="36" y="62" width="28" height="8" rx="3" fill="#ef4444" ' + S + '/>' +
      '<path d="M70 62 L86 50 L88 70 L72 80 Z" fill="#d6a15c" ' + S + '/>',
    knight: () => '<path d="M34 18 Q50 6 66 18 L66 44 Q50 54 34 44 Z" fill="#cbd5e1" ' + S + '/><rect x="40" y="26" width="20" height="5" rx="2" fill="#2b2b2b"/>' +
      '<rect x="34" y="54" width="32" height="34" rx="6" fill="#94a3b8" ' + S + '/><path d="M70 50 L82 80" ' + S + ' stroke-width="3.4"/><path d="M64 62 L78 58" ' + S + ' stroke-width="3"/>',
    archer: () => '<path d="M32 30 L50 10 L68 30 Z" fill="#34d399" ' + S + '/>' + face(50, 40, 12) + '<rect x="36" y="54" width="28" height="34" rx="6" fill="#10b981" ' + S + '/>' +
      '<path d="M74 26 Q90 52 74 80" fill="none" ' + S + ' stroke-width="3"/><path d="M74 26 L74 80" ' + S + ' stroke-width="1.6"/><path d="M62 53 L86 53" ' + S + ' stroke-width="2.2"/>',
    rack: () => '<rect x="28" y="12" width="44" height="78" rx="5" fill="#475569" ' + S + '/>' + [22, 38, 54, 70].map((y) => '<rect x="33" y="' + y + '" width="34" height="11" rx="2" fill="#94a3b8" ' + S + ' stroke-width="1.8"/><circle cx="61" cy="' + (y + 5.5) + '" r="2" fill="#22c55e"/>').join(''),
    drone: () => '<ellipse cx="50" cy="56" rx="22" ry="14" fill="#22d3ee" ' + S + '/><circle cx="50" cy="52" r="6" fill="#fff" ' + S + ' stroke-width="1.8"/>' +
      '<path d="M30 48 L16 40 M70 48 L84 40" ' + S + ' stroke-width="3"/><ellipse cx="14" cy="38" rx="9" ry="3" fill="#e2e8f0" ' + S + ' stroke-width="1.8"/><ellipse cx="86" cy="38" rx="9" ry="3" fill="#e2e8f0" ' + S + ' stroke-width="1.8"/>' +
      '<path d="M50 70 L50 86 M40 86 L60 86" ' + S + '/>',
    patch: () => '<rect x="32" y="26" width="36" height="30" rx="8" fill="#fde68a" ' + S + '/>' + face(50, 40, 11) + '<rect x="36" y="58" width="28" height="24" rx="6" fill="#fbbf24" ' + S + '/>' +
      '<circle cx="40" cy="88" r="5" fill="#64748b" ' + S + ' stroke-width="1.8"/><circle cx="60" cy="88" r="5" fill="#64748b" ' + S + ' stroke-width="1.8"/><path d="M70 64 L84 50 M80 46 L88 54" ' + S + ' stroke-width="3"/>',
    cannon: () => '<path d="M30 50 L62 36 L70 54 L38 68 Z" fill="#64748b" ' + S + '/><ellipse cx="66" cy="45" rx="5" ry="10" fill="#334155" ' + S + ' transform="rotate(-24 66 45)"/>' +
      '<rect x="26" y="64" width="44" height="12" rx="3" fill="#b45309" ' + S + '/><circle cx="36" cy="82" r="7" fill="#78350f" ' + S + '/><circle cx="62" cy="82" r="7" fill="#78350f" ' + S + '/><path d="M76 30 L84 22 M80 36 L90 34" stroke="#f97316" stroke-width="3" stroke-linecap="round"/>',
    shield: () => '<path d="M50 10 L80 22 L76 56 Q50 86 24 56 L20 22 Z" fill="#f59e0b" ' + S + '/><path d="M50 20 L70 28 L68 52 Q50 74 32 52 L30 28 Z" fill="#fde68a" ' + S + ' stroke-width="1.8"/><rect x="42" y="38" width="16" height="14" rx="3" fill="#94a3b8" ' + S + ' stroke-width="1.8"/><path d="M45 38 L45 33 Q50 27 55 33 L55 38" fill="none" ' + S + ' stroke-width="1.8"/>',
    brute: () => ART.brutehero(),
    gate: () => '<path d="M24 88 L24 36 Q50 12 76 36 L76 88" fill="#e2e8f0" ' + S + '/><path d="M36 88 L36 42 Q50 28 64 42 L64 88 Z" fill="#94a3b8" ' + S + '/>' + [50, 60, 70, 80].map((y) => '<path d="M36 ' + y + ' L64 ' + y + '" ' + S + ' stroke-width="1.6"/>').join('') + '<circle cx="58" cy="66" r="2.5" fill="#2b2b2b"/>',
    prism: () => '<path d="M50 12 L78 82 L22 82 Z" fill="#e9d5ff" ' + S + '/><path d="M50 12 L50 82 M22 82 L50 50 L78 82" fill="none" ' + S + ' stroke-width="1.6"/>' +
      '<path d="M6 50 L30 50" stroke="#c084fc" stroke-width="3"/><path d="M66 44 L96 34 M66 52 L96 54 M66 60 L96 74" stroke="#f472b6" stroke-width="2.6" stroke-linecap="round"/>',
    mirror: () => '<ellipse cx="50" cy="44" rx="24" ry="32" fill="#fbcfe8" ' + S + '/><ellipse cx="50" cy="44" rx="17" ry="24" fill="#fdf2f8" ' + S + ' stroke-width="1.6"/><path d="M42 30 L50 22" stroke="#fff" stroke-width="3" stroke-linecap="round"/><path d="M50 76 L50 90 M36 90 L64 90" ' + S + '/>',
    relay: () => '<rect x="34" y="50" width="32" height="38" rx="4" fill="#a78bfa" ' + S + '/><path d="M50 50 L50 24" ' + S + ' stroke-width="3"/><circle cx="50" cy="20" r="4" fill="#f472b6" ' + S + ' stroke-width="1.8"/>' +
      '<path d="M38 16 Q30 24 38 32 M62 16 Q70 24 62 32" fill="none" ' + S + ' stroke-width="2"/><circle cx="43" cy="64" r="3" fill="#22c55e"/><circle cx="57" cy="64" r="3" fill="#facc15"/>',
    cat: () => '<rect x="22" y="34" width="56" height="52" rx="4" fill="#d6a15c" ' + S + '/><path d="M22 34 L50 20 L78 34" fill="#e9bf82" ' + S + '/>' +
      '<path d="M36 60 Q34 44 42 40 L44 50 L56 50 L58 40 Q66 44 64 60 Q64 72 50 72 Q36 72 36 60Z" fill="#f8fafc" ' + S + ' stroke-width="1.8"/><text x="50" y="66" text-anchor="middle" font-size="16" font-weight="900" fill="#2b2b2b" font-family="sans-serif">?</text>',
    twin: () => '<circle cx="32" cy="50" r="18" fill="#f0abfc" ' + S + '/><circle cx="68" cy="50" r="18" fill="#a5f3fc" ' + S + '/><path d="M44 50 Q50 40 56 50 Q50 60 44 50" fill="none" stroke="#c026d3" stroke-width="2.6"/>' +
      '<circle cx="32" cy="50" r="5" fill="#fff" ' + S + ' stroke-width="1.6"/><circle cx="68" cy="50" r="5" fill="#fff" ' + S + ' stroke-width="1.6"/>',
  };
  function art(kind, cls) { return '<svg class="' + (cls || 'art') + '" viewBox="0 0 100 96" aria-hidden="true">' + (ART[kind] || ART.knight)() + '</svg>'; }
  function chestArt(kind) {
    const body = kind === 'epic' ? '#a855f7' : '#3b82f6', lid = kind === 'epic' ? '#c084fc' : '#60a5fa', trim = '#f6c945';
    const wings = kind === 'epic' ? '<path d="M22 44 Q4 30 8 18 Q20 26 28 36 Z" fill="#fef3c7" ' + S + ' stroke-width="1.8"/><path d="M78 44 Q96 30 92 18 Q80 26 72 36 Z" fill="#fef3c7" ' + S + ' stroke-width="1.8"/>' : '';
    return '<svg class="chestArt" viewBox="0 0 100 80" aria-hidden="true">' + wings +
      '<path d="M18 36 Q18 16 50 16 Q82 16 82 36 Z" fill="' + lid + '" ' + S + '/>' +
      '<rect x="18" y="36" width="64" height="36" rx="4" fill="' + body + '" ' + S + '/>' +
      '<rect x="18" y="33" width="64" height="7" fill="' + trim + '" ' + S + ' stroke-width="1.8"/>' +
      '<path d="M30 18 L30 72 M70 18 L70 72" stroke="' + trim + '" stroke-width="5"/>' +
      '<rect x="43" y="34" width="14" height="16" rx="3" fill="#e5e7eb" ' + S + ' stroke-width="1.8"/><circle cx="50" cy="41" r="2.2" fill="#2b2b2b"/><path d="M50 43 L50 47" ' + S + ' stroke-width="1.8"/></svg>';
  }

  // ---------------- Collection view ----------------
  let collTab = 'cards', heroFilter = null, collToast = '', loadoutView = 'weapons';
  function fmt(n) { n = Math.round(n); return n >= 10000 ? (n / 1000).toFixed(1) + 'K' : String(n); }
  function headerHtml() {
    const p = P(), C = ensure();
    const lv = (p && p.level) || 1, xp = (p && p.xp) || 0;
    let need = 100; try { need = Math.round(80 * Math.pow(lv, 1.15)); } catch (e) {}
    return '<div class="a8Head"><div class="a8Lvl"><div class="a8LvlTop"><span class="crown">\u{1F451}</span><span>Level ' + lv + '</span></div>' +
      '<div class="a8Bar"><i style="width:' + Math.min(100, xp / need * 100).toFixed(1) + '%"></i></div>' +
      '<div class="a8Power">\u{1F680} ' + power().toLocaleString() + '</div></div>' +
      '<div class="a8Cur"><span class="a8Pill" id="a8Shards">\u{1F48E} ' + fmt((p && p.heroShardsA2) || 0) + '</span><span class="a8Pill" id="a8Coins">\u{1FA99} ' + fmt(C.coins) + '</span></div></div>';
  }
  function cardTile(c) {
    const C = ensure(), s = C.cards[c.id];
    const dim = heroFilter && c.hero !== heroFilter ? ' dim' : '';
    if (!s.unlocked) {
      return '<button class="a8Card ' + c.rarity + ' locked' + dim + '" data-a8-card="' + c.id + '" aria-label="' + esc(c.name) + ' (locked)">' + art(c.art) + '<span class="lockIco">\u{1F512}</span></button>';
    }
    const maxed = s.lv >= MAX_LV, need = needCopies(s.lv), ready = !maxed && s.copies >= need;
    const pct = maxed ? 100 : Math.min(100, s.copies / need * 100);
    return '<button class="a8Card ' + c.rarity + dim + '" data-a8-card="' + c.id + '" aria-label="' + esc(c.name) + '">' +
      '<span class="lvTag">Lv.' + s.lv + '</span><span class="chk">\u2714</span>' + (ready ? '<span class="up">\u2191</span>' : '') + art(c.art) +
      '<div class="cp' + (ready ? ' ready' : '') + '"><i style="width:' + pct.toFixed(0) + '%"></i><span>' + (maxed ? 'max.' : s.copies + '/' + need) + '</span></div></button>';
  }
  function heroesHtml() {
    const C = ensure();
    return '<div class="a8SecTitle">Selected Heroes</div><div class="a8Heroes">' + HEROES.map((h) =>
      '<button class="a8Hero' + (heroFilter === h.id ? ' on' : '') + '" data-a8-hero="' + h.id + '"><div class="nm">' + esc(h.name) + '</div>' + art(h.art, 'heroArt') + '<div class="lv">Lv.' + ((C.heroes[h.id] && C.heroes[h.id].lv) || 1) + '</div></button>').join('') + '</div>' +
      '<div class="a8HeroNote">' + (heroFilter ? esc(HEROES.find((h) => h.id === heroFilter).name) + ' cards highlighted · tap again to show all' : 'Tap a hero to highlight their cards') + '</div>';
  }
  function toggleHtml() {
    return '<div class="a8Toggle"><button class="' + (collTab === 'heroes' ? 'on' : '') + '" data-a8-tab="heroes">Heroes</button><button class="cards ' + (collTab === 'cards' ? 'on' : '') + '" data-a8-tab="cards">Cards</button></div>';
  }
  function cardsTabHtml() {
    const active = CARDS.filter((c) => ensure().cards[c.id].unlocked);
    let h = '<div class="a8SecTitle">Active Cards <span class="a8Info" title="Green arrow = enough copies to upgrade">?</span></div><div class="a8Grid" id="a8ActiveGrid">' + active.map(cardTile).join('') + '</div>';
    for (const hr of HEROES) {
      h += '<div class="a8HeroRow"><h4>' + esc(hr.name) + '\u2019s Cards</h4><div class="a8Grid">' + CARDS.filter((c) => c.hero === hr.id).map(cardTile).join('') + '</div></div>';
    }
    return h;
  }
  function heroesTabHtml() {
    const C = ensure();
    return '<div class="a8SecTitle">Heroes</div><div class="a8HeroList">' + HEROES.map((h) => {
      const hs = C.heroes[h.id] || { lv: 1, copies: 0 }, need = heroNeed(hs.lv), cost = heroCoins(hs.lv);
      const can = hs.copies >= need && C.coins >= cost;
      return '<div class="a8HeroBig" data-a8-hero="' + h.id + '">' + art(h.art, 'heroArt') + '<div class="grow"><b>' + esc(h.name) + '</b> <small>' + esc(h.role) + ' · Lv.' + hs.lv + ' · copies ' + hs.copies + '/' + need + '</small><small>' + esc(h.blurb) + '</small><small>Hero bonus: +2% per level to their Grid-Battler cards</small></div>' +
        '<button class="a8UpBtn" data-a8-heroup="' + h.id + '"' + (can ? '' : ' disabled') + '>\u2191 \u{1FA99}' + cost + '</button></div>';
    }).join('') + '</div>';
  }
  function renderCollection() {
    const el = document.getElementById('a8Collection'); if (!el) return;
    const sc = el.scrollTop;
    el.innerHTML = headerHtml() + heroesHtml() + toggleHtml() + (collToast ? '<div class="a8Toast">' + esc(collToast) + '</div>' : '') + (collTab === 'cards' ? cardsTabHtml() : heroesTabHtml());
    el.scrollTop = sc;
  }

  function decorateLoadout() {
    const ov = document.getElementById('coreLoadoutOverlayA4');
    if (!ov || ov.hidden || !document.getElementById('coreLoadoutScreen')) return;
    if (!ensure()) return;
    let tabs = ov.querySelector(':scope > .a8SubTabs');
    if (!tabs) {
      tabs = document.createElement('div'); tabs.className = 'a8SubTabs nbFont';
      ov.insertBefore(tabs, ov.firstChild);
    }
    const tHtml = '<button data-a8-view="collection" class="' + (loadoutView === 'collection' ? 'on' : '') + '">\u{1F9D9} Hero Collection</button><button data-a8-view="weapons" class="' + (loadoutView === 'weapons' ? 'on' : '') + '">\u{1F680} Weapon Loadout</button>';
    if (tabs.dataset.sig !== tHtml) { tabs.dataset.sig = tHtml; tabs.innerHTML = tHtml; }
    let coll = document.getElementById('a8Collection');
    if (!coll) { coll = document.createElement('div'); coll.id = 'a8Collection'; coll.className = 'nbFont'; ov.appendChild(coll); renderCollection(); }
    const wantHidden = loadoutView !== 'collection';
    if (coll.hidden !== wantHidden) coll.hidden = wantHidden;
    ov.classList.toggle('a8ShowColl', loadoutView === 'collection');
    if (ov.style.overflowY !== 'auto') ov.style.overflowY = 'auto';
  }

  // ---------------- Card detail modal ----------------
  let openCard = null, cardMsg = '';
  function statVal(base, lv) { return Math.round(base * (1 + 0.12 * (lv - 1))); }
  function openCardModal(id) {
    const C = ensure(), c = BY_ID[id]; if (!C || !c) return;
    const s = C.cards[id];
    if (!s.unlocked) { collToast = '\u{1F512} ' + c.name + ' is locked. Draw it from a Rare or Epic Chest in the Armory!'; renderCollection(); return; }
    openCard = id;
    let m = document.getElementById('a8CardModal');
    if (!m) { m = document.createElement('div'); m.id = 'a8CardModal'; m.className = 'nbFont'; document.body.appendChild(m); }
    m.hidden = false;
    renderCardModal();
  }
  function renderCardModal() {
    const m = document.getElementById('a8CardModal'); if (!m || !openCard) return;
    const C = ensure(), c = BY_ID[openCard], s = C.cards[openCard];
    const maxed = s.lv >= MAX_LV, need = needCopies(s.lv), cost = coinCost(c, s.lv);
    const hero = HEROES.find((h) => h.id === c.hero);
    const a0 = statVal(c.atk, s.lv), h0 = statVal(c.hp, s.lv);
    const a1 = maxed ? a0 : statVal(c.atk, s.lv + 1), h1 = maxed ? h0 : statVal(c.hp, s.lv + 1);
    const canUp = !maxed && s.copies >= need && C.coins >= cost;
    const bonus = c.grid ? '+' + Math.round((cardBonus(c.id) - 1) * 100) + '% ' + esc(c.gb) : (c.core ? 'Core socket card · collection Power' : 'Collection Power');
    m.innerHTML = '<div class="a8Sheet" role="dialog" aria-label="' + esc(c.name) + '"><button class="a8Close" data-a8-close="1" aria-label="Close">\u2715</button>' +
      '<div class="a8Rarity ' + c.rarity + '">' + c.rarity.toUpperCase() + '</div><div class="a8Title">' + esc(c.name) + '</div>' + art(c.art, 'big') +
      '<div class="a8StarRow"><span class="a8Star"><b>\u2605 ' + s.lv + '</b><span>' + (maxed ? 'max.' : s.copies + '/' + need) + '</span></span>' +
      '<span class="a8Star cards"><b>Copies</b><span>' + (maxed ? 'max.' : s.copies + '/' + need) + '</span></span></div>' +
      '<div class="a8Desc">' + esc(c.desc) + '</div>' +
      '<div class="a8Stats">' +
        '<div class="a8Stat"><span class="ico">\u{1F680}</span><div><small>Attack</small><b>' + a0 + (maxed ? '' : ' <em>+' + (a1 - a0) + '</em>') + '</b></div></div>' +
        '<div class="a8Stat"><span class="ico">\u2665</span><div><small>Health</small><b>' + h0 + (maxed ? '' : ' <em>+' + (h1 - h0) + '</em>') + '</b></div></div>' +
        '<div class="a8Stat"><span class="ico">\u{1F3F4}</span><div><small>Type</small><b>' + esc(c.type) + '</b></div></div>' +
        '<div class="a8Stat"><span class="ico">\u{1F451}</span><div><small>Hero</small><b>' + esc(hero.name) + '</b></div></div>' +
      '</div>' +
      (maxed ? '<div class="a8Cost"><span>Max level reached</span></div>' :
        '<div class="a8Cost"><span class="' + (C.coins < cost ? 'lack' : '') + '">\u{1FA99} ' + fmt(C.coins) + '/' + cost + '</span><span class="' + (s.copies < need ? 'lack' : '') + '">Copies ' + s.copies + '/' + need + '</span></div>') +
      '<button class="a8Upgrade" data-a8-upgrade="' + c.id + '"' + (canUp ? '' : ' disabled') + '>' + (maxed ? 'Maxed' : 'Upgrade') + '</button>' +
      '<div class="a8BonusNote">In battle: ' + bonus + '</div>' +
      '<div class="a8Msg" id="a8CardMsg">' + esc(cardMsg) + '</div></div>';
  }
  function upgradeCard(id) {
    const C = ensure(), c = BY_ID[id], s = C.cards[id]; if (!c || !s.unlocked) return false;
    if (s.lv >= MAX_LV) { cardMsg = 'Already max level.'; renderCardModal(); return false; }
    const need = needCopies(s.lv), cost = coinCost(c, s.lv);
    if (s.copies < need) { cardMsg = 'Need ' + need + ' copies (have ' + s.copies + ').'; renderCardModal(); return false; }
    if (C.coins < cost) { cardMsg = 'Need ' + cost + ' coins (have ' + C.coins + ').'; renderCardModal(); return false; }
    s.copies -= need; C.coins -= cost; s.lv += 1; save();
    cardMsg = c.name + ' upgraded to Lv.' + s.lv + '! Power ' + power().toLocaleString();
    renderCardModal(); renderCollection();
    return true;
  }
  function upgradeHero(id) {
    const C = ensure(), hs = C.heroes[id]; if (!hs) return false;
    const need = heroNeed(hs.lv), cost = heroCoins(hs.lv);
    if (hs.copies < need || C.coins < cost) { collToast = 'Need ' + need + ' hero copies and ' + cost + ' coins.'; renderCollection(); return false; }
    hs.copies -= need; C.coins -= cost; hs.lv += 1; save();
    collToast = HEROES.find((h) => h.id === id).name + ' upgraded to Lv.' + hs.lv + '!';
    renderCollection(); return true;
  }

  // ---------------- Rare / Epic pity chests ----------------
  let pendingFree = null;
  function chestSectionHtml() {
    const p = P(), C = ensure();
    const shards = (p && p.heroShardsA2) || 0;
    const chest = (kind, title, label) =>
      '<div class="a8Chest ' + kind + '" id="a8Chest_' + kind + '"><h4>' + title + '</h4><div class="pity" id="a8Pity_' + kind + '">' + C.pity[kind] + ' times until new<br>' + label + ' item</div>' + chestArt(kind) +
      '<div class="a8ChestBtns"><button class="a8Free" data-a8-free="' + kind + '"><span class="bang">!</span>\u{1F4DA} Free<small>1 Study Q</small></button>' +
      '<button class="a8Draw" data-a8-draw="' + kind + '">Draw 1<small>\u{1F48E} ' + (kind === 'epic' ? EPIC_COST : RARE_COST) + '</small></button></div></div>';
    return '<div class="a8ChestCur"><span class="a8Pill">\u{1F48E} ' + fmt(shards) + '</span><span class="a8Pill">\u{1FA99} ' + fmt(C.coins) + '</span></div>' +
      '<div class="a8DivTitle">Chests</div><div class="a8ChestGrid">' + chest('rare', 'Rare Chest', 'Rare') + chest('epic', 'Epic Chest', 'Epic') + '</div>' +
      '<div class="a8ChestNote">100% ad-free: "Free" = answer 1 Study Question. Chests award Card Copies, Hero Copies &amp; Coins for your Hero Collection.</div>';
  }
  function decorateArmory() {
    const ov = document.getElementById('coreArmoryA4');
    if (!ov || ov.hidden) return;
    const shell = ov.querySelector('.cdShellA4'); if (!shell || !ensure()) return;
    let sec = document.getElementById('a8Chests');
    if (!sec || !shell.contains(sec)) { sec = document.createElement('div'); sec.id = 'a8Chests'; sec.className = 'nbFont'; shell.appendChild(sec); }
    const html = chestSectionHtml();
    if (sec.dataset.sig !== html) { sec.dataset.sig = html; sec.innerHTML = html; }
  }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function drawChest(kind, paidBy) {
    const p = P(), C = ensure(); if (!C) return null;
    const isEpic = kind === 'epic';
    C.pity[kind] = Math.max(0, C.pity[kind] - 1);
    const pityHit = C.pity[kind] === 0;
    if (pityHit) C.pity[kind] = isEpic ? EPIC_PITY : RARE_PITY;
    const pulls = [];
    const n = isEpic ? 3 : 2;
    const grant = (c, copies) => {
      const s = C.cards[c.id], wasLocked = !s.unlocked;
      if (wasLocked) { s.unlocked = true; s.lv = Math.max(1, s.lv); }
      s.copies += copies;
      pulls.push({ id: c.id, copies, isNew: wasLocked });
    };
    if (pityHit) {
      const tier = isEpic ? 'epic' : 'rare';
      const locked = CARDS.filter((c) => c.rarity === tier && !C.cards[c.id].unlocked);
      const pool = locked.length ? locked : CARDS.filter((c) => c.rarity === tier);
      grant(pick(pool), isEpic ? 3 : 2);
    }
    for (let i = pulls.length; i < n; i++) {
      const r = Math.random();
      let tier = 'common';
      if (isEpic) tier = r < 0.3 ? 'epic' : (r < 0.75 ? 'rare' : 'common');
      else tier = r < 0.25 ? 'rare' : 'common';
      const pool = CARDS.filter((c) => c.rarity === tier);
      grant(pick(pool), 1 + Math.floor(Math.random() * (isEpic ? 3 : 2)));
    }
    let heroPull = null;
    if (Math.random() < (isEpic ? 0.6 : 0.3)) { const h = pick(HEROES); C.heroes[h.id].copies += isEpic ? 2 : 1; heroPull = { hero: h.id, copies: isEpic ? 2 : 1 }; }
    const coins = isEpic ? 300 + Math.floor(Math.random() * 200) : 100 + Math.floor(Math.random() * 100);
    C.coins += coins; C.draws = (C.draws || 0) + 1;
    save();
    const res = { kind, paidBy, pityHit, pulls, heroPull, coins, pity: C.pity[kind] };
    showPull(res);
    decorateArmory();
    if (document.getElementById('a8Collection')) renderCollection();
    return res;
  }
  function showPull(res) {
    let m = document.getElementById('a8PullModal');
    if (!m) { m = document.createElement('div'); m.id = 'a8PullModal'; m.className = 'nbFont'; document.body.appendChild(m); }
    const title = res.kind === 'epic' ? 'Epic Chest' : 'Rare Chest';
    m.hidden = false;
    m.innerHTML = '<div class="a8Sheet" role="dialog" aria-label="' + title + ' result"><button class="a8Close" data-a8-pullclose="1" aria-label="Close">\u2715</button>' +
      chestArt(res.kind).replace('class="chestArt"', 'class="big"') + '<div class="a8Title" style="font-size:24px">' + title + ' opened!</div>' +
      '<div class="a8Desc" style="font-size:13px">' + esc(res.paidBy) + (res.pityHit ? ' · <b>Pity reached: guaranteed new ' + (res.kind === 'epic' ? 'Epic' : 'Rare') + '!</b>' : '') + '</div>' +
      '<div class="a8PullList">' + res.pulls.map((x) => { const c = BY_ID[x.id]; return '<div class="a8Pull ' + c.rarity + '">' + (x.isNew ? '<span class="newTag">NEW</span>' : '') + art(c.art) + esc(c.name) + '<br>+' + x.copies + ' copies</div>'; }).join('') +
      (res.heroPull ? '<div class="a8Pull epic">' + art(HEROES.find((h) => h.id === res.heroPull.hero).art) + esc(HEROES.find((h) => h.id === res.heroPull.hero).name) + '<br>+' + res.heroPull.copies + ' hero</div>' : '') + '</div>' +
      '<div class="a8Cost"><span>\u{1FA99} +' + res.coins + ' Coins</span></div>' +
      '<button class="a8Upgrade" data-a8-pullclose="1" style="font-size:20px">Collect</button></div>';
  }
  function payDraw(kind) {
    const p = P(); if (!p) return;
    const cost = kind === 'epic' ? EPIC_COST : RARE_COST;
    if ((p.heroShardsA2 || 0) < cost) {
      const sec = document.getElementById('a8Chests');
      if (sec) { const n = sec.querySelector('.a8ChestNote'); if (n) n.textContent = 'Need ' + cost + ' \u{1F48E} Shards. Try Free · 1 Study Q instead!'; }
      return;
    }
    p.heroShardsA2 -= cost;
    drawChest(kind, 'Paid ' + cost + ' Shards');
  }
  function freeDraw(kind) {
    if (!(window.__TD && __TD.askStudyQ)) return;
    pendingFree = kind;
    __TD.askStudyQ('Free ' + (kind === 'epic' ? 'Epic' : 'Rare') + ' Chest', 'Answer 1 study question to open this chest for free (ad-free)!', () => {
      const k = pendingFree; pendingFree = null;
      if (k) drawChest(k, 'Free · 1 Study Q');
    });
  }

  // ---------------- Events ----------------
  document.addEventListener('click', (ev) => {
    const t = ev.target;
    const v = t.closest('[data-a8-view]');
    if (v) { ev.preventDefault(); loadoutView = v.dataset.a8View; decorateLoadout(); return; }
    const tab = t.closest('[data-a8-tab]');
    if (tab) { ev.preventDefault(); collTab = tab.dataset.a8Tab; collToast = ''; renderCollection(); return; }
    const hu = t.closest('[data-a8-heroup]');
    if (hu) { ev.preventDefault(); ev.stopPropagation(); upgradeHero(hu.dataset.a8Heroup); return; }
    const h = t.closest('[data-a8-hero]');
    if (h) { ev.preventDefault(); heroFilter = heroFilter === h.dataset.a8Hero ? null : h.dataset.a8Hero; if (collTab !== 'cards' && h.classList.contains('a8Hero')) collTab = 'cards'; renderCollection(); return; }
    const cd = t.closest('[data-a8-card]');
    if (cd) { ev.preventDefault(); cardMsg = ''; openCardModal(cd.dataset.a8Card); return; }
    if (t.closest('[data-a8-close]') || (t.id === 'a8CardModal')) { const m = document.getElementById('a8CardModal'); if (m) m.hidden = true; openCard = null; renderCollection(); return; }
    const up = t.closest('[data-a8-upgrade]');
    if (up) { ev.preventDefault(); upgradeCard(up.dataset.a8Upgrade); return; }
    const d = t.closest('[data-a8-draw]');
    if (d) { ev.preventDefault(); payDraw(d.dataset.a8Draw); return; }
    const f = t.closest('[data-a8-free]');
    if (f) { ev.preventDefault(); freeDraw(f.dataset.a8Free); return; }
    if (t.closest('[data-a8-pullclose]') || t.id === 'a8PullModal') { const m = document.getElementById('a8PullModal'); if (m) m.hidden = true; return; }
    // Bottom-nav Loadout tap opens the Hero Collection by default; re-render happens in core_defense first.
    if (t.closest('#bottomNavA4 [data-bnav="loadout"]')) { loadoutView = 'weapons'; setTimeout(decorateLoadout, 0); }
  }, false);

  let moBusy = false;
  const mo = new MutationObserver(() => {
    if (moBusy) return;
    moBusy = true;
    try { decorateLoadout(); decorateArmory(); } finally { moBusy = false; }
  });
  const start = () => {
    mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
    decorateLoadout(); decorateArmory();
    const expose = () => {
      if (!window.__TD) { setTimeout(expose, 80); return; }
      window.__TD.collectionA8 = {
        state: () => JSON.parse(JSON.stringify(ensure())),
        power, cardBonus, gridBonus,
        open: () => { loadoutView = 'collection'; if (__TD.core && __TD.core.switchTab) __TD.core.switchTab('loadout'); decorateLoadout(); },
        view: (v) => { loadoutView = v; decorateLoadout(); },
        showCard: (id) => { cardMsg = ''; openCardModal(id); },
        upgrade: (id) => upgradeCard(id),
        draw: (kind, free) => { if (free) drawChest(kind, 'Free · 1 Study Q'); else payDraw(kind); },
        setPity: (kind, n) => { const C = ensure(); C.pity[kind] = n; save(); decorateArmory(); },
        addCoins: (n) => { const C = ensure(); C.coins += n; save(); },
        cards: () => CARDS.map((c) => c.id),
      };
    };
    expose();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
