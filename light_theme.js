/* Spinner TD beta.9a: light/dark theme (key spinner-td-theme) and bottom nav: Saves, Collection, Home, Lab, Locked. */
(function () {
  'use strict';
  const KEY = 'spinner-td-theme';
  const root = document.documentElement;
  const readPref = () => { try { const v = localStorage.getItem(KEY); return v === 'dark' || v === 'system' ? v : 'light'; } catch (e) { return 'light'; } };
  const sysDark = () => { try { return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches; } catch (e) { return false; } };
  function apply() {
    const pref = readPref();
    const theme = pref === 'system' ? (sysDark() ? 'dark' : 'light') : pref;
    root.setAttribute('data-theme', theme);
    root.setAttribute('data-theme-pref', pref);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'light' ? '#FAFAF7' : '#0b1020');
    paintNav();
  }
  function setPref(v) { try { localStorage.setItem(KEY, v); } catch (e) {} apply(); injectSettings(); }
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

  // ---------------- bottom nav ----------------
  const TABS = [
    ['saves', '💾', 'Saves'],
    ['collection', '🗂️', 'Collection'],
    ['home', '🏠', 'Home'],
    ['lab', '⚙️', 'Lab'],
    ['locked', '🔒', 'Locked'],
  ];
  let active = 'home';
  function accent() {
    try { const d = window.__DND; const sl = d && d.slots && d.slots(); const s = sl && sl.slots[sl.activeSlot]; const c = s && s.classId; return c === 'firewall_brute' ? '#EA580C' : c === 'sysadmin' ? '#16A34A' : '#9333EA'; } catch (e) { return '#9333EA'; }
  }
  function paintNav() {
    const nav = document.getElementById('bottomNavA4'); if (!nav) return;
    if (nav.dataset.lt !== '9a') {
      nav.innerHTML = TABS.map((t) => '<button type="button" data-ltnav="' + t[0] + '" class="' + (t[0] === 'locked' ? 'ltLocked' : '') + '"><span>' + t[1] + '</span><small>' + t[2] + '</small></button>').join('');
      nav.dataset.lt = '9a'; nav.classList.add('ltNav');
    }
    nav.style.setProperty('--lt-accent', accent());
    // beta.8d hid the old nav on the new home; the beta.9a bar shows on menu screens, not during a run or the intro.
    const b2 = document.getElementById('b2Overlay');
    const scr = document.getElementById('screen');
    const intro = document.querySelector('.std-intro');
    const inRun = (b2 && !b2.hidden) || (scr && scr.hidden) || !!intro || !!document.querySelector('#b2HwModal');
    if (nav.hidden === !inRun) nav.hidden = !!inRun;
    const ro = document.getElementById('ltRoster');
    const cur = ro ? 'collection' : active;
    nav.querySelectorAll('button[data-ltnav]').forEach((b) => b.classList.toggle('on', b.dataset.ltnav === cur));
  }
  let toastT = 0;
  function toast(msg) {
    let t = document.getElementById('ltToast');
    if (!t) { t = document.createElement('div'); t.id = 'ltToast'; document.body.appendChild(t); }
    t.textContent = msg; t.hidden = false;
    clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 2200);
  }
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function closeRoster() { const r = document.getElementById('ltRoster'); if (r) r.remove(); }
  function closeOtherViews() {
    ['coreLoadoutOverlayA4', 'coreArmoryA4'].forEach((id) => { const e = document.getElementById(id); if (e) e.hidden = true; });
    try { window.__V51 && window.__V51.closeViews && window.__V51.closeViews(); } catch (e) {}
  }
  function rosterHtml() {
    const B = window.__BETA2; if (!B) return '<p>Roster unavailable.</p>';
    // Read unit lists from the live tray definitions via a temporary state is not possible; use the exported roster if present.
    const data = B.roster ? B.roster() : null;
    if (!data) return '<p>Roster unavailable.</p>';
    let h = '';
    for (const g of data) {
      h += '<h3>' + esc(g.title) + '</h3>' + g.units.map((u) => '<div class="ltRow"><b>' + esc(u.name) + '</b><span>' + esc(u.cat) + '</span><small>' + esc(u.role) + ' · ' + u.cost + ' credits · range ' + esc(u.rl) + '</small></div>').join('');
    }
    return h;
  }
  function openRoster() {
    closeRoster();
    const r = document.createElement('div'); r.id = 'ltRoster';
    r.innerHTML = '<div class="ltRosterCard" role="dialog" aria-label="Collection"><button type="button" class="ltClose" data-ltclose="1">CLOSE</button><h2>Collection · Unit roster</h2>' + rosterHtml() + '</div>';
    r.addEventListener('click', (ev) => { if (ev.target === r || ev.target.closest('[data-ltclose]')) { closeRoster(); paintNav(); } });
    document.body.appendChild(r);
  }
  function go(tab) {
    if (tab === 'locked') { toast('Locked · Port 443 Daily Quest comes later'); return; }
    closeRoster();
    if (tab === 'collection') { closeOtherViews(); active = 'collection'; openRoster(); paintNav(); return; }
    active = tab;
    closeOtherViews();
    if (tab === 'home') { try { window.__TD.screen('home'); } catch (e) {} }
    else if (tab === 'saves') { try { window.__TD.screen('save'); } catch (e) {} }
    else if (tab === 'lab') { try { window.__TD.screen('home'); } catch (e) {} setTimeout(() => { try { window.__BETA2.openHw(); } catch (e) {} }, 60); }
    setTimeout(paintNav, 30);
  }
  document.addEventListener('click', (ev) => {
    const t = ev.target; if (!(t instanceof Element)) return;
    const b = t.closest('#bottomNavA4 [data-ltnav]');
    if (b) { ev.preventDefault(); ev.stopImmediatePropagation(); go(b.dataset.ltnav); return; }
    if (t.closest('#bottomNavA4')) { ev.stopImmediatePropagation(); }
  }, true);

  let q = false;
  const mo = new MutationObserver(() => { if (q) return; q = true; requestAnimationFrame(() => { q = false; paintNav(); injectSettings(); }); });
  function boot() { apply(); mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] }); mo.observe(document.getElementById('bottomNavA4') || document.body, { childList: true }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  window.__LT = { apply, setPref, pref: readPref };
})();
