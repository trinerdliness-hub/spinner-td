/* Spinner TD beta.9b: dark by default; Light/Dark/System picker (key spinner-td-theme). Collection opens from MENU. */
(function () {
  'use strict';
  const KEY = 'spinner-td-theme';
  const MIG = 'spinner-td-theme-dark-9b';
  const root = document.documentElement;
  // One-time migration from beta.9a: keep an explicit light (or dark) choice; everything else becomes dark.
  try {
    if (localStorage.getItem(MIG) !== '1') {
      const v = localStorage.getItem(KEY);
      if (v !== null && v !== 'light' && v !== 'dark') localStorage.setItem(KEY, 'dark');
      localStorage.setItem(MIG, '1');
    }
  } catch (e) {}
  const readPref = () => { try { const v = localStorage.getItem(KEY); return v === 'light' || v === 'system' ? v : 'dark'; } catch (e) { return 'dark'; } };
  const sysDark = () => { try { return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches; } catch (e) { return false; } };
  function apply() {
    const pref = readPref();
    const theme = pref === 'system' ? (sysDark() ? 'dark' : 'light') : pref;
    root.setAttribute('data-theme', theme);
    root.setAttribute('data-theme-pref', pref);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'light' ? '#FAFAF7' : '#0b1020');
    // The element stays hidden so its existing click handlers remain available to MENU entries.
    const nav = document.getElementById('bottomNavA4');
    if (nav && !nav.hidden) nav.hidden = true;
  }
  function setPref(v) {
    if (v !== 'light' && v !== 'dark' && v !== 'system') return;
    try { localStorage.setItem(KEY, v); } catch (e) {}
    apply(); injectSettings();
  }
  try { window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if (readPref() === 'system') apply(); }); } catch (e) {}

  function injectSettings() {
    const scr = document.getElementById('screen'); if (!scr || scr.hidden) return;
    const h1 = scr.querySelector('h1'); if (!h1 || !/settings/i.test(h1.textContent)) return;
    let box = document.getElementById('ltThemeSet');
    if (!box) {
      box = document.createElement('div'); box.id = 'ltThemeSet'; box.className = 'set';
      box.addEventListener('click', (ev) => { const b = ev.target.closest('[data-lt-theme]'); if (b) setPref(b.dataset.ltTheme); });
      const snd = document.getElementById('setSound');
      if (snd) snd.after(box); else scr.appendChild(box);
    }
    const pref = readPref();
    const html = '<div class="lbl">Theme</div><div class="ltThemeRow" role="group" aria-label="Theme">' +
      [['light', 'Light'], ['dark', 'Dark'], ['system', 'System']].map((o) => '<button type="button" data-lt-theme="' + o[0] + '" class="' + (pref === o[0] ? 'on' : '') + '" aria-pressed="' + (pref === o[0]) + '">' + o[1] + '</button>').join('') + '</div>';
    if (box.dataset.sig !== html) { box.innerHTML = html; box.dataset.sig = html; }
  }

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function closeRoster() { const r = document.getElementById('ltRoster'); if (r) r.remove(); }
  function rosterHtml() {
    const B = window.__BETA2; if (!B) return '<p>Roster unavailable.</p>';
    const data = B.roster ? B.roster() : null;
    if (!data) return '<p>Roster unavailable.</p>';
    let h = '';
    for (const g of data) {
      h += '<h3>' + esc(g.title) + '</h3>' + g.units.map((u) => '<div class="ltRow"><b>' + esc(u.name) + '</b><span>' + esc(u.cat) + '</span><small>' + esc(u.role) + ' · ' + u.cost + ' credits · range ' + esc(u.rl) + '</small></div>').join('');
    }
    return h;
  }
  function openLegacy(k) {
    closeRoster();
    const b = document.querySelector('#bottomNavA4 [data-bnav="' + k + '"]');
    if (b) { b.click(); return; }
    try {
      if (k === 'loadout') { window.__TD.collectionA8.view('collection'); window.__TD.core.openLoadout(); }
      else window.__TD.core.switchTab(k);
    } catch (e) { console.error(e); }
  }
  function openRoster() {
    closeRoster();
    const r = document.createElement('div'); r.id = 'ltRoster';
    r.innerHTML = '<div class="ltRosterCard" role="dialog" aria-label="Collection"><button type="button" class="ltClose" data-ltclose="1">CLOSE</button><h2>Collection · Unit roster</h2>' +
      '<div class="ltLegacy"><button type="button" data-ltlegacy="loadout">Hero &amp; Card Collection</button><button type="button" data-ltlegacy="armory">Armory</button></div>' +
      rosterHtml() + '</div>';
    r.addEventListener('click', (ev) => {
      const l = ev.target.closest('[data-ltlegacy]');
      if (l) { openLegacy(l.dataset.ltlegacy); return; }
      if (ev.target === r || ev.target.closest('[data-ltclose]')) closeRoster();
    });
    document.body.appendChild(r);
  }
  let q = false;
  const mo = new MutationObserver(() => { if (q) return; q = true; requestAnimationFrame(() => { q = false; injectSettings(); }); });
  function boot() { apply(); mo.observe(document.body, { childList: true, subtree: true }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  window.__LT = { apply, setPref, pref: readPref, openRoster };
})();
