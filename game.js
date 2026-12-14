/* Spinner TD v3: hero cards, rotating themes, Hero/Zombie sides
   Plain Canvas 2D, no libraries, no build step. Ad-free, offline, no tracking.
   Sections: constants/data, storage, questions+SRS, layout, sprites, mission sim, render, UI. */
'use strict';
(function () {
// ============================================================ constants & data
const SAVE_VER = 3, COLS = 9, ROWS = 12, STEP = 1 / 60, DAY_MS = 86400000;
const APP_VERSION = '3.0.0', BACKUP_SLOTS = 5, BACKUP_MIN_GAP = 10 * 60000;
const SRS_DAYS = [1, 3, 7, 14], MASTER_DAYS = 30;
const DPR = Math.min(2, window.devicePixelRatio || 1);
const CHARGE_CAP = 20, CHARGE_MAX_T = 5, OD_BASE = 5;
const DAYMUL = [1, 1.1, 1.22, 1.32, 1.42, 1.52, 1.65];
const $ = (s) => document.querySelector(s);

const UNITS = {
  rapid:  { arch: 'Rapid', cost: [50, 60, 110], dmg: [6, 9.5, 15], rate: [3, 3.6, 4.4], range: [2.2, 2.45, 2.75], },
  splash: { arch: 'Splash', cost: [85, 95, 170], dmg: [13, 22, 38], rate: [0.7, 0.8, 0.95], range: [2.4, 2.65, 2.95], radius: [0.9, 1.05, 1.25], },
  slow:   { arch: 'Slow/cold', cost: [70, 75, 135], slow: [0.3, 0.4, 0.5], cold: [2, 4, 7], rate: [0.9, 1.0, 1.15], range: [1.9, 2.15, 2.45], freeze: [0, 0, 0.15], },
  tank:   { arch: 'Tank', cost: [80, 70, 125], hp: [130, 220, 360], block: [2, 3, 4], dps: [3, 6, 10], },
};
const UNIT_ORDER = ['rapid', 'splash', 'slow', 'tank'];
const TARGET_MODES = ['First', 'Last', 'Strong', 'Close'];

// ---------- themes (data in themes.js) ----------
const THEMES = window.THEMES || [];
const THEME_BY_ID = Object.fromEntries(THEMES.map((t) => [t.id, t]));
const UNIT_COLOR = { rapid: '#34d1ff', splash: '#ff9f43', slow: '#b9f3ff', tank: '#f7b733' };
const ESTATS = {
  basic: { hp: 28, speed: 1.05, armor: 0, reward: 5, base: 1, atk: 6, r: 0.27 },
  fast:  { hp: 20, speed: 1.9, armor: 0, reward: 6, base: 1, atk: 4, r: 0.24 },
  heavy: { hp: 85, speed: 0.75, armor: 4, reward: 12, base: 2, atk: 10, r: 0.32 },
};
const EORDER = ['basic', 'fast', 'heavy'];
let TH = THEMES[0];          // theme of the running mission
let VIEW = THEMES[0];        // theme shown in menus
const eSkin = (type) => TH.enemies[type];
const uSkin = (type) => TH.units[type];
const uName = (type) => uSkin(type).name;
const eName = (type) => eSkin(type).name;
function weekIndex(d) { const x = d || new Date(); const day = Math.floor(Date.UTC(x.getFullYear(), x.getMonth(), x.getDate()) / DAY_MS); return Math.floor((day + 3) / 7); } // weeks start Monday
function weeklyTheme() { return THEMES[((weekIndex() % THEMES.length) + THEMES.length) % THEMES.length]; }
const missionById = (id) => { for (const t of THEMES) for (const m of t.missions) if (m.id === id) return { m, t }; return null; };
const themeOfMission = (id) => (missionById(id) || {}).t || THEMES[0];

// ---------- heroes ----------
const RARITY = { common: { w: 60, dups: 2, name: 'Common' }, rare: { w: 27, dups: 3, name: 'Rare' }, epic: { w: 10, dups: 4, name: 'Epic' }, legendary: { w: 3, dups: 5, name: 'Legendary' } };
const MAX_HLVL = 5;
const HERO_BY_ID = {};
for (const t of THEMES) for (const h of t.heroes) { h.theme = t.id; HERO_BY_ID[h.id] = h; }
const heroesOf = (th, side) => th.heroes.filter((h) => h.side === side);
const hlvl = (id) => (P.cards[id] ? P.cards[id].lvl : 0);
const heroScale = (id) => 1 + 0.15 * Math.max(0, hlvl(id) - 1);

const PERKS = [
  { id: 'overclock', br: 'Offense', name: 'Overclock', desc: '+2% tower damage per rank', max: 5 },
  { id: 'crit', br: 'Offense', name: 'Deep Inspection', desc: '+3% chance per rank to deal 2x damage', max: 5 },
  { id: 'burst', br: 'Offense', name: 'Long Burst', desc: '+0.5 s overdrive duration per rank', max: 4 },
  { id: 'budget', br: 'Economy', name: 'Seed Budget', desc: '+20 starting coins per rank', max: 5 },
  { id: 'bounty', br: 'Economy', name: 'Bounty', desc: '+5% coins per kill per rank', max: 5 },
  { id: 'bulk', br: 'Economy', name: 'Bulk License', desc: '-3% build and upgrade cost per rank', max: 5 },
  { id: 'redund', br: 'Defense', name: 'Redundancy', desc: '+1 starting life per rank', max: 3 },
  { id: 'queue', br: 'Defense', name: 'Deep Queue', desc: '+5% slow strength per rank', max: 4 },
  { id: 'failover', br: 'Defense', name: 'Failover', desc: 'Once per mission, the first breach costs no lives', max: 1 },
  { id: 'scholar', br: 'Study', name: 'Scholar', desc: '+15% study bonus coins per rank', max: 5 },
  { id: 'hint', br: 'Study', name: 'Elimination', desc: 'Study questions hide one wrong choice', max: 1 },
  { id: 'streak', br: 'Study', name: 'Streak Cache', desc: '+25 XP for every 3 correct answers in a row', max: 1 },
];
const PERK_BY_ID = Object.fromEntries(PERKS.map((p) => [p.id, p]));

const CARDS = [
  { id: 'rate', name: 'Burst Mode', desc: '+15% attack speed' },
  { id: 'dmg', name: 'Hardened Rules', desc: '+10% damage' },
  { id: 'radius', name: 'Wide Blast', desc: '+20% splash radius' },
  { id: 'slowdur', name: 'Deep Buffers', desc: '+30% slow duration' },
  { id: 'range', name: 'Long Haul', desc: '+10% tower range' },
  { id: 'coins', name: 'Budget Bump', desc: '+80 coins now' },
  { id: 'heal', name: 'Quick Repair', desc: '+3 lives now' },
  { id: 'honey', name: 'Reinforced Blockers', desc: 'Blockers +40% HP' },
  { id: 'bounty', name: 'Bug Bounty', desc: '+1 coin per kill' },
];

// ============================================================ DOM refs
const hudEl = $('#hud'), panelEl = $('#panel'), wrap = $('#boardWrap'), cv = $('#board'), ctx = cv.getContext('2d');
const spinCv = $('#spinner'), sctx = spinCv.getContext('2d'), spinLbl = $('#spinLbl'), spinWrap = $('#spinWrap');
const bannerEl = $('#banner'), infoEl = $('#info'), actionsEl = $('#actions'), screenEl = $('#screen');
const modalEl = $('#modal'), modalCard = $('#modalCard'), toastEl = $('#toast');
const hLives = $('#hLives span:last-child'), hCoins = $('#hCoins span:last-child'), hWave = $('#hWave'), hLvT = $('#hLvT'), hXp = $('#hXp'), bSpeed = $('#bSpeed');

// ============================================================ profile & storage
let P = newProfile();
function newProfile() {
  return { v: SAVE_VER, level: 1, xp: 0, totalXp: 0, pendingPicks: 0, unspent: 0, perks: {}, missions: {}, srs: {},
    stats: { answered: 0, correct: 0, byExam: {} }, streak: 0,
    settings: { spin: 'auto', autoOverdrive: true, diff: 'relaxed', sound: false, haptics: true, fps: false, theme: 'auto' },
    snapshot: null, savedAt: 0, created: Date.now(),
    cards: {}, heroes: { def: {}, atk: {} }, goals: {}, sets: {}, cosmetics: {}, flags: {},
    atkMissions: {}, stats2: { atkWins: 0, defWins: 0, cardsEarned: 0, ods: 0 } };
}
const pr = (id) => P.perks[id] || 0;
const hard = () => P.settings.diff === 'hard';
const xpNeed = (L) => Math.round(80 * Math.pow(L, 1.15));

const DB_NAME = 'spinner-td', DB_STORE = 'kv', LS_KEY = 'spinner-td-save';
let dbP = null;
function db() {
  if (!dbP) dbP = new Promise((res, rej) => {
    if (!('indexedDB' in window)) return rej(new Error('no idb'));
    const rq = indexedDB.open(DB_NAME, 1);
    rq.onupgradeneeded = () => rq.result.createObjectStore(DB_STORE);
    rq.onsuccess = () => res(rq.result);
    rq.onerror = () => rej(rq.error);
  });
  return dbP;
}
async function idbGet(k) { const d = await db(); return new Promise((res, rej) => { const r = d.transaction(DB_STORE).objectStore(DB_STORE).get(k); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
async function idbPut(k, v) { const d = await db(); return new Promise((res, rej) => { const t = d.transaction(DB_STORE, 'readwrite'); t.objectStore(DB_STORE).put(v, k); t.oncomplete = () => res(); t.onerror = () => rej(t.error); }); }
async function idbDel(k) { const d = await db(); return new Promise((res, rej) => { const t = d.transaction(DB_STORE, 'readwrite'); t.objectStore(DB_STORE).delete(k); t.oncomplete = () => res(); t.onerror = () => rej(t.error); }); }

let BACKUPS = [];          // [{slot, t, reason, summary, data}]
let lastBackupAt = 0, lastSavedAt = 0;

function saveNow() {
  P.savedAt = Date.now(); lastSavedAt = P.savedAt;
  const data = JSON.stringify(P);
  try { localStorage.setItem(LS_KEY, data); } catch (e) { /* quota or private mode */ }
  const w = idbPut('save', data).catch(() => {});
  maybeBackup(data);
  return w;
}
function summarize(p) {
  let stars = 0; for (const k in p.missions || {}) stars += (p.missions[k].stars || 0);
  for (const k in p.atkMissions || {}) stars += (p.atkMissions[k].stars || 0);
  return { level: p.level, stars, cards: Object.keys(p.cards || {}).length };
}
async function loadBackups() {
  try { const b = await idbGet('backups'); BACKUPS = Array.isArray(b) ? b.filter((x) => x && x.data) : []; } catch (e) { BACKUPS = []; }
  lastBackupAt = BACKUPS.reduce((m, b) => Math.max(m, b.t || 0), 0);
}
// Rotating ring of BACKUP_SLOTS snapshots. At most one automatic backup per BACKUP_MIN_GAP.
async function maybeBackup(data, force, reason) {
  const now = Date.now();
  if (!force && now - lastBackupAt < BACKUP_MIN_GAP) return false;
  if (!force && BACKUPS.length && BACKUPS.some((b) => b.data === data)) return false;
  const used = new Set(BACKUPS.map((b) => b.slot));
  let slot = -1;
  for (let i = 0; i < BACKUP_SLOTS; i++) if (!used.has(i)) { slot = i; break; }
  if (slot < 0) { BACKUPS.sort((a, b) => a.t - b.t); slot = BACKUPS[0].slot; BACKUPS.shift(); }
  BACKUPS.push({ slot, t: now, reason: reason || 'auto', summary: summarize(P), data });
  lastBackupAt = now;
  try { await idbPut('backups', BACKUPS); } catch (e) { /* ignore */ }
  return true;
}
// keep a copy of whatever was on disk before a migration or a restore, so nothing is ever lost
async function keepPreCopy(raw, reason) {
  if (!raw) return;
  try { await idbPut('pre-' + reason + '-' + Date.now(), raw); } catch (e) { /* ignore */ }
}

async function loadSave() {
  let a = null, b = null, aRaw = null, bRaw = null;
  try { aRaw = await idbGet('save'); if (aRaw) a = JSON.parse(aRaw); } catch (e) { /* fall through */ }
  try { bRaw = localStorage.getItem(LS_KEY); if (bRaw) b = JSON.parse(bRaw); } catch (e) { /* ignore */ }
  const best = (a && b) ? ((a.savedAt || 0) >= (b.savedAt || 0) ? a : b) : (a || b);
  await loadBackups();
  if (best && validProfile(best)) {
    const old = (best.v || 1) < SAVE_VER;
    if (old) await keepPreCopy(JSON.stringify(best), 'migrate-v' + (best.v || 1));
    P = migrateProfile(best);
    lastSavedAt = P.savedAt || 0;
    if (old) { await maybeBackup(JSON.stringify(P), true, 'after migration'); saveNow(); }
  }
}
function validProfile(o) { return o && typeof o === 'object' && (o.v === undefined || (Number.isFinite(o.v) && o.v <= SAVE_VER)) && Number.isFinite(o.level) && Number.isFinite(o.xp); }
function mergeProfile(o) {
  const d = newProfile();
  const p = Object.assign(d, o);
  p.settings = Object.assign(newProfile().settings, o.settings || {});
  p.stats = Object.assign(newProfile().stats, o.stats || {});
  p.stats2 = Object.assign(newProfile().stats2, o.stats2 || {});
  p.heroes = Object.assign({ def: {}, atk: {} }, o.heroes || {});
  p.perks = o.perks || {}; p.missions = o.missions || {}; p.srs = o.srs || {};
  p.cards = o.cards || {}; p.goals = o.goals || {}; p.sets = o.sets || {}; p.cosmetics = o.cosmetics || {}; p.flags = o.flags || {};
  p.atkMissions = o.atkMissions || {};
  return p;
}
// v1/v2 saves (SAVE_VER 1) -> v3. Everything is kept; new fields get defaults; cleared missions pay out their cards.
function migrateProfile(o) {
  const p = mergeProfile(o);
  if ((o.v || 1) < 3) {
    p.v = SAVE_VER;
    p.flags.migratedFrom = o.v || 1;
    for (const t of THEMES) for (const side of ['def', 'atk']) {
      const first = heroesOf(t, side).find((h) => h.rarity === 'common');
      if (first && !p.cards[first.id]) p.cards[first.id] = { lvl: 1, dup: 0, fresh: false };
      if (!p.heroes[side][t.id]) p.heroes[side][t.id] = first ? first.id : null;
    }
    const earned = [];
    for (const mid in p.missions) {
      const rec = p.missions[mid]; if (!rec || !rec.clears) continue;
      const th = themeOfMission(mid);
      earned.push(...grantCardsTo(p, 1, th.id, 'def'));
      if ((rec.stars || 0) >= 3) earned.push(...grantCardsTo(p, 1, th.id, 'def'));
    }
    p.flags.migrationCards = earned;
  }
  p.v = SAVE_VER;
  ensureStarters(p);
  return p;
}
function ensureStarters(pp) {
  const save = P; if (pp) P = pp;
  for (const t of THEMES) for (const side of ['def', 'atk']) {
    const list = heroesOf(t, side);
    const sel = P.heroes[side][t.id];
    if (!sel || !P.cards[sel] || !HERO_BY_ID[sel]) {
      const owned = list.find((h) => P.cards[h.id]);
      if (owned) P.heroes[side][t.id] = owned.id;
      else { const first = list.find((h) => h.rarity === 'common') || list[0]; if (first) { P.cards[first.id] = { lvl: 1, dup: 0, fresh: false }; P.heroes[side][t.id] = first.id; } }
    }
  }
  P = save;
}

// ============================================================ questions & spaced repetition
let QUESTIONS = [];
const Q_REQ = ['id', 'exam', 'examCode', 'objective', 'question', 'choices', 'answerIndex', 'explanation'];
function validQ(q) {
  if (!q || typeof q !== 'object') return false;
  for (const k of Q_REQ) if (q[k] === undefined) { console.warn('Question rejected (missing ' + k + '):', q.id); return false; }
  if (!['A+', 'Network+'].includes(q.exam)) { console.warn('Question rejected (exam):', q.id); return false; }
  if (!Array.isArray(q.choices) || q.choices.length < 2 || q.choices.length > 5) { console.warn('Question rejected (choices):', q.id); return false; }
  if (!Number.isInteger(q.answerIndex) || q.answerIndex < 0 || q.answerIndex >= q.choices.length) { console.warn('Question rejected (answerIndex >= choices.length):', q.id); return false; }
  return true;
}
async function loadQuestions() {
  try {
    const r = await fetch('questions.json', { cache: 'no-cache' });
    const j = await r.json();
    const arr = Array.isArray(j) ? j : (j.questions || []);
    const seen = new Set();
    QUESTIONS = arr.filter((q) => validQ(q) && !seen.has(q.id) && seen.add(q.id));
  } catch (e) { console.warn('Could not load questions.json', e); QUESTIONS = []; }
}
let lastQid = null;
function pickQuestion(tags) {
  if (!QUESTIONS.length) return null;
  const now = Date.now();
  const pool = QUESTIONS.filter((q) => q.id !== lastQid || QUESTIONS.length === 1);
  const due = pool.filter((q) => { const s = P.srs[q.id]; return s && s.due <= now; }).sort((a, b) => P.srs[a.id].due - P.srs[b.id].due);
  const fresh = pool.filter((q) => !P.srs[q.id]);
  const tagged = (arr) => { const t = arr.filter((q) => tags && q.tags && q.tags.some((x) => tags.includes(x))); return t.length ? t : arr; };
  let q = null;
  if (due.length) q = due[0];
  else if (fresh.length) { const f = tagged(fresh); q = f[(Math.random() * f.length) | 0]; }
  else {
    const learning = pool.filter((x) => !P.srs[x.id].mastered);
    const src = learning.length ? learning.sort((a, b) => P.srs[a.id].due - P.srs[b.id].due) : pool;
    q = learning.length ? src[0] : src[(Math.random() * src.length) | 0];
  }
  lastQid = q.id;
  return q;
}
function recordAnswer(q, correct) {
  const now = Date.now();
  const s = P.srs[q.id] || (P.srs[q.id] = { box: 0, due: 0, right: 0, wrong: 0, mastered: false, seen: 0 });
  s.seen++;
  if (correct) {
    s.right++;
    if (s.box >= 4) { s.mastered = true; s.due = now + MASTER_DAYS * DAY_MS; }
    else { s.box++; s.due = now + SRS_DAYS[s.box - 1] * DAY_MS; }
  } else { s.wrong++; s.box = 1; s.mastered = false; s.due = now + SRS_DAYS[0] * DAY_MS; }
  P.stats.answered++; if (correct) P.stats.correct++;
  const be = P.stats.byExam[q.exam] || (P.stats.byExam[q.exam] = { a: 0, c: 0 });
  be.a++; if (correct) be.c++;
  if (correct) { P.streak++; if (pr('streak') && P.streak % 3 === 0) { gainXp(25); toast('Streak Cache +25 XP', '#c6a8ff'); } }
  else P.streak = 0;
}

// ============================================================ cards, heroes, goals
const pendingCards = [];   // card results waiting to be shown (results screen / popups)
function rollRarity(themeId, side, minRarity) {
  const list = heroesOf(THEME_BY_ID[themeId], side);
  const order = ['common', 'rare', 'epic', 'legendary'];
  const minI = minRarity ? order.indexOf(minRarity) : 0;
  const pool = list.filter((h) => order.indexOf(h.rarity) >= minI);
  const luck = P.sets[themeId + '_' + side] ? 1.5 : 1; // completed sets slightly raise rare+ odds
  let total = 0; const ws = pool.map((h) => { const w = RARITY[h.rarity].w * (h.rarity === 'common' ? 1 : luck); total += w; return w; });
  let r = Math.random() * total;
  for (let i = 0; i < pool.length; i++) { r -= ws[i]; if (r <= 0) return pool[i]; }
  return pool[pool.length - 1];
}
// Adds a card to profile p. Duplicates fill an upgrade bar; full bar = hero level up (max 5).
function addCardTo(p, id) {
  const h = HERO_BY_ID[id]; if (!h) return null;
  const res = { id, isNew: false, levelUp: 0, dust: 0 };
  const c = p.cards[id];
  if (!c) { p.cards[id] = { lvl: 1, dup: 0, fresh: true }; res.isNew = true; return res; }
  if (c.lvl >= MAX_HLVL) { const xp = { common: 10, rare: 20, epic: 40, legendary: 80 }[h.rarity]; res.dust = xp; return res; }
  c.dup++;
  const need = RARITY[h.rarity].dups * c.lvl;
  if (c.dup >= need) { c.dup -= need; c.lvl++; res.levelUp = c.lvl; if (c.lvl >= MAX_HLVL) c.dup = 0; }
  return res;
}
function grantCardsTo(p, n, themeId, side, minRarity) {
  const out = [];
  for (let i = 0; i < n; i++) { const h = rollRarityFor(p, themeId, side, minRarity); const r = addCardTo(p, h.id); if (r) { out.push(r); p.stats2 = p.stats2 || { cardsEarned: 0 }; p.stats2.cardsEarned = (p.stats2.cardsEarned || 0) + 1; } }
  return out;
}
function rollRarityFor(p, themeId, side, minRarity) {
  const save = P; P = p; const h = rollRarity(themeId, side, minRarity); P = save; return h;
}
function grantCards(n, themeId, side, source, minRarity) {
  const bonus = P.sets[themeId + '_atk'] && THEME_BY_ID[themeId].setRewards.atk.kind === 'cards' ? THEME_BY_ID[themeId].setRewards.atk.v : 0;
  const res = grantCardsTo(P, n + (source === 'chest' ? bonus : 0), themeId, side, minRarity);
  for (const r of res) { r.source = source; if (r.dust) gainXp(r.dust); }
  pendingCards.push(...res);
  checkSets();
  return res;
}
function setComplete(themeId, side) { return heroesOf(THEME_BY_ID[themeId], side).every((h) => P.cards[h.id]); }
function checkSets() {
  for (const t of THEMES) for (const side of ['def', 'atk']) {
    const k = t.id + '_' + side;
    if (!P.sets[k] && setComplete(t.id, side)) {
      P.sets[k] = Date.now();
      const rw = t.setRewards[side];
      if (rw.kind === 'cosmetic') P.cosmetics[rw.id] = true;
      pendingCards.push({ setDone: k, name: t.name + ' ' + (side === 'def' ? t.defenderSide : t.attackerSide) + ' set complete!', reward: rw.name });
    }
  }
}
const setXpBonus = () => { let b = 0; for (const t of THEMES) for (const side of ['def', 'atk']) { const rw = t.setRewards[side]; if (rw.kind === 'xp' && P.sets[t.id + '_' + side]) b += rw.v; } return b; };
const selectedHero = (th, side) => { const id = P.heroes[side] && P.heroes[side][th.id]; return id && P.cards[id] ? HERO_BY_ID[id] : null; };

// ---------- goals ----------
function starsTotal(side) { let n = 0; const rec = side === 'atk' ? P.atkMissions : P.missions; for (const k in rec) n += rec[k].stars || 0; return n; }
function clearsTotal(side) { let n = 0; const rec = side === 'atk' ? P.atkMissions : P.missions; for (const k in rec) if (rec[k].clears) n++; return n; }
function themeCleared(t, side) { const rec = side === 'atk' ? P.atkMissions : P.missions; return t.missions.every((m) => rec[m.id] && rec[m.id].clears); }
function maxHeroLvl() { let m = 0; for (const k in P.cards) m = Math.max(m, P.cards[k].lvl); return m; }
function goalsList() {
  const g = [
    { id: 'first_def', name: 'First Stand', desc: 'Win a mission as Hero (defend)', cur: () => clearsTotal('def'), need: 1, rw: { xp: 50, cards: 1, side: 'def' } },
    { id: 'first_atk', name: 'Other Side', desc: 'Win a mission as Zombie (attack)', cur: () => clearsTotal('atk'), need: 1, rw: { xp: 50, cards: 1, side: 'atk' } },
    { id: 'stars10', name: 'Star Collector', desc: 'Earn 10 stars (either side)', cur: () => starsTotal('def') + starsTotal('atk'), need: 10, rw: { xp: 100, cards: 1 } },
    { id: 'stars30', name: 'Star Hoarder', desc: 'Earn 30 stars (either side)', cur: () => starsTotal('def') + starsTotal('atk'), need: 30, rw: { xp: 250, cards: 2, min: 'rare' } },
    { id: 'own6', name: 'Binder Starter', desc: 'Own 6 different hero cards', cur: () => Object.keys(P.cards).length, need: 6, rw: { xp: 100, cards: 1 } },
    { id: 'own12', name: 'Binder Buff', desc: 'Own 12 different hero cards', cur: () => Object.keys(P.cards).length, need: 12, rw: { xp: 200, cards: 2 } },
    { id: 'lvl3', name: 'Level Up', desc: 'Upgrade any hero to level 3', cur: () => maxHeroLvl(), need: 3, rw: { xp: 150, cards: 1, min: 'rare' } },
    { id: 'study25', name: 'Study Buddy', desc: 'Answer 25 study questions', cur: () => P.stats.answered, need: 25, rw: { xp: 100, cards: 1 } },
  ];
  for (const t of THEMES) {
    g.push({ id: 'clear_' + t.id + '_def', name: t.name + ': Defender', desc: 'Clear all 7 missions as Hero', cur: () => t.missions.filter((m) => P.missions[m.id] && P.missions[m.id].clears).length, need: 7, rw: { xp: 300, cards: 2, theme: t.id, side: 'def', min: 'rare' } });
    g.push({ id: 'clear_' + t.id + '_atk', name: t.name + ': Attacker', desc: 'Win all 7 missions as ' + t.attackerSide.replace(/s$/, ''), cur: () => t.missions.filter((m) => P.atkMissions[m.id] && P.atkMissions[m.id].clears).length, need: 7, rw: { xp: 300, cards: 2, theme: t.id, side: 'atk', min: 'rare' } });
  }
  g.push({ id: 'sets1', name: 'Set Complete', desc: 'Complete any card set', cur: () => Object.keys(P.sets).length, need: 1, rw: { xp: 200, cards: 1, min: 'epic' } });
  return g;
}
function checkGoals() {
  const done = [];
  for (const g of goalsList()) {
    if (P.goals[g.id] || g.cur() < g.need) continue;
    P.goals[g.id] = Date.now();
    gainXp(g.rw.xp);
    const th = g.rw.theme || weeklyTheme().id;
    const side = g.rw.side || (Math.random() < 0.5 ? 'def' : 'atk');
    const cards = grantCards(g.rw.cards, th, side, 'goal', g.rw.min);
    done.push({ goal: g.name, xp: g.rw.xp, cards });
  }
  return done;
}

// ============================================================ layout & canvas sizing
let tile = 40, boardW = 360, boardH = 480;
const bgCv = document.createElement('canvas');
function layout() {
  const W = wrap.clientWidth, H = wrap.clientHeight;
  if (!W || !H) return;
  const nt = Math.max(24, Math.floor(Math.min((W - 4) / COLS, (H - 4) / ROWS)));
  const changed = nt !== tile || cv.width !== nt * COLS * DPR;
  tile = nt; boardW = tile * COLS; boardH = tile * ROWS;
  cv.style.width = boardW + 'px'; cv.style.height = boardH + 'px';
  cv.style.left = Math.floor((W - boardW) / 2) + 'px'; cv.style.top = Math.max(0, H - boardH - 2) + 'px';
  if (changed) { cv.width = boardW * DPR; cv.height = boardH * DPR; spriteCache.clear(); }
  spinCv.width = 72 * DPR; spinCv.height = 72 * DPR;
  if (G) bakeBg();
}
window.addEventListener('resize', () => { layout(); if (G) render(); });

// ============================================================ sprite cache (offscreen canvases)
const spriteCache = new Map();
function sprite(key, size, draw) {
  let s = spriteCache.get(key);
  if (!s) {
    const c = document.createElement('canvas');
    const px = Math.ceil(size * DPR);
    c.width = c.height = px;
    const x = c.getContext('2d');
    x.scale(DPR, DPR);
    draw(x, size);
    s = { c, size };
    spriteCache.set(key, s);
  }
  return s;
}
function rr(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
function poly(x, cx, cy, r, n, rot) { x.beginPath(); for (let i = 0; i < n; i++) { const a = rot + i * Math.PI * 2 / n; const px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r; i ? x.lineTo(px, py) : x.moveTo(px, py); } x.closePath(); }

function drawTower(x, s, type, tier, skin) {
  const u = skin || uSkin(type), c = s / 2;
  if (type !== 'tank') {
    rr(x, s * 0.08, s * 0.08, s * 0.84, s * 0.84, s * 0.2);
    x.fillStyle = '#17224d'; x.fill();
    x.lineWidth = 1.5 + tier * 0.7; x.strokeStyle = u.color; x.globalAlpha = 0.5 + 0.25 * tier; x.stroke(); x.globalAlpha = 1;
    if (tier === 2) { x.shadowColor = u.color; x.shadowBlur = s * 0.25; x.stroke(); x.shadowBlur = 0; }
  }
  x.fillStyle = u.color; x.strokeStyle = u.color;
  if (type === 'rapid') {
    x.beginPath(); x.arc(c, c, s * 0.2, 0, Math.PI * 2); x.fill();
    x.strokeStyle = '#0b1530'; x.lineWidth = 1.5;
    for (let i = -1; i <= 1; i++) { x.beginPath(); x.moveTo(c - s * 0.13, c + i * s * 0.07); x.lineTo(c + s * 0.13, c + i * s * 0.07); x.stroke(); }
  } else if (type === 'splash') {
    poly(x, c, c, s * 0.24, 8, Math.PI / 8); x.fill();
    x.fillStyle = '#2a1606'; x.beginPath(); x.moveTo(c - s * 0.12, c - s * 0.09); x.lineTo(c + s * 0.12, c - s * 0.09); x.lineTo(c + s * 0.03, c + s * 0.04); x.lineTo(c + s * 0.03, c + s * 0.12); x.lineTo(c - s * 0.03, c + s * 0.12); x.lineTo(c - s * 0.03, c + s * 0.04); x.closePath(); x.fill();
  } else if (type === 'slow') {
    x.lineWidth = 2; x.lineCap = 'round';
    x.beginPath(); x.arc(c, c, s * 0.24, 0, Math.PI * 2); x.globalAlpha = 0.35; x.fill(); x.globalAlpha = 1;
    for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; x.beginPath(); x.moveTo(c - Math.cos(a) * s * 0.2, c - Math.sin(a) * s * 0.2); x.lineTo(c + Math.cos(a) * s * 0.2, c + Math.sin(a) * s * 0.2); x.stroke(); }
  } else {
    poly(x, c, c, s * 0.4, 6, Math.PI / 6); x.fillStyle = '#3a2a08'; x.fill(); x.lineWidth = 1.5 + tier; x.strokeStyle = u.color; x.stroke();
    poly(x, c, c, s * 0.24, 6, Math.PI / 6); x.fillStyle = u.color; x.fill();
    poly(x, c, c, s * 0.11, 6, Math.PI / 6); x.fillStyle = '#5a3d05'; x.fill();
    if (tier === 2) { x.shadowColor = u.color; x.shadowBlur = s * 0.25; poly(x, c, c, s * 0.4, 6, Math.PI / 6); x.stroke(); x.shadowBlur = 0; }
  }
  x.fillStyle = '#fff';
  for (let i = 0; i <= tier; i++) { x.beginPath(); x.arc(c + (i - tier / 2) * s * 0.13, s * 0.83, s * 0.04, 0, Math.PI * 2); x.fill(); }
}
function drawEnemy(x, s, type, elite, white, skin) {
  const d = skin || eSkin(type), c = s / 2, col = white ? '#ffffff' : d.color;
  const R = (s - 6) / 2;
  x.fillStyle = col;
  const eyes = (ex, ey, r) => { if (white) return; x.fillStyle = '#120a08'; x.beginPath(); x.arc(ex - r, ey, r * 0.45, 0, 7); x.arc(ex + r, ey, r * 0.45, 0, 7); x.fill(); x.fillStyle = col; };
  switch (d.shape) {
    case 'worm':
      for (let i = 2; i >= 0; i--) { x.globalAlpha = white ? 1 : 0.6 + i * 0.2; x.beginPath(); x.arc(c, c - R * 0.55 + i * R * 0.55, R * (0.42 + i * 0.08), 0, Math.PI * 2); x.fill(); }
      x.globalAlpha = 1; eyes(c, c + R * 0.62, R * 0.2); break;
    case 'dart':
      x.beginPath(); x.moveTo(c, c + R); x.lineTo(c - R * 0.9, c - R * 0.6); x.lineTo(c + R * 0.9, c - R * 0.6); x.closePath(); x.fill();
      if (!white) { x.fillStyle = '#0c2205'; x.beginPath(); x.arc(c, c - R * 0.1, R * 0.22, 0, 7); x.fill(); } break;
    case 'block':
      rr(x, c - R * 0.85, c - R * 0.85, R * 1.7, R * 1.7, R * 0.35); x.fill();
      if (!white) { x.lineWidth = Math.max(1.5, R * 0.18); x.strokeStyle = '#efe0ff'; rr(x, c - R * 0.62, c - R * 0.62, R * 1.24, R * 1.24, R * 0.22); x.stroke();
        x.fillStyle = '#2b1050'; x.font = 'bold ' + Math.round(R * 0.9) + 'px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('T', c, c + 1); } break;
    case 'zombie': // shambler: round head, arms out
      x.fillRect(c - R * 0.95, c - R * 0.05, R * 0.5, R * 0.22); x.fillRect(c + R * 0.45, c - R * 0.05, R * 0.5, R * 0.22);
      rr(x, c - R * 0.55, c - R * 0.1, R * 1.1, R * 1.0, R * 0.25); x.fill();
      x.beginPath(); x.arc(c, c - R * 0.38, R * 0.5, 0, 7); x.fill();
      eyes(c, c - R * 0.42, R * 0.22);
      if (!white) { x.strokeStyle = '#120a08'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(c - R * 0.2, c - R * 0.12); x.lineTo(c + R * 0.2, c - R * 0.1); x.stroke(); } break;
    case 'runner': // lean figure leaning forward
      x.save(); x.translate(c, c); x.rotate(0.35);
      rr(x, -R * 0.35, -R * 0.2, R * 0.7, R * 1.1, R * 0.25); x.fill();
      x.beginPath(); x.arc(R * 0.05, -R * 0.5, R * 0.4, 0, 7); x.fill();
      x.fillRect(-R * 0.9, -R * 0.05, R * 0.7, R * 0.18);
      x.restore(); eyes(c + R * 0.15, c - R * 0.5, R * 0.18); break;
    default: // brute
      rr(x, c - R * 0.95, c - R * 0.55, R * 1.9, R * 1.45, R * 0.4); x.fill();
      x.beginPath(); x.arc(c, c - R * 0.55, R * 0.4, 0, 7); x.fill();
      eyes(c, c - R * 0.58, R * 0.18);
      if (!white) { x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(c - R * 0.7, c + R * 0.25, R * 1.4, R * 0.18); }
  }
  if (elite && !white) { x.lineWidth = 2; x.strokeStyle = '#ffd24a'; x.shadowColor = '#ffd24a'; x.shadowBlur = 6; x.beginPath(); x.arc(c, c, R + 1, 0, Math.PI * 2); x.stroke(); x.shadowBlur = 0; }
}
const towerSprite = (type, tier) => sprite('t' + TH.id + type + tier + '@' + tile, tile, (x, s) => drawTower(x, s, type, tier));
function enemySprite(e, white) {
  const size = Math.ceil(e.r * 2 * tile + 6);
  return sprite('e' + TH.id + e.type + (e.elite ? 'E' : '') + (white ? 'W' : '') + '@' + size, size, (x, s) => drawEnemy(x, s, e.type, e.elite, white));
}
const frostSprite = (size) => sprite('frost@' + size, size, (x, s) => { x.strokeStyle = 'rgba(185,243,255,.85)'; x.lineWidth = 2; x.setLineDash([3, 3]); x.beginPath(); x.arc(s / 2, s / 2, s / 2 - 2, 0, 7); x.stroke(); });
const glowDot = (color, size) => sprite('g' + color + size, size, (x, s) => { const g = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); g.addColorStop(0, '#fff'); g.addColorStop(0.35, color); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, s, s); });

// ============================================================ hero card art (procedural, cached by the browser's canvas only when drawn in UI)
function drawHeroArt(x, s, h, locked) {
  const th = THEME_BY_ID[h.theme], rc = { common: '#b9c3e6', rare: '#4aa8ff', epic: '#c084fc', legendary: '#ffd24a' }[h.rarity];
  const body = locked ? '#2a3358' : h.art.body, dark = locked ? '#1a2140' : '#0d1226';
  rr(x, 1, 1, s - 2, s - 2, s * 0.12); const g = x.createLinearGradient(0, 0, 0, s); g.addColorStop(0, th.palette.tileA); g.addColorStop(1, th.palette.bg2); x.fillStyle = g; x.fill();
  x.lineWidth = Math.max(2, s * 0.035); x.strokeStyle = rc; x.stroke();
  const cx = s / 2, hy = s * 0.42, hr = s * 0.19;
  // shoulders
  x.fillStyle = body; x.beginPath(); x.moveTo(s * 0.2, s * 0.92); x.quadraticCurveTo(s * 0.22, s * 0.62, cx, s * 0.62); x.quadraticCurveTo(s * 0.78, s * 0.62, s * 0.8, s * 0.92); x.closePath(); x.fill();
  x.fillStyle = dark; x.globalAlpha = 0.35; x.beginPath(); x.moveTo(s * 0.42, s * 0.66); x.lineTo(cx, s * 0.8); x.lineTo(s * 0.58, s * 0.66); x.closePath(); x.fill(); x.globalAlpha = 1;
  // head
  x.fillStyle = locked ? '#3a446e' : (h.theme === 'zo' && h.side === 'atk') ? '#9fbf7a' : '#f1c9a5';
  x.beginPath(); x.arc(cx, hy, hr, 0, 7); x.fill();
  if (!locked) {
    x.fillStyle = '#1a120c'; x.beginPath(); x.arc(cx - hr * 0.38, hy - hr * 0.05, hr * 0.13, 0, 7); x.arc(cx + hr * 0.38, hy - hr * 0.05, hr * 0.13, 0, 7); x.fill();
    x.strokeStyle = '#1a120c'; x.lineWidth = Math.max(1, s * 0.018);
    x.beginPath(); if (h.side === 'atk') { x.moveTo(cx - hr * 0.35, hy + hr * 0.45); x.lineTo(cx + hr * 0.35, hy + hr * 0.38); } else { x.arc(cx, hy + hr * 0.2, hr * 0.4, 0.15 * Math.PI, 0.85 * Math.PI); } x.stroke();
  }
  // gear
  const gc = locked ? '#3a446e' : '#ffffff';
  x.fillStyle = body; x.strokeStyle = gc; x.lineWidth = Math.max(1.5, s * 0.025);
  switch (h.art.gear) {
    case 'headset': x.strokeStyle = body; x.lineWidth = s * 0.05; x.beginPath(); x.arc(cx, hy, hr * 1.1, Math.PI, 2 * Math.PI); x.stroke(); x.fillStyle = body; x.fillRect(cx + hr * 0.95, hy - hr * 0.1, s * 0.05, s * 0.06); break;
    case 'cap': x.fillStyle = body; x.beginPath(); x.arc(cx, hy - hr * 0.2, hr * 1.02, Math.PI, 2 * Math.PI); x.fill(); x.fillRect(cx - hr * 0.2, hy - hr * 0.3, hr * 1.6, hr * 0.18); break;
    case 'visor': x.fillStyle = locked ? '#3a446e' : '#34d1ff'; rr(x, cx - hr * 0.85, hy - hr * 0.3, hr * 1.7, hr * 0.42, hr * 0.15); x.fill(); break;
    case 'shield': x.fillStyle = locked ? '#3a446e' : '#ffd24a'; x.beginPath(); x.moveTo(cx, s * 0.7); x.lineTo(cx - s * 0.1, s * 0.76); x.lineTo(cx, s * 0.9); x.lineTo(cx + s * 0.1, s * 0.76); x.closePath(); x.fill(); break;
    case 'crown': x.fillStyle = locked ? '#3a446e' : '#ffd24a'; x.beginPath(); x.moveTo(cx - hr, hy - hr * 0.75); x.lineTo(cx - hr * 0.6, hy - hr * 1.35); x.lineTo(cx - hr * 0.25, hy - hr * 0.85); x.lineTo(cx, hy - hr * 1.5); x.lineTo(cx + hr * 0.25, hy - hr * 0.85); x.lineTo(cx + hr * 0.6, hy - hr * 1.35); x.lineTo(cx + hr, hy - hr * 0.75); x.closePath(); x.fill(); break;
    case 'cross': x.fillStyle = '#ff5d5d'; x.fillRect(cx - s * 0.03, s * 0.72, s * 0.06, s * 0.16); x.fillRect(cx - s * 0.08, s * 0.77, s * 0.16, s * 0.06); break;
    case 'star': x.fillStyle = locked ? '#3a446e' : '#ffd24a'; poly(x, cx, s * 0.8, s * 0.08, 5, -Math.PI / 2); x.fill(); break;
    case 'ghost': x.globalAlpha = 0.35; x.fillStyle = '#ffffff'; x.beginPath(); x.arc(cx, hy, hr * 1.25, Math.PI, 2 * Math.PI); x.fill(); x.globalAlpha = 1; break;
    case 'hook': x.strokeStyle = locked ? '#3a446e' : '#d9dde8'; x.lineWidth = s * 0.035; x.beginPath(); x.arc(cx + s * 0.2, s * 0.78, s * 0.08, -Math.PI * 0.2, Math.PI * 1.1); x.stroke(); break;
    case 'wrench': x.strokeStyle = locked ? '#3a446e' : '#d9dde8'; x.lineWidth = s * 0.045; x.beginPath(); x.moveTo(cx - s * 0.18, s * 0.88); x.lineTo(cx + s * 0.18, s * 0.72); x.stroke(); break;
    case 'bat': x.strokeStyle = locked ? '#3a446e' : '#a9743f'; x.lineWidth = s * 0.06; x.beginPath(); x.moveTo(cx - s * 0.22, s * 0.9); x.lineTo(cx + s * 0.2, s * 0.66); x.stroke(); break;
    case 'cleaver': x.fillStyle = locked ? '#3a446e' : '#d9dde8'; x.fillRect(cx + s * 0.1, s * 0.68, s * 0.16, s * 0.12); break;
    case 'pompom': x.fillStyle = locked ? '#3a446e' : '#ff8ac0'; for (const dx of [-0.24, 0.24]) { x.beginPath(); x.arc(cx + s * dx, s * 0.78, s * 0.07, 0, 7); x.fill(); } break;
  }
  if (locked) { x.fillStyle = '#c9d3f5'; x.font = 'bold ' + Math.round(s * 0.34) + 'px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('?', cx, s * 0.5); }
  // rarity gems
  const gems = { common: 1, rare: 2, epic: 3, legendary: 4 }[h.rarity];
  for (let i = 0; i < gems; i++) { x.fillStyle = rc; x.beginPath(); x.arc(cx + (i - (gems - 1) / 2) * s * 0.08, s * 0.07, s * 0.022, 0, 7); x.fill(); }
}

// ============================================================ pools
function pool(n, f) { const a = new Array(n); for (let i = 0; i < n; i++) a[i] = f(); return a; }
const enemies = pool(220, () => ({ active: false }));
const shots = pool(240, () => ({ active: false }));
const parts = pool(420, () => ({ active: false }));
const texts = pool(48, () => ({ active: false }));
function alloc(arr) { for (let i = 0; i < arr.length; i++) if (!arr[i].active) return arr[i]; return null; }
function clearPools() { for (const a of [enemies, shots, parts, texts]) for (const o of a) o.active = false; }

// ============================================================ mission state
let G = null, uid = 0;
const tmpPt = { x: 0, y: 0 };

function setupPath(m) {
  const pts = m.path.map(([c, r]) => ({ x: c + 0.5, y: r + 0.5 }));
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  const pathTiles = new Set();
  for (let i = 1; i < m.path.length; i++) {
    let [c0, r0] = m.path[i - 1]; const [c1, r1] = m.path[i];
    const dc = Math.sign(c1 - c0), dr = Math.sign(r1 - r0);
    while (true) { if (r0 >= 0 && r0 < ROWS && c0 >= 0 && c0 < COLS) pathTiles.add(c0 + ',' + r0); if (c0 === c1 && r0 === r1) break; c0 += dc; r0 += dr; }
  }
  const last = m.path[m.path.length - 1];
  return { pts, cum, len: cum[cum.length - 1], pathTiles, baseKey: last[0] + ',' + last[1], blocked: new Set(m.blocked.map(([c, r]) => c + ',' + r)) };
}
function pathPos(d, out) {
  const { pts, cum } = G.path;
  let i = 0; while (i < cum.length - 2 && d > cum[i + 1]) i++;
  const seg = cum[i + 1] - cum[i] || 1, t = Math.max(0, Math.min(1, (d - cum[i]) / seg));
  out.x = pts[i].x + (pts[i + 1].x - pts[i].x) * t; out.y = pts[i].y + (pts[i + 1].y - pts[i].y) * t;
  return out;
}
function distOnPath(x, y) {
  const { pts, cum } = G.path;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    const onX = Math.abs(a.x - b.x) < 1e-6 && Math.abs(x - a.x) < 1e-6 && y >= Math.min(a.y, b.y) - 1e-6 && y <= Math.max(a.y, b.y) + 1e-6;
    const onY = Math.abs(a.y - b.y) < 1e-6 && Math.abs(y - a.y) < 1e-6 && x >= Math.min(a.x, b.x) - 1e-6 && x <= Math.max(a.x, b.x) + 1e-6;
    if (onX || onY) return cum[i] + Math.hypot(x - a.x, y - a.y);
  }
  return 0;
}

function startMission(m, snap, side) {
  clearPools();
  TH = (snap && snap.theme && THEME_BY_ID[snap.theme]) || themeOfMission(m.id);
  spriteCache.clear();
  const atk = (snap ? snap.side : side) === 'atk';
  const hero = selectedHero(TH, atk ? 'atk' : 'def');
  const pass = hero ? hero.passive : null;
  const lives = atk ? 34 + 4 * m.day : (hard() ? 15 : 20) + pr('redund') + (pass && pass.id === 'lives' ? pass.v : 0);
  const coins = (atk ? 70 : 120) + (atk ? 0 : 20 * pr('budget')) + (pass && pass.id === 'budget' ? pass.v : 0);
  G = { m, th: TH, atk, heroId: hero ? hero.id : null, day: m.day, waveN: m.waves, wave: 0, state: 'pre', timer: atk ? 10 : 12, t: 0,
    coins, lives, startLives: lives, livesLost: 0, towers: [], occ: new Map(),
    spawnQ: [], qi: 0, waveT: 0, cards: {}, speed: 1, paused: false,
    charge: 0, od: 0, odMul: 0, odTotal: 1, failoverUsed: false, reviveUsed: false, studyUsed: false,
    kills: 0, shake: 0, flash: 0, sel: null, selTower: null, armed: null, path: setupPath(m), dirtyUi: true, spinV: 0.6, spinA: 0, fpsT: 0, fpsN: 0, fps: 0,
    buffs: {}, enemyBuffs: {}, tier: { basic: 0, fast: 0, heavy: 0 }, selType: 'basic', aiCd: 0, aiPlan: [], aiIdx: 0, deployed: 0, spawnedN: 0,
    recentDead: [], towersKilled: 0, armorStripped: false, baseDmg: 0 };
  if (snap) {
    G.wave = snap.wave; G.coins = snap.coins; G.lives = snap.lives; G.startLives = snap.startLives; G.livesLost = snap.livesLost;
    G.cards = snap.cards || {}; G.failoverUsed = !!snap.failoverUsed; G.reviveUsed = !!snap.reviveUsed; G.charge = snap.charge || 0;
    G.tier = Object.assign(G.tier, snap.tier || {}); G.armorStripped = !!snap.armorStripped; G.buffs = snap.buffs || {};
    for (const t of snap.towers) placeTower(t.type, t.c, t.r, true, t);
  } else if (atk) { buildAiDefense(); }
  applyThemeChrome();
  screenEl.hidden = true; closeModal();
  layout(); bakeBg(); takeSnapshot(); saveNow();
  updateBanner(); rebuildActions(); updateHud(true); refreshAutoOdBtn();
  toast(m.name + (atk ? ' · Attack' : ''), '#9fe6ff');
  startLoop();
}
function applyThemeChrome() {
  const pal = (G ? TH : VIEW).palette;
  document.documentElement.style.setProperty('--tint', pal.tint);
  document.documentElement.style.setProperty('--acc', pal.accent);
}
function takeSnapshot() {
  if (!G) return;
  P.snapshot = { mid: G.m.id, theme: TH.id, side: G.atk ? 'atk' : 'def', tier: G.tier, armorStripped: G.armorStripped, buffs: G.buffs, wave: G.wave, coins: G.coins, lives: G.lives, startLives: G.startLives, livesLost: G.livesLost, cards: G.cards,
    failoverUsed: G.failoverUsed, reviveUsed: G.reviveUsed, charge: G.charge,
    towers: G.towers.map((t) => ({ type: t.type, c: t.c, r: t.r, tier: t.tier, mode: t.mode, invested: t.invested })) };
}

function buildWave(day, w, N) {
  const g = [];
  const swarm = w % 4 === 0 && w < N;
  g.push({ type: 'basic', count: Math.round((3 + w * 1.6 + (day - 1) * 1.5) * (swarm ? 1.6 : 1)), gap: Math.max(0.42, (w === 1 ? 1.15 : 0.95 - w * 0.04) * (swarm ? 0.6 : 1)), start: 0 });
  if (day >= 2 && w >= 2) g.push({ type: 'fast', count: Math.round(1 + w * 0.85), gap: 0.75, start: 2.5 });
  if (day >= 4 && w >= 4 && w % 4 === 0) g.push({ type: 'fast', count: 4 + day, gap: 0.3, start: 6 });
  if (day >= 6 && w >= 5) g.push({ type: 'heavy', count: Math.round(w * 0.25), gap: 2.2, start: 8 });
  if (day >= 3 && w >= 3) g.push({ type: 'heavy', count: Math.max(1, Math.round(w * 0.45)), gap: 1.7, start: 4 });
  if (w === N) g.push({ type: day === 1 ? 'basic' : day === 2 ? 'fast' : 'heavy', count: 1, elite: true, start: 7, gap: 1 });
  if (day >= 7 && w === N) g.push({ type: 'heavy', count: 2, elite: true, start: 11, gap: 3 });
  const q = [];
  for (const gr of g) for (let i = 0; i < gr.count; i++) q.push({ t: gr.start + i * gr.gap, type: gr.type, elite: !!gr.elite });
  q.sort((a, b) => a.t - b.t);
  return q;
}
function startWave() {
  if (!G || G.state === 'wave') return;
  G.waveT = 0; G.state = 'wave';
  if (G.atk) { G.spawnQ = []; G.qi = 0; G.aiReinforced = false; }
  else { G.spawnQ = buildWave(G.day, G.wave + 1, G.waveN); G.qi = 0; }
  updateBanner(); updateHud(true);
  toast(G.atk ? 'Push ' + (G.wave + 1) + (G.wave + 1 === G.waveN ? ' · FINAL' : '') + ': deploy!' : 'Wave ' + (G.wave + 1) + (G.wave + 1 === G.waveN ? ' · FINAL' : ''), G.wave + 1 === G.waveN ? '#ffd24a' : '#e8eeff');
  sfx('wave');
}
function spawnEnemy(type, elite, dist) {
  const e = alloc(enemies); if (!e) return null;
  const d = ESTATS[type], w = Math.max(1, G.wave + 1);
  e.active = true; e.uid = ++uid; e.type = type; e.elite = !!elite; e.side = G.atk ? 'atk' : 'ai';
  e.stun = 0; e.marked = 0; e.shield = 0; e.aura = 0;
  if (G.atk) {
    const hpMul = (hard() ? 0.85 : 1) * (1 + 0.05 * G.wave);
    e.baseHp = d.hp * 2.0 * (1 + 0.08 * (G.day - 1)) * hpMul * (1 + 0.15 * (G.cards.ahp || 0)); e.baseSpeed = d.speed * (1 + passiveV('speed') / 100) * (1 + 0.1 * (G.cards.aspd || 0)); e.baseAtk = d.atk * 1.6;
    applyAtkTier(e); e.hp = e.maxHp;
    e.armor = d.armor + passiveV('armor'); e.reward = 0; e.base = elite ? 4 : d.base + (type === 'heavy' ? 1 : 0); 
  } else {
    const hpMul = (1 + 0.13 * (w - 1)) * DAYMUL[G.day - 1] * (hard() ? 1.55 : 1);
    e.maxHp = e.hp = d.hp * hpMul * (elite ? 7 : 1);
    e.speed = d.speed * (elite ? 0.8 : 1) * (hard() ? 1.1 : 1);
    e.armor = d.armor * (elite ? 1.5 : 1); e.atk = d.atk * (elite ? 3 : 1);
    e.reward = Math.round(d.reward * (elite ? 6 : 1)); e.base = elite ? 5 : d.base;
  }
  e.r = d.r * (elite ? 1.5 : 1) * (type === 'heavy' && eSkin('heavy').shape === 'brute' ? 1.1 : 1); e.color = eSkin(type).color; e.dist = dist || 0;
  e.siegeCd = 0; e.burnT = 0; e.burnD = 0; e.slowT = 0; e.slowP = 0; e.coldT = 0; e.coldD = 0; e.frozen = 0; e.hitT = 0; e.blockedBy = null; e.wob = Math.random() * 6.28; e.drops = elite && type === 'heavy' && !!eSkin('heavy').drops;
  pathPos(e.dist, e);
  return e;
}

// ---------- modifiers
const dmgMul = () => (G.atk ? 1 : 1 + 0.02 * pr('overclock')) * (1 + 0.1 * (G.cards.dmg || 0)) * (!G.atk && passiveV('dmg') ? 1 + passiveV('dmg') / 100 : 1);
const rateMul = () => (1 + 0.15 * (G.cards.rate || 0)) * (!G.atk && G.od > 0 ? 1 + G.odMul * (G.odPower === 'surge' ? 1 + (G.surgeMul || 0.6) : 1) : 1) * (G.atk ? (hard() ? 1.2 : 1) : 1);
const rangeMul = () => 1 + 0.1 * (G.cards.range || 0);
const costOf = (type, i) => Math.round(UNITS[type].cost[i] * (1 - 0.03 * pr('bulk')));
const tankMaxHp = (tier) => UNITS.tank.hp[tier] * (1 + 0.4 * (G.cards.honey || 0)) * (1 + passiveV('honeypot') / 100) * (G.atk ? (hard() ? 1.25 : 1) : 1);

// ---------- towers
function tileKind(c, r) {
  const k = c + ',' + r;
  if (c < 0 || r < 0 || c >= COLS || r >= ROWS) return 'out';
  if (G.path.blocked.has(k)) return 'blocked';
  if (k === G.path.baseKey) return 'base';
  if (G.path.pathTiles.has(k)) return 'path';
  return 'open';
}
function canPlace(type, c, r) {
  const k = tileKind(c, r);
  if (G.occ.has(c + ',' + r)) return 'occupied';
  if (type === 'tank') { if (k !== 'path') return uName('tank') + ' go on the path'; if (r < 0) return 'Too close to the entry'; if (G.towers.filter((t) => t.type === 'tank').length >= 2) return 'Max 2 ' + uName('tank'); return ''; }
  if (k === 'path') return 'Only ' + uName('tank') + ' go on the path';
  if (k !== 'open') return 'Can\u2019t build there';
  return '';
}
function placeTower(type, c, r, free, from) {
  const t = { type, c, r, x: c + 0.5, y: r + 0.5, tier: from ? from.tier : 0, cd: 0, mode: from ? from.mode : 0, invested: from ? from.invested : costOf(type, 0),
    angle: -Math.PI / 2, pop: 0.3, flash: 0, dead: 0, hp: 0, maxHp: 0, pd: 0, cap: 0, blockCount: 0 };
  if (!free) G.coins -= t.invested;
  if (type === 'tank') { t.maxHp = t.hp = tankMaxHp(t.tier); t.pd = distOnPath(t.x, t.y); t.cap = UNITS.tank.block[t.tier]; }
  else { t.maxHp = t.hp = 60 + 25 * G.day; }
  t.locked = 0; t.destroyed = false;
  G.towers.push(t); G.occ.set(c + ',' + r, t);
  if (!free) { burst(t.x, t.y, uSkin(type).color, 10, 2.2); ring(t.x, t.y, 0.6, uSkin(type).color); vib(12); sfx('place'); }
  return t;
}
function upgradeTower(t) {
  if (t.tier >= 2) return;
  const cst = costOf(t.type, t.tier + 1);
  if (G.coins < cst) { toast('Need ' + cst + ' coins', '#ff5d7a'); return; }
  G.coins -= cst; t.invested += cst; t.tier++; t.pop = 0.3;
  if (t.type === 'tank') { t.maxHp = tankMaxHp(t.tier); if (!t.dead) t.hp = t.maxHp; t.cap = UNITS.tank.block[t.tier]; }
  else if (G.atk) { t.maxHp = 60 + 25 * G.day + 30 * t.tier; if (!t.destroyed) t.hp = t.maxHp; }
  burst(t.x, t.y, '#ffffff', 14, 2.8); ring(t.x, t.y, 0.8, uSkin(t.type).color); vib(18); sfx('upgrade');
  G.dirtyUi = true;
}
function sellTower(t) {
  const refund = Math.floor(t.invested * 0.7);
  G.coins += refund; G.towers.splice(G.towers.indexOf(t), 1); G.occ.delete(t.c + ',' + t.r);
  if (t.type === 'tank') for (const e of enemies) if (e.active && e.blockedBy === t) e.blockedBy = null;
  floatText(t.x, t.y, '+' + refund, '#ffd24a'); burst(t.x, t.y, '#8f9dca', 10, 2);
  G.selTower = null; G.sel = null; G.dirtyUi = true; vib(10);
}

// ---------- fx helpers
function burst(x, y, color, n, spd) {
  for (let i = 0; i < n; i++) {
    const p = alloc(parts); if (!p) return;
    const a = Math.random() * 6.283, v = (0.6 + Math.random()) * (spd || 2.5);
    p.active = true; p.k = 0; p.x = x; p.y = y; p.vx = Math.cos(a) * v; p.vy = Math.sin(a) * v; p.life = p.max = 0.35 + Math.random() * 0.35; p.size = 0.05 + Math.random() * 0.06; p.color = color;
  }
}
function ring(x, y, r, color) { const p = alloc(parts); if (!p) return; p.active = true; p.k = 1; p.x = x; p.y = y; p.size = r; p.life = p.max = 0.4; p.color = color; }
function floatText(x, y, s, color) { const t = alloc(texts); if (!t) return; t.active = true; t.x = x; t.y = y; t.s = s; t.color = color; t.life = t.max = 0.9; }

// ---------- combat
function hurt(e, dmg, pierce) {
  if (!e.active) return;
  const armor = G.armorStripped && !G.atk ? 0 : e.armor;
  let d = pierce ? dmg : Math.max(dmg * 0.25, dmg - armor);
  if (e.marked > 0 && G.od > 0) d *= 1 + e.marked;
  e.hp -= d; if (!pierce) e.hitT = 0.07;
  if (e.hp <= 0) kill(e);
}
function kill(e) {
  e.active = false;
  const reward = G.atk ? 0 : Math.round((e.reward + (G.cards.bounty || 0)) * (1 + 0.05 * pr('bounty')));
  G.coins += reward; G.kills++;
  if (G.atk) { G.recentDead.push(e.type); if (G.recentDead.length > 12) G.recentDead.shift(); addCharge(0.6); }
  else addCharge(e.elite ? 6 : 1);
  burst(e.x, e.y, e.color, e.elite ? 30 : 9, e.elite ? 4 : 2.5);
  if (e.elite) { ring(e.x, e.y, 1.4, '#ffd24a'); G.shake = 0.25; vib(35); }
  if (reward) floatText(e.x, e.y - 0.2, '+' + reward, '#ffd24a');
  if (e.drops) { const dt = eSkin('heavy').drops; for (let i = 0; i < 6; i++) spawnEnemy(dt, false, Math.max(0, e.dist - i * 0.25)); toast(eSkin('heavy').dropText || (eName('heavy') + ' split up!'), eSkin('heavy').color); }
  else if (G.atk) { // attacker mode: a fallen attacker charges the meter a little
    addCharge(0.5);
  }
  sfx('kill');
}
function breach(e) {
  e.active = false;
  if (G.atk) {
    const dmg = e.base + (G.cards.abase || 0);
    G.lives -= dmg; G.baseDmg += dmg; G.shake = 0.25; G.flash = 0.3; addCharge(3); G.coins += 4;
    floatText(e.x, Math.min(ROWS - 0.5, e.y), '-' + dmg, '#ff9f43'); vib(20); sfx('breach');
    if (G.lives <= 0) { G.lives = 0; endMission(true); }
    return;
  }
  if (pr('failover') && !G.failoverUsed) { G.failoverUsed = true; toast('Failover blocked a breach', '#8ad1ff'); ring(e.x, e.y, 1, '#8ad1ff'); return; }
  G.lives -= e.base; G.livesLost += e.base; G.shake = 0.3; G.flash = 0.4; vib(45); sfx('breach');
  if (G.lives <= 0) { G.lives = 0; onDefeat(); }
}
function addCharge(n) {
  const cap = P.settings.spin === 'charge' ? CHARGE_CAP * CHARGE_MAX_T : CHARGE_CAP;
  G.charge = Math.min(cap, G.charge + n * (1 + passiveV('charge') / 100));
  G.spinV += 0.25 * n;
  if (autoFireOn() && G.charge >= CHARGE_CAP && G.od <= 0) { G.charge = 0; triggerOD(1); }
}
const odMultiplier = (t) => 1 + 0.5 * Math.sqrt(Math.min(CHARGE_MAX_T, t) - 1);
// Auto-fire only applies in Auto spin mode; Charge mode is always manual.
const autoFireOn = () => P.settings.spin === 'auto' && P.settings.autoOverdrive !== false;
const manualSpin = () => !autoFireOn();
function toggleAutoOD() {
  P.settings.autoOverdrive = P.settings.autoOverdrive === false;
  saveNow(); refreshAutoOdBtn();
  toast(P.settings.autoOverdrive ? 'Auto overdrive ON' : 'Auto overdrive OFF: spin to release', P.settings.autoOverdrive ? '#ffe28a' : '#8f9dca');
}
function refreshAutoOdBtn() {
  const b = document.getElementById('autoOdBtn'); if (!b) return;
  const on = P.settings.autoOverdrive !== false, charge = P.settings.spin === 'charge';
  b.textContent = charge ? 'Auto OD: n/a (Charge)' : 'Auto OD: ' + (on ? 'ON' : 'OFF');
  b.classList.toggle('on', on && !charge); b.classList.toggle('off', !on || charge);
  b.setAttribute('aria-pressed', String(on));
}
function releaseCharge() {
  if (!G || !manualSpin()) return;
  const t = G.charge / CHARGE_CAP;
  if (G.od > 0) { toast('Overdrive running', '#8f9dca'); return; }
  if (t < 1) { return; }
  G.charge = 0; triggerOD(odMultiplier(t));
}
function applySlow(e, t) {
  const u = UNITS.slow, elite = e.elite ? 0.6 : 1;
  const p = Math.min(0.75, u.slow[t.tier] * (1 + 0.05 * pr('queue'))) * elite;
  if (p >= e.slowP) e.slowP = p;
  e.slowT = Math.max(e.slowT, 1.6 * (1 + 0.3 * (G.cards.slowdur || 0)));
  e.coldD = Math.max(e.coldD, u.cold[t.tier] * dmgMul()); e.coldT = 2;
  if (u.freeze[t.tier] && Math.random() < u.freeze[t.tier]) e.frozen = e.elite ? 0.3 : 0.6;
}
function pickTarget(t, range) {
  const r2 = range * range; let best = null, bv = -Infinity;
  for (let i = 0; i < enemies.length; i++) {
    const e = enemies[i]; if (!e.active || e.y < -0.2) continue;
    const dx = e.x - t.x, dy = e.y - t.y, d2 = dx * dx + dy * dy; if (d2 > r2) continue;
    const v = t.mode === 0 ? e.dist : t.mode === 1 ? -e.dist : t.mode === 2 ? e.hp : -d2;
    if (v > bv) { bv = v; best = e; }
  }
  return best;
}
function fire(t, e, dmg) {
  const s = alloc(shots); if (!s) return;
  s.active = true; s.target = e; s.tuid = e.uid; s.dmg = dmg; s.x = t.x + Math.cos(t.angle) * 0.35; s.y = t.y + Math.sin(t.angle) * 0.35;
  s.tx = e.x; s.ty = e.y;
  if (t.type === 'rapid') { s.k = 0; s.speed = 12; s.color = uSkin('rapid').color; }
  else { s.k = 1; s.sx = s.x; s.sy = s.y; s.t = 0; s.T = 0.42; s.radius = UNITS.splash.radius[t.tier] * (1 + 0.2 * (G.cards.radius || 0)); s.color = uSkin('splash').color; }
}

// ---------- simulation step
function update(dt) {
  G.t += dt;
  if (G.state === 'pre' || G.state === 'gap') { G.timer -= dt; if (G.timer <= 0 && !G.atk) startWave(); if (G.timer <= -25 && G.atk) startWave(); }
  if (G.state === 'wave' && !G.atk) {
    G.waveT += dt;
    while (G.qi < G.spawnQ.length && G.spawnQ[G.qi].t <= G.waveT) { const s = G.spawnQ[G.qi++]; spawnEnemy(s.type, s.elite, 0); }
  }
  if (G.state === 'wave' && G.atk) {
    G.waveT += dt;
    G.coins += (2.2 + 0.35 * G.day) * dt;   // budget trickle
  }
  updateBuffs(dt);
  if (G.od > 0) { G.od -= dt; if (G.od <= 0) { G.od = 0; G.odMul = 0; G.odPower = null; } }
  if (G.shake > 0) G.shake -= dt; if (G.flash > 0) G.flash -= dt;

  // tanks: count current blockers
  for (const t of G.towers) if (t.type === 'tank') t.blockCount = 0;
  for (let i = 0; i < enemies.length; i++) { const e = enemies[i]; if (e.active && e.blockedBy) { if (e.blockedBy.dead > 0 || !G.occ.has(e.blockedBy.c + ',' + e.blockedBy.r)) e.blockedBy = null; else e.blockedBy.blockCount++; } }

  let alive = 0;
  for (let i = 0; i < enemies.length; i++) {
    const e = enemies[i]; if (!e.active) continue;
    if (e.hitT > 0) e.hitT -= dt;
    if (e.coldT > 0) { e.coldT -= dt; if (e.coldT <= 0) e.coldD = 0; else { hurt(e, e.coldD * dt, true); if (!e.active) continue; } }
    if (e.slowT > 0) { e.slowT -= dt; if (e.slowT <= 0) e.slowP = 0; }
    alive++;
    if (e.frozen > 0) { e.frozen -= dt; continue; }
    if (e.stun > 0) { e.stun -= dt; continue; }
    if (e.burnT > 0) { e.burnT -= dt; hurt(e, e.burnD * dt, true); if (!e.active) continue; }
    const bt = e.blockedBy;
    if (bt) {
      bt.hp -= e.atk * dt;
      hurt(e, UNITS.tank.dps[bt.tier] * dmgMul() * (G.atk ? 0.85 : 1) * dt, true);
      if (bt.hp <= 0 && bt.dead <= 0) tankDown(bt);
      continue;
    }
    if (G.atk && e.siegeCd !== undefined) siegeTick(e, dt);
    const mv = e.speed * (1 - e.slowP) * (G.atk && G.od > 0 ? 1 + G.odMul * (G.odPower === 'rally' ? G.rallyMul || 0.8 : 1) : 1) * dt;
    let blocked = false;
    for (let k = 0; k < G.towers.length; k++) {
      const t = G.towers[k]; if (t.type !== 'tank' || t.dead > 0 || t.blockCount >= t.cap) continue;
      const stop = t.pd - 0.32 - t.blockCount * 0.14;
      if (e.dist <= stop + 1e-4 && e.dist + mv >= stop) { e.dist = stop; e.blockedBy = t; t.blockCount++; blocked = true; break; }
    }
    if (!blocked) e.dist += mv;
    if (e.dist >= G.path.len) { breach(e); if (G.state === 'down') return; continue; }
    pathPos(e.dist, e);
  }

  for (let k = 0; k < G.towers.length; k++) updTower(G.towers[k], dt);

  for (let i = 0; i < shots.length; i++) {
    const s = shots[i]; if (!s.active) continue;
    if (s.k === 0) {
      const tgt = s.target, ok = tgt.active && tgt.uid === s.tuid;
      if (ok) { s.tx = tgt.x; s.ty = tgt.y; }
      const dx = s.tx - s.x, dy = s.ty - s.y, d = Math.hypot(dx, dy), stp = s.speed * dt;
      if (d <= stp + 0.12) { s.active = false; if (ok) { hurt(tgt, s.dmg); sparks(s.tx, s.ty, s.color, 3); } }
      else { s.x += dx / d * stp; s.y += dy / d * stp; }
    } else {
      s.t += dt;
      const f = Math.min(1, s.t / s.T); s.x = s.sx + (s.tx - s.sx) * f; s.y = s.sy + (s.ty - s.sy) * f;
      if (f >= 1) {
        s.active = false; const r2 = s.radius * s.radius;
        for (let j = 0; j < enemies.length; j++) { const e = enemies[j]; if (!e.active) continue; const dx = e.x - s.tx, dy = e.y - s.ty; if (dx * dx + dy * dy <= r2) hurt(e, s.dmg); }
        ring(s.tx, s.ty, s.radius, s.color); sparks(s.tx, s.ty, s.color, 8);
      }
    }
  }
  for (let i = 0; i < parts.length; i++) { const p = parts[i]; if (!p.active) continue; p.life -= dt; if (p.life <= 0) { p.active = false; continue; } if (p.k === 0) { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.92; p.vy *= 0.92; } }
  for (let i = 0; i < texts.length; i++) { const t = texts[i]; if (!t.active) continue; t.life -= dt; t.y -= 0.9 * dt; if (t.life <= 0) t.active = false; }

  if (G.state === 'wave' && G.qi >= G.spawnQ.length && alive === 0) waveCleared();
  // a push ends when nothing is left on the path and either no more units were sent for a few seconds, or the push time cap is hit
  if (G.state === 'wave' && G.atk && ((alive === 0 && G.waveT > 3 && (G.t - (G.lastDeployT || 0) > 5 || G.waveT > 50)) || (G.waveT > 60 && G.t - (G.lastDeployT || 0) > 8) || G.waveT > 90)) waveCleared();
}
function sparks(x, y, color, n) { burst(x, y, color, n, 1.8); }
// attacker mode: units passing a defense within reach claw at it (blockers are fought when blocking)
const SIEGE_DPS = { basic: 5, fast: 3.5, heavy: 11 };
function siegeTick(e, dt) {
  e.siegeCd -= dt; if (e.siegeCd > 0) return;
  e.siegeCd = 0.25;
  let best = null, bd = 1.35 * 1.35;
  for (const t of G.towers) {
    if (t.dead > 0 || t.destroyed) continue;
    const dx = t.x - e.x, dy = t.y - e.y, d2 = dx * dx + dy * dy;
    if (d2 < bd && !(t.type === 'tank' && e.blockedBy === t)) { bd = d2; best = t; }
  }
  if (best) { hurtTower(best, (1 + 0.3 * (G.cards.asiege || 0)) * SIEGE_DPS[e.type] * ((e.atk || 6) / (ESTATS[e.type].atk * 1.6)) * 0.25); sparks(best.x, best.y, e.color, 1); }
}
function updTower(t, dt) {
  if (t.pop > 0) t.pop -= dt; if (t.flash > 0) t.flash -= dt;
  if (t.type === 'tank') { if (t.locked > 0) t.locked -= dt; if (t.dead > 0) { t.dead -= dt; if (t.dead <= 0) { t.dead = 0; t.destroyed = false; t.hp = t.maxHp; t.pop = 0.3; ring(t.x, t.y, 0.7, uSkin('tank').color); } } return; }
  if (t.destroyed) { t.dead -= dt; if (t.dead <= 0) { t.destroyed = false; t.dead = 0; t.hp = t.maxHp; t.pop = 0.3; ring(t.x, t.y, 0.7, '#ffffff'); } return; }
  if (t.locked > 0) { t.locked -= dt; return; }
  t.cd -= dt * rateMul();
  if (t.cd > 0) return;
  const u = UNITS[t.type], range = u.range[t.tier] * rangeMul();
  if (t.type === 'slow') {
    let any = false; const r2 = range * range;
    for (let i = 0; i < enemies.length; i++) { const e = enemies[i]; if (!e.active || e.y < -0.2) continue; const dx = e.x - t.x, dy = e.y - t.y; if (dx * dx + dy * dy <= r2) { any = true; applySlow(e, t); } }
    if (any) { t.cd = 1 / u.rate[t.tier]; ring(t.x, t.y, range, 'rgba(185,243,255,0.6)'); t.flash = 0.15; } else t.cd = 0;
    return;
  }
  const e = pickTarget(t, range);
  if (!e) { t.cd = 0; return; }
  t.angle = Math.atan2(e.y - t.y, e.x - t.x); t.cd = 1 / u.rate[t.tier]; t.flash = 0.06;
  let dmg = u.dmg[t.tier] * dmgMul() * (G.atk ? 0.85 : 1); if (!G.atk && Math.random() < 0.03 * pr('crit')) dmg *= 2;
  fire(t, e, dmg);
}
function tankDown(t) {
  t.dead = UNITS.tank.respawn || 10; t.hp = 0; burst(t.x, t.y, uSkin('tank').color, 16, 3); ring(t.x, t.y, 0.9, '#ff5d7a'); vib(25); sfx('tank');
  for (let i = 0; i < enemies.length; i++) if (enemies[i].active && enemies[i].blockedBy === t) enemies[i].blockedBy = null;
}
UNITS.tank.respawn = 10;

function waveCleared() {
  G.wave++;
  if (G.atk) {
    if (G.wave >= G.waveN) { endMission(false); return; }   // pushes used up, base still standing
    const bonus = 25 + 6 * G.wave + 3 * G.day;
    G.coins += bonus; G.deployed = 0;
    G.aiBudget = (G.aiBudget || 0) + 30 + 12 * G.day + (hard() ? 20 : 0);
    aiBuild();
    floatText(4.5, 5.5, 'Push over +' + bonus, '#ffd24a');
    G.state = 'gap'; G.timer = 12; G.studyUsed = false;
    takeSnapshot(); saveNow();
    updateBanner(); updateHud(true); sfx('clear');
    if (G.wave % 3 === 0) showCardPick();
    return;
  }
  const bonus = 15 + 4 * G.wave;
  G.coins += bonus;
  if (G.wave >= G.waveN) { endMission(true); return; }
  floatText(4.5, 5.5, 'Wave clear +' + bonus, '#5dff9b');
  G.state = 'gap'; G.timer = hard() ? 6 : 8; G.studyUsed = false;
  takeSnapshot(); saveNow();
  updateBanner(); updateHud(true); sfx('clear');
  if (G.wave % 3 === 0) showCardPick();
}
function callEarly() {
  if (!G || (G.state !== 'gap' && G.state !== 'pre')) return;
  if (G.atk) { startWave(); return; }
  const b = Math.ceil(G.timer) * 2;
  if (b > 0) { G.coins += b; floatText(4.5, 1.2, '+' + b + ' early', '#ffd24a'); }
  startWave();
}

// ============================================================ attacker mode ("Zombie" side)
const ATK_COST = { basic: 10, fast: 14, heavy: 28 };
const ATK_UPG = { basic: [30, 55], fast: [35, 60], heavy: [45, 80] };
const ATK_TIER_HP = [1, 1.45, 2.0], ATK_TIER_SPD = [1, 1.05, 1.1], ATK_TIER_ATK = [1, 1.35, 1.75];
const heroOf = () => (G && G.heroId ? HERO_BY_ID[G.heroId] : null);
const passiveV = (id) => { const h = heroOf(); return h && h.passive.id === id ? h.passive.v : 0; };
function atkCost(type) { return Math.max(1, Math.round(ATK_COST[type] * (1 - passiveV('cheap') / 100) * Math.max(0.5, 1 - 0.1 * ((G && G.cards.acheap) || 0)))); }
const atkUpgCost = (type) => ATK_UPG[type][G.tier[type]];

function mulberry(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function buildAiDefense() {
  const day = G.day, rnd = mulberry(day * 7919 + THEMES.indexOf(TH) * 104729 + 17);
  const open = [], path = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const k = tileKind(c, r); if (k === 'open') open.push([c, r]); else if (k === 'path' && r > 0 && r < ROWS - 1) path.push([c, r]); }
  const cover = (c, r) => path.filter(([pc, pr]) => (pc - c) ** 2 + (pr - r) ** 2 <= 2.3 * 2.3).length;
  open.sort((a, b) => cover(b[0], b[1]) - cover(a[0], a[1]) || rnd() - 0.5);
  const n = 4 + day;
  const types = ['rapid', 'splash', 'slow', 'rapid', 'splash', 'rapid', 'slow', 'splash', 'rapid', 'splash'];
  for (let i = 0; i < n && i < open.length; i++) {
    const [c, r] = open[i];
    const t = placeTower(types[i % types.length], c, r, true);
    t.tier = day >= 5 && i < 4 ? 2 : day >= 2 && i < 5 ? 1 : 0;
    t.ai = true;
  }
  if (day >= 3) {
    const spots = path.slice().sort((a, b) => rnd() - 0.5);
    let placed = 0;
    for (const [c, r] of spots) { if (placed >= (day >= 6 ? 2 : 1)) break; if (G.occ.has(c + ',' + r)) continue; const t = placeTower('tank', c, r, true); t.tier = day >= 5 ? 1 : 0; t.maxHp = t.hp = tankMaxHp(t.tier); t.ai = true; placed++; }
  }
}
function aiBuild() {
  // AI spends its saved income between waves: upgrades first, then new towers
  let budget = G.aiBudget || 0;
  const ups = G.towers.filter((t) => t.tier < 2).sort((a, b) => a.tier - b.tier);
  for (const t of ups) { const c = UNITS[t.type].cost[t.tier + 1]; if (budget >= c) { budget -= c; t.tier++; t.pop = 0.3; if (t.type === 'tank') { t.maxHp = tankMaxHp(t.tier); t.hp = t.maxHp; t.cap = UNITS.tank.block[t.tier]; } else { t.maxHp = 60 + 25 * G.day + 30 * t.tier; if (!t.destroyed) t.hp = t.maxHp; } ring(t.x, t.y, 0.7, '#ffffff'); } }
  // then build new defenses on the best free tiles
  const open = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (tileKind(c, r) === 'open' && !G.occ.has(c + ',' + r)) open.push([c, r]);
  const tmpP = {}; const cover = (c, r) => { let n = 0; for (let d = 0; d < G.path.len; d += 0.5) { const q = pathPos(d, tmpP); if ((q.x - c - 0.5) ** 2 + (q.y - r - 0.5) ** 2 <= 2.3 * 2.3) n++; } return n; };
  open.sort((a, b) => cover(b[0], b[1]) - cover(a[0], a[1]));
  const types = ['rapid', 'splash', 'slow'];
  let i = 0;
  while (budget >= 85 && open.length && G.towers.length < 14) {
    const [c, r] = open.shift(); const type = types[(G.wave + i++) % 3]; const c2 = UNITS[type].cost[0];
    if (budget < c2) continue;
    budget -= c2; const t = placeTower(type, c, r, true); t.ai = true; ring(t.x, t.y, 0.8, '#ffffff');
  }
  G.aiBudget = budget;
}
function deployAttacker(type) {
  if (!G || !G.atk || G.state === 'done' || G.state === 'down') return false;
  const c = atkCost(type);
  if (G.coins < c) { toast('Need ' + c + ' ' + currency(), '#ff5d7a'); return false; }
  G.coins -= c; G.deployed++; G.lastDeployT = G.t;
  const e = spawnEnemy(type, false, 0);
  if (e) { e.side = 'atk'; burst(e.x, Math.max(0.2, e.y), e.color, 5, 1.5); }
  if (G.state === 'pre' || G.state === 'gap') { G.state = 'wave'; G.waveT = 0; updateBanner(); }
  vib(8); sfx('place'); G.dirtyUi = true;
  return !!e;
}
function upgradeAttacker(type) {
  if (G.tier[type] >= 2) return;
  const c = atkUpgCost(type);
  if (G.coins < c) { toast('Need ' + c + ' ' + currency(), '#ff5d7a'); return; }
  G.coins -= c; G.tier[type]++;
  for (const e of enemies) if (e.active && e.type === type) { const f = e.hp / e.maxHp; applyAtkTier(e); e.hp = e.maxHp * f; }
  toast(eName(type) + ' upgraded to T' + (G.tier[type] + 1), '#5dff9b'); vib(18); sfx('upgrade'); G.dirtyUi = true;
}
function applyAtkTier(e) {
  const k = G.tier[e.type];
  e.maxHp = e.baseHp * ATK_TIER_HP[k]; e.speed = e.baseSpeed * ATK_TIER_SPD[k]; e.atk = e.baseAtk * ATK_TIER_ATK[k];
}
const currency = () => (G && G.atk ? (TH.id === 'zo' ? 'biomass' : 'credits') : 'coins');

function aiTowerFire(t, e, dmg) {
  const s = alloc(shots); if (!s) return;
  fire(t, e, dmg);
  if (t.type === 'splash' && s.active) s.radius *= 0.75;
}
function hurtTower(t, dmg) {
  if (t.dead > 0 || t.destroyed) return;
  if (t.type === 'tank') { t.hp -= dmg; if (t.hp <= 0) tankDown(t); return; }
  t.hp -= dmg;
  if (t.hp <= 0) {
    t.destroyed = true; t.dead = 12; t.hp = 0; G.towersKilled++;
    burst(t.x, t.y, uSkin(t.type).color, 16, 3); ring(t.x, t.y, 0.9, '#ff5d7a');
    const refund = 6 + 3 * t.tier; G.coins += refund; floatText(t.x, t.y, '+' + refund, '#ffd24a'); addCharge(3);
    sfx('tank');
  }
}

// ============================================================ hero overdrive powers
function updateBuffs(dt) {
  const B = G.buffs, E = G.enemyBuffs;
  for (const k in B) if (B[k] > 0) { B[k] -= dt; if (B[k] <= 0) B[k] = 0; }
  for (const k in E) if (E[k] > 0) { E[k] -= dt; if (E[k] <= 0) E[k] = 0; }
}
function eachEnemy(f) { for (let i = 0; i < enemies.length; i++) { const e = enemies[i]; if (e.active) f(e); } }
const pw = (h, m) => h.power.base * heroScale(h.id) * m;
function triggerOD(m) {
  G.od = G.odTotal = OD_BASE + 0.5 * pr('burst'); G.odMul = m; G.spinV += 14;
  G.odPower = null; P.stats2.ods = (P.stats2.ods || 0) + 1;
  const h = heroOf();
  if (h) { G.odPower = h.power.id; castPower(h, m); toast(h.power.name.toUpperCase() + ' x' + m.toFixed(2), '#ffd24a'); }
  else toast('OVERDRIVE x' + m.toFixed(2), '#ffd24a');
  vib(30); sfx('od');
  const col = h ? h.art.body : '#ffd24a';
  ring(4.5, 6, 5, col); G.shake = Math.max(G.shake, 0.15);
  for (const t of G.towers) ring(t.x, t.y, 0.7, col);
}
function castPower(h, m) {
  const id = h.power.id, v = pw(h, m);
  switch (id) {
    // ---- defenders
    case 'surge': G.surgeMul = v / 100; break;
    case 'patch':
      eachEnemy((e) => { hurt(e, v); burst(e.x, e.y, '#8ad1ff', 4, 2); });
      for (const t of G.towers) if (t.type === 'tank' && !t.dead) t.hp = t.maxHp;
      break;
    case 'hunt': {
      const list = []; eachEnemy((e) => list.push(e));
      list.sort((a, b) => b.hp - a.hp);
      for (const e of list.slice(0, Math.max(3, Math.round(3 * m)))) { e.marked = Math.max(e.marked, v / 100); ring(e.x, e.y, 0.5, '#c084fc'); }
      break;
    }
    case 'lockdown':
      eachEnemy((e) => { e.frozen = Math.max(e.frozen, v * (e.elite ? 0.6 : 1)); });
      G.armorStripped = true;
      break;
    case 'flare':
      eachEnemy((e) => { e.burnT = 4; e.burnD = v / 4; e.slowP = Math.max(e.slowP, 0.35); e.slowT = Math.max(e.slowT, 4); });
      break;
    case 'aid':
      G.lives += Math.round(v);
      for (const t of G.towers) if (t.type === 'tank' && !t.dead) t.hp = t.maxHp;
      floatText(4.5, 10.5, '+' + Math.round(v) + ' lives', '#5dff9b');
      break;
    case 'deadeye':
      eachEnemy((e) => { if (e.elite) hurt(e, v * 1.2, true); else if (e.hp <= e.maxHp * v / 100) { e.hp = 0; kill(e); } else hurt(e, v * 0.4, true); });
      break;
    case 'shock':
      eachEnemy((e) => { e.stun = Math.max(e.stun, v * (e.elite ? 0.6 : 1)); e.dist = Math.max(0, e.dist - 1.5); if (e.blockedBy) e.blockedBy = null; pathPos(e.dist, e); burst(e.x, e.y, '#ff9f43', 5, 2.5); });
      break;
    // ---- attackers
    case 'flood': case 'infect': {
      const n = Math.round(v);
      for (let i = 0; i < n; i++) { const e = spawnEnemy(id === 'infect' && i % 3 === 2 ? 'fast' : 'basic', false, 0); if (e) e.dist = -i * 0.3; }
      break;
    }
    case 'creds':
      for (const t of G.towers) if (!t.destroyed) t.locked = Math.max(t.locked, v);
      break;
    case 'encrypt':
      for (const t of G.towers) if (t.type === 'tank' && !t.dead) { t.locked = 0; tankDown(t); t.dead = Math.max(t.dead, v); }
      G.coins += Math.round(20 * m);
      break;
    case 'lateral':
      eachEnemy((e) => { burst(e.x, e.y, '#c084fc', 5, 2); e.dist = Math.min(G.path.len - 0.2, e.dist + v); if (e.blockedBy) e.blockedBy = null; pathPos(e.dist, e); ring(e.x, e.y, 0.5, '#c084fc'); });
      break;
    case 'rally': G.rallyMul = v / 100; break;
    case 'cleave':
      for (const t of G.towers) { hurtTower(t, v); burst(t.x, t.y, '#b5533c', 5, 2); }
      break;
    case 'rise': {
      const n = Math.min(G.recentDead.length, Math.round(v));
      for (let i = 0; i < n; i++) { const type = G.recentDead.pop(); const e = spawnEnemy(type, false, 0); if (e) e.dist = -i * 0.3; }
      break;
    }
  }
}

// ============================================================ main loop
let rafId = 0, lastT = 0, acc = 0;
function startLoop() { if (!rafId) { lastT = performance.now(); acc = 0; rafId = requestAnimationFrame(frame); } }
function stopLoop() { if (rafId) cancelAnimationFrame(rafId); rafId = 0; }
function simRunning() { return G && !G.paused && modalEl.hidden && (G.state === 'pre' || G.state === 'gap' || G.state === 'wave'); }
function frame(now) {
  rafId = requestAnimationFrame(frame);
  let dt = (now - lastT) / 1000; lastT = now;
  if (dt > 0.25) dt = 0.25;
  if (!G) return;
  const w0 = performance.now();
  if (simRunning()) {
    acc += dt * G.speed; let n = 0;
    while (acc >= STEP && n < 16) { update(STEP); acc -= STEP; n++; if (!simRunning()) { acc = 0; break; } }
    if (n >= 16) acc = 0;
  }
  G.fpsT += dt; G.fpsN++; if (G.fpsT >= 0.5) { G.fps = Math.round(G.fpsN / G.fpsT); G.fpsT = 0; G.fpsN = 0; }
  render(); drawSpinner(dt); updateHud(false); if (G.state === 'pre' || G.state === 'gap') updateBannerTimer();
  if (G.dirtyUi) { rebuildActions(); G.dirtyUi = false; } else refreshActionStates();
  const wk = performance.now() - w0; PERF.n++; PERF.sum += wk; if (wk > PERF.max) PERF.max = wk; if (wk > 16.7) PERF.over++;
}
const PERF = { n: 0, sum: 0, max: 0, over: 0 };

// ============================================================ rendering
function bakeBg() {
  bgCv.width = boardW * DPR; bgCv.height = boardH * DPR;
  const b = bgCv.getContext('2d'); b.setTransform(DPR, 0, 0, DPR, 0, 0);
  const P_ = TH.palette;
  const g = b.createLinearGradient(0, 0, 0, boardH); g.addColorStop(0, P_.bg); g.addColorStop(1, P_.bg2);
  b.fillStyle = g; b.fillRect(0, 0, boardW, boardH);
  const T = tile;
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const k = tileKind(c, r); if (k === 'path' || k === 'base') continue;
    if (k === 'blocked') {
      rr(b, c * T + 2, r * T + 2, T - 4, T - 4, T * 0.16); b.fillStyle = P_.blocked; b.fill();
      b.save(); b.clip(); b.strokeStyle = 'rgba(' + P_.entry + ',.35)'; b.lineWidth = 2;
      for (let i = -T; i < T * 2; i += 7) { b.beginPath(); b.moveTo(c * T + i, r * T); b.lineTo(c * T + i + T, r * T + T); b.stroke(); }
      b.restore(); continue;
    }
    rr(b, c * T + 2, r * T + 2, T - 4, T - 4, T * 0.16);
    b.fillStyle = (r + c) % 2 ? P_.tileA : P_.tileB; b.fill();
    b.strokeStyle = P_.tileLine; b.lineWidth = 1; b.stroke();
  }
  if (G.path.blocked.size) { b.fillStyle = 'rgba(255,170,180,.75)'; b.font = 'bold ' + Math.round(T * 0.26) + 'px system-ui'; b.textAlign = 'center'; b.textBaseline = 'middle'; const arr = [...G.path.blocked]; const f = arr[(arr.length / 2) | 0]; const [fc, fr] = f.split(',').map(Number); b.fillText(TH.blockedLabel, (fc + 0.5) * T, (fr + 0.5) * T); }
  const pts = G.path.pts;
  const line = (w, col, dash) => { b.beginPath(); pts.forEach((p, i) => i ? b.lineTo(p.x * T, p.y * T) : b.moveTo(p.x * T, p.y * T)); b.lineWidth = w; b.strokeStyle = col; b.lineJoin = 'round'; b.lineCap = 'round'; b.setLineDash(dash || []); b.stroke(); b.setLineDash([]); };
  line(T * 0.86, P_.pathEdge); line(T * 0.7, P_.path); line(T * 0.7 - 4, P_.pathIn); line(2, 'rgba(255,255,255,.22)', [6, 8]);
  // base
  const [bc, br] = G.path.baseKey.split(',').map(Number);
  const bx = bc * T, by = br * T;
  b.shadowColor = P_.accent; b.shadowBlur = 14; rr(b, bx + T * 0.14, by + T * 0.08, T * 0.72, T * 0.84, T * 0.12); b.fillStyle = P_.baseFill; b.fill(); b.shadowBlur = 0;
  b.strokeStyle = P_.accent; b.lineWidth = 1.5; b.stroke();
  if (TH.base.kind === 'rack') {
    for (let i = 0; i < 3; i++) { b.fillStyle = 'rgba(0,0,0,.45)'; b.fillRect(bx + T * 0.24, by + T * (0.2 + i * 0.22), T * 0.52, T * 0.14); b.fillStyle = i === 1 ? '#ffd24a' : '#5dff9b'; b.fillRect(bx + T * 0.64, by + T * (0.24 + i * 0.22), T * 0.06, T * 0.06); }
  } else { // boarded shelter with a cross
    b.fillStyle = 'rgba(0,0,0,.35)'; b.fillRect(bx + T * 0.24, by + T * 0.2, T * 0.52, T * 0.6);
    b.fillStyle = '#ff5d5d'; b.fillRect(bx + T * 0.44, by + T * 0.26, T * 0.12, T * 0.46); b.fillRect(bx + T * 0.3, by + T * 0.42, T * 0.4, T * 0.12);
  }
  // entry gate
  const e1 = pts[1];
  const gx = e1.x * T;
  const gg = b.createLinearGradient(0, 0, 0, T * 0.9); gg.addColorStop(0, 'rgba(' + P_.entry + ',.55)'); gg.addColorStop(1, 'rgba(' + P_.entry + ',0)');
  b.fillStyle = gg; b.fillRect(gx - T * 0.42, 0, T * 0.84, T * 0.9);
}
function render() {
  const T = tile;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  let ox = 0, oy = 0;
  if (G.shake > 0) { const m = G.shake * 14; ox = (Math.random() - 0.5) * m; oy = (Math.random() - 0.5) * m; }
  ctx.clearRect(0, 0, boardW, boardH);
  ctx.drawImage(bgCv, ox, oy, boardW, boardH);
  ctx.translate(ox, oy);
  // ambient packets flowing to base
  ctx.fillStyle = 'rgba(52,209,255,.45)';
  const L = G.path.len, n = 9, ps = Math.max(2, T * 0.07);
  for (let i = 0; i < n; i++) { const d = (G.t * 1.4 + i * L / n) % L; pathPos(d, tmpPt); ctx.fillRect(tmpPt.x * T - ps / 2, tmpPt.y * T - ps / 2, ps, ps); }
  // selection & range
  if (G.sel) {
    const { c, r } = G.sel; const t = G.occ.get(c + ',' + r);
    ctx.fillStyle = 'rgba(255,255,255,.10)'; ctx.fillRect(c * T + 1, r * T + 1, T - 2, T - 2);
    ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1.5; ctx.strokeRect(c * T + 1.5, r * T + 1.5, T - 3, T - 3);
    let rng = 0, col = '#fff';
    if (t && t.type !== 'tank') { rng = UNITS[t.type].range[t.tier] * rangeMul(); col = uSkin(t.type).color; }
    else if (!t && G.armed && G.armed !== 'tank') { rng = UNITS[G.armed].range[0] * rangeMul(); col = uSkin(G.armed).color; }
    if (rng) { ctx.beginPath(); ctx.arc((c + 0.5) * T, (r + 0.5) * T, rng * T, 0, 7); ctx.fillStyle = 'rgba(255,255,255,.05)'; ctx.fill(); ctx.strokeStyle = col; ctx.globalAlpha = 0.6; ctx.setLineDash([5, 5]); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1; }
  }
  // towers
  const odOn = G.od > 0;
  for (let k = 0; k < G.towers.length; k++) {
    const t = G.towers[k], s = towerSprite(t.type, t.tier), cx = t.x * T, cy = t.y * T;
    const sc = t.pop > 0 ? 1 + 0.35 * (t.pop / 0.3) * Math.sin((1 - t.pop / 0.3) * Math.PI) : 1;
    if ((t.type === 'tank' && t.dead > 0) || t.destroyed) ctx.globalAlpha = 0.3;
    const w = s.size * sc; ctx.drawImage(s.c, cx - w / 2, cy - w / 2, w, w);
    ctx.globalAlpha = 1;
    if (t.type === 'rapid' || t.type === 'splash') {
      const len = T * (t.type === 'rapid' ? 0.36 : 0.3);
      ctx.strokeStyle = uSkin(t.type).color; ctx.lineWidth = t.type === 'rapid' ? Math.max(2, T * 0.07) : Math.max(3, T * 0.11); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(t.angle) * len, cy + Math.sin(t.angle) * len); ctx.stroke();
      if (t.flash > 0) { const g = glowDot(uSkin(t.type).color, Math.round(T * 0.5)); ctx.drawImage(g.c, cx + Math.cos(t.angle) * len - g.size / 2, cy + Math.sin(t.angle) * len - g.size / 2, g.size, g.size); }
    }
    if (odOn && t.type !== 'tank') { ctx.strokeStyle = 'rgba(255,210,74,' + (0.35 + 0.25 * Math.sin(G.t * 12)) + ')'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, T * 0.46, 0, 7); ctx.stroke(); }
    if (G.atk && t.type !== 'tank') {
      if (t.destroyed) { ctx.strokeStyle = '#ff9f43'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, T * 0.36, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - t.dead / 12)); ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.font = 'bold ' + Math.round(T * 0.3) + 'px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(Math.ceil(t.dead), cx, cy); }
      else if (t.hp < t.maxHp) bar(cx, cy - T * 0.5, T * 0.7, t.hp / t.maxHp, '#ff9f43');
    }
    if (t.locked > 0) { ctx.strokeStyle = '#c084fc'; ctx.lineWidth = 2; ctx.setLineDash([3, 3]); ctx.strokeRect(cx - T * 0.42, cy - T * 0.42, T * 0.84, T * 0.84); ctx.setLineDash([]); }
    if (t.type === 'tank') {
      if (t.dead > 0) { ctx.strokeStyle = '#f7b733'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, T * 0.36, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - t.dead / 10)); ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.font = 'bold ' + Math.round(T * 0.3) + 'px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(Math.ceil(t.dead), cx, cy); }
      else if (t.hp < t.maxHp) bar(cx, cy - T * 0.5, T * 0.7, t.hp / t.maxHp, '#f7b733');
    }
  }
  // enemies
  for (let i = 0; i < enemies.length; i++) {
    const e = enemies[i]; if (!e.active) continue;
    const s = enemySprite(e, e.hitT > 0);
    const cx = e.x * T, cy = e.y * T + (e.type === 'basic' ? Math.sin(G.t * 9 + e.wob) * T * 0.03 : 0);
    ctx.drawImage(s.c, cx - s.size / 2, cy - s.size / 2, s.size, s.size);
    if (e.slowT > 0) { const f = frostSprite(Math.round(s.size + 6)); ctx.drawImage(f.c, cx - f.size / 2, cy - f.size / 2, f.size, f.size); }
    if (e.frozen > 0) { ctx.fillStyle = 'rgba(185,243,255,.35)'; ctx.fillRect(cx - s.size / 2, cy - s.size / 2, s.size, s.size); }
    if (e.hp < e.maxHp) bar(cx, cy - s.size / 2 - 3, Math.max(T * 0.5, s.size * 0.9), e.hp / e.maxHp, e.elite ? '#ffd24a' : '#5dff9b');
    if (G.atk && G.tier[e.type] > 0) { ctx.fillStyle = G.tier[e.type] >= 2 ? '#ffd24a' : '#ffffff'; for (let q = 0; q < G.tier[e.type]; q++) { ctx.beginPath(); ctx.arc(cx - 3 + q * 6, cy + s.size / 2 + 1, 2, 0, 7); ctx.fill(); } }
  }
  // shots
  for (let i = 0; i < shots.length; i++) {
    const s = shots[i]; if (!s.active) continue;
    if (s.k === 0) { const g = glowDot(s.color, Math.round(T * 0.32)); ctx.drawImage(g.c, s.x * T - g.size / 2, s.y * T - g.size / 2, g.size, g.size); }
    else { const f = s.t / s.T, h = Math.sin(f * Math.PI) * 0.7 * T; const g = glowDot(s.color, Math.round(T * 0.5));
      ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.arc(s.x * T, s.y * T, T * 0.1, 0, 7); ctx.fill();
      ctx.drawImage(g.c, s.x * T - g.size / 2, s.y * T - h - g.size / 2, g.size, g.size); }
  }
  // particles
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i]; if (!p.active) continue;
    const a = p.life / p.max; ctx.globalAlpha = a;
    if (p.k === 0) { ctx.fillStyle = p.color; const z = p.size * T; ctx.fillRect(p.x * T - z / 2, p.y * T - z / 2, z, z); }
    else { ctx.strokeStyle = p.color; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p.x * T, p.y * T, p.size * T * (1.15 - a * 0.5), 0, 7); ctx.stroke(); }
  }
  ctx.globalAlpha = 1;
  // floating texts
  ctx.font = 'bold ' + Math.round(T * 0.32) + 'px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (let i = 0; i < texts.length; i++) { const t = texts[i]; if (!t.active) continue; ctx.globalAlpha = Math.min(1, t.life / t.max * 2); ctx.fillStyle = '#000'; ctx.fillText(t.s, t.x * T + 1, t.y * T + 1); ctx.fillStyle = t.color; ctx.fillText(t.s, t.x * T, t.y * T); }
  ctx.globalAlpha = 1;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  // overdrive / breach vignettes
  if (odOn) { ctx.strokeStyle = 'rgba(255,210,74,' + (0.25 + 0.2 * Math.sin(G.t * 10)) + ')'; ctx.lineWidth = 6; ctx.strokeRect(3, 3, boardW - 6, boardH - 6); }
  if (G.flash > 0) { ctx.strokeStyle = 'rgba(255,93,122,' + (G.flash / 0.4) * 0.8 + ')'; ctx.lineWidth = 10; ctx.strokeRect(5, 5, boardW - 10, boardH - 10); }
  if (P.settings.fps) { ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(boardW - 54, boardH - 22, 52, 20); ctx.fillStyle = '#5dff9b'; ctx.font = 'bold 12px system-ui'; ctx.textAlign = 'right'; ctx.fillText(G.fps + ' fps', boardW - 6, boardH - 11); }
}
function bar(cx, y, w, f, col) { ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(cx - w / 2 - 1, y - 1, w + 2, 5); ctx.fillStyle = col; ctx.fillRect(cx - w / 2, y, w * Math.max(0, f), 3); }

function spinnerSkin() { const want = P.settings.spinnerSkin; if (want === 'default') return '#34d1ff'; if (want && want !== 'auto' && P.cosmetics[want]) return SPIN_SKINS[want]; if (P.cosmetics.spin_toxic) return SPIN_SKINS.spin_toxic; if (P.cosmetics.spin_cyan) return SPIN_SKINS.spin_cyan; return '#34d1ff'; }
const SPIN_SKINS = { spin_cyan: '#22e0ff', spin_toxic: '#9dff3a' };
function drawSpinner(dt) {
  const s = 72, c = s / 2, x = sctx;
  x.setTransform(DPR, 0, 0, DPR, 0, 0); x.clearRect(0, 0, s, s);
  const charge = P.settings.spin === 'charge';
  const t = G.charge / CHARGE_CAP;
  const full = t >= 1;
  G.spinV += ((0.6 + Math.min(t, 5) * 2.2 + (G.od > 0 ? 10 : 0)) - G.spinV) * Math.min(1, dt * 1.6);
  G.spinA += G.spinV * dt;
  // charge ring
  x.lineWidth = 5; x.strokeStyle = '#1b2550'; x.beginPath(); x.arc(c, c, c - 4, 0, 7); x.stroke();
  if (G.od > 0) { x.strokeStyle = '#ffd24a'; x.beginPath(); x.arc(c, c, c - 4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (G.od / G.odTotal)); x.stroke(); }
  else if (!charge || t <= 1) { x.strokeStyle = full ? '#ffd24a' : '#34d1ff'; x.beginPath(); x.arc(c, c, c - 4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, t)); x.stroke(); }
  else { const lv = Math.min(4, t - 1) / 4; x.strokeStyle = '#ffd24a'; x.beginPath(); x.arc(c, c, c - 4, 0, 7); x.stroke(); x.strokeStyle = '#ff5d7a'; x.beginPath(); x.arc(c, c, c - 4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * lv); x.stroke(); }
  // spinner body
  x.save(); x.translate(c, c); x.rotate(G.spinA);
  const skin = spinnerSkin();
  const col = G.od > 0 ? '#ffd24a' : full ? '#ffe28a' : skin;
  if (full || G.od > 0) { x.shadowColor = col; x.shadowBlur = 12; }
  x.fillStyle = col; x.strokeStyle = col; x.lineWidth = 9; x.lineCap = 'round';
  for (let i = 0; i < 3; i++) { const a = i * 2.0944; x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(a) * 17, Math.sin(a) * 17); x.stroke(); x.beginPath(); x.arc(Math.cos(a) * 17, Math.sin(a) * 17, 8.5, 0, 7); x.fill(); }
  x.shadowBlur = 0; x.fillStyle = '#0d1430';
  for (let i = 0; i < 3; i++) { const a = i * 2.0944; x.beginPath(); x.arc(Math.cos(a) * 17, Math.sin(a) * 17, 4, 0, 7); x.fill(); }
  x.fillStyle = '#ffd24a'; x.beginPath(); x.arc(0, 0, 6, 0, 7); x.fill(); x.fillStyle = '#0d1430'; x.beginPath(); x.arc(0, 0, 2.5, 0, 7); x.fill();
  x.restore();
  const lbl = G.od > 0 ? 'x' + G.odMul.toFixed(2) + ' ' + Math.ceil(G.od) + 's' : charge ? (t >= 1 ? 'FLICK x' + odMultiplier(t).toFixed(2) : 'CHARGE ' + Math.floor(Math.min(1, t) * 100) + '%') : (autoFireOn() ? 'AUTO ' : full ? 'SPIN! ' : 'MANUAL ') + Math.floor(Math.min(1, t) * 100) + '%';
  if (spinLbl.textContent !== lbl) spinLbl.textContent = lbl;
}

// ============================================================ HUD, banner, actions
const hudCache = {};
function setText(el, key, v) { if (hudCache[key] !== v) { hudCache[key] = v; el.textContent = v; } }
function updateHud(force) {
  if (force) for (const k in hudCache) delete hudCache[k];
  if (G) {
    setText(hLives, 'l', String(G.lives)); setText(hCoins, 'c', String(Math.floor(G.coins)));
    if (hudCache.side !== (G.atk ? 'a' : 'd')) { hudCache.side = G.atk ? 'a' : 'd'; hLives.previousElementSibling.textContent = G.atk ? '\u{1F3F0}' : '\u2665'; hCoins.previousElementSibling.textContent = G.atk ? '\u2620' : '\u25C9'; }
    setText(hWave, 'w', 'W ' + Math.min(G.waveN, G.wave + (G.state === 'wave' ? 1 : 0)) + '/' + G.waveN);
    setText(bSpeed, 's', G.speed + 'x');
  }
  setText(hLvT, 'lv', 'Lv ' + P.level + (P.pendingPicks ? ' \u2605' : '') + '  ' + P.xp + '/' + xpNeed(P.level));
  const w = Math.min(100, (P.xp / xpNeed(P.level)) * 100).toFixed(1) + '%';
  if (hudCache.xpw !== w) { hudCache.xpw = w; hXp.style.width = w; }
}
function studyReward() { return Math.round((30 + 6 * G.wave) * (1 + 0.15 * pr('scholar'))); }
function updateBanner() {
  if (!G) { bannerEl.hidden = true; return; }
  if (G.state === 'pre' || G.state === 'gap') {
    bannerEl.hidden = false;
    const pw = G.atk ? 'Push' : 'Wave';
    const title = G.state === 'pre' ? (G.wave === 0 ? (G.atk ? 'Deploy, then push' : 'Build, then start') : pw + ' ' + (G.wave + 1) + ' next') : pw + ' ' + G.wave + ' cleared';
    const study = G.state === 'gap' && !G.studyUsed && QUESTIONS.length ? '<button data-a="study" class="gold">Study +' + studyReward() + '</button>' : '';
    bannerEl.innerHTML = '<div class="bt">' + title + '<small>' + (G.atk ? atkPreview() : wavePreview()) + '</small><small id="bTimer"></small></div>' + study + '<button data-a="go" class="pri">' + (G.atk ? 'Push' : 'Go') + '<span id="bGo"></span></button>';
    hudCache.bt = null; updateBannerTimer();
  } else bannerEl.hidden = true;
}
function atkPreview() {
  const alive = G.towers.filter((t) => !(t.dead > 0)).length;
  return 'Base ' + G.lives + ' HP \u00b7 ' + alive + ' defenses \u00b7 ' + currency() + ' ' + Math.floor(G.coins);
}
function wavePreview() {
  const q = buildWave(G.day, G.wave + 1, G.waveN), n = {};
  for (const s of q) { const k = s.elite ? 'ELITE ' + eName(s.type) : eName(s.type) + 's'; n[k] = (n[k] || 0) + 1; }
  return 'Next: ' + Object.entries(n).map(([k, v]) => (k.startsWith('ELITE') ? k : v + ' ' + k)).join(', ');
}
function updateBannerTimer() {
  const s = Math.max(0, Math.ceil(G.timer));
  if (hudCache.bt === s) return; hudCache.bt = s;
  const el = document.getElementById('bTimer'), go = document.getElementById('bGo');
  if (el) el.textContent = 'auto-start in ' + s + 's';
  if (go) go.textContent = !G.atk && s * 2 > 0 ? ' +' + s * 2 : '';
}
function rebuildActions() {
  if (!G) return;
  if (G.atk) { rebuildAtkActions(); return; }
  const t = G.selTower;
  if (t) {
    const u = UNITS[t.type], maxed = t.tier >= 2, cst = maxed ? 0 : costOf(t.type, t.tier + 1);
    const tgt = t.type === 'tank' ? '<button class="ub dis" disabled>Blocks<span class="cost">' + UNITS.tank.block[t.tier] + '</span></button>'
      : t.type === 'slow' ? '<button class="ub dis" disabled>Target<span class="sub">all in range</span></button>'
      : '<button class="ub big" data-a="mode">Target<span class="cost">' + TARGET_MODES[t.mode] + '</span></button>';
    actionsEl.innerHTML =
      '<button class="ub big' + (maxed || G.coins < cst ? ' dis' : '') + '" data-a="upg" id="aUpg">' + (maxed ? 'MAX<span class="sub">T3</span>' : 'Upgrade<span class="sub">to T' + (t.tier + 2) + '</span><span class="cost">' + cst + '</span>') + '</button>' +
      '<button class="ub big" data-a="sell">Sell<span class="cost">+' + Math.floor(t.invested * 0.7) + '</span></button>' + tgt +
      '<button class="ub big" data-a="desel">Close<span class="sub">\u2715</span></button>';
    infoEl.innerHTML = '<b>' + uName(t.type) + ' T' + (t.tier + 1) + '</b> · ' + towerStats(t);
  } else {
    actionsEl.innerHTML = UNIT_ORDER.map((k) => '<button class="ub' + (G.armed === k ? ' armed' : '') + '" data-a="unit" data-k="' + k + '"><canvas width="' + 34 * DPR + '" height="' + 34 * DPR + '" data-icon="' + k + '"></canvas>' + uSkin(k).short + '<span class="cost">' + costOf(k, 0) + '</span></button>').join('');
    actionsEl.querySelectorAll('canvas[data-icon]').forEach((c) => { const x = c.getContext('2d'); x.scale(DPR, DPR); drawTower(x, 34, c.dataset.icon, 0); });
    infoEl.innerHTML = G.armed ? '<b>' + uName(G.armed) + '</b> · ' + uSkin(G.armed).info : G.sel ? 'Pick a unit to build here.' : 'Tap a tile, then a unit. Tap a tower to upgrade.';
  }
  lastCoinsUi = -1; refreshActionStates();
}
let lastCoinsUi = -1;
function rebuildAtkActions() {
  const sel = G.selType || 'basic';
  actionsEl.innerHTML = ['basic', 'fast', 'heavy'].map((k) => '<button class="ub' + (G.selType === k ? ' armed' : '') + '" data-a="deploy" data-k="' + k + '"><canvas width="' + 34 * DPR + '" height="' + 34 * DPR + '" data-eicon="' + k + '"></canvas>' + eName(k).split(' ')[0] + '<span class="cost">' + atkCost(k) + '</span></button>').join('') +
    '<button class="ub" data-a="atkupg" id="aAtkUpg">' + eName(sel).split(' ')[0] + (G.tier[sel] >= 2 ? '<span class="sub">MAX</span>' : '<span class="sub">up to T' + (G.tier[sel] + 2) + '</span><span class="cost">' + atkUpgCost(sel) + '</span>') + '</button>';
  actionsEl.querySelectorAll('canvas[data-eicon]').forEach((c) => { const x = c.getContext('2d'); x.scale(DPR, DPR); drawEnemy(x, 34, c.dataset.eicon, false, false); });
  infoEl.innerHTML = atkInfo();
  lastCoinsUi = -1; refreshActionStates();
}
function atkInfo() {
  return ['basic', 'fast', 'heavy'].map((k) => eName(k) + ' T' + (G.tier[k] + 1)).join(' \u00b7 ') + '<br><span class="muted">Tap a unit to deploy. Tap the same unit again to select it for upgrade.</span>';
}
function refreshActionStates() {
  if (!G) return;
  if (G.atk) {
    const b = Math.floor(G.coins); if (b === lastCoinsUi) return; lastCoinsUi = b;
    actionsEl.querySelectorAll('[data-a="deploy"]').forEach((x) => x.classList.toggle('dis', G.coins < atkCost(x.dataset.k)));
    const u = document.getElementById('aAtkUpg'); if (u) { const sel = G.selType || 'basic'; u.classList.toggle('dis', G.tier[sel] >= 2 || G.coins < atkUpgCost(sel)); }
    return;
  }
  if (Math.floor(G.coins) === lastCoinsUi) return;
  lastCoinsUi = Math.floor(G.coins);
  if (G.selTower) { const b = document.getElementById('aUpg'); if (b && G.selTower.tier < 2) b.classList.toggle('dis', G.coins < costOf(G.selTower.type, G.selTower.tier + 1)); return; }
  actionsEl.querySelectorAll('[data-a="unit"]').forEach((b) => {
    const k = b.dataset.k; let ok = G.coins >= costOf(k, 0);
    if (ok && G.sel) ok = !canPlace(k, G.sel.c, G.sel.r);
    b.classList.toggle('dis', !ok);
  });
}
function towerStats(t) {
  const u = UNITS[t.type], i = t.tier;
  if (t.type === 'rapid') return Math.round(u.dmg[i] * u.rate[i] * dmgMul()) + ' dps · range ' + u.range[i];
  if (t.type === 'splash') return Math.round(u.dmg[i] * dmgMul()) + ' area dmg · radius ' + u.radius[i];
  if (t.type === 'slow') return Math.round(u.slow[i] * 100) + '% slow · ' + u.cold[i] + ' cold dps' + (u.freeze[i] ? ' · freeze' : '');
  return Math.ceil(t.hp) + '/' + Math.round(t.maxHp) + ' HP · blocks ' + u.block[i];
}

// ============================================================ input: board taps
let downPt = null;
cv.addEventListener('pointerdown', (e) => { downPt = { x: e.clientX, y: e.clientY }; });
cv.addEventListener('pointerup', (e) => {
  if (!downPt || !G) return;
  const moved = Math.hypot(e.clientX - downPt.x, e.clientY - downPt.y); downPt = null;
  if (moved > 14 || G.state === 'done' || G.state === 'down') return;
  const rect = cv.getBoundingClientRect();
  const c = Math.floor((e.clientX - rect.left) / tile), r = Math.floor((e.clientY - rect.top) / tile);
  onTileTap(c, r);
});
function onTileTap(c, r) {
  if (c < 0 || r < 0 || c >= COLS || r >= ROWS) return;
  if (G.atk) { // tap a defense to inspect it; tap elsewhere deploys the selected unit type
    const t = G.occ.get(c + ',' + r);
    if (t) { infoEl.innerHTML = '<b>' + uName(t.type) + ' T' + (t.tier + 1) + '</b> \u00b7 defense HP ' + Math.ceil(t.hp) + '/' + t.maxHp + (t.dead > 0 ? ' \u00b7 rebuilding' : ''); return; }
    deployAttacker(G.selType || 'basic'); return;
  }
  const t = G.occ.get(c + ',' + r);
  if (t) { G.selTower = t; G.sel = { c, r }; G.armed = null; G.dirtyUi = true; vib(6); return; }
  if (G.armed) { tryBuild(G.armed, c, r); return; }
  const k = tileKind(c, r);
  if (k === 'blocked' || k === 'base') { G.sel = null; G.selTower = null; G.dirtyUi = true; return; }
  G.sel = (G.sel && G.sel.c === c && G.sel.r === r) ? null : { c, r }; G.selTower = null; G.dirtyUi = true;
}
function tryBuild(type, c, r) {
  const why = canPlace(type, c, r);
  if (why) { toast(why, '#ff5d7a'); vib(20); return false; }
  if (G.coins < costOf(type, 0)) { toast('Need ' + costOf(type, 0) + ' coins', '#ff5d7a'); return false; }
  placeTower(type, c, r, false); G.sel = null; G.armed = null; G.selTower = null; G.dirtyUi = true;
  return true;
}
// spinner flick / tap
let spinDown = null;
spinWrap.addEventListener('pointerdown', (e) => { spinDown = { x: e.clientX, y: e.clientY, t: performance.now() }; });
spinWrap.addEventListener('pointerup', (e) => {
  if (!spinDown || !G) return;
  const d = Math.hypot(e.clientX - spinDown.x, e.clientY - spinDown.y); spinDown = null;
  G.spinV += 6 + Math.min(30, d * 0.4); vib(8);
  if (manualSpin() && simRunning()) releaseCharge();
});

// ============================================================ UI actions (event delegation)
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-a]'); if (!b) return;
  if (b.classList.contains('dis') && b.dataset.a !== 'unit' && b.dataset.a !== 'upg') return;
  unlockAudio();
  const a = b.dataset.a, ds = b.dataset;
  switch (a) {
    case 'deploy': G.selType = ds.k; deployAttacker(ds.k); G.dirtyUi = true; break;
    case 'atkupg': upgradeAttacker(G.selType || 'basic'); break;
    case 'unit': {
      const k = ds.k;
      if (G.sel && !G.occ.has(G.sel.c + ',' + G.sel.r)) { tryBuild(k, G.sel.c, G.sel.r); }
      else { G.armed = G.armed === k ? null : k; G.dirtyUi = true; }
      break;
    }
    case 'upg': if (G.selTower) upgradeTower(G.selTower); break;
    case 'sell': if (G.selTower) sellTower(G.selTower); break;
    case 'mode': if (G.selTower) { G.selTower.mode = (G.selTower.mode + 1) % 4; G.dirtyUi = true; vib(6); } break;
    case 'desel': G.selTower = null; G.sel = null; G.dirtyUi = true; break;
    case 'go': callEarly(); break;
    case 'study': doStudyBreak(); break;
    case 'autood': toggleAutoOD(); break;
    case 'speed': if (G) { G.speed = G.speed >= 3 ? 1 : G.speed + 1; updateHud(); } break;
    case 'pause': if (G && G.state !== 'done') showPause(); break;
    case 'resume': closeModal(); if (G) G.paused = false; break;
    case 'quit': closeModal(); quitToMenu(); break;
    case 'restart': { closeModal(); P.snapshot = null; const side = G.atk ? 'atk' : 'def'; startMission(G.m, null, side); break; }
    case 'play': { const f = missionById(ds.m); if (f) startFromMenu(f.m, menuSide); break; }
    case 'continue': { const s = P.snapshot; const f = s && missionById(s.mid); if (f) startMission(f.m, s); break; }
    case 'theme': if (ds.t === 'auto') { P.settings.theme = 'auto'; menuTheme = weeklyTheme().id; } else { menuTheme = ds.t; P.settings.theme = ds.t === weeklyTheme().id ? 'auto' : ds.t; } saveNow(); showScreen('home'); break;
    case 'side': menuSide = ds.v === 'atk' ? 'atk' : 'def'; showScreen('home'); break;
    case 'heropick': showHeroPick(THEME_BY_ID[ds.t], ds.side); break;
    case 'herodetail': showHeroDetail(ds.id); break;
    case 'migseen': P.flags.migrationSeen = true; saveNow(); showScreen('binder'); break;
    case 'backupnow': maybeBackup(JSON.stringify(P), true, 'manual').then(() => showScreen('save')); break;
    case 'restorebk': { const b = BACKUPS.find((x) => x.slot === +ds.slot); if (!b) break; let o = null; try { o = JSON.parse(b.data); } catch (e) { o = null; } if (o) confirmBox('Restore the backup from ' + fmtTime(b.t) + '? Your current progress is backed up first.', () => restoreProfile(o, 'snapshot restore')); break; }
    case 'download': downloadBackup(); break;
    case 'restorefile': $('#fileIn').value = ''; $('#fileIn').click(); break;
    case 'checkup': checkForUpdate(true); break;
    case 'updbar': applyUpdate(); break;
    case 'nav': showScreen(ds.s); break;
    case 'set': P.settings[ds.k] = ds.v === 'true' ? true : ds.v === 'false' ? false : ds.v; if (ds.k === 'theme') menuTheme = null; saveNow(); refreshAutoOdBtn(); if (ds.k === 'sound' && P.settings.sound) sfx('place'); rerenderSettings(); break;
    case 'perkplus': if (P.unspent > 0 && pr(ds.id) < PERK_BY_ID[ds.id].max) { P.perks[ds.id] = pr(ds.id) + 1; P.unspent--; saveNow(); showScreen('perks'); } break;
    case 'respec': confirmBox('Reset all perks and refund the points? (Free)', () => { let n = 0; for (const k in P.perks) n += P.perks[k]; P.perks = {}; P.unspent += n; saveNow(); showScreen('perks'); }); break;
    case 'pickperks': showPerkPick(() => showScreen('perks')); break;
    case 'practice': askQuestion({ title: 'Practice', note: 'Spaced repetition only, no rewards.' }, () => showScreen('study')); break;
    case 'export': $('#saveBox').value = JSON.stringify(P, null, 1); $('#saveMsg').textContent = 'Copy this text and keep it somewhere safe.'; break;
    case 'copy': { const ta = $('#saveBox'); ta.select(); (navigator.clipboard ? navigator.clipboard.writeText(ta.value) : Promise.reject()).then(() => { $('#saveMsg').textContent = 'Copied.'; }).catch(() => { document.execCommand && document.execCommand('copy'); $('#saveMsg').textContent = 'Selected. Use your copy menu.'; }); break; }
    case 'import': doImport(); break;
    case 'modalbtn': modalHandler && modalHandler(ds.v); break;
    case 'ans': answerQ(+ds.i); break;
    case 'qdone': finishQ(); break;
  }
});

// ============================================================ modals & flows
let modalHandler = null;
function openModal(html, handler) { modalCard.innerHTML = html; modalHandler = handler || null; modalEl.hidden = false; }
function closeModal() { modalEl.hidden = true; modalCard.innerHTML = ''; modalHandler = null; }
function confirmBox(msg, yes) {
  openModal('<h3>Are you sure?</h3><p class="muted">' + msg + '</p><div class="btns"><button data-a="modalbtn" data-v="no">Cancel</button><button class="pri" data-a="modalbtn" data-v="yes">Yes</button></div>',
    (v) => { closeModal(); if (v === 'yes') yes(); });
}
function showPause() {
  G.paused = true;
  openModal('<h3>Paused</h3><p class="muted">' + G.m.name + ' · wave ' + Math.min(G.waveN, G.wave + 1) + '/' + G.waveN + '. Your run is saved at each wave end.</p>' +
    '<div class="set"><div class="lbl">Spin meter</div>' + seg('spin', [['auto', 'Auto'], ['charge', 'Charge']]) + '</div>' +
    '<div class="set"><div class="lbl">Auto overdrive</div>' + seg('autoOverdrive', [['true', 'On'], ['false', 'Off']]) + '</div>' +
    '<div class="set"><div class="lbl">Sound / haptics</div><div class="row">' + seg('sound', [['false', 'Sound off'], ['true', 'Sound on']]) + '</div><div class="row" style="margin-top:6px">' + seg('haptics', [['true', 'Haptics on'], ['false', 'Off']]) + '</div></div>' +
    '<div class="btns"><button class="pri" data-a="resume">Resume</button></div><div class="btns"><button data-a="restart">Restart</button><button data-a="quit">Save &amp; quit</button></div>');
}
function rerenderSettings() { if (!modalEl.hidden && G && G.paused) showPause(); else if (!screenEl.hidden) showScreen(curScreen); }
function seg(k, opts) { const cur = String(P.settings[k]); return '<div class="seg grow">' + opts.map(([v, l]) => '<button class="' + (cur === v ? 'on' : '') + '" data-a="set" data-k="' + k + '" data-v="' + v + '">' + l + '</button>').join('') + '</div>'; }

const ATK_CARDS = [
  { id: 'ahp', name: 'Thick Hide', desc: '+15% attacker HP' },
  { id: 'aspd', name: 'Frenzy', desc: '+10% attacker speed' },
  { id: 'acheap', name: 'Mass Recruit', desc: 'Deploy costs -10%' },
  { id: 'abudget', name: 'Supply Drop', desc: '+60 budget now' },
  { id: 'asiege', name: 'Demolition', desc: 'Claws deal +30% to defenses' },
  { id: 'abase', name: 'Breaching Charge', desc: 'Base hits deal +1 damage' },
];
function showCardPick() {
  const pool = (G.atk ? ATK_CARDS : CARDS).slice(); const pick = [];
  while (pick.length < 3 && pool.length) pick.push(pool.splice((Math.random() * pool.length) | 0, 1)[0]);
  openModal('<h3>' + (G.atk ? 'Push card' : 'Wave card') + '</h3><p class="muted">Pick one boost for the rest of this mission.</p><div class="opts">' +
    pick.map((c) => '<button class="optc" data-a="modalbtn" data-v="' + c.id + '"><b>' + c.name + '</b><span>' + c.desc + '</span></button>').join('') + '</div>',
  (id) => {
    G.cards[id] = (G.cards[id] || 0) + 1;
    if (id === 'coins') G.coins += 80;
    if (id === 'abudget') G.coins += 60;
    if (id === 'heal') G.lives += 3;
    if (id === 'honey') for (const t of G.towers) if (t.type === 'tank') { const f = t.maxHp ? t.hp / t.maxHp : 1; t.maxHp = tankMaxHp(t.tier); if (!t.dead) t.hp = t.maxHp * f; }
    closeModal(); takeSnapshot(); toast(pool.concat(CARDS, ATK_CARDS).find((c) => c.id === id).name, '#5dff9b'); G.dirtyUi = true;
  });
}
function doStudyBreak() {
  if (!G || G.studyUsed) return;
  const reward = studyReward();
  askQuestion({ title: 'Study break', note: 'Correct: +' + reward + ' coins and +10 XP. Wrong: nothing lost.', tags: G.m.tags }, (ok) => {
    G.studyUsed = true;
    if (ok) { G.coins += reward; gainXp(10); toast('+' + reward + ' coins', '#ffd24a'); }
    updateBanner(); G.dirtyUi = true;
  });
}
// ---- question modal
let QA = null;
function askQuestion(opts, cb) {
  const q = pickQuestion(opts.tags);
  if (!q) { cb(null); return; }
  const order = q.choices.map((_, i) => i).sort(() => Math.random() - 0.5);
  let hidden = -1;
  if (pr('hint') && q.choices.length > 2) { const wrong = order.filter((i) => i !== q.answerIndex); hidden = wrong[(Math.random() * wrong.length) | 0]; }
  QA = { q, cb, order, hidden, answered: false, correct: false, opts };
  const ph = (q.tags || []).includes('placeholder');
  openModal('<div class="row" style="flex-wrap:wrap;gap:6px"><span class="badge acc">' + esc(q.exam) + ' ' + esc(q.examCode) + ' · ' + esc(q.objective) + '</span>' + (ph ? '<span class="badge ph">PLACEHOLDER</span>' : '') + '</div>' +
    '<h3 style="margin-top:10px">' + esc(opts.title) + '</h3><div class="muted">' + esc(opts.note || '') + '</div>' +
    '<div class="qtext">' + esc(q.question) + '</div><div id="qChoices">' +
    order.filter((i) => i !== hidden).map((i) => '<button class="choice" data-a="ans" data-i="' + i + '">' + esc(q.choices[i]) + '</button>').join('') + '</div><div id="qAfter"></div>');
}
function answerQ(i) {
  if (!QA || QA.answered) return;
  QA.answered = true; QA.correct = i === QA.q.answerIndex;
  recordAnswer(QA.q, QA.correct); saveNow();
  modalCard.querySelectorAll('.choice').forEach((b) => { const bi = +b.dataset.i; if (bi === QA.q.answerIndex) b.classList.add('right'); else if (bi === i) b.classList.add('wrong'); b.disabled = true; });
  vib(QA.correct ? 15 : 40); sfx(QA.correct ? 'right' : 'wrong');
  $('#qAfter').innerHTML = '<div class="expl"><b style="color:' + (QA.correct ? 'var(--good)' : 'var(--bad)') + '">' + (QA.correct ? 'Correct.' : 'Not quite. It\u2019s back in your review queue.') + '</b><br>' + esc(QA.q.explanation) + '</div><button class="pri" style="width:100%" data-a="qdone">Continue</button>';
}
function finishQ() { const qa = QA; QA = null; closeModal(); if (qa) qa.cb(qa.correct); }
function esc(s) { return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

// ---- defeat / revive / results
function onDefeat() {
  G.state = 'down'; updateBanner();
  if (!G.reviveUsed && QUESTIONS.length) {
    openModal('<h3>' + esc(TH.missionWord.charAt(0).toUpperCase() + TH.missionWord.slice(1)) + ' breached</h3><p class="muted">Answer one study question to restore 3 lives and keep going (once per mission).</p><div class="btns"><button data-a="modalbtn" data-v="end">End mission</button><button class="gold" data-a="modalbtn" data-v="q">Revive</button></div>',
      (v) => {
        closeModal();
        if (v !== 'q') { endMission(false); return; }
        G.reviveUsed = true;
        askQuestion({ title: 'Revive', note: 'Correct: +3 lives and the nearest threats are purged.', tags: G.m.tags }, (ok) => {
          if (ok) {
            G.lives = 3; G.state = 'wave';
            for (const e of enemies) if (e.active && e.dist > G.path.len * 0.6) { e.active = false; burst(e.x, e.y, '#5dff9b', 6, 2); }
            toast('Revived', '#5dff9b'); updateHud(true);
          } else endMission(false);
        });
      });
  } else endMission(false);
}
let R = null;
function endMission(won) {
  const m = G.m, atk = G.atk, side = atk ? 'atk' : 'def'; G.state = 'done'; P.snapshot = null; updateBanner();
  const store = atk ? P.atkMissions : P.missions;
  const rec = store[m.id] || (store[m.id] = { stars: 0, clears: 0, best: 0 });
  let xp = 0, stars = 0, first = false, chestXp = 0;
  const prevStars = rec.stars || 0;
  pendingCards.length = 0;
  if (won) {
    if (atk) { const used = G.wave + 1; stars = used <= Math.ceil(G.waveN * 0.6) ? 3 : used <= Math.ceil(G.waveN * 0.85) ? 2 : 1; }
    else stars = G.livesLost === 0 ? 3 : G.livesLost <= 3 ? 2 : 1;
    first = rec.clears === 0; xp = 50 * m.day + 15 * stars; if (first) xp = Math.round(xp * 1.5);
    rec.clears++; rec.stars = Math.max(rec.stars, stars);
    chestXp = first ? 40 * m.day : 15 * m.day;
    P.stats2[atk ? 'atkWins' : 'defWins'] = (P.stats2[atk ? 'atkWins' : 'defWins'] || 0) + 1;
    // cards: chest always; first clear; new star milestones; boss day bonus
    grantCards(1, TH.id, side, 'chest', m.day >= 7 ? 'rare' : null);
    if (first) grantCards(1, TH.id, side, 'first clear');
    if (stars > prevStars && stars >= 2) grantCards(stars - Math.max(prevStars, 1), TH.id, side, 'star milestone');
    if (m.day >= 7 && first) grantCards(1, TH.id, side, 'boss', 'epic');
    sfx('win'); vib(60);
  } else { xp = 8 * G.wave; sfx('lose'); }
  rec.best = Math.max(rec.best || 0, atk ? G.baseDmg : G.wave);
  const bonus = setXpBonus();
  xp = Math.round(xp * (1 + bonus / 100)); chestXp = Math.round(chestXp * (1 + bonus / 100));
  gainXp(xp + chestXp);
  R = { won, stars, xp, chestXp, first, doubled: false, tried: false, waves: G.wave, atk, cards: pendingCards.slice(), goals: [] };
  R.goals = checkGoals();
  R.cards = pendingCards.slice();
  saveNow(); maybeBackup(JSON.stringify(P), false, 'mission end'); showResults();
}
function cardResultHtml(r) {
  if (r.setDone) return '<div class="cardrow" style="border-color:var(--gold)"><div class="ci" style="font-size:30px">\u{1F3C6}</div><div class="grow"><b>' + esc(r.name) + '</b><div class="muted">Reward: ' + esc(r.reward) + '</div></div></div>';
  const h = HERO_BY_ID[r.id];
  const tag = r.isNew ? '<span class="badge" style="background:#124d33;color:#9dffc4">NEW</span>' : r.levelUp ? '<span class="badge" style="background:#4a3a08;color:#ffe28a">LEVEL ' + r.levelUp + '!</span>' : r.dust ? '<span class="badge">maxed +\u2009' + r.dust + ' XP</span>' : '<span class="badge">duplicate</span>';
  return '<div class="cardrow r-' + h.rarity + '" style="border-color:var(--rc)"><canvas width="' + 64 * DPR + '" height="' + 64 * DPR + '" data-hero="' + h.id + '"></canvas><div class="grow"><b>' + esc(h.name) + '</b> ' + tag + '<div class="muted">' + RARITY[h.rarity].name + ' · ' + esc(r.source || '') + '</div></div></div>';
}
function paintHeroCanvases(root) {
  (root || document).querySelectorAll('canvas[data-hero]').forEach((c) => { const x = c.getContext('2d'); const sz = c.width / DPR; x.setTransform(DPR, 0, 0, DPR, 0, 0); drawHeroArt(x, sz, HERO_BY_ID[c.dataset.hero], c.dataset.locked === '1'); });
}
function showResults() {
  const m = G.m, list = TH.missions, nx = list[list.indexOf(m) + 1], atk = R.atk;
  const st = (n) => '<div class="big-stars">' + [0, 1, 2].map((i) => i < n ? '\u2605' : '<span class="off">\u2605</span>').join('') + '</div>';
  const winT = atk ? esc(TH.missionWord.charAt(0).toUpperCase() + TH.missionWord.slice(1)) + ' overrun!' : esc(TH.missionWord.charAt(0).toUpperCase() + TH.missionWord.slice(1)) + ' secured!';
  openModal('<h3>' + (R.won ? winT : (atk ? 'Push repelled' : 'Mission failed')) + '</h3><div class="muted">' + esc(TH.name) + ' · ' + esc(m.name) + ' · Day ' + m.day + ' · ' + (atk ? 'Attack' : 'Defend') + ' · ' + (hard() ? 'Hard' : 'Relaxed') + '</div>' +
    (R.won ? st(R.stars) : '<p class="muted">' + (atk ? 'You dealt ' + G.baseDmg + ' damage to the base over ' + G.wave + ' pushes.' : 'You cleared ' + R.waves + ' of ' + G.waveN + ' waves.') + ' Progress XP still counts.</p>') +
    '<div class="kv"><span>Mission XP' + (R.first ? ' (first clear +50%)' : '') + (setXpBonus() ? ' (+' + setXpBonus() + '% sets)' : '') + '</span><b>+' + R.xp + '</b></div>' +
    (R.won ? '<div class="chest"><div class="ci">\u{1F381}</div><div class="grow"><b>Chest opened</b><div class="muted">+' + R.chestXp + ' XP' + (R.doubled ? ' \u00d72 (doubled!)' : '') + '</div></div>' +
      (!R.doubled && !R.tried && QUESTIONS.length ? '<button class="gold" data-a="modalbtn" data-v="double">Double</button>' : '') + '</div>' : '') +
    R.cards.map(cardResultHtml).join('') +
    R.goals.map((g) => '<div class="cardrow" style="border-color:var(--good)"><div style="font-size:26px">\u2705</div><div class="grow"><b>Goal: ' + esc(g.goal) + '</b><div class="muted">+' + g.xp + ' XP</div></div></div>').join('') +
    '<div class="kv"><span>Commander</span><b>Lv ' + P.level + ' · ' + P.xp + '/' + xpNeed(P.level) + '</b></div>' +
    (P.pendingPicks ? '<div class="kv"><span style="color:var(--gold)">\u2605 Perk pick ready</span><b>' + P.pendingPicks + '</b></div>' : '') +
    '<div class="btns">' + (R.won && nx ? '<button class="pri" data-a="modalbtn" data-v="next">Next: ' + esc(nx.name) + '</button>' : '') + '<button data-a="modalbtn" data-v="replay">' + (R.won ? 'Replay' : 'Retry') + '</button><button data-a="modalbtn" data-v="menu">Menu</button></div>',
  (v) => {
    if (v === 'double') {
      R.tried = true;
      askQuestion({ title: 'Double the chest', note: 'Correct: chest XP doubled (+' + R.chestXp + ').', tags: m.tags }, (ok) => { if (ok) { R.doubled = true; gainXp(R.chestXp); saveNow(); } showResults(); });
      return;
    }
    const side = atk ? 'atk' : 'def';
    const go = () => { if (v === 'next') startMission(nx, null, side); else if (v === 'replay') startMission(m, null, side); else quitToMenu(); };
    if (P.pendingPicks > 0 && pickable().length) showPerkPick(go); else { closeModal(); go(); }
  });
  paintHeroCanvases(modalCard);
}
function gainXp(n) {
  P.xp += n; P.totalXp += n; let up = false;
  while (P.xp >= xpNeed(P.level)) { P.xp -= xpNeed(P.level); P.level++; P.pendingPicks++; up = true; }
  if (up) { toast('LEVEL ' + P.level + '!', '#5dff9b'); vib(40); sfx('level'); }
  updateHud();
}
const pickable = () => PERKS.filter((p) => pr(p.id) < p.max);
function showPerkPick(done) {
  const pool = pickable(); const pick = [];
  while (pick.length < 3 && pool.length) pick.push(pool.splice((Math.random() * pool.length) | 0, 1)[0]);
  if (!pick.length || P.pendingPicks <= 0) { closeModal(); done(); return; }
  openModal('<h3>Level up: pick a perk</h3><p class="muted">' + P.pendingPicks + ' pick' + (P.pendingPicks > 1 ? 's' : '') + ' waiting. Respec is free from the Perks screen.</p><div class="opts">' +
    pick.map((p) => '<button class="optc" data-a="modalbtn" data-v="' + p.id + '"><b><span class="br-' + p.br + '">' + p.br + '</span> · ' + p.name + ' <small class="muted">' + pr(p.id) + '/' + p.max + '</small></b><span>' + p.desc + '</span></button>').join('') +
    '</div><div class="btns"><button class="ghost" data-a="modalbtn" data-v="later">Decide later</button></div>',
  (id) => {
    if (id === 'later') { closeModal(); done(); return; }
    P.perks[id] = pr(id) + 1; P.pendingPicks--; saveNow(); updateHud();
    if (P.pendingPicks > 0 && pickable().length) showPerkPick(done); else { closeModal(); done(); }
  });
}
function quitToMenu() {
  if (G && G.state !== 'done') takeSnapshotIfBoundary();
  saveNow(); stopLoop(); G = null; showScreen('home');
}
function takeSnapshotIfBoundary() { /* snapshot is already from the last wave boundary; nothing to do mid-wave */ }

// ============================================================ screens
let curScreen = 'home';
function stars(n) { return '<span class="stars">' + [0, 1, 2].map((i) => i < n ? '\u2605' : '<span class="off">\u2605</span>').join('') + '</span>'; }
// ============================================================ menu state & screens (v3)
let menuTheme = null, menuSide = 'def';
function curMenuTheme() {
  if (!menuTheme) menuTheme = P.settings.theme && P.settings.theme !== 'auto' && THEME_BY_ID[P.settings.theme] ? P.settings.theme : weeklyTheme().id;
  return THEME_BY_ID[menuTheme] || THEMES[0];
}
const sideWord = (t, side) => side === 'atk' ? t.attackerSide : t.defenderSide;
const fmtTime = (t) => { if (!t) return 'never'; const d = new Date(t); return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) + ' ' + d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }); };
function heroDesc(h, lvl) {
  const sc = 1 + 0.15 * ((lvl || 1) - 1);
  const v = h.power.base * sc;
  return h.power.desc.replace('{p}', (Math.round(v * 10) / 10).toString());
}
function heroChipHtml(t, side) {
  const h = selectedHero(t, side), c = h && P.cards[h.id];
  if (!h) return '';
  return '<button class="herochip r-' + h.rarity + '" data-a="heropick" data-t="' + t.id + '" data-side="' + side + '"><canvas width="' + 44 * DPR + '" height="' + 44 * DPR + '" data-hero="' + h.id + '"></canvas><div class="grow"><div class="muted" style="font-size:11px">' + esc(sideWord(t, side)) + ' hero · tap to change</div><b>' + esc(h.name) + '</b> <span class="muted">Lv ' + c.lvl + '</span><div class="muted" style="font-size:12px">\u26A1 ' + esc(h.power.name) + ' · ' + esc(h.passive.desc) + '</div></div></button>';
}
function showHeroPick(t, side, after) {
  const list = heroesOf(t, side), sel = P.heroes[side][t.id];
  openModal('<h3>Pick your ' + esc(sideWord(t, side).replace(/s$/, '')) + '</h3><div class="muted">' + esc(t.name) + ' · overdrive fires the hero\u2019s superpower</div>' +
    list.map((h) => {
      const c = P.cards[h.id], owned = !!c;
      const need = owned ? RARITY[h.rarity].dups * c.lvl : 0;
      return '<div class="cardrow r-' + h.rarity + (sel === h.id ? ' selrow' : '') + '" style="border-color:var(--rc)"><canvas width="' + 60 * DPR + '" height="' + 60 * DPR + '" data-hero="' + h.id + '"' + (owned ? '' : ' data-locked="1"') + '></canvas><div class="grow"><b>' + (owned ? esc(h.name) : '???') + '</b> <span class="muted">' + RARITY[h.rarity].name + (owned ? ' · Lv ' + c.lvl + (c.lvl < MAX_HLVL ? ' · dup ' + c.dup + '/' + need : ' · MAX') : '') + '</span>' +
        (owned ? '<div style="font-size:12px">\u26A1 <b>' + esc(h.power.name) + '</b>: ' + esc(heroDesc(h, c.lvl)) + '</div><div style="font-size:12px" class="muted">Passive: ' + esc(h.passive.desc) + '</div><div style="font-size:11px;font-style:italic" class="muted">' + esc(h.flavor) + '</div>' : '<div class="muted" style="font-size:12px">Not found yet. Earn cards from clears, chests and goals.</div>') +
        '</div>' + (owned ? '<button class="' + (sel === h.id ? 'pri' : '') + '" data-a="modalbtn" data-v="' + h.id + '">' + (sel === h.id ? 'Picked' : 'Pick') + '</button>' : '') + '</div>';
    }).join('') + '<div class="btns"><button data-a="modalbtn" data-v="close">Close</button></div>',
  (v) => {
    if (v !== 'close') { P.heroes[side][t.id] = v; saveNow(); }
    closeModal(); if (after) after(); else if (!screenEl.hidden) showScreen(curScreen);
  });
  paintHeroCanvases(modalCard);
}
function startFromMenu(m, side) {
  const go = () => { P.snapshot = null; startMission(m, null, side); };
  if (P.snapshot && P.snapshot.mid) {
    const sm = missionById(P.snapshot.mid);
    confirmBox('Abandon your saved run on ' + esc(sm ? sm.m.name : P.snapshot.mid) + '?', go);
  } else go();
}
function showScreen(s) {
  curScreen = s; screenEl.hidden = false; closeModal(); bannerEl.hidden = true;
  const back = '<button class="ghost" data-a="nav" data-s="home" style="margin:-6px 0 6px -8px">\u2190 Back</button>';
  let h = '';
  if (s === 'home') {
    const need = xpNeed(P.level), snap = P.snapshot, t = curMenuTheme(), side = menuSide, wt = weeklyTheme();
    VIEW = t; applyThemeChrome();
    const store = side === 'atk' ? P.atkMissions : P.missions;
    const unlocked = (i) => i === 0 || (store[t.missions[i - 1].id] && store[t.missions[i - 1].id].clears > 0);
    const sm = snap && missionById(snap.mid);
    const owned = heroesOf(t, 'def').concat(heroesOf(t, 'atk')).filter((x) => P.cards[x.id]).length;
    h = '<div class="brand"><svg width="54" height="54" viewBox="-30 -30 60 60"><g fill="' + t.palette.accent + '" stroke="' + t.palette.accent + '" stroke-width="9" stroke-linecap="round">' +
      [0, 120, 240].map((a) => { const r = a * Math.PI / 180 - Math.PI / 2, x = Math.cos(r) * 15, y = Math.sin(r) * 15; return '<line x1="0" y1="0" x2="' + x.toFixed(1) + '" y2="' + y.toFixed(1) + '"/><circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="8" stroke="none"/>'; }).join('') +
      '</g><circle r="6" fill="#ffd24a"/></svg><div><h1>Spinner TD</h1><div class="sub">' + esc(t.name) + ' · ad-free · v' + APP_VERSION + '</div></div></div>' +
      '<div class="card"><div class="row"><div class="grow"><b>Commander Lv ' + P.level + '</b> <span class="muted">' + P.xp + '/' + need + ' XP</span></div>' + (P.pendingPicks ? '<span class="badge" style="background:#4a3a08;color:#ffe28a">\u2605 ' + P.pendingPicks + ' perk pick</span>' : '') + '</div><div class="xpbar" style="margin-top:8px;height:7px"><i style="width:' + Math.min(100, P.xp / need * 100) + '%"></i></div></div>' +
      (snap && sm ? '<button class="pri" style="width:100%;margin-top:12px" data-a="continue">Resume ' + esc(sm.m.name) + ' · ' + (snap.side === 'atk' ? 'Attack' : 'Defend') + ' · wave ' + (snap.wave + 1) + '</button>' : '') +
      (P.flags.migrationCards && !P.flags.migrationSeen ? '<div class="card" style="margin-top:10px;border-color:var(--gold)"><b>Welcome to v3!</b><div class="muted">Your progress was kept. You got ' + P.flags.migrationCards.length + ' hero card(s) for missions you already cleared, plus starter heroes.</div><button data-a="migseen" style="margin-top:6px">Show me the binder</button></div>' : '') +
      '<h2>Theme</h2><div class="themebar">' + THEMES.map((x) => '<button class="tchip' + (x.id === t.id ? ' on' : '') + '" data-a="theme" data-t="' + x.id + '">' + esc(x.name) + (x.id === wt.id ? '<small>this week</small>' : '<small>replay</small>') + '</button>').join('') +
      (P.settings.theme !== 'auto' ? '<button class="tchip" data-a="theme" data-t="auto">Follow week<small>auto</small></button>' : '') + '</div>' +
      '<div class="sideseg"><button class="' + (side === 'def' ? 'on' : '') + '" data-a="side" data-v="def">\u{1F6E1} Hero<span>defend</span></button><button class="' + (side === 'atk' ? 'on' : '') + '" data-a="side" data-v="atk">\u2620 Zombie<span>attack</span></button></div>' +
      heroChipHtml(t, side) +
      '<h2>' + esc(t.name) + ' · ' + (side === 'atk' ? 'Attack as ' + esc(t.attackerSide) : 'Defend as ' + esc(t.defenderSide)) + '</h2>' +
      t.missions.map((m, i) => { const r = store[m.id], ok = unlocked(i); return '<div class="card mc' + (ok ? '' : ' locked') + '"><div class="day">' + m.day + '</div><div class="grow"><div class="nm">' + esc(m.name) + '</div><div class="ds">' + esc(m.blurb) + '</div><div class="ds">' + m.waves + (side === 'atk' ? ' pushes' : ' waves') + (m.day >= 7 ? ' · boss' : '') + '</div>' + (r && r.clears ? stars(r.stars) : '<span class="muted" style="font-size:12px">' + (ok ? 'Not cleared' : 'Clear the previous mission') + '</span>') + '</div>' + (ok ? '<button class="pri" data-a="play" data-m="' + m.id + '">' + (side === 'atk' ? 'Attack' : 'Play') + '</button>' : '<button disabled>\u{1F512}</button>') + '</div>'; }).join('') +
      '<div class="grid2" style="margin-top:12px"><button data-a="nav" data-s="binder">\u{1F0CF} Binder (' + owned + '/8)</button><button data-a="nav" data-s="goals">\u{1F3AF} Goals</button><button data-a="nav" data-s="perks">Perks' + (P.pendingPicks || P.unspent ? ' \u2605' : '') + '</button><button data-a="nav" data-s="study">Study</button><button data-a="nav" data-s="settings">Settings</button><button data-a="nav" data-s="save">\u{1F4BE} Save</button></div>' +
      '<div class="foot">No ads. No tracking. Works offline.<br>Difficulty: ' + (hard() ? 'Hard' : 'Relaxed') + ' · Spin: ' + (P.settings.spin === 'auto' ? 'Auto' : 'Charge') + '</div>';
  } else if (s === 'binder') {
    const total = THEMES.reduce((n, t) => n + t.heroes.length, 0), have = THEMES.reduce((n, t) => n + t.heroes.filter((x) => P.cards[x.id]).length, 0);
    h = back + '<h1>Card Binder</h1><p class="muted">' + have + ' of ' + total + ' heroes found. Duplicates level a hero up (max Lv ' + MAX_HLVL + ', +15% power per level).</p>' +
      THEMES.map((t) => ['def', 'atk'].map((side) => {
        const list = heroesOf(t, side), got = list.filter((x) => P.cards[x.id]).length, done = P.sets[t.id + '_' + side], rw = t.setRewards[side];
        return '<h2>' + esc(t.name) + ' · ' + esc(sideWord(t, side)) + ' <span class="muted">' + got + '/' + list.length + '</span></h2>' +
          '<div class="binder">' + list.map((x) => {
            const c = P.cards[x.id], fresh = c && c.fresh;
            return '<button class="bcard r-' + x.rarity + (c ? '' : ' locked') + (fresh ? ' fresh' : '') + '" data-a="herodetail" data-id="' + x.id + '"><canvas width="' + 72 * DPR + '" height="' + 72 * DPR + '" data-hero="' + x.id + '"' + (c ? '' : ' data-locked="1"') + '></canvas><div class="bn">' + (c ? esc(x.name) : '???') + '</div><div class="br">' + RARITY[x.rarity].name + (c ? ' · Lv ' + c.lvl : '') + '</div>' + (c && c.lvl < MAX_HLVL ? '<div class="dupbar"><i style="width:' + Math.round(100 * c.dup / (RARITY[x.rarity].dups * c.lvl)) + '%"></i></div>' : '') + '</button>';
          }).join('') + '</div>' +
          '<div class="muted" style="font-size:12px;margin-top:4px">' + (done ? '\u2705 Set complete: ' : 'Complete the set: ') + esc(rw.name) + '</div>';
      }).join('')).join('');
  } else if (s === 'goals') {
    h = back + '<h1>Goals</h1><p class="muted">Goals pay commander XP and hero cards.</p>' +
      goalsList().map((g) => { const done = !!P.goals[g.id], cur = Math.min(g.need, g.cur()); return '<div class="card goal' + (done ? ' done' : '') + '"><div class="row"><div class="grow"><b>' + (done ? '\u2705 ' : '') + esc(g.name) + '</b><div class="muted" style="font-size:12px">' + esc(g.desc) + '</div></div><span class="muted">' + cur + '/' + g.need + '</span></div><div class="dupbar" style="margin-top:6px"><i style="width:' + Math.round(100 * cur / g.need) + '%"></i></div><div class="muted" style="font-size:12px;margin-top:4px">Reward: +' + g.rw.xp + ' XP, ' + g.rw.cards + ' card' + (g.rw.cards > 1 ? 's' : '') + (g.rw.min ? ' (' + g.rw.min + '+)' : '') + '</div></div>'; }).join('');
  } else if (s === 'perks') {
    const brs = ['Offense', 'Economy', 'Defense', 'Study'];
    h = back + '<h1>Perks</h1><p class="muted">Level ' + P.level + ' · ' + (P.pendingPicks ? '<b style="color:var(--gold)">' + P.pendingPicks + ' pick(s) waiting</b> · ' : '') + (P.unspent ? '<b style="color:var(--good)">' + P.unspent + ' free point(s)</b> · ' : '') + 'Respec is free between missions.</p>' +
      '<div class="btns">' + (P.pendingPicks && pickable().length ? '<button class="gold" data-a="pickperks">Pick perk</button>' : '') + '<button data-a="respec">Respec (free)</button></div>' +
      brs.map((br) => '<h2 class="br-' + br + '">' + br + '</h2><div class="card">' + PERKS.filter((p) => p.br === br).map((p) => '<div class="perk"><div class="grow"><div class="pn">' + p.name + '</div><div class="pd">' + p.desc + '</div><div class="pips">' + Array.from({ length: p.max }, (_, i) => '<i class="' + (i < pr(p.id) ? 'on' : '') + '"></i>').join('') + '</div></div>' + (P.unspent > 0 && pr(p.id) < p.max ? '<button data-a="perkplus" data-id="' + p.id + '">+</button>' : '') + '</div>').join('') + '</div>').join('');
  } else if (s === 'study') {
    const now = Date.now(), ids = QUESTIONS.map((q) => q.id);
    const due = ids.filter((id) => P.srs[id] && P.srs[id].due <= now).length, fresh = ids.filter((id) => !P.srs[id]).length, mastered = ids.filter((id) => P.srs[id] && P.srs[id].mastered).length;
    const acc = (a, c) => a ? Math.round(c / a * 100) + '%' : '--';
    const boxes = [1, 2, 3, 4].map((b) => ids.filter((id) => P.srs[id] && !P.srs[id].mastered && P.srs[id].box === b).length);
    h = back + '<h1>Study</h1><p class="muted">Optional side bonus: CompTIA A+ and Network+. Missed questions come back after 1, 3, 7 and 14 days; mastered ones every 30 days.</p>' +
      (QUESTIONS.some((q) => (q.tags || []).includes('placeholder')) ? '<div class="card" style="border-color:#6a3a12;margin-bottom:10px"><span class="badge ph">PLACEHOLDER</span> <span class="muted">These ' + QUESTIONS.length + ' sample questions will be replaced by real ones.</span></div>' : '') +
      '<div class="card"><div class="kv"><span>Answered</span><b>' + P.stats.answered + '</b></div><div class="kv"><span>Accuracy</span><b>' + acc(P.stats.answered, P.stats.correct) + '</b></div>' +
      Object.entries(P.stats.byExam).map(([k, v]) => '<div class="kv"><span>' + esc(k) + '</span><b>' + acc(v.a, v.c) + ' (' + v.a + ')</b></div>').join('') +
      '<div class="kv"><span>Due now</span><b>' + due + '</b></div><div class="kv"><span>New</span><b>' + fresh + '</b></div><div class="kv"><span>Boxes 1d/3d/7d/14d</span><b>' + boxes.join(' / ') + '</b></div><div class="kv"><span>Mastered</span><b>' + mastered + '</b></div><div class="kv"><span>Current streak</span><b>' + P.streak + '</b></div></div>' +
      '<div class="btns"><button class="pri" data-a="practice"' + (QUESTIONS.length ? '' : ' disabled') + '>Practice a question</button></div>';
  } else if (s === 'settings') {
    h = back + '<h1>Settings</h1>' +
      '<div class="set"><div class="lbl">Spin meter</div>' + seg('spin', [['auto', 'Auto'], ['charge', 'Charge']]) + '<div class="hint">Auto fires overdrive when full. Charge keeps building past full; flick the spinner to release. Strength m(t) = 1 + 0.5\u221a(t\u22121), t capped at 5 (2.0x).</div></div>' +
      '<div class="set"><div class="lbl">Auto overdrive</div>' + seg('autoOverdrive', [['true', 'On'], ['false', 'Off']]) + '<div class="hint">When off (Auto mode), a full meter waits until you spin or flick the spinner.</div></div>' +
      '<div class="set"><div class="lbl">Difficulty</div>' + seg('diff', [['relaxed', 'Relaxed'], ['hard', 'Hard']]) + '<div class="hint">Hard: tougher, faster enemies, 15 lives, shorter breaks.</div></div>' +
      '<div class="set"><div class="lbl">Theme</div>' + seg('theme', [['auto', 'This week']].concat(THEMES.map((t) => [t.id, t.name]))) + '<div class="hint">This week: ' + esc(weeklyTheme().name) + '. Themes rotate every Monday. Any theme can be replayed from the home screen.</div></div>' +
      (Object.keys(SPIN_SKINS).some((k) => P.cosmetics[k]) ? '<div class="set"><div class="lbl">Spinner skin</div>' + seg('spinnerSkin', [['auto', 'Auto'], ['default', 'Classic']].concat(Object.keys(SPIN_SKINS).filter((k) => P.cosmetics[k]).map((k) => [k, k === 'spin_cyan' ? 'Cyan' : 'Toxic']))) + '</div>' : '') +
      '<div class="set"><div class="lbl">Sound</div>' + seg('sound', [['false', 'Off'], ['true', 'On']]) + '</div>' +
      '<div class="set"><div class="lbl">Haptics</div>' + seg('haptics', [['true', 'On'], ['false', 'Off']]) + '</div>' +
      '<div class="set"><div class="lbl">FPS counter</div>' + seg('fps', [['false', 'Off'], ['true', 'On']]) + '</div>' +
      '<div class="set"><div class="lbl">Version</div><div class="kv"><span>Spinner TD v' + APP_VERSION + '</span><b id="updState">' + updStateText() + '</b></div><div class="btns"><button data-a="checkup">Check for updates</button></div></div>';
  } else if (s === 'save') {
    const list = BACKUPS.slice().sort((a, b) => b.t - a.t);
    h = back + '<h1>Save</h1>' +
      '<div class="card"><div class="kv"><span>Auto-save</span><b>on</b></div><div class="kv"><span>Last saved</span><b id="lastSavedT">' + fmtTime(lastSavedAt) + '</b></div><div class="kv"><span>Last backup</span><b id="lastBackupT">' + fmtTime(lastBackupAt) + '</b></div></div>' +
      '<p class="muted">Progress saves on its own after waves, missions, settings changes and when the app is hidden. Backups are snapshots kept in a rotating set of ' + BACKUP_SLOTS + ' (at most one automatic backup every 10 minutes, plus one at each mission end when due). Clearing the browser\u2019s site data wipes local saves, so download a backup now and then.</p>' +
      '<h2>Backup snapshots</h2><div class="btns"><button class="pri" data-a="backupnow">Back up now</button></div>' +
      (list.length ? list.map((b) => '<div class="card bk"><div class="grow"><b>' + fmtTime(b.t) + '</b> <span class="muted">' + esc(b.reason || '') + '</span><div class="muted" style="font-size:12px">Lv ' + (b.summary ? b.summary.level : '?') + ' · ' + (b.summary ? b.summary.stars : 0) + ' stars · ' + (b.summary ? b.summary.cards : 0) + ' cards</div></div><button data-a="restorebk" data-slot="' + b.slot + '">Restore</button></div>').join('') : '<p class="muted">No backups yet.</p>') +
      '<h2>Backup file</h2><div class="btns"><button class="pri" data-a="download">Download backup</button><button data-a="restorefile">Restore from file</button></div>' +
      '<h2>Copy / paste</h2><div class="btns"><button data-a="export">Export</button><button data-a="copy">Copy</button><button data-a="import">Import</button></div>' +
      '<textarea id="saveBox" placeholder="Export fills this box. To import, paste a backup here and tap Import."></textarea><p class="muted" id="saveMsg"></p><p class="muted" id="persistMsg"></p>';
  }
  screenEl.innerHTML = h; screenEl.scrollTop = 0;
  paintHeroCanvases(screenEl);
  if (s === 'binder') { let ch = false; for (const k in P.cards) if (P.cards[k].fresh) { P.cards[k].fresh = false; ch = true; } if (ch) saveNow(); }
  if (s === 'save' && navigator.storage && navigator.storage.persisted) navigator.storage.persisted().then((p) => { const el = $('#persistMsg'); if (el) el.textContent = 'Persistent storage: ' + (p ? 'granted' : 'not granted (the browser may evict data under storage pressure)'); });
}
function showHeroDetail(id) {
  const h = HERO_BY_ID[id], c = P.cards[id], t = THEME_BY_ID[h.theme];
  const sel = P.heroes[h.side][h.theme] === id;
  openModal('<div style="text-align:center"><canvas width="' + 130 * DPR + '" height="' + 130 * DPR + '" data-hero="' + id + '"' + (c ? '' : ' data-locked="1"') + '></canvas></div><h3 style="text-align:center">' + (c ? esc(h.name) : '???') + '</h3><div class="muted" style="text-align:center">' + RARITY[h.rarity].name + ' · ' + esc(t.name) + ' · ' + esc(sideWord(t, h.side)) + (c ? ' · Lv ' + c.lvl : '') + '</div>' +
    (c ? '<p>\u26A1 <b>' + esc(h.power.name) + '</b>: ' + esc(heroDesc(h, c.lvl)) + '</p><p class="muted">Passive: ' + esc(h.passive.desc) + '</p><p class="muted" style="font-style:italic">' + esc(h.flavor) + '</p>' +
      (c.lvl < MAX_HLVL ? '<p class="muted">Duplicates to next level: ' + c.dup + '/' + RARITY[h.rarity].dups * c.lvl + '</p>' : '<p class="muted">Max level. Extra duplicates turn into XP.</p>') : '<p class="muted">Not found yet.</p>') +
    '<div class="btns">' + (c && !sel ? '<button class="pri" data-a="modalbtn" data-v="pick">Use this hero</button>' : '') + '<button data-a="modalbtn" data-v="close">Close</button></div>',
  (v) => { if (v === 'pick') { P.heroes[h.side][h.theme] = id; saveNow(); } closeModal(); showScreen('binder'); });
  paintHeroCanvases(modalCard);
}

// ---------- save area actions ----------
async function restoreProfile(o, reason) {
  try { await keepPreCopy(JSON.stringify(P), 'before-' + reason); } catch (e) { /* ignore */ }
  await maybeBackup(JSON.stringify(P), true, 'before ' + reason);
  P = migrateProfile(o);
  await saveNow(); updateHud(true); showScreen('save');
  const el = $('#saveMsg'); if (el) el.textContent = 'Restored (' + reason + '). Your previous progress was backed up first.';
}
function applyImported(o, reason) {
  if (!validProfile(o)) { const el = $('#saveMsg'); if (el) el.textContent = 'Not a Spinner TD save, or it comes from a newer version.'; return; }
  confirmBox('Replace your current progress with this backup? Your current progress is backed up first.', () => { restoreProfile(o, reason); });
}
function downloadBackup() {
  const blob = new Blob([JSON.stringify(P, null, 1)], { type: 'application/json' });
  const url = URL.createObjectURL(blob), a = document.createElement('a');
  const d = new Date(), pad = (n) => String(n).padStart(2, '0');
  a.href = url; a.download = 'spinner-td-backup-' + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + '-' + pad(d.getHours()) + pad(d.getMinutes()) + '.json';
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 5000);
  const el = $('#saveMsg'); if (el) el.textContent = 'Backup downloaded: ' + a.download;
}
function doImport() {
  const txt = $('#saveBox').value.trim();
  let o; try { o = JSON.parse(txt); } catch (e) { $('#saveMsg').textContent = 'That isn\u2019t valid JSON.'; return; }
  applyImported(o, 'paste import');
}

// ============================================================ toast, haptics, sound
let toastT = 0;
function toast(msg, color) { toastEl.textContent = msg; toastEl.style.color = color || '#fff'; toastEl.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('on'), 1100); }
function vib(ms) { if (P.settings.haptics && navigator.vibrate) try { navigator.vibrate(ms); } catch (e) { /* ignore */ } }
let ac = null, lastSfx = {};
function unlockAudio() { if (P.settings.sound && !ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ac = null; } } }
const SFX = { place: [520, 0.06, 'triangle'], upgrade: [760, 0.09, 'triangle'], kill: [300, 0.04, 'square'], breach: [120, 0.2, 'sawtooth'], wave: [440, 0.12, 'sine'], clear: [660, 0.15, 'sine'],
  od: [880, 0.25, 'sawtooth'], tank: [180, 0.12, 'square'], right: [980, 0.12, 'sine'], wrong: [200, 0.15, 'triangle'], level: [1040, 0.3, 'sine'], win: [780, 0.4, 'sine'], lose: [160, 0.4, 'triangle'] };
function sfx(k) {
  if (!P.settings.sound || !ac) return;
  const now = ac.currentTime; if (lastSfx[k] && now - lastSfx[k] < 0.05) return; lastSfx[k] = now;
  const [f, d, type] = SFX[k]; const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, now); if (k === 'od' || k === 'level' || k === 'win') o.frequency.exponentialRampToValueAtTime(f * 1.6, now + d);
  g.gain.setValueAtTime(k === 'kill' ? 0.04 : 0.09, now); g.gain.exponentialRampToValueAtTime(0.0001, now + d);
  o.connect(g).connect(ac.destination); o.start(now); o.stop(now + d + 0.02);
}

// ============================================================ lifecycle
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { saveNow(); stopLoop(); if (G && G.state !== 'done' && modalEl.hidden) showPause(); }
  else if (G) { startLoop(); }
});
window.addEventListener('pagehide', () => { saveNow(); });

// test/debug hooks (read-only helpers for automated checks)
// ============================================================ service worker updates
let swReg = null, waitingSW = null, reloading = false;
function updStateText() { return waitingSW ? 'update ready' : swReg ? 'up to date' : 'offline mode unavailable'; }
function showUpdateBar(w) {
  waitingSW = w || waitingSW;
  const bar = $('#updBar'); if (bar) bar.hidden = false;
  const st = $('#updState'); if (st) st.textContent = updStateText();
}
function watchReg(reg) {
  swReg = reg;
  if (reg.waiting && navigator.serviceWorker.controller) showUpdateBar(reg.waiting);
  reg.addEventListener('updatefound', () => {
    const nw = reg.installing; if (!nw) return;
    nw.addEventListener('statechange', () => { if (nw.state === 'installed' && navigator.serviceWorker.controller) showUpdateBar(reg.waiting || nw); });
  });
}
function setupUpdates() {
  if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (reloading) return; reloading = true; saveNow(); location.reload(); });
  navigator.serviceWorker.register('sw.js').then((reg) => {
    watchReg(reg);
    const check = () => reg.update().catch(() => {});
    document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
    setInterval(check, 30 * 60000);
  }).catch((e) => console.warn('SW registration failed', e));
}
function checkForUpdate(manual) {
  if (!swReg) { toast('Updates are not available here', '#ff5d7a'); return; }
  swReg.update().then(() => {
    setTimeout(() => {
      if (swReg.waiting) showUpdateBar(swReg.waiting);
      else if (manual) toast('You are on the latest version', '#5dff9b');
      const st = $('#updState'); if (st) st.textContent = updStateText();
    }, 1200);
  }).catch(() => { if (manual) toast('Could not check for updates (offline?)', '#ff5d7a'); });
}
function applyUpdate() {
  saveNow();
  const w = waitingSW || (swReg && swReg.waiting);
  if (w) { reloading = false; w.postMessage({ type: 'SKIP_WAITING' }); setTimeout(() => { if (!reloading) { reloading = true; location.reload(); } }, 3000); }
  else location.reload();
}
$('#updBar').addEventListener('click', applyUpdate);
$('#fileIn').addEventListener('change', (ev) => {
  const f = ev.target.files && ev.target.files[0]; if (!f) return;
  const rd = new FileReader();
  rd.onload = () => { let o = null; try { o = JSON.parse(String(rd.result)); } catch (e) { o = null; } if (!o) { const el = $('#saveMsg'); if (el) el.textContent = 'That file isn\u2019t valid JSON.'; return; } applyImported(o, 'file restore'); };
  rd.onerror = () => { const el = $('#saveMsg'); if (el) el.textContent = 'Could not read that file.'; };
  rd.readAsText(f);
});

// test/debug hooks (read-only helpers for automated checks)
window.__TD = {
  get G() { return G; }, get P() { return P; }, THEMES, UNITS, APP_VERSION,
  get missions() { return THEMES.flatMap((t) => t.missions); },
  place: (k, c, r) => G && tryBuild(k, c, r), upgrade: (c, r) => { const t = G && G.occ.get(c + ',' + r); if (t) upgradeTower(t); return !!t; },
  start: (id, side) => { const f = missionById(id); if (f) startMission(f.m, null, side || 'def'); }, speed: (n) => { if (G) G.speed = n; }, go: () => callEarly(),
  deploy: (k) => deployAttacker(k), atkUp: (k) => upgradeAttacker(k),
  canPlace: (k, c, r) => G && canPlace(k, c, r), save: () => saveNow(), xpNeed,
  simFast: (sec) => { let n = Math.round(sec / STEP); while (n-- > 0 && simRunning()) update(STEP); return G && G.state; },
  modalOpen: () => !modalEl.hidden, perf: () => ({ avg: PERF.n ? PERF.sum / PERF.n : 0, max: PERF.max, over: PERF.over, n: PERF.n }), perfReset: () => { PERF.n = PERF.sum = PERF.max = PERF.over = 0; },
  stress: (n) => { for (let i = 0; i < n; i++) { const e = spawnEnemy(['basic', 'fast', 'heavy'][i % 3], i % 25 === 0, Math.random() * G.path.len * 0.8); if (e) e.maxHp = e.hp = e.hp * 40; } }, pick: (v) => modalHandler && modalHandler(v), modalHtml: () => modalCard.innerHTML,
  tileKind: (c, r) => G && tileKind(c, r), costOf: (k, i) => costOf(k, i), upgradeT: (t) => upgradeTower(t),
  grant: (n, th, side) => { pendingCards.length = 0; const r = grantCards(n, th, side, 'test'); return r; },
  backups: () => BACKUPS.map((b) => ({ slot: b.slot, t: b.t, reason: b.reason, summary: b.summary })),
  backupNow: () => maybeBackup(JSON.stringify(P), true, 'manual'),
  screen: (s) => showScreen(s), od: () => triggerOD(1), dump: () => enemies.filter((e) => e.active).map((e) => [e.type, +e.hp.toFixed(0), +e.maxHp.toFixed(0), +e.dist.toFixed(2), e.blockedBy ? e.blockedBy.type : '-', e.frozen, e.stun, +e.speed.toFixed(2), e.slowP, e.uid, +e.coldT.toFixed(1), +e.burnT.toFixed(1)]), weekly: () => weeklyTheme().id, enemies: () => enemies.filter((e) => e.active).length,
};

async function boot() {
  await loadSave();
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  await loadQuestions();
  layout(); updateHud(true); refreshAutoOdBtn(); showScreen('home');
  setupUpdates();
}
boot();
})();
