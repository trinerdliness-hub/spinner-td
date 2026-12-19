
// ============================================================ v5.0.0-alpha.6: PvZ-Heroes-style no-scroll Home / Open screen
(function homeA6() {
  const screen = document.getElementById('screen');
  const __TD = new Proxy({}, { get: (_, k) => window.__TD && window.__TD[k] });
  if (!screen) return;
  const P = () => window.__TD && window.__TD.P;
  const save = () => { if (window.__TD && window.__TD.save) window.__TD.save(); };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const shards = () => { const p = P(); return (p && p.heroShardsA2) || 0; };
  const addShards = (n) => { const p = P(); if (!p) return; p.heroShardsA2 = (p.heroShardsA2 || 0) + n; save(); };
  const dayKey = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  const modal = document.getElementById('modal'), modalCard = document.getElementById('modalCard');

  function homeState() {
    const p = P(); if (!p) return {};
    if (!p.homeA6 || typeof p.homeA6 !== 'object') p.homeA6 = {};
    const h = p.homeA6;
    if (!h.rerolls || typeof h.rerolls !== 'object') h.rerolls = {};
    if (!Array.isArray(h.loginDays)) h.loginDays = [];
    if (!h.twisted || typeof h.twisted !== 'object') h.twisted = {};
    if (!h.earn || typeof h.earn !== 'object') h.earn = { day: '', n: 0 };
    if (h.earn.day !== dayKey()) h.earn = { day: dayKey(), n: 0 };
    return h;
  }

  // ---------- progress helpers ----------
  function missions2d() {
    const p = P(); if (!p) return { cleared: 0, total: 12, next: null, nextName: '' };
    const t = (window.__TD.themes && null) || null;
    const ids = [];
    // mission ids from classic campaign list if present, else nd1..nd12
    const btns = ((window.__TD && __TD.missions) || []).map((m) => m.id);
    const all = btns.length ? btns : Array.from({ length: 12 }, (_, i) => 'nd' + (i + 1));
    let cleared = 0;
    for (const id of all) { const r = p.missions && p.missions[id]; if (r && r.clears) cleared++; }
    let next = all.find((id) => !(p.missions && p.missions[id] && p.missions[id].clears)) || all[all.length - 1];
    // respect unlock order: next must be unlocked
    const idx = all.indexOf(next);
    if (idx > 0 && !(p.missions && p.missions[all[idx - 1]] && p.missions[all[idx - 1]].clears)) next = all[0];
    return { cleared, total: all.length, next, idx: all.indexOf(next) + 1 };
  }
  function coreStages() {
    const p = P(); const cs = (p && p.coreStage) || {};
    return { s3: cs['3d'] || 1, s4: cs['4d'] || 1 };
  }
  function corePower() { try { return window.__TD.core && window.__TD.core.power ? window.__TD.core.power() : 1000; } catch (e) { return 1000; } }
  const LEAGUES = [[0, 'BRONZE LEAGUE', '\u{1F949}'], [2000, 'SILVER LEAGUE', '\u{1F948}'], [3200, 'GOLD LEAGUE', '\u{1F947}'], [4600, 'DIAMOND LEAGUE', '\u{1F48E}'], [6200, 'QUANTUM LEAGUE', '\u269B\uFE0F']];
  function league(pwr) {
    let i = 0; while (i + 1 < LEAGUES.length && pwr >= LEAGUES[i + 1][0]) i++;
    const lo = LEAGUES[i][0], hi = i + 1 < LEAGUES.length ? LEAGUES[i + 1][0] : lo + 2000;
    return { name: LEAGUES[i][1], icon: LEAGUES[i][2], pct: Math.max(4, Math.min(100, Math.round((pwr - lo) / (hi - lo) * 100))), next: i + 1 < LEAGUES.length ? LEAGUES[i + 1][1] : 'MAX' };
  }

  // ---------- quests ----------
  function questList() {
    try { __TD.refreshDaily(); } catch (e) {}
    const D = __TD.daily();
    return D.quests.map((q, i) => { const def = __TD.a6.questDef(q.id) || { text: () => q.id, need: 1 }; return { i, id: q.id, text: def.text(), need: def.need, prog: q.prog || 0, done: !!q.done, claimed: !!q.claimed, shards: def.mod ? 6 : 4, study: !!def.study }; });
  }
  function questsBadge() {
    let n = 0;
    try { for (const q of questList()) if (!q.claimed) n++; } catch (e) {}
    return n;
  }
  function rerollA6(i) {
    const hs = homeState(); __TD.refreshDaily(); const D = __TD.daily();
    const q = D.quests[i]; if (!q || q.claimed) return;
    if (hs.rerolls[i] === D.day) { __TD.a6.rewardPop('This quest was already rerolled today'); return; }
    const ids = D.quests.map((x) => x.id);
    const pool = __TD.a6.questPool().filter((x) => !ids.includes(x.id) && (!x.study || !D.quests.some((y) => y.id === 'study')));
    if (!pool.length) return;
    D.quests[i] = { id: pool[(Math.random() * pool.length) | 0].id, prog: 0, done: false, claimed: false };
    hs.rerolls[i] = D.day; save(); sfxSafe('coin');
  }
  function sfxSafe(n) { try { __TD.a6.sfx(n); } catch (e) {} }
  function claimA6(i) {
    __TD.refreshDaily(); const D = __TD.daily(); const q = D.quests[i]; if (!q || !q.done || q.claimed) return;
    const def = __TD.a6.questDef(q.id) || {};
    q.claimed = true;
    __TD.a6.gainXp(def.xp || 40);
    const sh = def.mod ? 6 : 4; addShards(sh);
    sfxSafe('reward'); __TD.a6.rewardPop('Quest claimed: +' + sh + ' \u{1F48E} Shards, +' + (def.xp || 40) + ' XP');
  }

  // ---------- daily login (28-day track) ----------
  const LOGIN_SHARDS = (d) => d === 28 ? 25 : d === 14 ? 15 : d === 7 ? 10 : d % 7 === 0 ? 8 : 3;
  function loginInfo() {
    __TD.refreshDaily(); const D = __TD.daily(); const hs = homeState();
    const claimedToday = D.loginClaimed === D.day;
    // position on the 28-day track = number of claimed login days
    let count = hs.loginDays.length;
    const pos = claimedToday ? ((count - 1) % 28 + 28) % 28 + 1 : (count % 28) + 1; // day being shown as "today"
    return { count, pos, claimedToday, streak: D.streak };
  }

  // ---------- twisted rules ----------
  const TWISTS = [
    { id: 'catbox', name: 'CAT BOX CHAOS', desc: 'Every enemy is a Schr\u00F6dinger cat box in superposition until your first hit observes it.', mode: '4d' },
    { id: 'entangle', name: 'DOUBLE ENTANGLE', desc: '2\u00D7 entanglement echo damage (4D) and 2\u00D7 Server Link fire-rate buff. Starts with an entangled pair.', mode: '4d' },
    { id: 'flood', name: 'PACKET FLOOD', desc: 'Enemies arrive 25% faster, and Shard drops are boosted.', mode: '2d' },
    { id: 'overclock', name: 'OVERCLOCKED', desc: 'Fire rate +30%, enemy speed +25%. Pure tempo.', mode: '3d' },
    { id: 'firewall', name: 'FIREWALL DOWN', desc: 'Start with 25% fewer lives, but earn double bonus Shards on clear.', mode: '2d' },
    { id: 'shard', name: 'SHARD RUSH', desc: '+50% Shard drops from kills.', mode: '3d' },
    { id: 'surge', name: 'SCHR\u00D6DINGER SURGE', desc: 'Every enemy stays in superposition until observed; collapses are wilder.', mode: '4d' },
  ];
  function todayTwist() {
    const k = dayKey(); let h = 2166136261; for (const c of k) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
    return TWISTS[(h >>> 0) % TWISTS.length];
  }
  const twistDone = () => homeState().twisted[dayKey()] === 'done';

  // ---------- art ----------
  const ART_2D = '<svg viewBox="0 0 180 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
    '<defs><linearGradient id="a6g2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5eead4"/><stop offset=".55" stop-color="#10b981"/><stop offset="1" stop-color="#047857"/></linearGradient></defs>' +
    '<rect width="180" height="300" fill="url(#a6g2)"/>' +
    '<circle cx="142" cy="40" r="26" fill="#fef08a" opacity=".55"/>' +
    '<path d="M0 236 C40 210 80 250 120 228 S160 214 180 230 L180 300 L0 300Z" fill="#065f46" opacity=".45"/>' +
    '<path d="M-6 150 C40 120 60 190 100 160 S150 112 188 140" stroke="#b98955" stroke-width="26" fill="none" stroke-linecap="round"/>' +
    '<path d="M-6 150 C40 120 60 190 100 160 S150 112 188 140" stroke="#f1d7a8" stroke-width="18" fill="none" stroke-linecap="round"/>' +
    '<path d="M-6 150 C40 120 60 190 100 160 S150 112 188 140" stroke="#d6b27a" stroke-width="3" fill="none" stroke-dasharray="7 9"/>' +
    '<g transform="translate(18 62)"><rect x="0" y="0" width="38" height="60" rx="5" fill="#0f172a" stroke="#67e8f9" stroke-width="3"/>' +
    '<rect x="6" y="7" width="26" height="9" rx="2" fill="#1e3a5f"/><rect x="6" y="21" width="26" height="9" rx="2" fill="#1e3a5f"/><rect x="6" y="35" width="26" height="9" rx="2" fill="#1e3a5f"/>' +
    '<circle cx="27" cy="11.5" r="2.2" fill="#4ade80"/><circle cx="27" cy="25.5" r="2.2" fill="#facc15"/><circle cx="27" cy="39.5" r="2.2" fill="#4ade80"/><rect x="12" y="49" width="14" height="5" rx="1" fill="#22d3ee"/></g>' +
    '<g transform="translate(112 70)"><rect x="0" y="10" width="46" height="40" rx="3" fill="#b91c1c" stroke="#fecaca" stroke-width="3"/>' +
    '<path d="M0 23 H46 M0 36 H46 M15 10 V23 M31 23 V36 M15 36 V50" stroke="#fecaca" stroke-width="2.2"/>' +
    '<path d="M23 -6 C30 3 34 6 30 15 C27 11 25 11 23 13 C20 8 16 9 18 2 C19 5 21 4 23 -6Z" fill="#fbbf24" stroke="#f97316" stroke-width="1.8"/></g>' +
    '<g transform="translate(70 184)"><rect x="-13" y="-11" width="26" height="22" rx="6" fill="#7c3aed" stroke="#1e1b4b" stroke-width="2.5"/><circle cx="-5" cy="-1" r="3" fill="#fef08a"/><circle cx="5" cy="-1" r="3" fill="#fef08a"/><path d="M-5 6 H5" stroke="#1e1b4b" stroke-width="2"/></g>' +
    '<g transform="translate(138 146)"><rect x="-11" y="-9" width="22" height="18" rx="5" fill="#db2777" stroke="#500724" stroke-width="2.2"/><circle cx="-4" cy="-1" r="2.6" fill="#fff"/><circle cx="4" cy="-1" r="2.6" fill="#fff"/></g>' +
    '<path d="M44 118 L58 160" stroke="#67e8f9" stroke-width="3.5" stroke-dasharray="5 4" stroke-linecap="round"/>' +
    '</svg>';
  const ART_34 = '<svg viewBox="0 0 180 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
    '<defs><radialGradient id="a6g4" cx=".5" cy=".5" r=".75"><stop offset="0" stop-color="#a855f7"/><stop offset="1" stop-color="#4c1d95"/></radialGradient></defs>' +
    '<rect width="180" height="300" fill="url(#a6g4)"/>' +
    '<g fill="#fff" opacity=".8"><circle cx="18" cy="30" r="1.6"/><circle cx="160" cy="50" r="1.4"/><circle cx="30" cy="262" r="1.5"/><circle cx="150" cy="250" r="1.8"/><circle cx="90" cy="18" r="1.3"/><circle cx="12" cy="170" r="1.2"/><circle cx="168" cy="150" r="1.3"/><circle cx="24" cy="110" r="1.2"/></g>' +
    '<ellipse cx="90" cy="150" rx="80" ry="40" fill="none" stroke="#e9d5ff" stroke-width="2.2" stroke-dasharray="6 6" opacity=".85" transform="rotate(-14 90 150)"/>' +
    '<ellipse cx="90" cy="150" rx="56" ry="26" fill="none" stroke="#f0abfc" stroke-width="2.2" opacity=".85" transform="rotate(-14 90 150)"/>' +
    '<g stroke="#f5d0fe" stroke-width="2" fill="none" opacity=".8" transform="translate(90 150)"><rect x="-34" y="-34" width="68" height="68"/><rect x="-20" y="-20" width="40" height="40"/><path d="M-34 -34 L-20 -20 M34 -34 L20 -20 M34 34 L20 20 M-34 34 L-20 20"/></g>' +
    '<circle cx="90" cy="150" r="19" fill="#38bdf8" stroke="#e0f2fe" stroke-width="3"/><circle cx="83" cy="143" r="6" fill="#fff" opacity=".7"/>' +
    '<g transform="translate(28 112)"><circle r="13" fill="#fbbf24" stroke="#78350f" stroke-width="2.5"/><path d="M0 -7 V7 M-7 0 H7" stroke="#78350f" stroke-width="2.5"/></g>' +
    '<g transform="translate(152 190)"><circle r="13" fill="#34d399" stroke="#064e3b" stroke-width="2.5"/><circle r="5" fill="#ecfdf5"/></g>' +
    '<g transform="translate(126 70)"><rect x="-20" y="-4" width="40" height="30" rx="4" fill="#f59e0b" stroke="#78350f" stroke-width="2.5"/><path d="M-23 -4 L0 -17 L23 -4" fill="#fbbf24" stroke="#78350f" stroke-width="2.5" stroke-linejoin="round"/>' +
    '<circle cx="0" cy="-3" r="10" fill="#f8fafc" stroke="#334155" stroke-width="1.8"/><path d="M-9 -9 L-6 -17 L-2 -10 M9 -9 L6 -17 L2 -10" fill="#f8fafc" stroke="#334155" stroke-width="1.8" stroke-linejoin="round"/><circle cx="-3.5" cy="-4" r="1.6" fill="#0f172a"/><circle cx="3.5" cy="-4" r="1.6" fill="#0f172a"/><text x="0" y="20" font-size="14" font-weight="900" text-anchor="middle" fill="#78350f">?</text></g>' +
    '<g fill="#f43f5e" stroke="#4c0519" stroke-width="1.8"><circle cx="40" cy="214" r="8"/><circle cx="150" cy="232" r="7"/></g>' +
    '<g fill="#fb7185" stroke="#4c0519" stroke-width="1.5"><circle cx="62" cy="236" r="5"/></g>' +
    '</svg>';
  const TWIST_ICON = '<svg viewBox="0 0 64 60" aria-hidden="true"><rect x="10" y="22" width="44" height="32" rx="4" fill="#fde68a" stroke="#78350f" stroke-width="3"/>' +
    '<path d="M6 22 L32 8 L58 22" fill="#fbbf24" stroke="#78350f" stroke-width="3" stroke-linejoin="round"/>' +
    '<circle cx="32" cy="20" r="12" fill="#fff" stroke="#334155" stroke-width="2"/><path d="M22 14 L24 4 L30 11 M42 14 L40 4 L34 11" fill="#fff" stroke="#334155" stroke-width="2" stroke-linejoin="round"/>' +
    '<circle cx="28" cy="19" r="1.8" fill="#0f172a"/><circle cx="36" cy="19" r="1.8" fill="#0f172a"/>' +
    '<text x="32" y="47" font-size="20" font-weight="900" text-anchor="middle" fill="#9a3412">?</text></svg>';
  const GEAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#1e293b" d="M19.4 13a7.8 7.8 0 0 0 0-2l2-1.6-2-3.4-2.4 1a7 7 0 0 0-1.7-1L15 3.4H9l-.4 2.6a7 7 0 0 0-1.7 1l-2.4-1-2 3.4L4.6 11a7.8 7.8 0 0 0 0 2l-2 1.6 2 3.4 2.4-1a7 7 0 0 0 1.7 1l.4 2.6h6l.4-2.6a7 7 0 0 0 1.7-1l2.4 1 2-3.4zM12 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z"/></svg>';

  // ---------- render ----------
  let classicOpen = false;
  function isHomeDom() { return !!screen.querySelector(':scope > .brand') || !!document.getElementById('homeA6'); }
  function patrolReady() {
    try { const s = window.__TD.patrol && window.__TD.patrol.state(); return !!s && s.elapsedH >= 1; } catch (e) { return false; }
  }
  function renderHome() {
    if (screen.hidden) return;
    const brand = screen.querySelector(':scope > .brand');
    if (!brand && !document.getElementById('homeA6')) { cleanupHome(); return; }
    let classic = document.getElementById('classicHomeA6');
    if (brand) {
      // fresh legacy home render: move it into the classic panel
      if (classic) classic.remove();
      classic = document.createElement('div'); classic.id = 'classicHomeA6';
      classic.innerHTML = '<div class="a6ClassicBar"><b>\u{1F5C2} Classic Menu</b><button data-a6="classicclose">\u2715 Close</button></div>';
      const kids = [...screen.children];
      classicOpen = false;
      screen.appendChild(classic);
      for (const k of kids) classic.appendChild(k);
      const old = document.getElementById('homeA6'); if (old) old.remove();
    }
    let home = document.getElementById('homeA6');
    if (!home) { home = document.createElement('div'); home.id = 'homeA6'; screen.insertBefore(home, screen.firstChild); }
    screen.classList.add('homeA6');
    classic.hidden = !classicOpen;

    const m2 = missions2d(), cs = coreStages(), pwr = corePower(), lg = league(pwr);
    const qb = questsBadge();
    const D = __TD.daily(); const loginReady = D.loginClaimed !== D.day;
    const tw = todayTwist(), td = twistDone();
    const snap = P() && P().snapshot;
    const coreCleared = Math.max(0, cs.s3 - 1) + Math.max(0, cs.s4 - 1);
    home.innerHTML =
      '<div class="a6Top">' +
        '<button class="a6Quests" data-a6="quests" id="a6QuestsBtn" aria-label="Daily Quests"><span class="bang">!</span>' + (qb ? '<span class="a6Pill" id="a6QuestPill">' + qb + '</span>' : '') + '</button>' +
        '<div class="a6Shards" id="a6ShardPill"><span class="gem">\u{1F48E}</span><span class="cnt" id="a6ShardCnt">' + shards().toLocaleString() + '</span><button class="plus" data-a6="shardplus" aria-label="Earn Shards">+</button></div>' +
        '<button class="a6Gear" data-a6="settings" id="a6SettingsBtn" aria-label="Settings">' + GEAR + '</button>' +
      '</div>' +
      '<div class="a6Quick">' +
        '<div class="a6QuickL">' +
          '<button class="a6Side daily" data-a6="daily" id="a6DailyBtn"><span class="ico">\u{1F4C5}</span><span class="lbl">Daily</span><span class="a6Dot"' + (loginReady ? '' : ' hidden') + '></span></button>' +
          '<button class="a6Side patrol" data-a5-patrol="1" id="patrolBtnHomeA5"><span class="ico">\u{1F6E1}</span><span class="lbl">Patrol</span><span class="a6Dot" id="a6PatrolDot"' + (patrolReady() ? '' : ' hidden') + '></span></button>' +
        '</div>' +
        '<button class="a6Side earn" data-a6="earn" id="a6EarnBtn"><span class="ico">\u{1F4DA}</span><span class="lbl">Study Earn</span></button>' +
      '</div>' +
      '<div class="a6Modes">' +
        '<div class="a6Mode m2d" id="a6Mode2d">' +
          '<div class="a6Art">' + ART_2D + '</div>' +
          '<div class="a6ModeFoot"><div class="a6ModeTitle">2D<br>DEFENSE</div>' +
            '<div class="a6Prog"><div class="bar"><i style="width:' + Math.round(m2.cleared / m2.total * 100) + '%"></i></div><span class="pv">' + m2.cleared + '/' + m2.total + '</span></div>' +
            '<div class="a6Sub"><button class="s2d" data-a6="classic" id="a6ClassicBtn">Classic</button><button class="s2d" data-a5-grid="1" id="gridLaunchHomeA5">Grid-Battler</button></div>' +
          '</div>' +
        '</div>' +
        '<div class="a6Mode m34" id="coreDefenseCardA4">' +
          '<div class="a6Art">' + ART_34 + '</div>' +
          '<div class="a6ModeFoot"><div class="a6ModeTitle">3D / 4D<br>CORE</div>' +
            '<div class="a6Prog"><div class="bar"><i style="width:' + Math.min(100, Math.round(coreCleared / 20 * 100)) + '%"></i></div><span class="pv">S' + cs.s3 + ' \u00B7 S' + cs.s4 + '</span></div>' +
            '<div class="a6Sub coreBtnsA4"><button class="s3d pri" data-a="coreplay" data-mode="3d">3D Core</button><button class="s4d d4btn" data-a="coreplay" data-mode="4d">4D Quantum</button></div>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<button class="a6Banner a6Twist" data-a6="twist" id="a6TwistBtn">' +
        '<span class="tic">' + TWIST_ICON + '</span>' +
        '<span class="tbody"><span class="tk" style="display:block">Today\u2019s Challenge!</span><span class="tn" style="display:block">TWISTED RULES</span><span class="tm" style="display:block">' + esc(tw.name) + '</span></span>' +
        '<span class="a6Today"><small>Today</small><span class="st ' + (td ? 'done' : 'todo') + '">' + (td ? '\u2713' : '\u25B6') + '</span></span>' +
      '</button>' +
      '<button class="a6Banner a6Battle" data-a6="battle" id="a6BattleBtn">' +
        (snap ? '<span class="resume">RESUME RUN</span>' : '') +
        '<span class="bb"><span class="bt">BATTLE</span><span class="bl">' + lg.icon + ' ' + lg.name + '</span>' +
          '<span class="brow"><span class="pbar"><i style="width:' + lg.pct + '%"></i><span>Power ' + pwr.toLocaleString() + '</span></span></span>' +
          '<span class="bnext">' + (snap ? 'Resume saved 2D run' : 'Next: 2D Classic \u00B7 Mission ' + m2.idx + ' of ' + m2.total) + '</span></span>' +
        '<span class="brew"><span class="gem">\u{1F48E}</span><small>+3 Shards</small></span>' +
      '</button>';
    // hidden marker so grid_battler injector does not add its legacy card
    if (!document.getElementById('gridCardA5')) { const mk = document.createElement('div'); mk.id = 'gridCardA5'; mk.hidden = true; classic.appendChild(mk); }
    if (classicOpen) { try { __TD.a6.paint(classic); } catch (e) {} }
    const nav = document.getElementById('bottomNavA4');
    if (nav) { const lbl = nav.querySelector('[data-bnav="core"] small'); if (lbl && lbl.textContent !== 'Core Rig') lbl.textContent = 'Core Rig'; }
  }
  function cleanupHome() {
    screen.classList.remove('homeA6');
    classicOpen = false;
  }

  // Re-render after legacy injectors (grid card) mutate the DOM
  let queued = false;
  const mo = new MutationObserver(() => {
    if (queued) return; queued = true;
    requestAnimationFrame(() => {
      queued = false;
      if (screen.hidden) { screen.classList.remove('homeA6'); return; }
      if (screen.querySelector(':scope > .brand')) renderHome();
      else if (!document.getElementById('homeA6')) cleanupHome();
      else {
        // grid injector may have appended after coreDefenseCardA4
        const gc = document.getElementById('gridCardA5');
        if (gc && gc.parentNode !== document.getElementById('classicHomeA6')) { gc.hidden = true; document.getElementById('classicHomeA6').appendChild(gc); }
      }
    });
  });
  mo.observe(screen, { childList: true, subtree: true });

  // ---------- modals ----------
  function openA6Modal(html, handler) {
    __TD.a6.openModal(html, handler);
    modalCard.classList.add('a6Modal');
  }
  const head = (title) => '<div class="a6MHead"><h3>' + title + '</h3><button class="x" data-a6="mclose" aria-label="Close">\u2715</button></div>';

  function showQuests() {
    const list = questList(); const D = __TD.daily(); const hs = homeState();
    const bank = D.bank || [];
    openA6Modal(head('\u2757 Daily Quests') +
      '<div class="muted" style="font-size:12px">3 bite-sized quests \u00B7 reset at midnight \u00B7 each quest can be rerolled once per day</div>' +
      list.map((q) => '<div class="a6Quest' + (q.done ? ' done' : '') + '" data-q="' + q.i + '"><div class="qh"><span class="qt">' + esc(q.text) + '</span><span class="qr">\u{1F48E} ' + q.shards + '</span></div>' +
        '<div class="qb"><i style="width:' + Math.round(Math.min(1, q.prog / q.need) * 100) + '%"></i></div>' +
        '<div class="qf"><span>' + Math.min(q.prog, q.need) + ' / ' + q.need + '</span>' +
        (q.claimed ? '<span>\u2705 Claimed</span>' : q.done ? '<button class="claim" data-a6="qclaim" data-i="' + q.i + '">Claim</button>' : '<button data-a6="qreroll" data-i="' + q.i + '"' + (hs.rerolls[q.i] === D.day ? ' disabled' : '') + '>\u{1F500} ' + (hs.rerolls[q.i] === D.day ? 'Rerolled' : 'Reroll') + '</button>') +
        '</div></div>').join('') +
      (bank.length ? '<div class="a6Note">\u{1F4E6} ' + bank.length + ' banked reward(s) from earlier days \u00B7 <button data-a6="questslegacy" style="padding:4px 8px;border-radius:8px">Open quest log</button></div>' : '') +
      '<div class="a6Note">Streak \u{1F525} ' + D.streak + ' day' + (D.streak === 1 ? '' : 's') + ' \u00B7 login rewards live under Daily.</div>',
    null);
  }
  function showDaily() {
    const li = loginInfo();
    const cells = [];
    for (let d = 1; d <= 28; d++) {
      const on = li.claimedToday ? d <= li.pos : d < li.pos;
      const today = d === li.pos;
      const ms = d === 7 || d === 14 || d === 28;
      cells.push('<div class="d' + (on ? ' on' : '') + (today ? ' today' : '') + (ms ? ' ms' : '') + '" title="Day ' + d + '">' + (ms ? '\u{1F381}' : d) + (ms ? '<small style="font-size:8px">' + d + 'D</small>' : '') + '</div>');
    }
    openA6Modal(head('\u{1F4C5} Daily Login') +
      '<div style="display:flex;justify-content:space-between;font-size:13px;font-weight:800"><span>28-day streak track</span><span>\u{1F525} Day ' + li.pos + ' / 28</span></div>' +
      '<div class="a6Track"><i style="width:' + Math.round(((li.claimedToday ? li.pos : li.pos - 1) / 28) * 100) + '%"></i></div>' +
      '<div class="a6Cal" id="a6Cal">' + cells.join('') + '</div>' +
      '<div class="a6Note">Milestone chests at 7D (\u{1F48E} 10), 14D (\u{1F48E} 15) and 28D (\u{1F48E} 25). Other days: \u{1F48E} 3 + streak XP. Missed days pause the streak; they never reset it.</div>' +
      '<div class="a6Quest"><div class="qh"><span class="qt">Today\u2019s reward</span><span class="qr">\u{1F48E} ' + LOGIN_SHARDS(li.pos) + ' + streak XP</span></div></div>' +
      (li.claimedToday ? '<button class="a6Big" disabled>\u2705 Claimed today \u00B7 come back tomorrow</button>' : '<button class="a6Big gold" data-a6="logclaim" id="a6ClaimToday">Claim Today</button>'),
    null);
  }
  function showSettings() {
    openA6Modal(head('\u2699 Settings') +
      '<div class="a6SetGrid">' +
        '<button data-a6="nav" data-s="settings">\u2699 All Settings</button>' +
        '<button data-a6="nav" data-s="study">\u{1F4DA} Study Packs & Stats</button>' +
        '<button data-a6="nav" data-s="focus">\u{1F3AF} Study Focus</button>' +
        '<button data-a6="nav" data-s="save">\u{1F4BE} Save & Backup</button>' +
        '<button data-a6="nav" data-s="binder">\u{1F0CF} Characters</button>' +
        '<button data-a6="nav" data-s="goals">\u{1F3AF} Goals</button>' +
        '<button data-a6="nav" data-s="perks">\u2605 Perks</button>' +
        '<button data-a6="classicmenu" id="a6ClassicMenuBtn">\u{1F5C2} Classic Menu</button>' +
      '</div>' +
      '<div class="a6Note">All Settings holds Study Packs, Theme, Audio, Graphics and Reset. Classic Menu opens the full legacy home (Campaign, Character Stories, Theme, Difficulty).</div>',
    null);
  }
  function showShardPlus() {
    openA6Modal(head('\u{1F48E} Get Shards') +
      '<div class="muted" style="font-size:12px">Ad-free: earn Shards by studying or playing.</div>' +
      '<div class="a6SetGrid">' +
        '<button data-a6="earn">\u{1F4DA} Study Earn (+3)</button>' +
        '<button data-a5-patrol="1" data-a6="mclose2">\u{1F6E1} Offline Patrol</button>' +
        '<button data-a6="daily">\u{1F4C5} Daily Login</button>' +
        '<button data-a6="armory">\u{1F3EA} Shard Armory</button>' +
      '</div>', null);
  }
  function showTwist() {
    const tw = todayTwist(), td = twistDone();
    const modeLbl = { '2d': '2D Classic', '3d': '3D Core', '4d': '4D Quantum', 'atk': '2D Classic (Attack)' }[tw.mode];
    openA6Modal(head('\u{1F4E6} Today\u2019s Challenge') +
      '<div class="a6TwistCard"><div style="font-size:12px;font-style:italic;color:#fed7aa">Twisted Rules \u00B7 ' + esc(dayKey()) + '</div><div class="nm">' + esc(tw.name) + '</div><div style="font-size:13px;margin-top:4px">' + esc(tw.desc) + '</div><div class="a6Note">Mode: ' + modeLbl + ' \u00B7 Reward: \u{1F48E} 5 Shards</div></div>' +
      '<div class="a6Note">Live modifier: active for this run only, shown as a pill in the HUD. Clear the run to complete Today (+5 \u{1F48E}).</div>' +
      (td ? '<button class="a6Big" disabled>\u2705 Completed today</button>' : '<button class="a6Big green" data-a6="twistplay" id="a6TwistPlay">\u25B6 Play Today\u2019s Challenge</button>'),
    null);
  }
  function closeA6() { __TD.a6.closeModal(); modalCard.classList.remove('a6Modal'); refreshHomeSoon(); }
  function refreshHomeSoon() { setTimeout(() => { if (!screen.hidden && document.getElementById('homeA6')) { const b = screen.querySelector(':scope > .brand'); if (!b) { refreshCounts(); } } }, 0); }
  function refreshCounts() {
    const c = document.getElementById('a6ShardCnt'); if (c) c.textContent = shards().toLocaleString();
    const qb = questsBadge(); const qbtn = document.getElementById('a6QuestsBtn');
    if (qbtn) { let pill = document.getElementById('a6QuestPill'); if (qb && !pill) { pill = document.createElement('span'); pill.className = 'a6Pill'; pill.id = 'a6QuestPill'; qbtn.appendChild(pill); } if (pill) { if (qb) pill.textContent = qb; else pill.remove(); } }
  }

  function launchClassic2d(atk) {
    const m2 = missions2d();
    const legacy = document.querySelector('#classicHomeA6 #campAccA4 [data-a="play"][data-m="' + m2.next + '"]');
    if (atk) { try { __TD.a6.setSide('atk'); } catch (e) {} }
    if (legacy) { legacy.click(); return; }
    const b = document.createElement('button'); b.dataset.a = 'play'; b.dataset.m = m2.next; b.hidden = true; document.body.appendChild(b); b.click(); b.remove();
  }

  function studyEarn() {
    __TD.a6.closeModal();
    const hs = homeState();
    if (!window.__TD || !window.__TD.askStudyQ) return;
    window.__TD.askStudyQ('Study Earn', 'Answer 1 study question to earn +3 \u{1F48E} Shards. (Today: ' + hs.earn.n + ' earned)', (ok) => {
      if (ok !== false) { addShards(3); homeState().earn.n++; save(); __TD.a6.rewardPop('+3 \u{1F48E} Shards \u00B7 nice studying!'); }
      refreshCounts();
    });
  }

  document.addEventListener('click', (ev) => {
    const t = ev.target; if (!(t instanceof Element)) return;
    if (t.closest('[data-a5-patrol]')) { setTimeout(() => { const d = document.getElementById('a6PatrolDot'); }, 0); }
    const b = t.closest('[data-a6]'); if (!b) return;
    const a = b.dataset.a6;
    if (a === 'quests') showQuests();
    else if (a === 'daily') showDaily();
    else if (a === 'settings') showSettings();
    else if (a === 'shardplus') showShardPlus();
    else if (a === 'earn') studyEarn();
    else if (a === 'twist') showTwist();
    else if (a === 'mclose' || a === 'mclose2') closeA6();
    else if (a === 'qclaim') { claimA6(+b.dataset.i); showQuests(); refreshCounts(); }
    else if (a === 'qreroll') { rerollA6(+b.dataset.i); showQuests(); }
    else if (a === 'questslegacy') { closeA6(); __TD.screen('quests'); }
    else if (a === 'logclaim') {
      const li = loginInfo();
      const r = __TD.a6.claimLogin();
      if (r) { const hs = homeState(); hs.loginDays.push(dayKey()); const sh = LOGIN_SHARDS(li.pos); addShards(sh); save(); __TD.a6.rewardPop('Day ' + li.pos + ' login: +' + sh + ' \u{1F48E}, +' + r.rw.xp + ' XP'); }
      showDaily(); refreshCounts();
    }
    else if (a === 'nav') { closeA6(); __TD.screen(b.dataset.s); }
    else if (a === 'armory') { closeA6(); if (window.__TD.core && window.__TD.core.switchTab) window.__TD.core.switchTab('armory'); }
    else if (a === 'classicmenu') { closeA6(); classicOpen = true; renderHome(); }
    else if (a === 'classicclose') { classicOpen = false; const c = document.getElementById('classicHomeA6'); if (c) c.hidden = true; }
    else if (a === 'classic') {
      const snap = P() && P().snapshot;
      if (snap) { const c = document.querySelector('#classicHomeA6 [data-a="continue"]'); if (c) { c.click(); return; } }
      launchClassic2d(false);
    }
    else if (a === 'battle') {
      const snap = P() && P().snapshot;
      if (snap) { const c = document.querySelector('#classicHomeA6 [data-a="continue"]'); if (c) { c.click(); return; } }
      launchClassic2d(false);
    }
    else if (a === 'twistplay') {
      const tw = todayTwist();
      startTwistRun(tw);
      closeA6();
      if (tw.mode === '3d' || tw.mode === '4d') { const c = document.querySelector('#coreDefenseCardA4 [data-mode="' + tw.mode + '"]'); if (c) c.click(); }
      else launchClassic2d(tw.mode === 'atk');
    }
  }, false);

  // ---------- v5.0.0-alpha.7: live Twisted Rules run state ----------
  function startTwistRun(tw) {
    window.__TD.twist.active = { id: tw.id, name: tw.name, mode: tw.mode, day: dayKey() };
  }
  function installTwistApi() {
    if (!window.__TD) { setTimeout(installTwistApi, 60); return; }
    window.__TD.twist = {
      active: null,
      today: todayTwist,
      start: (id) => { const tw = TWISTS.find((t) => t.id === id) || todayTwist(); startTwistRun(tw); return window.__TD.twist.active; },
      clear: () => { window.__TD.twist.active = null; },
      complete: () => {
        const t = window.__TD.twist.active; if (!t) return false;
        window.__TD.twist.active = null;
        const hs = homeState();
        if (hs.twisted[t.day] === 'done') return false;
        hs.twisted[t.day] = 'done'; addShards(5); save();
        if (window.__TD.a6 && window.__TD.a6.rewardPop) window.__TD.a6.rewardPop('\u{1F300} Twisted Rules cleared: +5 \u{1F48E}');
        return true;
      },
    };
  }
  installTwistApi();

  // expose for tests
  const expose = () => { if (!window.__TD) { setTimeout(expose, 80); return; } window.__TD.homeA6 = { render: renderHome, twist: todayTwist, login: loginInfo, classic: (o) => { classicOpen = !!o; renderHome(); } }; };
  expose();
  setTimeout(() => { if (!screen.hidden) renderHome(); }, 0);
})();

