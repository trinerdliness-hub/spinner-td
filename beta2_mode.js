/* Spinner TD · Beta 2 prototype (local, not pushed). Playable break-time Data Server game (no study questions in Beta 2).
   Beta 1 code paths are never modified; Beta 2 only intercepts launch taps while 'beta2' is selected. */
(function () {
  'use strict';
  const MODE_KEY = 'spinner-td-beta-mode-v1';
  const getMode = () => { try { return localStorage.getItem(MODE_KEY) === 'beta2' ? 'beta2' : 'beta1'; } catch (e) { return 'beta1'; } };
  const setMode = (m) => { try { localStorage.setItem(MODE_KEY, m === 'beta2' ? 'beta2' : 'beta1'); } catch (e) {} syncChrome(); };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ---------------- Neutral crew hook (Beta 7 · Nozama Support Specialists) ----------------
  window.__CREW = window.__CREW || {
    BRAND_NAME: 'Nozama',
    getCrewModifiers: () => ({ cooldownMult: 1, synergyProcBonus: 0, upgradeDiscount: 0, waveCoinBonus: 0, freeMovesPerWave: 0, critBonus: 0, studyXpBonus: 0, coreHealBonus: 0, surgeShieldHits: 0 }),
  };

  // ---------------- Roster (approved Beta 2 blueprint) ----------------
  const CLASSES = {
    firewall_brute: { name: 'Firewall Brute', prime: 'STR', node: '01', col: '#F59E0B' },
    sysadmin: { name: 'SysAdmin', prime: 'WIS', node: '02', col: '#22E58B' },
    netmage: { name: 'NetMage', prime: 'INT', node: '03', col: '#A78BFA' },
  };
  const BASICS = [
    { id: 'spike', name: 'Spike Trap', short: 'SPIKE TRAP', cat: 'Close / Trap', range: 1.2, rl: '1.2', cost: 40, lv: 1, role: 'Frontline stopper; throttles lane traffic' },
    { id: 'pulse', name: 'Pulse Turret', short: 'PULSE TURRET', cat: 'Mid / Core DPS', range: 2.8, rl: '2.8', cost: 55, lv: 1, role: 'Steady single-target DPS for lane bends' },
    { id: 'longbow', name: 'Longbow Relay', short: 'LONGBOW RELAY', cat: 'Long / Sniper', range: 4.8, rl: '4.8', cost: 70, lv: 1, role: 'Deep-rack sniper module; clears backline threats' },
  ];
  const KITS = {
    firewall_brute: [
      { id: 'barricade', name: 'Blast Barricade', short: 'BLAST BARRICADE', cat: 'Close / Trap', range: 1.5, rl: '1.5', cost: 75, lv: 2, role: 'Armored stopper; AoE knockback pulse' },
      { id: 'coredump', name: 'Core Dump Cannon', short: 'CORE DUMP', cat: 'Long / Payoff', range: 5.0, rl: '5.0', cost: 110, lv: 4, role: 'Piercing shockwave when traps expire' },
      { id: 'flak', name: 'Flak Mortar', short: 'FLAK MORTAR', cat: 'Long / Splash', range: 4.6, rl: '4.6', cost: 120, lv: 6, role: 'Lobs armor-shredding shells from the backline' },
      { id: 'bastion', name: 'Bastion Dreadnought', short: 'BASTION DREAD', cat: 'Unique Heroic', range: 4.2, rl: '4.2', cost: 200, lv: 9, cap: true, role: 'Twin-barrel siege platform; scales with front line' },
    ],
    sysadmin: [
      { id: 'crane', name: 'Hot-Swap Crane', short: 'HOT-SWAP CRANE', cat: 'Support / Relocator', range: 9, rl: 'BOARD', cost: 80, lv: 2, crane: true, role: 'Moves one locked module once per wave' },
      { id: 'beacon', name: 'Patch Beacon', short: 'PATCH BEACON', cat: 'Mid / Aura', range: 2.25, rl: '2.25', cost: 90, lv: 4, role: 'Boosts neighbors, clears debuffs, heals Core' },
      { id: 'breaker', name: 'Tile Breaker', short: 'TILE BREAKER', cat: 'Utility / Economy', range: 1.5, rl: 'ADJ', cost: 100, lv: 6, role: 'Unbolts shielded bays at a discount' },
      { id: 'nexus', name: 'Root Access Nexus', short: 'ROOT NEXUS', cat: 'Unique Heroic', range: 3.5, rl: '3.5', cost: 200, lv: 9, cap: true, role: 'Links nearby modules into one shared grid' },
    ],
    netmage: [
      { id: 'daemon', name: 'Zombie Daemon', short: 'ZOMBIE DAEMON', cat: 'Close / Spawner', range: 2.4, rl: '2.4', cost: 70, lv: 2, role: 'Spawns decoy packets that march upstream' },
      { id: 'mirror', name: 'Packet Mirror', short: 'PACKET MIRROR', cat: 'Mid / Multiplier', range: 1.5, rl: 'ORTHO', cost: 95, lv: 4, role: 'Clones adjacent spawns or mirrors shots' },
      { id: 'arc', name: 'Arc Conduit', short: 'ARC CONDUIT', cat: 'Long / Chain', range: 4.5, rl: '4.5', cost: 115, lv: 6, role: 'Chained arcs; extra jumps on Mirror procs' },
      { id: 'forkbomb', name: 'Fork-Bomb Singularity', short: 'FORK-BOMB', cat: 'Unique Heroic', range: 5.0, rl: '5.0', cost: 200, lv: 9, cap: true, role: 'Overflow spawns become board-wide blasts' },
    ],
  };

  // ---------------- Inline SVG hardware art ----------------
  const svg = (vb, body, cls) => '<svg class="' + (cls || 'b2I') + '" viewBox="' + vb + '" aria-hidden="true" focusable="false">' + body + '</svg>';
  const I = {
    home: svg('0 0 16 16', '<path d="M2.5 7.5 8 2.8l5.5 4.7V13.5H9.6V10H6.4v3.5H2.5z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>'),
    cycle: svg('0 0 12 12', '<path d="M2 4h7l-2-2M10 8H3l2 2" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>'),
    lock: svg('0 0 12 12', '<rect x="2.5" y="5.2" width="7" height="5.3" rx="1" fill="currentColor"/><path d="M4 5.2V3.8a2 2 0 0 1 4 0v1.4" fill="none" stroke="currentColor" stroke-width="1.3"/>'),
    coin: svg('0 0 10 10', '<path d="M5 .8 8.8 3v4L5 9.2 1.2 7V3z" fill="none" stroke="currentColor" stroke-width="1.2"/><circle cx="5" cy="5" r="1.3" fill="currentColor"/>'),
    bolt: svg('0 0 10 10', '<circle cx="5" cy="5" r="4" fill="#0A111D" stroke="#94A3B8" stroke-width="1.2"/><path d="M3 5h4M5 3v4" stroke="#CBD5E1" stroke-width="1.1"/>'),
    wrench: svg('0 0 32 32', '<path d="M20.5 4.2a7 7 0 0 0-8.6 9L4.6 20.5a2.6 2.6 0 0 0 0 3.7l3.2 3.2a2.6 2.6 0 0 0 3.7 0l7.3-7.3a7 7 0 0 0 9-8.6l-4.2 4.2-3.6-.9-.9-3.6z" fill="#16233A" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><circle cx="9" cy="23" r="1.5" fill="currentColor"/>'),
    screw: svg('0 0 8 8', '<circle cx="4" cy="4" r="3.2" fill="#2A3548" stroke="#7C8BA3" stroke-width=".8"/><path d="M2.3 4h3.4" stroke="#0A111D" stroke-width="1.1"/>', 'b2Screw'),
  };

  // Module glyphs drawn in a 32x32 box. Each is a distinct hardware silhouette.
  const G = {
    spike: '<path d="M6 24h20v3H6z" fill="currentColor" opacity=".55"/><path d="M7 24l3-11 3 11M13 24l3-15 3 15M19 24l3-11 3 11" fill="#0B1626" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>',
    pulse: '<circle cx="16" cy="18" r="8" fill="#0B1626" stroke="currentColor" stroke-width="1.6"/><rect x="14" y="4" width="4" height="12" rx="1" fill="currentColor"/><circle cx="16" cy="18" r="3" fill="currentColor"/><path d="M6 18h2M24 18h2M16 26v2" stroke="currentColor" stroke-width="1.5"/>',
    longbow: '<path d="M16 27V13" stroke="currentColor" stroke-width="2"/><path d="M10 27h12" stroke="currentColor" stroke-width="2"/><path d="M8 9a11 11 0 0 0 16 0" fill="#0B1626" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="M16 13V6" stroke="currentColor" stroke-width="1.5"/><circle cx="16" cy="5.5" r="2" fill="currentColor"/><path d="M11 21h10" stroke="currentColor" stroke-width="1.3" opacity=".7"/>',
    barricade: '<path d="M16 4l10 4v8c0 6-4.5 10-10 12C10.5 26 6 22 6 16V8z" fill="#0B1626" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M10 12h12M10 17h12M12 22h8" stroke="currentColor" stroke-width="1.6"/>',
    coredump: '<rect x="6" y="16" width="20" height="11" rx="2" fill="#0B1626" stroke="currentColor" stroke-width="1.6"/><path d="M11 16l6-11 5 2.5-5 8.5z" fill="currentColor" opacity=".85"/><path d="M10 21.5h3M15 21.5h3M20 21.5h2" stroke="currentColor" stroke-width="1.8"/>',
    flak: '<path d="M7 27h18l-3-7H10z" fill="#0B1626" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M12 20l5-13 5 2-4 11z" fill="#0B1626" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><circle cx="25" cy="6" r="1.8" fill="currentColor"/><circle cx="27" cy="11" r="1.2" fill="currentColor"/><circle cx="21" cy="3.5" r="1.2" fill="currentColor"/>',
    bastion: '<path d="M5 26V13l4-3h14l4 3v13z" fill="#0B1626" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><rect x="10" y="3" width="3.5" height="8" fill="currentColor"/><rect x="18.5" y="3" width="3.5" height="8" fill="currentColor"/><path d="M9 17h14M9 21h14" stroke="currentColor" stroke-width="1.5"/><rect x="14" y="15" width="4" height="8" fill="currentColor"/>',
    crane: '<path d="M9 27V6h15v4" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M9 11l6-5" stroke="currentColor" stroke-width="1.3"/><path d="M5 27h9" stroke="currentColor" stroke-width="2"/><path d="M24 10v5" stroke="currentColor" stroke-width="1.2"/><rect x="19" y="15" width="10" height="8" rx="1" fill="#0B1626" stroke="currentColor" stroke-width="1.6"/><path d="M21.5 19h5" stroke="currentColor" stroke-width="1.3"/>',
    beacon: '<path d="M12 27l4-14 4 14z" fill="#0B1626" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><circle cx="16" cy="11" r="2.6" fill="currentColor"/><path d="M10.5 6.5a8 8 0 0 0 0 9M21.5 6.5a8 8 0 0 1 0 9M7 4a12 12 0 0 0 0 14M25 4a12 12 0 0 1 0 14" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>',
    breaker: '<rect x="5" y="18" width="10" height="9" rx="1" fill="#0B1626" stroke="currentColor" stroke-width="1.5"/><rect x="18" y="20" width="9" height="7" rx="1" fill="#0B1626" stroke="currentColor" stroke-width="1.5"/><path d="M13 4h6v8l-3 5-3-5z" fill="currentColor"/>',
    nexus: '<path d="M16 4l10.5 6v12L16 28 5.5 22V10z" fill="#0B1626" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M16 16V8M16 16l7 4M16 16l-7 4" stroke="currentColor" stroke-width="1.4"/><circle cx="16" cy="16" r="3" fill="currentColor"/><circle cx="16" cy="8" r="1.6" fill="currentColor"/><circle cx="23" cy="20" r="1.6" fill="currentColor"/><circle cx="9" cy="20" r="1.6" fill="currentColor"/>',
    daemon: '<rect x="7" y="7" width="18" height="16" rx="3" fill="#0B1626" stroke="currentColor" stroke-width="1.7"/><rect x="10.5" y="12" width="4" height="3" fill="currentColor"/><rect x="17.5" y="12" width="4" height="3" fill="currentColor"/><path d="M11 19h10" stroke="currentColor" stroke-width="1.4" stroke-dasharray="2 1.5"/><path d="M10 23v4M14 23v3M18 23v3M22 23v4M16 7V3.5" stroke="currentColor" stroke-width="1.5"/><circle cx="16" cy="3.5" r="1.5" fill="currentColor"/>',
    mirror: '<path d="M16 4v24" stroke="currentColor" stroke-width="2"/><path d="M13 8 5 16l8 8z" fill="#0B1626" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M19 8l8 8-8 8z" fill="currentColor" opacity=".75"/>',
    arc: '<path d="M8 27V15M24 27V15" stroke="currentColor" stroke-width="2"/><circle cx="8" cy="13" r="3" fill="#0B1626" stroke="currentColor" stroke-width="1.6"/><circle cx="24" cy="13" r="3" fill="#0B1626" stroke="currentColor" stroke-width="1.6"/><path d="M10 10l4-5 3 5 4-4 2 4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M5 27h6M21 27h6" stroke="currentColor" stroke-width="2"/>',
    forkbomb: '<circle cx="16" cy="16" r="11" fill="#0B1626" stroke="currentColor" stroke-width="1.6"/><path d="M16 25v-8l-6-6M16 17l6-6M10 11V8M10 11H7M22 11V8M22 11h3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><circle cx="16" cy="17" r="2.6" fill="currentColor"/>',
  };
  const unitCol = (u) => u.cap ? '#FBBF24' : BASICS.indexOf(u) >= 0 ? '#38BDF8' : CLASSES[S.cls].col;
  function chipSvg(u) {
    let pins = '';
    for (let i = 0; i < 4; i++) {
      const p = 10 + i * 6.6;
      pins += 'M' + p + ' 2v4M' + p + ' 34v4M2 ' + p + 'h4M34 ' + p + 'h4';
    }
    return svg('0 0 40 40',
      '<path d="' + pins + '" stroke="#C9A227" stroke-width="1.6" opacity=".75"/>' +
      chipBase() +
      '<rect x="8.5" y="8.5" width="23" height="23" rx="1.5" fill="none" stroke="currentColor" stroke-opacity=".25"/>' +
      '<g transform="translate(8 8) scale(.75)">' + G[u.id] + '</g>', 'b2Chip');
  }
  // beta.8c: class flavor on the chip base (tier ramp stays shared).
  function chipBase() {
    const c = S && S.cls;
    if (c === 'firewall_brute') return '<rect class="b2ChipBase" x="6" y="6" width="28" height="28" rx="0" fill="#1F2937" stroke="currentColor" stroke-width="1.3"/>' +
      '<path class="b2Hatch" d="M8 30l8-8M8 22l16-16M14 34l18-18M24 34l10-10M8 34l4-4" stroke="#F97316" stroke-opacity=".12" stroke-width="2.2"/>';
    if (c === 'sysadmin') return '<rect class="b2ChipBase" x="6" y="6" width="28" height="28" rx="4.5" fill="#0B2A22" stroke="currentColor" stroke-width="1.3"/>';
    if (c === 'netmage') return '<path class="b2ChipBase" d="M9 6h19l6 6v19a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3V9a3 3 0 0 1 3-3z" fill="#1E1033" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/>';
    return '<rect class="b2ChipBase" x="6" y="6" width="28" height="28" rx="3" fill="#0C1626" stroke="currentColor" stroke-width="1.3"/>';
  }
  // beta.8c: tier + class decorations layered on a seated module (pointer-events none).
  function tierFx(m) {
    const t = m.tier, c = S.cls;
    let h = '<span class="b2TierFx" aria-hidden="true">';
    const pos = ['tl', 'tr', 'bl', 'br'];
    for (let i = 0; i < t; i++) h += '<i class="b2Tp ' + pos[i] + '"></i>';
    if (t >= 2) h += '<i class="b2PinStubs"></i>';
    if (t >= 3) h += '<i class="b2FinTop"></i>';
    if (t >= 4) h += '<i class="b2T4Ring"></i><i class="b2T4Core"></i>';
    if (t >= 3 && c === 'firewall_brute') h += '<i class="b2Armor"></i>';
    if (t >= 3 && c === 'sysadmin') h += '<i class="b2Air"></i>';
    if (t >= 3 && c === 'netmage') h += '<i class="b2Orbit' + (t >= 4 ? ' ride' : '') + '"><b></b><b></b></i>';
    return h + '</span>';
  }

  const glyph = (u) => svg('0 0 32 32', G[u.id], 'b2Glyph');

  function portSvg(kind) {
    if (kind === 'sfp') {
      return svg('0 0 40 26',
        '<rect x="1" y="3" width="38" height="20" rx="2" fill="#1A2433" stroke="#64748B" stroke-width="1.2"/>' +
        '<rect x="4" y="6" width="32" height="14" rx="1" fill="#03060B"/>' +
        '<rect x="7" y="9" width="11" height="8" rx="1" fill="#0F1B2B" stroke="currentColor" stroke-width="1"/>' +
        '<rect x="22" y="9" width="11" height="8" rx="1" fill="#0F1B2B" stroke="currentColor" stroke-width="1"/>' +
        '<circle cx="12.5" cy="13" r="1.8" fill="currentColor"/><circle cx="27.5" cy="13" r="1.8" fill="currentColor"/>' +
        '<path d="M4 23v2h32v-2" fill="none" stroke="#64748B" stroke-width="1.2"/>', 'b2Jack');
    }
    let pins = '';
    for (let i = 0; i < 8; i++) pins += '<rect x="' + (9 + i * 2.9) + '" y="7" width="1.5" height="5" fill="#D4A72C"/>';
    return svg('0 0 40 26',
      '<rect x="3" y="1" width="34" height="24" rx="2" fill="#1A2433" stroke="#64748B" stroke-width="1.2"/>' +
      '<path d="M7 5h26v13h-7v4h-12v-4H7z" fill="#03060B" stroke="#334155" stroke-width=".8"/>' + pins, 'b2Jack');
  }

  function fanSvg(i) {
    let blades = '';
    for (let b = 0; b < 7; b++) blades += '<path transform="rotate(' + (b * 360 / 7) + ' 20 20)" d="M20 20c-1-6 1-11 5-13 2 4 1 9-3 13z" fill="#2B3B52" stroke="#7DD3FC" stroke-opacity=".55" stroke-width=".7"/>';
    return svg('0 0 40 40',
      '<rect x="1" y="1" width="38" height="38" rx="5" fill="#0B1320" stroke="#24344C"/>' +
      '<circle cx="20" cy="20" r="17" fill="#050910" stroke="#1E3A55" stroke-width="1.2"/>' +
      '<g class="b2Blades" style="animation-duration:' + (1.1 + i * 0.17) + 's">' + blades + '</g>' +
      '<circle class="b2HubR b2HubR1" cx="20" cy="20" r="6.6" fill="none" stroke="#94A3B8" stroke-width=".9"/>' +
      '<circle class="b2HubR b2HubR2" cx="20" cy="20" r="8.2" fill="none" stroke="#CBD5E1" stroke-width=".8"/>' +
      '<circle class="b2FanStage" cx="20" cy="20" r="18.2" fill="none" stroke="#F59E0B" stroke-width="1.4"/>' +
      '<circle cx="20" cy="20" r="5" fill="#111C2D" stroke="#38BDF8" stroke-width="1"/>' +
      '<circle cx="20" cy="20" r="1.6" fill="#38BDF8"/>' +
      '<circle cx="4.5" cy="4.5" r="1" fill="#475569"/><circle cx="35.5" cy="4.5" r="1" fill="#475569"/><circle cx="4.5" cy="35.5" r="1" fill="#475569"/><circle cx="35.5" cy="35.5" r="1" fill="#475569"/>', 'b2Fan');
  }
  function heatsinkSvg() {
    let fins = '';
    const slv = Math.max(0, Math.min(5, (S && S.hw && S.hw.heatsinkLv) || 0));
    const nf = Math.min(14, 6 + 2 * slv);
    const fw = Math.max(1.1, Math.min(2.2, 34 / nf * 0.55));
    for (let i = 0; i < nf; i++) fins += '<rect class="b2FinR" x="' + (3 + i * (36 - fw) / (nf - 1)).toFixed(2) + '" y="4" width="' + fw.toFixed(2) + '" height="40" rx=".6" fill="url(#b2Fin)"/>';
    const mix = Math.min(1, slv / 4);
    const tint = 'rgb(' + Math.round(100 + (203 - 100) * mix) + ',' + Math.round(116 + (213 - 116) * mix) + ',' + Math.round(139 + (225 - 139) * mix) + ')';
    return svg('0 0 42 54',
      '<defs><linearGradient id="b2Fin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + tint + '"/><stop offset=".55" stop-color="' + tint + '" stop-opacity=".8"/><stop offset="1" stop-color="#F59E0B"/></linearGradient>' +
      '<linearGradient id="b2Heat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FB7185" stop-opacity="0"/><stop offset="1" stop-color="#FB7185" stop-opacity=".55"/></linearGradient></defs>' +
      '<rect x="1" y="2" width="40" height="46" rx="2" fill="#0A111D" stroke="#1B2A41"/>' + fins +
      '<rect x="2" y="20" width="38" height="26" fill="url(#b2Heat)"/>' +
      '<path d="M12 48V14M30 48V14" stroke="#C27A3A" stroke-width="2.4" stroke-linecap="round" opacity=".9"/>' +
      '<rect x="2" y="44" width="38" height="6" rx="1" fill="#475569" stroke="#94A3B8" stroke-width=".6"/>', 'b2Sink');
  }
  const scopeSvg = svg('0 0 42 24',
    '<rect x=".5" y=".5" width="41" height="23" rx="2" fill="#03100C" stroke="#14532D"/>' +
    '<path d="M10.5 1v22M21 1v22M31.5 1v22M1 12h40" stroke="#14532D" stroke-width=".6"/>' +
    '<path d="M2 12c3-9 6-9 9.5 0s6.5 9 9.5 0 6.5-9 9.5 0 6.5 9 9.5 0" fill="none" stroke="#22E58B" stroke-opacity=".3" stroke-width="1.3"/>' +
    '<path class="b2WaveLine" d="M2 12c3-9 6-9 9.5 0s6.5 9 9.5 0 6.5-9 9.5 0 6.5 9 9.5 0" fill="none" stroke="#22E58B" stroke-width="1.3"/>', 'b2Scope');

  const coreSvg = svg('0 0 40 40',
    '<rect x="1.5" y="1.5" width="37" height="37" rx="3" fill="#0B1A14" stroke="#22E58B" stroke-width="1.3"/>' +
    '<rect x="5" y="5" width="30" height="30" rx="2" fill="none" stroke="#C9A227" stroke-width="2" stroke-dasharray="1.2 1.8"/>' +
    '<rect x="9" y="9" width="22" height="22" rx="2" fill="#1E293B" stroke="#94A3B8"/>' +
    '<rect x="13" y="13" width="6" height="6" fill="#22E58B" opacity=".9"/><rect x="21" y="13" width="6" height="6" fill="#22E58B" opacity=".6"/>' +
    '<rect x="13" y="21" width="6" height="6" fill="#22E58B" opacity=".6"/><rect x="21" y="21" width="6" height="6" fill="#22E58B" opacity=".9"/>', 'b2CoreChip');

  const baySvg = svg('0 0 40 40',
    '<defs><linearGradient id="b2Metal" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3A4556"/><stop offset=".5" stop-color="#232C3A"/><stop offset="1" stop-color="#323D4E"/></linearGradient></defs>' +
    '<rect x="1" y="1" width="38" height="38" rx="3" fill="url(#b2Metal)" stroke="#5B677A"/>' +
    '<path d="M4 9h32M4 13h32M4 27h32M4 31h32" stroke="#fff" stroke-opacity=".04"/>' +
    '<g opacity=".85"><rect x="9" y="4" width="22" height="3.2" fill="#F59E0B"/><path d="M11 7.2l3-3.2M16 7.2l3-3.2M21 7.2l3-3.2M26 7.2l3-3.2" stroke="#111827" stroke-width="1.8"/>' +
    '<rect x="9" y="32.8" width="22" height="3.2" fill="#F59E0B"/><path d="M11 36l3-3.2M16 36l3-3.2M21 36l3-3.2M26 36l3-3.2" stroke="#111827" stroke-width="1.8"/></g>' +
    [[5, 5], [35, 5], [5, 35], [35, 35]].map((p) => '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="2.3" fill="#111827" stroke="#94A3B8" stroke-width=".8"/><path d="M' + (p[0] - 1.3) + ' ' + p[1] + 'h2.6" stroke="#94A3B8" stroke-width=".8"/>').join(''), 'b2Plate');

  // ---------------- Board: 8x8 PCB, four ingress lanes into the CPU core ----------------
  const N = 8;
  const CORE = [7, 3];
  const PORTS = [
    { id: '22', name: 'SSH', jack: 'rj45', col: '#22D3EE', lane: [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2], [3, 2], [4, 2], [4, 3], [5, 3], [6, 3], [7, 3]],
      note: 'PORT 22 · SSH · Fast Intruder packets · low HP, high speed' },
    { id: '53', name: 'DNS', jack: 'sfp', col: '#34D399', lane: [[0, 2], [1, 2], [2, 2], [3, 2], [4, 2], [4, 3], [5, 3], [6, 3], [7, 3]],
      note: 'PORT 53 · DNS · Swarm Flood packets · cheap clusters' },
    { id: '80', name: 'HTTP', jack: 'rj45', col: '#60A5FA', lane: [[0, 5], [1, 5], [2, 5], [3, 5], [3, 4], [4, 4], [4, 3], [5, 3], [6, 3], [7, 3]],
      note: 'PORT 80 · HTTP · Standard Traffic packets · balanced' },
    { id: '443', name: 'HTTPS', jack: 'sfp', col: '#F59E0B', daily: true, lane: [[0, 7], [1, 7], [2, 7], [3, 7], [4, 7], [4, 6], [5, 6], [6, 6], [6, 5], [6, 4], [6, 3], [7, 3]],
      note: 'PORT 443 · DAILY QUEST · Armored Encrypted Bursts · +25% credits · boss on waves 4 & 8' },
  ];
  const LOCKED0 = [[0, 3], [1, 1], [3, 0], [2, 4], [5, 1], [7, 6], [5, 4]];
  const key = (r, c) => r + ',' + c;
  const pathSet = new Set();
  const laneOf = {};
  PORTS.forEach((p) => p.lane.forEach((q) => { const k = key(q[0], q[1]); pathSet.add(k); if (!laneOf[k] || p.daily) laneOf[k] = p; }));
  const CORE_K = key(CORE[0], CORE[1]);


  // ---------------- Combat tables ----------------
  const MAX_WAVES = 8, MAX_STAGES = 12;
  const PSU_BASE = 240, PSU_CAP0 = 950, PSU_UP = 250, PSU_UP_COST = 60;
  const PSU_RUN_COSTS = [60, 90, 135, 200, 280], PSU_RUN_CAPS = [2, 3, 3, 4, 4, 5];
  const FANS_RUN_COSTS = [45, 70, 105, 150, 205, 270], FANS_RUN_CAPS = [3, 4, 4, 5, 5, 6], FANS_RUN_STEP = 0.18;
  const SINK_RUN_COSTS = [50, 80, 120, 170, 230], SINK_RUN_CAPS = [2, 3, 3, 4, 4, 5], SINK_RUN_STEP = 4;
  const OC_RUN_COST = 85;
  const TEMP_IDLE = 42, TEMP_LIMIT = 85;
  const RME_CD = 12, RME_FLUSH = 22, RME_OC = 4;
  const DECOY_CAP = 40, OVERLOAD_CAP = 25;
  const ENEMY_CAP = 160, SHOT_CAP = 220, FX_CAP = 180;
  const STEP = 1 / 30;

  // ---------------- Persistent Beta 2 progression & Hardware Lab ----------------
  const PROG_KEY = 'spinner-td-b2-prog-v1';
  // ---------------- beta.8h/8i: tutorial pre-stages (Stage 1 basic unit only) ----------------
  // Progress lives in its own key so the existing Server Board save is never rewritten for it.
  const PRE_KEY = 'spinner-td-b2-pre-v1';
  const PRE_COUNT = 6, PRE_WAVES_N = 3, PRE_HP = 0.45;
  // beta.8i: each class's pre-stages use its Stage 1 basic (BASICS are universal; mapped by role: Brute close, SysAdmin mid, NetMage long).
  const PRE_UNIT = { firewall_brute: 'spike', sysadmin: 'pulse', netmage: 'longbow' };
  const PRE_INFO = [
    null,
    { name: 'PLACE', line: 'Place your first unit on a gold port. Copies are fine: build as many as you can afford.' },
    { name: 'UPGRADE', line: 'Credits here only cover one upgrade. Tap your tower and upgrade it before the wave.' },
    { name: 'MOVE & SELL', line: 'A tower sits in the corner, offline and off the lanes. MOVE it to a gold port, or SELL it and rebuild.' },
    { name: 'HEAT', line: 'Dense waves heat the board. At the limit it throttles (-25% fire). Tap RME to cool.' },
    { name: 'PSU & BOOSTS', line: 'Your towers draw more watts than the PSU supplies (-15% fire). Tap PSU for a +250W Stage boost.' },
    { name: 'POWER', line: 'Your class power is pre-filled. Tap it on the big wave. Watch for the safe thermal shutdown demo.' },
  ];
  // beta.9a: per pre-stage waves [port, count, spacing s, start s]. P1 keeps the original easy waves.
  const PRE_WAVES = [
    [['80', 3, 1.6, 0.4]],
    [['80', 3, 1.4, 0.3], ['53', 3, 0.6, 2.5]],
    [['80', 4, 1.3, 0.3], ['22', 2, 1.6, 2.5]],
  ];
  const PRE_STAGE_WAVES = {
    2: [[['80', 5, 1.0, 0.3], ['53', 4, 0.6, 3.0]], [['22', 6, 0.7, 0.3], ['80', 5, 0.9, 2.5]], [['80', 6, 0.8, 0.3], ['53', 6, 0.5, 2.0], ['22', 4, 0.7, 4.0]]],
    3: [[['80', 4, 1.2, 0.3], ['53', 3, 0.7, 2.5]], [['22', 5, 0.8, 0.3], ['80', 4, 1.0, 2.5]], [['80', 5, 0.9, 0.3], ['53', 5, 0.5, 2.0]]],
    4: [[['80', 8, 0.45, 0.3], ['53', 8, 0.35, 1.5], ['22', 6, 0.4, 3.0]], [['53', 10, 0.3, 0.3], ['80', 8, 0.45, 1.5], ['22', 8, 0.35, 3.0]], [['80', 10, 0.4, 0.3], ['53', 10, 0.3, 1.5], ['22', 8, 0.35, 3.0], ['443', 3, 1.2, 5.0]]],
    5: [[['80', 7, 0.6, 0.3], ['53', 6, 0.4, 2.0]], [['22', 8, 0.45, 0.3], ['80', 6, 0.6, 2.0], ['53', 6, 0.4, 3.5]], [['80', 8, 0.5, 0.3], ['53', 8, 0.35, 2.0], ['22', 6, 0.45, 4.0]]],
    6: [[['80', 8, 0.5, 0.3], ['53', 8, 0.35, 2.0], ['22', 6, 0.45, 3.5]], [['53', 12, 0.3, 0.3], ['80', 10, 0.4, 1.5], ['22', 8, 0.35, 3.0], ['443', 4, 1.0, 5.0]], [['80', 10, 0.4, 0.3], ['53', 10, 0.3, 1.5], ['22', 8, 0.35, 3.0], ['443', 4, 1.0, 5.0]]],
  };
  const PRE_STAGE_HP = { 1: 0.45, 2: 1.0, 3: 0.8, 4: 0.9, 5: 1.0, 6: 1.0 };
  // beta.9a: first-clear account XP per pre-stage (replays pay 0).
  const PRE_XP = [0, 60, 70, 80, 90, 100, 120];
  const PRE_BAD_CELL = '7,0'; // P3: corner socket far from every lane (distance 3.0)
  const PRE_P5_CAP = 300;    // P5: PSU cap below base 240W + tower draw, so the PSU boost matters
  // beta.8i: dedicated tutorial ports (row,col), one per Stage 1 basic. Only these are placeable/movable-to in P1-P6.
  const PRE_PORTS = { spike: '5,2', pulse: '3,3', longbow: '4,5' };
  const PRE_PORT_SET = new Set(Object.values(PRE_PORTS));
  const preOf = () => (typeof S !== 'undefined' && S && S.pre) || 0;
  const waveTotal = () => (typeof S !== 'undefined' && S && S.maxWaves) || MAX_WAVES;
  const waveTable = () => (preOf() ? (PRE_STAGE_WAVES[preOf()] || PRE_WAVES) : WAVES);
  const PRE_CLASSES = ['firewall_brute', 'sysadmin', 'netmage'];
  // beta.9b: one-time allowance to earn pre-stage XP again after beta.9a lost it.
  function migratePreXp() {
    try {
      const raw = localStorage.getItem(PRE_KEY);
      const o = raw ? JSON.parse(raw) : {};
      if (!o || typeof o !== 'object' || Array.isArray(o) || o.xpReset9b === true) return;
      for (const id of PRE_CLASSES) if (o[id] && typeof o[id] === 'object' && 'xpPaid' in o[id]) o[id].xpPaid = [];
      o.xpReset9b = true;
      localStorage.setItem(PRE_KEY, JSON.stringify(o));
    } catch (e) {}
  }
  function loadPre() {
    migratePreXp();
    let o = null;
    try { o = JSON.parse(localStorage.getItem(PRE_KEY) || 'null'); } catch (e) {}
    const out = {};
    for (const id of PRE_CLASSES) {
      const c = o && typeof o === 'object' && o[id] && typeof o[id] === 'object' ? o[id] : {};
      out[id] = {
        cleared: Array.isArray(c.cleared) ? [...new Set(c.cleared.map((n) => Math.floor(Number(n))).filter((n) => n >= 1 && n <= PRE_COUNT))].sort((a, b) => a - b) : [],
        skipped: !!c.skipped,
        // beta.9a: pre-stages whose first-clear XP was already paid (absent in older saves).
        xpPaid: Array.isArray(c.xpPaid) ? [...new Set(c.xpPaid.map((n) => Math.floor(Number(n))).filter((n) => n >= 1 && n <= PRE_COUNT))].sort((a, b) => a - b) : [],
      };
    }
    if (o && o.xpReset9b === true) out.xpReset9b = true;
    return out;
  }
  function savePre(store) { try { localStorage.setItem(PRE_KEY, JSON.stringify(store)); } catch (e) {} }
  function markPreClear(cls, n) {
    const st = loadPre(); const c = st[PRE_CLASSES.indexOf(cls) >= 0 ? cls : 'firewall_brute'];
    if (c.cleared.indexOf(n) < 0) { c.cleared.push(n); c.cleared.sort((a, b) => a - b); }
    savePre(st);
  }
  function markPreSkip(cls) {
    const st = loadPre(); st[PRE_CLASSES.indexOf(cls) >= 0 ? cls : 'firewall_brute'].skipped = true; savePre(st);
  }
  // Feature gates: a pre-stage shows features introduced in it or earlier ones.
  const preAllows = (feature) => {
    const p = preOf(); if (!p) return true;
    if (feature === 'upgrade') return p >= 2;
    if (feature === 'movesell') return p >= 3;
    if (feature === 'heat') return p >= 4;
    if (feature === 'psu') return p >= 5;
    if (feature === 'power') return p >= 6;
    return true;
  };
  // beta.9a: one new unit per pre-stage: class's first basic, the other two basics, then the class's first 3 specials.
  function preUnlockList(cls) {
    const first = PRE_UNIT[cls] || 'spike';
    return [first].concat(BASICS.map((u) => u.id).filter((id) => id !== first), (KITS[cls] || []).slice(0, 3).map((u) => u.id));
  }
  const preUnlockedIds = (cls, n) => preUnlockList(cls).slice(0, Math.max(1, Math.min(PRE_COUNT, n)));
  const preNewUnit = (cls, n) => unitByIdFor(cls, preUnlockList(cls)[Math.max(1, Math.min(PRE_COUNT, n)) - 1]);
  function unitByIdFor(cls, id) { return BASICS.concat(KITS[cls] || []).find((u) => u.id === id) || null; }
  const preCarry = {}; // beta.9a: towers carried from one pre-stage to the next (in memory, per class)
  function preSeed(id, k, tier, bad) {
    const u = unitById(id); if (!u) return null;
    const [r, c] = k.split(',').map(Number);
    const m = { id, k, r, c, x: c + 0.5, y: r + 0.5, tier: tier || 1, spent: u.cost, cd: 0.2, proc: 0, jam: 0, flash: 0, rate: 1, heatMul: 1, dmgMul: 1, jumps: 3, links: [], spawn: null };
    if (bad) m.preBad = true;
    if (id === 'daemon' || id === 'mirror') m.spawn = nearestLane(m.x, m.y);
    S.mods[k] = m; S.placed[k] = id; S.placedTotal++; S.everPlaced = true;
    return m;
  }
  function preUpgraded() { return modList().some((m) => m.tier >= 2); }
  function preBadLeft() { return modList().some((m) => m.preBad); }
  // Why START WAVE is held in a pre-stage (null = free to start).
  function preGate() {
    const p = preOf(); if (!p || S.phase !== 'prep') return null;
    if (p === 1 && !modList().length) return 'Place a unit on a gold port first.';
    if (p === 2 && S.wave === 0 && !preUpgraded()) return 'Upgrade a tower first: tap it, then UPGRADE.';
    if (p === 3 && preBadLeft()) return 'Move the offline corner tower to a gold port, or sell it.';
    return null;
  }
  function preGrantXp(cls, n) {
    const st = loadPre(); const c = st[PRE_CLASSES.indexOf(cls) >= 0 ? cls : 'firewall_brute'];
    if (c.xpPaid.indexOf(n) >= 0) return 0;
    const xp = PRE_XP[n] || 0;
    try {
      if (!window.__TD) return 0;
      if (xp > 0) {
        if (window.__TD.grantPreXp) {
          if (!window.__TD.grantPreXp(xp)) return 0;
        } else if (window.__TD.a6) {
          window.__TD.a6.gainXp(xp); window.__TD.save && window.__TD.save();
        } else return 0;
      }
      c.xpPaid.push(n); c.xpPaid.sort((x, y) => x - y); savePre(st);
      return xp;
    } catch (e) { console.error('[pre-stage XP]', e); return 0; }
  }
  function setupPre(n, chained) {
    const cls = S.cls, first = PRE_UNIT[cls], port = PRE_PORTS[first];
    const carry = chained && preCarry[cls] && preCarry[cls].from === n - 1 ? preCarry[cls].mods : null;
    S.preChained = !!carry;
    if (carry) {
      for (const t of carry) {
        if (S.mods[t.k] || pathSet.has(t.k)) continue;
        S.locked.delete(t.k);
        preSeed(t.id, t.k, t.tier, false);
      }
    }
    const anyMod = () => modList().length > 0;
    if (n === 1) { S.coins = 300; }
    else if (n === 2) {
      if (!anyMod()) preSeed(first, port, 1, false);
      const m = modList().find((x) => x.tier < MAX_TIER) || modList()[0];
      S.coins = upCost(m); // exactly one upgrade, nothing else
    } else if (n === 3) {
      // One tower ends up offline in the far corner; the gold ports stay free for the move.
      let mover = carry ? modList().find((m) => PRE_PORT_SET.has(m.k)) || modList()[0] : null;
      if (mover) {
        const from = mover.k;
        if (from !== PRE_BAD_CELL) {
          delete S.mods[from]; delete S.placed[from];
          const [r, c] = PRE_BAD_CELL.split(',').map(Number);
          mover.k = PRE_BAD_CELL; mover.r = r; mover.c = c; mover.x = c + 0.5; mover.y = r + 0.5; mover.anchors = null;
          S.mods[PRE_BAD_CELL] = mover; S.placed[PRE_BAD_CELL] = mover.id;
        }
        mover.preBad = true;
      } else if (!S.mods[PRE_BAD_CELL]) preSeed(first, PRE_BAD_CELL, 1, true);
      S.locked.delete(PRE_BAD_CELL);
      S.coins = 0; // selling refunds 70%, enough to rebuild on a port
    } else {
      if (!carry) {
        preSeed(first, port, n >= 5 ? 2 : 1, false);
        const second = preUnlockList(cls)[1];
        const others = Object.values(PRE_PORTS).filter((k) => k !== port);
        if (n >= 4 && others[0]) preSeed(second, others[0], 1, false);
        if (n >= 5 && others[1]) preSeed(preUnlockList(cls)[2], others[1], 1, false);
      }
      S.coins = n === 4 ? 160 : n === 5 ? 150 : 200;
    }
    if (n === 5) { S.psuCap = PRE_P5_CAP; }
    if (n === 6) { S.powerMode = 'manual'; S.ocMeter = Math.min(ocCap(S.hw), powerCost(S.hw, cls) + 20); }
    recompute();
  }
  const HW_TRACKS = {
    psu:      { name: 'PSU Capacity',     max: 5, costs: [25, 45, 80, 140, 250], desc: '+150W starting PSU and higher Stage boost cap' },
    heatsink: { name: 'Heatsink Fins',    max: 5, costs: [25, 45, 80, 140, 250], desc: '+6°C base heat limit and more Stage boosts' },
    fans:     { name: 'Cooling Fans',     max: 5, costs: [25, 45, 80, 140, 250], desc: '+18% base cooling speed and more Stage boosts' },
    oc:       { name: 'Manual Overclock', max: 3, costs: [30, 55, 100],         desc: 'Unlocks CLOCK switch + 1 Stage boost tier' },
    supply:   { name: 'Supply Chain',     max: 3, costs: [25, 45, 80],          desc: 'Stage boosts cost 10% fewer credits per tier' },
    cap:      { name: 'Capacitor Bank',   max: 3, costs: [30, 55, 100],          desc: 'Overcharge capacity 100 > 150 > 200 > 300; faster charge' },
    sdprot:   { name: 'Shutdown Protection', max: 3, costs: [30, 55, 100],       desc: 'Shorter critical shutdown and reboot' },
    botnet:   { name: 'Botnet',           max: 3, costs: [30, 55, 100], cls: 'netmage',        desc: 'Remote Overload: 2nd target, +0.5 radius, cost 80' },
    liquid:   { name: 'Liquid Loop',      max: 3, costs: [30, 55, 100], cls: 'sysadmin',       desc: 'Cooling Protocol: 10s immunity, +3 Core HP, cost 65' },
    firewall: { name: 'Hardened Firewall', max: 3, costs: [30, 55, 100], cls: 'firewall_brute', desc: 'Lockdown: 4.5s block, 2-tile knockback, cost 80' },
  };
  // ---- Class signature powers (beta.7b) driven by the Overcharge meter ----
  const POWERS = {
    firewall_brute: { name: 'Lockdown', short: 'LOCKDOWN', track: 'firewall', target: 'lane',
      desc: 'Blocks one lane, knocks enemies back, traps on that lane +50% dmg.' },
    sysadmin: { name: 'Cooling Protocol', short: 'COOLING', track: 'liquid', target: null,
      desc: 'Cools the board 30C; +20% fire rate and free overclock heat/power for a while.' },
    netmage: { name: 'Remote Overload', short: 'OVERLOAD', track: 'botnet', target: 'enemy',
      desc: 'Hacks an enemy: stunned 2s, then explodes for 30% of its max HP.' },
  };
  const CAP_TIERS = [100, 150, 200, 300];
  const SD_DUR = [2.0, 1.6, 1.3, 1.0], RB_DUR = [3.0, 2.4, 1.8, 1.2];
  const OC_TIME_RATE = 1.0, OC_KILL_GAIN = 0.75, OC_PREP_RATE = 0.35, OC_START = 0;
  const MANUAL_BONUS = 1.15;
  const OC_TIERS = [
    null,
    { rate: 1.20, pct: 20, w: 180, heat: 0.9 },
    { rate: 1.28, pct: 28, w: 210, heat: 1.1 },
    { rate: 1.36, pct: 36, w: 240, heat: 1.3 },
    { rate: 1.44, pct: 44, w: 270, heat: 1.5 },
  ];
  const defaultProg = () => ({ chips: 0, psuLv: 0, heatsinkLv: 0, fansLv: 0, ocLv: 0, supplyLv: 0, clearedStages: [], tutSeen: false,
    capLv: 0, sdprotLv: 0, botnetLv: 0, liquidLv: 0, firewallLv: 0, powerMode: 'auto' });
  function normProg(o) {
    const d = defaultProg();
    if (!o || typeof o !== 'object') return d;
    d.chips = Math.max(0, Math.floor(Number(o.chips) || 0));
    d.psuLv = Math.max(0, Math.min(HW_TRACKS.psu.max, Math.floor(Number(o.psuLv) || 0)));
    d.heatsinkLv = Math.max(0, Math.min(HW_TRACKS.heatsink.max, Math.floor(Number(o.heatsinkLv) || 0)));
    d.fansLv = Math.max(0, Math.min(HW_TRACKS.fans.max, Math.floor(Number(o.fansLv) || 0)));
    d.ocLv = Math.max(0, Math.min(HW_TRACKS.oc.max, Math.floor(Number(o.ocLv) || 0)));
    d.clearedStages = Array.isArray(o.clearedStages) ? [...new Set(o.clearedStages.map((n) => Math.floor(Number(n))).filter((n) => n >= 1 && n <= MAX_STAGES))].sort((a, b) => a - b) : [];
    d.tutSeen = !!o.tutSeen;
    // beta.7b/beta.8 additions: absent in older saves, so they default cleanly (migration).
    for (const k of ['supplyLv', 'capLv', 'sdprotLv', 'botnetLv', 'liquidLv', 'firewallLv']) {
      const tr = HW_TRACKS[k.replace(/Lv$/, '')];
      d[k] = Math.max(0, Math.min(tr.max, Math.floor(Number(o[k]) || 0)));
    }
    d.powerMode = o.powerMode === 'manual' ? 'manual' : 'auto';
    return d;
  }
  const PROGRESS_CLASSES = ['firewall_brute', 'sysadmin', 'netmage'];
  function stageProgress(list) {
    const clearedStages = normProg({ clearedStages: list }).clearedStages;
    let nextStage = MAX_STAGES;
    for (let n = 1; n <= MAX_STAGES; n++) if (clearedStages.indexOf(n) < 0) { nextStage = n; break; }
    const firstClears = {};
    for (const n of clearedStages) firstClears[n] = true;
    return { clearedStages, nextStage, firstClears };
  }
  function progressClass() {
    if (typeof S !== 'undefined' && S && !S.sim && PROGRESS_CLASSES.indexOf(S.cls) >= 0) return S.cls;
    return activeClass();
  }
  function readProgressStore() {
    let raw = null, o = null;
    try { raw = localStorage.getItem(PROG_KEY); if (raw) o = JSON.parse(raw); } catch (e) {}
    const p = normProg(o);
    p.classProgress = {};
    if (o && o.progressVersion === 2 && o.classProgress && typeof o.classProgress === 'object') {
      for (const id of PROGRESS_CLASSES) {
        const c = o.classProgress[id];
        p.classProgress[id] = stageProgress(c && c.clearedStages);
      }
    } else {
      // Migrate once: legacy shared progress belongs to the class active in the saved slots.
      let slot = null;
      try {
        const sl = JSON.parse(localStorage.getItem('spinner-td-slots-v1') || 'null');
        const candidate = sl && Array.isArray(sl.slots) && Number.isInteger(sl.activeSlot) ? sl.slots[sl.activeSlot] : null;
        if (candidate && PROGRESS_CLASSES.indexOf(candidate.classId) >= 0) slot = candidate;
      } catch (e) {}
      const owner = slot ? slot.classId : 'firewall_brute';
      const legacy = p.clearedStages.slice();
      // Preserve the progress the old version displayed, including its Classic-clear fallback.
      try {
        let classic = slot && slot.profile && slot.profile.defCampaignV51 && slot.profile.defCampaignV51.cleared;
        if (!classic && window.__TD && window.__TD.P) {
          const activeSlots = window.__DND && window.__DND.slots && window.__DND.slots();
          if (!activeSlots || activeClass() === owner) {
            const c = window.__TD.P.defCampaignV51;
            classic = c && c.cleared;
          }
        }
        if (classic) for (let n = 1; n <= MAX_STAGES; n++) if (classic[n]) legacy.push(n);
      } catch (e) {}
      for (const id of PROGRESS_CLASSES) p.classProgress[id] = stageProgress(id === owner ? legacy : []);
      p.clearedStages = p.classProgress[owner].clearedStages.slice();
    }
    p.progressVersion = 2;
    if (!o || o.progressVersion !== 2) {
      try {
        localStorage.setItem(PROG_KEY, JSON.stringify(p));
      } catch (e) {}
    }
    return p;
  }
  function loadProg() {
    const p = readProgressStore();
    const id = progressClass();
    p.progressClass = id;
    p.clearedStages = p.classProgress[id].clearedStages.slice();
    return p;
  }
  function saveProg(p) {
    const clean = normProg(p);
    const stored = readProgressStore();
    const id = p && PROGRESS_CLASSES.indexOf(p.progressClass) >= 0 ? p.progressClass : progressClass();
    clean.progressVersion = 2;
    clean.classProgress = p && p.classProgress
      ? Object.fromEntries(PROGRESS_CLASSES.map((c) => [c, stageProgress(p.classProgress[c] && p.classProgress[c].clearedStages)]))
      : stored.classProgress;
    // Preserve other classes from the latest saved data.
    for (const c of PROGRESS_CLASSES) if (c !== id) clean.classProgress[c] = stored.classProgress[c];
    clean.classProgress[id] = stageProgress(clean.clearedStages);
    clean.progressClass = id;
    try { localStorage.setItem(PROG_KEY, JSON.stringify(clean)); } catch (e) {}
    return clean;
  }
  function hwOf(p) {
    p = p || {};
    const lv = (k) => Math.max(0, Math.min(HW_TRACKS[k].max, Math.floor(Number(p[k + 'Lv']) || 0)));
    return { psuLv: lv('psu'), heatsinkLv: lv('heatsink'), fansLv: lv('fans'), ocLv: lv('oc'), supplyLv: lv('supply'),
      capLv: lv('cap'), sdprotLv: lv('sdprot'), botnetLv: lv('botnet'), liquidLv: lv('liquid'), firewallLv: lv('firewall') };
  }
  const ocCap = (hw) => CAP_TIERS[(hw && hw.capLv) || 0];
  const ocChargeMul = (hw) => 1 + 0.08 * ((hw && hw.capLv) || 0);
  const sdDur = (hw) => SD_DUR[(hw && hw.sdprotLv) || 0];
  const rbDur = (hw) => RB_DUR[(hw && hw.sdprotLv) || 0];
  function classLv(hw, cls) { const pw = POWERS[cls]; return pw ? ((hw && hw[pw.track + 'Lv']) || 0) : 0; }
  function powerCost(hw, cls) { if (cls === 'sysadmin') return classLv(hw, cls) >= 3 ? 65 : 80; return classLv(hw, cls) >= 3 ? 80 : 100; }
  const supplyMult = (hw) => Math.max(0.5, 1 - 0.10 * ((hw && hw.supplyLv) || 0));
  const inRunCost = (base, hw) => Math.max(1, Math.round(base * supplyMult(hw)));
  const psuRunMax = (hw) => PSU_RUN_CAPS[clamp((hw && hw.psuLv) || 0, 0, PSU_RUN_CAPS.length - 1)];
  const fansRunMax = (hw) => FANS_RUN_CAPS[clamp((hw && hw.fansLv) || 0, 0, FANS_RUN_CAPS.length - 1)];
  const sinkRunMax = (hw) => SINK_RUN_CAPS[clamp((hw && hw.heatsinkLv) || 0, 0, SINK_RUN_CAPS.length - 1)];
  const psuRunCost = (n, hw) => inRunCost(PSU_RUN_COSTS[Math.min(n, PSU_RUN_COSTS.length - 1)], hw);
  const fansRunCost = (n, hw) => inRunCost(FANS_RUN_COSTS[Math.min(n, FANS_RUN_COSTS.length - 1)], hw);
  const sinkRunCost = (n, hw) => inRunCost(SINK_RUN_COSTS[Math.min(n, SINK_RUN_COSTS.length - 1)], hw);
  const ocRunCost = (hw) => inRunCost(OC_RUN_COST, hw);
  const psuStartCap = (hw) => PSU_CAP0 + ((hw && hw.psuLv) || 0) * 150;
  const psuMaxCap = (hw) => psuStartCap(hw) + psuRunMax(hw) * PSU_UP;
  const tempLimit = (hw) => TEMP_LIMIT + ((hw && hw.heatsinkLv) || 0) * 6;
  const fanCoolMul = (hw) => 1 + ((hw && hw.fansLv) || 0) * 0.18;
  const ocSpec = (hw) => OC_TIERS[(hw && hw.ocLv) || 0] || null;
  const effTempLimit = (st) => tempLimit(st && st.hw) + ((st && st.runSink) || 0) * SINK_RUN_STEP;
  const effFanCoolMul = (st) => fanCoolMul(st && st.hw) + ((st && st.runFans) || 0) * FANS_RUN_STEP;
  const effOcSpec = (st) => (st && st.hw && st.hw.ocLv > 0) ? (OC_TIERS[Math.min(OC_TIERS.length - 1, st.hw.ocLv + ((st && st.runOc) || 0))] || null) : null;
  const stageHpMul = (st) => {
    st = Math.max(1, Math.min(MAX_STAGES, Math.floor(Number(st) || 1)));
    if (st === 1) return 0.72;
    if (st === 2) return 1.19;
    return 1.19 + 0.37 * (st - 2) + 0.035 * (st - 2) * (st - 2);
  };
  const stageStartCoins = (st) => 260 + Math.min(120, Math.max(0, (st || 1) - 1) * 20);
  const stageChipReward = (st, first) => {
    const base = 25 + Math.max(1, st || 1) * 5;
    return first ? base : Math.max(10, Math.round(base * 0.4));
  };
  function buyHw(track) {
    const tr = HW_TRACKS[track]; if (!tr) return false;
    const p = loadProg();
    const keyLv = track + 'Lv';
    const lv = p[keyLv] || 0;
    if (lv >= tr.max) return false;
    const cost = tr.costs[lv];
    if (p.chips < cost) return false;
    p.chips -= cost; p[keyLv] = lv + 1;
    saveProg(p);
    if (S && !S.sim) {
      S.hw = hwOf(p);
      if (track === 'psu') S.psuCap = Math.max(S.psuCap, psuStartCap(S.hw) + (S.runPsu || 0) * PSU_UP);
      recompute();
    }
    return true;
  }
  function isStageCleared(n) {
    const p = loadProg();
    return p.clearedStages.indexOf(n) >= 0;
  }
  function nextUnlockedStage() {
    const p = loadProg();
    return p.classProgress[p.progressClass].nextStage;
  }
  function highestUnlockedStage() {
    if (S && S.sim) return Math.max(1, S.simUnlockedStage || S.stage || 1);
    const p = loadProg();
    let maxCl = 0;
    for (const n of p.clearedStages) if (n > maxCl) maxCl = n;
    return Math.min(MAX_STAGES, maxCl + 1);
  }
  function recordStageVictory(stage) {
    stage = Math.max(1, Math.min(MAX_STAGES, Math.floor(Number(stage) || 1)));
    const p = loadProg();
    const first = !p.classProgress[p.progressClass].firstClears[stage];
    const earned = stageChipReward(stage, first);
    if (p.clearedStages.indexOf(stage) < 0) { p.clearedStages.push(stage); p.clearedStages.sort((a, b) => a - b); }
    p.chips += earned;
    saveProg(p);
    const unlockedUnit = first ? (KITS[S ? S.cls : activeClass()] || []).find((u) => unlockStage(u) === stage + 1) || null : null;
    try { syncChrome(); } catch (e) {}
    return { first, earned, totalChips: p.chips, unlockedUnit };
  }

  // dmg, cd (s), watts, heat per shot, unlock stage (persistent across runs)
  const STATS = {
    spike:     { dmg: 7,  cd: 0.8,  w: 35, heat: 0.10, stage: 1, wave: 1, kind: 'spike' },
    pulse:     { dmg: 12, cd: 0.55, w: 45, heat: 0.13, stage: 1, wave: 1, kind: 'pulse' },
    longbow:   { dmg: 40, cd: 1.5,  w: 55, heat: 0.36, stage: 1, wave: 1, kind: 'snipe' },
    barricade: { dmg: 16, cd: 1.5,  w: 50, heat: 0.30, stage: 2, wave: 2, kind: 'shock' },
    coredump:  { dmg: 32, cd: 1.3,  w: 65, heat: 0.34, stage: 3, wave: 4, kind: 'dump' },
    flak:      { dmg: 30, cd: 1.7,  w: 70, heat: 0.42, stage: 4, wave: 6, kind: 'flak' },
    bastion:   { dmg: 34, cd: 1.2,  w: 85, heat: 0.45, stage: 5, wave: 7, kind: 'siege' },
    crane:     { dmg: 43, cd: 0.63, w: 40, heat: 0.16, stage: 2, wave: 2, kind: 'crane', fire: 3.3 },
    beacon:    { dmg: 31, cd: 0.70, w: 50, heat: 0.16, stage: 3, wave: 4, kind: 'beacon', fire: 3.2 },
    breaker:   { dmg: 42, cd: 0.76, w: 50, heat: 0.2,  stage: 4, wave: 6, kind: 'breaker', fire: 3.4 },
    nexus:     { dmg: 60, cd: 0.8,  w: 80, heat: 0.3,  stage: 5, wave: 7, kind: 'nexus' },
    daemon:    { dmg: 14, cd: 0.88, w: 45, heat: 0.18, stage: 2, wave: 2, kind: 'daemon' },
    mirror:    { dmg: 46, cd: 0.58, w: 50, heat: 0.16, stage: 3, wave: 4, kind: 'mirror', fire: 3.5 },
    arc:       { dmg: 35, cd: 0.98, w: 65, heat: 0.30, stage: 4, wave: 6, kind: 'arc' },
    forkbomb:  { dmg: 50, cd: 1.2,  w: 85, heat: 0.45, stage: 5, wave: 7, kind: 'fork' },
  };
  const ROLES = {
    spike: 'Slows 30% for 1.2s and chips damage',
    pulse: 'Reliable mid-range pulse laser',
    longbow: 'Long-range sniper beam on the leading threat',
    barricade: 'Close shock pulse; knocks back and slows',
    coredump: 'Fires a piercing bolt when nearby traps trigger',
    flak: 'Long-range splash shells on clusters',
    bastion: 'Twin siege guns; +10% dmg per module ahead',
    crane: '1 free move per wave; +12% rate within 2.25 tiles',
    beacon: '2.25-tile aura +24% rate, -25% heat; +2 Core HP/wave',
    breaker: 'Bays cost 20; +15 credits per cleared wave',
    nexus: '3.5-tile aura: +32% rate and shared cooling',
    daemon: 'Sends decoys upstream; overflow stacks overload',
    mirror: 'Clones linked decoys; mirrors 70% bonus shots',
    arc: 'Chain lightning, 3 jumps (+1 next to a Mirror)',
    forkbomb: 'Overload beam scales with decoys and stacks',
  };

  const THREATS = {
    '22':  { name: 'Fast Intruder', shape: 'diamond', col: '#22D3EE', hp: 22, spd: 1.55, cr: 5, leak: 1, r: 0.20 },
    '53':  { name: 'Swarm Flood', shape: 'tri', col: '#34D399', hp: 13, spd: 1.15, cr: 3, leak: 1, r: 0.17 },
    '80':  { name: 'Standard Traffic', shape: 'square', col: '#60A5FA', hp: 36, spd: 0.95, cr: 6, leak: 1, r: 0.20 },
    '443': { name: 'Encrypted Burst', shape: 'hex', col: '#FBBF24', hp: 70, spd: 0.75, cr: 10, leak: 2, r: 0.23, armor: 2 },
    boss:  { name: 'Boss Surge', shape: 'boss', col: '#F59E0B', hp: 900, spd: 0.42, cr: 60, leak: 8, r: 0.40, armor: 3 },
  };

  // [port, count, gap, start]
  const WAVES = [
    [['80', 6, 1.5, 0.2], ['22', 3, 1.8, 3.0], ['53', 4, 0.45, 6.0]],
    [['80', 7, 1.3, 0.2], ['22', 5, 1.4, 1.5], ['53', 6, 0.4, 4.0], ['443', 2, 2.5, 6.0]],
    [['22', 7, 1.1, 0.2], ['80', 8, 1.2, 1.0], ['53', 8, 0.35, 4.5], ['443', 3, 2.0, 5.0]],
    [['80', 8, 1.1, 0.2], ['53', 10, 0.32, 2.0], ['22', 7, 1.0, 3.0], ['443', 4, 1.8, 4.0], ['boss', 1, 1, 6.0]],
    [['22', 10, 0.9, 0.2], ['80', 10, 1.0, 0.8], ['53', 12, 0.3, 3.0], ['443', 5, 1.6, 4.0], ['53', 8, 0.3, 9.0]],
    [['80', 12, 0.9, 0.2], ['443', 6, 1.5, 1.0], ['22', 11, 0.85, 2.0], ['53', 14, 0.28, 4.0], ['80', 6, 0.8, 9.0]],
    [['22', 13, 0.8, 0.2], ['53', 16, 0.26, 1.0], ['80', 13, 0.85, 1.5], ['443', 7, 1.4, 3.0], ['22', 8, 0.7, 10.0]],
    [['80', 14, 0.8, 0.2], ['22', 14, 0.75, 1.0], ['53', 18, 0.25, 2.5], ['443', 8, 1.3, 3.0], ['boss', 1, 1, 5.0], ['53', 10, 0.25, 11.0], ['443', 4, 1.2, 12.0]],
  ];
  const waveHp = (w) => 1 + 0.38 * (w - 1) + 0.06 * (w - 1) * (w - 1);

  const LANES = {};
  PORTS.forEach((p, i) => {
    const off = p.daily ? 0 : (i - 1) * 0.09;
    const pts = [[p.lane[0][1] + 0.5 + off, 0]].concat(p.lane.map((q) => [q[1] + 0.5 + off, q[0] + 0.5 + off]));
    const cum = [0];
    for (let j = 1; j < pts.length; j++) cum.push(cum[j - 1] + Math.hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1]));
    LANES[p.id] = { id: p.id, pts, cum, len: cum[cum.length - 1] };
  });
  function lanePos(lane, d, out) {
    d = d < 0 ? 0 : d > lane.len ? lane.len : d;
    const cum = lane.cum; let j = 1;
    while (j < cum.length - 1 && cum[j] < d) j++;
    const a = lane.pts[j - 1], b = lane.pts[j], seg = cum[j] - cum[j - 1] || 1, t = (d - cum[j - 1]) / seg;
    out.x = a[0] + (b[0] - a[0]) * t; out.y = a[1] + (b[1] - a[1]) * t;
    return out;
  }
  function nearestLane(x, y) {
    let best = null, bd = 1e9; const o = { x: 0, y: 0 };
    for (const id in LANES) {
      const L = LANES[id];
      for (let d = 0.5; d < L.len - 0.4; d += 0.25) {
        lanePos(L, d, o); const dd = Math.hypot(o.x - x, o.y - y);
        if (dd < bd) { bd = dd; best = { lane: L, d }; }
      }
    }
    return best;
  }

  const fin = (v, f) => (typeof v === 'number' && isFinite(v)) ? v : f;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  function rng(seed) {
    let a = (fin(Number(seed), 1) >>> 0) || 0x9E3779B9;
    return function () { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function crew() {
    let m = {};
    try { m = (window.__CREW && window.__CREW.getCrewModifiers && window.__CREW.getCrewModifiers()) || {}; } catch (e) { m = {}; }
    return {
      cooldownMult: clamp(fin(m.cooldownMult, 1), 0.3, 3),
      synergyProcBonus: clamp(fin(m.synergyProcBonus, 0), 0, 2),
      upgradeDiscount: clamp(fin(m.upgradeDiscount, 0), 0, 0.8),
      waveCoinBonus: clamp(fin(m.waveCoinBonus, 0), 0, 5),
      freeMovesPerWave: Math.max(0, Math.floor(fin(m.freeMovesPerWave, 0))),
      critBonus: clamp(fin(m.critBonus, 0), 0, 1),
      coreHealBonus: clamp(fin(m.coreHealBonus, 0), 0, 100),
      surgeShieldHits: Math.max(0, Math.floor(fin(m.surgeShieldHits, 0))),
    };
  }

  let S = null;

  // beta.8k audio events; simulations stay silent.
  const boardSound=name=>{if(S && !S.sim && ov && !ov.hidden && window.SpinnerAudio)window.SpinnerAudio.play(name);};
  window.SpinnerAudio.configure('board',()=>{
    if(!S || S.sim || !ov || ov.hidden)return null;
    return {owner:S,track:S.pre?'tutorial':(S.stage<=2?'battle1':'battle2'),
      tension:!!(S.throttled || S.sdT>0 || S.rbT>0)};
  });
  let localAll = false;
  function activeClass() {
    try { const d = window.__DND; const sl = d && d.slots && d.slots(); const s = sl && sl.slots[sl.activeSlot]; if (s && CLASSES[s.classId]) return s.classId; } catch (e) {}
    return 'firewall_brute';
  }
  function profLevel() { try { return Math.max(1, (window.__TD && window.__TD.P && window.__TD.P.level) || 1); } catch (e) { return 1; } }
  function profXp() { try { const P = window.__TD.P; return { xp: P.xp || 0, need: Math.round(80 * Math.pow(P.level || 1, 1.15)) }; } catch (e) { return { xp: 0, need: 80 }; } }
  function unlockAll() {
    if (S && S.sim) return !!S.simAll;
    if (localAll) return true;
    try { const s = (window.__TD && window.__TD.P && window.__TD.P.settings) || {}; return !!s.betaTestMode; } catch (e) { return false; }
  }
  const roster = () => BASICS.concat(KITS[S.cls]);
  const unitById = (id) => roster().find((u) => u.id === id) || null;
  const unlockStage = (u) => STATS[u.id].stage;
  const isLockedUnit = (u) => preOf() ? preUnlockedIds(S.cls, preOf()).indexOf(u.id) < 0 : (!unlockAll() && highestUnlockedStage() < unlockStage(u));

  function freshState(cls, seed, sim, stage, hwOverride) {
    const st = Math.max(1, Math.min(MAX_STAGES, Math.floor(Number(stage) || (sim ? 1 : nextUnlockedStage()))));
    const hw = hwOverride ? hwOf(hwOverride) : (sim ? hwOf({}) : hwOf(loadProg()));
    return {
      cls: CLASSES[cls] ? cls : activeClass(), stage: st, hw, coins: stageStartCoins(st), core: 20, coreMax: 20,
      locked: new Set(LOCKED0.map((p) => key(p[0], p[1]))), placed: {}, mods: {}, sel: null, inspect: null, railPop: null, psuOpen: false, thermOpen: false, ocOpen: false,
      runPsu: 0, runFans: 0, runSink: 0, runOc: 0,
      craneFrom: null, movesUsed: 0, msg: '', tag: null, msgT: 0, port: null, cleared: new Set(), lastPlaced: null,
      temp: TEMP_IDLE, psu: PSU_BASE, psuCap: psuStartCap(hw), rmeCd: 0, oc: 0, manualOc: false, rmeUsed: 0,
      wave: 0, phase: 'prep', speed: 1, t: 0, wt: 0, queue: [], enemies: [], shots: [], decoys: [], fx: [],
      overload: 0, nid: 1, rand: rng(seed == null ? (Date.now() & 0x7fffffff) : seed), sim: !!sim, simAll: false, simUnlockedStage: st,
      crew: crew(), shield: 0, kills: 0, shotsFired: 0, spawned: {}, maxTemp: TEMP_IDLE, maxPsu: PSU_BASE,
      throttleTicks: 0, maxDecoys: 0, placedTotal: 0, errors: [], dirty: true, everPlaced: false, leakFlash: 0, maxWaves: MAX_WAVES,
      victoryRecorded: false, chipsEarned: 0, firstClear: false, unlockedUnit: null, pre: 0, preSdDone: false, preSawThrottle: false, preSawSd: false,
      // beta.7b: thermal state machine, overcharge meter, class power
      throttled: false, sdT: 0, rbT: 0, sdKind: null, sdCount: 0, sdLog: [], psuShown: PSU_BASE,
      ocMeter: OC_START, powerMode: sim ? 'auto' : loadProg().powerMode, powerArm: false, powerUses: 0, powerLog: [],
      lockdown: null, immunity: 0, coolBoost: 0, blasts: [],
    };
  }
  function say(msg, tag, tone, dur) { S.msg = msg; S.tag = tag ? { t: tag, tone: tone || 'warn' } : null; S.msgT = dur || 2.6; }
  function clearMsg() { S.msg = ''; S.tag = null; S.msgT = 0; }

  const modList = () => Object.keys(S.mods).map((k) => S.mods[k]);
  const countOf = (id) => { let n = 0; for (const k in S.mods) if (S.mods[k].id === id) n++; return n; };
  const bayCost = () => countOf('breaker') ? 20 : 40;
  const movesAvail = () => (countOf('crane') ? 1 : 0) + S.crew.freeMovesPerWave + (preOf() >= 3 && !countOf('crane') ? 1 : 0) - S.movesUsed;
  function canBuild(k) {
    if (typeof k !== 'string') return false;
    const p = k.split(','); const r = +p[0], c = +p[1];
    if (!(r >= 0 && r < N && c >= 0 && c < N) || key(r, c) !== k) return false;
    if (preOf() && !PRE_PORT_SET.has(k)) return false;
    return !pathSet.has(k) && !S.locked.has(k) && !S.placed[k];
  }
  function tierStats(id, tier) {
    const s = STATS[id], u = unitById(id) || { range: 2 };
    const n = tier - 1;
    return { dmg: s.dmg * (1 + 0.45 * n), cd: s.cd * (1 - 0.07 * n), range: (s.fire || u.range) + 0.12 * n, w: s.w + 20 * n, heat: s.heat * (1 + 0.12 * n) };
  }
  const MAX_TIER = 4;
  function upCost(m) { const u = unitById(m.id); return Math.max(1, Math.round(u.cost * (0.7 + 0.35 * (m.tier - 1)) * (1 - S.crew.upgradeDiscount))); }
  const sellVal = (m) => Math.floor(m.spent * 0.7);

  function recompute() {
    const ms = modList();
    let w = PSU_BASE;
    for (const m of ms) {
      m.rate = 1; m.heatMul = 1; m.dmgMul = 1; m.jumps = 3; m.links = [];
      w += tierStats(m.id, m.tier).w;
    }
    const syn = 1 + S.crew.synergyProcBonus;
    for (const a of ms) {
      const tb = 1 + 0.25 * (a.tier - 1);
      for (const b of ms) {
        if (a === b) continue;
        const dr = Math.abs(a.r - b.r), dc = Math.abs(a.c - b.c), adj = dr <= 1 && dc <= 1;
        if (a.id === 'crane' && Math.hypot(dr, dc) <= 2.25) b.rate += 0.12 * tb * syn;
        if (a.id === 'beacon' && Math.hypot(dr, dc) <= 2.25) { b.rate += 0.24 * tb * syn; b.heatMul *= 0.75; }
        if (a.id === 'nexus' && Math.hypot(dr, dc) <= 3.5) { b.rate += 0.32 * tb * syn; b.heatMul *= 0.8; a.links.push(b); }
        if (a.id === 'bastion' && b.r < a.r) a.dmgMul += 0.10 * syn;
        if (a.id === 'arc' && b.id === 'mirror' && adj) a.jumps = 4;
        if (a.id === 'mirror' && dr + dc === 1) a.links.push(b);
      }
    }
    if (S.cls === 'sysadmin') for (const m of ms) m.dmgMul += 0.2;
    if (S.cls === 'netmage') for (const m of ms) m.dmgMul += 0.2; // beta.7b balance: NetMage early/mid damage parity
    for (const m of ms) { m.rate = Math.min(m.rate, 2.5); m.heatMul = Math.max(0.4, m.heatMul); m.dmgMul = Math.min(m.dmgMul, 4); }
    const ocs = S.manualOc ? effOcSpec(S) : null;
    if (ocs && !(S.cls === 'sysadmin' && S.immunity > 0)) w += ocs.w;
    S.psu = w; S.maxPsu = Math.max(S.maxPsu, w);
    S.dirty = false;
  }

  function addModule(id, k) {
    const u = unitById(id);
    if (!u || isLockedUnit(u) || !canBuild(k) || S.coins < u.cost || S.phase === 'won' || S.phase === 'lost') return false;
    if (u.cap && countOf(id)) return false;
    const [r, c] = k.split(',').map(Number);
    S.coins -= u.cost; S.placed[k] = id;
    const m = { id, k, r, c, x: c + 0.5, y: r + 0.5, tier: 1, spent: u.cost, cd: 0.2, proc: 0, jam: 0, flash: 0, rate: 1, heatMul: 1, dmgMul: 1, jumps: 3, links: [], spawn: null };
    if (id === 'daemon' || id === 'mirror') m.spawn = nearestLane(m.x, m.y);
    S.mods[k] = m; S.placedTotal++; S.everPlaced = true; S.lastPlaced = k;
    recompute(); boardSound('place'); return true;
  }
  function upgradeModule(k) {
    if (!preAllows('upgrade')) return false;
    const m = S.mods[k]; if (!m || m.tier >= MAX_TIER) return false;
    const c = upCost(m); if (S.coins < c) return false;
    S.coins -= c; m.spent += c; m.tier++; recompute(); boardSound('upgrade'); return true;
  }
  function sellModule(k) {
    if (!preAllows('movesell')) return false;
    const m = S.mods[k]; if (!m) return false;
    S.coins += sellVal(m); delete S.mods[k]; delete S.placed[k];
    if (S.inspect === k) S.inspect = null;
    if (S.lastPlaced === k) S.lastPlaced = null;
    recompute(); boardSound('sell'); return true;
  }
  function moveModule(from, to) {
    if (!preAllows('movesell')) return false;
    const m = S.mods[from];
    if (!m || movesAvail() <= 0 || !canBuild(to)) return false;
    const [r, c] = to.split(',').map(Number);
    delete S.mods[from]; delete S.placed[from];
    m.k = to; m.r = r; m.c = c; m.x = c + 0.5; m.y = r + 0.5;
    if (m.spawn) { m.spawn = nearestLane(m.x, m.y); m.anchors = null; }
    S.mods[to] = m; S.placed[to] = m.id; S.movesUsed++; S.lastPlaced = to;
    if (m.preBad && PRE_PORT_SET.has(to)) { m.preBad = false; say('Back online on a gold port.', 'MOVED', 'ok'); }
    recompute(); return true;
  }
  function unbolt(k) {
    if (!S.locked.has(k)) return false;
    const c = bayCost(); if (S.coins < c) return false;
    S.coins -= c; S.locked.delete(k); S.cleared.add(k); return true;
  }
  function upgradePsu() {
    if (!preAllows('psu')) return false;
    const cap = psuRunMax(S.hw);
    if (S.runPsu >= cap) return false;
    const cost = psuRunCost(S.runPsu, S.hw);
    if (S.coins < cost) return false;
    S.coins -= cost; S.runPsu++; S.psuCap = psuStartCap(S.hw) + S.runPsu * PSU_UP; recompute(); boardSound('upgrade'); return true;
  }
  function upgradeFans() {
    if (!preAllows('heat')) return false;
    const cap = fansRunMax(S.hw);
    if (S.runFans >= cap) return false;
    const cost = fansRunCost(S.runFans, S.hw);
    if (S.coins < cost) return false;
    S.coins -= cost; S.runFans++; boardSound('upgrade'); return true;
  }
  function upgradeSink() {
    if (!preAllows('heat')) return false;
    const cap = sinkRunMax(S.hw);
    if (S.runSink >= cap) return false;
    const cost = sinkRunCost(S.runSink, S.hw);
    if (S.coins < cost) return false;
    S.coins -= cost; S.runSink++; boardSound('upgrade'); return true;
  }
  function upgradeRunOc() {
    if (!S.hw || S.hw.ocLv <= 0 || S.runOc >= 1) return false;
    const cost = ocRunCost(S.hw);
    if (S.coins < cost) return false;
    S.coins -= cost; S.runOc = 1; recompute(); boardSound('upgrade'); return true;
  }
  function toggleManualOc() {
    if (!effOcSpec(S)) return false;
    if (!S.manualOc && ocLocked()) return false;
    S.manualOc = !S.manualOc; recompute(); return true;
  }
  function useRme() {
    if (!preAllows('heat')) return false;
    if (S.rmeCd > 0 || S.phase === 'won' || S.phase === 'lost') return false;
    S.temp = Math.max(TEMP_IDLE - 12, S.temp - RME_FLUSH);
    S.oc = RME_OC; S.rmeCd = RME_CD; S.rmeUsed++;
    for (const m of modList()) m.jam = 0;
    addFx({ t: 'ring', x: CORE[1] + 0.5, y: CORE[0] + 0.5, r: 6, col: '#67E8F9', life: 0.6 });
    return true;
  }

  function buildQueue(w) {
    const q = [];
    (waveTable()[w - 1] || []).forEach((g) => {
      for (let i = 0; i < g[1]; i++) q.push({ type: g[0], at: g[3] + i * g[2] + S.rand() * 0.4 });
    });
    q.sort((a, b) => a.at - b.at);
    return q;
  }
  function wavePorts(w) {
    const s = new Set(); (waveTable()[w - 1] || []).forEach((g) => s.add(g[0] === 'boss' ? '443' : g[0])); return s;
  }
  function startWave() {
    if (S.phase !== 'prep' || S.wave >= S.maxWaves) return false;
    const gate = preGate();
    if (gate) { if (!S.sim) { say(gate, 'GUIDE', 'warn', 3); render(); } return false; }
    S.wave++; S.phase = 'wave'; S.wt = 0; S.queue = buildQueue(S.wave);
    S.crew = crew(); S.shield = (S.wave === 4 || S.wave === 8) ? S.crew.surgeShieldHits : 0;
    S.movesUsed = 0; recompute();
    boardSound('wave'); return true;
  }
  const remaining = () => S.queue.length + S.enemies.length;
  function activePorts() {
    const s = new Set();
    if (S.phase !== 'wave') return s;
    for (const q of S.queue) s.add(q.type === 'boss' ? '443' : q.type);
    for (const e of S.enemies) s.add(e.port);
    return s;
  }
  function spawnEnemy(type) {
    if (S.enemies.length >= ENEMY_CAP) return;
    const T = THREATS[type]; const port = type === 'boss' ? '443' : type; const lane = LANES[port];
    const sm = stageHpMul(S.stage) * (preOf() ? (PRE_STAGE_HP[preOf()] || PRE_HP) : 1);
    const hp = (type === 'boss' ? (S.wave >= 8 ? 1900 : 820) : T.hp * waveHp(S.wave)) * sm;
    const e = { id: S.nid++, type, port, lane, d: 0, x: 0, y: 0, hp, max: hp, spd: T.spd * (0.95 + S.rand() * 0.1), slow: 0, slowT: 0, stun: 0, hit: 0, dead: false, jamT: 4 };
    lanePos(lane, 0, e);
    S.enemies.push(e); S.spawned[port] = (S.spawned[port] || 0) + 1;
  }
  function addFx(f) { if (S.sim) return; if (S.fx.length >= FX_CAP) S.fx.shift(); f.age = 0; S.fx.push(f); }
  function earn(n) { S.coins += Math.max(0, Math.round(n * (1 + S.crew.waveCoinBonus))); }

  function trigger(x, y) {
    for (const k in S.mods) {
      const m = S.mods[k];
      if (m.id === 'coredump' && m.proc <= 0 && Math.hypot(m.x - x, m.y - y) <= 3.2) m.armed = true;
    }
  }
  function damage(e, amt, src) {
    if (!e || e.dead) return;
    amt = fin(amt, 0); if (amt <= 0) return;
    const T = THREATS[e.type];
    if (S.crew.critBonus > 0 && S.rand() < S.crew.critBonus) amt *= 2;
    if (T.armor && src !== 'flak' && src !== 'snipe') amt = Math.max(amt * 0.5, amt - T.armor);
    const lk = S.lockdown;
    if (lk && lk.t > 0 && e.port === lk.lane && (src === 'spike' || src === 'shock')) amt *= 1 + lk.trapBonus;
    e.hp -= amt; e.hit = 0.08;
    if (e.hp <= 0) {
      e.dead = true; S.kills++;
      if (!preOf() || preAllows('power')) S.ocMeter = Math.min(ocCap(S.hw), S.ocMeter + OC_KILL_GAIN * ocChargeMul(S.hw));
      earn(e.port === '443' ? T.cr * 1.25 : T.cr);
      addFx({ t: 'burst', x: e.x, y: e.y, col: T.col, life: 0.28, r: T.r * 1.8 });
      trigger(e.x, e.y);
    }
  }
  function slowE(e, amt, dur) { if (e.type === 'boss') amt *= 0.5; e.slow = Math.max(e.slow, amt); e.slowT = Math.max(e.slowT, dur); }
  function inRange(m, e, r) { return !e.dead && (e.x - m.x) * (e.x - m.x) + (e.y - m.y) * (e.y - m.y) <= r * r; }
  function pick(m, r) {
    let best = null, bs = 1e9;
    for (const e of S.enemies) {
      if (!inRange(m, e, r)) continue;
      const left = e.lane.len - e.d;
      if (left < bs) { bs = left; best = e; }
    }
    return best;
  }
  function shoot(m, e, dmg, col, kind, spd) {
    S.shotsFired++;
    if (S.shots.length >= SHOT_CAP) { damage(e, dmg, kind); return; }
    S.shots.push({ x: m.x, y: m.y, ox: m.x, oy: m.y, tgt: e, dmg, col, kind, spd: spd || 14, tx: e.x, ty: e.y });
  }
  function beam(m, e, dmg, col, kind, w) {
    S.shotsFired++;
    addFx({ t: 'beam', x: m.x, y: m.y, x2: e.x, y2: e.y, col, life: 0.2, w: w || 1.6 });
    damage(e, dmg, kind);
  }
  function laneAnchor(m, L) {
    if (!m.anchors) m.anchors = {};
    if (m.anchors[L.id]) return m.anchors[L.id];
    const o = { x: 0, y: 0 }; let best = { lane: L, d: L.len - 0.5, dist: 1e9 };
    for (let d = 1; d < L.len - 0.4; d += 0.25) { lanePos(L, d, o); const dd = Math.hypot(o.x - m.x, o.y - m.y); if (dd < best.dist) best = { lane: L, d, dist: dd }; }
    return (m.anchors[L.id] = best);
  }
  function spawnDecoy(m, dmg) {
    if (!m.spawn) return;
    let sp = m.spawn;
    if (!S.enemies.some((e) => e.lane === sp.lane && e.d < sp.d)) {
      let bd = 1e9;
      for (const id in LANES) {
        const L = LANES[id]; if (!S.enemies.some((e) => e.lane === L && !e.dead)) continue;
        const cand = laneAnchor(m, L);
        if (cand.dist < bd && S.enemies.some((e) => e.lane === L && e.d < cand.d)) { bd = cand.dist; sp = cand; }
      }
    }
    if (S.decoys.length >= DECOY_CAP) { S.overload = Math.min(OVERLOAD_CAP, S.overload + 1); return; }
    const d = { lane: sp.lane, d: Math.max(0.2, sp.d - S.rand() * 0.4), x: 0, y: 0, dmg, life: 9, dead: false };
    lanePos(d.lane, d.d, d); S.decoys.push(d);
    S.maxDecoys = Math.max(S.maxDecoys, S.decoys.length);
  }

  function clockMult() {
    if (S.sdT > 0) return 0.10;
    let c = 1;
    if (S.psu > S.psuCap) c *= 0.85;
    if (S.throttled) c *= 0.75;
    if (S.oc > 0) c *= 1.15;
    const ocs = S.manualOc ? effOcSpec(S) : null;
    // Manual overclock adds nothing while thermally throttled, shut down, or rebooting.
    if (ocs && !S.throttled && S.rbT <= 0) c *= ocs.rate;
    if (S.immunity > 0) c *= 1 + (S.coolBoost || 0);
    return c;
  }
  const ocLocked = () => S.sdT > 0 || S.rbT > 0;

  // ---------------- beta.7b thermal state machine ----------------
  function tripBreaker(kind) {
    S.sdKind = kind; S.sdT = sdDur(S.hw); S.rbT = 0; S.sdCount++; boardSound('shutdown');
    S.manualOc = false; S.oc = 0; recompute();
    S.sdLog.push({ kind, t: Math.round(S.t * 10) / 10, wave: S.wave, temp: Math.round(S.temp * 10) / 10, psu: S.psu, cap: S.psuCap });
    say(kind === 'power' ? 'POWER TRIP · breaker open, fire rate 10%. Reduce PSU load.' : 'THERMAL SHUTDOWN · fire rate 10%. Cool the board.', kind === 'power' ? 'POWER TRIP' : 'THERMAL SHUTDOWN', 'bad', 2.5);
    addFx({ t: 'ring', x: CORE[1] + 0.5, y: CORE[0] + 0.5, r: 7, col: '#FB7185', life: 0.8 });
  }
  function updateThermal(dt) {
    const lim = effTempLimit(S);
    if (S.sdT > 0) {
      S.sdT -= dt;
      // power draw drops fast while the breaker is open
      S.psuShown = PSU_BASE + (S.psuShown - PSU_BASE) * Math.exp(-dt * 3.5);
      S.temp = Math.max(TEMP_IDLE - 4, S.temp - 6 * dt);
      if (S.sdT <= 0) { S.sdT = 0; S.rbT = rbDur(S.hw); }
      return;
    }
    S.psuShown = S.psu;
    if (S.rbT > 0) {
      S.rbT -= dt;
      if (S.rbT <= 0) { S.rbT = 0; S.sdKind = null; }
    }
    if (S.throttled) { if (S.temp <= lim - 5) S.throttled = false; }
    else if (S.temp >= lim) S.throttled = true;
    if (preOf() && !preAllows('heat')) { S.throttled = false; return; }
    if (S.throttled && preOf()) S.preSawThrottle = true;
    if (preOf() === 6 && S.phase === 'wave' && !S.preSdDone && S.wave >= 2 && S.wt >= 4 && S.rbT <= 0) {
      // Scripted, safe taste of thermal shutdown: fire rate drops briefly, leaks cannot end the pre-stage.
      S.preSdDone = true; S.preSawSd = true;
      S.temp = Math.max(S.temp, lim + 10);
      tripBreaker('thermal');
      return;
    }
    if (S.rbT <= 0 && S.phase === 'wave') {
      const critT = S.temp >= lim + 10, critP = S.psu > 1.25 * S.psuCap;
      if (critT || critP) tripBreaker(critT ? 'thermal' : 'power');
    }
  }

  function fireModule(m, dt, clk) {
    if (m.preBad) return; // beta.9a P3: offline until moved to a port or sold
    m.flash = Math.max(0, m.flash - dt);
    m.proc -= dt;
    if (m.jam > 0) { m.jam -= dt; return; }
    const s = STATS[m.id], st = tierStats(m.id, m.tier);
    const dmg = st.dmg * m.dmgMul;
    const col = unitCol(unitById(m.id));
    if (m.id === 'coredump' && m.armed && m.proc <= 0) {
      const e = pick(m, st.range);
      if (e) {
        m.armed = false; m.proc = 1.2 / (1 + S.crew.synergyProcBonus);
        const dx = e.x - m.x, dy = e.y - m.y, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
        const bolt = dmg * 0.9 * 1.25; // STR bonus
        for (const o of S.enemies) {
          if (o.dead) continue;
          const ox = o.x - m.x, oy = o.y - m.y, along = ox * ux + oy * uy;
          if (along < 0 || along > st.range) continue;
          if (Math.abs(ox * uy - oy * ux) < 0.45) damage(o, bolt, 'dump');
        }
        S.shotsFired++;
        addFx({ t: 'beam', x: m.x, y: m.y, x2: m.x + ux * st.range, y2: m.y + uy * st.range, col: '#FDBA74', life: 0.22, w: 3 });
        S.temp += st.heat * 0.5 * m.heatMul;
      }
    }
    m.cd -= dt * clk * m.rate;
    if (m.cd > 0) return;
    const reload = st.cd * S.crew.cooldownMult;
    if (s.kind === 'daemon') {
      const n = 2 + (m.tier >= 3 ? 1 : 0);
      for (let i = 0; i < n; i++) spawnDecoy(m, dmg);
      for (const k in S.mods) { const o = S.mods[k]; if (o.id === 'mirror' && o.links.indexOf(m) >= 0 && o.jam <= 0) spawnDecoy(m, dmg * 0.7); }
      m.cd = reload; m.flash = 0.12; S.temp += st.heat * 1.5 * m.heatMul; return;
    }
    const e = pick(m, st.range);
    if (!e) { m.cd = 0; return; }
    m.cd = reload; m.flash = 0.12;
    S.temp += st.heat * 1.5 * m.heatMul;
    switch (s.kind) {
      case 'spike':
        shoot(m, e, dmg, '#7DD3FC', 'spike', 12); slowE(e, 0.3, 1.2); e.stun = Math.max(e.stun, e.type === 'boss' ? 0 : 0.12); trigger(e.x, e.y); break;
      case 'pulse':
        shoot(m, e, dmg, m.id === 'pulse' ? '#22D3EE' : col, 'pulse', 13); break;
      case 'crane':
        shoot(m, e, dmg, '#34D399', 'crane', 11); break;
      case 'beacon':
        S.shotsFired++;
        addFx({ t: 'beam', x: m.x, y: m.y, x2: e.x, y2: e.y, col: '#6EE7B7', life: 0.24, w: 2.2 });
        addFx({ t: 'cross', x: e.x, y: e.y, col: '#A7F3D0', life: 0.3 });
        damage(e, dmg, 'beacon'); break;
      case 'breaker':
        shoot(m, e, dmg, '#FCD34D', 'breaker', 16); break;
      case 'nexus':
        S.shotsFired++;
        addFx({ t: 'beam', x: m.x, y: m.y, x2: e.x, y2: e.y, col: '#22E58B', life: 0.26, w: 3.4 });
        addFx({ t: 'beam', x: m.x, y: m.y, x2: e.x, y2: e.y, col: '#ECFDF5', life: 0.26, w: 1.2 });
        damage(e, dmg, 'nexus');
        for (const o of m.links) if (!o.dead) addFx({ t: 'spark', x: o.x, y: o.y, col: '#6EE7B7', life: 0.2 });
        break;
      case 'snipe':
        beam(m, e, dmg, '#E0F2FE', 'snipe', 1.3); break;
      case 'shock':
        S.shotsFired++;
        addFx({ t: 'ring', x: m.x, y: m.y, r: st.range, col: '#F59E0B', life: 0.35 });
        for (const o of S.enemies) if (inRange(m, o, st.range)) {
          o.d = Math.max(0, o.d - (o.type === 'boss' ? 0.08 : 0.35)); slowE(o, 0.4, 1.0); damage(o, dmg, 'shock');
        }
        trigger(m.x, m.y); break;
      case 'dump':
        shoot(m, e, dmg, '#FB923C', 'dump', 12); break;
      case 'flak': {
        S.shotsFired++;
        const ahead = { x: 0, y: 0 }; lanePos(e.lane, e.d + e.spd * (1 - e.slow) * 0.55, ahead);
        if (S.shots.length < SHOT_CAP) S.shots.push({ x: m.x, y: m.y, sx: m.x, sy: m.y, tx: ahead.x, ty: ahead.y, dmg, col: '#FBBF24', kind: 'flak', age: 0, dur: 0.55, splash: 1.1 });
        else damage(e, dmg, 'flak');
        break;
      }
      case 'siege':
        shoot(m, e, dmg, '#FDE68A', 'siege', 13);
        shoot({ x: m.x + 0.15, y: m.y - 0.1 }, e, dmg, '#F59E0B', 'siege', 11); break;
      case 'mirror': {
        let src = null;
        for (const o of m.links) if (o.id !== 'mirror' && o.id !== 'daemon' && (!src || tierStats(o.id, o.tier).dmg > tierStats(src.id, src.tier).dmg)) src = o;
        const md = Math.max(dmg * 0.85, src ? tierStats(src.id, src.tier).dmg * src.dmgMul * 0.85 * (1 + 0.2 * (m.tier - 1)) : 0);
        shoot(m, e, md * (1 + S.crew.synergyProcBonus), '#C4B5FD', 'mirror', 15);
        const dm = m.links.find((o) => o.id === 'daemon');
        if (dm) spawnDecoy(dm, tierStats('daemon', dm.tier).dmg * 0.7);
        break;
      }
      case 'arc': {
        S.shotsFired++;
        const hitSet = new Set(); let cur = e, px = m.x, py = m.y, d2 = dmg;
        for (let j = 0; j <= m.jumps && cur; j++) {
          hitSet.add(cur);
          addFx({ t: 'arc', x: px, y: py, x2: cur.x, y2: cur.y, col: '#A78BFA', life: 0.16 });
          px = cur.x; py = cur.y; damage(cur, d2, 'arc'); d2 *= 0.85;
          let nx = null, nd = 1.8;
          for (const o of S.enemies) { if (o.dead || hitSet.has(o)) continue; const dd = Math.hypot(o.x - px, o.y - py); if (dd < nd) { nd = dd; nx = o; } }
          cur = nx;
        }
        break;
      }
      case 'fork': {
        const scale = 1 + 0.04 * S.decoys.length + 0.08 * S.overload;
        const fd = dmg * Math.min(scale, 4);
        const ex = e.x, ey = e.y;
        beam(m, e, fd, '#F0ABFC', 'fork', 3.2);
        addFx({ t: 'ring', x: ex, y: ey, r: 1.1, col: '#E879F9', life: 0.3 });
        for (const o of S.enemies) if (o !== e && !o.dead && Math.hypot(o.x - ex, o.y - ey) < 1.1) damage(o, fd * 0.4, 'fork');
        break;
      }
    }
  }

  // ---------------- beta.7b class signature powers ----------------
  const chargesOf = () => Math.floor((S.ocMeter + 1e-9) / powerCost(S.hw, S.cls));
  const powerReady = () => S.ocMeter + 1e-9 >= powerCost(S.hw, S.cls) && S.phase !== 'won' && S.phase !== 'lost';
  function setPowerMode(mode) {
    mode = mode === 'manual' ? 'manual' : 'auto';
    S.powerMode = mode; S.powerArm = false;
    if (!S.sim && !S.pre) { const p = loadProg(); p.powerMode = mode; saveProg(p); }
    return mode;
  }
  function laneThreat() {
    // lane whose enemy is nearest the core, plus that enemy's distance to the core
    let best = null, bd = 1e9;
    for (const e of S.enemies) { if (e.dead) continue; const left = e.lane.len - e.d; if (left < bd) { bd = left; best = e; } }
    return best ? { lane: best.port, left: bd, e: best } : null;
  }
  function overloadTargets(primary) {
    const list = [];
    if (primary && !primary.dead) list.push(primary);
    if (classLv(S.hw, 'netmage') >= 1) {
      let second = null;
      for (const e of S.enemies) {
        if (e.dead || list.indexOf(e) >= 0) continue;
        if (!second || e.hp > second.hp || (e.hp === second.hp && (e.lane.len - e.d) < (second.lane.len - second.d))) second = e;
      }
      if (second) list.push(second);
    }
    return list;
  }
  function autoOverloadTarget() {
    let best = null;
    for (const e of S.enemies) {
      if (e.dead) continue;
      if (!best || e.hp > best.hp || (e.hp === best.hp && (e.lane.len - e.d) < (best.lane.len - best.d))) best = e;
    }
    return best;
  }
  // Fire the class power. manual=true applies the +15% effect bonus. target: lane id (Brute) or enemy (NetMage).
  function usePower(target, manual) {
    if (!preAllows('power')) return false;
    if (!S || !powerReady()) return false;
    const cls = S.cls, pw = POWERS[cls]; if (!pw) return false;
    const lv = classLv(S.hw, cls), b = manual ? MANUAL_BONUS : 1;
    const cost = powerCost(S.hw, cls);
    let info = {};
    if (cls === 'firewall_brute') {
      let lane = typeof target === 'string' ? target : (target && target.port) || null;
      if (!lane || !LANES[lane]) { const lt = laneThreat(); lane = lt ? lt.lane : null; }
      if (!lane) return false;
      const dur = (lv >= 1 ? 4.5 : 3) * b, kb = (lv >= 2 ? 2 : 1) * b;
      S.lockdown = { lane, t: dur, dur, trapBonus: 0.5 * b, kb };
      let pushed = 0;
      for (const e of S.enemies) {
        if (e.dead || e.port !== lane) continue;
        e.d = Math.max(0, e.d - (e.type === 'boss' ? kb * 0.5 : kb)); lanePos(e.lane, e.d, e); pushed++;
      }
      const L = LANES[lane], mid = { x: 0, y: 0 }; lanePos(L, L.len * 0.5, mid);
      addFx({ t: 'ring', x: mid.x, y: mid.y, r: 2.2, col: '#F59E0B', life: 0.6 });
      info = { lane, dur: Math.round(dur * 100) / 100, kb: Math.round(kb * 100) / 100, pushed };
      say('LOCKDOWN · PORT ' + lane + ' blocked ' + info.dur + 's · pushed back ' + info.kb + ' tiles · lane traps +' + Math.round(50 * b) + '% dmg', 'LOCKDOWN', 'warn', 2.6);
    } else if (cls === 'sysadmin') {
      const cool = 30 * b, imm = (lv >= 1 ? 10 : 8) * b;
      const before = S.temp;
      S.temp = Math.max(TEMP_IDLE - 12, S.temp - cool);
      S.immunity = Math.max(S.immunity, imm);
      S.coolBoost = 0.2 * b;
      if (S.sdT <= 0 && S.temp <= tempLimit(S.hw) - 5) S.throttled = false;
      recompute();
      let heal = 0;
      if (lv >= 2) { heal = Math.round(3 * b); S.core = Math.min(S.coreMax, S.core + heal); }
      addFx({ t: 'ring', x: CORE[1] + 0.5, y: CORE[0] + 0.5, r: 6, col: '#67E8F9', life: 0.7 });
      info = { cooled: Math.round((before - S.temp) * 10) / 10, immunity: Math.round(imm * 100) / 100, heal };
      say('COOLING PROTOCOL · -' + info.cooled + '°C · +' + Math.round(S.coolBoost * 100) + '% fire, free overclock ' + info.immunity + 's' + (heal ? ' · Core +' + heal + ' HP' : ''), 'COOLING', 'info', 2.6);
    } else if (cls === 'netmage') {
      let primary = target && typeof target === 'object' ? target : null;
      if (typeof target === 'number') primary = S.enemies.find((e) => e.id === target) || null;
      if (!primary || primary.dead) primary = autoOverloadTarget();
      if (!primary) return false;
      const radius = (1.5 + (lv >= 2 ? 0.5 : 0)) * b;
      const tg = overloadTargets(primary);
      for (const e of tg) {
        const boss = e.type === 'boss';
        if (!boss) e.stun = Math.max(e.stun, 2 * b);
        e.hacked = 2;
        S.blasts.push({ e, x: e.x, y: e.y, t: 2, dmg: e.max * 0.3 * (boss ? 0.5 : 1) * b, r: radius });
        addFx({ t: 'arc', x: CORE[1] + 0.5, y: CORE[0] + 0.5, x2: e.x, y2: e.y, col: '#C4B5FD', life: 0.35 });
      }
      info = { targets: tg.map((e) => e.id), radius: Math.round(radius * 100) / 100, stun: Math.round(2 * b * 100) / 100 };
      say('REMOTE OVERLOAD · ' + tg.length + ' target' + (tg.length > 1 ? 's' : '') + ' hacked · detonates in 2s', 'OVERLOAD', 'info', 2.4);
    }
    S.ocMeter = Math.max(0, S.ocMeter - cost);
    S.powerUses++; S.powerArm = false; boardSound('overcharge');
    S.powerLog.push(Object.assign({ cls, manual: !!manual, cost, t: Math.round(S.t * 10) / 10, wave: S.wave }, info));
    return true;
  }
  function updatePowers(dt) {
    if (preOf() && !preAllows('power')) { S.ocMeter = 0; return; }
    const cap = ocCap(S.hw), mul = ocChargeMul(S.hw);
    if (S.phase === 'wave') S.ocMeter = Math.min(cap, S.ocMeter + OC_TIME_RATE * mul * dt);
    else if (S.phase === 'prep') S.ocMeter = Math.min(cap, S.ocMeter + OC_PREP_RATE * mul * dt);
    if (S.ocMeter > cap) S.ocMeter = cap;
    if (S.immunity > 0) { S.immunity = Math.max(0, S.immunity - dt); if (S.immunity <= 0) recompute(); }
    if (S.lockdown) { S.lockdown.t -= dt; if (S.lockdown.t <= 0) S.lockdown = null; }
    for (const e of S.enemies) if (e.hacked > 0) e.hacked -= dt;
    if (S.blasts.length) {
      for (const bl of S.blasts) {
        if (bl.e && !bl.e.dead) { bl.x = bl.e.x; bl.y = bl.e.y; }
        bl.t -= dt;
        if (bl.t > 0) continue;
        bl.done = true;
        addFx({ t: 'ring', x: bl.x, y: bl.y, r: bl.r, col: '#E879F9', life: 0.45 });
        addFx({ t: 'burst', x: bl.x, y: bl.y, r: bl.r * 0.6, col: '#F0ABFC', life: 0.35 });
        for (const o of S.enemies) if (!o.dead && Math.hypot(o.x - bl.x, o.y - bl.y) <= bl.r) damage(o, bl.dmg, 'overload');
      }
      S.blasts = S.blasts.filter((bl) => !bl.done);
    }
    // AUTO activation
    if (S.powerMode !== 'auto' || S.phase !== 'wave' || !powerReady()) return;
    if (S.cls === 'firewall_brute') {
      const lt = laneThreat();
      if (lt && lt.left <= (S.stage === 1 ? 2 : 2)) usePower(lt.lane, false);
    } else if (S.cls === 'sysadmin') {
      if (S.temp >= 0.9 * effTempLimit(S) || S.enemies.filter((e) => !e.dead).length >= 5 || S.enemies.some((e) => !e.dead && e.type === 'boss')) usePower(null, false);
    } else if (S.cls === 'netmage') {
      const t = autoOverloadTarget();
      if (t && (t.type === 'boss' || S.enemies.filter((e) => !e.dead).length >= 3 || (t.lane.len - t.d) <= 4)) usePower(t, false);
    }
  }

  function endWave() {
    S.shots.length = 0; S.decoys.length = 0; S.overload = 0;
    for (const m of modList()) { m.jam = 0; m.armed = false; }
    let bonus = 25 + S.wave * 8;
    bonus += 15 * countOf('breaker');
    earn(bonus);
    let heal = 2 * countOf('beacon');
    const ch = S.crew.coreHealBonus;
    heal += ch > 0 && ch < 1 ? Math.round(S.coreMax * ch) : ch;
    S.core = Math.min(S.coreMax, S.core + heal);
    S.lastBonus = bonus;
    if (S.wave >= S.maxWaves) { S.phase = 'won'; return; }
    S.phase = 'prep'; S.movesUsed = 0;
  }

  function stepInner(dt) {
    S.t += dt;
    if (S.dirty) recompute();
    if (S.msgT > 0) { S.msgT -= dt; if (S.msgT <= 0) clearMsg(); }
    S.rmeCd = Math.max(0, S.rmeCd - dt); S.oc = Math.max(0, S.oc - dt);
    S.leakFlash = Math.max(0, S.leakFlash - dt);
    // passive cooling (scaled by permanent + in-run Fans) + manual overclock heat
    const excess = S.temp - TEMP_IDLE;
    const cool = excess > 0 ? (0.08 + excess * 0.062) * effFanCoolMul(S) * (1 + 0.15 * countOf('nexus')) * (S.oc > 0 ? 1.6 : 1) : excess * 0.5;
    const ocs = (S.manualOc && S.phase === 'wave' && S.sdT <= 0) ? effOcSpec(S) : null;
    const ocHeat = (ocs && S.immunity <= 0) ? ocs.heat : 0;
    S.temp = clamp(S.temp + (ocHeat - cool) * dt, 25, 130);
    if ((preOf() === 4 || preOf() === 6) && S.phase === 'wave' && S.sdT <= 0 && !S.preSawThrottle) S.temp = clamp(S.temp + 5.0 * dt, 25, 120);
    updateThermal(dt);
    updatePowers(dt);
    for (const f of S.fx) f.age += dt;
    if (S.fx.length) S.fx = S.fx.filter((f) => f.age < f.life);
    if (S.phase !== 'wave') return;
    S.wt += dt;
    while (S.queue.length && S.queue[0].at <= S.wt) spawnEnemy(S.queue.shift().type);

    for (const e of S.enemies) {
      if (e.dead) continue;
      e.hit = Math.max(0, e.hit - dt);
      if (e.slowT > 0) { e.slowT -= dt; if (e.slowT <= 0) { e.slow = 0; e.slowT = 0; } }
      const blocked = S.lockdown && S.lockdown.t > 0 && S.lockdown.lane === e.port;
      if (e.stun > 0) e.stun -= dt;
      else if (!blocked) e.d += e.spd * (1 - e.slow) * dt;
      lanePos(e.lane, e.d, e);
      if (e.type === 'boss') {
        e.jamT -= dt;
        if (e.jamT <= 0) {
          e.jamT = 5;
          let best = null, bd = 2.5;
          for (const m of modList()) { const dd = Math.hypot(m.x - e.x, m.y - e.y); if (dd < bd && m.jam <= 0) { bd = dd; best = m; } }
          if (best) { best.jam = 3; addFx({ t: 'arc', x: e.x, y: e.y, x2: best.x, y2: best.y, col: '#FB7185', life: 0.3 }); }
        }
      }
      if (e.d >= e.lane.len) {
        e.dead = true;
        if (S.shield > 0) { S.shield--; continue; }
        S.core = Math.max(preOf() ? 1 : 0, S.core - THREATS[e.type].leak); S.leakFlash = 0.3;
        addFx({ t: 'ring', x: CORE[1] + 0.5, y: CORE[0] + 0.5, r: 0.9, col: '#FB7185', life: 0.3 });
      }
    }
    if (S.core <= 0) { S.core = 0; S.phase = 'lost'; S.enemies = []; S.queue = []; S.shots = []; S.decoys = []; return; }

    const clk = clockMult();
    if (S.throttled) S.throttleTicks++;
    for (const k in S.mods) fireModule(S.mods[k], dt, clk);

    for (const p of S.shots) {
      if (p.kind === 'flak') {
        p.age += dt; const t = Math.min(1, p.age / p.dur);
        p.x = p.sx + (p.tx - p.sx) * t; p.y = p.sy + (p.ty - p.sy) * t - Math.sin(t * Math.PI) * 0.8;
        if (t >= 1) {
          p.dead = true;
          for (const o of S.enemies) if (!o.dead && Math.hypot(o.x - p.tx, o.y - p.ty) <= p.splash) damage(o, p.dmg, 'flak');
          addFx({ t: 'ring', x: p.tx, y: p.ty, r: p.splash, col: '#FBBF24', life: 0.3 });
        }
        continue;
      }
      if (p.tgt && !p.tgt.dead) { p.tx = p.tgt.x; p.ty = p.tgt.y; }
      const dx = p.tx - p.x, dy = p.ty - p.y, L = Math.hypot(dx, dy), mv = p.spd * dt;
      if (L <= mv) {
        p.dead = true;
        if (p.tgt && !p.tgt.dead) { damage(p.tgt, p.dmg, p.kind); addFx({ t: 'spark', x: p.tx, y: p.ty, col: p.col, life: 0.12 }); }
      } else { p.x += dx / L * mv; p.y += dy / L * mv; }
    }
    S.shots = S.shots.filter((p) => !p.dead);

    const ovl = 1 + 0.08 * S.overload;
    for (const d of S.decoys) {
      d.life -= dt; d.d -= 1.1 * dt;
      if (d.life <= 0 || d.d <= 0) { d.dead = true; continue; }
      lanePos(d.lane, d.d, d);
      for (const e of S.enemies) {
        if (e.dead) continue;
        if (Math.abs(e.x - d.x) < 0.35 && Math.abs(e.y - d.y) < 0.35) {
          damage(e, d.dmg * ovl, 'decoy'); slowE(e, 0.2, 0.5); trigger(e.x, e.y);
          addFx({ t: 'spark', x: d.x, y: d.y, col: '#C4B5FD', life: 0.15 });
          d.dead = true; break;
        }
      }
    }
    S.decoys = S.decoys.filter((d) => !d.dead);
    S.enemies = S.enemies.filter((e) => !e.dead);
    S.maxTemp = Math.max(S.maxTemp, S.temp);
    if (!S.queue.length && !S.enemies.length) endWave();
  }

  function stepCombat(dt) {
    if (!S) return;
    dt = fin(dt, 0);
    if (dt <= 0) return;
    if (dt > 0.1) dt = 0.1;
    try {
      stepInner(dt);
      S.coins = Math.max(0, fin(S.coins, 0));
      S.core = clamp(fin(S.core, 0), 0, S.coreMax);
      S.temp = clamp(fin(S.temp, TEMP_IDLE), 25, 120);
      S.psu = fin(S.psu, PSU_BASE);
      if (S.enemies.length > ENEMY_CAP) S.enemies.length = ENEMY_CAP;
      if (S.shots.length > SHOT_CAP) S.shots.length = SHOT_CAP;
      if (S.decoys.length > DECOY_CAP) S.decoys.length = DECOY_CAP;
      if (S.fx.length > FX_CAP) S.fx.length = FX_CAP;
      for (let i = 0; i < S.enemies.length; i++) {
        const e = S.enemies[i];
        if (!isFinite(e.hp) || !isFinite(e.d) || !isFinite(e.x) || !isFinite(e.y)) { e.dead = true; if (S.errors.length < 20) S.errors.push('non-finite enemy'); }
      }
      if (S.enemies.some((e) => e.dead)) S.enemies = S.enemies.filter((e) => !e.dead);
    } catch (err) {
      if (S.errors.length < 20) S.errors.push(String(err && err.message || err));
    }
  }

  // ---------------- Overlay ----------------
  let ov = null, cv = null, cx2 = null, raf = 0, lastT = 0, acc = 0, hudT = 0, cvSize = 0;
  // beta.8f: remember an unfinished run left for Home, so switching classes can abandon it once.
  const LEFT_RUN_KEY = 'spinner-td-b2-left-run-v1';
  let leftRun = null;
  try {
    const v = JSON.parse(localStorage.getItem(LEFT_RUN_KEY) || 'null');
    if (v && typeof v === 'object' && Number.isFinite(v.chips)) leftRun = v;
  } catch (e) {}
  function setLeftRun(v) {
    leftRun = v;
    try {
      if (v) localStorage.setItem(LEFT_RUN_KEY, JSON.stringify(v));
      else localStorage.removeItem(LEFT_RUN_KEY);
    } catch (e) {}
  }

  // ---------------- beta.8h pre-stage UI ----------------
  let preIntroEl = null;
  function closePreIntro() { if (preIntroEl) { preIntroEl.remove(); preIntroEl = null; } }
  function openPre(n, cls, chained) {
    n = Math.max(1, Math.min(PRE_COUNT, Math.floor(Number(n) || 1)));
    if (!ov) { ov = document.createElement('div'); ov.id = 'b2Overlay'; document.body.appendChild(ov); bindOverlay(ov); }
    closeHwModal(); closePreIntro();
    if (raf) cancelAnimationFrame(raf); raf = 0;
    const c = cls && CLASSES[cls] ? cls : activeClass();
    S = freshState(c, null, false, 1);
    S.pre = n; S.maxWaves = PRE_WAVES_N; S.coins = 300; S.preXp = 0;
    setupPre(n, !!chained);
    ov.hidden = false;
    document.documentElement.classList.add('b2Open');
    render();
    startLoop();
    showPreIntro();
  }
  function showPreIntro() {
    if (!S || !S.pre) return;
    closePreIntro();
    const info = PRE_INFO[S.pre], u = preNewUnit(S.cls, S.pre) || unitById(PRE_UNIT[S.cls]);
    const col = PICK_INFO[S.cls] ? PICK_INFO[S.cls].col : CLASSES[S.cls].col;
    preIntroEl = document.createElement('div');
    preIntroEl.id = 'b2PreIntro';
    preIntroEl.className = 'b2PreIntro';
    preIntroEl.style.setProperty('--pc', col);
    preIntroEl.innerHTML = '<div class="b2PreCard" role="dialog" aria-label="Pre-stage P' + S.pre + '">' +
      '<div class="b2PreKicker">TUTORIAL · PRE-STAGE P' + S.pre + ' / ' + PRE_COUNT + ' · ' + esc(CLASSES[S.cls].name.toUpperCase()) + '</div>' +
      '<h3>' + esc(info.name) + '</h3>' +
      '<p class="b2PreUnit">' + (S.pre === 1 ? 'Unit: ' : 'NEW UNIT: ') + '<b>' + esc(u.name) + '</b> · ' + esc(u.role || '') + '</p>' +
      '<p>' + esc(info.line) + '</p>' +
      '<p class="b2PreNote">Lineup: ' + esc(preUnlockedIds(S.cls, S.pre).map((id) => (unitById(id) || {}).name).join(', ')) + '</p>' +
      (S.preChained ? '<p class="b2PreNote">Your towers from P' + (S.pre - 1) + ' carried over.</p>' : '') +
      '<p class="b2PreNote">No Hardware chips · first clear +' + PRE_XP[S.pre] + ' XP · ' + PRE_WAVES_N + ' waves · leaks can\'t end this pre-stage</p>' +
      '<div class="b2PreBtns"><button type="button" class="b2PreGo" data-b2="prestart" id="b2PreStartBtn">START P' + S.pre + '</button>' +
      '<button type="button" class="b2PreSkip" data-b2="preskip" id="b2PreIntroSkip">Skip tutorial → Stage 1</button></div></div>';
    preIntroEl.addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-b2]'); if (!b) return;
      ev.stopPropagation();
      if (b.dataset.b2 === 'preskip') { closePreIntro(); markPreSkip(S.cls); openBeta2(S.cls, 1); }
      else if (b.dataset.b2 === 'prestart') closePreIntro();
    });
    document.body.appendChild(preIntroEl);
  }
  function preStrip() {
    if (!S.pre) return '';
    const nu = preNewUnit(S.cls, S.pre);
    return '<div class="b2PreStrip" id="b2PreStrip"><b>P' + S.pre + ' · ' + esc(PRE_INFO[S.pre].name) + '</b><span>' + (nu ? '<em class="b2PreNew">' + (S.pre === 1 ? 'UNIT' : 'NEW') + ': ' + esc(nu.name.toUpperCase()) + '</em> · ' : '') + esc(PRE_INFO[S.pre].line) + '</span></div>';
  }
  function preEndCard(won, p) {
    const n = S.pre, last = n >= PRE_COUNT;
    const seen = n === 6 ? (S.preSawSd ? ' · shutdown demo seen' : '') : n === 4 ? (S.preSawThrottle ? ' · throttle seen' : '') : '';
    return '<div class="b2End ' + (won ? 'won' : 'lost') + ' b2PreEnd" id="b2End"><div class="b2EndCard">' +
      '<h2>' + (won ? 'PRE-STAGE P' + n + ' CLEAR' : 'PRE-STAGE P' + n) + '</h2>' +
      '<small>TUTORIAL · ' + esc(PRE_INFO[n].name) + ' · WAVE ' + S.wave + '/' + PRE_WAVES_N + esc(seen) + '</small>' +
      '<div class="b2EndReward"><span>⚙ +0 CHIPS</span><small>Tutorial pre-stages pay no Hardware chips · TOTAL: ' + p.chips + '</small></div>' +
      '<div class="b2EndReward b2PreXp" id="b2PreXp"><span>★ ' + (S.preXp ? '+' + S.preXp + ' XP' : won ? '+0 XP' : 'XP ON CLEAR') + '</span><small>' + (S.preXp ? 'First clear · ' : won ? 'Replay · first-clear XP already earned · ' : 'First clear pays XP · ') + 'LV ' + profLevel() + ' · ' + profXp().xp + '/' + profXp().need + ' XP</small></div>' +
      '<div class="b2EndStats"><div><small>PRE-STAGE</small><b>P' + n + '/' + PRE_COUNT + '</b></div><div><small>KILLS</small><b>' + S.kills + '</b></div><div><small>CORE</small><b>' + S.core + '/' + S.coreMax + '</b></div><div><small>PEAK</small><b>' + Math.round(S.maxTemp) + '°C</b></div></div>' +
      '<div class="b2EndPrimary">' +
      (won ? '<button type="button" class="b2Go" data-b2="prenext" id="b2PreNextBtn"><b>' + (last ? 'START STAGE 1' : 'NEXT PRE-STAGE (P' + (n + 1) + ')') + '</b></button>'
           : '<button type="button" class="b2Go" data-b2="again" id="b2ReplayPriBtn"><b>RETRY P' + n + '</b></button>') +
      '<button type="button" class="b2PreSkip" data-b2="preskip" id="b2PreEndSkip"><b>Skip tutorial → Stage 1</b></button>' +
      '</div>' +
      '<div class="b2EndSub">' +
      (won ? '<button type="button" class="b2Spd" data-b2="again" id="b2ReplayBtn"><b>REPLAY</b></button>' : '') +
      '<button type="button" class="b2Spd" data-b2="campaign" id="b2CampBtn"><b>MAP</b></button>' +
      '<button type="button" class="b2Spd" data-b2="home" id="b2EndHomeBtn"><b>HOME</b></button>' +
      '</div></div></div>';
  }

  function openBeta2(cls, stage) {
    closePreIntro();
    if (!ov) { ov = document.createElement('div'); ov.id = 'b2Overlay'; document.body.appendChild(ov); bindOverlay(ov); }
    closeHwModal();
    if (leftRun) setLeftRun(null);
    S = freshState(activeClass(), null, false, stage);
    ov.hidden = false;
    document.documentElement.classList.add('b2Open');
    render();
    startLoop();
  }
  function closeBeta2(goHome) {
    if (S && !S.sim && !S.pre && S.wave > 0 && !ended() && !S.defeatRecorded) {
      setLeftRun({ cls: S.cls, stage: S.stage, wave: S.wave, chips: defeatChipReward(S.stage, wavesClearedOnLoss()) });
    }
    if (raf) cancelAnimationFrame(raf); raf = 0;
    closeHwModal();
    if (ov) ov.hidden = true;
    document.documentElement.classList.remove('b2Open');
    S = null;
    if (goHome !== false) {
      try { if (window.__V51 && window.__V51.closeViews) window.__V51.closeViews(); } catch (e) {}
      try { if (window.__TD && window.__TD.screen) window.__TD.screen('home'); } catch (e) {}
    }
    syncChrome();
  }
  function startLoop() {
    if (raf) cancelAnimationFrame(raf);
    lastT = performance.now(); acc = 0; hudT = 0;
    raf = requestAnimationFrame(frame);
  }
  function frame(now) {
    raf = 0;
    if (!S || !ov || ov.hidden) return;
    const el = clamp((now - lastT) / 1000, 0, 0.1); lastT = now;
    acc += el * S.speed;
    const before = S.phase;
    let n = 0;
    while (acc >= STEP && n < 8) { stepCombat(STEP); acc -= STEP; n++; }
    if (n >= 8) acc = 0;
    if (S.phase !== before) onPhase();
    drawCombat();
    hudT -= el;
    if (hudT <= 0) { hudT = 0.1; syncLive(); }
    raf = requestAnimationFrame(frame);
  }
  function onPhase() {
    S.craneFrom = null;
    if (S.phase === 'prep') {
      say('Wave ' + S.wave + ' cleared · +' + S.lastBonus + ' cr', 'CLEARED', 'ok', 2.8);
    } else {
      S.inspect = null; S.railPop = null; S.psuOpen = false; S.thermOpen = false; S.ocOpen = false; S.sel = null; clearMsg();
      if (S.phase === 'won' && !S.sim && !S.victoryRecorded && S.pre) {
        S.victoryRecorded = true; markPreClear(S.cls, S.pre);
        S.chipsEarned = 0; S.firstClear = false; S.unlockedUnit = null;
        S.preXp = preGrantXp(S.cls, S.pre);
        preCarry[S.cls] = { from: S.pre, mods: modList().map((m) => ({ id: m.id, k: m.k, tier: m.tier })) };
      } else if (S.phase === 'won' && !S.sim && !S.victoryRecorded) {
        S.victoryRecorded = true;
        const r = recordStageVictory(S.stage);
        S.chipsEarned = r.earned; S.firstClear = r.first; S.unlockedUnit = r.unlockedUnit;
      }
      if (S.phase === 'lost' && S.pre) { S.defeatRecorded = true; S.chipsEarned = 0; }
      else if (S.phase === 'lost') recordDefeat();
    }
    render();
  }
  // beta.8d: defeats pay 1 chip per wave cleared, capped below the stage's first-clear reward.
  const wavesClearedOnLoss = () => Math.max(0, Math.min(MAX_WAVES, (S.wave || 0) - 1));
  function defeatChipReward(stage, cleared) {
    return Math.max(0, Math.min(cleared, stageChipReward(stage, true) - 1));
  }
  function recordDefeat() {
    if (!S || S.sim || S.defeatRecorded) return;
    S.defeatRecorded = true;
    S.wavesCleared = wavesClearedOnLoss();
    const earned = defeatChipReward(S.stage, S.wavesCleared);
    const p = loadProg();
    p.chips += earned;
    saveProg(p);
    S.chipsEarned = earned;
    try { syncChrome(); } catch (e) {}
  }

  function pcbSvg() {
    const C = 100, W = N * C;
    const cx = (c) => c * C + C / 2, cy = (r) => r * C + C / 2;
    let micro = '';
    for (let i = 1; i < N; i++) {
      micro += '<path d="M0 ' + (i * C) + 'H' + W + 'M' + (i * C) + ' 0V' + W + '" stroke="#0E1A2A" stroke-width="2"/>';
    }
    const seeds = [[0, 1, 3], [1, 4, 2], [3, 3, 2], [5, 0, 3], [6, 2, 2], [7, 5, 2], [2, 6, 1], [4, 5, 2]];
    seeds.forEach((s, i) => {
      const x = s[1] * C + 8, y = s[0] * C + 92;
      micro += '<path d="M' + x + ' ' + y + 'h' + (s[2] * 40) + 'l14 -14h30" fill="none" stroke="' + (i % 2 ? '#7C4A1E' : '#0E4A63') + '" stroke-width="2.5" opacity=".55"/>';
      micro += '<circle cx="' + x + '" cy="' + y + '" r="4" fill="none" stroke="' + (i % 2 ? '#7C4A1E' : '#0E4A63') + '" stroke-width="2" opacity=".6"/>';
    });
    let bus = '';
    const order = PORTS.slice().sort((a, b) => (a.daily ? 1 : 0) - (b.daily ? 1 : 0));
    order.forEach((p, pi) => {
      const off = p.daily ? 0 : (pi - 1) * 9;
      const pts = [[cx(p.lane[0][1]) + off, 0]].concat(p.lane.map((q) => [cx(q[1]) + off, cy(q[0]) + off]));
      const d = 'M' + pts.map((q) => q[0] + ' ' + q[1]).join('L');
      const active = !S.port || S.port === p.id;
      const col = p.daily ? '#F5B942' : '#38BDF8';
      bus += '<g class="b2Lane' + (p.daily ? ' daily' : '') + (S.port === p.id ? ' on' : '') + '" data-lane="' + p.id + '" opacity="' + (active ? 1 : .45) + '">' +
        '<path d="' + d + '" fill="none" stroke="' + col + '" stroke-opacity=".10" stroke-width="' + (p.daily ? 46 : 30) + '" stroke-linejoin="round" stroke-linecap="round"/>' +
        '<path d="' + d + '" fill="none" stroke="' + col + '" stroke-opacity="' + (p.daily ? .75 : .45) + '" stroke-width="' + (p.daily ? 7 : 4) + '" stroke-linejoin="round"/>' +
        '<path class="b2Flow" d="' + d + '" fill="none" stroke="' + (p.daily ? '#FDE68A' : '#BAE6FD') + '" stroke-width="' + (p.daily ? 13 : 10) + '" stroke-linecap="round" stroke-dasharray="0.1 70" style="animation-delay:-' + (pi * 0.23) + 's"/>' +
        '</g>';
    });
    pathSet.forEach((k) => {
      if (k === CORE_K) return;
      const [r, c] = k.split(',').map(Number);
      const p = laneOf[k];
      bus += '<rect x="' + (c * C + 14) + '" y="' + (r * C + 14) + '" width="72" height="72" rx="8" fill="none" stroke="' + (p.daily ? '#F5B942' : '#38BDF8') + '" stroke-opacity=".16" stroke-width="2"/>';
    });
    return '<svg class="b2Pcb" viewBox="0 0 ' + W + ' ' + W + '" preserveAspectRatio="none" aria-hidden="true">' + micro + bus + '</svg>';
  }

  function hud() {
    const cls = CLASSES[S.cls];
    const stat = (id, lbl, val, tone) => '<span class="b2Stat ' + tone + '" id="' + id + '"><small>' + lbl + '</small><b>' + val + '</b></span>';
    return '<div class="b2Hud">' +
      '<button type="button" class="b2Home" data-b2="home" id="b2HomeBtn" aria-label="Home">' + I.home + '<span>HOME</span></button>' +
      '<div class="b2Class cls-' + S.cls + '" id="b2ClassLabel" style="--cc:' + (PICK_INFO[S.cls] ? PICK_INFO[S.cls].col : cls.col) + '"><small>' + (S.pre ? 'PRE-STAGE P' + S.pre + '/' + PRE_COUNT : 'STAGE ' + S.stage + '/' + MAX_STAGES) + '</small><b>' + esc(cls.name) + '</b></div>' +
      stat('b2Coins', 'CREDITS', S.coins, 'coin') +
      stat('b2Core', 'CORE', S.core + '/' + S.coreMax, 'core') +
      stat('b2Temp', 'TEMP', Math.round(S.temp) + '°C', 'therm') +
      '</div>';
  }

  const SHAPE = {
    diamond: '<path d="M5 .8 9.2 5 5 9.2.8 5z"/>', tri: '<path d="M5 1 9.3 8.8H.7z"/>',
    square: '<rect x="1.4" y="1.4" width="7.2" height="7.2" rx=".8"/>', hex: '<path d="M2.8 1h4.4L9.5 5 7.2 9H2.8L.5 5z"/>',
  };
  const shapeIco = (id) => svg('0 0 10 10', '<g fill="' + THREATS[id].col + '">' + SHAPE[THREATS[id].shape] + '</g>', 'b2Shape');

  function patch() {
    return '<div class="b2Patch" id="b2Patch">' +
      '<div class="b2PatchHead">' + I.screw + '<span>INGRESS PATCH PANEL</span><em id="b2PatchSt">U01 · 10GbE</em>' + I.screw + '</div>' +
      '<div class="b2Ports">' + PORTS.map((p) =>
        '<button type="button" class="b2Port' + (p.daily ? ' daily' : '') + (S.port === p.id ? ' on' : '') + '" data-port="' + p.id + '" style="--pc:' + p.col + '">' +
        (p.daily ? '<span class="b2Quest">DAILY QUEST</span>' : '<span class="b2PortIdx">' + shapeIco(p.id) + '<span class="b2PortTag">INBOUND</span></span>') +
        '<span class="b2JackWrap">' + portSvg(p.jack) + '<i class="b2Led"></i></span>' +
        '<span class="b2PortLbl">PORT ' + p.id + '<br><b>' + (p.daily ? 'DAILY' : p.name) + '</b></span>' +
        '</button>').join('') + '</div></div>';
  }

  function leftRail() {
    let segs = '';
    for (let i = 9; i >= 0; i--) segs += '<i></i>';
    const ocs = effOcSpec(S);
    const ocLbl = !ocs ? 'OC LOCKED' : (S.manualOc ? 'OC ON' : 'OC OFF');
    return '<aside class="b2Rail left">' +
      '<button type="button" class="b2Mod b2OcMod' + (S.manualOc ? ' active' : '') + (!ocs ? ' locked' : '') + (S.railPop === 'clock' ? ' on' : '') + '" data-b2="overclock" id="b2OcBtn" aria-label="Clock and overclock controls"><span class="b2ML">CLOCK</span><b class="b2MV g" id="b2Clock">2.40</b><i class="b2ClkRing" aria-hidden="true"></i><i class="b2StageOv" aria-hidden="true"></i><em class="b2StageChip" aria-hidden="true">+STAGE</em><small class="b2OcTag" id="b2OcTag">' + ocLbl + '</small></button>' +
      '<button type="button" class="b2Mod grow b2PsuMod' + (S.railPop === 'psu' ? ' on' : '') + '" data-b2="psu" id="b2PsuBtn" aria-label="PSU load and in-run boost"><span class="b2ML">PSU</span><div class="b2PsuBar" id="b2PsuBar">' + segs + '</div><span class="b2LabTicks" id="b2PsuTicks" aria-hidden="true"></span><i class="b2StageOv" aria-hidden="true"></i><em class="b2StageChip" aria-hidden="true">+STAGE</em><div class="b2Grp"><b class="b2MV g" id="b2PsuV">' + S.psu + '</b><small class="b2MU" id="b2PsuC">/' + S.psuCap + 'W</small></div></button>' +
      '<button type="button" class="b2Mod b2Rme' + (S.railPop === 'rme' ? ' on' : '') + '" data-b2="rme" id="b2Rme" aria-label="RME coolant flush"><span class="b2ML">RME</span><span class="b2RmeRing" id="b2RmeRing">' + I.wrench + '</span><b class="b2RmeSt" id="b2RmeSt">READY</b></button>' +
      '</aside>';
  }
  function rightRail() {
    const tLim = effTempLimit(S);
    const limPct = clamp(Math.round((tLim / 120) * 100), 60, 96);
    const sinkTag = '<i>LAB ' + (S.hw.heatsinkLv || 0) + '</i><i>STAGE +' + (S.runSink || 0) + '</i>';
    return '<aside class="b2Rail right">' +
      '<button type="button" class="b2Mod b2TapMod' + (S.railPop === 'sink' ? ' on' : '') + '" id="b2SinkBtn" data-b2="sink" aria-label="Heatsink in-run boost"><span class="b2ML">SINK</span>' + heatsinkSvg() + '<i class="b2SinkCap" aria-hidden="true"></i><i class="b2StageOv" aria-hidden="true"></i><em class="b2StageChip" aria-hidden="true">+STAGE</em>' + '<small class="b2MU b2SinkTag" id="b2SinkLv">' + sinkTag + '</small></button>' +
      '<button type="button" class="b2Mod grow b2TapMod' + (S.railPop === 'fans' ? ' on' : '') + '" id="b2FansBtn" data-b2="fans" aria-label="Cooling fans in-run boost"><span class="b2ML">FANS</span><div class="b2Fans">' + fanSvg(0) + fanSvg(1) + fanSvg(2) + '</div><span class="b2AirLines" aria-hidden="true"><i></i><i></i><i></i></span><i class="b2StageOv" aria-hidden="true"></i><em class="b2StageChip" aria-hidden="true">+STAGE</em><small class="b2MU c" id="b2Rpm">2.0K RPM</small></button>' +
      '<button type="button" class="b2Mod b2TapMod' + (S.railPop === 'temp' ? ' on' : '') + '" id="b2TempMod" data-b2="thermal" aria-label="Temperature details"><span class="b2ML">TEMP</span><b class="b2MV a" id="b2TempV">' + Math.round(S.temp) + '°C</b><div class="b2Gauge"><i id="b2Gauge" style="width:' + clamp(Math.round((S.temp / 120) * 100), 0, 100) + '%"></i><em id="b2GaugeLim" style="left:' + limPct + '%"></em></div><small class="b2MU" id="b2TempLim">/' + tLim + '°</small></button>' +
      '</aside>';
  }

  function waveBar() {
    return '<div class="b2Ctrl" id="b2Ctrl">' +
      '<button type="button" class="b2Go" data-b2="wave" id="b2Go"><b id="b2GoT"></b><small id="b2GoS"></small></button>' +
      '<button type="button" class="b2Spd' + (S.speed === 2 ? ' on' : '') + '" data-b2="speed" id="b2Spd" aria-label="Game speed"><small>SPEED</small><b>' + S.speed + 'X</b></button>' +
      '</div>';
  }
  function fmt(n) { return n >= 10 ? Math.round(n) : (Math.round(n * 10) / 10); }
  const crIco = (n, plus) => '<span class="b2Cr">' + I.coin + (plus ? '+' : '') + n + '</span>';
  const stageTag = '<span class="b2ScopeTag stage">THIS STAGE</span>';
  function moduleSheet() {
    if (ended()) return '';
    const m = S.inspect && S.mods[S.inspect];
    if (m) {
      const u = unitById(m.id), a = tierStats(m.id, m.tier), maxed = m.tier >= MAX_TIER, b = maxed ? a : tierStats(m.id, m.tier + 1);
      const cost = maxed ? 0 : upCost(m);
      const canMove = movesAvail() > 0;
      const poor = !maxed && S.coins < cost;
      const showUp = preAllows('upgrade'), showMS = preAllows('movesell');
      const label = maxed ? 'Maximum tier reached' : 'Upgrade to T' + (m.tier + 1) + ', ' + cost + ' credits. ' + fullUpgradeGains(a, b) + (poor ? '. Need ' + (cost - S.coins) + ' more credits' : '');
      return '<div class="b2ModSheet b2ModPop canMove" id="b2Ins" role="dialog" data-anchor="' + esc(S.inspect) + '" aria-label="' + esc(u.name) + ' upgrades" style="--uc:' + unitCol(u) + '">' +
        '<div class="b2PopHead"><span class="b2InsName">' + esc(u.name.toUpperCase()) + '</span><span id="b2Tier">T' + m.tier + (maxed ? ' · MAX' : '') + '</span></div>' +
        '<div class="b2PopBtns' + (showUp && showMS ? '' : ' b2PreFew') + '">' +
        (!showUp ? '<span class="b2PreLockNote">▲ Upgrades unlock in P2</span>' : '') +
        (!showUp ? '' : '<button type="button" class="b2Act up' + (poor ? ' poor' : '') + '" data-b2="upgrade" id="b2Up" aria-label="' + esc(label) + '" aria-disabled="' + (maxed || poor ? 'true' : 'false') + '" title="' + esc(label) + '"' + (maxed ? ' disabled' : '') + '>' +
          '<b>' + (maxed ? 'MAX' : '▲ UPGRADE') + '</b>' +
          '<small id="b2UpGain">' + (maxed ? 'T' + m.tier + ' · fully upgraded' : 'T' + (m.tier + 1) + ' · ' + crIco(cost)) + '</small>' +
          (maxed ? '' : '<span class="b2PopGain" id="b2PopGain">' + upgradeGains(a, b) + '</span>') + '</button>') +
        (!showMS ? '' : '<button type="button" class="b2Act sell" data-b2="sell" id="b2Sell" aria-label="Sell for ' + sellVal(m) + ' credits"><b>SELL</b><small>' + crIco(sellVal(m), true) + '</small></button>') +
        (!showMS ? '' : canMove ? '<button type="button" class="b2Act mv" data-b2="move" id="b2Move" aria-label="Move module with Hot-Swap Crane"><b>MOVE</b><small>FREE</small></button>'
                 : '<button type="button" class="b2Act mv off" data-b2="move" id="b2Move" disabled aria-disabled="true" aria-label="Move unavailable: needs Hot-Swap Crane"><b>MOVE</b><small>needs Crane</small></button>') +
        '</div><i class="b2PopArrow" aria-hidden="true"></i></div>';
    }
    return '';
  }
  function fullUpgradeGains(a, b) {
    return 'DMG +' + fmt(b.dmg - a.dmg) + ' · RATE +' + fmt(1 / b.cd - 1 / a.cd) + '/s · RANGE +' + (Math.round((b.range - a.range) * 100) / 100);
  }
  function upgradeGains(a, b) {
    const d1 = (n) => String(Math.round(n * 10) / 10);
    if (b.dmg > a.dmg) return 'DMG ' + d1(a.dmg) + ' → ' + d1(b.dmg);
    return 'RATE ' + d1(1 / a.cd) + ' → ' + d1(1 / b.cd) + '/s';
  }
  function railSheet() {
    if (ended() || !S.railPop) return '';
    const pop = S.railPop;
    if (pop === 'psu') {
      const cap = psuRunMax(S.hw), used = S.runPsu, maxed = used >= cap;
      const cost = maxed ? 0 : psuRunCost(used, S.hw), poor = !maxed && S.coins < cost;
      const nextCap = S.psuCap + PSU_UP;
      return '<div class="b2RailPop" id="b2Ins" role="dialog" data-rail-anchor="#b2PsuBtn" data-rail-side="right" aria-label="Power supply boosts" style="--uc:#22E58B">' +
        '<div class="b2PopHead"><span class="b2InsName">POWER SUPPLY</span><span class="b2RailTag">' + used + '/' + cap + ' THIS STAGE</span>' + stageTag + '</div>' +
        '<div class="b2RailStat"><span>' + S.psu + '/' + S.psuCap + 'W</span>' + (maxed ? '<em>MAX</em>' : '<em>→ ' + nextCap + 'W</em>') + '</div>' +
        '<div class="b2RailNote">Over cap: −15% fire rate. Over 125%: shutdown.</div>' +
        '<div class="b2PopBtns">' +
          '<button type="button" class="b2Act up' + (poor ? ' poor' : '') + '" data-b2="psuup" id="b2PsuUp"' + (maxed ? ' disabled' : '') + ' aria-disabled="' + (maxed || poor ? 'true' : 'false') + '"><b>' + (maxed ? 'CAPPED' : '+250W PSU') + '</b><small>' + (maxed ? 'LAB FOR MORE' : crIco(cost)) + '</small></button>' +
          '<button type="button" class="b2Act close" data-b2="psu" aria-label="Close PSU menu"><b>✕</b><small>CLOSE</small></button>' +
        '</div><i class="b2PopArrow" aria-hidden="true"></i></div>';
    }
    if (pop === 'fans') {
      const cap = fansRunMax(S.hw), used = S.runFans, maxed = used >= cap;
      const cost = maxed ? 0 : fansRunCost(used, S.hw), poor = !maxed && S.coins < cost;
      const cur = effFanCoolMul(S), nxt = cur + FANS_RUN_STEP;
      return '<div class="b2RailPop" id="b2Ins" role="dialog" data-rail-anchor="#b2FansBtn" data-rail-side="left" aria-label="Cooling fan boosts" style="--uc:#38BDF8">' +
        '<div class="b2PopHead"><span class="b2InsName">COOLING FANS</span><span class="b2RailTag">' + used + '/' + cap + ' THIS STAGE</span>' + stageTag + '</div>' +
        '<div class="b2RailStat"><span>Cool ' + cur.toFixed(2) + 'x</span>' + (maxed ? '<em>MAX</em>' : '<em>→ ' + nxt.toFixed(2) + 'x</em>') + '</div>' +
        '<div class="b2RailNote">+18% passive cooling speed for this stage.</div>' +
        '<div class="b2PopBtns">' +
          '<button type="button" class="b2Act up' + (poor ? ' poor' : '') + '" data-b2="fansup" id="b2FansUp"' + (maxed ? ' disabled' : '') + ' aria-disabled="' + (maxed || poor ? 'true' : 'false') + '"><b>' + (maxed ? 'CAPPED' : '+18% FANS') + '</b><small>' + (maxed ? 'LAB FOR MORE' : crIco(cost)) + '</small></button>' +
          '<button type="button" class="b2Act close" data-b2="fans" aria-label="Close Fans menu"><b>✕</b><small>CLOSE</small></button>' +
        '</div><i class="b2PopArrow" aria-hidden="true"></i></div>';
    }
    if (pop === 'sink') {
      const cap = sinkRunMax(S.hw), used = S.runSink, maxed = used >= cap;
      const cost = maxed ? 0 : sinkRunCost(used, S.hw), poor = !maxed && S.coins < cost;
      const cur = effTempLimit(S), nxt = cur + SINK_RUN_STEP;
      return '<div class="b2RailPop" id="b2Ins" role="dialog" data-rail-anchor="#b2SinkBtn" data-rail-side="left" aria-label="Heatsink boosts" style="--uc:#38BDF8">' +
        '<div class="b2PopHead"><span class="b2InsName">HEATSINK</span><span class="b2RailTag">' + used + '/' + cap + ' THIS STAGE</span>' + stageTag + '</div>' +
        '<div class="b2RailStat"><span>Limit ' + cur + '°C</span>' + (maxed ? '<em>MAX</em>' : '<em>→ ' + nxt + '°C</em>') + '</div>' +
        '<div class="b2RailNote">+4°C throttle &amp; shutdown limit for this stage.</div>' +
        '<div class="b2PopBtns">' +
          '<button type="button" class="b2Act up' + (poor ? ' poor' : '') + '" data-b2="sinkup" id="b2SinkUp"' + (maxed ? ' disabled' : '') + ' aria-disabled="' + (maxed || poor ? 'true' : 'false') + '"><b>' + (maxed ? 'CAPPED' : '+4°C SINK') + '</b><small>' + (maxed ? 'LAB FOR MORE' : crIco(cost)) + '</small></button>' +
          '<button type="button" class="b2Act close" data-b2="sink" aria-label="Close Heatsink menu"><b>✕</b><small>CLOSE</small></button>' +
        '</div><i class="b2PopArrow" aria-hidden="true"></i></div>';
    }
    if (pop === 'clock') {
      const ocs = effOcSpec(S);
      if (!ocs) {
        return '<div class="b2RailPop" id="b2Ins" role="dialog" data-rail-anchor="#b2OcBtn" data-rail-side="right" aria-label="Manual overclock locked" style="--uc:#F59E0B">' +
          '<div class="b2PopHead"><span class="b2InsName">OVERCLOCK</span><span class="b2RailTag">OC LOCKED</span>' + stageTag + '</div>' +
          '<div class="b2RailStat"><span>Lab OC LV 0</span><em>Unlock in Lab</em></div>' +
          '<div class="b2RailNote">Unlock Manual Overclock in Hardware Lab to toggle +fire rate &amp; buy +1 Stage boost tier.</div>' +
          '<div class="b2PopBtns">' +
            '<button type="button" class="b2Act up" data-b2="hardware"><b>HARDWARE LAB</b><small>UNLOCK</small></button>' +
            '<button type="button" class="b2Act close" data-b2="occlose" aria-label="Close Overclock menu"><b>✕</b><small>CLOSE</small></button>' +
          '</div><i class="b2PopArrow" aria-hidden="true"></i></div>';
      }
      const curLv = Math.min(OC_TIERS.length - 1, S.hw.ocLv + S.runOc);
      const canBoost = S.runOc < 1 && curLv < OC_TIERS.length - 1;
      const nextSpec = canBoost ? OC_TIERS[curLv + 1] : null;
      const cost = ocRunCost(S.hw), poor = canBoost && S.coins < cost;
      const lockedNow = !S.manualOc && ocLocked();
      return '<div class="b2RailPop" id="b2Ins" role="dialog" data-rail-anchor="#b2OcBtn" data-rail-side="right" aria-label="Manual overclock controls" style="--uc:#F59E0B">' +
        '<div class="b2PopHead"><span class="b2InsName">OVERCLOCK T' + curLv + '</span><span class="b2RailTag">' + S.runOc + '/1 THIS STAGE</span>' + stageTag + '</div>' +
        '<div class="b2RailStat"><span>+' + ocs.pct + '% fire</span><em>' + (S.manualOc ? 'OC ON' : 'OC OFF') + '</em></div>' +
        '<div class="b2RailNote">+' + ocs.w + 'W PSU &amp; +' + ocs.heat.toFixed(1) + '°C/s heat. No bonus while throttled.</div>' +
        '<div class="b2PopBtns">' +
          '<button type="button" class="b2Act ' + (S.manualOc ? 'sell' : 'up') + (lockedNow ? ' poor' : '') + '" data-b2="octoggle" id="b2OcToggle"' + (lockedNow ? ' disabled' : '') + '><b>' + (lockedNow ? 'HOLD' : S.manualOc ? 'OC OFF' : 'OC ON') + '</b><small>' + (lockedNow ? (S.sdT + S.rbT).toFixed(1) + 's' : '+' + ocs.pct + '% FIRE') + '</small></button>' +
          '<button type="button" class="b2Act up' + (!canBoost || poor ? ' poor' : '') + '" data-b2="ocup" id="b2OcUp"' + (!canBoost ? ' disabled' : '') + ' aria-disabled="' + (!canBoost || poor ? 'true' : 'false') + '"><b>' + (!canBoost ? 'BOOSTED' : '+1 TIER') + '</b><small>' + (!canBoost ? '1/1 THIS STAGE' : crIco(cost)) + '</small>' + (nextSpec ? '<span class="b2OcNext">→ +' + nextSpec.pct + '%</span>' : '') + '</button>' +
          '<button type="button" class="b2Act close" data-b2="occlose" aria-label="Close Overclock menu"><b>✕</b><small>CLOSE</small></button>' +
        '</div><i class="b2PopArrow" aria-hidden="true"></i></div>';
    }
    if (pop === 'temp') {
      const tLim = effTempLimit(S), rmeBusy = S.rmeCd > 0;
      return '<div class="b2RailPop" id="b2Ins" role="dialog" data-rail-anchor="#b2TempMod" data-rail-side="left" aria-label="Thermal status" style="--uc:#38BDF8">' +
        '<div class="b2PopHead"><span class="b2InsName">THERMAL STATUS</span><span class="b2RailTag">' + Math.round(S.temp) + '°/' + tLim + '°C</span></div>' +
        '<div class="b2RailStat"><span>Throttle ' + tLim + '°C</span><em>Trip ' + (tLim + 10) + '°C</em></div>' +
        '<div class="b2RailNote">-25% fire at ' + tLim + '°C until ' + (tLim - 5) + '°C. Tap SINK or FANS to boost.</div>' +
        '<div class="b2PopBtns">' +
          '<button type="button" class="b2Act up' + (rmeBusy ? ' poor' : '') + '" data-b2="rme" id="b2TempRme"' + (rmeBusy ? ' disabled' : '') + '><b>RME FLUSH</b><small>' + (rmeBusy ? Math.ceil(S.rmeCd) + 's CD' : '-22°C') + '</small></button>' +
          '<button type="button" class="b2Act close" data-b2="thermal" aria-label="Close Thermal menu"><b>✕</b><small>CLOSE</small></button>' +
        '</div><i class="b2PopArrow" aria-hidden="true"></i></div>';
    }
    if (pop === 'rme') {
      const rmeBusy = S.rmeCd > 0;
      return '<div class="b2RailPop" id="b2Ins" role="dialog" data-rail-anchor="#b2Rme" data-rail-side="right" aria-label="RME coolant flush" style="--uc:#67E8F9">' +
        '<div class="b2PopHead"><span class="b2InsName">RME COOLANT</span><span class="b2RailTag">' + (rmeBusy ? Math.ceil(S.rmeCd) + 's CD' : 'READY') + '</span></div>' +
        '<div class="b2RailStat"><span>Flush -22°C</span><em>+15% fire 4s</em></div>' +
        '<div class="b2RailNote">Cools board instantly, clears module jams. 12s cooldown.</div>' +
        '<div class="b2PopBtns">' +
          '<button type="button" class="b2Act up' + (rmeBusy ? ' poor' : '') + '" data-b2="rme"' + (rmeBusy ? ' disabled' : '') + '><b>' + (rmeBusy ? 'COOLING' : 'FLUSH NOW') + '</b><small>' + (rmeBusy ? Math.ceil(S.rmeCd) + 's' : 'FREE') + '</small></button>' +
          '<button type="button" class="b2Act close" data-b2="railclose" aria-label="Close RME menu"><b>✕</b><small>CLOSE</small></button>' +
        '</div><i class="b2PopArrow" aria-hidden="true"></i></div>';
    }
    return '';
  }
  function positionRailPop() {
    if (!S || !ov || ov.hidden) return;
    const p = ov.querySelector('.b2RailPop');
    if (!p) return;
    const sel = p.dataset.railAnchor;
    const anchor = sel && ov.querySelector(sel);
    if (!anchor) { p.hidden = true; return; }
    const t = anchor.getBoundingClientRect(), pr = p.getBoundingClientRect();
    const w = pr.width, h = pr.height;
    const vw = document.documentElement.clientWidth || window.innerWidth, vh = window.innerHeight;
    const edge = 6, gap = 6;
    const cx = t.left + t.width / 2, cy = t.top + t.height / 2;
    const lim = (v, lo, hi) => Math.max(lo, Math.min(v, Math.max(lo, hi)));
    const pref = p.dataset.railSide || (cx < vw / 2 ? 'right' : 'left');
    let side = pref, x = 0, y = 0;
    const avoid = [];
    ['#b2Go', '#b2Ctrl', '.b2Rack'].forEach((q) => { const el = ov.querySelector(q); if (el) avoid.push(el.getBoundingClientRect()); });
    const ovArea = (x0, y0, q) => Math.max(0, Math.min(x0 + w, q.right) - Math.max(x0, q.left)) * Math.max(0, Math.min(y0 + h, q.bottom) - Math.max(y0, q.top));
    const opts = [];
    const add = (sd, x0, y0, rank) => {
      x0 = lim(x0, edge, vw - edge - w); y0 = lim(y0, edge, vh - edge - h);
      if (ovArea(x0, y0, t) > 1) return;
      let pen = rank;
      avoid.forEach((q) => { pen += ovArea(x0, y0, q) * 4; });
      opts.push({ sd, x: x0, y: y0, pen });
    };
    const other = pref === 'right' ? 'left' : 'right';
    const sidePos = (sd) => sd === 'right' ? [t.right + gap, lim(cy - h / 2, edge, vh - edge - h)] : [t.left - gap - w, lim(cy - h / 2, edge, vh - edge - h)];
    if (pref === 'right' ? t.right + gap + w <= vw - edge : t.left - gap - w >= edge) { const q = sidePos(pref); add(pref, q[0], q[1], 0); [-40, -80, 40, 80, -120].forEach((dy, i) => add(pref, q[0], q[1] + dy, 1 + i * 0.1)); }
    if (other === 'right' ? t.right + gap + w <= vw - edge : t.left - gap - w >= edge) { const q = sidePos(other); add(other, q[0], q[1], 6); }
    if (t.top - gap - h >= edge) add('above', cx - w / 2, t.top - gap - h, 8);
    add('below', cx - w / 2, t.bottom + gap, 9);
    if (!opts.length) {
      side = pref;
      if (pref === 'right') { x = t.right + gap; y = lim(cy - h / 2, edge, vh - edge - h); }
      else { x = t.left - gap - w; y = lim(cy - h / 2, edge, vh - edge - h); }
      x = lim(x, edge, vw - edge - w); y = lim(y, edge, vh - edge - h);
    } else {
      opts.sort((a, b) => a.pen - b.pen);
      side = opts[0].sd; x = opts[0].x; y = opts[0].y;
    }
    p.style.left = x + 'px'; p.style.top = y + 'px';
    p.dataset.side = side;
    const arrow = p.querySelector('.b2PopArrow');
    if (arrow) {
      if (side === 'above' || side === 'below') arrow.style.left = lim(cx - x, 14, w - 14) + 'px';
      else arrow.style.top = lim(cy - y, 14, h - 14) + 'px';
    }
  }
  function positionModulePop() {
    positionRailPop();
    if (!S || !ov || ov.hidden) return;
    const p = ov.querySelector('.b2ModPop');
    if (!p) return;
    const tile = S.inspect && tileEl(S.inspect);
    if (!tile) { p.hidden = true; return; }
    const t = tile.getBoundingClientRect(), pr = p.getBoundingClientRect();
    const w = pr.width, h = pr.height;
    const vw = document.documentElement.clientWidth || window.innerWidth, vh = window.innerHeight;
    const edge = 4, gap = 5;
    const cx = t.left + t.width / 2, cy = t.top + t.height / 2;
    const lim = (v, lo, hi) => Math.max(lo, Math.min(v, Math.max(lo, hi)));
    const area = (x, y, q) => Math.max(0, Math.min(x + w, q.right) - Math.max(x, q.left)) * Math.max(0, Math.min(y + h, q.bottom) - Math.max(y, q.top));
    const candidates = [];
    const base = {
      above: [cx - w / 2, t.top - gap - h],
      below: [cx - w / 2, t.bottom + gap],
      left: [t.left - gap - w, cy - h / 2],
      right: [t.right + gap, cy - h / 2]
    };
    const lanes = [];
    const [r0, c0] = S.inspect.split(',').map(Number);
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue;
      const k = key(r0 + dr, c0 + dc);
      if (r0 + dr < 0 || r0 + dr >= N || c0 + dc < 0 || c0 + dc >= N || !pathSet.has(k)) continue;
      const el = tileEl(k);
      if (el) {
        const q = el.getBoundingClientRect();
        lanes.push({q, weight: Math.abs(dr) + Math.abs(dc) === 1 ? 2 : 1});
      }
    }
    Object.keys(base).forEach((side) => {
      const vertical = side === 'above' || side === 'below';
      const shifts = vertical ? [0, -18, 18] : [0];
      shifts.forEach((shift) => {
        const x = lim(base[side][0] + shift, edge, vw - edge - w);
        const y = lim(base[side][1], edge, vh - edge - h);
        if (area(x, y, t) > 0) return;
        // Clamping must not push the popover across the selected tile or its ring.
        if (side === 'above' && y + h > t.top - gap + .5) return;
        if (side === 'below' && y < t.bottom + gap - .5) return;
        if (side === 'left' && x + w > t.left - gap + .5) return;
        if (side === 'right' && x < t.right + gap - .5) return;
        if (x < 0 || y < 0 || x + w > vw || y + h > vh) return;
        const dist = Math.hypot(x + w / 2 - cx, y + h / 2 - cy);
        let lane = 0;
        lanes.forEach((l) => {
          const total = Math.max(1, (l.q.right - l.q.left) * (l.q.bottom - l.q.top));
          lane += l.weight * area(x, y, l.q) / total;
        });
        let score = {above: 0, below: 14, left: 40, right: 40}[side];
        // Open inward on the top row, leaving the ingress ports visible.
        if (r0 === 0 && side === 'above') score += 30;
        score += Math.min(lane, 4) * 5;
        score += Math.abs(shift) * .22;
        if (dist > 60) score += (dist - 60) * 3;
        candidates.push({side, x, y, score});
      });
    });
    candidates.sort((a, b) => a.score - b.score);
    const best = candidates[0] || {side: 'above', x: lim(cx - w / 2, edge, vw - edge - w), y: lim(t.top - gap - h, edge, vh - edge - h)};
    // The overlay is the fixed containing block; compensate for any offset.
    p.style.left = best.x + 'px'; p.style.top = best.y + 'px';
    p.dataset.side = best.side;
    const arrow = p.querySelector('.b2PopArrow');
    if (arrow) {
      if (best.side === 'above' || best.side === 'below') arrow.style.left = lim(cx - best.x, 12, w - 12) + 'px';
      else arrow.style.top = lim(cy - best.y, 12, h - 12) + 'px';
    }
  }
  function console_() {
    const w = S.phase === 'wave' ? S.wave : Math.min(waveTotal(), S.wave + 1);
    const counts = {};
    (waveTable()[w - 1] || []).forEach((g) => { counts[g[0]] = (counts[g[0]] || 0) + g[1]; });
    const list = ['22', '53', '80', '443'].map((id) => '<div class="b2Thr' + (counts[id] ? '' : ' off') + '" data-thr="' + id + '">' + shapeIco(id) +
      '<span>' + THREATS[id].name.toUpperCase() + '</span><b id="b2Thr' + id + '">' + (counts[id] || 0) + '</b></div>').join('');
    const boss = counts.boss ? '<span class="b2BossTag">BOSS SURGE · 443</span>' : '<span>' + (S.cls === 'netmage' ? '<i id="b2DecoyN">DECOYS 0</i>' : 'KILLS <i id="b2Kills">' + S.kills + '</i>') + '</span>';
    return '<div class="b2Rack b2Intel">' +
      '<div class="b2RackHead"><span>' + (S.phase === 'wave' ? 'INCOMING' : 'NEXT') + ' · WAVE ' + w + '</span>' + boss + '</div>' +
      '<div class="b2ThrList">' + list + '</div>' +
      '<div class="b2Prog">' + Array.from({ length: waveTotal() }, (_, i) => '<i class="' + (i < S.wave - (S.phase === 'wave' ? 1 : 0) ? 'done' : i === S.wave - 1 && S.phase === 'wave' ? 'now' : '') + (!S.pre && (i === 3 || i === 7) ? ' boss' : '') + '"></i>').join('') + '</div>' +
      '</div>';
  }

  function board() {
    let h = '<div class="b2Center"><div class="b2PcbFrame">' +
      '<i class="b2Fid tl"></i><i class="b2Fid tr"></i><i class="b2Fid bl"></i><i class="b2Fid br"></i>' +
      '<div class="b2Board" id="b2Board">' + pcbSvg();
    const bc = bayCost();
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const k = key(r, c);
      let kind = 'open', inner = '';
      if (pathSet.has(k)) {
        kind = 'path' + (laneOf[k].daily ? ' daily' : '');
        if (k === CORE_K) { kind += ' core'; inner = coreSvg; }
      } else if (S.locked.has(k)) {
        kind = 'locked'; inner = baySvg + '<span class="b2BayLbl"><small>BAY</small>' + bc + '</span>';
      } else {
        if (preOf() && PRE_PORT_SET.has(k)) kind += ' b2PrePort';
        inner = '<span class="b2Slot ' + ((r + c) % 3 === 0 ? 'dimm' : 'pcie') + '"></span>';
      }
      const p = S.placed[k];
      if (p) {
        const u = unitById(p); const m = S.mods[k];
        const canUp = m.tier < MAX_TIER && S.coins >= upCost(m);
        inner = '<span class="b2UnitIco" style="color:' + unitCol(u) + '">' + chipSvg(u) + '</span>' + tierFx(m) + '<span class="b2LockPip" title="Locked in position">' + I.bolt + '</span><i class="b2ULed"></i>' +
          '<span class="b2TierPip">T' + m.tier + '</span>' +
          '<span class="b2UpPip' + (canUp ? ' ready' : '') + '" data-upk="' + k + '" title="Tap to see upgrade options">▲</span>';
        kind += ' filled b2t' + m.tier + ' b2cls-' + S.cls + (S.inspect === k ? ' focus' : '') + (m.preBad ? ' b2PreBad' : '');
      }
      if (S.cleared.has(k)) kind += ' cleared';
      h += '<div class="b2Tile ' + kind + (S.craneFrom === k ? ' craneSrc' : '') + '" data-r="' + r + '" data-c="' + c + '" data-k="' + k + '">' + inner + '</div>';
    }
    h += '<svg class="b2Range" id="b2Range" aria-hidden="true"></svg><div class="b2WarnBar" id="b2WarnBar"></div>' + '<div class="b2SdFlash" id="b2SdFlash" hidden></div><i class="b2Scan" id="b2Scan" aria-hidden="true"><b></b></i></div>' +
      '<div class="b2CoreRow">' + powerDock() + '<div class="b2CoreBar" id="b2CoreBar"><span class="b2CoreTag">CPU CORE</span><span class="b2CoreHp"><i id="b2CoreFill" style="width:' + (S.core / S.coreMax * 100) + '%"></i></span><span class="b2CoreN" id="b2CoreN">' + S.core + '/' + S.coreMax + '</span></div></div>' +
      '</div>';
    return h + waveBar() + console_() + '</div>';
  }

  function powerDock() {
    const pw = POWERS[S.cls], cls = CLASSES[S.cls];
    return '<div class="b2PwrDock" id="b2PwrDock" style="--pc:' + cls.col + '">' +
      '<button type="button" class="b2PwrBtn" data-b2="power" id="b2PwrBtn" aria-label="' + esc(pw.name) + ' class power">' +
        '<span class="b2PwrRing" id="b2PwrRing"></span><b class="b2PwrN" id="b2PwrN">0</b><small id="b2PwrLbl">' + esc(pw.short) + '</small>' +
      '</button>' +
      '<button type="button" class="b2PwrMode" data-b2="powermode" id="b2PwrMode" aria-label="Switch power activation AUTO or MANUAL"><small>MODE</small><b id="b2PwrModeT">' + (S.powerMode === 'manual' ? 'MANUAL' : 'AUTO') + '</b></button>' +
      '</div>';
  }

  function unitLine(u) {
    return '<b>' + esc(u.name.toUpperCase()) + '</b> · R ' + esc(u.rl);
  }
  function hint() {
    if (S.pre) { const g = preGate(); if (g) return 'P' + S.pre + ' · ' + g; if (S.pre === 4 && S.throttled) return 'P4 · Throttled! Tap RME to cool the board.'; return 'P' + S.pre + ' · ' + PRE_INFO[S.pre].name + ': ' + PRE_INFO[S.pre].line; }
    if (S.wave === 0 && S.phase === 'prep') {
      if (!Object.keys(S.mods).length) return 'Step 1/3 · Place a module on a socket.';
      return 'Step 2/3 · Tap START WAVE to defend the Core.';
    }
    if (S.wave === 1 && S.phase === 'wave') return 'Step 3/3 · Watch TEMP and PSU. Tap RME to cool.';
    return '';
  }
  function statusData() {
    const selU = S.sel ? unitById(S.sel) : null;
    const ins = S.inspect && S.mods[S.inspect];
    let tag = { t: 'BALANCED', tone: 'ok' }, tip;
    const h = hint();
    if (S.msg) { tip = esc(S.msg); if (S.tag) tag = S.tag; }
    else if (S.craneFrom) { tag = { t: 'HOT-SWAP', tone: 'info' }; tip = '<b>HOT-SWAP CRANE</b> · Tap an open socket to relocate'; }
    else if (S.sdT > 0) { tag = { t: S.sdKind === 'power' ? 'POWER TRIP' : 'SHUTDOWN', tone: 'bad' }; tip = (S.sdKind === 'power' ? 'POWER TRIP' : 'THERMAL SHUTDOWN') + ' · fire rate 10% for ' + S.sdT.toFixed(1) + 's, then reboot.'; }
    else if (S.rbT > 0) { tag = { t: 'REBOOT', tone: 'warn' }; tip = 'Rebooting · overclock locked for ' + S.rbT.toFixed(1) + 's.'; }
    else if (S.powerArm) { tag = { t: 'TARGET', tone: 'info' }; tip = S.cls === 'firewall_brute' ? '<b>LOCKDOWN</b> · Tap a lane or its port to block it.' : '<b>REMOTE OVERLOAD</b> · Tap an enemy on a lane.'; }
    else if (S.throttled) { tag = { t: 'THERMAL -25%', tone: 'bad' }; tip = 'Thermal throttle (-25% fire, overclock ignored) until ' + (tempLimit(S.hw) - 5) + '°C. Tap <b>RME</b>.'; }
    else if (S.psu > S.psuCap) { tag = { t: 'PSU LOAD', tone: 'warn flash' }; tip = 'Over capacity: fire rate -15%. Above 125% trips the breaker. Tap the <b>PSU</b> rail.'; }
    else if (ins) { tag = { t: 'SEATED', tone: 'info' }; tip = unitLine(unitById(ins.id)); }
    else if (selU) { tag = { t: 'MODULE', tone: 'info' }; tip = unitLine(selU); }
    else if (h) { tag = { t: 'GUIDE', tone: 'info' }; tip = esc(h); }
    else if (modList().some((m) => m.jam > 0)) { tag = { t: 'JAM', tone: 'bad' }; tip = 'A module is jammed. Tap <b>RME</b> to clear it.'; }
    else if (S.phase === 'wave') { tag = { t: S.oc > 0 ? 'OVERCLOCK' : 'LIVE', tone: S.oc > 0 ? 'info' : 'ok' }; tip = 'Defending the CPU Core. Tap a seated module to upgrade it.'; }
    else { tag = { t: 'STANDBY', tone: 'ok' }; tip = 'Seat or upgrade modules, then tap NEXT WAVE.'; }
    return { tag, tip };
  }
  function status() {
    const d = statusData();
    return '<div class="b2Tip" id="b2Tip"><span class="b2Pill ' + d.tag.tone + '" id="b2Pill"><i></i>' + esc(d.tag.t) + '</span><span class="b2TipTxt" id="b2TipTxt">' + d.tip + '</span></div>';
  }

  function tray() {
    const cls = CLASSES[S.cls]; const lv = profLevel(); const xp = profXp();
    const btn = (u) => {
      const lk = isLockedUnit(u);
      const capped = u.cap && countOf(u.id);
      return '<button type="button" class="b2Unit' + (S.sel === u.id ? ' sel' : '') + (lk ? ' lk' : '') + (u.cap ? ' cap' : '') + (capped ? ' used' : '') + '" data-u="' + u.id + '" aria-label="' + esc(u.name) + '" style="--uc:' + unitCol(u) + '">' +
        '<span class="b2UIco">' + glyph(u) + '</span>' +
        '<span class="b2UBody"><span class="b2UName">' + esc(u.short) + '</span>' +
        (lk ? '<span class="b2LvLock">' + I.lock + 'STG ' + unlockStage(u) + '</span>' : '<span class="b2UMeta"><span class="b2Cost">' + I.coin + u.cost + '</span><span class="b2R">R' + esc(u.rl) + '</span></span>') + '</span>' +
        (u.cap && !lk ? '<span class="b2CapTag">CAP</span>' : '') +
        '</button>';
    };
    if (S.pre) {
      const ids = preUnlockedIds(S.cls, S.pre), newId = preUnlockList(S.cls)[S.pre - 1];
      const pbtn = (u) => {
        const tiers = modList().filter((m) => m.id === u.id).map((m) => m.tier);
        const best = tiers.length ? Math.max.apply(null, tiers) : 0;
        return btn(u).replace('</button>', (u.id === newId && S.pre > 1 ? '<span class="b2PreNewTag">NEW</span>' : '') + (best ? '<span class="b2PreTier t' + best + '">T' + best + (tiers.length > 1 ? ' ×' + tiers.length : '') + '</span>' : '') + '</button>');
      };
      const us = ids.map((id) => unitById(id)).filter(Boolean);
      return '<div class="b2Tray b2PreTray" id="b2Tray">' +
        '<div class="b2RowLbl"><span style="color:' + cls.col + '">TUTORIAL · ' + us.length + ' UNIT' + (us.length > 1 ? 'S' : '') + '</span><span id="b2Lv">LV ' + lv + ' · ' + xp.xp + '/' + xp.need + ' XP</span></div>' +
        '<div class="b2Row b2PreRowUnits">' + us.map(pbtn).join('') + '<button type="button" class="b2PreSkip" data-b2="preskip" id="b2PreSkipBtn">Skip → Stage 1</button></div></div>';
    }
    return '<div class="b2Tray" id="b2Tray">' +
      '<div class="b2RowLbl"><span>UNIVERSAL BASICS</span><span id="b2Lv">LV ' + lv + ' · ' + xp.xp + '/' + xp.need + ' XP</span></div>' +
      '<div class="b2Row">' + BASICS.map(btn).join('') + '</div>' +
      '<div class="b2RowLbl"><span style="color:' + cls.col + '">' + esc(cls.name.toUpperCase()) + ' · SPECIALS + CAPSTONE</span><button type="button" id="b2Wave" data-b2="all">' + (unlockAll() ? 'TEST · ALL UNLOCKED' : 'BREAK MODE') + '</button></div>' +
      '<div class="b2Row four">' + KITS[S.cls].map(btn).join('') + '</div></div>';
  }

  function chipReason() {
    const full = stageChipReward(S.stage, true), part = stageChipReward(S.stage, false);
    if (S.firstClear) return 'first clear · +' + full + ' chips';
    return 'replay · ' + part + ' of ' + full + ' chips';
  }
  function endCard() {
    if (S.phase !== 'won' && S.phase !== 'lost') return '';
    if (S.phase === 'won' && !S.sim && !S.victoryRecorded && S.pre) {
      S.victoryRecorded = true; markPreClear(S.cls, S.pre);
      S.chipsEarned = 0; S.firstClear = false; S.unlockedUnit = null;
      S.preXp = preGrantXp(S.cls, S.pre);
      preCarry[S.cls] = { from: S.pre, mods: modList().map((m) => ({ id: m.id, k: m.k, tier: m.tier })) };
    } else if (S.phase === 'won' && !S.sim && !S.victoryRecorded) {
      S.victoryRecorded = true;
      const r = recordStageVictory(S.stage);
      S.chipsEarned = r.earned; S.firstClear = r.first; S.unlockedUnit = null;
    }
    if (S.phase === 'lost' && S.pre) { S.defeatRecorded = true; S.chipsEarned = 0; }
    else if (S.phase === 'lost') recordDefeat();
    const won = S.phase === 'won';
    const lostCleared = won ? 0 : (S.wavesCleared != null ? S.wavesCleared : wavesClearedOnLoss());
    const hasNext = won && S.stage < MAX_STAGES;
    const p = loadProg();
    if (S.pre) return preEndCard(won, p);
    return '<div class="b2End ' + (won ? 'won' : 'lost') + '" id="b2End"><div class="b2EndCard">' +
      '<small>' + (won ? 'STAGE ' + S.stage + ' CLEARED · ' + (S.firstClear ? 'NEXT STAGE UNLOCKED' : 'REPLAY CLEAR') : 'STAGE ' + S.stage + ' · WAVE ' + S.wave + '/' + MAX_WAVES) + '</small>' +
      '<h2>' + (won ? 'VICTORY' : 'CORE OFFLINE') + '</h2>' +
      '<div class="b2EndClassProgress" id="b2EndClassProgress">' + esc(CLASSES[p.progressClass].name) + ' · ' + p.clearedStages.length + '/' + MAX_STAGES + ' cleared · Next stage ' + p.classProgress[p.progressClass].nextStage + '</div>' +
      (won ? '<div class="b2EndReward"><span>⚙ +' + S.chipsEarned + ' CHIPS</span><small>' + chipReason() + ' · TOTAL: ' + p.chips + '</small></div>'
        : '<div class="b2EndReward lost" id="b2DefeatReward"><span>⚙ +' + (S.sim ? defeatChipReward(S.stage, lostCleared) : (S.chipsEarned || 0)) + ' CHIPS</span><small>' + lostCleared + (lostCleared === 1 ? ' wave' : ' waves') + ' cleared · 1 chip per wave · TOTAL: ' + p.chips + '</small></div>') +
      (won && S.unlockedUnit ? '<div class="b2EndUnlock">UNLOCKED: <b>' + esc(S.unlockedUnit.name.toUpperCase()) + '</b></div>' : '') +
      '<div class="b2EndStats"><div><small>STAGE</small><b>' + S.stage + '/' + MAX_STAGES + '</b></div><div><small>KILLS</small><b>' + S.kills + '</b></div><div><small>CORE</small><b>' + S.core + '/' + S.coreMax + '</b></div><div><small>PEAK</small><b>' + Math.round(S.maxTemp) + '°C</b></div></div>' +
      '<div class="b2EndPrimary">' +
      (hasNext ? '<button type="button" class="b2Go" data-b2="next" id="b2NextStageBtn"><b>NEXT STAGE (' + (S.stage + 1) + ')</b></button>' : '<button type="button" class="b2Go" data-b2="again" id="b2ReplayPriBtn"><b>REPLAY STAGE ' + S.stage + '</b></button>') +
      '<button type="button" class="b2HwBtn" data-b2="hardware" id="b2EndHwBtn"><b>⚙ HARDWARE LAB</b><small>' + p.chips + ' CHIPS</small></button>' +
      '</div>' +
      '<div class="b2EndSub">' +
      (hasNext ? '<button type="button" class="b2Spd" data-b2="again" id="b2ReplayBtn"><b>REPLAY</b></button>' : '') +
      '<button type="button" class="b2Spd" data-b2="campaign" id="b2CampBtn"><b>MAP</b></button>' +
      '<button type="button" class="b2Spd" data-b2="home" id="b2EndHomeBtn"><b>HOME</b></button>' +
      '</div>' +
      '</div></div>';
  }

  let live = {};
  function render() {
    if (!S || !ov || S.sim) return;
    ov.classList.toggle('b2Pre', !!S.pre);
    for (let i = 1; i <= PRE_COUNT; i++) ov.classList.toggle('b2Pre' + i, S.pre === i);
    ov.classList.toggle('b2PreNoHeat', !!S.pre && !preAllows('heat'));
    ov.classList.toggle('b2PreNoPsu', !!S.pre && !preAllows('psu'));
    ov.classList.toggle('b2PreNoPwr', !!S.pre && !preAllows('power'));
    ov.style.setProperty('--t', (-(performance.now() / 1000)).toFixed(2) + 's');
    ov.innerHTML = hud() + preStrip() +
      '<div class="b2Chassis">' + patch() + '<svg class="b2Manifold" id="b2Manifold" aria-hidden="true"></svg>' +
      '<div class="b2Bay">' + leftRail() + board() + rightRail() + '</div></div>' +
      status() + tray() + moduleSheet() + railSheet() + endCard();
    if ((S.phase === 'won' || S.phase === 'lost') && !ov.hidden && document.getElementById('b2End') && window.SpinnerAudio) window.SpinnerAudio.end(S, S.phase === 'won');
    if (!cv) { cv = document.createElement('canvas'); cv.id = 'b2Fx'; cv.className = 'b2Fx'; cv.setAttribute('aria-hidden', 'true'); cx2 = cv.getContext('2d'); }
    document.getElementById('b2Board').appendChild(cv);
    live = {};
    sizeCanvas();
    drawManifold();
    drawRange();
    syncLive();
    positionModulePop();
    drawCombat();
  }
  function sizeCanvas() {
    const bd = document.getElementById('b2Board'); if (!bd || !cv) return;
    const w = bd.getBoundingClientRect().width; if (!w) return;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    cvSize = w; const px = Math.round(w * dpr);
    if (cv.width !== px) { cv.width = px; cv.height = px; }
  }

  function setH(id, v) { if (live[id] === v) return; live[id] = v; const e = document.getElementById(id); if (e) e.innerHTML = v; }
  function setT(id, v) { if (live[id] === v) return; live[id] = v; const e = document.getElementById(id); if (e) e.textContent = v; }
  function setB(id, v) { if (live[id] === v) return; live[id] = v; const e = document.getElementById(id); if (e) e.lastElementChild.textContent = v; }
  function syncLive() {
    if (S && ov) {
      const px = profXp(), pt = 'LV ' + profLevel() + ' · ' + px.xp + '/' + px.need + ' XP';
      ov.querySelectorAll('#b2Lv').forEach((e) => { if (e.textContent !== pt) e.textContent = pt; });
    }
    if (!S || !ov || !document.getElementById('b2Go')) return;
    const tLim = effTempLimit(S);
    const over = S.psu > S.psuCap, hot = S.throttled, tC = Math.round(S.temp), down = S.sdT > 0, rebooting = S.rbT > 0;
    setB('b2Coins', String(S.coins)); setB('b2Core', S.core + '/' + S.coreMax); setB('b2Temp', tC + '°C');
    const tEl = document.getElementById('b2Temp'); if (tEl) tEl.classList.toggle('b2TempHot', hot);
    setT('b2CoreN', S.core + '/' + S.coreMax);
    const cf = document.getElementById('b2CoreFill'); if (cf) cf.style.width = (S.core / S.coreMax * 100) + '%';
    const cb = document.getElementById('b2CoreBar'); if (cb) cb.classList.toggle('hit', S.leakFlash > 0);
    const clk = clockMult();
    setT('b2Clock', (2.4 * clk).toFixed(2));
    const ocs = effOcSpec(S);
    const ocBtn = document.getElementById('b2OcBtn');
    if (ocBtn) { ocBtn.classList.toggle('active', !!S.manualOc); ocBtn.classList.toggle('locked', !ocs); }
    setT('b2OcTag', !ocs || ocLocked() ? 'OC LOCKED' : (S.manualOc ? 'OC ON' : 'OC OFF'));
    syncPower();
    const bdEl = document.getElementById('b2Board');
    if (bdEl) { bdEl.classList.toggle('sd', down); bdEl.classList.toggle('armed', !!S.powerArm); }
    const fl = document.getElementById('b2SdFlash');
    if (fl) {
      const show = down || rebooting;
      fl.hidden = !show;
      if (show) {
        const thermal = down && S.sdKind !== 'power';
        const txt = down ? (S.sdKind === 'power' ? 'POWER TRIP' : 'THERMAL SHUTDOWN · COOLING...') : 'REBOOTING';
        const sub = down ? 'FIRE 10% · ' + S.sdT.toFixed(1) + 's' : 'OC LOCKED · ' + S.rbT.toFixed(1) + 's';
        const fk = txt + sub + (thermal ? 'T' : '');
        if (live.fl !== fk) {
          live.fl = fk;
          const prog = thermal ? '<i class="b2SdProg"><em style="animation-duration:' + sdDur(S.hw).toFixed(2) + 's"></em></i>' : '';
          fl.innerHTML = '<b>' + txt + '</b><small>' + sub + '</small>' + prog; fl.classList.toggle('rb', !down); fl.classList.toggle('thermal', thermal);
        }
      }
    }
    const psuV = down ? Math.round(S.psuShown) : S.psu;
    setT('b2PsuV', String(psuV)); setT('b2PsuC', '/' + S.psuCap + 'W');
    const segs = document.getElementById('b2PsuBar').children; const on = clamp(Math.ceil(psuV / S.psuCap * 10), 1, 10);
    for (let i = 0; i < 10; i++) { const idx = 9 - i; segs[i].className = idx < on ? (over || idx > 7 ? 'hot' : 'on') : ''; }
    document.getElementById('b2PsuV').className = 'b2MV ' + (over ? 'a' : 'g');
    ov.querySelector('.b2PsuMod').classList.toggle('over', over);
    setT('b2TempV', tC + '°C');
    document.getElementById('b2Gauge').style.width = clamp(Math.round((S.temp / 120) * 100), 0, 100) + '%';
    document.getElementById('b2TempMod').classList.toggle('hot', hot);
    const wk = (down ? 'D' + S.sdKind : rebooting ? 'R' : '') + (over ? 'P' : '') + (hot ? 'T' : '') + (S.manualOc && ocs ? 'O' + ocs.pct : '') + (S.immunity > 0 ? 'I' : '') + (S.lockdown ? 'L' : '');
    if (live.warn !== wk) {
      live.warn = wk;
      const wb = document.getElementById('b2WarnBar');
      if (wb) {
        let wh = '';
        if (down) wh += '<button type="button" class="b2Warn down" data-b2="rme">' + (S.sdKind === 'power' ? 'POWER TRIP' : 'THERMAL SHUTDOWN') + ' · 10% FIRE</button>';
        else if (rebooting) wh += '<button type="button" class="b2Warn rb" data-b2="overclock">REBOOT · OC LOCKED</button>';
        if (over && !down) wh += '<button type="button" class="b2Warn psu" data-b2="psu">⚡ PSU OVER · -15% FIRE</button>';
        if (hot && !down) wh += '<button type="button" class="b2Warn hot" data-b2="rme">🔥 THERMAL · -25% FIRE · OC OFF</button>';
        if (S.manualOc && ocs && !hot && !down && !rebooting) wh += '<button type="button" class="b2Warn oc" data-b2="overclock">⚡ OC +' + ocs.pct + '%</button>';
        if (S.immunity > 0) wh += '<button type="button" class="b2Warn cool" data-b2="power">COOLANT SHIELD +' + Math.round((S.coolBoost || 0) * 100) + '% FIRE ' + Math.ceil(S.immunity) + 's</button>';
        if (S.lockdown) wh += '<button type="button" class="b2Warn lock" data-b2="power">LOCKDOWN · PORT ' + S.lockdown.lane + '</button>';
        wb.innerHTML = wh;
      }
    }
    const heatF = clamp((S.temp - TEMP_IDLE) / 50, 0, 1);
    setT('b2Rpm', ((2 + heatF * 5 + (S.oc > 0 ? 1 : 0)) * effFanCoolMul(S)).toFixed(1) + 'K RPM');
    setT('b2TempLim', '/' + tLim + '°');
    setH('b2SinkLv', '<i>LAB ' + (S.hw.heatsinkLv || 0) + '</i><i>STAGE +' + (S.runSink || 0) + '</i>');
    syncVisuals();
    const rme = document.getElementById('b2Rme');
    rme.classList.toggle('busy', S.oc > 0); rme.classList.toggle('cool', S.rmeCd > 0 && S.oc <= 0);
    rme.classList.toggle('urge', S.rmeCd <= 0 && (S.temp >= 75 || modList().some((m) => m.jam > 0)));
    setT('b2RmeSt', S.oc > 0 ? 'BOOST' : S.rmeCd > 0 ? Math.ceil(S.rmeCd) + 's' : 'READY');
    document.getElementById('b2RmeRing').style.setProperty('--p', (S.rmeCd > 0 ? (1 - S.rmeCd / RME_CD) * 360 : 360).toFixed(0) + 'deg');

    const go = document.getElementById('b2Go');
    if (S.phase === 'wave') { setT('b2GoT', 'WAVE ' + S.wave + '/' + waveTotal()); setT('b2GoS', remaining() + ' LEFT'); go.disabled = true; go.classList.add('live'); }
    else if (S.phase === 'prep') { setT('b2GoT', S.wave === 0 ? 'START WAVE' : 'NEXT WAVE'); setT('b2GoS', 'WAVE ' + (S.wave + 1) + '/' + waveTotal()); go.disabled = !!preGate(); go.classList.remove('live'); go.classList.toggle('urge', S.wave === 0 && Object.keys(S.mods).length > 0 && !preGate()); }
    else { setT('b2GoT', S.phase === 'won' ? 'VICTORY' : 'OFFLINE'); setT('b2GoS', ''); go.disabled = true; }

    const act = activePorts(), next = S.phase === 'prep' ? wavePorts(S.wave + 1) : new Set();
    const pk = [...act].join() + '|' + [...next].join();
    if (live.ports !== pk) {
      live.ports = pk;
      PORTS.forEach((p, i) => {
        const e = ov.querySelector('.b2Port[data-port="' + p.id + '"]');
        e.classList.toggle('atk', act.has(p.id)); e.classList.toggle('next', next.has(p.id));
        e.classList.toggle('idle', S.phase === 'wave' && !act.has(p.id));
        const tg = e.querySelector('.b2PortTag'); if (tg) tg.textContent = act.has(p.id) ? 'ATTACK' : 'INBOUND';
        const ln = ov.querySelector('.b2Lane[data-lane="' + p.id + '"]');
        if (ln && !S.port) ln.setAttribute('opacity', S.phase === 'wave' && !act.has(p.id) ? '.4' : '1');
      });
      setT('b2PatchSt', S.phase === 'wave' ? act.size + ' PORT' + (act.size === 1 ? '' : 'S') + ' UNDER ATTACK' : 'U01 · 10GbE');
    }
    if (S.phase === 'wave') for (const p of PORTS) {
      let n = 0; for (const q of S.queue) if (q.type === p.id) n++; for (const e of S.enemies) if (e.type === p.id) n++;
      setT('b2Thr' + p.id, String(n));
    }
    setT('b2Kills', String(S.kills));
    setT('b2DecoyN', 'DECOYS ' + S.decoys.length + (S.overload ? ' +' + S.overload : ''));

    const d = statusData(); const sk = d.tag.t + d.tag.tone + d.tip;
    if (live.st !== sk) {
      live.st = sk; const pl = document.getElementById('b2Pill');
      pl.className = 'b2Pill ' + d.tag.tone; pl.innerHTML = '<i></i>' + esc(d.tag.t);
      document.getElementById('b2TipTxt').innerHTML = d.tip;
    }
    if (live.coins !== S.coins) {
      live.coins = S.coins;
      ov.querySelectorAll('.b2Unit:not(.lk)').forEach((b) => { const u = unitById(b.dataset.u); b.classList.toggle('poor', S.coins < u.cost); });
      const up = document.getElementById('b2Up'); const m = S.inspect && S.mods[S.inspect];
      if (up && m && m.tier < MAX_TIER) {
        const c = upCost(m), poor = S.coins < c;
        up.classList.toggle('poor', poor);
        up.setAttribute('aria-disabled', poor ? 'true' : 'false');
        const label = 'Upgrade to T' + (m.tier + 1) + ', ' + c + ' credits. ' + fullUpgradeGains(tierStats(m.id, m.tier), tierStats(m.id, m.tier + 1)) + (poor ? '. Need ' + (c - S.coins) + ' more credits' : '');
        up.setAttribute('aria-label', label); up.title = label;
        const gain = document.getElementById('b2UpGain');
        if (gain) gain.innerHTML = 'T' + (m.tier + 1) + ' · ' + crIco(c);
      }
      const pu = document.getElementById('b2PsuUp'); if (pu && !pu.disabled) { const poor = S.coins < psuRunCost(S.runPsu, S.hw); pu.classList.toggle('poor', poor); pu.setAttribute('aria-disabled', poor ? 'true' : 'false'); }
      const fu = document.getElementById('b2FansUp'); if (fu && !fu.disabled) { const poor = S.coins < fansRunCost(S.runFans, S.hw); fu.classList.toggle('poor', poor); fu.setAttribute('aria-disabled', poor ? 'true' : 'false'); }
      const su = document.getElementById('b2SinkUp'); if (su && !su.disabled) { const poor = S.coins < sinkRunCost(S.runSink, S.hw); su.classList.toggle('poor', poor); su.setAttribute('aria-disabled', poor ? 'true' : 'false'); }
      const ou = document.getElementById('b2OcUp'); if (ou && !ou.disabled) { const poor = S.coins < ocRunCost(S.hw); ou.classList.toggle('poor', poor); ou.setAttribute('aria-disabled', poor ? 'true' : 'false'); }
      ov.querySelectorAll('.b2UpPip[data-upk]').forEach((el) => {
        const mm = S.mods[el.dataset.upk];
        el.classList.toggle('ready', !!(mm && mm.tier < MAX_TIER && S.coins >= upCost(mm)));
      });
    }
  }

  // ---------------- beta.8c upgrade visuals (Anime Producer spec) ----------------
  const FAN_SPIN = [2.4, 1.9, 1.5, 1.1, 0.8, 0.6];
  let sdSeenAt = 0, sdSeenKey = null;
  function setCls(el, c, on) { if (el && el.classList.contains(c) !== !!on) el.classList.toggle(c, !!on); }
  function syncVisuals() {
    if (!S || !ov) return;
    const hw = S.hw || {};
    const hot = !!S.throttled, down = S.sdT > 0, thermalDown = down && S.sdKind !== 'power';
    setCls(ov, 'b2VisThr', hot && !down);
    setCls(ov, 'b2VisSd', thermalDown);
    setCls(ov, 'b2VisPwr', down && S.sdKind === 'power');
    const pm = ov.querySelector('.b2PsuMod');
    if (pm) {
      const lab = clamp(hw.psuLv || 0, 0, 5), st = S.runPsu || 0;
      for (let i = 0; i <= 5; i++) setCls(pm, 'lab' + i, i === lab);
      setCls(pm, 'stageBoost', st > 0);
      const tk = document.getElementById('b2PsuTicks');
      if (tk && tk.dataset.n !== String(lab)) { tk.dataset.n = String(lab); let th = ''; for (let i = 0; i < lab; i++) th += '<i></i>'; tk.innerHTML = th; }
      const bar = document.getElementById('b2PsuBar');
      if (bar) {
        const segs = bar.children;
        for (let j = 0; j < st && j < 10; j++) segs[j].classList.add('stg');
        const ratio = S.psu / S.psuCap;
        setCls(pm, 'cap125', ratio > 1.25 && !down);
        if (ratio > 1) segs[0].classList.add('capTop');
      }
      const pv = document.getElementById('b2PsuV'); if (pv && st > 0 && !(S.psu > S.psuCap)) pv.classList.add('stgV');
    }
    const fb = document.getElementById('b2FansBtn');
    if (fb) {
      const lab = clamp(hw.fansLv || 0, 0, 5), st = S.runFans || 0;
      const tier = clamp(1 + lab + st, 1, 6);
      setCls(fb, 'stageBoost', st > 0);
      setCls(fb, 'labRings1', lab >= 1 && lab < 3); setCls(fb, 'labRings2', lab >= 3);
      setCls(fb, 'airOn', tier >= 4);
      for (let i = 1; i <= 6; i++) setCls(fb, 'ft' + i, i === tier);
      let dur = FAN_SPIN[tier - 1];
      if (hot && !down) dur = 0.6;
      if (down) {
        const key = S.sdCount;
        if (sdSeenKey !== key) { sdSeenKey = key; sdSeenAt = performance.now(); }
        dur = performance.now() - sdSeenAt < 1000 ? 6 : 0;
      }
      const dk = dur ? dur.toFixed(2) + 's' : 'stop';
      if (live.fanDur !== dk) {
        live.fanDur = dk;
        ov.querySelectorAll('.b2Blades').forEach((b) => {
          b.style.animationDuration = dur ? dur.toFixed(2) + 's' : '';
          b.style.animationPlayState = dur ? '' : 'paused';
          if (b.getAnimations) b.getAnimations().forEach((a) => { if (a.updatePlaybackRate) a.updatePlaybackRate(1); else a.playbackRate = 1; });
        });
      }
    }
    const sb = document.getElementById('b2SinkBtn');
    if (sb) setCls(sb, 'stageBoost', (S.runSink || 0) > 0);
    const ob = document.getElementById('b2OcBtn');
    if (ob) {
      const ocs = effOcSpec(S);
      const state = (S.runOc || 0) > 0 ? 'boost' : (ocs && S.manualOc && !ocLocked()) ? 'on' : 'off';
      setCls(ob, 'clkOff', state === 'off'); setCls(ob, 'clkOn', state === 'on'); setCls(ob, 'clkBoost', state === 'boost');
      setCls(ob, 'stageBoost', state === 'boost');
    }
    const rings = ov.querySelectorAll('.b2T4Ring');
    if (live.t4n !== rings.length) {
      live.t4n = rings.length;
      rings.forEach((r, i) => setCls(r, 'still', i >= 3));
    }
  }

  function syncPower() {
    const btn = document.getElementById('b2PwrBtn'); if (!btn) return;
    const cost = powerCost(S.hw, S.cls), cap = ocCap(S.hw);
    const charges = chargesOf(), ready = powerReady();
    const frac = charges > 0 ? 1 : clamp(S.ocMeter / cost, 0, 1);
    const ring = document.getElementById('b2PwrRing');
    if (ring) ring.style.setProperty('--p', (frac * 360).toFixed(0) + 'deg');
    setT('b2PwrN', String(charges));
    btn.style.setProperty('--fill', (frac * 100).toFixed(0) + '%');
    btn.classList.toggle('ready', ready);
    btn.classList.toggle('armed', !!S.powerArm);
    btn.classList.toggle('bank', cap > 100);
    setT('b2PwrModeT', S.powerMode === 'manual' ? 'MANUAL' : 'AUTO');
    const md = document.getElementById('b2PwrMode'); if (md) md.classList.toggle('manual', S.powerMode === 'manual');
    // lockdown lane highlight
    const lk = S.lockdown ? S.lockdown.lane : '';
    if (live.lk !== lk) {
      live.lk = lk;
      ov.querySelectorAll('.b2Lane').forEach((g) => g.classList.toggle('locked', !!lk && g.dataset.lane === lk));
      ov.querySelectorAll('.b2Port').forEach((g) => g.classList.toggle('locked', !!lk && g.dataset.port === lk));
    }
  }

  // ---------------- Canvas combat layer ----------------
  function poly(c, x, y, r, n, rot) {
    c.beginPath();
    for (let i = 0; i < n; i++) { const a = rot + i * Math.PI * 2 / n; const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r; if (i) c.lineTo(px, py); else c.moveTo(px, py); }
    c.closePath();
  }
  function drawCombat() {
    if (!cv || !cx2 || !S || !cvSize) return;
    const c = cx2, s = cv.width / N, u = cv.width / cvSize;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, cv.width, cv.height);
    const X = (v) => v * s;
    c.lineCap = 'round'; c.lineJoin = 'round';
    // aura links
    for (const k in S.mods) {
      const m = S.mods[k];
      if (m.links.length && (m.id === 'nexus' || m.id === 'mirror')) {
        c.strokeStyle = m.id === 'nexus' ? 'rgba(52,211,153,.28)' : 'rgba(196,181,253,.55)'; c.lineWidth = 1 * u;
        c.beginPath(); for (const o of m.links) { c.moveTo(X(m.x), X(m.y)); c.lineTo(X(o.x), X(o.y)); } c.stroke();
      }
      if (m.flash > 0) { c.fillStyle = 'rgba(186,230,253,.35)'; c.beginPath(); c.arc(X(m.x), X(m.y), s * 0.22, 0, 7); c.fill(); }
      // beta.7b: SysAdmin specials get distinct auras
      if (m.id === 'beacon') {
        const rr = s * (2.25 + 0.12 * (m.tier - 1));
        c.strokeStyle = 'rgba(110,231,183,.55)'; c.lineWidth = 1.2 * u; c.setLineDash([3 * u, 3 * u]);
        c.beginPath(); c.arc(X(m.x), X(m.y), rr, 0, 7); c.stroke(); c.setLineDash([]);
        const pr = s * (0.42 + 0.08 * Math.sin(S.t * 4));
        c.strokeStyle = 'rgba(167,243,208,.8)'; c.beginPath(); c.arc(X(m.x), X(m.y), pr, 0, 7); c.stroke();
      } else if (m.id === 'crane') {
        c.strokeStyle = 'rgba(52,211,153,.75)'; c.lineWidth = 1.3 * u;
        const a0 = S.t * 1.6;
        for (let q = 0; q < 2; q++) { c.beginPath(); c.arc(X(m.x), X(m.y), s * 0.4, a0 + q * Math.PI, a0 + q * Math.PI + 1.6); c.stroke(); }
      } else if (m.id === 'breaker') {
        c.strokeStyle = 'rgba(252,211,77,.8)'; c.lineWidth = 1.4 * u;
        const x0 = X(m.c), y0 = X(m.r), L0 = s * 0.22, e0 = s;
        c.beginPath();
        c.moveTo(x0 + 2 * u, y0 + L0); c.lineTo(x0 + 2 * u, y0 + 2 * u); c.lineTo(x0 + L0, y0 + 2 * u);
        c.moveTo(x0 + e0 - L0, y0 + e0 - 2 * u); c.lineTo(x0 + e0 - 2 * u, y0 + e0 - 2 * u); c.lineTo(x0 + e0 - 2 * u, y0 + e0 - L0);
        c.stroke();
      } else if (m.id === 'nexus') {
        c.strokeStyle = 'rgba(34,229,139,.35)'; c.lineWidth = 1 * u; c.setLineDash([2 * u, 4 * u]);
        c.beginPath(); c.arc(X(m.x), X(m.y), s * 3.5, 0, 7); c.stroke(); c.setLineDash([]);
        poly(c, X(m.x), X(m.y), s * 0.46, 6, S.t * 0.5); c.strokeStyle = 'rgba(167,243,208,.7)'; c.stroke();
      }
      if (m.jam > 0) { c.strokeStyle = '#FB7185'; c.lineWidth = 1.6 * u; c.strokeRect(X(m.c) + 2 * u, X(m.r) + 2 * u, s - 4 * u, s - 4 * u); }
    }
    if (S.lockdown && S.lockdown.t > 0) {
      const L = LANES[S.lockdown.lane], o = { x: 0, y: 0 };
      c.strokeStyle = 'rgba(245,158,11,' + (0.35 + 0.25 * Math.sin(S.t * 10)).toFixed(2) + ')'; c.lineWidth = s * 0.55;
      c.beginPath();
      for (let d = 0; d <= L.len; d += 0.25) { lanePos(L, d, o); if (d === 0) c.moveTo(X(o.x), X(o.y)); else c.lineTo(X(o.x), X(o.y)); }
      c.stroke();
      lanePos(L, L.len - 0.6, o);
      c.strokeStyle = '#FDE68A'; c.lineWidth = 2.5 * u;
      c.beginPath(); c.moveTo(X(o.x) - s * 0.45, X(o.y)); c.lineTo(X(o.x) + s * 0.45, X(o.y)); c.stroke();
    }
    if (S.immunity > 0) {
      c.strokeStyle = 'rgba(103,232,249,.55)'; c.lineWidth = 2 * u; c.strokeRect(2 * u, 2 * u, cv.width - 4 * u, cv.height - 4 * u);
    }
    for (const d of S.decoys) {
      const x = X(d.x), y = X(d.y), r = s * 0.11;
      c.fillStyle = 'rgba(167,139,250,.25)'; c.beginPath(); c.arc(x, y, r * 1.7, 0, 7); c.fill();
      c.strokeStyle = '#DDD6FE'; c.lineWidth = 1.1 * u; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke();
    }
    for (const e of S.enemies) {
      const T = THREATS[e.type], x = X(e.x), y = X(e.y), r = s * T.r;
      c.globalAlpha = 0.22; c.fillStyle = T.col; c.beginPath(); c.arc(x, y, r * 1.55, 0, 7); c.fill(); c.globalAlpha = 1;
      if (T.shape === 'diamond') poly(c, x, y, r * 1.15, 4, 0);
      else if (T.shape === 'tri') poly(c, x, y, r * 1.2, 3, Math.PI / 2);
      else if (T.shape === 'square') { c.beginPath(); c.rect(x - r * 0.85, y - r * 0.85, r * 1.7, r * 1.7); }
      else poly(c, x, y, r * 1.1, 6, e.type === 'boss' ? S.t : 0);
      c.fillStyle = e.hit > 0 ? '#FFFFFF' : '#06101C'; c.fill();
      c.strokeStyle = T.col; c.lineWidth = (e.type === 'boss' ? 2.2 : 1.5) * u; c.stroke();
      c.fillStyle = T.col; c.beginPath(); c.arc(x, y, r * 0.32, 0, 7); c.fill();
      if (e.type === 'boss') { poly(c, x, y, r * 0.65, 6, -S.t); c.stroke(); }
      if (e.slow > 0) { c.strokeStyle = 'rgba(125,211,252,.8)'; c.lineWidth = 0.8 * u; c.beginPath(); c.arc(x, y, r * 1.45, 0, 7); c.stroke(); }
      if (e.stun > 0) { c.strokeStyle = 'rgba(253,224,71,.9)'; c.lineWidth = 1 * u; c.setLineDash([2 * u, 2 * u]); c.beginPath(); c.arc(x, y, r * 1.7, 0, 7); c.stroke(); c.setLineDash([]); }
      if (e.hacked > 0) { c.strokeStyle = '#F0ABFC'; c.lineWidth = 1.4 * u; poly(c, x, y, r * 2.0, 4, S.t * 3); c.stroke(); }
      if (S.powerArm && S.cls === 'netmage') { c.strokeStyle = 'rgba(240,171,252,.7)'; c.lineWidth = 1 * u; c.beginPath(); c.arc(x, y, r * 2.3, 0, 7); c.stroke(); }
      if (e.hp < e.max || e.type === 'boss') {
        const bw = Math.max(s * 0.5, r * 2.2), by = y - r - 4 * u;
        c.fillStyle = 'rgba(5,9,16,.9)'; c.fillRect(x - bw / 2, by, bw, 2 * u);
        c.fillStyle = e.hp / e.max > 0.4 ? T.col : '#FB7185'; c.fillRect(x - bw / 2, by, bw * clamp(e.hp / e.max, 0, 1), 2 * u);
      }
    }
    for (const p of S.shots) {
      const x = X(p.x), y = X(p.y);
      if (p.kind === 'flak') { c.fillStyle = p.col; c.beginPath(); c.arc(x, y, 2.6 * u, 0, 7); c.fill(); continue; }
      const dx = p.tx - p.x, dy = p.ty - p.y, L = Math.hypot(dx, dy) || 1;
      if (p.kind === 'crane') {
        // Hot-Swap Crane: spinning green hook bolt
        c.save(); c.translate(x, y); c.rotate(S.t * 14);
        c.strokeStyle = '#34D399'; c.lineWidth = 1.8 * u; c.beginPath(); c.arc(0, 0, 3.2 * u, 0.6, 5.4); c.stroke();
        c.restore(); continue;
      }
      if (p.kind === 'breaker') {
        // Tile Breaker: gold square slug
        c.save(); c.translate(x, y); c.rotate(Math.PI / 4);
        c.fillStyle = '#FCD34D'; c.fillRect(-2.6 * u, -2.6 * u, 5.2 * u, 5.2 * u);
        c.strokeStyle = '#FFF7D6'; c.lineWidth = 0.8 * u; c.strokeRect(-2.6 * u, -2.6 * u, 5.2 * u, 5.2 * u);
        c.restore(); continue;
      }
      c.globalAlpha = 0.22; c.strokeStyle = p.col; c.lineWidth = 1 * u; c.beginPath(); c.moveTo(X(p.ox), X(p.oy)); c.lineTo(x, y); c.stroke(); c.globalAlpha = 1;
      c.globalAlpha = 0.35; c.strokeStyle = p.col; c.lineWidth = 4 * u; c.beginPath(); c.moveTo(x, y); c.lineTo(x - dx / L * s * 0.45, y - dy / L * s * 0.45); c.stroke();
      c.globalAlpha = 1; c.lineWidth = 2 * u; c.stroke();
      c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(x, y, 1.5 * u, 0, 7); c.fill();
    }
    for (const f of S.fx) {
      const t = f.age / f.life; c.globalAlpha = clamp(1 - t, 0, 1); c.strokeStyle = f.col; c.fillStyle = f.col;
      if (f.t === 'beam') {
        c.lineWidth = f.w * 2.4 * u; c.globalAlpha *= 0.3; c.beginPath(); c.moveTo(X(f.x), X(f.y)); c.lineTo(X(f.x2), X(f.y2)); c.stroke();
        c.globalAlpha = 1 - t; c.lineWidth = f.w * u; c.stroke();
      } else if (f.t === 'arc') {
        c.lineWidth = 1.4 * u; c.beginPath(); c.moveTo(X(f.x), X(f.y));
        const dx = f.x2 - f.x, dy = f.y2 - f.y;
        for (let i = 1; i < 5; i++) { const j = ((i * 7 + Math.floor(S.t * 30)) % 5 - 2) * 0.05; c.lineTo(X(f.x + dx * i / 5 - dy * j), X(f.y + dy * i / 5 + dx * j)); }
        c.lineTo(X(f.x2), X(f.y2)); c.stroke();
      } else if (f.t === 'ring') {
        c.lineWidth = 1.6 * u; c.beginPath(); c.arc(X(f.x), X(f.y), Math.max(0.1, X(f.r) * (0.3 + 0.7 * t)), 0, 7); c.stroke();
      } else if (f.t === 'burst') {
        c.lineWidth = 1.2 * u; c.beginPath();
        for (let i = 0; i < 6; i++) { const a = i * 1.047, r0 = X(f.r) * t, r1 = r0 + 2.5 * u; c.moveTo(X(f.x) + Math.cos(a) * r0, X(f.y) + Math.sin(a) * r0); c.lineTo(X(f.x) + Math.cos(a) * r1, X(f.y) + Math.sin(a) * r1); }
        c.stroke();
      } else if (f.t === 'spark') { c.beginPath(); c.arc(X(f.x), X(f.y), 2 * u, 0, 7); c.fill(); }
      else if (f.t === 'cross') {
        const rr = (3 + 5 * t) * u; c.lineWidth = 1.6 * u; c.beginPath();
        c.moveTo(X(f.x) - rr, X(f.y)); c.lineTo(X(f.x) + rr, X(f.y)); c.moveTo(X(f.x), X(f.y) - rr); c.lineTo(X(f.x), X(f.y) + rr); c.stroke();
      }
      c.globalAlpha = 1;
    }
  }

  function drawManifold() {
    const m = document.getElementById('b2Manifold'); if (!m) return;
    const mr = m.getBoundingClientRect();
    if (!mr.width) return;
    m.setAttribute('viewBox', '0 0 ' + mr.width + ' ' + mr.height);
    const H = mr.height;
    const drop = document.getElementById('b2Board').getBoundingClientRect().top - mr.bottom;
    m.innerHTML = PORTS.map((p, i) => {
      const pe = ov.querySelector('.b2Port[data-port="' + p.id + '"]').getBoundingClientRect();
      const te = tileEl(key(0, p.lane[0][1])).getBoundingClientRect();
      const x0 = pe.left - mr.left + pe.width / 2, x1 = te.left - mr.left + te.width / 2;
      const mid = H * (0.3 + (i % 2) * 0.35);
      const col = p.daily ? '#F5B942' : '#38BDF8';
      const d = 'M' + x0 + ' 0V' + mid + 'H' + x1 + 'V' + (H + drop);
      const dim = S.port && S.port !== p.id ? .35 : 1;
      return '<g opacity="' + dim + '"><path d="' + d + '" fill="none" stroke="' + col + '" stroke-opacity=".5" stroke-width="' + (p.daily ? 2 : 1.2) + '" stroke-linejoin="round"/>' +
        '<path class="b2MFlow" d="' + d + '" fill="none" stroke="' + (p.daily ? '#FDE68A' : '#BAE6FD') + '" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="0.1 14"/></g>';
    }).join('');
  }

  function tileEl(k) { return ov.querySelector('.b2Tile[data-k="' + k + '"]'); }
  function drawRange(k, u) {
    const sv = document.getElementById('b2Range'); if (!sv) return;
    let rad0 = 0;
    if (!k && S.inspect && S.mods[S.inspect]) { k = S.inspect; u = unitById(S.placed[k]); const m = S.mods[k]; rad0 = STATS[m.id].fire ? u.range : tierStats(m.id, m.tier).range; }
    if (!k || !u) { sv.innerHTML = ''; return; }
    const bd = document.getElementById('b2Board');
    const br = bd.getBoundingClientRect();
    const [r, c] = k.split(',').map(Number);
    const ts = br.width / N; const cx = (c + 0.5) * ts, cy = (r + 0.5) * ts;
    sv.setAttribute('viewBox', '0 0 ' + br.width + ' ' + br.height);
    const rad = Math.min(N * 1.5, rad0 || u.range) * ts;
    const lbl = 'R ' + u.rl;
    const lw = lbl.length * 5 + 8;
    const lx = Math.min(br.width - lw / 2 - 2, Math.max(lw / 2 + 2, cx));
    const ly = cy > ts * 1.5 ? cy - ts / 2 - 2 : cy + ts / 2 + 11;
    sv.innerHTML = '<circle cx="' + cx + '" cy="' + cy + '" r="' + rad + '" class="b2Ring"></circle>' +
      '<rect x="' + (lx - lw / 2) + '" y="' + (ly - 9) + '" width="' + lw + '" height="12" rx="2" class="b2RingBg"/>' +
      '<text x="' + lx + '" y="' + ly + '" class="b2RingLbl" text-anchor="middle">' + esc(lbl) + '</text>';
  }

  const ended = () => S.phase === 'won' || S.phase === 'lost';
  function place(id, k) {
    if (!S || ended()) return false;
    const u = unitById(id); if (!u) return false;
    if (isLockedUnit(u)) { say(u.name.toUpperCase() + ' unlocks after clearing Stage ' + (unlockStage(u) - 1), 'LOCKED'); render(); return false; }
    if (u.cap && countOf(id)) { say('Only one ' + u.name.toUpperCase() + ' per run', 'LIMIT'); render(); return false; }
    if (!canBuild(k)) { say(pathSet.has(k) ? 'Data bus lane · modules need a free socket' : S.locked.has(k) ? 'Sealed bay · tap it to unbolt first' : 'Socket occupied', 'BLOCKED'); render(); return false; }
    if (S.coins < u.cost) { say('Need ' + u.cost + ' credits for ' + u.name.toUpperCase(), 'LOW CREDIT'); render(); return false; }
    if (preOf() === 2 && !preUpgraded()) { say('P2 credits are for upgrading. Tap your tower, then UPGRADE.', 'UPGRADE FIRST', 'warn'); render(); return false; }
    addModule(id, k); clearMsg(); S.craneFrom = null; S.port = null; S.inspect = null; S.railPop = null; S.psuOpen = false; S.sel = null;
    if (S.psu > S.psuCap) say('PSU over capacity. Tap the PSU rail to add +250W.', 'PSU LOAD', 'warn flash');
    render(); return true;
  }
  function enemyNearTile(k, px) {
    const [r, c] = k.split(',').map(Number);
    let best = null, bd = 0.75;
    const bd0 = document.getElementById('b2Board');
    if (px && bd0) {
      const br = bd0.getBoundingClientRect(), ts = br.width / N;
      const x = (px.x - br.left) / ts, y = (px.y - br.top) / ts;
      for (const e of S.enemies) { if (e.dead) continue; const d = Math.hypot(e.x - x, e.y - y); if (d < bd) { bd = d; best = e; } }
      if (best) return best;
    }
    bd = 0.9;
    for (const e of S.enemies) { if (e.dead) continue; const d = Math.hypot(e.x - (c + 0.5), e.y - (r + 0.5)); if (d < bd) { bd = d; best = e; } }
    return best;
  }
  function handleArmedTile(k, px) {
    if (S.cls === 'firewall_brute') {
      if (pathSet.has(k) && laneOf[k]) { usePower(laneOf[k].id, true); render(); return; }
      say('Tap a lane (data bus) or its port to Lockdown it', 'TARGET', 'info'); render(); return;
    }
    if (S.cls === 'netmage') {
      const e = enemyNearTile(k, px);
      if (e) { usePower(e, true); render(); return; }
      say('Tap an enemy packet to overload it', 'TARGET', 'info'); render(); return;
    }
  }
  function pressPower() {
    const pw = POWERS[S.cls], cost = powerCost(S.hw, S.cls);
    if (S.powerArm) { S.powerArm = false; say('Targeting cancelled', 'CANCEL', 'info'); render(); return; }
    if (!powerReady()) {
      say(pw.name.toUpperCase() + ' charging · ' + Math.floor(S.ocMeter) + '/' + cost + ' overcharge (fills over time and per kill)', 'CHARGING', 'info');
      render(); return;
    }
    const manual = S.powerMode === 'manual';
    if (manual && pw.target) {
      S.powerArm = true; S.sel = null; S.inspect = null; S.railPop = null; S.psuOpen = false; S.thermOpen = false; S.ocOpen = false;
      say(pw.target === 'lane' ? 'LOCKDOWN armed · tap a lane or its port (+15% manual bonus)' : 'OVERLOAD armed · tap an enemy (+15% manual bonus)', 'TARGET', 'info', 4);
      render(); return;
    }
    if (S.cls === 'firewall_brute' && !laneThreat()) { say('No enemies on the lanes yet', 'NO TARGET'); render(); return; }
    if (S.cls === 'netmage' && !autoOverloadTarget()) { say('No enemies on the lanes yet', 'NO TARGET'); render(); return; }
    usePower(null, manual);
    render();
  }

  function onTile(k) {
    if (ended()) return;
    if (S.powerArm) { handleArmedTile(k, S.tapPx); return; }
    S.port = null; S.railPop = null; S.psuOpen = false;
    if (S.craneFrom) {
      if (k === S.craneFrom) { S.craneFrom = null; render(); return; }
      if (!moveModule(S.craneFrom, k)) { say('Pick an open, empty socket', 'BLOCKED'); render(); return; }
      S.craneFrom = null; S.inspect = null; say('Module relocated and bolted into its new socket', 'HOT-SWAP', 'ok'); render(); return;
    }
    if (S.inspect && !S.placed[k]) { S.inspect = null; clearMsg(); render(); return; }
    if (S.locked.has(k)) {
      const c = bayCost();
      if (!unbolt(k)) { say('Need ' + c + ' credits to unbolt this bay', 'LOW CREDIT'); render(); return; }
      S.inspect = null; say('BAY ' + k.replace(',', '-') + ' unbolted · gold PCIe socket ready', 'UNBOLTED', 'ok'); render();
      const t = tileEl(k); if (t) t.classList.add('justOpen'); return;
    }
    if (S.placed[k]) {
      if (S.sel === 'crane' && countOf('crane') && movesAvail() > 0) { S.craneFrom = k; S.sel = null; S.inspect = null; clearMsg(); render(); return; }
      S.inspect = S.inspect === k ? null : k; S.sel = null;
      S.thermOpen = false; S.ocOpen = false;
      clearMsg(); render(); return;
    }
    if (S.sel) { place(S.sel, k); return; }
    if (S.inspect) { S.inspect = null; clearMsg(); render(); return; }
    if (k === CORE_K) say('CPU CORE SOCKET · ' + S.core + '/' + S.coreMax + ' HP · all ingress lanes terminate here', 'CORE', 'ok');
    else if (pathSet.has(k)) { const p = laneOf[k]; say('DATA BUS · PORT ' + p.id + ' ' + p.name + ' lane · no sockets here', p.daily ? 'PORT 443 DAILY' : 'BUS', p.daily ? 'warn' : 'info'); }
    else say((S.cleared.has(k) ? 'GOLD PCIe' : 'PCIe') + ' SOCKET ' + k.replace(',', '-') + ' · open · select a module to seat', 'OPEN', 'ok');
    render();
  }

  let maxClosed = null;
  function bindOverlay(o) {
    let drag = null;
    o.addEventListener('click', (ev) => {
      // A repeated tap after reaching MAX must not act on the tile underneath.
      if (maxClosed && performance.now() - maxClosed.t < 350 && ev.detail > 0 &&
          ev.clientX >= maxClosed.r.left && ev.clientX <= maxClosed.r.right &&
          ev.clientY >= maxClosed.r.top && ev.clientY <= maxClosed.r.bottom) {
        ev.preventDefault(); ev.stopPropagation(); return;
      }
      const oldSheet = o.querySelector('.b2ModSheet, .b2RailPop'), oldState = S;
      handleClick(ev);
      if (oldSheet && oldSheet.isConnected && S === oldState && !S.inspect && !S.railPop && !o.hidden) render();
    });
    const handleClick = (ev) => {
      if (!S) return;
      S.tapPx = { x: ev.clientX, y: ev.clientY };
      // beta.8b: a tap outside an open popover only closes it; it never reaches what is underneath.
      if (!ended() && (S.inspect || S.railPop) && !ev.target.closest('.b2ModPop, .b2RailPop')) {
        S.inspect = null; S.railPop = null; S.psuOpen = false; S.thermOpen = false; S.ocOpen = false;
        clearMsg(); render();
        ev.preventDefault(); ev.stopPropagation();
        return;
      }
      if (!ended() && !S.powerArm && !S.craneFrom) {
        const pip = ev.target.closest('.b2UpPip.ready[data-upk]');
        if (pip && !(S.sel === 'crane' && countOf('crane') && movesAvail() > 0)) {
          const m = S.mods[pip.dataset.upk];
          if (m) {
            // Preview first: the marker sits close to the small tile's center.
            S.inspect = S.inspect === m.k ? null : m.k; S.sel = null; S.port = null;
            S.railPop = null; S.psuOpen = false; S.thermOpen = false; S.ocOpen = false;
            clearMsg(); render(); return;
          }
        }
      }
      const b = ev.target.closest('[data-b2]');
      if (!ended() && S.inspect && !ev.target.closest('.b2ModSheet') && !ev.target.closest('.b2Tile')) {
        S.inspect = null; clearMsg();
        if ((b && b.dataset.b2 === 'all') || (!b && !ev.target.closest('[data-port]') && !ev.target.closest('.b2Unit'))) { render(); return; }
      }
      if (!ended() && S.railPop && !ev.target.closest('.b2RailPop') && !ev.target.closest('.b2Rail') && !(b && b.classList.contains('b2Warn'))) {
        S.railPop = null; S.psuOpen = false; S.thermOpen = false; S.ocOpen = false; clearMsg();
        if (!b && !ev.target.closest('[data-port]') && !ev.target.closest('.b2Unit') && !ev.target.closest('.b2Tile')) { render(); return; }
      }
      if (b) {
        const a = b.dataset.b2;
        if (a === 'home') { closeBeta2(true); return; }
        if (a === 'campaign') { campView = 'beta2'; closeBeta2(false); try { window.__V51 && window.__V51.showCampaign && window.__V51.showCampaign(); } catch (e) {} syncChrome(); return; }
        if (a === 'preskip') { closePreIntro(); markPreSkip(S.cls); openBeta2(S.cls, 1); return; }
        if (a === 'prestart') { closePreIntro(); return; }
        if (a === 'prenext') { if (S.pre < PRE_COUNT) openPre(S.pre + 1, S.cls, S.phase === 'won'); else { delete preCarry[S.cls]; openBeta2(S.cls, 1); } return; }
        if (a === 'again') { if (S.pre) { openPre(S.pre, S.cls); return; } openBeta2(S.cls, S.stage); return; }
        if (a === 'next') {
          const cls = activeClass();
          const p = readProgressStore();
          const progress = p.classProgress[cls];
          const wanted = Math.min(MAX_STAGES, S.stage + 1);
          const target = wanted === 1 || progress.clearedStages.indexOf(wanted - 1) >= 0 ? wanted : progress.nextStage;
          openBeta2(null, target); return;
        }
        if (a === 'hardware') { S.railPop = null; S.inspect = null; openHwModal(); return; }
        if (ended()) return;
        if (a === 'power') { pressPower(); return; }
        if (a === 'powermode') {
          const m = setPowerMode(S.powerMode === 'manual' ? 'auto' : 'manual');
          const pw = POWERS[S.cls];
          say(m === 'manual' ? pw.name.toUpperCase() + ' set to MANUAL · +15% effect when you trigger it' : pw.name.toUpperCase() + ' set to AUTO · fires itself when needed', m === 'manual' ? 'MANUAL' : 'AUTO', 'info');
          render(); return;
        }
        if (a === 'wave') {
          if (startWave()) {
            S.port = null; clearMsg();
            if (S.wave === 4 || S.wave === 8) say('Boss Surge inbound on PORT 443. Focus fire on the gold lane.', 'BOSS SURGE', 'warn', 3.5);
            render();
          }
        } else if (a === 'speed') {
          S.speed = S.speed === 1 ? 2 : 1;
          b.classList.toggle('on', S.speed === 2); b.querySelector('b').textContent = S.speed + 'X';
        } else if (a === 'rme') {
          if (!preAllows('heat')) return;
          if (useRme()) { S.railPop = null; say('Coolant flush -22°C · +15% overclock for 4s · jams cleared', 'RME FLUSH', 'info'); render(); }
          else { S.railPop = S.railPop === 'rme' ? null : 'rme'; S.inspect = null; S.sel = null; S.craneFrom = null; clearMsg(); render(); }
        } else if (a === 'psu') {
          if (!preAllows('psu')) return;
          S.railPop = S.railPop === 'psu' ? null : 'psu'; S.psuOpen = S.railPop === 'psu'; S.thermOpen = false; S.ocOpen = false; S.inspect = null; S.sel = null; S.craneFrom = null; clearMsg(); render();
        } else if (a === 'fans') {
          if (!preAllows('heat')) return;
          S.railPop = S.railPop === 'fans' ? null : 'fans'; S.psuOpen = false; S.thermOpen = false; S.ocOpen = false; S.inspect = null; S.sel = null; S.craneFrom = null; clearMsg(); render();
        } else if (a === 'sink') {
          if (!preAllows('heat')) return;
          S.railPop = S.railPop === 'sink' ? null : 'sink'; S.psuOpen = false; S.thermOpen = false; S.ocOpen = false; S.inspect = null; S.sel = null; S.craneFrom = null; clearMsg(); render();
        } else if (a === 'thermal') {
          if (!preAllows('heat')) return;
          S.railPop = S.railPop === 'temp' ? null : 'temp'; S.thermOpen = S.railPop === 'temp'; S.psuOpen = false; S.ocOpen = false; S.inspect = null; S.sel = null; S.craneFrom = null; clearMsg(); render();
        } else if (a === 'overclock') {
          if (!preAllows('psu')) return;
          S.railPop = S.railPop === 'clock' ? null : 'clock'; S.ocOpen = S.railPop === 'clock'; S.psuOpen = false; S.thermOpen = false; S.inspect = null; S.sel = null; S.craneFrom = null; clearMsg(); render();
        } else if (a === 'octoggle') {
          if (toggleManualOc()) { const ocs = effOcSpec(S); say(S.manualOc ? 'Manual Overclock ON (+' + ocs.pct + '% fire)' : 'Manual Overclock OFF', 'OVERCLOCK', 'warn'); }
          else if (ocLocked()) say('Overclock locked during shutdown/reboot · ' + (S.sdT + S.rbT).toFixed(1) + 's', 'OC HOLD', 'warn');
          render();
        } else if (a === 'ocup') {
          if (upgradeRunOc()) { const ocs = effOcSpec(S); say('Stage boost: Overclock +' + ocs.pct + '% fire', 'OC BOOST', 'ok'); }
          else say(S.runOc >= 1 ? 'Overclock Stage boost already bought' : 'Need ' + ocRunCost(S.hw) + ' credits for +1 OC tier', 'LOW CREDIT');
          render();
        } else if (a === 'occlose' || a === 'railclose') {
          S.railPop = null; S.ocOpen = false; S.psuOpen = false; S.thermOpen = false; render();
        } else if (a === 'psuup') {
          if (upgradePsu()) say('PSU capacity raised to ' + S.psuCap + 'W (' + S.runPsu + '/' + psuRunMax(S.hw) + ')', 'PSU UP', 'ok');
          else say(S.runPsu >= psuRunMax(S.hw) ? 'PSU Stage boosts used up · upgrade Lab PSU for more' : 'Need ' + psuRunCost(S.runPsu, S.hw) + ' credits for +250W PSU', 'LOW CREDIT');
          render();
        } else if (a === 'fansup') {
          if (upgradeFans()) say('Cooling Fans spun up to ' + effFanCoolMul(S).toFixed(2) + 'x (' + S.runFans + '/' + fansRunMax(S.hw) + ')', 'FANS UP', 'ok');
          else say(S.runFans >= fansRunMax(S.hw) ? 'Fans Stage boosts used up · upgrade Lab Fans for more' : 'Need ' + fansRunCost(S.runFans, S.hw) + ' credits for +18% cooling', 'LOW CREDIT');
          render();
        } else if (a === 'sinkup') {
          if (upgradeSink()) say('Heatsink limit raised to ' + effTempLimit(S) + '°C (' + S.runSink + '/' + sinkRunMax(S.hw) + ')', 'SINK UP', 'ok');
          else say(S.runSink >= sinkRunMax(S.hw) ? 'Sink Stage boosts used up · upgrade Lab Heatsink for more' : 'Need ' + sinkRunCost(S.runSink, S.hw) + ' credits for +4°C limit', 'LOW CREDIT');
          render();
        } else if (a === 'insclose') {
          S.inspect = null; clearMsg(); render();
        } else if (a === 'upgrade') {
          const m = S.mods[S.inspect];
          if (m && m.tier >= MAX_TIER) { render(); return; }
          if (m) {
            if (upgradeModule(m.k)) {
              say(unitById(m.id).name.toUpperCase() + ' upgraded to T' + m.tier, 'UPGRADED', 'ok');
              if (m.tier >= MAX_TIER) { S.inspect = null; maxClosed = { t: performance.now(), r: b.getBoundingClientRect() }; }
            } else say('Need ' + upCost(m) + ' credits to upgrade', 'LOW CREDIT');
          }
          render();
        } else if (a === 'sell') {
          const m = S.mods[S.inspect];
          if (m) { const v = sellVal(m); sellModule(m.k); say('Module sold for +' + v + ' credits', 'SOLD', 'ok'); }
          render();
        } else if (a === 'move') {
          if (S.inspect && movesAvail() > 0) { S.craneFrom = S.inspect; S.inspect = null; clearMsg(); }
          render();
        } else if (a === 'all') {
          localAll = !localAll; S.sel = null;
          say(unlockAll() ? 'Break Mode: all 7 modules unlocked' : 'Stage progression: modules unlock as you clear stages', 'TEST', 'info');
          render();
        }
        return;
      }
      if (ended()) return;
      const pt = ev.target.closest('[data-port]');
      if (pt) {
        const p = PORTS.find((x) => x.id === pt.dataset.port);
        if (S.powerArm && S.cls === 'firewall_brute') { usePower(p.id, true); render(); return; }
        S.port = p.id; S.sel = null; S.craneFrom = null; S.inspect = null; S.railPop = null; S.psuOpen = false;
        say(p.note, p.daily ? 'PORT 443 DAILY' : 'PORT ' + p.id, p.daily ? 'warn' : 'info', 3.5);
        render(); return;
      }
      if (drag && drag.moved) return;
      const ub = ev.target.closest('.b2Unit');
      if (ub) {
        const u = unitById(ub.dataset.u);
        S.port = null; S.inspect = null; S.railPop = null; S.psuOpen = false; S.craneFrom = null;
        if (isLockedUnit(u)) { say(u.name.toUpperCase() + ' unlocks at STAGE ' + unlockStage(u) + ' · ' + ROLES[u.id], 'STAGE ' + unlockStage(u), 'warn', 3); S.sel = null; render(); return; }
        S.sel = S.sel === u.id ? null : u.id; clearMsg(); render(); return;
      }
      const t = ev.target.closest('.b2Tile');
      if (t) onTile(t.dataset.k);
     };
    const ghost = () => { let g = document.getElementById('b2Ghost'); if (!g) { g = document.createElement('div'); g.id = 'b2Ghost'; document.body.appendChild(g); } return g; };
    const clearSnap = () => o.querySelectorAll('.b2Tile.snapOk,.b2Tile.snapBad').forEach((e) => e.classList.remove('snapOk', 'snapBad'));
    const DRAG_LIFT = 28;
    const tileAt = (x, y) => {
      const ty = y - DRAG_LIFT;
      const el = document.elementFromPoint(x, ty);
      if (!el) return null;
      const t = el.closest('#b2Overlay .b2Tile');
      if (t) return t;
      const bd = document.getElementById('b2Board');
      if (!bd || !bd.contains(el)) return null;
      // Resolve the small gaps between sockets to the nearest socket.
      let best = null, dist = Infinity;
      bd.querySelectorAll('.b2Tile').forEach((tile) => {
        const r = tile.getBoundingClientRect();
        const d = Math.hypot(x - (r.left + r.width / 2), ty - (r.top + r.height / 2));
        if (d < dist) { dist = d; best = tile; }
      });
      return best;
    };
    o.addEventListener('pointerdown', (ev) => {
      const ub = ev.target.closest('.b2Unit'); if (!ub || !S || ended()) return;
      const u = unitById(ub.dataset.u); if (isLockedUnit(u)) return;
      drag = { id: u.id, x0: ev.clientX, y0: ev.clientY, moved: false, pid: ev.pointerId };
    });
    o.addEventListener('pointermove', (ev) => {
      if (!drag || !S || ev.pointerId !== drag.pid) return;
      if (!drag.moved && Math.hypot(ev.clientX - drag.x0, ev.clientY - drag.y0) < 8) return;
      drag.moved = true; ev.preventDefault();
      const u = unitById(drag.id); if (!u) return;
      const pop = o.querySelector('.b2ModPop'); if (pop) pop.style.visibility = 'hidden';
      const g = ghost(); g.hidden = false;
      if (g.dataset.u !== u.id) { g.innerHTML = chipSvg(u); g.dataset.u = u.id; g.style.color = unitCol(u); }
      g.style.left = ev.clientX + 'px'; g.style.top = (ev.clientY - DRAG_LIFT) + 'px';
      clearSnap();
      const t = tileAt(ev.clientX, ev.clientY);
      if (t) {
        const ok = canBuild(t.dataset.k) && S.coins >= u.cost;
        t.classList.add(ok ? 'snapOk' : 'snapBad');
        drawRange(t.dataset.k, u);
      }
    });
    const endDrag = (ev) => {
      if (!drag || ev.pointerId !== drag.pid) return;
      const d = drag;
      if (d.moved && S) {
        const g = document.getElementById('b2Ghost'); if (g) g.hidden = true;
        clearSnap();
        const t = tileAt(ev.clientX, ev.clientY);
        S.port = null;
        const pop = o.querySelector('.b2ModPop'); if (pop) pop.style.visibility = '';
        if (t) place(d.id, t.dataset.k); else { clearMsg(); render(); }
        setTimeout(() => { drag = null; }, 0);
      } else drag = null;
    };
    o.addEventListener('pointerup', endDrag);
    o.addEventListener('pointercancel', () => { const pop = o.querySelector('.b2ModPop'); if (pop) pop.style.visibility = ''; const g = document.getElementById('b2Ghost'); if (g) g.hidden = true; clearSnap(); drag = null; });
    window.addEventListener('resize', () => { if (S && ov && !ov.hidden) { sizeCanvas(); drawManifold(); drawRange(); positionModulePop(); } });
  }

  // ---------------- Headless simulation hook (QA) ----------------
  const STRATEGIES = ['balanced', 'aggressive', 'economy', 'upgrade', 'random', 'spam', 'no_rme', 'idle'];
  const coverCache = {};
  function coverage(k, range) {
    const ck = k + ':' + range; if (coverCache[ck] != null) return coverCache[ck];
    const [r, c] = k.split(',').map(Number); const x = c + 0.5, y = r + 0.5, o = { x: 0, y: 0 }; let n = 0;
    for (const id in LANES) { const L = LANES[id]; for (let d = 0.5; d < L.len; d += 0.5) { lanePos(L, d, o); if (Math.hypot(o.x - x, o.y - y) <= range) n += 1 + d / L.len; } }
    return (coverCache[ck] = n);
  }
  function openSockets() { const out = []; for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { const k = key(r, c); if (canBuild(k)) out.push(k); } return out; }
  function bestSocket(u, strat, R) {
    const ks = openSockets(); if (!ks.length) return null;
    if (strat === 'random') return ks[Math.floor(R() * ks.length)];
    const s = STATS[u.id]; const rg = s.fire || u.range;
    let best = null, bs = -1e9;
    for (const k of ks) {
      const [r, c] = k.split(',').map(Number);
      let sc = coverage(k, rg);
      let nb = 0;
      for (const m of modList()) {
        const dd = Math.abs(m.r - r) + Math.abs(m.c - c);
        if (Math.max(Math.abs(m.r - r), Math.abs(m.c - c)) <= 1) nb++;
        if (u.id === 'mirror' && dd === 1) sc += m.id === 'daemon' ? 12 : 4;
        if (u.id === 'arc' && m.id === 'mirror' && Math.max(Math.abs(m.r - r), Math.abs(m.c - c)) <= 1) sc += 8;
      }
      if (u.id === 'beacon' || u.id === 'crane' || u.id === 'nexus') sc = nb * 4 + sc * 0.6;
      if (u.id === 'bastion') sc += r * 1.5;
      sc += R() * 1.5;
      if (sc > bs) { bs = sc; best = k; }
    }
    return best;
  }
  function autoBuild(strat, R) {
    if (strat === 'idle') return;
    const kit = KITS[S.cls];
    for (let guard = 0; guard < 40; guard++) {
      const ms = modList();
      if (strat !== 'no_rme' && strat !== 'spam') {
        const pc = psuRunCost(S.runPsu, S.hw);
        if (S.runPsu < psuRunMax(S.hw) && S.psu + 55 > S.psuCap && S.coins >= pc + 25) { upgradePsu(); continue; }
        const tLim = effTempLimit(S);
        const fc = fansRunCost(S.runFans, S.hw);
        if (S.runFans < fansRunMax(S.hw) && S.maxTemp >= tLim - 4 && ms.length >= 7 && S.coins >= fc + 80) { upgradeFans(); continue; }
        const sc = sinkRunCost(S.runSink, S.hw);
        if (S.runSink < sinkRunMax(S.hw) && S.maxTemp >= tLim - 1 && ms.length >= 8 && S.coins >= sc + 90) { upgradeSink(); continue; }
        const ocC = ocRunCost(S.hw);
        if (S.hw.ocLv > 0 && S.runOc < 1 && ms.length >= 8 && S.psu + 150 <= S.psuCap && S.coins >= ocC + 110) { upgradeRunOc(); continue; }
      }
      const avail = roster().filter((u) => !isLockedUnit(u) && !(u.cap && countOf(u.id)));
      let pickU = null;
      if (strat === 'random') pickU = avail[Math.floor(R() * avail.length)];
      else if (strat === 'spam') pickU = BASICS[ms.length % 3];
      else {
        const cap = kit[3];
        if (!isLockedUnit(cap) && !countOf(cap.id)) { if (S.coins >= cap.cost) pickU = cap; else if (strat !== 'aggressive' && S.coins > cap.cost * 0.6) break; }
        if (!pickU) {
          const want = strat === 'economy' ? ['pulse', 'longbow', kit[0].id, 'pulse', kit[1].id, 'spike', kit[2].id, 'longbow']
            : strat === 'aggressive' ? [kit[2].id, kit[1].id, kit[0].id, 'longbow', 'pulse', 'pulse', 'spike']
            : ['pulse', 'longbow', 'spike', kit[0].id, 'pulse', kit[1].id, 'longbow', kit[2].id];
          const order = want.map(unitById).filter((u) => !isLockedUnit(u));
          // prefer the least-represented module in the plan
          let bestScore = 1e9;
          order.forEach((u, i) => { const sup = u.id === 'crane' || u.id === 'breaker' || u.id === 'beacon' || u.id === 'mirror'; const sc = countOf(u.id) * (sup ? 25 : 10) + i; if (sc < bestScore) { bestScore = sc; pickU = u; } });
        }
      }
      const upg = ms.filter((m) => m.tier < MAX_TIER).sort((a, b) => a.tier - b.tier || upCost(a) - upCost(b));
      const doUp = upg.length && (strat === 'upgrade' ? ms.length >= 6 : strat === 'economy' ? ms.length >= 8 : ms.length >= 9);
      if (doUp && strat !== 'spam' && !(pickU && pickU.cap)) {
        if (upgradeModule(upg[0].k)) continue;
        
      }
      if (!pickU || S.coins < pickU.cost) { if (upg.length && strat !== 'spam' && upgradeModule(upg[0].k)) continue; break; }
      let k = bestSocket(pickU, strat, R);
      if (!k) {
        const bay = [...S.locked][0];
        if (!bay || S.coins < bayCost() + pickU.cost || !unbolt(bay)) break;
        k = bay;
      }
      if (!addModule(pickU.id, k)) break;
    }
  }
  function runAutoGame(opts) {
    opts = opts || {};
    const prev = S;
    const cls = CLASSES[opts.classId] ? opts.classId : 'firewall_brute';
    const strat = STRATEGIES.indexOf(opts.strategy) >= 0 ? opts.strategy : 'balanced';
    const seed = fin(Number(opts.seed), 1);
    const mw = clamp(Math.floor(fin(Number(opts.maxWaves), MAX_WAVES)), 1, MAX_WAVES);
    const stage = clamp(Math.floor(fin(Number(opts.stage), 1)), 1, MAX_STAGES);
    const hw = opts.hw ? hwOf(opts.hw) : hwOf({});
    let out;
    try {
      S = freshState(cls, seed, true, stage, hw);
      S.maxWaves = mw; S.simAll = !!opts.unlockAll;
      S.simUnlockedStage = opts.unlockedStage ? clamp(Math.floor(Number(opts.unlockedStage)), 1, MAX_STAGES) : stage;
      S.powerMode = opts.powerMode === 'manual' ? 'manual' : 'auto';
      if (opts.startCharge != null) S.ocMeter = clamp(Number(opts.startCharge) || 0, 0, ocCap(S.hw));
      const usePowers = opts.usePowers !== false;
      if (opts.classId != null && !CLASSES[opts.classId]) S.errors.push('unknown classId ' + opts.classId);
      if (opts.strategy != null && STRATEGIES.indexOf(opts.strategy) < 0) S.errors.push('unknown strategy ' + opts.strategy);
      const R = rng(seed * 7919 + 13);
      const ocs = ocSpec(S.hw);
      const tLim = tempLimit(S.hw);
      while (S.phase === 'prep') {
        autoBuild(strat, R);
        if (!startWave()) break;
        let ticks = 0;
        while (S.phase === 'wave' && ticks < 30 * 240) {
          stepCombat(STEP); ticks++;
          if (ticks % 15 === 0 && S.phase === 'wave') {
            if (strat !== 'no_rme' && strat !== 'idle' && S.rmeCd <= 0 && (S.temp >= tLim - 7 || modList().some((m) => m.jam > 0))) useRme();
            if (opts.useOverclock !== false && ocs && strat !== 'idle' && strat !== 'no_rme') {
              const wantOc = (S.temp < tLim - 10 || (cls === 'sysadmin' && S.immunity > 0 && !S.throttled)) && (S.psu + (S.manualOc || (cls === 'sysadmin' && S.immunity > 0) ? 0 : ocs.w) <= S.psuCap);
              if (wantOc !== S.manualOc) toggleManualOc();
            }
            // manual power use: spend a charge when it matters (auto mode fires itself)
            if (usePowers && S.powerMode === 'manual' && strat !== 'idle' && powerReady()) {
              if (S.cls === 'sysadmin') { if (S.temp >= 0.85 * tLim || S.enemies.filter((e) => !e.dead).length >= 6 || S.enemies.some((e) => !e.dead && e.type === 'boss')) usePower(null, true); }
              else if (S.cls === 'firewall_brute') { const lt = laneThreat(); if (lt && lt.left <= 2.5) usePower(lt.lane, true); }
              else { const t = autoOverloadTarget(); if (t && (t.type === 'boss' || (t.lane.len - t.d) <= 4.5)) usePower(t, true); }
            }
            if (ticks % 90 === 0 && (strat === 'aggressive' || strat === 'balanced')) autoBuild(strat, R);
          }
        }
        if (S.phase === 'wave') { S.errors.push('wave timeout at ' + S.wave); S.phase = 'lost'; }
        // between waves, a manual SysAdmin can dump heat if sitting near the limit
        if (usePowers && S.phase === 'prep' && S.powerMode === 'manual' && S.cls === 'sysadmin' && powerReady() && S.temp >= 0.85 * tLim) usePower(null, true);
      }
      out = {
        won: S.phase === 'won', stage, waveReached: S.wave, coreHp: S.core, creditsLeft: S.coins,
        maxTemp: Math.round(S.maxTemp * 10) / 10, maxPsu: S.maxPsu, throttleTicks: S.throttleTicks,
        rmeUsed: S.rmeUsed, modulesPlaced: S.placedTotal, maxDecoys: S.maxDecoys, errors: S.errors.slice(),
        classId: cls, strategy: strat, seed, kills: S.kills, simSeconds: Math.round(S.t), hw: hwOf(S.hw),
        powerMode: S.powerMode, powerUses: S.powerUses, powerLog: S.powerLog.slice(0, 40), shutdowns: S.sdCount, shutdownLog: S.sdLog.slice(0, 20),
        overcharge: Math.round(S.ocMeter),
      };
    } catch (err) {
      out = { won: false, stage, waveReached: S ? S.wave : 0, coreHp: 0, creditsLeft: 0, maxTemp: 0, maxPsu: 0, throttleTicks: 0, rmeUsed: 0, modulesPlaced: 0, maxDecoys: 0, errors: [String(err && err.message || err)] };
    } finally { S = prev; }
    return out;
  }
  function runCampaign(opts) {
    opts = opts || {};
    const cls = CLASSES[opts.classId] ? opts.classId : 'firewall_brute';
    const strat = STRATEGIES.indexOf(opts.strategy) >= 0 ? opts.strategy : 'balanced';
    const seed = fin(Number(opts.seed), 1);
    const stages = clamp(Math.floor(fin(Number(opts.stages), 5)), 1, MAX_STAGES);
    const hw = hwOf(opts.hw || {});
    let chips = 0, unlockedStage = 1;
    const clsTrack = POWERS[cls].track;
    const buyOrder = opts.buyOrder || ['psu', clsTrack, 'cap', 'oc', 'heatsink', 'sdprot', 'fans', 'psu', 'heatsink', 'fans', 'oc', 'cap'];
    const results = [];
    for (let st = 1; st <= stages; st++) {
      const r = runAutoGame({ classId: cls, strategy: strat, seed: seed + st * 97, stage: st, unlockedStage, hw, useOverclock: true });
      results.push(r);
      if (r.won) {
        chips += stageChipReward(st, true);
        unlockedStage = Math.max(unlockedStage, st + 1);
        for (const trk of buyOrder) {
          const tr = HW_TRACKS[trk]; const lv = hw[trk + 'Lv'] || 0;
          if (lv < tr.max && chips >= tr.costs[lv]) { chips -= tr.costs[lv]; hw[trk + 'Lv'] = lv + 1; }
        }
      } else break;
    }
    return { classId: cls, strategy: strat, seed, stagesCleared: results.filter((r) => r.won).length, finalHw: hw, chipsLeft: chips, results };
  }
  window.__B2_SIM = {
    runAutoGame, runCampaign, stepCombat, strategies: STRATEGIES.slice(), classes: Object.keys(CLASSES),
    waves: WAVES, stats: STATS, threats: THREATS, step: STEP, hwTracks: HW_TRACKS, stageHpMul, powers: POWERS,
    // Direct state access for QA scenarios (shutdown, powers, meter). Not used by the game UI.
    debug: {
      fresh: (cls, seed, stage, hw, opts) => { S = freshState(cls, seed, true, stage, hw || {}); if (opts && opts.powerMode) S.powerMode = opts.powerMode; if (opts && opts.unlockedStage) S.simUnlockedStage = opts.unlockedStage; if (opts && opts.unlockAll) S.simAll = true; return S; },
      state: () => S,
      addModule, startWave, usePower, setPowerMode, toggleManualOc, useRme, clockMult, powerCost, ocCap, chargesOf, powerReady,
      tripBreaker, updateThermal, spawnEnemy, tempLimit, laneThreat,
      upgradePsu, upgradeFans, upgradeSink, upgradeRunOc, effTempLimit, effFanCoolMul, effOcSpec,
      psuRunMax, fansRunMax, sinkRunMax, psuRunCost, fansRunCost, sinkRunCost, ocRunCost, supplyMult,
    },
    runBatch: (list) => (list || []).map(runAutoGame),
  };

  if (typeof document === 'undefined') return;

  // ---------------- Hardware Lab Overlay (between-stage persistent upgrades) ----------------
  let hwEl = null;
  function closeHwModal() { if (hwEl) hwEl.hidden = true; }
  function renderHwModal() {
    if (!hwEl) return;
    const p = loadProg();
    const card = (id, curTxt, nextTxt) => {
      const tr = HW_TRACKS[id]; const lv = p[id + 'Lv'] || 0; const maxed = lv >= tr.max;
      const cost = maxed ? 0 : tr.costs[lv]; const afford = !maxed && p.chips >= cost;
      return '<div class="b2HwCard' + (maxed ? ' maxed' : '') + '">' +
        '<div class="b2HwTop"><b>' + esc(tr.name) + '</b><span class="b2ScopeTag perm">PERMANENT</span><span class="b2HwLv">LV ' + lv + '/' + tr.max + '</span></div>' +
        '<div class="b2HwDesc">' + esc(tr.desc) + '</div>' +
        '<div class="b2HwStat"><span>' + curTxt + '</span>' + (maxed ? '<em>MAXED</em>' : '<em>→ ' + nextTxt + '</em>') + '</div>' +
        '<button type="button" class="b2HwBuy' + (afford ? ' ok' : '') + '" data-b2hw="' + id + '"' + (afford ? '' : ' disabled') + '>' +
        (maxed ? 'MAX LEVEL' : (lv === 0 && id === 'oc' ? 'UNLOCK · ⚙ ' + cost : 'UPGRADE · ⚙ ' + cost)) + '</button>' +
      '</div>';
    };
    const psuNextLv = Math.min(HW_TRACKS.psu.max, p.psuLv + 1);
    const psuCur = psuStartCap(p) + 'W · Stage boosts: ' + psuRunMax(p);
    const psuNext = (psuStartCap(p) + 150) + 'W · Stage boosts: ' + PSU_RUN_CAPS[psuNextLv];
    const hsNextLv = Math.min(HW_TRACKS.heatsink.max, p.heatsinkLv + 1);
    const hsCur = tempLimit(p) + '°C · Stage boosts: ' + sinkRunMax(p);
    const hsNext = (tempLimit(p) + 6) + '°C · Stage boosts: ' + SINK_RUN_CAPS[hsNextLv];
    const fanNextLv = Math.min(HW_TRACKS.fans.max, p.fansLv + 1);
    const fanCur = fanCoolMul(p).toFixed(2) + 'x · Stage boosts: ' + fansRunMax(p);
    const fanNext = (fanCoolMul(p) + 0.18).toFixed(2) + 'x · Stage boosts: ' + FANS_RUN_CAPS[fanNextLv];
    const ocCur = p.ocLv ? ('+' + OC_TIERS[p.ocLv].pct + '% fire · Stage boosts: 1') : 'Locked';
    const ocNext = p.ocLv < HW_TRACKS.oc.max ? ('+' + OC_TIERS[p.ocLv + 1].pct + '% fire · Stage boosts: 1') : '';
    const supCur = 'Stage boost cost: ' + Math.round(supplyMult(p) * 100) + '%';
    const supNext = p.supplyLv < HW_TRACKS.supply.max ? (Math.round((1 - 0.10 * (p.supplyLv + 1)) * 100) + '%') : '';
    const capCur = 'Stores ' + CAP_TIERS[p.capLv] + ' · charge x' + ocChargeMul(p).toFixed(2);
    const capNext = p.capLv < 3 ? ('Stores ' + CAP_TIERS[p.capLv + 1] + ' · charge x' + (1 + 0.08 * (p.capLv + 1)).toFixed(2)) : '';
    const sdCur = sdDur(p).toFixed(1) + 's down · ' + rbDur(p).toFixed(1) + 's reboot';
    const sdNext = p.sdprotLv < 3 ? (SD_DUR[p.sdprotLv + 1].toFixed(1) + 's down · ' + RB_DUR[p.sdprotLv + 1].toFixed(1) + 's reboot') : '';
    const acls = (S && !S.sim && CLASSES[S.cls]) ? S.cls : activeClass();
    const cpw = POWERS[acls], clv = p[cpw.track + 'Lv'] || 0;
    const clsTxt = {
      netmage: ['1 target · radius 1.5 · cost 100', '2 targets · radius 1.5 · cost 100', '2 targets · radius 2.0 · cost 100', '2 targets · radius 2.0 · cost 80'],
      sysadmin: ['Immunity 8s · cost 80', 'Immunity 10s · cost 80', 'Immunity 10s · Core +3 HP · cost 80', 'Immunity 10s · Core +3 HP · cost 65'],
      firewall_brute: ['Block 3s · push 1 tile · cost 100', 'Block 4.5s · push 1 tile · cost 100', 'Block 4.5s · push 2 tiles · cost 100', 'Block 4.5s · push 2 tiles · cost 80'],
    }[acls];
    hwEl.innerHTML = '<div class="b2HwSheet">' +
      '<div class="b2HwHead"><button type="button" class="b2HwBack" data-b2hw="close" id="b2HwClose">← BACK</button><h2>HARDWARE LAB</h2><span class="b2HwChips" id="b2HwChips">⚙ ' + p.chips + '</span></div>' +
      '<p class="b2HwSub">Permanent upgrades paid with ⚙ Chips. Raises starting stats, expands Stage boost caps, and discounts Stage boosts.</p>' +
      '<div class="b2HwGrid">' +
        card('psu', psuCur, psuNext) +
        card('heatsink', hsCur, hsNext) +
        card('fans', fanCur, fanNext) +
        card('oc', ocCur, ocNext) +
        card('supply', supCur, supNext) +
        card('cap', capCur, capNext) +
        card('sdprot', sdCur, sdNext) +
      '</div>' +
      '<div class="b2HwClassHead" style="--cc:' + CLASSES[acls].col + '">' + esc(CLASSES[acls].name.toUpperCase()) + ' · ' + esc(cpw.name.toUpperCase()) + ' UPGRADE</div>' +
      '<div class="b2HwGrid b2HwClass" id="b2HwClassTrack">' + card(cpw.track, clsTxt[clv], clv < 3 ? clsTxt[clv + 1] : '') + '</div>' +
      '<div class="b2HwTip">Tip: Manual Overclock adds extra watts and heat, but is ignored while throttled and forced off by a shutdown. Shutdown Protection shortens the trip; Capacitor Bank banks extra power charges.</div>' +
      '</div>';
  }
  function openHwModal() {
    if (!hwEl) {
      hwEl = document.createElement('div');
      hwEl.id = 'b2HwOverlay';
      document.body.appendChild(hwEl);
      hwEl.addEventListener('click', (ev) => {
        const b = ev.target.closest('[data-b2hw]');
        if (!b) return;
        const a = b.dataset.b2hw;
        if (a === 'close') { closeHwModal(); if (S && !S.sim) render(); syncChrome(); return; }
        if (buyHw(a)) { renderHwModal(); if (S && !S.sim) render(); syncChrome(); }
      });
    }
    hwEl.hidden = false;
    renderHwModal();
  }

  // ---------------- Simplified Start Screen + Single Menu Button ----------------
  let menuEl = null;
  function closeMenu() { if (menuEl) menuEl.hidden = true; }
  function openMenu() {
    if (!menuEl) {
      menuEl = document.createElement('div');
      menuEl.id = 'b2MenuSheet';
      document.body.appendChild(menuEl);
      menuEl.addEventListener('click', (ev) => {
        if (ev.target === menuEl) { closeMenu(); return; }
        const b = ev.target.closest('[data-b2menu]');
        if (!b) return;
        const a = b.dataset.b2menu;
        closeMenu();
        if (a === 'slots') { try { window.__DND && window.__DND.open && window.__DND.open(); } catch (e) {} }
        else if (a === 'collection') { try { window.__LT && window.__LT.openRoster(); } catch (e) { console.error(e); } }
        else if (a === 'daily') { try { window.__TD && window.__TD.screen && window.__TD.screen('quests'); } catch (e) {} setTimeout(paintCalendar, 60); }
        else if (a === 'hardware') { openHwModal(); }
        else if (a === 'campaign') { campView = getMode(); try { window.__V51 && window.__V51.showCampaign && window.__V51.showCampaign(); } catch (e) {} syncChrome(); }
        else if (a === 'paper') { try { window.__TD && window.__TD.grid && window.__TD.grid.start({ skin: 'notebook', days: 5, campStage: 0 }); } catch (e) {} }
        else if (a === 'puzzles') { try { window.__V51 && window.__V51.showPuzzles && window.__V51.showPuzzles(); } catch (e) {} }
        else if (a === 'settings') { try { window.__TD && window.__TD.screen && window.__TD.screen('settings'); } catch (e) {} }
        else if (a === 'intro') { try { if (window.SpinnerMangaIntro && !document.querySelector('.std-intro')) window.SpinnerMangaIntro.mount(document.body, { imgBase: 'img/', muted: false, onIntroComplete: function () {} }); } catch (e) {} }
      });
    }
    const p = loadProg();
    menuEl.innerHTML = '<div class="b2MenuCard">' +
      '<div class="b2MenuHead"><b>MENU</b><button type="button" data-b2menu="close" aria-label="Close menu">✕</button></div>' +
      '<div class="b2MenuList">' +
        '<button type="button" data-b2menu="slots" id="b2MenuSlots"><span>💾</span><b>Save Files (Slots)</b></button>' +
        '<button type="button" data-b2menu="collection" id="b2MenuCollection"><span>🗂️</span><b>Collection</b></button>' +
        '<button type="button" data-b2menu="daily" id="b2MenuDaily"><span>📅</span><b>Daily Calendar</b></button>' +
        '<button type="button" data-b2menu="hardware" id="b2MenuHw"><span>⚙</span><b>Hardware Lab</b><small>' + p.chips + ' ⚙</small></button>' +
        '<button type="button" data-b2menu="campaign" id="b2MenuCamp"><span>🗺</span><b>Campaign Map</b></button>' +
        '<button type="button" data-b2menu="paper" id="b2MenuPaper"><span>📓</span><b>Paper Grid (5-Day)</b></button>' +
        '<button type="button" data-b2menu="puzzles" id="b2MenuPuzzles"><span>🧩</span><b>Study &amp; Puzzles</b></button>' +
        '<button type="button" data-b2menu="settings" id="b2MenuSettings"><span>🔧</span><b>Settings</b></button>' +
        '<button type="button" data-b2menu="intro" id="b2MenuIntro"><span>🎬</span><b>Replay Intro</b></button>' +
      '</div></div>';
    menuEl.hidden = false;
  }

  function activeHeroSummary() {
    let name = 'Commander', cls = CLASSES[activeClass()];
    try {
      const sl = window.__DND && window.__DND.slots && window.__DND.slots();
      const s = sl && sl.slots && sl.slots[sl.activeSlot];
      if (s && s.name) name = s.name;
    } catch (e) {}
    return { name, cls, lv: profLevel() };
  }

  // beta.8d: home class picker (Anime Producer card spec, Dec 30 2026)
  const PICK_ORDER = ['firewall_brute', 'sysadmin', 'netmage'];
  const PICK_INFO = {
    firewall_brute: { tag: 'Hold. The. Line.', role: 'Heavy armor, lane-locking artillery', power: 'Lockdown', col: '#F97316', glow: '#FDBA74', img: 'img/portrait-firewall-brute-cut.png' },
    sysadmin: { tag: 'Keep it cool.', role: 'Support healer and cooling expert', power: 'Cooling Protocol', col: '#22C55E', glow: '#86EFAC', img: 'img/portrait-sysadmin-cut.png' },
    netmage: { tag: 'Hack. Summon. Boom.', role: 'Glitchy summoner with explosive stuns', power: 'Remote Overload', col: '#A855F7', glow: '#D8B4FE', img: 'img/portrait-netmage-cut.png' },
  };
  function classCardsHtml(active, attr) {
    return PICK_ORDER.map((id) => {
      const c = PICK_INFO[id], on = id === active;
      return '<button type="button" class="b2ClsCard cls-' + id + (on ? ' sel' : '') + '" ' + attr + '="' + id + '" aria-pressed="' + on + '" style="--cc:' + c.col + ';--cg:' + c.glow + '">' +
        '<span class="b2ClsPic"><img src="' + c.img + '" alt="" draggable="false"></span>' +
        '<span class="b2ClsNameBox"><b class="b2ClsName">' + esc(CLASSES[id].name) + '</b><span class="b2ClsBar" aria-hidden="true"></span></span>' +
        '<i class="b2ClsTag">' + esc(c.tag) + '</i>' +
        '<span class="b2ClassSelectedSlot">' + (on ? '<span class="b2ClsSel">SELECTED</span>' : '<span class="b2ClsSel b2ClsSelGhost" aria-hidden="true">SELECTED</span>') + '</span>' +
        '</button>';
    }).join('');
  }
  function switchActiveClass(id) {
    try { if (window.__DND && window.__DND.switchClass) return window.__DND.switchClass(id); } catch (e) { console.error(e); }
    return false;
  }

  let classToastTimer = null;
  function showClassToast(id) {
    let t = document.getElementById('b2ClassToast');
    if (!t) {
      t = document.createElement('div');
      t.id = 'b2ClassToast';
      t.setAttribute('role', 'status');
      t.setAttribute('aria-live', 'polite');
      document.body.appendChild(t);
    }
    t.style.setProperty('--cc', PICK_INFO[id] ? PICK_INFO[id].col : '#CBD5E1');
    t.textContent = 'Now playing ' + CLASSES[id].name + ' · save loaded';
    t.hidden = false;
    clearTimeout(classToastTimer);
    classToastTimer = setTimeout(() => { t.hidden = true; t.textContent = ''; }, 2400);
  }

  function paintStartScreen() {
    const home = document.getElementById('homeA6');
    const scr = document.getElementById('screen');
    const nav = document.getElementById('bottomNavA4');
    if (!home || !scr || scr.hidden) return;
    const p = loadProg();
    let clCount = 0;
    try { if (window.__V51 && window.__V51.clearedCount) clCount = window.__V51.clearedCount(); } catch (e) {}
    const nx = nextUnlockedStage();
    const hero = activeHeroSummary();
    const act = activeClass();
    const m = getMode();
    const ver = (window.__TD && window.__TD.APP_VERSION) || '5.0.0-beta.8';
    const ts = (window.__TACTICS && window.__TACTICS.summary) ? window.__TACTICS.summary() : { cleared: 0, egg: '' };
    const sig = [m, clCount, nx, p.chips, hero.name, act, hero.lv, ts.cleared, ts.egg || ''].join('|');
    if (home.dataset.b2StartSig !== sig || !home.querySelector('#b2StartScreen')) {
      home.dataset.b2StartSig = sig;
      home.innerHTML =
        '<div class="b2Start" id="b2StartScreen">' +
          '<header class="b2StartTop">' +
            '<div class="b2Brand"><h1>SPINNER TD</h1><span class="b2Ver">v' + esc(ver) + '</span></div>' +
            '<button type="button" class="b2MenuBtn" id="b2MenuBtn" data-b2start="menu" aria-label="Open menu">☰ MENU</button>' +
          '</header>' +
          '<section class="b2PickSection"><div class="b2PickIntro"><div class="b2PickHead"><span>YOUR CLASS</span><small id="b2HomeLevel">' + esc(hero.name) + ' · LV ' + hero.lv + ' (all classes)</small></div>' +
          '<div class="b2PickSwitchHint" id="b2PickSwitchHint">Tap a card to switch class</div></div>' +
          '<div class="b2ClsPick" id="b2ClsPick" role="group" aria-label="Choose your class">' + classCardsHtml(act, 'data-b2class') + '</div>' +
          (PICK_INFO[act] ? '<div class="b2PickRole" id="b2PickRole" style="--cc:' + PICK_INFO[act].col + '"><div><i class="b2ClassDot" aria-hidden="true"></i><b>' + esc(CLASSES[act].name) + '</b> · <span>' + esc(PICK_INFO[act].role) + '</span></div><div class="b2PickPower">Ult: ' + esc(PICK_INFO[act].power) + '</div></div>' : '') + '</section>' +
          '<section class="b2ModeSection b2AbgWrap">' +
            '<div class="b2AbgTabs" role="tablist" aria-label="Choose game">' +
              '<button type="button" role="tab" class="b2AbgTab alpha" data-abg="alpha" id="b2TabAlpha">α Alpha<span>2D</span></button>' +
              '<button type="button" role="tab" class="b2AbgTab beta" data-abg="beta" id="b2TabBeta">β Beta<span>Board</span></button>' +
              '<button type="button" role="tab" class="b2AbgTab gamma" data-abg="gamma" id="b2TabGamma">γ Gamma<span>Tactics</span></button>' +
            '</div>' +
            '<div class="b2AbgTrack" id="b2AbgTrack">' +
              '<div class="b2AbgSlide alpha" data-slide="alpha">' +
                '<div class="b2SlideArt" aria-hidden="true"><svg viewBox="0 0 120 56"><rect x="4" y="6" width="112" height="44" rx="10" fill="#0d1e47" stroke="#38bdf8" stroke-width="1.5"/><path d="M16 38 H46 V18 H82 V38 H106" fill="none" stroke="#60a5fa" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="32" cy="24" r="6" fill="#38bdf8"/><circle cx="64" cy="34" r="6" fill="#93c5fd"/><polygon points="96,24 106,38 86,38" fill="#fbbf24"/></svg></div>' +
                '<div class="b2SlideBadge">α ALPHA · CLASSIC 2D</div>' +
                '<div class="b2SlideTitle">Classic 2D</div>' +
                '<div class="b2SlidePitch">2D path campaign, daily puzzles &amp; study packs</div>' +
                '<div class="b2SlideProg">' + esc(CLASSES[act].name) + ' · ' + clCount + '/12 cleared</div>' +
                '<button type="button" class="b2SlidePlay alpha" id="b2PickClassic" data-b2start="beta1">▶ PLAY ALPHA (2D)</button>' +
              '</div>' +
              '<div class="b2AbgSlide beta" data-slide="beta">' +
                '<div class="b2SlideArt" aria-hidden="true"><svg viewBox="0 0 120 56"><rect x="4" y="6" width="112" height="44" rx="10" fill="#072536" stroke="#22d3ee" stroke-width="1.5"/><g stroke="#155e75" stroke-width="1"><line x1="28" y1="12" x2="28" y2="44"/><line x1="52" y1="12" x2="52" y2="44"/><line x1="76" y1="12" x2="76" y2="44"/><line x1="96" y1="12" x2="96" y2="44"/><line x1="14" y1="22" x2="106" y2="22"/><line x1="14" y1="34" x2="106" y2="34"/></g><rect x="36" y="16" width="16" height="12" rx="2" fill="#22d3ee"/><rect x="68" y="28" width="16" height="12" rx="2" fill="#34d399"/><circle cx="96" cy="22" r="5" fill="#f59e0b"/></svg></div>' +
                '<div class="b2SlideBadge">β BETA · SERVER BOARD</div>' +
                '<div class="b2SlideTitle">Server Board</div>' +
                '<div class="b2SlidePitch">8×8 server board · PSU, cooling &amp; Hardware Lab</div>' +
                '<div class="b2SlideProg">' + esc(CLASSES[act].name) + ' · Stage ' + nx + '/12 · ⚙ ' + p.chips + ' chips (shared)</div>' +
                '<button type="button" class="b2SlidePlay beta" id="b2PickServer" data-b2start="beta2">▶ PLAY BETA (BOARD)</button>' +
              '</div>' +
              '<div class="b2AbgSlide gamma" data-slide="gamma">' +
                '<div class="b2SlideArt" aria-hidden="true"><svg viewBox="0 0 120 56"><rect x="4" y="6" width="112" height="44" rx="10" fill="#22133d" stroke="#f59e0b" stroke-width="1.5"/><g fill="none" stroke="#6d28d9" stroke-width="1.2"><rect x="20" y="14" width="16" height="12" rx="2"/><rect x="40" y="14" width="16" height="12" rx="2"/><rect x="60" y="14" width="16" height="12" rx="2"/><rect x="80" y="14" width="16" height="12" rx="2"/><rect x="20" y="30" width="16" height="12" rx="2"/><rect x="40" y="30" width="16" height="12" rx="2"/><rect x="60" y="30" width="16" height="12" rx="2"/><rect x="80" y="30" width="16" height="12" rx="2" stroke="#f43f5e" stroke-dasharray="3 2"/></g><circle cx="48" cy="20" r="4" fill="#38bdf8"/><circle cx="28" cy="36" r="4" fill="#34d399"/><polygon points="68,16 72,24 64,24" fill="#f59e0b"/></svg></div>' +
                '<div class="b2SlideBadge">γ GAMMA · NEW · ALPHA TEST</div>' +
                '<div class="b2SlideTitle">Tactics</div>' +
                '<div class="b2SlidePitch">Turn-based 5×4 party tactics · Noll &amp; Pip in Veyra</div>' +
                '<div class="b2SlideProg" id="b2GammaProg">' + (function () { try { const ts = window.__TACTICS && window.__TACTICS.summary(); return ts ? ('Veyra · ' + ts.cleared + '/' + ts.total + ' battles' + (ts.egg ? ' · ' + ts.egg : '')) : 'Veyra · 0/3 battles'; } catch (e) { return 'Veyra · 0/3 battles'; } })() + '</div>' +
                '<button type="button" class="b2SlidePlay gamma" id="b2PickGamma" data-b2start="gamma">▶ PLAY GAMMA (TACTICS)</button>' +
              '</div>' +
            '</div>' +
            '<div class="b2AbgDots" aria-label="Picker pages">' +
              '<button type="button" class="b2AbgArrow" data-abg-dir="-1" aria-label="Previous game">‹</button>' +
              '<button type="button" class="b2AbgDot" data-abg="alpha" aria-label="Alpha"></button>' +
              '<button type="button" class="b2AbgDot" data-abg="beta" aria-label="Beta"></button>' +
              '<button type="button" class="b2AbgDot" data-abg="gamma" aria-label="Gamma"></button>' +
              '<button type="button" class="b2AbgArrow" data-abg-dir="1" aria-label="Next game">›</button>' +
            '</div>' +
          '</section>' +
        '</div>';
    }
    syncAbgPicker(false);
    if (nav) nav.hidden = true;
  }

  const LAST_GAME_KEY = 'spinner-td-last-game-v1';
  const ABG_ORDER = ['alpha', 'beta', 'gamma'];
  function getLastGame() {
    try {
      const v = localStorage.getItem(LAST_GAME_KEY);
      if (ABG_ORDER.indexOf(v) >= 0) return v;
    } catch (e) {}
    return getMode() === 'beta2' ? 'beta' : 'alpha';
  }
  function setLastGame(g) {
    if (ABG_ORDER.indexOf(g) < 0) return;
    try { localStorage.setItem(LAST_GAME_KEY, g); } catch (e) {}
  }
  function syncAbgPicker(smooth) {
    const track = document.getElementById('b2AbgTrack');
    if (!track) return;
    if (!track.dataset.abgBound) {
      track.dataset.abgBound = '1';
      let st = 0;
      track.addEventListener('scroll', () => {
        clearTimeout(st);
        st = setTimeout(() => {
          const w = track.clientWidth || 1;
          const idx = Math.max(0, Math.min(2, Math.round(track.scrollLeft / w)));
          const g = ABG_ORDER[idx];
          setLastGame(g);
          paintAbgActive(g);
        }, 80);
      }, { passive: true });
    }
    const g = getLastGame();
    const idx = ABG_ORDER.indexOf(g);
    const targetLeft = idx * (track.clientWidth || 0);
    if (track.clientWidth && Math.abs(track.scrollLeft - targetLeft) > 2) {
      try { track.scrollTo({ left: targetLeft, behavior: smooth ? 'smooth' : 'auto' }); } catch (e) { track.scrollLeft = targetLeft; }
    }
    paintAbgActive(g);
  }
  function paintAbgActive(g) {
    document.querySelectorAll('.b2AbgTab').forEach((el) => {
      const on = el.dataset.abg === g;
      el.classList.toggle('on', on);
      el.setAttribute('aria-selected', String(on));
    });
    document.querySelectorAll('.b2AbgDot').forEach((el) => el.classList.toggle('on', el.dataset.abg === g));
  }

  // beta.8d: which mode card opened the shared campaign map ('beta1' = Classic, 'beta2' = Server Board).
  let campView = null;
  function paintCampaignBar() {
    const campEl = document.getElementById('v51Campaign');
    if (!campEl || campEl.hidden) return;
    let bar = document.getElementById('b2CampBar');
    if (getMode() !== 'beta2' || campView !== 'beta2') { if (bar) bar.remove(); return; }
    const p = loadProg();
    const nx = nextUnlockedStage();
    const html = '<button type="button" class="b2CampPlay" data-b2camp="play" data-n="' + nx + '" id="b2CampPlayBtn">▶ PLAY STAGE ' + nx + '</button>' +
      '<button type="button" class="b2CampHw" data-b2camp="hw" id="b2CampHwBtn">⚙ HARDWARE (' + p.chips + ')</button>';
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'b2CampBar';
      bar.className = 'b2CampBar';
      const head = campEl.querySelector('.v51Head');
      if (head) head.after(bar); else campEl.prepend(bar);
    }
    if (bar.innerHTML !== html) bar.innerHTML = html;
  }

  function paintPreRow() {
    const campEl = document.getElementById('v51Campaign');
    let row = document.getElementById('b2PreStages');
    const on = !!(campEl && !campEl.hidden && getMode() === 'beta2' && campView === 'beta2');
    if (!on) { if (row) row.remove(); return; }
    const stages = campEl.querySelector('.v51Stages');
    if (!stages) return;
    const cls = activeClass();
    const st = loadPre()[cls] || { cleared: [], skipped: false };
    const prog = readProgressStore();
    const veteran = !!st.skipped || ((prog.classProgress[cls] || {}).clearedStages || []).length > 0;
    const col = PICK_INFO[cls] ? PICK_INFO[cls].col : CLASSES[cls].col;
    const u = (KITS[cls] || [])[0];
    let nextPre = 0;
    for (let n = 1; n <= PRE_COUNT; n++) if (st.cleared.indexOf(n) < 0) { nextPre = n; break; }
    let h = '<div class="b2PreHead"><b>TUTORIAL · ' + esc(u ? u.name.toUpperCase() : '') + '</b><span>' + (veteran ? 'Optional · replay any pre-stage' : 'One feature per pre-stage · no chips') + '</span></div><div class="b2PreNodes">';
    for (let n = 1; n <= PRE_COUNT; n++) {
      const cl = st.cleared.indexOf(n) >= 0;
      const un = veteran || n === 1 || st.cleared.indexOf(n - 1) >= 0 || cl;
      h += '<button type="button" class="b2PreNode' + (cl ? ' cleared' : '') + (un ? '' : ' locked') + (!veteran && un && n === nextPre ? ' next' : '') + '" data-b2pre="' + n + '"' + (un ? '' : ' disabled') + ' aria-label="Pre-stage P' + n + ' ' + esc(PRE_INFO[n].name) + '">' +
        '<b>P' + n + '</b><small>' + esc(PRE_INFO[n].name) + '</small>' + (cl ? '<i>✓</i>' : '') + '</button>';
    }
    h += '</div>' + (veteran ? '' : '<button type="button" class="b2PreSkip b2PreMapSkip" data-b2pre="skip" id="b2PreMapSkip">Skip tutorial → Stage 1</button>');
    if (!row) { row = document.createElement('div'); row.id = 'b2PreStages'; row.className = 'b2PreStages'; }
    row.style.setProperty('--pc', col);
    if (row.innerHTML !== h) row.innerHTML = h;
    if (row.nextSibling !== stages || row.parentNode !== stages.parentNode) stages.parentNode.insertBefore(row, stages);
  }
  function syncChrome() {
    const m = getMode();
    const slots = document.getElementById('dndSlots');
    if (slots) {
      let seg = document.getElementById('b2ModePick');
      const segH = '<div class="b2Seg" id="b2ModePick" role="group" aria-label="Game mode"><span class="b2SegLbl">Game mode</span><div class="b2SegBtns">' +
        '<button type="button" data-b2mode="beta1" class="' + (m === 'beta1' ? 'on' : '') + '" aria-pressed="' + (m === 'beta1') + '">Classic 2D</button>' +
        '<button type="button" data-b2mode="beta2" class="' + (m === 'beta2' ? 'on' : '') + '" aria-pressed="' + (m === 'beta2') + '">Server Board</button></div></div>';
      if (!seg) { seg = document.createElement('div'); seg.innerHTML = segH; seg = seg.firstChild; const head = slots.querySelector('.dndHead'); if (head) head.after(seg); else slots.prepend(seg); }
      else { const tmp = document.createElement('div'); tmp.innerHTML = segH; const fresh = tmp.firstChild; if (seg.innerHTML !== fresh.innerHTML) seg.innerHTML = fresh.innerHTML; }
    }
    paintStartScreen();
    paintCampaignBar();
    try { paintPreRow(); } catch (e) {}
    paintCalendar();
  }

  function homeClassPickerVisible() {
    const home = document.getElementById('homeA6'), scr = document.getElementById('screen');
    return !!(home && scr && !scr.hidden && home.querySelector('#b2StartScreen') && (!ov || ov.hidden) && !(window.__TD && window.__TD.G));
  }
  function performHomeClassSwitch(wanted, slotAction) {
    readProgressStore();
    const previous = activeClass();
    if (!CLASSES[wanted] || (previous === wanted && !slotAction)) return;
    const profile = window.__TD && window.__TD.P;
    const classic = profile && profile.snapshot ? profile.snapshot : null;
    const run = leftRun;
    const apply = () => {
      const before = window.__TD && window.__TD.P;
      if (before && classic && before.snapshot === classic) before.snapshot = null;
      const changed = slotAction ? slotAction() : switchActiveClass(wanted);
      if (!changed || activeClass() !== wanted) {
        if (before && classic) before.snapshot = classic;
        return;
      }
      let earned = 0;
      if (run && leftRun === run) {
        setLeftRun(null);
        earned = Math.max(0, Number(run.chips) || 0);
        if (earned) { const p = loadProg(); p.chips += earned; saveProg(p); }
      }
      const home = document.getElementById('homeA6'); if (home) delete home.dataset.b2StartSig;
      syncChrome();
      showClassToast(wanted);
    };
    if (!run && !classic) { apply(); return; }
    closeSwitchConfirm();
    const wrap = document.createElement('div');
    wrap.id = 'b2SwitchConfirm';
    const reward = run ? Math.max(0, Number(run.chips) || 0) : 0;
    wrap.innerHTML = '<div class="b2SwitchCard" role="alertdialog" aria-modal="true" aria-labelledby="b2SwitchTitle" aria-describedby="b2SwitchDetail">' +
      '<h2 id="b2SwitchTitle">Switching class ends your current run.</h2>' +
      '<p id="b2SwitchDetail">Switch to ' + esc(CLASSES[wanted].name) + ' and start fresh next time.' +
      (run ? ' Leaving this run pays ' + reward + (reward === 1 ? ' chip' : ' chips') + ', as a defeat would.' : '') + '</p>' +
      '<div class="b2SwitchActions"><button type="button" id="b2SwitchCancel">Cancel</button>' +
      '<button type="button" id="b2SwitchYes">End run &amp; switch</button></div></div>';
    document.body.appendChild(wrap);
    const cancel = () => {
      closeSwitchConfirm();
      const card = document.querySelector('#homeA6 [data-b2class="' + previous + '"]');
      if (card) card.focus({ preventScroll: true });
    };
    wrap.addEventListener('click', (ev) => {
      ev.stopPropagation();
      if (ev.target === wrap || ev.target.closest('#b2SwitchCancel')) { cancel(); return; }
      if (ev.target.closest('#b2SwitchYes')) { closeSwitchConfirm(); apply(); }
    });
    wrap.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape') { ev.preventDefault(); cancel(); }
      if (ev.key === 'Tab') {
        const a = wrap.querySelector('#b2SwitchCancel'), b = wrap.querySelector('#b2SwitchYes');
        ev.preventDefault(); (document.activeElement === a ? b : a).focus();
      }
    });
    wrap.querySelector('#b2SwitchCancel').focus({ preventScroll: true });
  }
  function closeSwitchConfirm() {
    const el = document.getElementById('b2SwitchConfirm');
    if (el) el.remove();
  }

  document.addEventListener('click', (ev) => {
    const t = ev.target; if (!(t instanceof Element)) return;
    const abg = t.closest('[data-abg]');
    if (abg) { ev.preventDefault(); ev.stopPropagation(); setLastGame(abg.dataset.abg); syncAbgPicker(true); return; }
    const dir = t.closest('[data-abg-dir]');
    if (dir) { ev.preventDefault(); ev.stopPropagation(); const i = (ABG_ORDER.indexOf(getLastGame()) + (+dir.dataset.abgDir) + 3) % 3; setLastGame(ABG_ORDER[i]); syncAbgPicker(true); return; }
    const mb = t.closest('[data-b2mode]');
    if (mb) { ev.preventDefault(); ev.stopPropagation(); setMode(mb.dataset.b2mode); return; }
    const cc = t.closest('[data-b2class]');
    if (cc) {
      ev.preventDefault(); ev.stopPropagation();
      if (homeClassPickerVisible() && cc.closest('#homeA6 #b2ClsPick')) performHomeClassSwitch(cc.dataset.b2class);
      return;
    }
    const sb = t.closest('[data-b2start]');
    if (sb) {
      ev.preventDefault(); ev.stopPropagation();
      const a = sb.dataset.b2start;
      if (a === 'menu') { openMenu(); return; }
      if (a === 'slots') { try { window.__DND && window.__DND.open && window.__DND.open(); } catch (e) {} return; }
      if (a === 'beta1') { setLastGame('alpha'); campView = 'beta1'; setMode('beta1'); try { window.__V51 && window.__V51.showCampaign && window.__V51.showCampaign(); } catch (e) {} syncChrome(); return; }
      if (a === 'beta2') { setLastGame('beta'); campView = 'beta2'; setMode('beta2'); try { window.__V51 && window.__V51.showCampaign && window.__V51.showCampaign(); } catch (e) {} syncChrome(); return; }
      if (a === 'gamma') { setLastGame('gamma'); try { window.__TACTICS && window.__TACTICS.open && window.__TACTICS.open(); } catch (e) { console.error(e); } return; }
    }
    const cb = t.closest('[data-b2camp]');
    if (cb) {
      ev.preventDefault(); ev.stopPropagation();
      const a = cb.dataset.b2camp;
      if (a === 'hw') { openHwModal(); return; }
      if (a === 'play') { openBeta2(null, +cb.dataset.n || nextUnlockedStage()); return; }
    }
    const pb = t.closest('[data-b2pre]');
    if (pb) {
      ev.preventDefault(); ev.stopPropagation();
      if (pb.disabled) return;
      campView = 'beta2';
      const v = pb.dataset.b2pre;
      try { if (window.__V51 && window.__V51.closeViews) window.__V51.closeViews(); } catch (e) {}
      if (v === 'skip') { markPreSkip(activeClass()); openBeta2(null, 1); }
      else openPre(+v, activeClass());
      return;
    }
  }, true);

  // Launch interception: window capture runs before merge_v510's document capture handler.
  window.addEventListener('click', (ev) => {
    if (getMode() !== 'beta2') return;
    const t = ev.target; if (!(t instanceof Element)) return;
    if (t.closest('#b2Overlay') || t.closest('#b2HwOverlay') || t.closest('#b2MenuSheet')) return;
    const b = t.closest('#v51BattleBtn, [data-v51="stage"], [data-v51="defnext"]');
    if (!b) return;
    if (b.matches('[data-v51="stage"]') && (b.classList.contains('lk') || b.classList.contains('locked') || b.disabled)) return;
    ev.preventDefault(); ev.stopImmediatePropagation();
    const st = b.matches('[data-v51="stage"]') && b.dataset.n ? +b.dataset.n : nextUnlockedStage();
    openBeta2(null, st);
  }, true);

  // ---------------- Real monthly Daily Login calendar (display only) ----------------
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function claimedSet() {
    const set = new Set();
    try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); const v = localStorage.getItem(k) || ''; if (v.indexOf('loginDays') < 0) continue; const o = JSON.parse(v); const walk = (x) => { if (!x || typeof x !== 'object') return; if (Array.isArray(x.loginDays)) x.loginDays.forEach((d) => set.add(String(d))); else Object.values(x).forEach(walk); }; walk(o); } } catch (e) {}
    return set;
  }
  function paintCalendar() {
    const cal = document.getElementById('a6Cal'); if (!cal || cal.dataset.b2Month) return;
    const now = new Date(); const y = now.getFullYear(), m = now.getMonth(), today = now.getDate();
    const first = new Date(y, m, 1).getDay(); const days = new Date(y, m + 1, 0).getDate();
    const claimed = claimedSet();
    let h = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => '<div class="b2Dow">' + d + '</div>').join('');
    for (let i = 0; i < first; i++) h += '<div class="b2Blank"></div>';
    for (let d = 1; d <= days; d++) {
      const ms = d === 7 || d === 14 || d === 28;
      const k1 = y + '-' + (m + 1) + '-' + d, k2 = y + '-' + String(m + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0');
      const on = claimed.has(k1) || claimed.has(k2);
      h += '<div class="d b2Day' + (on ? ' on' : '') + (d === today ? ' today' : '') + (ms ? ' ms' : '') + (d > today ? ' fut' : '') + '" data-day="' + d + '">' + (ms ? '🎁' : '') + '<span>' + d + '</span></div>';
    }
    cal.innerHTML = h; cal.dataset.b2Month = '1'; cal.classList.add('b2Month');
    const card = cal.parentNode;
    const title = card.querySelector('div > span');
    if (title && /28-day/.test(title.textContent)) title.textContent = MONTHS[m] + ' ' + y;
    const streak = card.querySelector('div > span + span');
    if (streak && /Day \d+ \/ 28/.test(streak.textContent)) streak.textContent = '🔥 Today: ' + MONTHS[m].slice(0, 3) + ' ' + today;
  }

  // ---------------- Out-of-combat XP level-up fix ----------------
  // grid_battler.js (Paper Grid / Patrol) adds P.xp directly without the level-up loop, so e.g. "Lv 1 163/80".
  function settleXp() {
    try {
      const P = window.__TD && window.__TD.P; if (!P || typeof P.xp !== 'number') return;
      const need = (L) => Math.round(80 * Math.pow(L, 1.15));
      let up = 0, guard = 0;
      while (P.xp >= need(P.level || 1) && guard++ < 500) { P.xp -= need(P.level || 1); P.level = (P.level || 1) + 1; P.pendingPicks = (P.pendingPicks || 0) + 1; up++; }
      if (up) { try { window.__TD.save && window.__TD.save(); } catch (e) {} try { window.__TD.updateHud && window.__TD.updateHud(); } catch (e) {} }
    } catch (e) {}
  }

  let q = false;
  const mo = new MutationObserver(() => { if (q) return; q = true; requestAnimationFrame(() => { q = false; syncChrome(); }); });
  function boot() {
    mo.observe(document.body, { childList: true, subtree: true });
    syncChrome(); settleXp();
    setInterval(settleXp, 1500);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();

  // Persist migration before the player can change the active class.
  readProgressStore();
  migratePreXp();

  function serverCampaign() {
    const p = loadProg();
    const id = p.progressClass;
    const test = !!(window.__TD && window.__TD.P && window.__TD.P.settings && window.__TD.P.settings.betaTestMode);
    return {
      cls: id, name: CLASSES[id].name, clearedStages: p.clearedStages.slice(),
      nextStage: p.classProgress[id].nextStage,
      isCleared: (n) => p.clearedStages.indexOf(n) >= 0,
      isUnlocked: (n) => n === 1 || p.clearedStages.indexOf(n - 1) >= 0 || test
    };
  }

  window.__BETA2 = {
    serverCampaign: () => (getMode() === 'beta2' && campView !== 'beta1') ? serverCampaign() : null,
    requestSavedClassSwitch: (wanted, action) => {
      if (!homeClassPickerVisible()) return false;
      if (leftRun || (window.__TD && window.__TD.P && window.__TD.P.snapshot)) {
        performHomeClassSwitch(wanted, action); return true;
      }
      return action();
    },
    roster: () => [{ title: 'UNIVERSAL BASICS', units: BASICS }].concat(Object.keys(CLASSES).map((c) => ({ title: CLASSES[c].name.toUpperCase() + ' SPECIALS', units: KITS[c] }))), getMode, setMode, open: openBeta2, close: closeBeta2, openHw: openHwModal, openPre, loadPre, closeHw: closeHwModal, buyHw, loadProg, saveProg, recordStageVictory, state: () => S, settleXp, render, place, usePower, setPowerMode, startWave: () => { const ok = S && startWave(); if (ok) render(); return ok; }, step: (n) => { for (let i = 0; i < (n || 1); i++) { const b = S.phase; stepCombat(STEP); if (S.phase !== b) onPhase(); } syncLive(); drawCombat(); } };
})();

