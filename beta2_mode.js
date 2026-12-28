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
      { id: 'beacon', name: 'Patch Beacon', short: 'PATCH BEACON', cat: 'Mid / Aura', range: 1.5, rl: '8-ADJ', cost: 90, lv: 4, role: 'Boosts neighbors, clears debuffs, heals Core' },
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
      '<rect x="6" y="6" width="28" height="28" rx="3" fill="#0C1626" stroke="currentColor" stroke-width="1.3"/>' +
      '<rect x="8.5" y="8.5" width="23" height="23" rx="1.5" fill="none" stroke="currentColor" stroke-opacity=".25"/>' +
      '<g transform="translate(8 8) scale(.75)">' + G[u.id] + '</g>', 'b2Chip');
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
      '<circle cx="20" cy="20" r="5" fill="#111C2D" stroke="#38BDF8" stroke-width="1"/>' +
      '<circle cx="20" cy="20" r="1.6" fill="#38BDF8"/>' +
      '<circle cx="4.5" cy="4.5" r="1" fill="#475569"/><circle cx="35.5" cy="4.5" r="1" fill="#475569"/><circle cx="4.5" cy="35.5" r="1" fill="#475569"/><circle cx="35.5" cy="35.5" r="1" fill="#475569"/>', 'b2Fan');
  }
  function heatsinkSvg() {
    let fins = '';
    for (let i = 0; i < 9; i++) fins += '<rect x="' + (4 + i * 4) + '" y="4" width="2.2" height="40" rx=".6" fill="url(#b2Fin)"/>';
    return svg('0 0 42 54',
      '<defs><linearGradient id="b2Fin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#CBD5E1"/><stop offset=".55" stop-color="#64748B"/><stop offset="1" stop-color="#F59E0B"/></linearGradient>' +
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
  const MAX_WAVES = 8;
  const PSU_BASE = 240, PSU_CAP0 = 950, PSU_UP = 250, PSU_UP_COST = 60;
  const TEMP_IDLE = 42, TEMP_LIMIT = 85;
  const RME_CD = 12, RME_FLUSH = 22, RME_OC = 4;
  const DECOY_CAP = 40, OVERLOAD_CAP = 25;
  const ENEMY_CAP = 160, SHOT_CAP = 220, FX_CAP = 180;
  const STEP = 1 / 30;

  // dmg, cd (s), watts, heat per shot, unlock wave
  const STATS = {
    spike:     { dmg: 7,  cd: 0.8,  w: 35, heat: 0.10, wave: 1, kind: 'spike' },
    pulse:     { dmg: 12, cd: 0.55, w: 45, heat: 0.13, wave: 1, kind: 'pulse' },
    longbow:   { dmg: 40, cd: 1.5,  w: 55, heat: 0.36, wave: 1, kind: 'snipe' },
    barricade: { dmg: 16, cd: 1.5,  w: 50, heat: 0.30, wave: 2, kind: 'shock' },
    coredump:  { dmg: 32, cd: 1.3,  w: 65, heat: 0.34, wave: 4, kind: 'dump' },
    flak:      { dmg: 30, cd: 1.7,  w: 70, heat: 0.42, wave: 6, kind: 'flak' },
    bastion:   { dmg: 34, cd: 1.2,  w: 85, heat: 0.45, wave: 7, kind: 'siege' },
    crane:     { dmg: 20, cd: 0.7,  w: 40, heat: 0.16, wave: 2, kind: 'pulse', fire: 3.0 },
    beacon:    { dmg: 24, cd: 0.7,  w: 50, heat: 0.16, wave: 4, kind: 'pulse', fire: 3.0 },
    breaker:   { dmg: 34, cd: 0.8,  w: 50, heat: 0.2, wave: 6, kind: 'pulse', fire: 3.2 },
    nexus:     { dmg: 60, cd: 0.8,  w: 80, heat: 0.3, wave: 7, kind: 'pulse' },
    daemon:    { dmg: 11, cd: 0.9,  w: 45, heat: 0.18, wave: 2, kind: 'daemon' },
    mirror:    { dmg: 20, cd: 0.7,  w: 50, heat: 0.16, wave: 4, kind: 'mirror', fire: 3.0 },
    arc:       { dmg: 34, cd: 1.0,  w: 65, heat: 0.30, wave: 6, kind: 'arc' },
    forkbomb:  { dmg: 50, cd: 1.2,  w: 85, heat: 0.45, wave: 7, kind: 'fork' },
  };
  const ROLES = {
    spike: 'Slows 30% for 1.2s and chips damage',
    pulse: 'Reliable mid-range pulse laser',
    longbow: 'Long-range sniper beam on the leading threat',
    barricade: 'Close shock pulse; knocks back and slows',
    coredump: 'Fires a piercing bolt when nearby traps trigger',
    flak: 'Long-range splash shells on clusters',
    bastion: 'Twin siege guns; +10% dmg per module ahead',
    crane: '1 free move per wave; +8% rate to neighbors',
    beacon: 'Neighbors +18% rate, -15% heat; +2 Core HP/wave',
    breaker: 'Bays cost 20; +15 credits per cleared wave',
    nexus: '3.5-tile aura: +25% rate and shared cooling',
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
  const unlockWave = (u) => STATS[u.id].wave;
  const progWave = () => S.phase === 'prep' ? Math.min(MAX_WAVES, S.wave + 1) : S.wave;
  const isLockedUnit = (u) => !unlockAll() && progWave() < unlockWave(u);

  function freshState(cls, seed, sim) {
    return {
      cls: CLASSES[cls] ? cls : activeClass(), coins: 260, core: 20, coreMax: 20,
      locked: new Set(LOCKED0.map((p) => key(p[0], p[1]))), placed: {}, mods: {}, sel: null, inspect: null, psuOpen: false,
      craneFrom: null, movesUsed: 0, msg: '', tag: null, msgT: 0, port: null, cleared: new Set(), lastPlaced: null,
      temp: TEMP_IDLE, psu: PSU_BASE, psuCap: PSU_CAP0, rmeCd: 0, oc: 0, rmeUsed: 0,
      wave: 0, phase: 'prep', speed: 1, t: 0, wt: 0, queue: [], enemies: [], shots: [], decoys: [], fx: [],
      overload: 0, nid: 1, rand: rng(seed == null ? (Date.now() & 0x7fffffff) : seed), sim: !!sim, simAll: false,
      crew: crew(), shield: 0, kills: 0, shotsFired: 0, spawned: {}, maxTemp: TEMP_IDLE, maxPsu: PSU_BASE,
      throttleTicks: 0, maxDecoys: 0, placedTotal: 0, errors: [], dirty: true, everPlaced: false, leakFlash: 0, maxWaves: MAX_WAVES,
    };
  }
  function say(msg, tag, tone, dur) { S.msg = msg; S.tag = tag ? { t: tag, tone: tone || 'warn' } : null; S.msgT = dur || 2.6; }
  function clearMsg() { S.msg = ''; S.tag = null; S.msgT = 0; }

  const modList = () => Object.keys(S.mods).map((k) => S.mods[k]);
  const countOf = (id) => { let n = 0; for (const k in S.mods) if (S.mods[k].id === id) n++; return n; };
  const bayCost = () => countOf('breaker') ? 20 : 40;
  const movesAvail = () => (countOf('crane') ? 1 : 0) + S.crew.freeMovesPerWave - S.movesUsed;
  function canBuild(k) {
    if (typeof k !== 'string') return false;
    const p = k.split(','); const r = +p[0], c = +p[1];
    if (!(r >= 0 && r < N && c >= 0 && c < N) || key(r, c) !== k) return false;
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
        if (a.id === 'crane' && adj) b.rate += 0.08 * tb * syn;
        if (a.id === 'beacon' && adj) { b.rate += 0.18 * tb * syn; b.heatMul *= 0.85; }
        if (a.id === 'nexus' && Math.hypot(dr, dc) <= 3.5) { b.rate += 0.25 * tb * syn; b.heatMul *= 0.8; a.links.push(b); }
        if (a.id === 'bastion' && b.r < a.r) a.dmgMul += 0.10 * syn;
        if (a.id === 'arc' && b.id === 'mirror' && adj) a.jumps = 4;
        if (a.id === 'mirror' && dr + dc === 1) a.links.push(b);
      }
    }
    if (S.cls === 'sysadmin') for (const m of ms) m.dmgMul += 0.2;
    for (const m of ms) { m.rate = Math.min(m.rate, 2.5); m.heatMul = Math.max(0.4, m.heatMul); m.dmgMul = Math.min(m.dmgMul, 4); }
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
    recompute(); return true;
  }
  function upgradeModule(k) {
    const m = S.mods[k]; if (!m || m.tier >= MAX_TIER) return false;
    const c = upCost(m); if (S.coins < c) return false;
    S.coins -= c; m.spent += c; m.tier++; recompute(); return true;
  }
  function sellModule(k) {
    const m = S.mods[k]; if (!m) return false;
    S.coins += sellVal(m); delete S.mods[k]; delete S.placed[k];
    if (S.inspect === k) S.inspect = null;
    if (S.lastPlaced === k) S.lastPlaced = null;
    recompute(); return true;
  }
  function moveModule(from, to) {
    const m = S.mods[from];
    if (!m || movesAvail() <= 0 || !canBuild(to)) return false;
    const [r, c] = to.split(',').map(Number);
    delete S.mods[from]; delete S.placed[from];
    m.k = to; m.r = r; m.c = c; m.x = c + 0.5; m.y = r + 0.5;
    if (m.spawn) { m.spawn = nearestLane(m.x, m.y); m.anchors = null; }
    S.mods[to] = m; S.placed[to] = m.id; S.movesUsed++; S.lastPlaced = to;
    recompute(); return true;
  }
  function unbolt(k) {
    if (!S.locked.has(k)) return false;
    const c = bayCost(); if (S.coins < c) return false;
    S.coins -= c; S.locked.delete(k); S.cleared.add(k); return true;
  }
  function upgradePsu() {
    if (S.coins < PSU_UP_COST || S.psuCap >= 3200) return false;
    S.coins -= PSU_UP_COST; S.psuCap += PSU_UP; return true;
  }
  function useRme() {
    if (S.rmeCd > 0 || S.phase === 'won' || S.phase === 'lost') return false;
    S.temp = Math.max(TEMP_IDLE - 12, S.temp - RME_FLUSH);
    S.oc = RME_OC; S.rmeCd = RME_CD; S.rmeUsed++;
    for (const m of modList()) m.jam = 0;
    addFx({ t: 'ring', x: CORE[1] + 0.5, y: CORE[0] + 0.5, r: 6, col: '#67E8F9', life: 0.6 });
    return true;
  }

  function buildQueue(w) {
    const q = [];
    (WAVES[w - 1] || []).forEach((g) => {
      for (let i = 0; i < g[1]; i++) q.push({ type: g[0], at: g[3] + i * g[2] + S.rand() * 0.4 });
    });
    q.sort((a, b) => a.at - b.at);
    return q;
  }
  function wavePorts(w) {
    const s = new Set(); (WAVES[w - 1] || []).forEach((g) => s.add(g[0] === 'boss' ? '443' : g[0])); return s;
  }
  function startWave() {
    if (S.phase !== 'prep' || S.wave >= S.maxWaves) return false;
    S.wave++; S.phase = 'wave'; S.wt = 0; S.queue = buildQueue(S.wave);
    S.crew = crew(); S.shield = (S.wave === 4 || S.wave === 8) ? S.crew.surgeShieldHits : 0;
    S.movesUsed = 0; recompute();
    return true;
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
    const hp = type === 'boss' ? (S.wave >= 8 ? 2000 : 850) : T.hp * waveHp(S.wave);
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
    e.hp -= amt; e.hit = 0.08;
    if (e.hp <= 0) {
      e.dead = true; S.kills++;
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
    let c = 1;
    if (S.psu > S.psuCap) c *= 0.85;
    if (S.temp >= TEMP_LIMIT) c *= 0.8;
    if (S.oc > 0) c *= 1.15;
    return c;
  }

  function fireModule(m, dt, clk) {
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
        const md = src ? tierStats(src.id, src.tier).dmg * src.dmgMul * 0.7 * (1 + 0.2 * (m.tier - 1)) : dmg * 0.7;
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
    // passive cooling
    const excess = S.temp - TEMP_IDLE;
    const cool = excess > 0 ? (0.08 + excess * 0.062) * (1 + 0.15 * countOf('nexus')) * (S.oc > 0 ? 1.6 : 1) : excess * 0.5;
    S.temp = clamp(S.temp - cool * dt, 25, 120);
    for (const f of S.fx) f.age += dt;
    if (S.fx.length) S.fx = S.fx.filter((f) => f.age < f.life);
    if (S.phase !== 'wave') return;
    S.wt += dt;
    while (S.queue.length && S.queue[0].at <= S.wt) spawnEnemy(S.queue.shift().type);

    for (const e of S.enemies) {
      if (e.dead) continue;
      e.hit = Math.max(0, e.hit - dt);
      if (e.slowT > 0) { e.slowT -= dt; if (e.slowT <= 0) { e.slow = 0; e.slowT = 0; } }
      if (e.stun > 0) e.stun -= dt;
      else e.d += e.spd * (1 - e.slow) * dt;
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
        S.core = Math.max(0, S.core - THREATS[e.type].leak); S.leakFlash = 0.3;
        addFx({ t: 'ring', x: CORE[1] + 0.5, y: CORE[0] + 0.5, r: 0.9, col: '#FB7185', life: 0.3 });
      }
    }
    if (S.core <= 0) { S.core = 0; S.phase = 'lost'; S.enemies = []; S.queue = []; S.shots = []; S.decoys = []; return; }

    const clk = clockMult();
    if (S.temp >= TEMP_LIMIT) S.throttleTicks++;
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
  function openBeta2(cls) {
    if (!ov) { ov = document.createElement('div'); ov.id = 'b2Overlay'; document.body.appendChild(ov); bindOverlay(ov); }
    S = freshState(cls);
    ov.hidden = false;
    document.documentElement.classList.add('b2Open');
    render();
    startLoop();
  }
  function closeBeta2() {
    if (raf) cancelAnimationFrame(raf); raf = 0;
    if (ov) ov.hidden = true; document.documentElement.classList.remove('b2Open'); S = null;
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
      const nu = KITS[S.cls].find((u) => unlockWave(u) === S.wave + 1 && !unlockAll());
      say('Wave ' + S.wave + ' cleared · +' + S.lastBonus + ' cr' + (nu ? ' · ' + nu.name.toUpperCase() + ' unlocked' : ''), 'CLEARED', 'ok', 3.5);
    } else { S.inspect = null; S.psuOpen = false; S.sel = null; clearMsg(); }
    render();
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
      '<button type="button" class="b2Home" data-b2="home" aria-label="Home">' + I.home + '<span>HOME</span></button>' +
      '<button type="button" class="b2Class cls-' + S.cls + '" data-b2="cycle" style="--cc:' + cls.col + '" title="Tap to switch class"><small>NODE-' + cls.node + ' · ' + cls.prime + '</small><b>' + esc(cls.name) + '</b><i>' + I.cycle + '</i></button>' +
      stat('b2Coins', 'CREDITS', S.coins, 'coin') +
      stat('b2Core', 'CORE HP', S.core + '/' + S.coreMax, 'core') +
      stat('b2Temp', 'THERMAL', Math.round(S.temp) + '°C', 'therm') +
      stat('b2Psu', 'PSU', S.psu + 'W', 'psu') +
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
        (p.daily ? '<span class="b2Quest">DAILY QUEST</span>' : '<span class="b2PortIdx">' + shapeIco(p.id) + '<span class="b2PortTag">LINK ' + (PORTS.indexOf(p) + 1) + '</span></span>') +
        '<span class="b2JackWrap">' + portSvg(p.jack) + '<i class="b2Led"></i></span>' +
        '<span class="b2PortLbl">PORT ' + p.id + '<br><b>' + (p.daily ? 'DAILY' : p.name) + '</b></span>' +
        '</button>').join('') + '</div></div>';
  }

  function leftRail() {
    let segs = '';
    for (let i = 9; i >= 0; i--) segs += '<i></i>';
    return '<aside class="b2Rail left">' +
      '<div class="b2Mod"><span class="b2ML">CLOCK</span>' + scopeSvg + '<b class="b2MV g" id="b2Clock">2.40</b><small class="b2MU" id="b2ClockU">GHz</small></div>' +
      '<button type="button" class="b2Mod grow b2PsuMod' + (S.psuOpen ? ' on' : '') + '" data-b2="psu" aria-label="PSU upgrade"><span class="b2ML">PSU LOAD</span><div class="b2PsuBar" id="b2PsuBar">' + segs + '</div><div class="b2Grp"><b class="b2MV g" id="b2PsuV">' + S.psu + '</b><small class="b2MU" id="b2PsuC">/ ' + S.psuCap + 'W</small>' +
      '<div class="b2Breaker"><i></i><span>BRKR</span></div><div class="b2Rail2"><small>TAP +250W</small><b>' + PSU_UP_COST + ' cr</b></div></div></button>' +
      '<button type="button" class="b2Mod b2Rme" data-b2="rme" id="b2Rme"><span class="b2ML">RME</span><span class="b2ML">COOL</span><span class="b2RmeRing" id="b2RmeRing">' + I.wrench + '</span><b class="b2RmeSt" id="b2RmeSt">READY</b></button>' +
      '</aside>';
  }
  function rightRail() {
    return '<aside class="b2Rail right">' +
      '<div class="b2Mod"><span class="b2ML">HEATSINK</span>' + heatsinkSvg() + '<small class="b2MU">AL-FIN</small></div>' +
      '<div class="b2Mod grow"><span class="b2ML">COOLING</span><div class="b2Fans">' + fanSvg(0) + fanSvg(1) + fanSvg(2) + '</div><small class="b2MU c" id="b2Rpm">2.0K RPM</small></div>' +
      '<div class="b2Mod" id="b2TempMod"><span class="b2ML">TEMP</span><b class="b2MV a" id="b2TempV">' + Math.round(S.temp) + '°C</b><div class="b2Gauge"><i id="b2Gauge" style="width:' + S.temp + '%"></i><em style="left:85%"></em></div><small class="b2MU">/ 85°C</small></div>' +
      '</aside>';
  }

  function waveBar() {
    return '<div class="b2Ctrl" id="b2Ctrl">' +
      '<button type="button" class="b2Go" data-b2="wave" id="b2Go"><b id="b2GoT"></b><small id="b2GoS"></small></button>' +
      '<button type="button" class="b2Spd' + (S.speed === 2 ? ' on' : '') + '" data-b2="speed" id="b2Spd" aria-label="Game speed"><small>SPEED</small><b>' + S.speed + 'X</b></button>' +
      '</div>';
  }
  function fmt(n) { return n >= 10 ? Math.round(n) : (Math.round(n * 10) / 10); }
  function console_() {
    const m = S.inspect && S.mods[S.inspect];
    if (m) {
      const u = unitById(m.id), a = tierStats(m.id, m.tier), maxed = m.tier >= MAX_TIER, b = maxed ? a : tierStats(m.id, m.tier + 1);
      const cost = maxed ? 0 : upCost(m);
      const row = (l, x, y) => '<div class="b2InsRow"><small>' + l + '</small><span>' + x + (maxed ? '' : ' <em>→ ' + y + '</em>') + '</span></div>';
      const canMove = movesAvail() > 0;
      return '<div class="b2Rack b2Ins" id="b2Ins" style="--uc:' + unitCol(u) + '">' +
        '<div class="b2RackHead"><span class="b2InsName">' + esc(u.short) + '</span><span id="b2Tier">' + (maxed ? 'T' + m.tier + ' MAX' : 'T' + m.tier + ' → T' + (m.tier + 1)) + '</span></div>' +
        '<div class="b2InsGrid">' + row('DMG', fmt(a.dmg), fmt(b.dmg)) + row('RATE', fmt(1 / a.cd) + '/s', fmt(1 / b.cd) + '/s') +
        row('RANGE', fmt(a.range), fmt(b.range)) + row('POWER', a.w + 'W', b.w + 'W') + '</div>' +
        '<div class="b2InsBtns">' +
        '<button type="button" class="b2Act up" data-b2="upgrade" id="b2Up"' + (maxed ? ' disabled' : '') + '><b>UPGRADE</b><small>' + (maxed ? 'MAX TIER' : cost + ' cr') + '</small></button>' +
        (countOf('crane') || S.crew.freeMovesPerWave ? '<button type="button" class="b2Act mv" data-b2="move" id="b2Move"' + (canMove ? '' : ' disabled') + '><b>MOVE</b><small>' + (canMove ? 'FREE' : 'USED') + '</small></button>' : '') +
        '<button type="button" class="b2Act sell" data-b2="sell" id="b2Sell"><b>SELL</b><small>+' + sellVal(m) + ' cr</small></button>' +
        '</div></div>';
    }
    if (S.psuOpen) {
      return '<div class="b2Rack b2Ins" id="b2Ins" style="--uc:#22E58B">' +
        '<div class="b2RackHead"><span class="b2InsName">POWER SUPPLY</span><span>' + S.psu + ' / ' + S.psuCap + 'W</span></div>' +
        '<div class="b2InsNote">Over capacity cuts fire rate 15%. Each upgrade adds +250W.</div>' +
        '<div class="b2InsGrid"><div class="b2InsRow"><small>CAPACITY</small><span>' + S.psuCap + 'W <em>→ ' + (S.psuCap + PSU_UP) + 'W</em></span></div></div>' +
        '<div class="b2InsBtns"><button type="button" class="b2Act up" data-b2="psuup" id="b2PsuUp"><b>UPGRADE PSU</b><small>' + PSU_UP_COST + ' cr</small></button>' +
        '<button type="button" class="b2Act" data-b2="psu"><b>CLOSE</b><small>BACK</small></button></div></div>';
    }
    const w = S.phase === 'wave' ? S.wave : Math.min(MAX_WAVES, S.wave + 1);
    const counts = {};
    (WAVES[w - 1] || []).forEach((g) => { counts[g[0]] = (counts[g[0]] || 0) + g[1]; });
    const list = ['22', '53', '80', '443'].map((id) => '<div class="b2Thr' + (counts[id] ? '' : ' off') + '" data-thr="' + id + '">' + shapeIco(id) +
      '<span>' + THREATS[id].name.toUpperCase() + '</span><b id="b2Thr' + id + '">' + (counts[id] || 0) + '</b></div>').join('');
    const boss = counts.boss ? '<span class="b2BossTag">BOSS SURGE · 443</span>' : '<span>' + (S.cls === 'netmage' ? '<i id="b2DecoyN">DECOYS 0</i>' : 'KILLS <i id="b2Kills">' + S.kills + '</i>') + '</span>';
    return '<div class="b2Rack b2Intel">' +
      '<div class="b2RackHead"><span>' + (S.phase === 'wave' ? 'INCOMING' : 'NEXT') + ' · WAVE ' + w + '</span>' + boss + '</div>' +
      '<div class="b2ThrList">' + list + '</div>' +
      '<div class="b2Prog">' + Array.from({ length: MAX_WAVES }, (_, i) => '<i class="' + (i < S.wave - (S.phase === 'wave' ? 1 : 0) ? 'done' : i === S.wave - 1 && S.phase === 'wave' ? 'now' : '') + (i === 3 || i === 7 ? ' boss' : '') + '"></i>').join('') + '</div>' +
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
        inner = '<span class="b2Slot ' + ((r + c) % 3 === 0 ? 'dimm' : 'pcie') + '"></span>';
      }
      const p = S.placed[k];
      if (p) {
        const u = unitById(p); const m = S.mods[k];
        inner = '<span class="b2UnitIco" style="color:' + unitCol(u) + '">' + chipSvg(u) + '</span><span class="b2LockPip" title="Locked in position">' + I.bolt + '</span><i class="b2ULed"></i>' +
          (m.tier > 1 ? '<span class="b2TierPip">' + m.tier + '</span>' : '');
        kind += ' filled' + (S.inspect === k ? ' focus' : '');
      }
      if (S.cleared.has(k)) kind += ' cleared';
      h += '<div class="b2Tile ' + kind + (S.craneFrom === k ? ' craneSrc' : '') + '" data-r="' + r + '" data-c="' + c + '" data-k="' + k + '">' + inner + '</div>';
    }
    h += '<svg class="b2Range" id="b2Range" aria-hidden="true"></svg></div>' +
      '<div class="b2CoreBar" id="b2CoreBar"><span class="b2CoreTag">CPU CORE SOCKET</span><span class="b2CoreHp"><i id="b2CoreFill" style="width:' + (S.core / S.coreMax * 100) + '%"></i></span><span class="b2CoreN" id="b2CoreN">' + S.core + '/' + S.coreMax + '</span></div>' +
      '</div>';
    return h + waveBar() + console_() + '</div>';
  }

  function unitLine(u) {
    return '<b>' + esc(u.name.toUpperCase()) + '</b> · R ' + esc(u.rl) + ' · ' + esc(ROLES[u.id]);
  }
  function hint() {
    if (S.wave === 0 && S.phase === 'prep') {
      if (!Object.keys(S.mods).length) return 'STEP 1/3 · Tap or drag a module below onto any open PCB socket.';
      return 'STEP 2/3 · Tap START WAVE to defend the CPU Core from incoming port traffic.';
    }
    if (S.wave === 1 && S.phase === 'wave') return 'STEP 3/3 · Watch TEMP & PSU rails. Tap RME to flush heat and boost cooling.';
    return '';
  }
  function statusData() {
    const selU = S.sel ? unitById(S.sel) : null;
    const ins = S.inspect && S.mods[S.inspect];
    let tag = { t: 'BALANCED', tone: 'ok' }, tip;
    const h = hint();
    if (S.msg) { tip = esc(S.msg); if (S.tag) tag = S.tag; }
    else if (S.craneFrom) { tag = { t: 'HOT-SWAP', tone: 'info' }; tip = '<b>HOT-SWAP CRANE</b> · Tap an open socket to relocate'; }
    else if (S.temp >= TEMP_LIMIT) { tag = { t: 'THERMAL THROTTLE', tone: 'bad' }; tip = 'Fire rate -20%. Tap <b>RME</b> to flush coolant.'; }
    else if (S.psu > S.psuCap) { tag = { t: 'PSU LOAD', tone: 'warn flash' }; tip = 'Over capacity: fire rate -15%. Tap the <b>PSU</b> rail to upgrade.'; }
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
        (lk ? '<span class="b2LvLock">' + I.lock + 'WAVE ' + unlockWave(u) + '</span>' : '<span class="b2UMeta"><span class="b2Cost">' + I.coin + u.cost + '</span><span class="b2R">R' + esc(u.rl) + '</span></span>') + '</span>' +
        (u.cap && !lk ? '<span class="b2CapTag">CAP</span>' : '') +
        '</button>';
    };
    return '<div class="b2Tray" id="b2Tray">' +
      '<div class="b2RowLbl"><span>UNIVERSAL BASICS</span><span id="b2Lv">LV ' + lv + ' · ' + xp.xp + '/' + xp.need + ' XP</span></div>' +
      '<div class="b2Row">' + BASICS.map(btn).join('') + '</div>' +
      '<div class="b2RowLbl"><span style="color:' + cls.col + '">' + esc(cls.name.toUpperCase()) + ' · SPECIALS + CAPSTONE</span><button type="button" id="b2Wave" data-b2="all">' + (unlockAll() ? 'TEST · ALL UNLOCKED' : 'BREAK MODE') + '</button></div>' +
      '<div class="b2Row four">' + KITS[S.cls].map(btn).join('') + '</div></div>';
  }

  function endCard() {
    if (S.phase !== 'won' && S.phase !== 'lost') return '';
    const won = S.phase === 'won';
    return '<div class="b2End ' + (won ? 'won' : 'lost') + '" id="b2End"><div class="b2EndCard">' +
      '<small>' + (won ? 'DAILY PORT 443 BOSS SURGE CLEARED' : 'CPU CORE HP 0 · WAVE ' + S.wave + '/' + MAX_WAVES) + '</small>' +
      '<h2>' + (won ? 'VICTORY' : 'CORE OFFLINE') + '</h2>' +
      '<div class="b2EndStats"><div><small>WAVE</small><b>' + S.wave + '/' + MAX_WAVES + '</b></div><div><small>KILLS</small><b>' + S.kills + '</b></div><div><small>CORE</small><b>' + S.core + '/' + S.coreMax + '</b></div><div><small>PEAK</small><b>' + Math.round(S.maxTemp) + '°C</b></div></div>' +
      '<div class="b2EndBtns"><button type="button" class="b2Go" data-b2="again"><b>PLAY AGAIN</b></button><button type="button" class="b2Spd" data-b2="home"><b>HOME</b></button></div>' +
      '</div></div>';
  }

  let live = {};
  function render() {
    if (!S || !ov || S.sim) return;
    ov.style.setProperty('--t', (-(performance.now() / 1000)).toFixed(2) + 's');
    ov.innerHTML = hud() +
      '<div class="b2Chassis">' + patch() + '<svg class="b2Manifold" id="b2Manifold" aria-hidden="true"></svg>' +
      '<div class="b2Bay">' + leftRail() + board() + rightRail() + '</div></div>' +
      status() + tray() + endCard();
    if (!cv) { cv = document.createElement('canvas'); cv.id = 'b2Fx'; cv.className = 'b2Fx'; cv.setAttribute('aria-hidden', 'true'); cx2 = cv.getContext('2d'); }
    document.getElementById('b2Board').appendChild(cv);
    live = {};
    sizeCanvas();
    drawManifold();
    drawRange();
    syncLive();
    drawCombat();
  }
  function sizeCanvas() {
    const bd = document.getElementById('b2Board'); if (!bd || !cv) return;
    const w = bd.getBoundingClientRect().width; if (!w) return;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    cvSize = w; const px = Math.round(w * dpr);
    if (cv.width !== px) { cv.width = px; cv.height = px; }
  }

  function setT(id, v) { if (live[id] === v) return; live[id] = v; const e = document.getElementById(id); if (e) e.textContent = v; }
  function setB(id, v) { if (live[id] === v) return; live[id] = v; const e = document.getElementById(id); if (e) e.lastElementChild.textContent = v; }
  function syncLive() {
    if (!S || !ov || !document.getElementById('b2Go')) return;
    const tC = Math.round(S.temp);
    setB('b2Coins', String(S.coins)); setB('b2Core', S.core + '/' + S.coreMax); setB('b2Temp', tC + '°C'); setB('b2Psu', S.psu + 'W');
    setT('b2CoreN', S.core + '/' + S.coreMax);
    const cf = document.getElementById('b2CoreFill'); cf.style.width = (S.core / S.coreMax * 100) + '%';
    document.getElementById('b2CoreBar').classList.toggle('hit', S.leakFlash > 0);
    const clk = clockMult();
    setT('b2Clock', (2.4 * clk).toFixed(2));
    setT('b2ClockU', S.oc > 0 ? 'OVERCLK' : clk < 1 ? 'THROTTLE' : 'GHz');
    setT('b2PsuV', String(S.psu)); setT('b2PsuC', '/ ' + S.psuCap + 'W');
    const over = S.psu > S.psuCap;
    const segs = document.getElementById('b2PsuBar').children; const on = Math.ceil(S.psu / S.psuCap * 10);
    for (let i = 0; i < 10; i++) { const idx = 9 - i; segs[i].className = idx < on ? (over || idx > 7 ? 'hot' : 'on') : ''; }
    document.getElementById('b2PsuV').className = 'b2MV ' + (over ? 'a' : 'g');
    ov.querySelector('.b2PsuMod').classList.toggle('over', over);
    setT('b2TempV', tC + '°C');
    document.getElementById('b2Gauge').style.width = clamp(S.temp, 0, 100) + '%';
    document.getElementById('b2TempMod').classList.toggle('hot', S.temp >= TEMP_LIMIT);
    const heatF = clamp((S.temp - TEMP_IDLE) / 50, 0, 1);
    setT('b2Rpm', (2 + heatF * 5 + (S.oc > 0 ? 1 : 0)).toFixed(1) + 'K RPM');
    const rate = Math.round((0.6 + heatF * 2.4 + (S.oc > 0 ? 0.8 : 0)) * 5) / 5;
    if (live.fan !== rate) {
      live.fan = rate;
      ov.querySelectorAll('.b2Blades').forEach((b) => { if (b.getAnimations) b.getAnimations().forEach((a) => { if (a.updatePlaybackRate) a.updatePlaybackRate(rate); else a.playbackRate = rate; }); });
    }
    const rme = document.getElementById('b2Rme');
    rme.classList.toggle('busy', S.oc > 0); rme.classList.toggle('cool', S.rmeCd > 0 && S.oc <= 0);
    rme.classList.toggle('urge', S.rmeCd <= 0 && (S.temp >= 75 || modList().some((m) => m.jam > 0)));
    setT('b2RmeSt', S.oc > 0 ? 'BOOST' : S.rmeCd > 0 ? Math.ceil(S.rmeCd) + 's' : 'READY');
    document.getElementById('b2RmeRing').style.setProperty('--p', (S.rmeCd > 0 ? (1 - S.rmeCd / RME_CD) * 360 : 360).toFixed(0) + 'deg');

    const go = document.getElementById('b2Go');
    if (S.phase === 'wave') { setT('b2GoT', 'WAVE ' + S.wave + '/' + MAX_WAVES); setT('b2GoS', remaining() + ' LEFT'); go.disabled = true; go.classList.add('live'); }
    else if (S.phase === 'prep') { setT('b2GoT', S.wave === 0 ? 'START WAVE' : 'NEXT WAVE'); setT('b2GoS', 'WAVE ' + (S.wave + 1) + '/' + MAX_WAVES); go.disabled = false; go.classList.remove('live'); go.classList.toggle('urge', S.wave === 0 && Object.keys(S.mods).length > 0); }
    else { setT('b2GoT', S.phase === 'won' ? 'VICTORY' : 'OFFLINE'); setT('b2GoS', ''); go.disabled = true; }

    const act = activePorts(), next = S.phase === 'prep' ? wavePorts(S.wave + 1) : new Set();
    const pk = [...act].join() + '|' + [...next].join();
    if (live.ports !== pk) {
      live.ports = pk;
      PORTS.forEach((p, i) => {
        const e = ov.querySelector('.b2Port[data-port="' + p.id + '"]');
        e.classList.toggle('atk', act.has(p.id)); e.classList.toggle('next', next.has(p.id));
        e.classList.toggle('idle', S.phase === 'wave' && !act.has(p.id));
        const tg = e.querySelector('.b2PortTag'); if (tg) tg.textContent = act.has(p.id) ? 'ATTACK' : next.has(p.id) ? 'INBOUND' : 'LINK ' + (i + 1);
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
      if (up && m && m.tier < MAX_TIER) up.classList.toggle('poor', S.coins < upCost(m));
      const pu = document.getElementById('b2PsuUp'); if (pu) pu.classList.toggle('poor', S.coins < PSU_UP_COST);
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
      if (m.jam > 0) { c.strokeStyle = '#FB7185'; c.lineWidth = 1.6 * u; c.strokeRect(X(m.c) + 2 * u, X(m.r) + 2 * u, s - 4 * u, s - 4 * u); }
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
    if (isLockedUnit(u)) { say(u.name.toUpperCase() + ' unlocks at WAVE ' + unlockWave(u), 'LOCKED'); render(); return false; }
    if (u.cap && countOf(id)) { say('Only one ' + u.name.toUpperCase() + ' per run', 'LIMIT'); render(); return false; }
    if (!canBuild(k)) { say(pathSet.has(k) ? 'Data bus lane · modules need a free socket' : S.locked.has(k) ? 'Sealed bay · tap it to unbolt first' : 'Socket occupied', 'BLOCKED'); render(); return false; }
    if (S.coins < u.cost) { say('Need ' + u.cost + ' credits for ' + u.name.toUpperCase(), 'LOW CREDIT'); render(); return false; }
    addModule(id, k); clearMsg(); S.craneFrom = null; S.port = null; S.inspect = null; S.psuOpen = false; S.sel = null;
    if (S.psu > S.psuCap) say('PSU over capacity. Tap the PSU rail to add +250W.', 'PSU LOAD', 'warn flash');
    render(); return true;
  }
  function onTile(k) {
    if (ended()) return;
    S.port = null; S.psuOpen = false;
    if (S.craneFrom) {
      if (k === S.craneFrom) { S.craneFrom = null; render(); return; }
      if (!moveModule(S.craneFrom, k)) { say('Pick an open, empty socket', 'BLOCKED'); render(); return; }
      S.craneFrom = null; S.inspect = null; say('Module relocated and bolted into its new socket', 'HOT-SWAP', 'ok'); render(); return;
    }
    if (S.locked.has(k)) {
      const c = bayCost();
      if (!unbolt(k)) { say('Need ' + c + ' credits to unbolt this bay', 'LOW CREDIT'); render(); return; }
      S.inspect = null; say('BAY ' + k.replace(',', '-') + ' unbolted · gold PCIe socket ready', 'UNBOLTED', 'ok'); render();
      const t = tileEl(k); if (t) t.classList.add('justOpen'); return;
    }
    if (S.placed[k]) {
      if (S.sel === 'crane' && countOf('crane') && movesAvail() > 0) { S.craneFrom = k; S.sel = null; S.inspect = null; clearMsg(); render(); return; }
      S.inspect = S.inspect === k ? null : k; S.sel = null; clearMsg(); render(); return;
    }
    if (S.sel) { place(S.sel, k); return; }
    if (S.inspect) { S.inspect = null; clearMsg(); render(); return; }
    if (k === CORE_K) say('CPU CORE SOCKET · ' + S.core + '/' + S.coreMax + ' HP · all ingress lanes terminate here', 'CORE', 'ok');
    else if (pathSet.has(k)) { const p = laneOf[k]; say('DATA BUS · PORT ' + p.id + ' ' + p.name + ' lane · no sockets here', p.daily ? 'PORT 443 DAILY' : 'BUS', p.daily ? 'warn' : 'info'); }
    else say((S.cleared.has(k) ? 'GOLD PCIe' : 'PCIe') + ' SOCKET ' + k.replace(',', '-') + ' · open · select a module to seat', 'OPEN', 'ok');
    render();
  }

  function bindOverlay(o) {
    let drag = null;
    o.addEventListener('click', (ev) => {
      if (!S) return;
      const b = ev.target.closest('[data-b2]');
      if (b) {
        const a = b.dataset.b2;
        if (a === 'home') { closeBeta2(); return; }
        if (a === 'again') { openBeta2(S.cls); return; }
        if (ended()) return;
        if (a === 'cycle') {
          if (S.wave > 0) { say('Class is locked for this run. Finish or go HOME to switch.', 'LOCKED'); render(); return; }
          const order = ['firewall_brute', 'sysadmin', 'netmage']; const sp = S.speed;
          S = freshState(order[(order.indexOf(S.cls) + 1) % 3]); S.speed = sp; render();
        } else if (a === 'wave') {
          if (startWave()) {
            S.port = null; clearMsg();
            if (S.wave === 4 || S.wave === 8) say('Boss Surge inbound on PORT 443. Focus fire on the gold lane.', 'BOSS SURGE', 'warn', 3.5);
            render();
          }
        } else if (a === 'speed') {
          S.speed = S.speed === 1 ? 2 : 1;
          b.classList.toggle('on', S.speed === 2); b.querySelector('b').textContent = S.speed + 'X';
        } else if (a === 'rme') {
          if (useRme()) say('Coolant flush -22°C · +15% overclock for 4s · jams cleared', 'RME FLUSH', 'info');
          else say('RME recharging · ' + Math.ceil(S.rmeCd) + 's left', 'COOLDOWN');
          syncLive();
        } else if (a === 'psu') {
          S.psuOpen = !S.psuOpen; S.inspect = null; S.sel = null; S.craneFrom = null; clearMsg(); render();
        } else if (a === 'psuup') {
          if (upgradePsu()) say('PSU capacity raised to ' + S.psuCap + 'W', 'PSU UP', 'ok');
          else say(S.psuCap >= 3200 ? 'PSU at maximum capacity' : 'Need ' + PSU_UP_COST + ' credits to upgrade the PSU', 'LOW CREDIT');
          render();
        } else if (a === 'upgrade') {
          const m = S.mods[S.inspect];
          if (m) { if (upgradeModule(m.k)) say(unitById(m.id).name.toUpperCase() + ' upgraded to T' + m.tier, 'UPGRADED', 'ok'); else say('Need ' + upCost(m) + ' credits to upgrade', 'LOW CREDIT'); }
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
          say(unlockAll() ? 'Beta test unlock: all 7 modules available' : 'Modules unlock as waves progress', 'TEST', 'info');
          render();
        }
        return;
      }
      if (ended()) return;
      const pt = ev.target.closest('[data-port]');
      if (pt) {
        const p = PORTS.find((x) => x.id === pt.dataset.port);
        S.port = p.id; S.sel = null; S.craneFrom = null; S.inspect = null; S.psuOpen = false;
        say(p.note, p.daily ? 'PORT 443 DAILY' : 'PORT ' + p.id, p.daily ? 'warn' : 'info', 3.5);
        render(); return;
      }
      if (drag && drag.moved) return;
      const ub = ev.target.closest('.b2Unit');
      if (ub) {
        const u = unitById(ub.dataset.u);
        S.port = null; S.inspect = null; S.psuOpen = false; S.craneFrom = null;
        if (isLockedUnit(u)) { say(u.name.toUpperCase() + ' unlocks at WAVE ' + unlockWave(u) + ' · ' + ROLES[u.id], 'WAVE ' + unlockWave(u), 'warn', 3); S.sel = null; render(); return; }
        S.sel = S.sel === u.id ? null : u.id; clearMsg(); render(); return;
      }
      const t = ev.target.closest('.b2Tile');
      if (t) onTile(t.dataset.k);
    });
    const ghost = () => { let g = document.getElementById('b2Ghost'); if (!g) { g = document.createElement('div'); g.id = 'b2Ghost'; document.body.appendChild(g); } return g; };
    const clearSnap = () => o.querySelectorAll('.b2Tile.snapOk,.b2Tile.snapBad').forEach((e) => e.classList.remove('snapOk', 'snapBad'));
    const tileAt = (x, y) => { const el = document.elementFromPoint(x, y - 45); const t = el && el.closest && el.closest('#b2Overlay .b2Tile'); return t || null; };
    o.addEventListener('pointerdown', (ev) => {
      const ub = ev.target.closest('.b2Unit'); if (!ub || !S || ended()) return;
      const u = unitById(ub.dataset.u); if (isLockedUnit(u)) return;
      drag = { id: u.id, x0: ev.clientX, y0: ev.clientY, moved: false, pid: ev.pointerId };
    });
    o.addEventListener('pointermove', (ev) => {
      if (!drag || !S || ev.pointerId !== drag.pid) return;
      if (!drag.moved && Math.hypot(ev.clientX - drag.x0, ev.clientY - drag.y0) < 8) return;
      drag.moved = true; ev.preventDefault();
      const u = unitById(drag.id); if (!u) return; const g = ghost(); g.hidden = false;
      if (g.dataset.u !== u.id) { g.innerHTML = chipSvg(u); g.dataset.u = u.id; g.style.color = unitCol(u); }
      g.style.left = ev.clientX + 'px'; g.style.top = (ev.clientY - 45) + 'px';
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
        if (t) place(d.id, t.dataset.k); else { clearMsg(); render(); }
        setTimeout(() => { drag = null; }, 0);
      } else drag = null;
    };
    o.addEventListener('pointerup', endDrag);
    o.addEventListener('pointercancel', () => { const g = document.getElementById('b2Ghost'); if (g) g.hidden = true; clearSnap(); drag = null; });
    window.addEventListener('resize', () => { if (S && ov && !ov.hidden) { sizeCanvas(); drawManifold(); drawRange(); } });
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
      if (strat !== 'no_rme' && strat !== 'spam' && S.psu + 60 > S.psuCap && S.coins >= PSU_UP_COST + 40) { upgradePsu(); continue; }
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
    let out;
    try {
      S = freshState(cls, seed, true);
      S.maxWaves = mw; S.simAll = !!opts.unlockAll;
      if (opts.classId != null && !CLASSES[opts.classId]) S.errors.push('unknown classId ' + opts.classId);
      if (opts.strategy != null && STRATEGIES.indexOf(opts.strategy) < 0) S.errors.push('unknown strategy ' + opts.strategy);
      const R = rng(seed * 7919 + 13);
      while (S.phase === 'prep') {
        autoBuild(strat, R);
        if (!startWave()) break;
        let ticks = 0;
        while (S.phase === 'wave' && ticks < 30 * 240) {
          stepCombat(STEP); ticks++;
          if (ticks % 15 === 0 && S.phase === 'wave') {
            if (strat !== 'no_rme' && strat !== 'idle' && S.rmeCd <= 0 && (S.temp >= 78 || modList().some((m) => m.jam > 0))) useRme();
            if (ticks % 90 === 0 && (strat === 'aggressive' || strat === 'balanced')) autoBuild(strat, R);
          }
        }
        if (S.phase === 'wave') { S.errors.push('wave timeout at ' + S.wave); S.phase = 'lost'; }
      }
      out = {
        won: S.phase === 'won', waveReached: S.wave, coreHp: S.core, creditsLeft: S.coins,
        maxTemp: Math.round(S.maxTemp * 10) / 10, maxPsu: S.maxPsu, throttleTicks: S.throttleTicks,
        rmeUsed: S.rmeUsed, modulesPlaced: S.placedTotal, maxDecoys: S.maxDecoys, errors: S.errors.slice(),
        classId: cls, strategy: strat, seed, kills: S.kills, simSeconds: Math.round(S.t),
      };
    } catch (err) {
      out = { won: false, waveReached: S ? S.wave : 0, coreHp: 0, creditsLeft: 0, maxTemp: 0, maxPsu: 0, throttleTicks: 0, rmeUsed: 0, modulesPlaced: 0, maxDecoys: 0, errors: [String(err && err.message || err)] };
    } finally { S = prev; }
    return out;
  }
  window.__B2_SIM = {
    runAutoGame, stepCombat, strategies: STRATEGIES.slice(), classes: Object.keys(CLASSES),
    waves: WAVES, stats: STATS, threats: THREATS, step: STEP,
    runBatch: (list) => (list || []).map(runAutoGame),
  };

  if (typeof document === 'undefined') return;

  // ---------------- Beta 1 / Beta 2 picker + Home pill ----------------
  function segHtml() {
    const m = getMode();
    return '<div class="b2Seg" id="b2ModePick" role="group" aria-label="Beta mode"><span class="b2SegLbl">Game mode</span><div class="b2SegBtns">' +
      '<button type="button" data-b2mode="beta1" class="' + (m === 'beta1' ? 'on' : '') + '" aria-pressed="' + (m === 'beta1') + '">Beta 1 · Classic</button>' +
      '<button type="button" data-b2mode="beta2" class="' + (m === 'beta2' ? 'on' : '') + '" aria-pressed="' + (m === 'beta2') + '">Beta 2 · Full-Board 3-Class</button></div></div>';
  }
  function syncChrome() {
    const m = getMode();
    const slots = document.getElementById('dndSlots');
    if (slots) {
      let seg = document.getElementById('b2ModePick');
      if (!seg) { seg = document.createElement('div'); seg.innerHTML = segHtml(); seg = seg.firstChild; const head = slots.querySelector('.dndHead'); if (head) head.after(seg); else slots.prepend(seg); }
      else { const tmp = document.createElement('div'); tmp.innerHTML = segHtml(); const fresh = tmp.firstChild; if (seg.innerHTML !== fresh.innerHTML) seg.innerHTML = fresh.innerHTML; }
    }
    const card = document.getElementById('v51Defender');
    let pill = document.getElementById('b2HomePill');
    if (card) {
      if (!pill) { pill = document.createElement('button'); pill.type = 'button'; pill.id = 'b2HomePill'; }
      if (pill.parentNode !== card) card.appendChild(pill);
      const txt = m === 'beta2' ? 'Beta 2 · Server Board' : 'Beta 1 · Classic';
      if (pill.textContent !== txt) pill.textContent = txt;
      pill.classList.toggle('b2on', m === 'beta2');
      pill.setAttribute('aria-label', 'Active mode ' + txt + '. Tap to switch.');
    } else if (pill) pill.remove();
    paintCalendar();
  }

  document.addEventListener('click', (ev) => {
    const t = ev.target; if (!(t instanceof Element)) return;
    const mb = t.closest('[data-b2mode]');
    if (mb) { ev.preventDefault(); ev.stopPropagation(); setMode(mb.dataset.b2mode); return; }
    if (t.closest('#b2HomePill')) { ev.preventDefault(); ev.stopPropagation(); setMode(getMode() === 'beta2' ? 'beta1' : 'beta2'); return; }
  }, true);

  // Launch interception: window capture runs before merge_v510's document capture handler.
  window.addEventListener('click', (ev) => {
    if (getMode() !== 'beta2') return;
    const t = ev.target; if (!(t instanceof Element)) return;
    if (t.closest('#b2Overlay')) return;
    const b = t.closest('#v51BattleBtn, [data-v51="stage"], [data-v51="defnext"]');
    if (!b) return;
    if (b.matches('[data-v51="stage"]') && (b.classList.contains('lk') || b.disabled)) return;
    ev.preventDefault(); ev.stopImmediatePropagation();
    openBeta2();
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

  window.__BETA2 = { getMode, setMode, open: openBeta2, close: closeBeta2, state: () => S, settleXp, render, place, startWave: () => { const ok = S && startWave(); if (ok) render(); return ok; }, step: (n) => { for (let i = 0; i < (n || 1); i++) { const b = S.phase; stepCombat(STEP); if (S.phase !== b) onPhase(); } syncLive(); drawCombat(); } };
})();
