/* Spinner TD v3: hero cards, rotating themes, Hero/Zombie sides
   Plain Canvas 2D, no libraries, no build step. Offline, no tracking.
   Sections: constants/data, storage, questions+SRS, layout, sprites, mission sim, render, UI. */
'use strict';
(function () {
// ============================================================ constants & data
const SAVE_VER = 4, COLS = 9, ROWS = 12, STEP = 1 / 60, DAY_MS = 86400000;
const APP_VERSION = '5.1.0-alpha.1', BACKUP_SLOTS = 5, BACKUP_MIN_GAP = 10 * 60000;
const SRS_DAYS = [1, 3, 7, 14], MASTER_DAYS = 30;
const DPR = Math.min(2, window.devicePixelRatio || 1);
const CHARGE_CAP = 20, CHARGE_MAX_T = 5, OD_BASE = 5;
const DAYMUL = [1, 1.1, 1.22, 1.32, 1.42, 1.52, 1.65, 1.78, 1.92, 2.06, 2.2, 2.35];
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
const eSkin = (type) => TH.enemies[type] || ATK_EXTRA_SKIN(type);
const uSkin = (type) => TH.units[type] || (TH.build && TH.build[type]) || THEMES[0].build[type];
const uName = (type) => uSkin(type).name;
const eName = (type) => eSkin(type).name;
function weekIndex(d) { const x = d || new Date(); const day = Math.floor(Date.UTC(x.getFullYear(), x.getMonth(), x.getDate()) / DAY_MS); return Math.floor((day + 3) / 7); } // weeks start Monday
function weeklyTheme() { return THEMES[((weekIndex() % THEMES.length) + THEMES.length) % THEMES.length]; }
const missionById = (id) => { for (const t of THEMES) { for (const m of t.missions) if (m.id === id) return { m, t }; for (const h of t.heroes) if (h.signatureLevel && h.signatureLevel.id === id) return { m: h.signatureLevel, t, hero: h }; } return null; };
const themeOfMission = (id) => (missionById(id) || {}).t || THEMES[0];

// ---------- heroes ----------
const RARITY = { common: { w: 60, dups: 2, name: 'Common' }, rare: { w: 27, dups: 3, name: 'Rare' }, epic: { w: 10, dups: 4, name: 'Epic' }, legendary: { w: 3, dups: 5, name: 'Legendary' } };
const MAX_HLVL = 5;
const HERO_BY_ID = {};
for (const t of THEMES) for (const h of t.heroes) { h.theme = t.id; HERO_BY_ID[h.id] = h; }
const heroesOf = (th, side) => th.heroes.filter((h) => h.side === side);
const hlvl = (id) => (P.cards[id] ? P.cards[id].lvl : (G && G.storyHero && G.storyHero.id === id ? 1 : 0));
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
    settings: { spin: 'auto', autoOverdrive: true, diff: 'relaxed', sound: true, haptics: true, fps: false, theme: 'auto',
      gfx: 'high', mute: false, showStats: true, testMode: false, waveBreak: '20', bossDecay: '1', volMaster: 80, volMusic: 45, volSfx: 80, focus: { mode: 'mixed', exams: ['N10-009', '220-1201', '220-1202'], domains: [] } },
    snapshot: null, savedAt: 0, created: Date.now(),
    cards: {}, heroes: { def: {}, atk: {} }, goals: {}, sets: {}, cosmetics: {}, flags: {},
    atkMissions: {}, stats2: { atkWins: 0, defWins: 0, cardsEarned: 0, ods: 0 },
    daily: null, mastery: {}, runs: 0, pity: 0, ultCharge: 0, alphaResetVersion: '5.0.0-alpha.1', betaResetVersion: '5.0.0-beta.2' };
}
const pr = (id) => P.perks[id] || 0;
const hard = () => P.settings.diff === 'hard' || P.settings.diff === 'normal' || P.settings.diff === 'veteran';
const veteran = () => P.settings.diff === 'veteran';
const diffName = () => veteran() ? 'Veteran' : hard() ? 'Normal' : 'Relaxed';
const parTime = (m) => Math.round(m.waves * 22 + 30);
const xpNeed = (L) => Math.round(80 * Math.pow(L, 1.15));

const ALPHA_RESET_VERSION = '5.0.0-alpha.1';
const BETA_RESET_VERSION = '5.0.0-beta.2';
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
    const betaResetDue = best.betaResetVersion !== BETA_RESET_VERSION;
    if (betaResetDue) await keepPreCopy(JSON.stringify(best), 'pre-beta-reset-5.0.0-beta.2');
    P = migrateProfile(best);
    if (betaResetDue) { P.flags.betaResetSaved = true; await saveNow(); }
    lastSavedAt = P.savedAt || 0;
    if (old) { await maybeBackup(JSON.stringify(P), true, 'after migration'); saveNow(); }
    else if (P.flags && P.flags.alphaResetAt && !P.flags.alphaResetSaved) { P.flags.alphaResetSaved = true; saveNow(); }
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
  p.mastery = o.mastery || {};
  p.settings.focus = Object.assign({ mode: 'mixed', exams: ['N10-009', '220-1201', '220-1202'], domains: [] }, (o.settings && o.settings.focus) || {});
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
  if ((o.v || 1) < 4) {
    p.flags.migratedFrom = p.flags.migratedFrom || (o.v || 1);
    p.flags.migratedTo4 = true;
    // v3 'hard' becomes v4 'Normal' (same numbers); Veteran is new
    if (p.settings.diff === 'hard') p.settings.diff = 'normal';
    if (p.settings.sound === false) p.settings.mute = false;
  }
  if (!p.flags.soundUnified454) {
    const soundOn = p.settings.mute === true ? false : true;
    p.settings.sound = soundOn; p.settings.mute = !soundOn; p.flags.soundUnified454 = true;
  } else {
    p.settings.sound = !!p.settings.sound; p.settings.mute = !p.settings.sound;
  }
  if (p.settings.showStats === undefined) p.settings.showStats = true;
  if (p.settings.testMode === undefined) p.settings.testMode = false;
  p.storyCleared = Object.assign({}, (o && o.storyCleared) || {});
  p.storyArcs = JSON.parse(JSON.stringify((o && o.storyArcs) || {}));
  if (o && o.coreLoadouts) p.coreLoadouts = JSON.parse(JSON.stringify(o.coreLoadouts));
  if (o && o.coreCardsOwned) p.coreCardsOwned = Object.assign({}, o.coreCardsOwned);
  if (o && typeof o.coreRow2Unlocked === 'boolean') p.coreRow2Unlocked = o.coreRow2Unlocked;
  if (o && o.coreStage) p.coreStage = Object.assign({}, o.coreStage);
  if (o && o.coreModules) p.coreModules = JSON.parse(JSON.stringify(o.coreModules));
  if (o && Array.isArray(o.coreChips)) p.coreChips = JSON.parse(JSON.stringify(o.coreChips));
  if (o && o.corePity) p.corePity = Object.assign({}, o.corePity);
  // v5.0.0-alpha.5: Grid Battler + Offline Patrol persistence
  p.gridBestStage = Math.max(0, Math.floor(Number((o && o.gridBestStage) || p.gridBestStage || 0)) || 0);
  if (typeof p.patrolLastClaim !== 'number' || !(p.patrolLastClaim > 0)) p.patrolLastClaim = Date.now() - 2 * 3600 * 1000;
  if (!p.patrolQuick || typeof p.patrolQuick !== 'object') p.patrolQuick = { day: '', used: 0 };
  if (o && typeof o.coreStudyKeys === 'number') p.coreStudyKeys = o.coreStudyKeys;
  // v5.0.0-alpha.8: Hero & Card Collection, Coins & Rare/Epic pity counters persist
  if (o && o.collectionA8 && typeof o.collectionA8 === 'object') p.collectionA8 = JSON.parse(JSON.stringify(o.collectionA8));
  for (const k in p.storyCleared) { if (p.storyCleared[k] && (!p.storyArcs[k] || !p.storyArcs[k][1])) { p.storyArcs[k] = p.storyArcs[k] || {}; p.storyArcs[k][1] = { clears: 1, stars: 1 }; } }
  if (o && o.selectedTheme && !THEME_BY_ID[o.selectedTheme]) p.selectedTheme = THEMES[0].id;
  if (p.settings && p.settings.theme && p.settings.theme !== 'auto' && !THEME_BY_ID[p.settings.theme]) p.settings.theme = 'auto';
  for (const side of ['def', 'atk']) {
    if (!p.heroes[side]) p.heroes[side] = {};
    for (const tid of Object.keys(p.heroes[side])) {
      const hid = p.heroes[side][tid];
      if (!THEME_BY_ID[tid] || !HERO_BY_ID[hid]) delete p.heroes[side][tid];
    }
  }
  if (p.snapshot && !missionById(p.snapshot.mid)) p.snapshot = null;
  if (p.alphaResetVersion !== ALPHA_RESET_VERSION) {
    const keepSettings = Object.assign({}, p.settings);
    const keepSrs = p.srs, keepStats = p.stats, keepCreated = p.created;
    const fresh = newProfile();
    for (const k of Object.keys(p)) if (!(k in fresh)) delete p[k];
    Object.assign(p, fresh);
    p.settings = keepSettings; p.srs = keepSrs || {}; p.stats = keepStats || fresh.stats; p.created = keepCreated || fresh.created;
    p.storyCleared = {};
    p.storyArcs = {};
    p.alphaResetVersion = ALPHA_RESET_VERSION;
    p.flags.alphaResetAt = Date.now();
  }
  // v5.0.0-beta.2: one-time clean Beta reset to Level 1. Game progress is wiped; study data is kept intact.
  if (!o || o.betaResetVersion !== BETA_RESET_VERSION) { // raw save: mergeProfile() fills defaults from newProfile()
    const keepSettings = Object.assign({}, p.settings);
    const keepSrs = p.srs, keepStats = p.stats, keepStreak = p.streak, keepCreated = p.created;
    const keepStudyGoal = p.goals && p.goals.study25; // already-claimed study goal must not pay out XP again
    const fresh = newProfile();
    for (const k of Object.keys(p)) if (!(k in fresh)) delete p[k];
    Object.assign(p, JSON.parse(JSON.stringify(fresh)));
    p.settings = keepSettings; p.srs = keepSrs || {}; p.stats = keepStats || fresh.stats;
    p.streak = keepStreak || 0; p.created = keepCreated || fresh.created;
    if (keepStudyGoal) p.goals.study25 = keepStudyGoal;
    p.storyCleared = {}; p.storyArcs = {};
    p.alphaResetVersion = ALPHA_RESET_VERSION;
    p.betaResetVersion = BETA_RESET_VERSION;
    p.flags.betaResetAt = Date.now();
    p.flags.betaResetSaved = false;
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
const selectedHero = (th, side) => { if (G && G.storyHero && G.storyHero.side === side && G.storyHero.theme === th.id) return G.storyHero; const id = P.heroes[side] && P.heroes[side][th.id]; return id && P.cards[id] ? HERO_BY_ID[id] : null; };

// ---------- goals ----------
function starsTotal(side) { let n = 0; const rec = side === 'atk' ? P.atkMissions : P.missions; for (const k in rec) n += rec[k].stars || 0; if (P.storyArcs) { for (const hid in P.storyArcs) { const h = HERO_BY_ID[hid]; if (!h || h.side !== side) continue; const arc = P.storyArcs[hid]; for (const st in arc) n += (arc[st] && arc[st].stars) || 0; } } return n; }
function clearsTotal(side) { let n = 0; const rec = side === 'atk' ? P.atkMissions : P.missions; for (const k in rec) if (rec[k].clears) n++; return n; }
function themeCleared(t, side) { const rec = side === 'atk' ? P.atkMissions : P.missions; return t.missions.every((m) => rec[m.id] && rec[m.id].clears); }
function maxHeroLvl() { let m = 0; for (const k in P.cards) m = Math.max(m, P.cards[k].lvl); return m; }
function goalsList() {
  const g = [
    { id: 'first_def', name: 'First Stand', desc: 'Win a mission as Hero (defend)', cur: () => clearsTotal('def'), need: 1, rw: { xp: 50, cards: 1, side: 'def' } },
    { id: 'first_atk', name: 'Other Side', desc: 'Win a mission on the Attack side', cur: () => clearsTotal('atk'), need: 1, rw: { xp: 50, cards: 1, side: 'atk' } },
    { id: 'stars10', name: 'Star Collector', desc: 'Earn 10 stars (either side)', cur: () => starsTotal('def') + starsTotal('atk'), need: 10, rw: { xp: 100, cards: 1 } },
    { id: 'stars30', name: 'Star Hoarder', desc: 'Earn 30 stars (either side)', cur: () => starsTotal('def') + starsTotal('atk'), need: 30, rw: { xp: 250, cards: 2, min: 'rare' } },
    { id: 'own6', name: 'Binder Starter', desc: 'Own 6 different hero cards', cur: () => Object.keys(P.cards).length, need: 6, rw: { xp: 100, cards: 1 } },
    { id: 'own12', name: 'Binder Buff', desc: 'Own 12 different hero cards', cur: () => Object.keys(P.cards).length, need: 12, rw: { xp: 200, cards: 2 } },
    { id: 'lvl3', name: 'Level Up', desc: 'Upgrade any hero to level 3', cur: () => maxHeroLvl(), need: 3, rw: { xp: 150, cards: 1, min: 'rare' } },
    { id: 'study25', name: 'Study Buddy', desc: 'Answer 25 study questions', cur: () => P.stats.answered, need: 25, rw: { xp: 100, cards: 1 } },
  ];
  for (const t of THEMES) {
    g.push({ id: 'clear_' + t.id + '_def', name: t.name + ': Defender', desc: 'Clear all 12 missions as Hero', cur: () => t.missions.filter((m) => P.missions[m.id] && P.missions[m.id].clears).length, need: 12, rw: { xp: 300, cards: 2, theme: t.id, side: 'def', min: 'rare' } });
    g.push({ id: 'clear_' + t.id + '_atk', name: t.name + ': Attacker', desc: 'Win all 12 missions as ' + t.attackerSide.replace(/s$/, ''), cur: () => t.missions.filter((m) => P.atkMissions[m.id] && P.atkMissions[m.id].clears).length, need: 12, rw: { xp: 300, cards: 2, theme: t.id, side: 'atk', min: 'rare' } });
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
  if (NEW_DEF.includes(type)) { drawNewDef(x, s, type, tier, u); return; }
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
  if (e.type === 'ghost' || e.type === 'sapper' || e.boss) return sprite('x' + TH.id + e.type + (white ? 'W' : '') + '@' + size, size, (x, s) => drawExtraEnemy(x, s, e, white));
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
  if (h.rarity !== 'common') { rr(x, s * 0.06, s * 0.06, s * 0.88, s * 0.88, s * 0.09); x.lineWidth = Math.max(1, s * 0.015); x.globalAlpha = 0.7; x.stroke(); x.globalAlpha = 1; }
  if (h.rarity === 'legendary' || h.rarity === 'epic') { x.fillStyle = rc; for (const [ax, ay] of [[0.1, 0.1], [0.9, 0.1], [0.1, 0.9], [0.9, 0.9]]) { x.beginPath(); x.moveTo(ax * s, ay * s - s * 0.045); x.lineTo(ax * s + s * 0.045, ay * s); x.lineTo(ax * s, ay * s + s * 0.045); x.lineTo(ax * s - s * 0.045, ay * s); x.closePath(); x.fill(); } }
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
  // v4: signature prop badge so each hero reads by silhouette even at card size
  if (!locked) {
    const bx = s * 0.8, by = s * 0.8, br = s * 0.14;
    x.fillStyle = 'rgba(8,12,30,0.85)'; x.beginPath(); x.arc(bx, by, br, 0, 7); x.fill();
    x.strokeStyle = rc; x.lineWidth = Math.max(1.5, s * 0.025); x.stroke();
    x.save(); x.translate(bx, by); x.scale(1.15, 1.15);
    const u = br;
    x.lineCap = 'round';
    switch (h.art.gear) {
      case 'headset': x.strokeStyle = '#bfe9ff'; x.lineWidth = u * 0.2; x.beginPath(); x.arc(0, 0, u * 0.55, Math.PI, 2 * Math.PI); x.stroke(); x.fillStyle = '#bfe9ff'; x.fillRect(-u * 0.7, -u * 0.05, u * 0.22, u * 0.4); x.fillRect(u * 0.48, -u * 0.05, u * 0.22, u * 0.4); break;
      case 'cap': x.fillStyle = '#ffd24a'; x.beginPath(); x.arc(0, u * 0.1, u * 0.55, Math.PI, 2 * Math.PI); x.fill(); x.fillRect(-u * 0.1, u * 0.05, u * 0.85, u * 0.16); break;
      case 'visor': x.fillStyle = '#34d1ff'; rr(x, -u * 0.7, -u * 0.22, u * 1.4, u * 0.44, u * 0.18); x.fill(); x.fillStyle = '#fff'; x.fillRect(-u * 0.45, -u * 0.1, u * 0.3, u * 0.08); break;
      case 'shield': x.fillStyle = '#ffd24a'; x.beginPath(); x.moveTo(0, -u * 0.7); x.lineTo(u * 0.6, -u * 0.45); x.lineTo(u * 0.5, u * 0.3); x.lineTo(0, u * 0.75); x.lineTo(-u * 0.5, u * 0.3); x.lineTo(-u * 0.6, -u * 0.45); x.closePath(); x.fill(); break;
      case 'crown': x.fillStyle = '#ffd24a'; x.beginPath(); x.moveTo(-u * 0.65, u * 0.4); x.lineTo(-u * 0.65, -u * 0.3); x.lineTo(-u * 0.3, 0); x.lineTo(0, -u * 0.6); x.lineTo(u * 0.3, 0); x.lineTo(u * 0.65, -u * 0.3); x.lineTo(u * 0.65, u * 0.4); x.closePath(); x.fill(); break;
      case 'cross': x.fillStyle = '#ff5d5d'; x.fillRect(-u * 0.16, -u * 0.65, u * 0.32, u * 1.3); x.fillRect(-u * 0.65, -u * 0.16, u * 1.3, u * 0.32); break;
      case 'star': x.fillStyle = '#ffd24a'; poly(x, 0, 0, u * 0.7, 5, -Math.PI / 2); x.fill(); break;
      case 'ghost': x.fillStyle = '#e8ecff'; x.beginPath(); x.arc(0, -u * 0.1, u * 0.55, Math.PI, 2 * Math.PI); x.lineTo(u * 0.55, u * 0.5); x.lineTo(u * 0.27, u * 0.3); x.lineTo(0, u * 0.5); x.lineTo(-u * 0.27, u * 0.3); x.lineTo(-u * 0.55, u * 0.5); x.closePath(); x.fill(); x.fillStyle = '#1a120c'; x.beginPath(); x.arc(-u * 0.2, -u * 0.1, u * 0.1, 0, 7); x.arc(u * 0.2, -u * 0.1, u * 0.1, 0, 7); x.fill(); break;
      case 'hook': x.strokeStyle = '#d9dde8'; x.lineWidth = u * 0.18; x.beginPath(); x.moveTo(0, -u * 0.7); x.lineTo(0, u * 0.2); x.arc(-u * 0.25, u * 0.2, u * 0.25, 0, Math.PI); x.stroke(); break;
      case 'wrench': x.strokeStyle = '#d9dde8'; x.lineWidth = u * 0.22; x.beginPath(); x.moveTo(-u * 0.4, u * 0.45); x.lineTo(u * 0.3, -u * 0.3); x.stroke(); x.beginPath(); x.arc(u * 0.38, -u * 0.4, u * 0.26, Math.PI * 0.8, Math.PI * 2.3); x.stroke(); break;
      case 'bat': x.strokeStyle = '#c58a4a'; x.lineWidth = u * 0.3; x.beginPath(); x.moveTo(-u * 0.5, u * 0.55); x.lineTo(u * 0.45, -u * 0.5); x.stroke(); break;
      case 'cleaver': x.fillStyle = '#d9dde8'; x.fillRect(-u * 0.6, -u * 0.55, u * 1.0, u * 0.75); x.fillStyle = '#7a4a24'; x.fillRect(u * 0.35, -u * 0.05, u * 0.35, u * 0.6); break;
      case 'pompom': x.strokeStyle = '#ff8ac0'; x.lineWidth = u * 0.08; for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5; x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(a) * u * 0.65, Math.sin(a) * u * 0.65); x.stroke(); } break;
    }
    x.restore();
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
  let hero = selectedHero(TH, atk ? 'atk' : 'def');
  const sigHero500 = m && m.heroId && String(m.id).startsWith('sig_') ? HERO_BY_ID[m.heroId] : null;
  if (sigHero500) hero = sigHero500;
  const pass = hero ? hero.passive : null;
  const lives = atk ? Math.round(30 + 3 * m.day) : (veteran() ? 12 : hard() ? 16 : 22) + pr('redund') + (pass && pass.id === 'lives' ? pass.v : 0);
  const coins = (atk ? 70 : 120 + (m.day >= 8 ? 40 + 10 * (m.day - 8) : 0)) + (atk ? 0 : 20 * pr('budget')) + (pass && pass.id === 'budget' ? pass.v : 0);
  G = { m, th: TH, atk, heroId: hero ? hero.id : null, day: m.day, waveN: m.waves, wave: 0, state: 'pre', timer: atk ? 10 : 12, t: 0,
    coins, lives, startLives: lives, livesLost: 0, towers: [], occ: new Map(),
    spawnQ: [], qi: 0, waveT: 0, cards: {}, speed: 1, paused: false,
    charge: 0, od: 0, odMul: 0, odTotal: 1, failoverUsed: false, reviveUsed: false, studyUsed: false,
    kills: 0, shake: 0, flash: 0, sel: null, selTower: null, armed: null, path: setupPath(m), dirtyUi: true, spinV: 0.6, spinA: 0, fpsT: 0, fpsN: 0, fps: 0,
    buffs: {}, enemyBuffs: {}, tier: { basic: 0, fast: 0, heavy: 0, ghost: 0, sapper: 0 }, selType: 'basic', aiCd: 0, aiPlan: [], aiIdx: 0, deployed: 0, spawnedN: 0,
    recentDead: [], towersKilled: 0, armorStripped: false, baseDmg: 0, towerDmg2d: {} };
  if (sigHero500) { G.storyHero = sigHero500; G.storyTwistShown = false; }
  applyTwistA7(snap);
  if (snap) {
    G.wave = snap.wave; G.coins = snap.coins; G.lives = snap.lives; G.startLives = snap.startLives; G.livesLost = snap.livesLost;
    G.cards = snap.cards || {}; G.failoverUsed = !!snap.failoverUsed; G.reviveUsed = !!snap.reviveUsed; G.charge = snap.charge || 0;
    G.tier = Object.assign(G.tier, snap.tier || {}); G.armorStripped = !!snap.armorStripped; G.buffs = snap.buffs || {};
    for (const t of snap.towers) placeTower(t.type, t.c, t.r, true, t);
  } else if (atk) { buildAiDefense(); }
  startMissionV4(snap);
  applyThemeChrome();
  screenEl.hidden = true;
  if (window.__TD && __TD.core && __TD.core.syncNav) __TD.core.syncNav('play'); closeModal();
  layout(); bakeBg(); takeSnapshot(); saveNow();
  updateBanner(); rebuildActions(); updateHud(true); refreshAutoOdBtn();
  toast(String(m.id).startsWith('sig_') ? m.name.split(':')[0] + (m.storyStageA3 ? ' · Stage ' + m.storyStageA3 : '') + (atk ? ' · Attack' : ' · Defend') : m.name + (atk ? ' · Attack' : ''), '#9fe6ff');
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
    towers: G.towers.map((t) => ({ type: t.type, c: t.c, r: t.r, tier: t.tier, mode: t.mode, invested: t.invested, branch: t.branch || null })), v4: typeof snapshotV4 === 'function' ? snapshotV4() : null };
}

function buildWave(day0, w, N) {
  const g = [];
  const day = Math.min(9, day0);   // v4: no extra composition bump after day 7 (caused a wave-1 spike on day 8)
  const swarm = w % 4 === 0 && w < N;
  g.push({ type: 'basic', count: Math.round((3 + w * 1.6 + (day - 1) * 1.5) * (swarm ? 1.6 : 1)), gap: Math.max(0.42, (w === 1 ? 1.15 : 0.95 - w * 0.04) * (swarm ? 0.6 : 1)), start: 0 });
  if (day >= 2 && w >= 2) g.push({ type: 'fast', count: Math.round(1 + w * 0.85), gap: 0.75, start: 2.5 });
  if (day >= 4 && w >= 4 && w % 4 === 0) g.push({ type: 'fast', count: 4 + day, gap: 0.3, start: 6 });
  if (day >= 6 && w >= 5) g.push({ type: 'heavy', count: Math.round(w * 0.25), gap: 2.2, start: 8 });
  if (day >= 3 && w >= 3) g.push({ type: 'heavy', count: Math.max(1, Math.round(w * 0.45)), gap: 1.7, start: 4 });
  if (w === N) g.push({ type: day === 1 ? 'basic' : day === 2 ? 'fast' : 'heavy', count: 1, elite: true, start: 7, gap: 1 });
  if (day >= 7 && w === N) g.push({ type: 'heavy', count: 2, elite: true, start: 11, gap: 3 });
  if (day0 >= 9 && w >= 3) g.push({ type: 'fast', count: 2 + Math.round(w * 0.3), gap: 0.45, start: 3 });
  if (G && G.m.boss && w === N) { g.length = 0; g.push({ type: 'boss', count: 1, start: 1.5, gap: 1 }); g.push({ type: 'basic', count: 4 + day0, gap: 1.2, start: 6 }); if (day0 >= 8) g.push({ type: 'heavy', count: 2 + Math.floor(day0 / 4), gap: 2.5, start: 10 }); }
  const q = [];
  for (const gr of g) for (let i = 0; i < gr.count; i++) q.push({ t: gr.start + i * gr.gap, type: gr.type, elite: !!gr.elite, boss: gr.type === 'boss' });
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
  e.loops = 0;   // v4.5.2: pooled enemies must not keep loop counts from an earlier life
  const d = ESTATS[type], w = Math.max(1, G.wave + 1);
  e.active = true; e.uid = ++uid; e.type = type; e.elite = !!elite; e.side = G.atk ? 'atk' : 'ai';
  e.stun = 0; e.marked = 0; e.shield = 0; e.aura = 0; e.boss = false; e.slowImmune = false; e.sapper = false; e.frozenMark = 0; e.walk = Math.random() * 6; e.dying = 0;
  if (type === 'ghost' || type === 'sapper') { const e2 = setupAtkExtra(e, type); return e2; }
  if (G.atk) {
    const hpMul = (veteran() ? 1.3 : hard() ? 1.12 : 0.82) * (1 + 0.05 * G.wave) * (1 + 0.035 * Math.max(0, G.day - 5));
    e.baseHp = d.hp * 2.0 * (1 + 0.08 * (G.day - 1)) * hpMul * (1 + 0.15 * (G.cards.ahp || 0)); e.baseSpeed = d.speed * (1 + passiveV('speed') / 100) * (1 + 0.1 * (G.cards.aspd || 0)); e.baseAtk = d.atk * 1.6;
    applyAtkTier(e); e.hp = e.maxHp;
    e.armor = d.armor + passiveV('armor'); e.reward = 0; e.base = elite ? 4 : d.base + (type === 'heavy' ? 1 : 0); 
  } else {
    const hpMul = (1 + 0.13 * (w - 1)) * DAYMUL[G.day - 1] * (veteran() ? 1.7 : hard() ? (1.45 * (w >= 6 ? 1.1 : 1)) : 1) * (G.day >= 8 ? 1.08 : 1);
    e.maxHp = e.hp = d.hp * hpMul * (elite ? 7 : 1);
    e.speed = d.speed * (elite ? 0.8 : 1) * (veteran() ? 1.18 : hard() ? 1.14 : 1);
    e.armor = d.armor * (elite ? 1.5 : 1) + (!veteran() && hard() && type === 'heavy' && G.day >= 4 ? 1 : 0); e.atk = d.atk * (elite ? 3 : 1);
    e.reward = Math.round(d.reward * (elite ? 6 : 1)); e.base = elite ? 5 : d.base;
  }
  e.r = d.r * (elite ? 1.5 : 1) * (type === 'heavy' && eSkin('heavy').shape === 'brute' ? 1.1 : 1); e.color = eSkin(type).color; e.dist = dist || 0;
  e.siegeCd = 0; e.burnT = 0; e.burnD = 0; e.slowT = 0; e.slowP = 0; e.coldT = 0; e.coldD = 0; e.frozen = 0; e.hitT = 0; e.blockedBy = null; e.wob = Math.random() * 6.28; e.drops = elite && type === 'heavy' && !!eSkin('heavy').drops;
  pathPos(e.dist, e);
  return e;
}

// ---------- modifiers
var dmgMul = () => (d20On('d20Hit') && !G.atk ? D20.dmgComp : 1) * (G.atk ? 1 : 1 + 0.02 * pr('overclock')) * (1 + 0.1 * (G.cards.dmg || 0)) * (!G.atk && passiveV('dmg') ? 1 + passiveV('dmg') / 100 : 1) * cardBonusMulA2('dmg');
const twistRateA7 = () => (G && G.twistA7 && (G.twistA7 === 'overclock' || G.twistA7 === 'entangle') ? 1.3 : 1);
var rateMul = () => twistRateA7() * (1 + 0.15 * (G.cards.rate || 0)) * (!G.atk && G.od > 0 ? 1 + G.odMul * (G.odPower === 'surge' ? 1 + (G.surgeMul || 0.6) : 1) : 1) * (G.atk ? (hard() ? 1.2 : 1) : 1) * cardBonusMulA2('rate');
var rangeMul = () => 1 + 0.1 * (G.cards.range || 0);
var costOf = (type, i) => Math.round(UNITS[type].cost[i] * (1 - 0.03 * pr('bulk')));
const tankMaxHp = (tier) => UNITS.tank.hp[tier] * (1 + 0.4 * (G.cards.honey || 0)) * (1 + passiveV('honeypot') / 100) * (G.atk ? (hard() ? 1.25 : 1) : 1) * cardBonusMulA2('hp');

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
  if (NEW_DEF.includes(type)) {
    const un = unlockInfo(type); if (!un.ok) return uName(type) + ' unlocks at ' + un.text;
    if (type === 'tesla') return k === 'open' ? '' : (k === 'path' ? uName('tesla') + ' goes beside the path' : 'Can\u2019t build there');
    if (k !== 'path') return uName(type) + ' goes on the path';
    if (r < 0) return 'Too close to the entry';
    return '';
  }
  if (type === 'tank') { if (k !== 'path') return uName('tank') + ' go on the path'; if (r < 0) return 'Too close to the entry'; if (G.towers.filter((t) => t.type === 'tank').length >= 2) return 'Max 2 ' + uName('tank'); return ''; }
  if (k === 'path') return 'Only ' + uName('tank') + ' go on the path';
  if (k !== 'open') return 'Can\u2019t build there';
  return '';
}
function placeTower(type, c, r, free, from) {
  const t = { type, c, r, x: c + 0.5, y: r + 0.5, tier: from ? from.tier : 0, cd: 0, mode: from ? from.mode : 0, invested: from ? from.invested : costOf(type, 0),
    angle: -Math.PI / 2, pop: 0.3, flash: 0, dead: 0, hp: 0, maxHp: 0, pd: 0, cap: 0, blockCount: 0, branch: from && from.branch && BRANCH_BY_ID[from.branch] ? from.branch : null };
  if (!free) G.coins -= t.invested;
  if (type === 'tank') { t.maxHp = t.hp = tankMaxHp(t.tier); t.pd = distOnPath(t.x, t.y); t.cap = UNITS.tank.block[t.tier]; }
  if (NEW_DEF.includes(type)) { t.maxHp = t.hp = 80 + 30 * G.day; t.pd = distOnPath(t.x, t.y); t.arm = 0; t.armed = true; t.cool = 0; t.charge = 0; if (!free && !G.atk) questEvent('built', type); }
  else { t.maxHp = t.hp = 60 + 25 * G.day; }
  t.locked = 0; t.destroyed = false;
  if (t.branch) applyBranchStats(t);
  G.towers.push(t); G.occ.set(c + ',' + r, t);
  if (!free) { burst(t.x, t.y, uSkin(type).color, 10, 2.2); ring(t.x, t.y, 0.6, uSkin(type).color); vib(12); sfx('place'); }
  return t;
}
function upgradeTower(t) {
  if (t.tier >= 2) return;
  const cst = costOf(t.type, t.tier + 1);
  if (G.coins < cst) { toast('Need ' + cst + ' coins', '#ff5d7a'); return; }
  G.coins -= cst; t.invested += cst; t.tier++; t.pop = 0.3;
  if (NEW_DEF.includes(t.type) && t.tier >= 2 && !G.atk) questEvent('upgraded', 'T3');
  if (t.type === 'tank') { t.maxHp = tankMaxHp(t.tier); if (!t.dead) t.hp = t.maxHp; t.cap = UNITS.tank.block[t.tier]; }
  else if (G.atk) { t.maxHp = 60 + 25 * G.day + 30 * t.tier; if (!t.destroyed) t.hp = t.maxHp; }
  burst(t.x, t.y, '#ffffff', 14, 2.8); ring(t.x, t.y, 0.8, uSkin(t.type).color); vib(18); sfx('upgrade');
  sellLockUntil454 = performance.now() + 450;
  G.dirtyUi = true;
}
let sellLockUntil454 = 0;
function sellTower(t) {
  if (performance.now() < sellLockUntil454) return;
  const refund = Math.floor(t.invested * 0.7);
  G.coins += refund; G.towers.splice(G.towers.indexOf(t), 1); G.occ.delete(t.c + ',' + t.r);
  if (t.type === 'tank') for (const e of enemies) if (e.active && e.blockedBy === t) e.blockedBy = null;
  floatText(t.x, t.y, '+' + refund, '#ffd24a'); burst(t.x, t.y, '#8f9dca', 10, 2);
  G.selTower = null; G.sel = null; G.dirtyUi = true; vib(10); sfx('sell');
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
function floatText(x, y, s, color) {
  const t = alloc(texts); if (!t) return;
  const T = tile || 40;
  // v5.0.0-alpha.3 polish: stagger simultaneous popups so they stack cleanly and stay inside the board
  ctx.save(); ctx.font = 'bold ' + Math.round(T * 0.32) + 'px system-ui';
  const widthOf = (str) => Math.min(ctx.measureText(str).width, boardW - 16);
  const w = widthOf(s), h = Math.round(T * 0.32) + 4, stepPx = 18;
  let px = Math.max(w / 2 + 8, Math.min(boardW - w / 2 - 8, x * T));
  let py = Math.max(h / 2 + 4, Math.min(boardH - h / 2 - 4, y * T));
  const y0 = py;
  const overlaps = (cx, cy) => {
    for (let i = 0; i < texts.length; i++) {
      const o = texts[i]; if (!o.active) continue;
      const ow = widthOf(o.s);
      const ox = Math.max(ow / 2 + 8, Math.min(boardW - ow / 2 - 8, o.x * T));
      const oy = o.y * T;
      const boxHit = Math.abs(ox - cx) < (ow + w) / 2 + 2 && Math.abs(oy - cy) < h;
      const nearHit = Math.abs(ox - cx) < 70 && Math.abs(oy - cy) < stepPx;
      if (boxHit || nearHit) return true;
    }
    return false;
  };
  const down = y0 < boardH * 0.25;
  for (let step = 0; step < 10 && overlaps(px, py); step++) {
    const k = Math.floor(step / 2) + 1, dir = (step % 2 === 0) === down ? 1 : -1;
    const cand = y0 + dir * k * stepPx;
    if (cand < h / 2 + 4 || cand > boardH - h / 2 - 4) continue;
    py = cand;
    if (!overlaps(px, py)) break;
  }
  ctx.restore();
  t.active = true; t.x = px / T; t.y = py / T; t.s = s; t.color = color; t.life = t.max = 0.9;
}

// ---------- combat
let dmgCredit2d = null;
function hurt(e, dmg, pierce, dtype) {
  if (!e.active) return;
  dmg = bossDamageFilter(e, dmg, dtype || 'kinetic');
  if (dmg <= 0) return;
  const armor = G.armorStripped && !G.atk ? 0 : e.armor;
  let d = pierce ? dmg : Math.max(dmg * 0.25, dmg - armor);
  if (e.marked > 0 && G.od > 0) d *= 1 + e.marked;
  if (G && dmgCredit2d) { G.towerDmg2d = G.towerDmg2d || {}; const dealt2d = Math.max(0, Math.min(d, e.hp)); G.towerDmg2d[dmgCredit2d] = (G.towerDmg2d[dmgCredit2d] || 0) + dealt2d; }
  e.hp -= d; if (!pierce) e.hitT = 0.07;
  if (e.boss && !G.atk && e.maxHp > 0) {
    const bucket = Math.max(0, Math.ceil((Math.max(0, e.hp) / e.maxHp) * 10));
    if (e.hpMilestone454 === undefined) e.hpMilestone454 = 10;
    while (e.hpMilestone454 > bucket && e.hpMilestone454 > 1) {
      e.hpMilestone454--;
      addCharge(CHARGE_CAP * 0.08);
    }
  }
  if (e.hp <= 0) kill(e);
}
function kill(e) {
  e.active = false;
  const reward = G.atk ? 0 : Math.round((e.reward + (G.cards.bounty || 0)) * (1 + 0.05 * pr('bounty')));
  G.coins += reward; G.kills++;
  if (G.atk && ESTATS[e.type]) { G.recentDead.push(e.type); if (G.recentDead.length > 12) G.recentDead.shift(); addCharge(0.6); }
  else addCharge(e.elite ? 6 : 1);
  burst(e.x, e.y, e.color, e.elite || e.boss ? 30 : 9, e.elite || e.boss ? 4 : 2.5);
  deathBurst(e); onKillV4(e);
  if (e.elite) { ring(e.x, e.y, 1.4, '#ffd24a'); G.shake = 0.25; vib(35); }
  if (reward) { floatText(e.x, e.y - 0.2, '+' + reward, '#ffd24a'); coinFly(e.x, e.y, reward); }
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
  b.textContent = charge ? 'Charge' : 'Auto OD: ' + (on ? 'ON' : 'OFF');
  b.setAttribute('aria-label', charge ? 'Spin mode is Charge; auto overdrive not applicable' : 'Auto overdrive toggle');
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
  if (e.slowImmune) return;
  const u = UNITS.slow, elite = (e.elite || e.boss) ? 0.6 : 1;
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
  s.active = true; s.src = t; s.target = e; s.tuid = e.uid; s.dmg = dmg; s.dtype = t.type === 'splash' ? 'fire' : 'kinetic'; s.x = t.x + Math.cos(t.angle) * 0.35; s.y = t.y + Math.sin(t.angle) * 0.35;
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
    while (G.qi < G.spawnQ.length && G.spawnQ[G.qi].t <= G.waveT) { const s = G.spawnQ[G.qi++]; if (s.boss) spawnBoss(); else spawnEnemy(s.type, s.elite, 0); }
  }
  if (G.state === 'wave' && G.atk) {
    G.waveT += dt;
    G.coins += (2.2 + 0.35 * G.day) * dt;   // budget trickle
  }
  updateBuffs(dt);
  updateV4(dt);
  if (G.od > 0) { G.od -= dt; if (G.od <= 0) { G.od = 0; G.odMul = 0; G.odPower = null; } }
  if (G.shake > 0) G.shake -= dt; if (G.flash > 0) G.flash -= dt;

  // tanks: count current blockers
  for (const t of G.towers) if (t.type === 'tank') t.blockCount = 0;
  for (let i = 0; i < enemies.length; i++) { const e = enemies[i]; if (e.active && e.blockedBy) { if (e.blockedBy.dead > 0 || !G.occ.has(e.blockedBy.c + ',' + e.blockedBy.r)) e.blockedBy = null; else e.blockedBy.blockCount++; } }

  let alive = 0;
  for (let i = 0; i < enemies.length; i++) {
    const e = enemies[i]; if (!e.active) continue;
    if (e.hitT > 0) e.hitT -= dt;
    if (e.coldT > 0) { e.coldT -= dt; if (e.coldT <= 0) e.coldD = 0; else { hurt(e, e.coldD * dt, true, 'cold'); if (!e.active) continue; } }
    if (e.slowT > 0) { e.slowT -= dt; if (e.slowT <= 0) e.slowP = 0; }
    alive++;
    if (e.frozen > 0) { e.frozen -= dt; continue; }
    if (e.stun > 0) { e.stun -= dt; continue; }
    if (e.burnT > 0) { e.burnT -= dt; hurt(e, e.burnD * dt, true, 'fire'); if (!e.active) continue; }
    const bt = e.blockedBy;
    if (bt) {
      bt.hp -= e.atk * dt;
      if (bt.branch === 'thorns') { hurt(e, e.atk * dt * BRANCH_BY_ID.thorns.reflect * dmgMul(), true, 'kinetic'); if (!e.active) continue; }
      dmgCredit2d = 'tank'; hurt(e, UNITS.tank.dps[bt.tier] * dmgMul() * (G.atk ? 0.85 : 1) * dt, true, 'kinetic'); dmgCredit2d = null;
      if (bt.hp <= 0 && bt.dead <= 0) tankDown(bt);
      continue;
    }
    if (G.atk && e.siegeCd !== undefined) siegeTick(e, dt);
    const mv = e.speed * (G.twistA7 === 'overclock' || G.twistA7 === 'flood' ? 1.25 : 1) * (e.haste > 0 ? 1.5 : 1) * (1 - e.slowP) * (G.atk && G.od > 0 ? 1 + G.odMul * (G.odPower === 'rally' ? G.rallyMul || 0.8 : 1) : 1) * dt;
    let blocked = false;
    for (let k = 0; k < G.towers.length; k++) {
      const t = G.towers[k]; if (t.type !== 'tank' || t.dead > 0 || t.blockCount >= t.cap) continue;
      const stop = t.pd - 0.32 - t.blockCount * 0.14;
      if (e.dist <= stop + 1e-4 && e.dist + mv >= stop) { e.dist = stop; e.blockedBy = t; t.blockCount++; blocked = true; break; }
    }
    if (!blocked) { e.dist += mv; e.walk += mv * 6; }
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
      if (d <= stp + 0.12) { s.active = false; if (ok) { const rr = s.src ? d20Attack(s.src, enemyArmor(tgt), tgt.x, tgt.y, tgt.boss) : { hit: true, mul: 1 }; if (!rr.hit) d20MissFx(tgt.x, tgt.y); else { dmgCredit2d = s.src ? s.src.type : null; hurt(tgt, s.dmg * (rr.mul || 1), !!s.pierce, s.dtype); dmgCredit2d = null; d20Apply(tgt, rr); } sparks(s.tx, s.ty, s.color, 3); if (FXQ.high) sparkLine(s.x, s.y, s.tx, s.ty, s.color); } }
      else { s.x += dx / d * stp; s.y += dy / d * stp; }
    } else {
      s.t += dt;
      const f = Math.min(1, s.t / s.T); s.x = s.sx + (s.tx - s.sx) * f; s.y = s.sy + (s.ty - s.sy) * f;
      if (f >= 1) {
        s.active = false; const r2 = s.radius * s.radius;
        const pt = s.target && s.target.active && s.target.uid === s.tuid ? s.target : null;
        const rs = s.src ? d20Attack(s.src, pt ? enemyArmor(pt) : 2, s.tx, s.ty, !!(pt && pt.boss)) : { hit: true, mul: 1 };
        if (!rs.hit) d20MissFx(s.tx, s.ty);
        else for (let j = 0; j < enemies.length; j++) { const e = enemies[j]; if (!e.active) continue; const dx = e.x - s.tx, dy = e.y - s.ty; if (dx * dx + dy * dy <= r2) { dmgCredit2d = s.src ? s.src.type : null; hurt(e, s.dmg * (rs.mul || 1), !!s.pierce, s.dtype || 'fire'); dmgCredit2d = null; d20Apply(e, rs); } }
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
  if (best) { e.d20Enemy = true; const ra = G.atk ? d20Attack(e, best.tier || 0, best.x, best.y, false) : { hit: true, mul: 1 }; if (ra.hit) hurtTower(best, (ra.mul || 1) * (d20On('d20Hit') ? D20.atkComp : 1) * (1 + 0.3 * (G.cards.asiege || 0)) * (SIEGE_DPS[e.type] || 5) * ((e.atk || 6) / ((ESTATS[e.type] || { atk: 6 }).atk * 1.6)) * 0.25); if (ra.hit) sparks(best.x, best.y, e.color, 1); else d20MissFx(best.x, best.y); }
}
function updTower(t, dt) {
  if (t.pop > 0) t.pop -= dt; if (t.flash > 0) t.flash -= dt;
  if (NEW_DEF.includes(t.type)) { if (t.pop > 0) t.pop -= dt; if (t.flash > 0) t.flash -= dt; return; }
  if (t.type === 'tank') { if (t.locked > 0) t.locked -= dt; if (t.dead > 0) { t.dead -= dt; if (t.dead <= 0) { t.dead = 0; t.destroyed = false; t.hp = t.maxHp; t.pop = 0.3; ring(t.x, t.y, 0.7, uSkin('tank').color); } } return; }
  if (t.destroyed) { t.dead -= dt; if (t.dead <= 0) { t.destroyed = false; t.dead = 0; t.hp = t.maxHp; t.pop = 0.3; ring(t.x, t.y, 0.7, '#ffffff'); } return; }
  if (t.locked > 0) { t.locked -= dt; return; }
  t.cd -= dt * rateMul() * (serverLinked2d(t) ? 1.15 : 1);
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
function earlyBonus454() {
  if (!G || G.atk || (G.state !== 'gap' && G.state !== 'pre')) return 0;
  const bt = typeof breakTime452 === 'function' ? breakTime452() : 20;
  if (!isFinite(bt) || bt <= 0) return 0;
  const ratio = Math.min(1, Math.max(0, G.timer / bt));
  const cap = veteran() ? 8 : hard() ? 10 : 12;
  let b = Math.round(ratio * cap);
  if (G.earlyCap454 !== undefined && G.earlyCap454 !== null) b = Math.min(b, G.earlyCap454);
  return b;
}
function callEarly() {
  if (!G || (G.state !== 'gap' && G.state !== 'pre')) return;
  if (G.atk) { startWave(); return; }
  const b = earlyBonus454();
  if (b > 0) { G.coins += b; floatText(4.5, 1.2, '+' + b + ' early', '#ffd24a'); }
  G.earlyCap454 = null;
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
  const ups = G.towers.filter((t) => t.tier < 2 && UNITS[t.type]).sort((a, b) => a.tier - b.tier);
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
  const wk = performance.now() - w0; qualityWatch(wk); if (G.v4) refreshV4Bar(false); PERF.n++; PERF.sum += wk; if (wk > PERF.max) PERF.max = wk; if (wk > 16.7) PERF.over++;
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
  decorateBg(b);
  const e1 = pts[1];
  const gx = e1.x * T;
  const gg = b.createLinearGradient(0, 0, 0, T * 0.9); gg.addColorStop(0, 'rgba(' + P_.entry + ',.55)'); gg.addColorStop(1, 'rgba(' + P_.entry + ',0)');
  b.fillStyle = gg; b.fillRect(gx - T * 0.42, 0, T * 0.84, T * 0.9);
}
function comicInkUnder(cx, cy, rad, w) {
  ctx.save();
  ctx.fillStyle = 'rgba(9,14,26,0.8)';
  ctx.beginPath(); ctx.ellipse(cx + 2, cy + 3, rad * 1.02, rad * 0.8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#090E1A'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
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
  drawAmbient();
  // selection & range
  if (G.sel) {
    const { c, r } = G.sel; const t = G.occ.get(c + ',' + r);
    ctx.fillStyle = 'rgba(255,255,255,.10)'; ctx.fillRect(c * T + 1, r * T + 1, T - 2, T - 2);
    ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1.5; ctx.strokeRect(c * T + 1.5, r * T + 1.5, T - 3, T - 3);
    let rng = 0, col = '#fff';
    if (t && t.type !== 'tank') { const ru = UNITS[t.type] || V4_UNITS[t.type]; rng = (t.branch && BRANCH_BY_ID[t.branch].range ? BRANCH_BY_ID[t.branch].range : (ru && ru.range ? ru.range[t.tier] : 0.9)) * rangeMul(); col = uSkin(t.type).color; }
    else if (!t && G.armed && G.armed !== 'tank') { const ru = UNITS[G.armed] || V4_UNITS[G.armed]; rng = (ru && ru.range ? ru.range[0] : 0.9) * rangeMul(); col = uSkin(G.armed).color; }
    if (rng) { ctx.beginPath(); ctx.arc((c + 0.5) * T, (r + 0.5) * T, rng * T, 0, 7); ctx.fillStyle = 'rgba(255,255,255,.05)'; ctx.fill(); ctx.strokeStyle = col; ctx.globalAlpha = 0.6; ctx.setLineDash([5, 5]); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1; }
  }
  drawServerLinks2d(T);
  // towers
  const odOn = G.od > 0;
  for (let k = 0; k < G.towers.length; k++) {
    const t = G.towers[k], s = towerSprite(t.type, t.tier), cx = t.x * T, cy = t.y * T;
    const sc = t.pop > 0 ? 1 + 0.35 * (t.pop / 0.3) * Math.sin((1 - t.pop / 0.3) * Math.PI) : 1;
    if ((t.type === 'tank' && t.dead > 0) || t.destroyed) ctx.globalAlpha = 0.3;
    const w = s.size * sc; comicInkUnder(cx, cy, w * 0.42, w); ctx.drawImage(s.c, cx - w / 2, cy - w / 2, w, w);
    ctx.globalAlpha = 1;
    if (t.type === 'rapid' || t.type === 'splash') {
      const len = T * (t.type === 'rapid' ? 0.36 : 0.3);
      ctx.strokeStyle = uSkin(t.type).color; ctx.lineWidth = t.type === 'rapid' ? Math.max(2, T * 0.07) : Math.max(3, T * 0.11); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(t.angle) * len, cy + Math.sin(t.angle) * len); ctx.stroke();
      if (t.flash > 0) { const g = glowDot(uSkin(t.type).color, Math.round(T * 0.5)); ctx.drawImage(g.c, cx + Math.cos(t.angle) * len - g.size / 2, cy + Math.sin(t.angle) * len - g.size / 2, g.size, g.size); }
    }
    if (TRAPS.includes(t.type) && (!t.armed || t.disarmed > 0)) { ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(t.c * T + 2, t.r * T + 2, T - 4, T - 4); ctx.fillStyle = '#fff'; ctx.font = 'bold ' + Math.round(T * 0.26) + 'px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(t.disarmed > 0 ? 'X' : Math.ceil(t.cool), cx, cy); }
    if (t.type === 'tesla' && FXQ.high) { const g = glowDot(uSkin('tesla').color, Math.round(T * 0.6)); ctx.globalAlpha = 0.35 + (t.flash > 0 ? 0.5 : 0.15 * Math.sin(G.t * 5)); ctx.drawImage(g.c, cx - g.size / 2, cy - T * 0.2 - g.size / 2, g.size, g.size); ctx.globalAlpha = 1; }
    if (odOn && t.type !== 'tank') { ctx.strokeStyle = 'rgba(255,210,74,' + (0.35 + 0.25 * Math.sin(G.t * 12)) + ')'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, T * 0.46, 0, 7); ctx.stroke(); }
    if (G.atk && t.type !== 'tank') {
      if (t.destroyed) { ctx.strokeStyle = '#ff9f43'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, T * 0.36, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - t.dead / 12)); ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.font = 'bold ' + Math.round(T * 0.3) + 'px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(Math.ceil(t.dead), cx, cy); }
      else if (t.hp < t.maxHp) bar(cx, cy - T * 0.5, T * 0.7, t.hp / t.maxHp, '#ff9f43');
    }
    if (t.locked > 0) { ctx.strokeStyle = '#c084fc'; ctx.lineWidth = 2; ctx.setLineDash([3, 3]); ctx.strokeRect(cx - T * 0.42, cy - T * 0.42, T * 0.84, T * 0.84); ctx.setLineDash([]); }
    if (t.branch) drawBranchLook(t, cx, cy, T);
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
    const bob = Math.sin((e.walk || 0) * 1.3 + e.wob) ;
    const cx = e.x * T, cy = e.y * T - Math.abs(bob) * T * (e.boss ? 0.03 : 0.06);
    if (FXQ.high) { ctx.save(); ctx.translate(cx, cy); ctx.rotate(bob * 0.08); const sq = 1 + bob * 0.05; ctx.scale(1 / sq, sq); comicInkUnder(0, 0, s.size * 0.42, s.size); ctx.drawImage(s.c, -s.size / 2, -s.size / 2, s.size, s.size); ctx.restore(); }
    else { comicInkUnder(cx, cy, s.size * 0.42, s.size); ctx.drawImage(s.c, cx - s.size / 2, cy - s.size / 2, s.size, s.size); }
    if (e.burnT > 0 && FXQ.high) { const g = glowDot('#ff7a3d', Math.round(s.size * 1.1)); ctx.globalAlpha = 0.45 + 0.2 * Math.sin(G.t * 14 + e.wob); ctx.drawImage(g.c, cx - g.size / 2, cy - g.size / 2, g.size, g.size); ctx.globalAlpha = 1; }
    if (e.stun > 0) { ctx.fillStyle = '#ffe28a'; for (let q = 0; q < 3; q++) { const a = G.t * 6 + q * 2.1; ctx.fillRect(cx + Math.cos(a) * s.size * 0.45 - 1.5, cy - s.size * 0.5 + Math.sin(a) * 3 - 1.5, 3, 3); } }
    if (e.slowT > 0) { const f = frostSprite(Math.round(s.size + 6)); ctx.drawImage(f.c, cx - f.size / 2, cy - f.size / 2, f.size, f.size); }
    if (e.frozen > 0) { ctx.fillStyle = 'rgba(185,243,255,.35)'; ctx.fillRect(cx - s.size / 2, cy - s.size / 2, s.size, s.size); }
    if (e.hp < e.maxHp && !e.boss) bar(cx, cy - s.size / 2 - 3, Math.max(T * 0.5, s.size * 0.9), e.hp / e.maxHp, e.elite ? '#ffd24a' : '#5dff9b');
    if (G.atk && G.tier[e.type] > 0) { ctx.fillStyle = G.tier[e.type] >= 2 ? '#ffd24a' : '#ffffff'; for (let q = 0; q < G.tier[e.type]; q++) { ctx.beginPath(); ctx.arc(cx - 3 + q * 6, cy + s.size / 2 + 1, 2, 0, 7); ctx.fill(); } }
  }
  // shots
  if (FXQ.high) ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < shots.length; i++) {
    const s = shots[i]; if (!s.active) continue;
    if (s.k === 0) { const g = glowDot(s.color, Math.round(T * 0.32)); ctx.drawImage(g.c, s.x * T - g.size / 2, s.y * T - g.size / 2, g.size, g.size); }
    else { const f = s.t / s.T, h = Math.sin(f * Math.PI) * (s.arc || 0.7) * T; const g = glowDot(s.color, Math.round(T * (s.big || 0.5)));
      ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.arc(s.x * T, s.y * T, T * 0.1, 0, 7); ctx.fill();
      ctx.drawImage(g.c, s.x * T - g.size / 2, s.y * T - h - g.size / 2, g.size, g.size); }
  }
  ctx.globalCompositeOperation = 'source-over';
  // particles
  for (let i = 0; i < parts.length; i++) {
    if (!FXQ.high && (i & 1)) continue;
    const p = parts[i]; if (!p.active) continue;
    const a = p.life / p.max; ctx.globalAlpha = a;
    if (p.k === 0) { ctx.fillStyle = p.color; const z = p.size * T; ctx.fillRect(p.x * T - z / 2, p.y * T - z / 2, z, z); }
    else { ctx.strokeStyle = p.color; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p.x * T, p.y * T, p.size * T * (1.15 - a * 0.5), 0, 7); ctx.stroke(); }
  }
  ctx.globalAlpha = 1;
  // floating texts
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const baseFs = Math.round(T * 0.32), fPad = 8;
  for (let i = 0; i < texts.length; i++) {
    const t = texts[i]; if (!t.active) continue;
    let fs = baseFs; ctx.font = 'bold ' + fs + 'px system-ui';
    let tw = ctx.measureText(t.s).width;
    if (tw > boardW - fPad * 2) { fs = Math.max(9, Math.floor(fs * (boardW - fPad * 2) / tw)); ctx.font = 'bold ' + fs + 'px system-ui'; tw = ctx.measureText(t.s).width; }
    const px = Math.max(tw / 2 + fPad, Math.min(boardW - tw / 2 - fPad, t.x * T));
    const py = Math.max(14, Math.min(boardH - 14, t.y * T));
    ctx.globalAlpha = Math.min(1, t.life / t.max * 2);
    ctx.fillStyle = '#000'; ctx.fillText(t.s, px + 1, py + 1);
    ctx.fillStyle = t.color; ctx.fillText(t.s, px, py);
  }
  ctx.globalAlpha = 1;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  // overdrive / breach vignettes
  if (odOn) { ctx.strokeStyle = 'rgba(255,210,74,' + (0.25 + 0.2 * Math.sin(G.t * 10)) + ')'; ctx.lineWidth = 6; ctx.strokeRect(3, 3, boardW - 6, boardH - 6); }
  if (G.flash > 0) { ctx.strokeStyle = 'rgba(255,93,122,' + (G.flash / 0.4) * 0.8 + ')'; ctx.lineWidth = 10; ctx.strokeRect(5, 5, boardW - 10, boardH - 10); }
  drawV4Overlay(); drawBranchFx(); drawFlyUps(ctx);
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
  if (go) { const eb = earlyBonus454(); go.textContent = !G.atk && eb > 0 ? ' +' + eb : ''; }
}
function rebuildActions() {
  if (!G) return;
  if (G.atk) { rebuildAtkActions(); return; }
  const t = G.selTower;
  if (t) {
    const u = UNITS[t.type], maxed = t.tier >= 2, cst = maxed ? 0 : costOf(t.type, t.tier + 1);
    const tgt = t.type === 'tank' ? '<button class="ub dis" disabled>Blocks<span class="cost">' + UNITS.tank.block[t.tier] + '</span></button>'
      : (t.type === 'slow' || NEW_DEF.includes(t.type)) ? '<button class="ub dis" disabled>Target<span class="sub">all in range</span></button>'
      : '<button class="ub big" data-a="mode">Target<span class="cost">' + TARGET_MODES[t.mode] + '</span></button>';
    actionsEl.innerHTML =
      '<button class="ub big' + (maxed || G.coins < cst ? ' dis' : '') + '" data-a="upg" id="aUpg">' + (maxed ? 'MAX<span class="sub">T3</span>' : 'Upgrade<span class="sub">to T' + (t.tier + 2) + '</span><span class="cost">' + cst + '</span>') + '</button>' +
      '<button class="ub big sellbtn" data-a="sell">Sell<span class="cost">+' + Math.floor(t.invested * 0.7) + '</span></button>' + tgt +
      '<button class="ub big" data-a="desel">Close<span class="sub">\u2715</span></button>';
    infoEl.innerHTML = '<b>' + uName(t.type) + ' [T' + (t.tier + 1) + ']</b> · ' + towerStats(t);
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
  return ['basic', 'fast', 'heavy'].map((k) => eName(k) + ' T' + (G.tier[k] + 1)).join(' \u00b7 ');
}
function refreshActionStates() {
  if (!G) return;
  if (G.atk) {
    const b = Math.floor(G.coins); if (b === lastCoinsUi) return; lastCoinsUi = b;
    actionsEl.querySelectorAll('[data-a="deploy"]').forEach((x) => x.classList.toggle('dis', G.coins < atkCost(x.dataset.k)));
    const u = document.getElementById('aAtkUpg'); if (u) { const sel = G.selType || 'basic'; u.classList.toggle('dis', G.tier[sel] >= 2 || G.coins < atkUpgCost(sel)); }
    if (typeof atkBranchCost === 'function') actionsEl.querySelectorAll('[data-a="atkbranch"]').forEach((x) => { const sel = x.dataset.t || G.selType || 'basic'; x.classList.toggle('dis', G.coins < atkBranchCost(sel)); });
    return;
  }
  if (Math.floor(G.coins) === lastCoinsUi) return;
  lastCoinsUi = Math.floor(G.coins);
  if (G.selTower) {
    const b = document.getElementById('aUpg');
    if (b && G.selTower.tier < 2) b.classList.toggle('dis', G.coins < costOf(G.selTower.type, G.selTower.tier + 1));
    if (typeof canBranch === 'function' && canBranch(G.selTower)) {
      const cst = branchCost(G.selTower);
      actionsEl.querySelectorAll('[data-a="branch"]').forEach((x) => x.classList.toggle('dis', G.coins < cst));
    }
    return;
  }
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
    case 'restart': { closeModal(); P.snapshot = null; const side = G.atk ? 'atk' : 'def'; if (G.forced) PENDING_FORCED = { quest: G.forcedQuest, forced: G.forced }; startMission(G.m, null, side); break; }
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
    case 'set': {
      const val = ds.v === 'true' ? true : ds.v === 'false' ? false : ds.v;
      P.settings[ds.k] = val;
      if (ds.k === 'sound') { P.settings.mute = !val; if (typeof audioVol === 'function') audioVol(); }
      else if (ds.k === 'mute') { P.settings.sound = !val; if (typeof audioVol === 'function') audioVol(); }
      if (ds.k === 'theme') menuTheme = null;
      saveNow(); refreshAutoOdBtn(); rerenderSettings();
      break;
    }
    case 'qexplain': toggleExplainMore454(); break;
    case 'qguess': flagGuessed454(); break;
    case 'qhint': revealHint455(); break;
    case 'drillobj': drillObjective455(ds.k); break;
    case 'exportstudy': exportStudyLog455(); break;
    case 'perkplus': if (P.unspent > 0 && pr(ds.id) < PERK_BY_ID[ds.id].max) { P.perks[ds.id] = pr(ds.id) + 1; P.unspent--; saveNow(); showScreen('perks'); } break;
    case 'respec': confirmBox('Reset all perks and refund the points? (Free)', () => { let n = 0; for (const k in P.perks) n += P.perks[k]; P.perks = {}; P.unspent += n; saveNow(); showScreen('perks'); }); break;
    case 'pickperks': showPerkPick(() => showScreen('perks')); break;
    case 'practice': askQuestion({ title: 'Practice', note: 'Spaced repetition only, no rewards.', allowHint: true }, () => showScreen('study')); break;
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
function openModal(html, handler) { modalCard.classList.remove('qPinned'); modalCard.innerHTML = html; modalHandler = handler || null; modalEl.hidden = false; }
function closeModal() { modalCard.classList.remove('qPinned'); modalEl.hidden = true; modalCard.innerHTML = ''; modalHandler = null; }
function confirmBox(msg, yes) {
  openModal('<h3>Are you sure?</h3><p class="muted">' + msg + '</p><div class="btns"><button data-a="modalbtn" data-v="no">Cancel</button><button class="pri" data-a="modalbtn" data-v="yes">Yes</button></div>',
    (v) => { closeModal(); if (v === 'yes') yes(); });
}
function showPause() {
  G.paused = true;
  openModal('<h3>Paused</h3><p class="muted">' + G.m.name + ' · wave ' + Math.min(G.waveN, G.wave + 1) + '/' + G.waveN + '. Your run is saved at each wave end.</p>' +
    '<div class="set"><div class="lbl">Spin meter</div>' + seg('spin', [['auto', 'Auto'], ['charge', 'Charge']]) + '</div>' +
    '<div class="set"><div class="lbl">Auto overdrive</div>' + seg('autoOverdrive', [['true', 'On'], ['false', 'Off']]) + '</div>' +
    '<div class="set"><div class="lbl">Sound</div>' + seg('sound', [['true', 'On'], ['false', 'Off']]) + '</div>' +
    '<div class="set"><div class="lbl">Haptics</div>' + seg('haptics', [['true', 'On'], ['false', 'Off']]) + '</div>' +
    '<div class="btns"><button class="pri" data-a="resume">Resume</button></div><div class="btns"><button data-a="restart">Restart</button><button data-a="quit">Save &amp; quit</button></div>');
}
function rerenderSettings() { if (!modalEl.hidden && G && G.paused) showPause(); else if (!screenEl.hidden) showScreen(curScreen); }
function seg(k, opts) {
  const dd = typeof D20_TOGGLES !== 'undefined' && D20_TOGGLES.find((x) => x[0] === k);
  const DEF = { showStats: true, testMode: false, sound: true, haptics: true, autoOverdrive: true, fps: false, spin: 'auto', diff: 'relaxed', gfx: 'high', waveBreak: '20', bossDecay: '1' };
  let raw = P.settings[k];
  if (raw === undefined) raw = dd ? dd[2] : (k in DEF ? DEF[k] : opts[0][0]);
  const cur = String(raw);
  return '<div class="seg grow">' + opts.map(([v, l]) => '<button class="' + (cur === v ? 'on' : '') + '" data-a="set" data-k="' + k + '" data-v="' + v + '">' + l + '</button>').join('') + '</div>';
}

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
    if (id === 'honey') for (const t of G.towers) if (t.type === 'tank') { const f = t.maxHp ? t.hp / t.maxHp : 1; t.maxHp = tankMaxHp(t.tier); if (!t.dead) t.hp = t.maxHp * f; if (t.branch) applyBranchStats(t, f); }
    closeModal(); takeSnapshot(); toast(pool.concat(CARDS, ATK_CARDS).find((c) => c.id === id).name, '#5dff9b'); G.dirtyUi = true;
  });
}
function doStudyBreak() {
  if (!G || G.studyUsed) return;
  const curEarly = earlyBonus454();
  G.earlyCap454 = Math.min(curEarly, 5);
  const reward = studyReward();
  askQuestion({ title: 'Study break', note: 'Correct: +' + reward + ' coins and +10 XP. Wrong: nothing lost.', tags: G.m.tags, allowHint: true }, (ok, qa) => {
    G.studyUsed = true;
    if (ok) {
      const pay = qa && qa.hintUsed ? Math.round(reward * 0.75) : reward;
      G.coins += pay; gainXp(10); toast('+' + pay + ' coins' + (qa && qa.hintUsed ? ' (hint -25%)' : ''), '#ffd24a');
    }
    updateBanner(); G.dirtyUi = true;
  });
}
// ---- question modal + v4.5.4 learning hooks
let QA = null, lastPickRematch454 = false;
const STUDY_METRICS_KEY454 = 'spinner_td_study_metrics_v1';
function logStudyMetric454(entry) {
  try {
    const raw = localStorage.getItem(STUDY_METRICS_KEY454);
    const arr = raw ? JSON.parse(raw) : [];
    arr.push(entry);
    if (arr.length > 250) arr.splice(0, arr.length - 250);
    localStorage.setItem(STUDY_METRICS_KEY454, JSON.stringify(arr));
    return arr.length - 1;
  } catch (e) { return -1; }
}
function toggleExplainMore454() {
  const box = document.getElementById('qMoreBox');
  if (!box || !QA) return;
  box.hidden = !box.hidden;
  const btn = document.getElementById('qMoreBtn');
  if (btn) btn.textContent = box.hidden ? 'Explain more' : 'Hide details';
}
function flagGuessed454() {
  if (!QA || QA.guessed) return;
  QA.guessed = true;
  try {
    const raw = localStorage.getItem(STUDY_METRICS_KEY454);
    const arr = raw ? JSON.parse(raw) : [];
    for (let j = arr.length - 1; j >= 0; j--) {
      if (arr[j].id === QA.q.id && arr[j].at === QA.metricAt) { arr[j].guessed = true; break; }
    }
    localStorage.setItem(STUDY_METRICS_KEY454, JSON.stringify(arr));
  } catch (e) { /* ignore */ }
  if (G && !G.atk) {
    G.missedQueue = G.missedQueue || [];
    if (!G.missedQueue.some((x) => x.id === QA.q.id)) G.missedQueue.push({ id: QA.q.id, readyWave: G.wave + 2 });
  }
  const b = document.getElementById('qGuessBtn');
  if (b) { b.textContent = 'Flagged for review'; b.disabled = true; }
}
function revealHint455() {
  if (!QA || QA.answered || QA.hintUsed) return;
  QA.hintUsed = true;
  const q = QA.q;
  const txt = q.hint || ('Objective clue: anchor this to ' + q.exam + ' ' + q.examCode + ' (' + q.objective + ') fundamentals.');
  const box = document.getElementById('qHintBox');
  const btn = document.getElementById('qHintBtn');
  if (box) { box.textContent = 'Hint: ' + txt; box.hidden = false; }
  if (btn) { btn.textContent = 'Hint used (-25%)'; btn.disabled = true; }
}
function askQuestion(opts, cb) {
  lastPickRematch454 = false;
  const q = (opts && opts.forceQuestion) || pickQuestion(opts.tags, opts);
  if (!q) { cb(null); return; }
  const rematch = lastPickRematch454;
  const order = q.choices.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  let hidden = -1;
  if (pr('hint') && q.choices.length > 2) { const wrong = order.filter((i) => i !== q.answerIndex); hidden = wrong[(Math.random() * wrong.length) | 0]; }
  QA = { q, cb, order, hidden, answered: false, correct: false, picked: -1, opts, rematch, shownAt: performance.now(), guessed: false, hintUsed: false, metricAt: 0 };
  const ph = (q.tags || []).includes('placeholder');
  const hintRow = opts && opts.allowHint
    ? '<div id="qHintWrap" class="qhintrow"><button id="qHintBtn" data-a="qhint">Hint (-25%)</button><div id="qHintBox" class="qhint" hidden></div></div>'
    : '';
  openModal('<div class="row" style="flex-wrap:wrap;gap:6px"><span class="badge acc">' + esc(q.exam) + ' ' + esc(q.examCode) + ' · ' + esc(q.objective) + '</span>' +
    (rematch ? '<span class="badge" style="background:#5a1d4a;color:#ffb8f0">Rematch!</span>' : '') +
    (ph ? '<span class="badge ph">PLACEHOLDER</span>' : '') + '</div>' +
    '<h3 style="margin-top:10px">' + esc(opts.title) + '</h3><div class="muted">' + esc(opts.note || '') + '</div>' +
    '<div class="qtext">' + esc(q.question) + '</div>' + hintRow + '<div id="qChoices">' +
    order.filter((i) => i !== hidden).map((i) => '<button class="choice" data-a="ans" data-i="' + i + '">' + esc(q.choices[i]) + '</button>').join('') + '</div><div id="qAfter"></div>');
}
function answerQ(i) {
  if (!QA || QA.answered) return;
  QA.answered = true; QA.picked = i; QA.correct = i === QA.q.answerIndex;
  const hb = document.getElementById('qHintBtn');
  if (hb && !QA.hintUsed) hb.hidden = true;
  const ms = Math.max(0, Math.round(performance.now() - (QA.shownAt || performance.now())));
  QA.metricAt = Date.now();
  if (!isOptionalPackQ459(QA.q)) logStudyMetric454({ id: QA.q.id, ok: QA.correct, ms, guessed: false, hintUsed: !!QA.hintUsed, at: QA.metricAt });
  recordAnswer(QA.q, QA.correct);
  if (!QA.correct && G && !G.atk) {
    G.missedQueue = G.missedQueue || [];
    if (!G.missedQueue.some((x) => x.id === QA.q.id)) G.missedQueue.push({ id: QA.q.id, readyWave: G.wave + 2 });
  }
  saveNow();
  modalCard.querySelectorAll('.choice').forEach((b) => { const bi = +b.dataset.i; if (bi === QA.q.answerIndex) b.classList.add('right'); else if (bi === i) b.classList.add('wrong'); b.disabled = true; });
  vib(QA.correct ? 15 : 40); sfx(QA.correct ? 'right' : 'wrong');
  const q = QA.q;
  const tie = QA.correct
    ? (QA.rematch ? 'Rematch cleared! Your towers just gained swagger.' : 'Clean packet inspection — defenses hold strong.')
    : 'Packet dropped! Flagged for a Rematch in 2 waves.';
  let moreHtml = '';
  if (q.deepExplanation) {
    moreHtml += '<div><b>Lab Coach note:</b> ' + esc(q.deepExplanation) + '</div>';
    if (Array.isArray(q.wrongReasons) && q.wrongReasons.length) {
      if (!QA.correct && q.wrongReasons[i]) {
        moreHtml += '<div class="qwrongpick"><b>Why your pick was wrong (' + esc(q.choices[i]) + '):</b> ' + esc(q.wrongReasons[i]) + '</div>';
      }
      const others = [];
      for (let j = 0; j < q.choices.length; j++) {
        if (j === q.answerIndex || j === i) continue;
        if (q.wrongReasons[j]) others.push('<b>' + esc(q.choices[j]) + ':</b> ' + esc(q.wrongReasons[j]));
      }
      if (others.length) {
        moreHtml += '<div style="margin-top:8px"><b>Other choices:</b><br>' + others.join('<br>') + '</div>';
      }
    }
  } else {
    moreHtml += '<div><b>Objective:</b> ' + esc(q.exam) + ' ' + esc(q.examCode) + ' (' + esc(q.objective) + ')</div>' +
      '<div style="margin-top:4px"><b>Key takeaway:</b> ' + esc(q.choices[q.answerIndex]) + ' — ' + esc(q.explanation) + '</div>' +
      '<div style="margin-top:4px"><b>Help Desk Intern tip:</b> Anchor the exam objective above to the exact correct term so similar distractors stand out next time.</div>';
  }
  $('#qAfter').innerHTML =
    '<div class="expl"><b style="color:' + (QA.correct ? 'var(--good)' : 'var(--bad)') + '">' + (QA.correct ? 'Correct.' : 'Not quite. It\u2019s back in your review queue.') + '</b><br>' + esc(q.explanation) + '</div>' +
    '<div class="qtie">' + esc(tie) + '</div>' +
    '<div class="qtools"><button id="qMoreBtn" data-a="qexplain">Explain more</button><button id="qGuessBtn" data-a="qguess">No clue / Guessed</button></div>' +
    '<div id="qMoreBox" class="qmore" hidden>' + moreHtml + '</div>';
  pinStudyContinue();
}
// Sticky-Continue UX fix: after answering, the card body scrolls inside .qScroll while Continue stays pinned in a footer.
function pinStudyContinue() {
  try {
    let body = modalCard.querySelector(':scope > .qScroll');
    if (!body) {
      body = document.createElement('div');
      body.className = 'qScroll';
      while (modalCard.firstChild) body.appendChild(modalCard.firstChild);
      modalCard.appendChild(body);
    }
    let foot = modalCard.querySelector(':scope > .qContinueFoot');
    if (!foot) {
      foot = document.createElement('div');
      foot.className = 'qContinueFoot';
      foot.innerHTML = '<button class="pri" style="width:100%" data-a="qdone">Continue</button>';
      modalCard.appendChild(foot);
    }
    modalCard.classList.add('qPinned');
    modalCard.scrollTop = 0;
    body.scrollTop = 0;
  } catch (e) { /* fall back to inline Continue */
    if (!modalCard.querySelector('[data-a="qdone"]')) $('#qAfter').insertAdjacentHTML('beforeend', '<button class="pri" style="width:100%" data-a="qdone">Continue</button>');
  }
}
function finishQ() { const qa = QA; QA = null; closeModal(); if (qa) qa.cb(qa.correct, qa); }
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
  // v5.1.0-alpha.1: unified Defender campaign / puzzle hooks (merge_v510.js)
  try { if (window.__V51 && window.__V51.onMissionEnd) window.__V51.onMissionEnd(!!won, G && G.m, !!(G && G.atk), G && G.puzzle); } catch (e) {}
  finishTwistA7(won);
  const m = G.m, atk = G.atk, side = atk ? 'atk' : 'def'; G.state = 'done'; P.snapshot = null; updateBanner();
  const store = atk ? P.atkMissions : P.missions;
  const sigRun500 = String(m.id).startsWith('sig_');
  const rec = sigRun500 ? { stars: 0, clears: 1, best: 0 } : (store[m.id] || (store[m.id] = { stars: 0, clears: 0, best: 0 }));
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
    rewardPacingV4(m, side, first, stars, prevStars);
    sfx('win'); vib(60);
  } else { xp = 8 * G.wave; sfx('lose'); }
  rec.best = Math.max(rec.best || 0, atk ? G.baseDmg : G.wave);
  const bonus = setXpBonus();
  xp = Math.round(xp * (1 + bonus / 100)); chestXp = Math.round(chestXp * (1 + bonus / 100));
  gainXp(xp + chestXp);
  if (!won) rewardPacingV4(m, side, false, 0, 0, true);
  masteryV4(won, atk, m);
  questEvent(won ? 'win' : 'loss', { atk, leaks: G.livesLost, supers: G.superUsed || 0, onlyTeslaTraps: onlyTeslaTraps() });
  R = { won, stars, xp, chestXp, first, doubled: false, tried: false, waves: G.wave, atk, cards: pendingCards.slice(), goals: [], mastery: masteryResult, boss: !!m.boss && won };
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

// ---- v5.0.0-alpha.4 shared rule: 2D Adjacent Server Link ----
function serverLinks2d() {
  if (!G || G.atk) return [];
  const ts = G.towers.filter((t) => !(t.dead > 0) && !t.destroyed);
  const links = [];
  for (let i = 0; i < ts.length; i++) for (let j = i + 1; j < ts.length; j++) {
    const a = ts[i], b = ts[j];
    const dc = Math.abs(a.c - b.c), dr = Math.abs(a.r - b.r);
    if (dc <= 1 && dr <= 1 && dc + dr > 0) links.push([a, b]);
  }
  return links;
}
function serverLinked2d(t) {
  if (!G || G.atk || !t || t.type === 'tank') return false;
  return G.towers.some((o) => o !== t && !(o.dead > 0) && !o.destroyed && Math.abs(o.c - t.c) <= 1 && Math.abs(o.r - t.r) <= 1);
}
function drawServerLinks2d(T) {
  const links = serverLinks2d();
  if (!links.length) return;
  ctx.save(); ctx.lineCap = 'round';
  for (const [a, b] of links) {
    const g = ctx.createLinearGradient(a.x * T, a.y * T, b.x * T, b.y * T);
    g.addColorStop(0, '#22d3ee'); g.addColorStop(1, '#34d399');
    ctx.strokeStyle = 'rgba(34,211,238,0.28)'; ctx.lineWidth = Math.max(6, T * 0.2);
    ctx.beginPath(); ctx.moveTo(a.x * T, a.y * T); ctx.lineTo(b.x * T, b.y * T); ctx.stroke();
    ctx.strokeStyle = g; ctx.lineWidth = Math.max(2.5, T * 0.08);
    ctx.setLineDash([T * 0.22, T * 0.16]); ctx.lineDashOffset = -(G.t || 0) * T * 1.2;
    ctx.beginPath(); ctx.moveTo(a.x * T, a.y * T); ctx.lineTo(b.x * T, b.y * T); ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();
}
function fmtDmg2d(n) { n = Math.round(n || 0); return n >= 1000 ? (n / 1000).toFixed(1) + 'K' : String(n); }
function dmgTable2dHtml() {
  const dmg = (G && G.towerDmg2d) || {};
  const secs = Math.max(1, (G && G.t) || 1);
  const rows = Object.keys(dmg).map((k) => ({ k, dmg: dmg[k] })).sort((a, b) => b.dmg - a.dmg);
  const links = serverLinks2d().length;
  const body = rows.length ? rows.map((r) => '<div class="r"><span>' + esc(uName(r.k)) + '</span><span>' + fmtDmg2d(r.dmg) + '</span><span>' + fmtDmg2d(r.dmg / secs) + '/s</span></div>').join('')
    : '<div class="muted" style="font-size:12px">No tower damage recorded this run.</div>';
  return '<div class="dmg2dA4" id="dmgTable2dA4"><div class="h"><span>TOWER DMG · ' + Math.round(secs) + 's</span><span>DMG</span><span>DPS</span></div>' + body +
    '<div class="note">\u{1F5A5} Server Links: ' + links + (links ? ' · +15% fire rate on linked towers' : '') + '</div></div>';
}
function showResults() {
  const m = G.m, list = TH.missions, nx = list[list.indexOf(m) + 1], atk = R.atk;
  const st = (n) => '<div class="big-stars">' + [0, 1, 2].map((i) => i < n ? '\u2605' : '<span class="off">\u2605</span>').join('') + '</div>';
  const winT = atk ? esc(TH.missionWord.charAt(0).toUpperCase() + TH.missionWord.slice(1)) + ' overrun!' : esc(TH.missionWord.charAt(0).toUpperCase() + TH.missionWord.slice(1)) + ' secured!';
  openModal('<h3>' + (R.won ? winT : (atk ? 'Push repelled' : 'Mission failed')) + '</h3><div class="muted">' + esc(TH.name) + ' · ' + esc(m.name) + ' · Day ' + m.day + ' · ' + (atk ? 'Attack' : 'Defend') + ' · ' + diffName() + '</div>' +
    (R.won ? st(R.stars) : '<p class="muted">' + (atk ? 'You dealt ' + G.baseDmg + ' damage to the base over ' + G.wave + ' pushes.' : 'You cleared ' + R.waves + ' of ' + G.waveN + ' waves.') + ' Progress XP still counts.</p>') +
    '<div class="kv"><span>Mission XP' + (R.first ? ' (first clear +50%)' : '') + (setXpBonus() ? ' (+' + setXpBonus() + '% sets)' : '') + '</span><b>+' + R.xp + '</b></div>' +
    (R.won ? '<div class="chest"><div class="ci">\u{1F381}</div><div class="grow"><b>Chest opened</b><div class="muted">+' + R.chestXp + ' XP' + (R.doubled ? ' \u00d72 (doubled!)' : '') + '</div></div>' +
      '</div>' : '') +
    (atk ? '' : dmgTable2dHtml()) +
    (!R.study2x && !(atk && R.doubled) ? '<div class="btns"><button class="cdStudyBtnA4" data-a="modalbtn" data-v="study2x">📚 2\u00D7 Rewards (1 Study Q)</button></div>' : '') +
    (R.study2x || (atk && R.doubled) ? '<div class="kv"><span>📚 2\u00D7 Rewards</span><b>2\u00D7 Claimed!</b></div>' : '') +
    R.cards.map(cardResultHtml).join('') +
    R.goals.map((g) => '<div class="cardrow" style="border-color:var(--good)"><div style="font-size:26px">\u2705</div><div class="grow"><b>Goal: ' + esc(g.goal) + '</b><div class="muted">+' + g.xp + ' XP</div></div></div>').join('') +
    '<div class="kv"><span>Commander</span><b>Lv ' + P.level + ' · ' + P.xp + '/' + xpNeed(P.level) + '</b></div>' +
    (P.pendingPicks ? '<div class="kv"><span style="color:var(--gold)">\u2605 Perk pick ready</span><b>' + P.pendingPicks + '</b></div>' : '') +
    '<div class="btns">' + (R.won && nx ? '<button class="pri" data-a="modalbtn" data-v="next">Next: ' + esc(nx.name) + '</button>' : '') + '<button data-a="modalbtn" data-v="replay">' + (R.won ? 'Replay' : 'Retry') + '</button><button data-a="modalbtn" data-v="menu">Menu</button></div>',
  (v) => {
    if (v === 'study2x') {
      if (R.study2x) { showResults(); return; }
      askQuestion({ title: '2\u00D7 Match Rewards', note: 'Answer 1 study question to double this mission\u2019s XP rewards.', tags: m.tags }, () => {
        if (!R.study2x) { R.study2x = true; const bonus2x = (R.xp || 0) + (R.chestXp || 0); if (bonus2x > 0) gainXp(bonus2x); if (!R.doubled && R.won) R.doubled = true; saveNow(); }
        showResults();
      });
      return;
    }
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
  if (G && G.twistA7) { G.twistA7 = null; const pl = document.getElementById('twistPillClassicA7'); if (pl) pl.hidden = true; if (window.__TD && window.__TD.twist) window.__TD.twist.clear(); }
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
  if (window.__TD && __TD.core && __TD.core.syncNav) __TD.core.syncNav(s);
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
      '</g><circle r="6" fill="#ffd24a"/></svg><div><h1>Spinner TD</h1><div class="sub">' + esc(t.name) + ' · v' + APP_VERSION + '</div></div></div>' +
      '<div class="quickNavA4" id="quickNavA4">' +
        '<button data-a="nav" data-s="settings">\u2699 Settings</button>' +
        '<button data-a="nav" data-s="study">\u26A1 Study</button>' +
        '<button data-a="nav" data-s="binder">\u{1F0CF} Binder</button>' +
        '<button data-a="coreloadout">\u{1F680} Loadout</button>' +
      '</div>' +
      '<div class="card coreCardA4" id="coreDefenseCardA4">' +
        '<div class="coreCardTopA4"><b>\u{1F30C} Core Defense · 3D &amp; 4D</b><span class="dimBadgeA4 d4">NEW</span></div>' +
        '<div class="muted" style="font-size:12px;margin:2px 0 8px">360\u00B0 Orbital Core &amp; 4D Hypercube Rift · 5 Weapons · 3-Normal-to-Super Cards</div>' +
        '<div class="coreBtnsA4">' +
          '<button class="pri" data-a="coreplay" data-mode="3d">\u{1F30D} 3D Orbital</button>' +
          '<button class="d4btn" data-a="coreplay" data-mode="4d">\u{1F537} 4D Tesseract</button>' +
          '<button data-a="coreloadout">\u{1F680} Cards</button>' +
        '</div>' +
      '</div>' +
      '<div class="card"><div class="row"><div class="grow"><b>Commander Lv ' + P.level + '</b> <span class="muted">' + P.xp + '/' + need + ' XP</span></div>' + (P.pendingPicks ? '<span class="badge" style="background:#4a3a08;color:#ffe28a">\u2605 ' + P.pendingPicks + ' perk pick</span>' : '') + '</div><div class="xpbar" style="margin-top:8px;height:7px"><i style="width:' + Math.min(100, P.xp / need * 100) + '%"></i></div></div>' +
      (snap && sm ? '<button class="pri" style="width:100%;margin-top:12px" data-a="continue">Resume ' + esc(sm.m.name) + ' · ' + (snap.side === 'atk' ? 'Attack' : 'Defend') + ' · wave ' + (snap.wave + 1) + '</button>' : '') +
      (P.flags.migrationCards && !P.flags.migrationSeen ? '<div class="card" style="margin-top:10px;border-color:var(--gold)"><b>Welcome to v3!</b><div class="muted">Your progress was kept. You got ' + P.flags.migrationCards.length + ' hero card(s) for missions you already cleared, plus starter heroes.</div><button data-a="migseen" style="margin-top:6px">Show me the binder</button></div>' : '') +
      (THEMES.length > 1 ? '<h2>Theme</h2><div class="themebar">' + THEMES.map((x) => '<button class="tchip' + (x.id === t.id ? ' on' : '') + '" data-a="theme" data-t="' + x.id + '">' + esc(x.name) + (x.id === wt.id ? '<small>this week</small>' : '<small>replay</small>') + '</button>').join('') +
      (P.settings.theme !== 'auto' ? '<button class="tchip" data-a="theme" data-t="auto">Follow week<small>auto</small></button>' : '') + '</div>' : '') +
      '<div class="sideseg"><button class="' + (side === 'def' ? 'on' : '') + '" data-a="side" data-v="def">\u{1F6E1} ' + esc(t.defenderSide) + '<span>defend</span></button><button class="' + (side === 'atk' ? 'on' : '') + '" data-a="side" data-v="atk">\u2694 ' + esc(t.attackerSide) + '<span>attack</span></button></div>' +
      heroChipHtml(t, side) +
      characterStoriesHtml500(t) +
      '<div class="homediff"><div class="lbl">Difficulty</div>' + seg('diff', [['relaxed', 'Relaxed'], ['normal', 'Normal'], ['veteran', 'Veteran']]) + '</div>' +
      '<details class="campAccA4" id="campAccA4"><summary><span>\u{1F5FA} Campaign Missions (' + t.missions.length + ') · ' + (side === 'atk' ? 'Attack' : 'Defend') + '</span><span class="campSubA4">2D · 3D · 4D \u25BE</span></summary><div class="campBodyA4">' +
      t.missions.map((m, i) => { const r = store[m.id], ok = unlocked(i); const dim = [3, 6, 9, 11].includes(m.day) ? '3d' : ([5, 8, 12].includes(m.day) ? '4d' : '2d'); const dimLbl = dim === '3d' ? '3D ORBITAL' : (dim === '4d' ? '4D TESSERACT' : '2D PATH'); const playAttr = dim === '2d' ? 'data-a="play" data-m="' + m.id + '"' : 'data-a="coreplay" data-mode="' + dim + '"'; return '<div class="card mc' + (ok ? '' : ' locked') + '"><div class="day">' + m.day + '</div><div class="grow"><div class="nm">' + esc(m.name) + ' <span class="dimBadgeA4 d' + dim[0] + '">' + dimLbl + '</span></div><div class="ds">' + esc(m.blurb) + '</div><div class="ds">' + m.waves + (side === 'atk' ? ' pushes' : ' waves') + (m.day >= 7 ? ' · boss' : '') + '</div>' + (r && r.clears ? stars(r.stars) : '<span class="muted" style="font-size:12px">' + (ok ? 'Not cleared' : 'Clear the previous mission') + '</span>') + '</div>' + (ok ? '<button class="pri" ' + playAttr + '>' + (side === 'atk' ? 'Attack' : 'Play') + '</button>' : '<button disabled>\u{1F512}</button>') + '</div>'; }).join('') +
      '</div></details>' +
      '<div class="grid2" style="margin-top:12px"><button data-a="nav" data-s="binder">\u{1F0CF} Binder (' + owned + '/8)</button><button data-a="nav" data-s="goals">\u{1F3AF} Goals</button><button data-a="nav" data-s="perks">Perks' + (P.pendingPicks || P.unspent ? ' \u2605' : '') + '</button><button data-a="nav" data-s="study">Study</button><button data-a="nav" data-s="settings">Settings</button><button data-a="nav" data-s="save">\u{1F4BE} Save</button></div>' +
      '<div class="foot">No ads. No tracking. Works offline.<br>Difficulty: ' + diffName() + ' · Spin: ' + (P.settings.spin === 'auto' ? 'Auto' : 'Charge') + '</div>';
  } else if (s === 'binder') {
    const total = THEMES.reduce((n, t) => n + t.heroes.length, 0), have = THEMES.reduce((n, t) => n + t.heroes.filter((x) => P.cards[x.id]).length, 0);
    h = back + '<h1>Characters</h1><p class="muted">Unlock characters by earning stars in either mode. Spend hero shards to level up each character\'s unique card set.</p>' +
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
      '<div class="btns"><button class="pri" data-a="practice"' + (QUESTIONS.length ? '' : ' disabled') + '>Practice a question</button><button data-a="nav" data-s="coach">What to study next</button></div>';
  } else if (s === 'settings') {
    h = back + '<h1>Settings</h1>' +
      '<div class="set"><div class="lbl">Spin meter</div>' + seg('spin', [['auto', 'Auto'], ['charge', 'Charge']]) + '<div class="hint">Auto fires overdrive when full. Charge keeps building past full; flick the spinner to release. Strength m(t) = 1 + 0.5\u221a(t\u22121), t capped at 5 (2.0x).</div></div>' +
      '<div class="set"><div class="lbl">Auto overdrive</div>' + seg('autoOverdrive', [['true', 'On'], ['false', 'Off']]) + '<div class="hint">When off (Auto mode), a full meter waits until you spin or flick the spinner.</div></div>' +
      '<div class="set"><div class="lbl">Difficulty</div>' + seg('diff', [['relaxed', 'Relaxed'], ['hard', 'Hard']]) + '<div class="hint">Hard: tougher, faster enemies, 15 lives, shorter breaks.</div></div>' +
      (THEMES.length > 1 ? '<div class="set"><div class="lbl">Theme</div>' + seg('theme', [['auto', 'This week']].concat(THEMES.map((t) => [t.id, t.name]))) + '<div class="hint">This week: ' + esc(weeklyTheme().name) + '. Themes rotate every Monday. Any theme can be replayed from the home screen.</div></div>' : '') +
      (Object.keys(SPIN_SKINS).some((k) => P.cosmetics[k]) ? '<div class="set"><div class="lbl">Spinner skin</div>' + seg('spinnerSkin', [['auto', 'Auto'], ['default', 'Classic']].concat(Object.keys(SPIN_SKINS).filter((k) => P.cosmetics[k]).map((k) => [k, k === 'spin_cyan' ? 'Cyan' : 'Toxic']))) + '</div>' : '') +
      '<div class="set"><div class="lbl">Sound</div>' + seg('sound', [['false', 'Off'], ['true', 'On']]) + '</div>' +
      '<div class="set"><div class="lbl">Haptics</div>' + seg('haptics', [['true', 'On'], ['false', 'Off']]) + '</div>' +
      '<div class="set"><div class="lbl">FPS counter</div>' + seg('fps', [['true', 'On'], ['false', 'Off']]) + '</div>' +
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
  P.alphaResetVersion = ALPHA_RESET_VERSION;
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
  // v4.5.7: controllerchange is handled by the guarded listener in the v4.5.7 section (never reloads mid-run).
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
  // v5.0.0-alpha.6 home hooks
  a6: { questPool: () => QUEST_POOL, questDef: (id) => QUEST_BY_ID[id], claimLogin: () => claimLogin(), gainXp: (n) => gainXp(n), rewardPop: (t) => rewardPop(t), sfx: (n) => sfx(n), paint: (r) => paintHeroCanvases(r), openModal: (h, f) => openModal(h, f), closeModal: () => closeModal(), setSide: (v) => { menuSide = v === 'atk' ? 'atk' : 'def'; } },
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
  questEvent: (e, a) => questEvent(e, a), daily: () => dailyState(), refreshDaily: () => refreshDaily(), setNow: (iso) => { NOW_FN = iso ? () => new Date(iso) : () => new Date(); },
  super: (k, x, y) => k === 'emp' ? armSuper('emp') : fireSuper(k, x, y), ult: () => { G.ult = 100; G.ultReady = true; fireUlt(); }, atkSuper: () => fireAtkSuper(),
  boss: () => G && G.boss ? { hp: G.boss.hp, maxHp: G.boss.maxHp, phase: G.boss.phase, shield: G.boss.shield ?? G.boss.bossShield, immune: G.boss.immune } : null,
  spawnBoss: () => spawnBoss(), fx: () => ({ high: FXQ.high, autoLow: FXQ.autoLow, parts: parts.filter(p=>p.active).length, fx: fxPool.filter(p=>p.active).length }),
  focusPool: () => focusPool().map((q) => q.id), pick: (v) => modalHandler && modalHandler(v), unlock: (k) => unlockInfo(k), audio: () => ({ ctx: !!ac, state: ac && ac.state, music: musicTheme }),
  puzzle: (k) => { const z = puzzleFor(k); const o = Object.assign({}, z); delete o.m; return o; }, puzzleStart: () => startPuzzle(),
  backups: () => BACKUPS.map((b) => ({ slot: b.slot, t: b.t, reason: b.reason, summary: b.summary })),
  backupNow: () => maybeBackup(JSON.stringify(P), true, 'manual'),
  screen: (s) => showScreen(s), od: () => triggerOD(1), dump: () => enemies.filter((e) => e.active).map((e) => [e.type, +e.hp.toFixed(0), +e.maxHp.toFixed(0), +e.dist.toFixed(2), e.blockedBy ? e.blockedBy.type : '-', e.frozen, e.stun, +e.speed.toFixed(2), e.slowP, e.uid, +e.coldT.toFixed(1), +e.burnT.toFixed(1)]), weekly: () => weeklyTheme().id, enemies: () => enemies.filter((e) => e.active).length,
};


// ============================================================ v4: new defenses, bosses, supers, attacker counters
const NEW_DEF = ['tesla', 'freeze', 'fire', 'mine'];
const TRAPS = ['freeze', 'fire', 'mine'];
const V4_UNITS = {
  tesla:  { cost: [90, 80, 150], dmg: [7, 11, 16], rate: [0.9, 1.0, 1.1], range: [2.3, 2.6, 2.9], chain: [3, 4, 5], stun: [0, 0, 0.25] },
  freeze: { cost: [60, 55, 100], slow: [0.45, 0.5, 0.55], slowDur: [2.5, 3, 3], freeze: [0, 1.0, 1.6], cd: [7, 6, 5], radius: [0.75, 0.85, 1.0] },
  fire:   { cost: [65, 60, 110], burn: [5, 8, 12], dur: [3, 3.5, 4], cd: [5, 4.5, 4], radius: [0.75, 0.85, 1.0], spread: [0, 0, 1.3] },
  mine:   { cost: [55, 50, 95], dmg: [45, 80, 130], radius: [0.8, 0.9, 1.1], cd: [8, 7, 6] },
};
const SUPER = {
  orbital: { cd: 0, dmg: 260, r: 1.6, unlock: 6, desc: 'Tap a spot: huge blast' },
  emp:     { cd: 0, stun: 3.5, bossStun: 1.2, unlock: 7, desc: 'Stuns all: freezes all enemies' },
  air:     { cd: 0, dmg: 150, w: 0.9, unlock: 8, desc: 'Tap a row: strikes the whole line' },
};
const UNLOCK_LVL = { tesla: 2, freeze: 3, mine: 4, fire: 5, orbital: 6, emp: 7, air: 8, ult: 5 };
function unlockInfo(k) {
  const need = UNLOCK_LVL[k] || 1;
  if (P.level >= need) return { ok: true, text: '' };
  // goals can unlock early
  if (k === 'tesla' && clearsTotal('def') >= 1) return { ok: true, text: '' };
  return { ok: false, text: 'Commander Lv ' + need, need };
}
const superName = (k) => (TH.superName && TH.superName[k]) || k;
const _costOfV3 = costOf;
costOf = (type, i) => NEW_DEF.includes(type) ? Math.round(V4_UNITS[type].cost[i] * (1 - 0.03 * pr('bulk'))) : _costOfV3(type, i);
const ATK_EXTRA = { ghost: { hp: 1.25, speed: 1.25, atk: 0.8, r: 0.26, base: 1 }, sapper: { hp: 1.6, speed: 0.95, atk: 1.2, r: 0.29, base: 1 } };
ATK_COST.ghost = 18; ATK_COST.sapper = 20;
ATK_UPG.ghost = [35, 60]; ATK_UPG.sapper = [35, 60];
function ATK_EXTRA_SKIN(type) {
  const nm = (TH.atkUnits && TH.atkUnits[type]) || { name: type, short: type };
  if (type === 'ghost') return { name: nm.name, short: nm.short, color: '#d8c8ff', shape: 'ghost' };
  if (type === 'sapper') return { name: nm.name, short: nm.short, color: '#ffb35c', shape: 'sapper' };
  if (type === 'boss') return { name: (TH.bosses && G && TH.bosses[G.m.day] && TH.bosses[G.m.day].name) || 'Boss', color: '#ff4d6d', shape: 'boss' };
  return TH.enemies.basic;
}
function setupAtkExtra(e, type) {
  const x = ATK_EXTRA[type], b = ESTATS.basic, w = Math.max(1, G.wave + 1);
  const hpMul = (veteran() ? 1.3 : hard() ? 1.12 : 0.82) * (1 + 0.05 * G.wave) * (1 + 0.035 * Math.max(0, G.day - 5));
  e.baseHp = b.hp * x.hp * 2.0 * (1 + 0.08 * (G.day - 1)) * hpMul * (1 + 0.15 * (G.cards.ahp || 0));
  e.baseSpeed = b.speed * x.speed * (1 + passiveV('speed') / 100) * (1 + 0.1 * (G.cards.aspd || 0));
  e.baseAtk = b.atk * x.atk * 1.6;
  applyAtkTier(e); e.hp = e.maxHp;
  e.armor = passiveV('armor'); e.reward = 0; e.base = x.base;
  e.r = x.r; e.color = eSkin(type).color; e.dist = 0;
  e.siegeCd = 0; e.burnT = 0; e.burnD = 0; e.slowT = 0; e.slowP = 0; e.coldT = 0; e.coldD = 0; e.frozen = 0; e.hitT = 0; e.blockedBy = null; e.wob = Math.random() * 6.28; e.drops = false;
  e.slowImmune = type === 'ghost'; e.sapper = type === 'sapper'; e.disarmCd = 0;
  pathPos(e.dist, e);
  return e;
}
function startMissionV4(snap) {
  G.v4 = true;
  G.supers = { orbital: 0, emp: 0, air: 0 };
  G.superCharges = 1 + (P.level >= 10 ? 1 : 0) + (P.perks.arsenal ? 1 : 0);
  G.superUsed = 0; G.aimSuper = null;
  G.arcs = []; G.boss = null; G.bossDefeated = false;
  G.atkSuperUsed = false; G.atkSuperT = 0;
  G.builtTypes = {}; G.onlyTeslaTraps = true; G.maxChain = 0; G.shatters = 0;
  G.time = 0; G.ult = 0; G.ultReady = false; G.ultFlash = 0;
  G.trapsDisarmed = 0; G.combo = 0; G.comboT = 0;
  G.studyBonus = 0;
  G.missedQueue = []; G.earlyCap454 = null;
  if (snap && snap.v4) {
    const v = snap.v4;
    G.superCharges = v.superCharges ?? G.superCharges; G.supers = v.supers || G.supers; G.atkSuperUsed = !!v.atkSuperUsed; G.ult = v.ult || 0;
    if (v.decayBuff452) G.decayBuff452 = Math.min(3, v.decayBuff452 | 0);
  }
  if (!G.atk && G.m.boss && bossDef().immune === 'fire') {
    const _hsMid = G.m.id, _hsDay = G.m.day;
    setTimeout(() => { if (G && G.m.id === _hsMid && !G.atk && G.state !== 'done') toast('Intel: Day ' + _hsDay + ' boss is heat-shielded (fire vents do 0 dmg)', '#ff9f43'); }, 400);
  }
  if (G.atk) aiPlaceV4();
  ensureAudioForMission();
}
function snapshotV4() { return G ? { superCharges: G.superCharges, supers: G.supers, atkSuperUsed: G.atkSuperUsed, ult: G.ult, decayBuff452: G.decayBuff452 || 0 } : null; }

// ---------- bosses ----------
function bossDef() { return (TH.bosses && TH.bosses[G.m.day]) || { name: 'Boss', mech: 'shield', shieldType: 'energy', immune: 'fire', immuneLabel: '', tele: 'Slam', cadence: 13 }; }
function spawnBoss() {
  const e = spawnEnemy('heavy', true, 0); if (!e) return null;
  const bd = bossDef(), d = G.m.day;
  e.boss = true; e.elite = true; e.type = 'boss'; e.baseType = 'heavy';
  const dm = veteran() ? 1.6 : hard() ? 1.45 : 1.1;
  e.maxHp = e.hp = (900 + 330 * d) * dm * (d === 12 ? 1.25 : 1);
  e.speed = 0.42 * (veteran() ? 1.15 : hard() ? 1.08 : 1);
  e.armor = (hard() ? 7 : 6) + d; e.atk = 30; e.base = 10; e.reward = 120 + 20 * d; e.drops = false;
  e.r = 0.62; e.color = eSkin('heavy').color;
  e.phase = 1; e.bossShield = 0; e.bossShieldMax = 0; e.cadence = bd.cadence; e.tele = 0; e.teleT = 0; e.saveCd = 0; e.enraged = false; e.summons = 0;
  e.phasePaid454 = { 2: false, 3: false }; e.hpMilestone454 = 10; e._immT = 0;
  e.mech = bd.mech; e.shieldType = bd.shieldType; e.immune = bd.immune;
  G.boss = e;
  toast('BOSS: ' + bd.name, '#ff5d7a'); sfx('roar'); G.shake = 0.4;
  return e;
}
function bossDamageFilter(e, dmg, dtype) {
  if (!e.boss) {
    if (e.shieldedByBoss && dtype !== 'tesla') dmg *= 0.5;
    return dmg;
  }
  if (dtype === e.immune) { const now = performance.now(); if (!e._immT || now - e._immT > 800) { e._immT = now; floatText(e.x, e.y - 0.6, 'IMMUNE', '#8f9dca'); } return 0; }
  if (e.bossShield > 0) {
    const brk = e.shieldType === 'energy' ? (dtype === 'tesla' || dtype === 'super') : (dtype === 'fire' || dtype === 'blast');
    if (brk) { e.bossShield -= dmg * 1.5; sparks(e.x, e.y, '#7cf4ff', 3); if (e.bossShield <= 0) { e.bossShield = 0; toast('Shield broken!', '#5dff9b'); ring(e.x, e.y, 1.6, '#5dff9b'); sfx('explode'); questEvent('shieldbreak'); } return dmg * 0.25; }
    return dmg * 0.08;
  }
  return dmg;
}
function updateBoss(dt) {
  const e = G.boss; if (!e || !e.active) { if (e && !e.active) G.boss = null; return; }
  const f = e.hp / e.maxHp;
  const np = f > 0.66 ? 1 : f > 0.33 ? 2 : 3;
  if (np !== e.phase) {
    e.phase = np;
    if (np === 2) {
      if (!e.phasePaid454) e.phasePaid454 = { 2: false, 3: false };
      if (!e.phasePaid454[2] && !G.atk) { e.phasePaid454[2] = true; G.coins += 25; addCharge(CHARGE_CAP * 0.25); floatText(e.x, e.y - 0.9, '+25c · +25% spin', '#ffd24a'); }
      if (e.mech === 'summon') { toast('Phase 2: summons incoming', '#ff9f43'); }
      else { e.bossShieldMax = e.bossShield = e.maxHp * 0.22; toast('Phase 2: SHIELD UP. Break it with ' + (e.shieldType === 'energy' ? 'Tesla / super weapons' : 'fire / splash / mines'), '#7cf4ff'); }
      sfx('roar');
    }
    if (np === 3) {
      if (!e.phasePaid454) e.phasePaid454 = { 2: false, 3: false };
      if (!e.phasePaid454[3] && !G.atk) { e.phasePaid454[3] = true; G.coins += 25; addCharge(CHARGE_CAP * 0.25); floatText(e.x, e.y - 0.9, '+25c · +25% spin', '#ffd24a'); }
      e.enraged = true; e.speed *= 1.45; toast('Phase 3: ENRAGED!', '#ff5d7a'); sfx('roar'); G.shake = 0.5; if (e.mech === 'finale') { e.bossShieldMax = e.bossShield = e.maxHp * 0.15; }
    }
  }
  // telegraphed attack on a visible cadence
  e.cadence -= dt;
  if (e.teleT > 0) {
    e.teleT -= dt;
    if (e.teleT <= 0) bossAttack(e);
  } else if (e.cadence <= 0) { e.cadence = bossDef().cadence * (e.enraged ? 0.75 : 1); e.teleT = 1.8; sfx('tele'); }
  if (e.saveCd > 0) e.saveCd -= dt;
}
function bossAttack(e) {
  const bd = bossDef();
  G.shake = Math.max(G.shake, 0.35); ring(e.x, e.y, 2.2, '#ff5d7a'); sfx('explode');
  if (e.mech === 'shield' || (e.mech === 'finale' && e.phase < 3)) {
    // slam: locks nearby towers briefly
    let n = 0;
    for (const t of G.towers) if (Math.hypot(t.x - e.x, t.y - e.y) < 2.6 && !TRAPS.includes(t.type)) { t.locked = Math.max(t.locked || 0, 2.5); n++; }
    toast(bd.tele + '! ' + n + ' defenses jammed', '#ff9f43');
  } else {
    // summon wave
    const n = 3 + Math.floor(G.m.day / 3) + (e.enraged ? 2 : 0);
    for (let i = 0; i < n; i++) { const m = spawnEnemy(i % 3 === 2 ? 'heavy' : i % 2 ? 'fast' : 'basic', false, Math.max(0, e.dist - 0.4 - i * 0.3)); if (m && e.mech === 'finale') m.shieldedByBoss = false; }
    e.summons += n;
    toast(bd.tele + '! ' + n + ' minions summoned', '#ff9f43');
  }
  if (e.mech === 'finale' && e.phase >= 2) { eachEnemy((m) => { if (!m.boss) { m.speed *= 1.0; m.slowT = 0; m.slowP = 0; } }); }
}

// ---------- new defenses ----------
function enemiesNear(x, y, r, out) {
  out.length = 0; const r2 = r * r;
  for (let i = 0; i < enemies.length; i++) { const e = enemies[i]; if (!e.active || e.y < -0.2) continue; const dx = e.x - x, dy = e.y - y; if (dx * dx + dy * dy <= r2) out.push(e); }
  return out;
}
const _near = [];
function updNewDef(t, dt) {
  if (t.disarmed > 0) { t.disarmed -= dt; return; }
  const u = V4_UNITS[t.type], i = t.tier;
  if (t.type === 'tesla') {
    if (t.locked > 0) { t.locked -= dt; return; }
    t.cd -= dt * rateMul(); if (t.cd > 0) return;
    const range = u.range[i] * rangeMul();
    const first = pickTarget(t, range); if (!first) { t.cd = 0; return; }
    t.cd = 1 / u.rate[i]; t.flash = 0.12;
    const hit = [first]; let cur = first;
    const chainR = 1.7;
    while (hit.length < u.chain[i]) {
      let best = null, bd = chainR * chainR;
      for (let k = 0; k < enemies.length; k++) { const e = enemies[k]; if (!e.active || hit.includes(e) || e.y < -0.2) continue; const dx = e.x - cur.x, dy = e.y - cur.y, d2 = dx * dx + dy * dy; if (d2 < bd) { bd = d2; best = e; } }
      if (!best) break; hit.push(best); cur = best;
    }
    let px = t.x, py = t.y;
    const base = u.dmg[i] * dmgMul();
    hit.forEach((e, n) => {
      let d = base * Math.pow(0.85, n);
      if (e.frozen > 0 || e.slowT > 0) d *= 1.3;   // chilled/frozen targets conduct better
      addArc(px, py, e.x, e.y); px = e.x; py = e.y;
      const rr = d20Attack(t, enemyArmor(e), e.x, e.y, e.boss);
      if (!rr.hit) { d20MissFx(e.x, e.y); return; }
      hurt(e, d * (rr.mul || 1), false, 'tesla'); d20Apply(e, rr);
      if (!e.active) return;
      if (e.active && u.stun[i] && Math.random() < u.stun[i]) tryStun(e, 0.7);
    });
    G.maxChain = Math.max(G.maxChain, hit.length);
    if (hit.length >= 5) questEvent('chain5');
    sfx('zap');
    return;
  }
  // traps on the path
  if (!t.armed) { t.cool -= dt; if (t.cool <= 0) { t.armed = true; ring(t.x, t.y, 0.5, uSkin(t.type).color); } return; }
  const list = enemiesNear(t.x, t.y, u.radius[i], _near);
  if (!list.length) return;
  t.armed = false; t.cool = u.cd[i]; t.flash = 0.2;
  questEvent('trap', t.type);
  if (t.type === 'freeze') {
    for (const e of list) {
      if (e.slowImmune) continue;
      const res = (e.boss || e.elite) ? 0.5 : 1;
      e.slowP = Math.max(e.slowP, u.slow[i] * res); e.slowT = Math.max(e.slowT, u.slowDur[i]);
      if (u.freeze[i]) { const ft = u.freeze[i] * (e.boss ? 0.35 : e.elite ? 0.6 : 1); e.frozen = Math.max(e.frozen, ft); e.frozenMark = 3; }
      else e.frozenMark = 2;
      sparks(e.x, e.y, '#c8f6ff', 3);
    }
    ring(t.x, t.y, u.radius[i] + 0.3, '#c8f6ff'); sfx('freeze');
  } else if (t.type === 'fire') {
    const burnList = list.slice();
    if (u.spread[i]) { for (const e of list) for (let k = 0; k < enemies.length; k++) { const o = enemies[k]; if (o.active && !burnList.includes(o) && Math.hypot(o.x - e.x, o.y - e.y) <= u.spread[i]) burnList.push(o); } }
    for (const e of burnList) {
      let dps = u.burn[i] * dmgMul();
      e.burnT = Math.max(e.burnT, u.dur[i]); e.burnD = Math.max(e.burnD, dps);
      if (e.frozenMark > 0 || e.frozen > 0) { // Shatter combo: frozen then burned
        const bonus = e.maxHp * (e.boss ? 0.015 : 0.08) + 12 * (i + 1);
        hurt(e, bonus, true, 'blast'); G.shatters++;
        if (e.active !== false) floatText(e.x, e.y - 0.4, 'SHATTER!', '#b9f3ff');
        e.frozenMark = 0; questEvent('shatter'); comboPop();
      }
      sparks(e.x, e.y, '#ff9f43', 4);
    }
    ring(t.x, t.y, u.radius[i] + 0.3, '#ff7a3d'); sfx('fire');
  } else if (t.type === 'mine') {
    for (const e of list) hurt(e, u.dmg[i] * dmgMul(), false, 'blast');
    ring(t.x, t.y, u.radius[i] + 0.4, '#ffd24a'); burst(t.x, t.y, '#ffd24a', 16, 3.5); G.shake = Math.max(G.shake, 0.18); sfx('explode');
  }
}
function tryStun(e, t) {
  if (e.boss && e.saveCd <= 0) { e.saveCd = 6; floatText(e.x, e.y - 0.7, 'Stunned? Resisted!', '#c084fc'); return; }
  e.stun = Math.max(e.stun, t * (e.boss ? 0.4 : 1));
}
function comboPop() { G.combo++; G.comboT = 4; if (G.combo === 3) { toast('Eureka! Shatter streak x3', '#b9f3ff'); G.combo = 0; } }

// lightning arcs (pooled list, short lived)
function addArc(x1, y1, x2, y2) { if (G.arcs.length > 40) G.arcs.shift(); G.arcs.push({ x1, y1, x2, y2, life: 0.16, seed: Math.random() * 100 }); }

// ---------- super weapons ----------
function armSuper(k) {
  if (!G || G.atk) return;
  const un = unlockInfo(k); if (!un.ok) { toast(superName(k) + ' unlocks at ' + un.text, '#ff5d7a'); return; }
  if (G.superCharges <= 0) { toast('No super weapon charges left this mission', '#ff5d7a'); return; }
  if (G.supers[k] > 0) { toast(superName(k) + ' recharging', '#ff5d7a'); return; }
  if (k === 'emp') { fireSuper('emp', 4.5, 6); return; }
  G.aimSuper = G.aimSuper === k ? null : k;
  toast(G.aimSuper ? 'Tap the board to aim ' + superName(k) : 'Cancelled', '#ffd24a');
  G.dirtyUi = true;
}
function fireSuper(k, x, y) {
  G.superCharges--; G.superUsed++; G.supers[k] = 20; G.aimSuper = null;
  questEvent('super', k);
  if (k === 'orbital') {
    ring(x, y, SUPER.orbital.r, '#ffffff'); burst(x, y, '#ffd24a', 40, 5); G.shake = 0.6; G.flashW = 0.25;
    for (let i = 0; i < enemies.length; i++) { const e = enemies[i]; if (e.active && Math.hypot(e.x - x, e.y - y) <= SUPER.orbital.r) hurt(e, SUPER.orbital.dmg * (e.boss ? 0.8 : 1), true, 'super'); }
    sfx('explode');
  } else if (k === 'emp') {
    eachEnemy((e) => { e.stun = Math.max(e.stun, e.boss ? SUPER.emp.bossStun : SUPER.emp.stun); if (e.boss && e.bossShield > 0 && e.shieldType === 'energy') { e.bossShield = 0; toast('EMP broke the shield!', '#5dff9b'); } burst(e.x, e.y, '#7cf4ff', 3, 2); });
    G.empFlash = 0.5; sfx('zap');
  } else if (k === 'air') {
    G.airLine = { y, life: 0.6 };
    for (let i = 0; i < enemies.length; i++) { const e = enemies[i]; if (e.active && Math.abs(e.y - y) <= SUPER.air.w) { hurt(e, SUPER.air.dmg, true, 'super'); burst(e.x, e.y, '#ff9f43', 6, 3); } }
    for (let xx = 0.5; xx < COLS; xx += 1.2) burst(xx, y, '#ffb35c', 4, 2);
    G.shake = 0.45; sfx('explode');
  }
  G.dirtyUi = true;
}

// ---------- ultimate ----------
function addUlt(n) { if (!G || G.atk || (P.level < UNLOCK_LVL.ult && !testOn()) || G.ultUsed) return; G.ult = Math.min(100, G.ult + n); if (G.ult >= 100 && !G.ultReady) { G.ultReady = true; toast('ULTIMATE READY', '#ffd24a'); sfx('ultready'); } G.dirtyUi = true; }
function fireUlt() {
  if (!G || !G.ultReady || G.ultUsed) return;
  G.ultUsed = true; G.ultReady = false; G.ult = 0; G.ultFlash = 1.2;
  const h = heroOf(); const mul = h ? heroScale(h.id) : 1;
  eachEnemy((e) => { hurt(e, (e.boss ? e.maxHp * 0.18 : 400) * mul, true, 'super'); if (e.active) { e.stun = Math.max(e.stun, e.boss ? 1.5 : 4); } });
  G.od = Math.max(G.od, 8); G.odTotal = Math.max(G.odTotal, G.od); G.odMul = Math.max(G.odMul, 1.5);
  G.shake = 0.8; sfx('ultimate'); vib(120);
  toast((h ? h.name.toUpperCase() + ': ' : '') + 'OVERLOAD UNLEASHED', '#ffd24a');
  G.dirtyUi = true;
}

// ---------- attacker side: AI traps/tesla + counters ----------
function aiPlaceV4() {
  const day = G.day;
  const path = [];
  for (let r = 1; r < ROWS - 1; r++) for (let c = 0; c < COLS; c++) if (tileKind(c, r) === 'path' && !G.occ.has(c + ',' + r)) path.push([c, r]);
  const rnd = mulberry(day * 31 + 7);
  path.sort(() => rnd() - 0.5);
  const traps = day >= 3 ? ['mine'] : [];
  if (day >= 5) traps.push('freeze');
  if (day >= 7) traps.push('fire');
  if (day >= 10) traps.push('mine');
  for (const ty of traps) { const s = path.pop(); if (!s) break; const t = placeTower(ty, s[0], s[1], true); t.ai = true; if (day >= 9) t.tier = 1; if (day >= 12) t.tier = 2; }
  if (day >= 4) {
    const open = [];
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (tileKind(c, r) === 'open' && !G.occ.has(c + ',' + r)) open.push([c, r]);
    open.sort(() => rnd() - 0.5);
    const s = open[0]; if (s) { const t = placeTower('tesla', s[0], s[1], true); t.ai = true; if (day >= 8) t.tier = 1; }
  }
}
function updateAtkCounters(dt) {
  for (let i = 0; i < enemies.length; i++) {
    const e = enemies[i]; if (!e.active) continue;
    if (e.slowImmune) { e.slowT = 0; e.slowP = 0; e.frozen = 0; }
    if (e.sapper) {
      e.disarmCd -= dt;
      if (e.disarmCd <= 0) for (const t of G.towers) if (TRAPS.includes(t.type) && !(t.disarmed > 0) && Math.hypot(t.x - e.x, t.y - e.y) < 0.7) {
        t.disarmed = 9; e.disarmCd = 3; G.trapsDisarmed++; floatText(t.x, t.y - 0.3, 'DISARMED', '#ffb35c'); sfx('click'); questEvent('disarm'); break;
      }
    }
  }
  if (G.atkSuperT > 0) G.atkSuperT -= dt;
}
function fireAtkSuper() {
  if (!G || !G.atk || G.atkSuperUsed) return;
  G.atkSuperUsed = true; G.atkSuperT = 6;
  for (const t of G.towers) { t.locked = Math.max(t.locked || 0, 4); if (TRAPS.includes(t.type)) t.disarmed = Math.max(t.disarmed || 0, 6); }
  eachEnemy((e) => { e.speed *= 1; e.haste = 6; });
  G.ultFlash = 0.6; sfx('roar'); G.shake = 0.4;
  toast((TH.atkSuper || 'Surge') + '! Defenses jammed for 4 s', '#ffb3c7');
  G.dirtyUi = true;
}

// ---------- per-step update ----------
function updateV4(dt) {
  G.time += dt; updateFlyUps(dt);
  for (const k in G.supers) if (G.supers[k] > 0) G.supers[k] -= dt;
  for (const t of G.towers) if (NEW_DEF.includes(t.type)) { if (t.locked > 0) { t.locked -= dt; continue; } if (t.destroyed) continue; updNewDef(t, dt); }
  for (let i = 0; i < enemies.length; i++) {
    const e = enemies[i]; if (!e.active) continue;
    if (e.frozenMark > 0) e.frozenMark -= dt;
    if (e.haste > 0) { e.haste -= dt; }
  }
  if (G.comboT > 0) { G.comboT -= dt; if (G.comboT <= 0) G.combo = 0; }
  if (G.boss) updateBoss(dt);
  if (G.atk) updateAtkCounters(dt);
  for (let i = G.arcs.length - 1; i >= 0; i--) { G.arcs[i].life -= dt; if (G.arcs[i].life <= 0) G.arcs.splice(i, 1); }
  if (G.ultFlash > 0) G.ultFlash -= dt;
  if (G.flashW > 0) G.flashW -= dt;
  if (G.empFlash > 0) G.empFlash -= dt;
  if (G.airLine) { G.airLine.life -= dt; if (G.airLine.life <= 0) G.airLine = null; }
  updateFx(dt);
}
function onKillV4(e) {
  if (!G.atk) { addUlt(e.boss ? 40 : e.elite ? 8 : 1.6); questEvent('kill', e); }
  if (e.boss) { G.bossDefeated = true; G.shake = 0.8; sfx('roar'); ring(e.x, e.y, 3, '#ffd24a'); questEvent('boss'); }
  sfx(e.boss ? 'explode' : 'death');
}

// ============================================================ v4: graphics (fx, backgrounds, animation), quality
const FXQ = { high: true, autoLow: false, slowT: 0 };
function applyQuality() { FXQ.high = P.settings.gfx !== 'low' && !FXQ.autoLow; }
const fxPool = pool(160, () => ({ active: false }));
function fxAlloc() { if (!FXQ.high) return null; return alloc(fxPool); }
function deathBurst(e) {
  const n = e.boss ? 26 : e.elite ? 14 : 7;
  for (let i = 0; i < n; i++) {
    const p = fxAlloc(); if (!p) return;
    const a = Math.random() * 6.283, v = (0.8 + Math.random() * 1.6) * (e.boss ? 2.2 : 1);
    p.active = true; p.k = 'd'; p.x = e.x; p.y = e.y; p.vx = Math.cos(a) * v; p.vy = Math.sin(a) * v - 0.6; p.life = p.max = 0.45 + Math.random() * 0.35;
    p.size = (0.05 + Math.random() * 0.08) * (e.boss ? 2 : 1); p.color = e.color; p.rot = Math.random() * 6; p.vr = (Math.random() - 0.5) * 10;
  }
  const r = fxAlloc(); if (r) { r.active = true; r.k = 'r'; r.x = e.x; r.y = e.y; r.size = e.boss ? 2.2 : 0.6; r.life = r.max = 0.35; r.color = e.color; }
}
function sparkLine(x1, y1, x2, y2, color) {
  if (Math.random() > 0.5) return;
  const p = fxAlloc(); if (!p) return;
  p.active = true; p.k = 's'; p.x = x2; p.y = y2; p.vx = x1; p.vy = y1; p.life = p.max = 0.08; p.color = color;
}
function updateFx(dt) {
  for (let i = 0; i < fxPool.length; i++) {
    const p = fxPool[i]; if (!p.active) continue;
    p.life -= dt; if (p.life <= 0) { p.active = false; continue; }
    if (p.k === 'd') { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 3 * dt; p.rot += p.vr * dt; }
  }
}
// ambient background animation drawn over the baked background
function drawAmbient() {
  const T = tile, t = G.t;
  if (TH.bg === 'night') {
    // drifting fog bands + flickering windows
    ctx.fillStyle = 'rgba(170,200,170,.05)';
    for (let i = 0; i < (FXQ.high ? 3 : 1); i++) { const y = ((t * 6 + i * boardH / 3) % (boardH + 80)) - 40; ctx.fillRect(0, y, boardW, 34 + i * 8); }
    if (FXQ.high && bgWindows) for (let i = 0; i < bgWindows.length; i++) { const w = bgWindows[i]; const on = Math.sin(t * w.f + w.p) > 0.2; if (on) { ctx.fillStyle = 'rgba(255,214,120,' + (0.35 + 0.25 * Math.sin(t * 7 + w.p)) + ')'; ctx.fillRect(w.x, w.y, w.s, w.s); } }
  } else {
    // circuit data pulses
    if (FXQ.high && bgTraces) {
      ctx.fillStyle = 'rgba(52,209,255,.75)';
      for (let i = 0; i < bgTraces.length; i++) { const tr = bgTraces[i]; const f = (t * tr.v + tr.p) % 1; const x = tr.x1 + (tr.x2 - tr.x1) * f, y = tr.y1 + (tr.y2 - tr.y1) * f; ctx.fillRect(x - 2, y - 2, 4, 4); }
    }
  }
  // path flow, themed
  const L = G.path.len, n = 9, ps = Math.max(2, T * 0.07);
  ctx.fillStyle = TH.bg === 'night' ? 'rgba(190,255,110,.35)' : 'rgba(52,209,255,.45)';
  for (let i = 0; i < n; i++) { const d = (t * 1.4 + i * L / n) % L; pathPos(d, tmpPt); ctx.fillRect(tmpPt.x * T - ps / 2, tmpPt.y * T - ps / 2, ps, ps); }
}
let bgWindows = null, bgTraces = null;
function decorateBg(b) {
  const T = tile, rnd = mulberry(TH.id === 'zo' ? 99 : 42);
  bgWindows = []; bgTraces = [];
  if (TH.bg === 'night') {
    // dark town: building silhouettes on open tiles, moon, vignette
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const k = tileKind(c, r); if (k !== 'open') continue;
      const x = c * T, y = r * T;
      b.fillStyle = 'rgba(6,10,6,.55)';
      const h = T * (0.35 + rnd() * 0.4), w = T * (0.5 + rnd() * 0.35), bx = x + (T - w) / 2, by = y + T - 3 - h;
      b.fillRect(bx, by, w, h);
      if (rnd() < 0.5) { b.beginPath(); b.moveTo(bx - 2, by); b.lineTo(bx + w / 2, by - T * 0.18); b.lineTo(bx + w + 2, by); b.closePath(); b.fill(); }
      const cols = 2, rows = Math.max(1, Math.floor(h / (T * 0.2)));
      for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) if (rnd() < 0.55) bgWindows.push({ x: bx + w * (0.22 + i * 0.4), y: by + T * 0.08 + j * T * 0.2, s: Math.max(2, T * 0.08), f: 0.6 + rnd() * 2.5, p: rnd() * 6 });
    }
    // moon
    b.fillStyle = 'rgba(230,240,210,.16)'; b.beginPath(); b.arc(boardW - T * 1.1, T * 0.9, T * 0.55, 0, 7); b.fill();
    const vg = b.createRadialGradient(boardW / 2, boardH / 2, boardH * 0.3, boardW / 2, boardH / 2, boardH * 0.75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.45)');
    b.fillStyle = vg; b.fillRect(0, 0, boardW, boardH);
  } else {
    // circuit grid traces across open tiles
    b.strokeStyle = 'rgba(52,209,255,.16)'; b.lineWidth = 1.5;
    for (let i = 0; i < 26; i++) {
      const c = Math.floor(rnd() * COLS), r = Math.floor(rnd() * ROWS);
      if (tileKind(c, r) !== 'open') continue;
      const x1 = c * T + T * 0.15, y1 = r * T + T * (0.2 + rnd() * 0.6);
      const horiz = rnd() < 0.5;
      const len = T * (1 + Math.floor(rnd() * 3));
      const x2 = horiz ? Math.min(boardW - 2, x1 + len) : x1, y2 = horiz ? y1 : Math.min(boardH - 2, y1 + len);
      b.beginPath(); b.moveTo(x1, y1); if (horiz) { b.lineTo((x1 + x2) / 2, y1); b.lineTo((x1 + x2) / 2, y1 + T * 0.25); b.lineTo(x2, y1 + T * 0.25); } else { b.lineTo(x1, (y1 + y2) / 2); b.lineTo(x1 + T * 0.25, (y1 + y2) / 2); b.lineTo(x1 + T * 0.25, y2); } b.stroke();
      b.fillStyle = 'rgba(52,209,255,.25)'; b.beginPath(); b.arc(x2 + (horiz ? 0 : T * 0.25), y2 + (horiz ? T * 0.25 : 0), 2.5, 0, 7); b.fill();
      bgTraces.push({ x1, y1, x2: horiz ? x2 : x1 + T * 0.25, y2: horiz ? y1 + T * 0.25 : y2, v: 0.25 + rnd() * 0.5, p: rnd() });
    }
  }
}
// draw new defense sprites
function drawNewDef(x, s, type, tier, skin) {
  const u = skin || uSkin(type), c = s / 2;
  if (type === 'tesla') {
    rr(x, s * 0.08, s * 0.08, s * 0.84, s * 0.84, s * 0.2); x.fillStyle = '#17224d'; x.fill(); x.lineWidth = 1.5 + tier * 0.7; x.strokeStyle = u.color; x.globalAlpha = 0.6; x.stroke(); x.globalAlpha = 1;
    x.fillStyle = '#3a446e'; x.fillRect(c - s * 0.06, c - s * 0.1, s * 0.12, s * 0.42);
    for (let i = 0; i < 3; i++) { x.strokeStyle = '#8f9dca'; x.lineWidth = 2; x.beginPath(); x.ellipse(c, c - s * 0.12 + i * s * 0.09, s * 0.2, s * 0.05, 0, 0, 7); x.stroke(); }
    x.fillStyle = u.color; x.shadowColor = u.color; x.shadowBlur = s * 0.3; x.beginPath(); x.arc(c, c - s * 0.2, s * 0.13, 0, 7); x.fill(); x.shadowBlur = 0;
  } else {
    // trap plate on the path
    x.fillStyle = 'rgba(0,0,0,.35)'; x.beginPath(); x.ellipse(c, c, s * 0.42, s * 0.3, 0, 0, 7); x.fill();
    x.strokeStyle = u.color; x.lineWidth = 2 + tier * 0.6; x.beginPath(); x.ellipse(c, c, s * 0.38, s * 0.26, 0, 0, 7); x.stroke();
    x.fillStyle = u.color;
    if (type === 'freeze') { x.lineWidth = 2; for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; x.beginPath(); x.moveTo(c - Math.cos(a) * s * 0.2, c - Math.sin(a) * s * 0.14); x.lineTo(c + Math.cos(a) * s * 0.2, c + Math.sin(a) * s * 0.14); x.stroke(); } }
    else if (type === 'fire') { x.beginPath(); x.moveTo(c, c - s * 0.24); x.quadraticCurveTo(c + s * 0.18, c, c, c + s * 0.14); x.quadraticCurveTo(c - s * 0.18, c, c, c - s * 0.24); x.fill(); x.fillStyle = '#ffe28a'; x.beginPath(); x.arc(c, c + s * 0.02, s * 0.06, 0, 7); x.fill(); }
    else { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j += 2) { x.beginPath(); x.moveTo(c + i * s * 0.14 - s * 0.04, c + j * s * 0.06 + s * 0.05); x.lineTo(c + i * s * 0.14, c + j * s * 0.06 - s * 0.07); x.lineTo(c + i * s * 0.14 + s * 0.04, c + j * s * 0.06 + s * 0.05); x.fill(); } }
  }
  x.fillStyle = '#fff';
  for (let i = 0; i <= tier; i++) { x.beginPath(); x.arc(c + (i - tier / 2) * s * 0.13, s * 0.88, s * 0.035, 0, Math.PI * 2); x.fill(); }
}
function drawExtraEnemy(x, s, e, white) {
  const c = s / 2, R = (s - 6) / 2, col = white ? '#fff' : e.color;
  x.fillStyle = col;
  if (e.type === 'ghost') {
    x.globalAlpha = white ? 1 : 0.8; x.beginPath(); x.arc(c, c - R * 0.1, R * 0.8, Math.PI, 0); x.lineTo(c + R * 0.8, c + R * 0.8);
    for (let i = 0; i < 4; i++) x.lineTo(c + R * 0.8 - (i + 0.5) * R * 0.4, c + R * (i % 2 ? 0.8 : 0.5));
    x.lineTo(c - R * 0.8, c + R * 0.8); x.closePath(); x.fill(); x.globalAlpha = 1;
    if (!white) { x.fillStyle = '#1a1030'; x.beginPath(); x.arc(c - R * 0.3, c - R * 0.1, R * 0.14, 0, 7); x.arc(c + R * 0.3, c - R * 0.1, R * 0.14, 0, 7); x.fill(); }
  } else if (e.type === 'sapper') {
    poly(x, c, c, R * 0.9, 6, 0); x.fill();
    if (!white) { x.strokeStyle = '#2a1606'; x.lineWidth = 2; x.beginPath(); x.moveTo(c - R * 0.4, c + R * 0.4); x.lineTo(c + R * 0.4, c - R * 0.4); x.stroke(); x.fillStyle = '#ff5d7a'; x.beginPath(); x.arc(c + R * 0.45, c - R * 0.45, R * 0.16, 0, 7); x.fill(); }
  } else { // boss
    x.fillStyle = white ? '#fff' : '#1a0d12'; x.beginPath(); x.arc(c, c, R, 0, 7); x.fill();
    x.lineWidth = 3; x.strokeStyle = col; x.stroke();
    x.fillStyle = col; rr(x, c - R * 0.7, c - R * 0.45, R * 1.4, R * 1.1, R * 0.3); x.fill();
    if (!white) { x.fillStyle = '#ffef6a'; x.beginPath(); x.arc(c - R * 0.3, c - R * 0.1, R * 0.14, 0, 7); x.arc(c + R * 0.3, c - R * 0.1, R * 0.14, 0, 7); x.fill();
      x.fillStyle = col; for (let i = -1; i <= 1; i++) { x.beginPath(); x.moveTo(c + i * R * 0.4 - R * 0.12, c - R * 0.45); x.lineTo(c + i * R * 0.4, c - R * 0.95); x.lineTo(c + i * R * 0.4 + R * 0.12, c - R * 0.45); x.fill(); } }
  }
  if (e.elite && !e.boss && !white) { x.lineWidth = 2; x.strokeStyle = '#ffd24a'; x.beginPath(); x.arc(c, c, R + 1, 0, 7); x.stroke(); }
}
function drawV4Overlay() {
  const T = tile;
  // lightning arcs (additive)
  if (G.arcs.length) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const a of G.arcs) {
      const al = a.life / 0.16;
      ctx.strokeStyle = 'rgba(150,240,255,' + al + ')'; ctx.lineWidth = FXQ.high ? 3 : 2; ctx.beginPath();
      const segs = 5; ctx.moveTo(a.x1 * T, a.y1 * T);
      for (let i = 1; i < segs; i++) { const f = i / segs; const jx = Math.sin(a.seed + i * 7.3) * 0.18, jy = Math.cos(a.seed + i * 5.1) * 0.18; ctx.lineTo((a.x1 + (a.x2 - a.x1) * f + jx) * T, (a.y1 + (a.y2 - a.y1) * f + jy) * T); }
      ctx.lineTo(a.x2 * T, a.y2 * T); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,' + al * 0.8 + ')'; ctx.lineWidth = 1; ctx.stroke();
    }
    ctx.restore();
  }
  // fx pool
  for (let i = 0; i < fxPool.length; i++) {
    const p = fxPool[i]; if (!p.active) continue;
    const a = p.life / p.max; ctx.globalAlpha = a;
    if (p.k === 'd') { ctx.save(); ctx.translate(p.x * T, p.y * T); ctx.rotate(p.rot); ctx.fillStyle = p.color; const z = p.size * T; ctx.fillRect(-z / 2, -z / 2, z, z * 0.7); ctx.restore(); }
    else if (p.k === 'r') { ctx.strokeStyle = p.color; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(p.x * T, p.y * T, p.size * T * (1.4 - a * 0.6), 0, 7); ctx.stroke(); }
    else { ctx.strokeStyle = p.color; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(p.vx * T, p.vy * T); ctx.lineTo(p.x * T, p.y * T); ctx.stroke(); }
  }
  ctx.globalAlpha = 1;
  // super weapon effects
  if (G.airLine) { ctx.fillStyle = 'rgba(255,160,70,' + (G.airLine.life / 0.6) * 0.6 + ')'; ctx.fillRect(0, (G.airLine.y - SUPER.air.w) * T, boardW, SUPER.air.w * 2 * T); }
  if (G.empFlash > 0) { ctx.strokeStyle = 'rgba(124,244,255,' + G.empFlash * 1.6 + ')'; ctx.lineWidth = 4; const rr2 = (0.5 - G.empFlash) * boardH * 2.2; ctx.beginPath(); ctx.arc(boardW / 2, boardH / 2, Math.max(1, rr2), 0, 7); ctx.stroke(); }
  if (G.flashW > 0) { ctx.fillStyle = 'rgba(255,255,255,' + G.flashW * 2.5 + ')'; ctx.fillRect(0, 0, boardW, boardH); }
  if (G.ultFlash > 0) { const f = G.ultFlash / 1.2; ctx.fillStyle = 'rgba(255,230,140,' + f * 0.55 + ')'; ctx.fillRect(0, 0, boardW, boardH);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(255,255,255,' + f + ')'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(boardW / 2, boardH / 2, (1.2 - G.ultFlash) * boardH * 1.3, 0, 7); ctx.stroke(); ctx.restore(); }
  // aim indicator
  if (G.aimSuper) { ctx.fillStyle = 'rgba(255,210,74,.9)'; ctx.font = 'bold ' + Math.round(T * 0.34) + 'px system-ui'; ctx.textAlign = 'center'; ctx.fillText('Tap to aim ' + superName(G.aimSuper), boardW / 2, boardH - T * 0.3); }
  // boss bar + telegraph
  const b = G.boss;
  if (b && b.active) {
    const w = boardW - 24, x = 12, y = 8;
    ctx.fillStyle = 'rgba(0,0,0,.65)'; rr(ctx, x - 2, y - 2, w + 4, 16, 6); ctx.fill();
    ctx.fillStyle = b.enraged ? '#ff5d7a' : '#d63b5a'; ctx.fillRect(x, y, w * Math.max(0, b.hp / b.maxHp), 12);
    if (b.bossShield > 0) { ctx.fillStyle = 'rgba(124,244,255,.85)'; ctx.fillRect(x, y + 12, w * Math.max(0, b.bossShield / b.bossShieldMax), 3); }
    ctx.fillStyle = '#fff'; ctx.font = 'bold 10px system-ui'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    const bd = bossDef();
    const nameTxt = bd.name + '  P' + b.phase + (b.bossShield > 0 ? '  SHIELD' : '') + (b.enraged ? '  ENRAGED' : '');
    const teleTxt = b.teleT > 0 ? bd.tele + ' in ' + b.teleT.toFixed(1) + 's' : 'next ' + bd.tele + ' ' + Math.ceil(b.cadence) + 's';
    // v4.3.1: if the name and the telegraph text would overlap, drop the telegraph onto its own line under the bar
    const split = ctx.measureText(nameTxt).width + ctx.measureText(teleTxt).width + 16 > w;
    ctx.fillText(nameTxt, x + 4, y + 6);
    ctx.textAlign = 'right';
    if (split) {
      const tw = ctx.measureText(teleTxt).width + 10;
      ctx.fillStyle = 'rgba(0,0,0,.65)'; rr(ctx, x + w - tw, y + 16, tw, 13, 4); ctx.fill();
    }
    ctx.fillStyle = '#ffd24a';
    ctx.fillText(teleTxt, x + w - 4, split ? y + 22.5 : y + 6);
    if (b.teleT > 0) { const prog = 1 - b.teleT / 1.8; ctx.save(); ctx.fillStyle = 'rgba(255,70,90,' + (0.10 + 0.18 * prog) + ')'; ctx.beginPath(); ctx.arc(b.x * T, b.y * T, T * 2.6, 0, 7); ctx.fill(); ctx.setLineDash([T * 0.25, T * 0.18]); ctx.strokeStyle = 'rgba(255,120,130,0.9)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(b.x * T, b.y * T, T * 2.6, 0, 7); ctx.stroke(); ctx.restore(); }
    if (b.teleT > 0) { ctx.strokeStyle = 'rgba(255,93,122,' + (0.4 + 0.4 * Math.sin(G.t * 18)) + ')'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(b.x * T, b.y * T, T * (1.2 + (1.8 - b.teleT) * 0.6), 0, 7); ctx.stroke(); }
    if (b.bossShield > 0) { ctx.strokeStyle = 'rgba(124,244,255,.8)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(b.x * T, b.y * T, b.r * T + 6, 0, 7); ctx.stroke(); }
    // v4.5.4: top-board banner lane for immunity label & telegraph alert (clamped, never covers towers)
    let laneY = 42;
    const il = bd.immuneLabel || '';
    if (il) {
      ctx.save();
      let ifs = Math.max(9, Math.round(T * 0.24));
      ctx.font = 'bold ' + ifs + 'px system-ui';
      let iw = ctx.measureText(il).width;
      if (iw > boardW - 24) { ifs = Math.max(8, Math.floor(ifs * (boardW - 24) / iw)); ctx.font = 'bold ' + ifs + 'px system-ui'; iw = ctx.measureText(il).width; }
      const bw = Math.min(boardW - 16, iw + 14);
      ctx.fillStyle = 'rgba(8,12,28,.76)'; rr(ctx, (boardW - bw) / 2, laneY, bw, 15, 5); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(il, boardW / 2, laneY + 7.5);
      ctx.restore();
      laneY += 18;
    }
    if (b.teleT > 0) {
      ctx.save();
      const atxt = '! ' + bd.tele + ' !';
      let afs = Math.max(10, Math.round(T * 0.3));
      ctx.font = 'bold ' + afs + 'px system-ui';
      let aw = ctx.measureText(atxt).width;
      if (aw > boardW - 24) { afs = Math.max(9, Math.floor(afs * (boardW - 24) / aw)); ctx.font = 'bold ' + afs + 'px system-ui'; aw = ctx.measureText(atxt).width; }
      const bw = Math.min(boardW - 16, aw + 18);
      ctx.fillStyle = 'rgba(60,10,24,.88)'; rr(ctx, (boardW - bw) / 2, laneY, bw, 18, 6); ctx.fill();
      ctx.strokeStyle = '#ff5d7a'; ctx.lineWidth = 1.5; rr(ctx, (boardW - bw) / 2, laneY, bw, 18, 6); ctx.stroke();
      ctx.fillStyle = '#ff859b'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(atxt, boardW / 2, laneY + 9);
      ctx.restore();
    }
  }
}

// ============================================================ v4: audio (WebAudio synth, no assets)
let masterG = null, musicG = null, sfxG = null, noiseBuf = null, musicTimer = 0, musicStep = 0, musicNext = 0, musicTheme = null;
function audioVol() {
  if (!masterG) return;
  const m = P.settings.mute ? 0 : (P.settings.volMaster ?? 80) / 100;
  masterG.gain.setTargetAtTime(m, ac.currentTime, 0.02);
  musicG.gain.setTargetAtTime((P.settings.volMusic ?? 45) / 100 * 0.5, ac.currentTime, 0.02);
  sfxG.gain.setTargetAtTime((P.settings.volSfx ?? 80) / 100, ac.currentTime, 0.02);
}
unlockAudio = function () {
  if (!ac) {
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ac = null; return; }
    masterG = ac.createGain(); masterG.connect(ac.destination);
    musicG = ac.createGain(); musicG.connect(masterG);
    sfxG = ac.createGain(); sfxG.connect(masterG);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 1, ac.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    audioVol();
  }
  if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
  startMusic();
};
document.addEventListener('pointerdown', () => unlockAudio(), { passive: true });
function tone(f, d, type, vol, slide, delay, dest) {
  const now = ac.currentTime + (delay || 0);
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type || 'sine'; o.frequency.setValueAtTime(f, now);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, slide), now + d);
  g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(vol || 0.12, now + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, now + d);
  o.connect(g).connect(dest || sfxG); o.start(now); o.stop(now + d + 0.03);
}
function noise(d, vol, freq, type, delay, slide) {
  const now = ac.currentTime + (delay || 0);
  const src = ac.createBufferSource(); src.buffer = noiseBuf;
  const flt = ac.createBiquadFilter(); flt.type = type || 'lowpass'; flt.frequency.setValueAtTime(freq || 1200, now);
  if (slide) flt.frequency.exponentialRampToValueAtTime(slide, now + d);
  const g = ac.createGain(); g.gain.setValueAtTime(vol || 0.2, now); g.gain.exponentialRampToValueAtTime(0.0001, now + d);
  src.connect(flt).connect(g).connect(sfxG); src.start(now); src.stop(now + d + 0.02);
}
const SFX4 = {
  place: () => tone(520, 0.06, 'triangle', 0.12), upgrade: () => { tone(760, 0.09, 'triangle', 0.12); tone(1140, 0.09, 'triangle', 0.08, null, 0.05); },
  kill: () => tone(300, 0.04, 'square', 0.04), death: () => { tone(260, 0.09, 'square', 0.05, 90); },
  breach: () => tone(120, 0.2, 'sawtooth', 0.12), wave: () => tone(440, 0.12, 'sine', 0.1), clear: () => { tone(660, 0.15, 'sine', 0.1); tone(880, 0.15, 'sine', 0.08, null, 0.1); },
  od: () => tone(880, 0.25, 'sawtooth', 0.1, 1400), tank: () => { noise(0.15, 0.2, 600); tone(180, 0.12, 'square', 0.08); },
  right: () => { tone(880, 0.1, 'sine', 0.1); tone(1320, 0.16, 'sine', 0.1, null, 0.09); }, wrong: () => tone(220, 0.18, 'triangle', 0.1, 160),
  level: () => { [660, 880, 1100, 1320].forEach((f, i) => tone(f, 0.14, 'triangle', 0.1, null, i * 0.07)); },
  win: () => { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, 'sine', 0.1, null, i * 0.1)); }, lose: () => tone(200, 0.4, 'triangle', 0.1, 100),
  shot: () => tone(900, 0.04, 'square', 0.035, 500), zap: () => { noise(0.12, 0.12, 3000, 'highpass'); tone(1400, 0.1, 'sawtooth', 0.06, 300); },
  freeze: () => { noise(0.35, 0.12, 5000, 'highpass'); tone(1800, 0.3, 'sine', 0.05, 2600); }, fire: () => { noise(0.4, 0.18, 900, 'bandpass', 0, 300); },
  explode: () => { noise(0.45, 0.35, 1800, 'lowpass', 0, 120); tone(90, 0.35, 'sine', 0.2, 40); },
  roar: () => { tone(110, 0.9, 'sawtooth', 0.18, 55); noise(0.8, 0.15, 500, 'lowpass'); tone(160, 0.7, 'square', 0.06, 70, 0.1); },
  tele: () => { tone(600, 0.12, 'square', 0.06); tone(600, 0.12, 'square', 0.06, null, 0.2); },
  click: () => tone(700, 0.035, 'triangle', 0.07), coin: () => { tone(1200, 0.06, 'square', 0.05); tone(1600, 0.08, 'square', 0.05, null, 0.05); },
  reward: () => { [784, 988, 1175].forEach((f, i) => tone(f, 0.18, 'sine', 0.09, null, i * 0.08)); },
  ultready: () => { tone(440, 0.3, 'sawtooth', 0.08, 880); },
  ultimate: () => { tone(110, 1.4, 'sawtooth', 0.14, 880); tone(165, 1.4, 'square', 0.06, 1320); noise(1.2, 0.12, 400, 'bandpass', 0, 6000); setTimeout(() => { if (ac) { noise(0.6, 0.3, 1500, 'lowpass', 0, 100); tone(80, 0.6, 'sine', 0.25, 30); } }, 1300); },
  card_common: () => { tone(520, 0.12, 'triangle', 0.1); },
  card_rare: () => { tone(620, 0.12, 'triangle', 0.1); tone(930, 0.2, 'triangle', 0.1, null, 0.1); },
  card_epic: () => { [620, 780, 930, 1240].forEach((f, i) => tone(f, 0.2, 'triangle', 0.1, null, i * 0.08)); },
  card_legendary: () => { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.3, 'sawtooth', 0.07, null, i * 0.09)); noise(0.6, 0.06, 6000, 'highpass', 0.3); },
};
sfx = function (k) {
  if (!ac || P.settings.mute) return;
  const now = ac.currentTime; const gap = (k === 'shot' || k === 'death' || k === 'kill') ? 0.07 : 0.04;
  if (lastSfx[k] && now - lastSfx[k] < gap) return; lastSfx[k] = now;
  const f = SFX4[k]; if (f) { try { f(); } catch (e) { /* ignore */ } }
};
// light procedural music: a lookahead scheduler on a 16th-note grid, 2 bars, per theme
const MUSIC = {
  zo: { bpm: 84, bass: [45, 45, 48, 43], lead: [69, 0, 72, 71, 0, 69, 67, 0, 65, 0, 67, 69, 0, 64, 0, 0], wave: 'triangle', bassWave: 'sawtooth' },
  nd: { bpm: 104, bass: [40, 40, 43, 47], lead: [64, 67, 71, 74, 71, 67, 64, 62, 64, 67, 71, 76, 74, 71, 67, 62], wave: 'square', bassWave: 'triangle' },
};
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
function musicVoice(freq, t, d, type, vol) {
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g).connect(musicG); o.start(t); o.stop(t + d + 0.05);
}
function musicTick() {
  if (!ac || !musicTheme) return;
  const M = MUSIC[musicTheme] || MUSIC.nd, spb = 60 / M.bpm / 2;
  while (musicNext < ac.currentTime + 0.25) {
    const s = musicStep % 16;
    if (!P.settings.mute && (P.settings.volMusic ?? 45) > 0) {
      if (s % 4 === 0) musicVoice(mtof(M.bass[(s / 4) | 0] - 12), musicNext, spb * 3.5, M.bassWave, 0.22);
      const n = M.lead[s]; if (n) musicVoice(mtof(n), musicNext, spb * 1.6, M.wave, 0.09);
      if (TH && TH.bg === 'night' ? s % 8 === 4 : s % 2 === 1) { const src = ac.createBufferSource(); src.buffer = noiseBuf; const g = ac.createGain(); g.gain.setValueAtTime(0.025, musicNext); g.gain.exponentialRampToValueAtTime(0.0001, musicNext + 0.05); const f = ac.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 5000; src.connect(f).connect(g).connect(musicG); src.start(musicNext); src.stop(musicNext + 0.06); }
    }
    musicNext += spb; musicStep++;
  }
}
function startMusic() {
  const want = (G ? TH : VIEW).music || 'nd';
  musicTheme = want;
  if (!ac) return;
  if (!musicTimer) { musicNext = ac.currentTime + 0.1; musicTimer = setInterval(musicTick, 90); }
}
function ensureAudioForMission() { if (ac) startMusic(); }
document.addEventListener('visibilitychange', () => { if (document.hidden && musicTimer) { clearInterval(musicTimer); musicTimer = 0; } else if (!document.hidden && ac) startMusic(); });

// ============================================================ v4: daily quests, login streak, reward pacing
let NOW_FN = () => new Date();
const pad2 = (n) => String(n).padStart(2, '0');
function dayKey(d) { const x = d || NOW_FN(); return x.getFullYear() + '-' + pad2(x.getMonth() + 1) + '-' + pad2(x.getDate()); }
function dayNum(k) { const [y, m, d] = k.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / DAY_MS); }
const weekKey = (k) => Math.floor((dayNum(k) + 3) / 7);
function dailyState() {
  if (!P.daily) P.daily = { day: null, quests: [], bank: [], rerollDay: null, streak: 0, lastLogin: null, freezeWeek: null, streakBest: 0, loginClaimed: null };
  return P.daily;
}
const QUEST_POOL = [
  { id: 'kills', study: false, text: () => 'Defeat 150 enemies', need: 150, ev: 'kill' },
  { id: 'teslaonly', study: false, text: () => 'Win a defense using only ' + VIEW.build.tesla.short + ' and traps', need: 1, ev: 'win' },
  { id: 'chain5', study: false, text: () => 'Hit 5 enemies with one chain lightning', need: 1, ev: 'chain5' },
  { id: 'noleak', study: false, text: () => 'Win a defense with no leaks', need: 1, ev: 'win' },
  { id: 'boss', study: false, text: () => 'Defeat a boss', need: 1, ev: 'boss' },
  { id: 'atk', study: false, text: () => 'Win once on the attacker side', need: 1, ev: 'win' },
  { id: 'shatter', study: false, text: () => 'Trigger 3 Shatter combos (freeze, then fire)', need: 3, ev: 'shatter' },
  { id: 'traps', study: false, text: () => 'Trigger traps 25 times', need: 25, ev: 'trap' },
  { id: 'super', study: false, text: () => 'Win a mission without using super weapons', need: 1, ev: 'win' },
  { id: 'upgrade', study: false, text: () => 'Upgrade a Tesla or trap to T3', need: 1, ev: 'upgraded' },
  { id: 'stars', study: false, text: () => 'Win any mission', need: 1, ev: 'win' },
  { id: 'study', study: true, text: () => 'Answer 5 study questions', need: 5, ev: 'answer' },
  // modifier quests: force d20 settings for the run (started with the quest's Play button), better rewards
  { id: 'irondice', study: false, mod: true, text: () => 'Iron Dice: win a defense with fumble destruction forced ON', need: 1, ev: 'win', forced: { d20Hit: true, fumbles: true, fumbleDestroy: true }, xp: 80 },
  { id: 'noluck', study: false, mod: true, text: () => 'No Luck: win any mission with d20 rolls forced OFF', need: 1, ev: 'win', forced: { d20Hit: false }, xp: 70 },
  { id: 'assassin', study: false, mod: true, text: () => 'Assassin Day: defeat a boss with boss instant kill forced ON', need: 1, ev: 'boss', forced: { d20Hit: true, critChart: true, doubleKill: true, bossKill: true }, xp: 100 },
  { id: 'critonly', study: false, mod: true, text: () => 'Glass Dice: win a defense with fumbles forced OFF and crit chart ON', need: 1, ev: 'win', forced: { d20Hit: true, fumbles: false, critChart: true }, xp: 60 },
];
const QUEST_BY_ID = Object.fromEntries(QUEST_POOL.map((q) => [q.id, q]));
function rollQuests(seedStr, exclude) {
  let hsh = 2166136261; for (const c of seedStr) { hsh ^= c.charCodeAt(0); hsh = Math.imul(hsh, 16777619); } const rnd0 = mulberry(hsh >>> 0); for (let w = 0; w < 4; w++) rnd0(); const rnd = rnd0;   // FNV hash + warm-up so consecutive dates differ
  const pool = QUEST_POOL.filter((q) => !q.study && !(exclude || []).includes(q.id));
  const out = [];
  while (out.length < 2 && pool.length) out.push(pool.splice((rnd() * pool.length) | 0, 1)[0].id);
  // third slot: sometimes the study quest (at most 1 of 3), otherwise another play quest
  if (rnd() < 0.34) out.push('study'); else { const p2 = pool.filter((q) => !out.includes(q.id)); out.push(p2[(rnd() * p2.length) | 0].id); }
  if (rnd() < 0.6) {   // swap one play slot for a modifier quest on most days
    const mods = QUEST_POOL.filter((q) => q.mod && !out.includes(q.id));
    const idx = out.findIndex((id) => id !== 'study');
    if (mods.length && idx >= 0) out[idx] = mods[(rnd() * mods.length) | 0].id;
  }
  return out.map((id) => ({ id, prog: 0, done: false, claimed: false }));
}
// Roll the day over. Unclaimed finished quests go to a bank kept for up to 3 days.
function refreshDaily() {
  const D = dailyState(), today = dayKey();
  if (D.day === today) return false;
  if (D.day) {
    for (const q of D.quests) if (q.done && !q.claimed) D.bank.push({ id: q.id, from: D.day });
    D.bank = D.bank.filter((b) => dayNum(today) - dayNum(b.from) <= 3);
  }
  D.quests = rollQuests(today + P.created, []);
  D.day = today;
  // login streak: a missed day pauses it (no reset); one free freeze per week bridges a gap
  if (D.lastLogin !== today) {
    if (!D.lastLogin) D.streak = 1;
    else {
      const gap = dayNum(today) - dayNum(D.lastLogin);
      if (gap === 1) D.streak++;
      else if (gap > 1) {
        const wk = weekKey(today);
        if (gap === 2 && D.freezeWeek !== wk) { D.freezeWeek = wk; D.streak++; D.frozeOn = today; } // weekly freeze bridges one missed day
        // otherwise paused: streak unchanged and continues from where it was
      }
    }
    D.lastLogin = today;
    D.streakBest = Math.max(D.streakBest || 0, D.streak);
  }
  saveNow();
  return true;
}
const STREAK_REWARDS = [
  { xp: 20 }, { xp: 30 }, { xp: 40, coins: 1 }, { xp: 50 }, { xp: 60, cards: 1 }, { xp: 80 }, { xp: 150, cards: 1, min: 'rare', chest: true },
];
function streakReward(n) { const i = ((n - 1) % 7 + 7) % 7; return STREAK_REWARDS[i]; }
function claimLogin() {
  const D = dailyState(); refreshDaily();
  if (D.loginClaimed === D.day) return null;
  D.loginClaimed = D.day;
  const rw = streakReward(D.streak);
  gainXp(rw.xp);
  let cards = [];
  if (rw.cards) cards = grantCards(rw.cards, weeklyTheme().id, 'def', 'streak', rw.min);
  if (D.streak % 7 === 0) P.cosmetics['streak_badge_' + Math.floor(D.streak / 7)] = true;
  saveNow(); sfx('reward');
  return { rw, cards, streak: D.streak };
}
function questEvent(ev, arg) {
  const D = dailyState(); refreshDaily();
  let changed = false;
  for (const q of D.quests) {
    if (q.done) continue;
    const def = QUEST_BY_ID[q.id]; if (!def) continue;
    let inc = 0;
    if (def.ev === ev) {
      if (q.id === 'upgrade') inc = arg === 'T3' ? 1 : 0;
      else if (q.id === 'assassin') inc = G.forcedQuest === 'assassin' ? 1 : 0;
      else inc = 1;
    }
    if (ev === 'win' && def.ev === 'win') {
      const w = arg;
      if (q.id === 'stars') inc = 1;
      else if (q.id === 'atk') inc = w.atk ? 1 : 0;
      else if (q.id === 'noleak') inc = !w.atk && w.leaks === 0 ? 1 : 0;
      else if (q.id === 'super') inc = !w.atk && w.supers === 0 ? 1 : 0;
      else if (q.id === 'teslaonly') inc = !w.atk && w.onlyTeslaTraps ? 1 : 0;
      else if (def.mod) inc = G.forcedQuest === q.id && (q.id !== 'irondice' && q.id !== 'critonly' || !w.atk) ? 1 : 0;
    }
    if (inc) { q.prog = Math.min(def.need, q.prog + inc); if (q.prog >= def.need) { q.done = true; toast('Quest complete: ' + def.text(), '#5dff9b'); sfx('reward'); } changed = true; }
  }
  if (changed) saveNow();
}
function claimQuest(i, bank) {
  const D = dailyState(); refreshDaily();
  pendingCards.length = 0;
  if (bank) { const b = D.bank[i]; if (!b) return; D.bank.splice(i, 1); }
  else { const q = D.quests[i]; if (!q || !q.done || q.claimed) return; q.claimed = true; }
  const cdef = QUEST_BY_ID[bank ? '' : (D.quests[i] || {}).id] || {};
  gainXp(cdef.xp || 40);
  const cards = cdef.mod ? grantCards(1, weeklyTheme().id, 'def', 'quest', 'rare') : Math.random() < 0.35 ? grantCards(1, weeklyTheme().id, Math.random() < 0.5 ? 'def' : 'atk', 'quest') : [];
  saveNow(); sfx('coin');
  showScreen('quests');
  rewardPop('+40 XP' + (cards.length ? ' + card' : ''));
}
function rerollQuest(i) {
  const D = dailyState(); refreshDaily();
  if (D.rerollDay === D.day) { toast('Free reroll already used today', '#ff5d7a'); return; }
  const q = D.quests[i]; if (!q || q.claimed) return;
  D.rerollDay = D.day;
  const ids = D.quests.map((x) => x.id);
  const pool = QUEST_POOL.filter((x) => !ids.includes(x.id) && (!x.study || !D.quests.some((y) => y.id === 'study')));
  const nq = pool[(Math.random() * pool.length) | 0];
  D.quests[i] = { id: nq.id, prog: 0, done: false, claimed: false };
  saveNow(); showScreen('quests');
}
function questBadge() { const D = dailyState(); refreshDaily(); let n = D.bank.length; for (const q of D.quests) if (q.done && !q.claimed) n++; if (D.loginClaimed !== D.day) n++; return n; }
function questsHtml() {
  const D = dailyState(); refreshDaily();
  const canReroll = D.rerollDay !== D.day;
  const loginReady = D.loginClaimed !== D.day;
  const rw = streakReward(D.streak);
  let h = '<button class="ghost" data-a="nav" data-s="home" style="margin:-6px 0 6px -8px">\u2190 Back</button><h1>Daily Quests</h1>' +
    '<div class="card"><div class="row"><div class="grow"><b>Login streak: ' + D.streak + ' day' + (D.streak === 1 ? '' : 's') + '</b><div class="muted" style="font-size:12px">Missed days pause the streak; they never reset it. One free streak freeze per week.</div></div>' +
    (loginReady ? '<button class="gold" data-a="login">Claim</button>' : '<span class="badge">claimed</span>') + '</div>' +
    '<div class="streakrow">' + [1, 2, 3, 4, 5, 6, 7].map((d) => { const pos = ((D.streak - 1) % 7 + 7) % 7 + 1; return '<div class="sday' + (d <= pos ? ' on' : '') + (d === 7 ? ' chest' : '') + '">' + (d === 7 ? '\u{1F381}' : d) + '</div>'; }).join('') + '</div>' +
    '<div class="muted" style="font-size:12px;margin-top:6px">Today: +' + rw.xp + ' XP' + (rw.cards ? ' + card' + (rw.min ? ' (Rare+)' : '') : '') + (rw.chest ? ' + streak badge' : '') + '. Streak rewards are small bonuses and cosmetics.</div></div>' +
    '<h2>Today \u00b7 ' + esc(D.day) + '</h2>';
  D.quests.forEach((q, i) => {
    const def = QUEST_BY_ID[q.id];
    h += '<div class="card quest' + (q.done ? ' done' : '') + '"><div class="row"><div class="grow"><b>' + esc(def.text()) + '</b>' + (def.study ? ' <span class="badge">study</span>' : '') + (def.mod ? ' <span class="badge" style="border-color:#c084fc;color:#c084fc">modifier</span>' + forcedText(def.forced) + '<div class="muted" style="font-size:12px">Reward: +' + def.xp + ' XP + Rare card. Start it with Play; the forced settings apply only to that run.</div>' + (!q.done ? '<button data-a="playmod" data-i="' + i + '" style="margin-top:4px">Play modifier run</button>' : '') : '') +
      '<div class="setbar"><i style="width:' + Math.round(q.prog / def.need * 100) + '%"></i></div><div class="muted" style="font-size:12px">' + q.prog + ' / ' + def.need + '</div></div>' +
      (q.claimed ? '<span class="badge">claimed</span>' : q.done ? '<button class="gold" data-a="claimq" data-i="' + i + '">Claim</button>' : (canReroll ? '<button data-a="reroll" data-i="' + i + '">Reroll</button>' : '')) + '</div></div>';
  });
  h += '<div class="muted" style="font-size:12px">Quests reset at midnight, device time. ' + (canReroll ? 'One free reroll today.' : 'Reroll used today.') + ' Finished quests you did not claim stay in the bank for 3 days.</div>';
  if (D.bank.length) {
    h += '<h2>Banked rewards</h2>' + D.bank.map((b, i) => '<div class="card quest done"><div class="row"><div class="grow"><b>' + esc(QUEST_BY_ID[b.id] ? QUEST_BY_ID[b.id].text() : b.id) + '</b><div class="muted" style="font-size:12px">from ' + esc(b.from) + '</div></div><button class="gold" data-a="claimb" data-i="' + i + '">Claim</button></div></div>').join('');
  }
  return h;
}

// ============================================================ v4: rewards, mastery stars, next unlock
function onlyTeslaTraps() {
  if (!G || G.atk) return false;
  const ts = G.towers; if (!ts.length) return false;
  return ts.every((t) => t.type === 'tesla' || TRAPS.includes(t.type)) && ts.some((t) => t.type === 'tesla');
}
let masteryResult = null;
function masteryV4(won, atk, m) {
  masteryResult = null;
  if (!won) return;
  P.mastery = P.mastery || {};
  const key = m.id + (atk ? '_atk' : '');
  const cur = P.mastery[key] || (P.mastery[key] = { leak: false, time: false, nosuper: false });
  const res = { leak: atk ? true : G.livesLost === 0, time: G.time <= parTime(m), nosuper: atk ? !G.atkSuperUsed : (G.superUsed || 0) === 0, par: parTime(m), t: Math.round(G.time) };
  let gained = 0;
  for (const k of ['leak', 'time', 'nosuper']) if (res[k] && !cur[k]) { cur[k] = true; gained++; }
  res.gained = gained;
  if (gained) gainXp(25 * gained);
  masteryResult = res;
}
const masteryCount = (key) => { const c = P.mastery && P.mastery[key]; return c ? ['leak', 'time', 'nosuper'].filter((k) => c[k]).length : 0; };
function masteryTotal() { let n = 0; for (const k in P.mastery || {}) n += masteryCount(k); return n; }
function bossesBeaten() { let n = 0; for (const t of THEMES) for (const m of t.missions) if (m.boss) { if (P.missions[m.id] && P.missions[m.id].clears) n++; if (P.atkMissions[m.id] && P.atkMissions[m.id].clears) n++; } return n; }
// pacing: chest card only on first clears; otherwise a bigger card drop every 3-5 runs (pity), plus a rare surprise drop
function rewardPacingV4(m, side, first, stars, prevStars, lost) {
  P.runs = (P.runs || 0) + 1;
  P.pity = (P.pity || 0) + 1;
  if (lost) return;
  if (first) grantCards(1, TH.id, side, 'chest');
  if (first) grantCards(1, TH.id, side, 'first clear');
  if (stars > prevStars && stars >= 3 && !first) grantCards(1, TH.id, side, 'star milestone');
  if (m.boss && first) { grantCards(1, TH.id, side, 'boss first clear', m.day >= 12 ? 'epic' : 'rare'); P.flags.bossShow = (P.flags.bossShow || 0) + 1; }
  if (!first || !m.boss) {
    const threshold = 3 + ((P.runs * 7) % 3); // 3, 4 or 5
    if (P.pity >= threshold) { grantCards(1, TH.id, side, 'run bonus'); P.pity = 0; }
  } else P.pity = 0;
  const surprise = Math.random();
  if (surprise < 0.06) grantCards(1, TH.id, side, 'surprise drop', surprise < 0.015 ? 'epic' : 'rare');
}
// next unlock: commander level unlocks + next goal
function nextUnlock() {
  const items = [];
  for (const k of ['tesla', 'freeze', 'mine', 'fire', 'ult', 'orbital', 'emp', 'air']) {
    const un = unlockInfo(k);
    if (!un.ok) items.push({ lvl: UNLOCK_LVL[k], name: k === 'ult' ? 'Hero Ultimate' : NEW_DEF.includes(k) ? VIEW.build[k].name : superName(k) });
  }
  if (P.level < 10) items.push({ lvl: 10, name: '+1 super weapon charge' });
  items.sort((a, b) => a.lvl - b.lvl);
  const nx = items[0];
  if (nx) return { name: nx.name, cur: P.level, need: nx.lvl, label: 'Commander Lv ' + P.level + ' / ' + nx.lvl };
  // all level unlocks done: next hero card by collection
  const all = THEMES.flatMap((t) => t.heroes), have = all.filter((h) => P.cards[h.id]).length;
  return { name: 'Collect all hero cards', cur: have, need: all.length, label: have + ' / ' + all.length };
}
function nextUnlockHtml() {
  const n = nextUnlock();
  const pct = Math.max(0, Math.min(100, Math.round(n.cur / n.need * 100)));
  return '<div class="nextun"><div class="row"><span class="grow muted">Next unlock: <b style="color:var(--txt)">' + esc(n.name) + '</b></span><b>' + esc(n.label) + '</b></div><div class="setbar"><i style="width:' + pct + '%"></i></div></div>';
}
// extra goals
const _goalsList = goalsList;
goalsList = function () {
  const g = _goalsList();
  const D = dailyState();
  g.push({ id: 'tesla_built', name: 'Live Wire', desc: 'Build a Tesla-type defense', cur: () => P.stats2.teslaBuilt || 0, need: 1, rw: { xp: 60, cards: 1 } });
  g.push({ id: 'traps_built', name: 'Trap Setter', desc: 'Build 10 traps', cur: () => P.stats2.trapsBuilt || 0, need: 10, rw: { xp: 120, cards: 1 } });
  g.push({ id: 'shatter10', name: 'Combo Chemist', desc: 'Trigger 10 Shatter combos', cur: () => P.stats2.shatters || 0, need: 10, rw: { xp: 150, cards: 1, min: 'rare' } });
  g.push({ id: 'super5', name: 'Big Guns', desc: 'Use super weapons 5 times', cur: () => P.stats2.supers || 0, need: 5, rw: { xp: 120, cards: 1 } });
  g.push({ id: 'boss3', name: 'Boss Hunter', desc: 'Beat 3 boss missions (either side)', cur: () => bossesBeaten(), need: 3, rw: { xp: 250, cards: 2, min: 'rare' } });
  g.push({ id: 'bossall', name: 'Boss Legend', desc: 'Beat every boss mission on defense', cur: () => THEMES.reduce((n, t) => n + t.missions.filter((m) => m.boss && P.missions[m.id] && P.missions[m.id].clears).length, 0), need: THEMES.length * 3, rw: { xp: 500, cards: 2, min: 'epic' } });
  g.push({ id: 'streak3', name: 'Regular', desc: 'Reach a 3-day login streak', cur: () => D.streakBest || 0, need: 3, rw: { xp: 80, cards: 1 } });
  g.push({ id: 'streak7', name: 'Week Warrior', desc: 'Reach a 7-day login streak', cur: () => D.streakBest || 0, need: 7, rw: { xp: 200, cards: 1, min: 'rare' } });
  g.push({ id: 'mastery9', name: 'Mastery', desc: 'Earn 9 mastery stars', cur: () => masteryTotal(), need: 9, rw: { xp: 200, cards: 1, min: 'rare' } });
  g.push({ id: 'mastery30', name: 'Grand Mastery', desc: 'Earn 30 mastery stars', cur: () => masteryTotal(), need: 30, rw: { xp: 400, cards: 2, min: 'epic' } });
  g.push({ id: 'quests10', name: 'Quest Taker', desc: 'Claim 10 daily quests', cur: () => P.stats2.questsClaimed || 0, need: 10, rw: { xp: 150, cards: 1 } });
  return g;
};

// ============================================================ v4: study focus
const EXAMS = [['N10-009', 'Network+ N10-009'], ['220-1201', 'A+ Core 1 220-1201'], ['220-1202', 'A+ Core 2 220-1202']];
function focusCfg() { const f = P.settings.focus || (P.settings.focus = { mode: 'mixed', exams: EXAMS.map((e) => e[0]), domains: [] }); if (!Array.isArray(f.exams) || !f.exams.length) f.exams = EXAMS.map((e) => e[0]); if (!Array.isArray(f.domains)) f.domains = []; return f; }
function focusPool() {
  const f = focusCfg();
  let pool = QUESTIONS.filter((q) => f.exams.includes(q.examCode));
  const noneX = Array.isArray(f.noneExams) ? f.noneExams : [];
  if (f.domains.length || noneX.length) {
    pool = pool.filter((q) => {
      if (noneX.includes(q.examCode)) return false;
      return !f.domains.length || f.domains.includes(q.examCode + '|' + q.domain);
    });
  }
  // 'General' questions are off-exam basics: only in plain Mixed (all exams, no topic picked) or when General is picked explicitly
  const plainMixed = f.mode === 'mixed' && f.exams.length === EXAMS.length && !f.domains.length && !(Array.isArray(f.noneExams) && f.noneExams.length);
  const generalPicked = f.domains.some((k) => k.endsWith('|General'));
  if (!plainMixed && !generalPicked) { const g = pool.filter((q) => q.domain !== 'General'); if (g.length || noneX.length) pool = g; }
  return pool;
}
const isWeak = (q) => { const s = P.srs[q.id]; return !!s && (s.wrong > 0 && (s.box <= 2 || s.wrong >= s.right) ); };
pickQuestion = function (tags, opts) {
  if (!QUESTIONS.length) return null;
  // 1. Check per-run missedQueue rematch loop
  if (G && !G.atk && Array.isArray(G.missedQueue) && G.missedQueue.length) {
    const idx = G.missedQueue.findIndex((x) => (opts && opts.mandatoryEnd) || G.wave >= x.readyWave);
    if (idx >= 0) {
      const item = G.missedQueue.splice(idx, 1)[0];
      const rq = QUESTIONS.find((x) => x.id === item.id);
      if (rq) { lastPickRematch454 = true; lastQid = rq.id; return rq; }
    }
  }
  const now = Date.now();
  let base = [];
  if (opts && opts.objectiveFilter) {
    const of = opts.objectiveFilter;
    base = QUESTIONS.filter((q) => q.examCode === of.examCode && q.objective === of.objective);
  }
  if (!base.length) {
    const fp = focusPool();
    base = fp.length ? fp : QUESTIONS;
  }
  let pool = base.filter((q) => q.id !== lastQid || base.length === 1);
  if (!pool.length) pool = QUESTIONS.slice();
  if (focusCfg().mode === 'weak') {
    const weak = pool.filter(isWeak);
    const unseen = pool.filter((q) => !P.srs[q.id]);
    if (weak.length) pool = weak; else if (unseen.length) pool = unseen;
  }
  // Soft mission-tag preference (60% weight when mission tags provided)
  if (tags && tags.length && Math.random() < 0.6) {
    const tm = pool.filter((q) => q.tags && q.tags.some((x) => tags.includes(x)));
    if (tm.length) pool = tm;
  }
  // Game-difficulty weighting for q.difficulty (Relaxed 55/40/5, Normal 20/65/15, Veteran 5/55/40)
  const pickWeightedDiff = (arr) => {
    const w = veteran() ? [5, 55, 40] : hard() ? [20, 65, 15] : [55, 40, 5];
    const r = Math.random() * 100;
    const target = r < w[0] ? 1 : r < w[0] + w[1] ? 2 : 3;
    const sub = arr.filter((q) => (q.difficulty || 2) === target);
    const src = sub.length ? sub : arr;
    return src[(Math.random() * src.length) | 0];
  };
  const due = pool.filter((q) => { const s = P.srs[q.id]; return s && s.due <= now; }).sort((a, b) => P.srs[a.id].due - P.srs[b.id].due);
  const fresh = pool.filter((q) => !P.srs[q.id]);
  let q = null;
  if (due.length) q = due[0];
  else if (fresh.length) q = pickWeightedDiff(fresh);
  else {
    const learning = pool.filter((x) => !P.srs[x.id].mastered).sort((a, b) => P.srs[a.id].due - P.srs[b.id].due);
    q = learning.length ? learning[0] : pickWeightedDiff(pool);
  }
  lastQid = q.id;
  return q;
};
const focusOpenA2 = {};   // exam accordion open state, kept across re-renders (collapsed by default)
const domKeyA2 = (d) => String(d == null ? '' : d).toLowerCase().trim();
function topicGroupsA2(c) {
  const map = new Map();
  for (const q of QUESTIONS) {
    if (q.examCode !== c) continue;
    const k = domKeyA2(q.domain);
    let grp = map.get(k);
    if (!grp) { grp = { key: k, variants: new Map(), count: 0 }; map.set(k, grp); }
    grp.count++; grp.variants.set(q.domain, (grp.variants.get(q.domain) || 0) + 1);
  }
  const titleCase = (s) => String(s).replace(/(^|[\s\/(-])([a-z])/g, (m, a, b) => a + b.toUpperCase());
  const out = [...map.values()].map((grp) => {
    const vs = [...grp.variants.entries()].sort((a, b) => b[1] - a[1]);
    let label = vs[0][0];
    if (vs.length > 1) label = titleCase(label);
    return { key: grp.key, label, count: grp.count, keys: vs.map(([v]) => c + '|' + v) };
  });
  return out.sort((a, b) => a.label.localeCompare(b.label));
}
function weakStatusHtmlA2() {
  const pool = focusPool();
  const weak = pool.filter(isWeak);
  const exams = EXAMS.filter(([c]) => focusCfg().exams.includes(c)).map(([c, n]) => {
    const w = weak.filter((q) => q.examCode === c).length;
    return '<span class="weakPillA2' + (w ? ' has' : '') + '">' + esc(n.replace(/ \S+$/, '')) + ' <b>' + w + '</b></span>';
  }).join('');
  const msg = weak.length
    ? '<b>' + weak.length + '</b> weak question' + (weak.length === 1 ? '' : 's') + ' in your current selection. These come first.'
    : 'No weak questions yet in your current selection. New questions come first until you miss some.';
  return '<div class="weakStatusA2" id="weakStatusA2"><div>' + msg + '</div><div class="weakPillsA2">' + exams + '</div>' +
    '<button class="ghost weakCoachA2" data-a="nav" data-s="coach">Open Weakness Coach \u2192</button></div>';
}
let focusReturnA2 = 'settings';
function focusHtml() {
  const f = focusCfg();
  if (!Array.isArray(f.noneExams)) f.noneExams = [];
  const backTo = focusReturnA2 === 'study' ? 'study' : 'settings';
  const back = '<button class="ghost" data-a="nav" data-s="' + backTo + '" style="margin:-6px 0 6px -8px">\u2190 Back</button>';
  let h = back + '<h1>Study Focus</h1><p class="muted">Choose which questions the optional study breaks, practice, and revive draw from. <b>' + focusPool().length + ' of ' + QUESTIONS.length + '</b> questions match now.</p>' +
    '<div class="set"><div class="lbl">Mode</div><div class="seg grow">' + [['mixed', 'Mixed'], ['weak', 'Weak areas first']].map(([v, l]) => '<button class="' + (f.mode === v ? 'on' : '') + '" data-a="fmode" data-v="' + v + '">' + l + '</button>').join('') + '</div>' +
    '<div class="hint">Mixed: spaced repetition across your selection. Weak areas first: questions you got wrong or have low mastery come first.</div></div>' +
    (f.mode === 'weak' ? weakStatusHtmlA2() : '') +
    '<h2 style="margin:12px 0 4px">Exams &amp; topics</h2><div class="focusAccs" id="focusAccs">';
  const pool = focusPool();
  for (const [c, n] of EXAMS) {
    const on = f.exams.includes(c);
    const total = QUESTIONS.filter((q) => q.examCode === c).length;
    const matched = on ? pool.filter((q) => q.examCode === c).length : 0;
    const open = !!focusOpenA2[c];
    const groups = topicGroupsA2(c);
    const none = f.noneExams.includes(c);
    const examHasPicks = f.domains.some((k) => k.startsWith(c + '|'));
    const anyPicks = f.domains.length > 0;
    h += '<div class="facc' + (on ? '' : ' off') + '" data-exam="' + c + '">' +
      '<div class="faccHead" data-a="facctoggle" data-v="' + c + '" role="button" aria-expanded="' + open + '">' +
        '<button class="faccChk" data-a="fexam" data-v="' + c + '" aria-label="Enable ' + esc(n) + '">' + (on ? '\u2611' : '\u2610') + '</button>' +
        '<span class="faccName">' + esc(n) + '</span>' +
        '<span class="faccBadge">' + matched + ' / ' + total + '</span>' +
        '<span class="faccCaret">' + (open ? '\u25B4' : '\u25BE') + '</span>' +
      '</div>';
    if (open) {
      h += '<div class="faccBody"><div class="faccQuick"><button data-a="fall" data-v="' + c + '">All</button><button data-a="fnone" data-v="' + c + '">None</button>' +
        '<span class="muted">' + (none ? 'No topics selected' : (!examHasPicks ? 'All topics' : f.domains.filter((k) => k.startsWith(c + '|')).length + ' topic(s) selected')) + '</span></div>' +
        '<div class="chips">' + groups.map((grp) => {
          const picked = grp.keys.some((k) => f.domains.includes(k));
          const active = on && !none && (!anyPicks || picked);
          return '<button class="chip' + (picked ? ' on' : '') + (active ? ' act' : '') + '" data-a="fgrp" data-v="' + esc(c + '|' + grp.key) + '">' + esc(grp.label) + ' <span class="muted">' + grp.count + '</span></button>';
        }).join('') + '</div></div>';
    }
    h += '</div>';
  }
  h += '</div><div class="muted" style="font-size:12px;margin-top:8px">Tap an exam to open its topics. No topics selected means all topics. Study questions never block play and a wrong answer never costs anything.</div><div class="btns"><button data-a="freset">Reset to Mixed, all exams</button></div>';
  return h;
}
// ============================================================ v4: in-game UI (build tray, supers, stats toggle, attacker units)
const BUILD_ORDER = ['rapid', 'splash', 'slow', 'tank', 'tesla', 'freeze', 'fire', 'mine'];
let buildPage = 0;
const showStats = () => P.settings.showStats !== false;
function ensureV4Bar() {
  let bar = document.getElementById('v4bar');
  if (!bar) {
    bar = document.createElement('div'); bar.id = 'v4bar';
    panelEl.insertBefore(bar, document.getElementById('row'));
  }
  return bar;
}
function v4BarHtml() {
  if (!G) return '';
  if (G.atk) {
    const nm = TH.atkSuper || 'Super';
    return '<button class="sbtn ult' + (G.atkSuperUsed ? ' dis' : '') + '" data-a="atksuper">\u2620 ' + esc(nm) + '<small>' + (G.atkSuperUsed ? 'used' : 'once per mission') + '</small></button>' +
      '<button class="sbtn" data-a="statstog">Stats<small>' + (showStats() ? 'on' : 'off') + '</small></button>';
  }
  let h = '<span class="chg" title="Super weapon charges">\u26A1' + G.superCharges + '</span>';
  for (const k of ['orbital', 'emp', 'air']) {
    const un = unlockInfo(k), cd = Math.ceil(G.supers[k] || 0);
    h += '<button class="sbtn' + (G.aimSuper === k ? ' armed' : '') + (!un.ok || G.superCharges <= 0 || cd > 0 ? ' dis' : '') + '" data-a="super" data-k="' + k + '">' + esc(superName(k)) + '<small>' + (!un.ok ? '\u{1F512} Lv ' + UNLOCK_LVL[k] : cd > 0 ? cd + 's' : SUPER[k].desc.split(':')[0]) + '</small></button>';
  }
  if (P.level >= UNLOCK_LVL.ult || testOn()) h += '<button class="sbtn ult' + (G.ultReady && !G.ultUsed ? ' ready' : '') + (G.ultUsed ? ' dis' : '') + '" data-a="ult">ULT<small>' + (G.ultUsed ? 'used' : Math.floor(G.ult) + '%') + '</small></button>';
  h += '<button class="sbtn" data-a="statstog">Stats<small>' + (showStats() ? 'on' : 'off') + '</small></button>';
  return h;
}
let lastBarHtml = '';
function refreshV4Bar(force) {
  if (!G) return;
  const bar = ensureV4Bar();
  const h = v4BarHtml();
  if (force || h !== lastBarHtml) { lastBarHtml = h; bar.innerHTML = h; }
}
function newDefStats(t) {
  const u = V4_UNITS[t.type], i = t.tier, dm = dmgMul();
  if (t.type === 'tesla') {
    const dps = u.dmg[i] * dm * u.rate[i];
    return Math.round(dps) + ' dps to first target \u00b7 jumps ' + u.chain[i] + ' (each jump \u00d70.85) \u00b7 range ' + u.range[i] + ' \u00b7 +30% vs slowed/frozen' + (u.stun[i] ? ' \u00b7 ' + Math.round(u.stun[i] * 100) + '% stun' : '');
  }
  if (t.type === 'freeze') return Math.round(u.slow[i] * 100) + '% slow for ' + u.slowDur[i] + ' s' + (u.freeze[i] ? ' \u00b7 freeze ' + u.freeze[i] + ' s' : '') + ' \u00b7 recharges ' + u.cd[i] + ' s \u00b7 then fire = SHATTER';
  if (t.type === 'fire') return Math.round(u.burn[i] * dm) + ' burn dps for ' + u.dur[i] + ' s (burn does not stack, strongest wins)' + (u.spread[i] ? ' \u00b7 spreads ' + u.spread[i] + ' tiles' : '') + ' \u00b7 recharges ' + u.cd[i] + ' s';
  return Math.round(u.dmg[i] * dm) + ' burst dmg \u00b7 radius ' + u.radius[i] + ' \u00b7 rearms ' + u.cd[i] + ' s';
}
const _towerStats = towerStats;
towerStats = function (t) {
  if (!showStats()) return uSkin(t.type).info || '';
  if (NEW_DEF.includes(t.type)) return newDefStats(t);
  const s = _towerStats(t);
  if (t.type === 'slow') return s + ' \u00b7 stacks with freeze traps (strongest slow wins)';
  if (t.type === 'splash') return s + ' \u00b7 fire-type';
  return s;
};
const _rebuildActions = rebuildActions;
rebuildActions = function () {
  if (!G) return;
  refreshV4Bar(true);
  actionsEl.classList.remove('tray');
  if (G.atk) { rebuildAtkActionsV4(); return; }
  const t = G.selTower;
  if (t) { _rebuildActions(); return; }
  actionsEl.classList.add('tray');
  actionsEl.innerHTML = BUILD_ORDER.map((k) => {
    const locked = NEW_DEF.includes(k) && !unlockInfo(k).ok;
    return '<button class="ub' + (G.armed === k ? ' armed' : '') + (locked ? ' locked' : '') + '" data-a="unit" data-k="' + k + '"><canvas width="' + 34 * DPR + '" height="' + 34 * DPR + '" data-icon="' + k + '"></canvas>' + (uSkin(k).short || uSkin(k).name) + '<span class="cost">' + (locked ? '\u{1F512} Lv ' + UNLOCK_LVL[k] : costOf(k, 0)) + '</span></button>';
  }).join('');
  actionsEl.querySelectorAll('canvas[data-icon]').forEach((c) => { const x = c.getContext('2d'); x.scale(DPR, DPR); drawTower(x, 34, c.dataset.icon, 0); });
  let info = G.armed ? '<b>' + uName(G.armed) + '</b> \u00b7 ' + (showStats() ? armedStats(G.armed) : uSkin(G.armed).info) : G.sel ? 'Pick a tower to build.' : 'Tap a tile, then pick a tower.';
  infoEl.innerHTML = info;
  lastCoinsUi = -1; refreshActionStates();
};
function armedStats(k) {
  if (NEW_DEF.includes(k)) return newDefStats({ type: k, tier: 0 });
  const u = UNITS[k];
  if (k === 'rapid') return Math.round(u.dmg[0] * u.rate[0]) + ' dps \u00b7 range ' + u.range[0];
  if (k === 'splash') return u.dmg[0] + ' area dmg \u00b7 radius ' + u.radius[0];
  if (k === 'slow') return Math.round(u.slow[0] * 100) + '% slow \u00b7 ' + u.cold[0] + ' cold dps';
  return u.hp[0] + ' HP \u00b7 blocks ' + u.block[0];
}
function rebuildAtkActionsV4() {
  const sel = G.selType || 'basic';
  const list = ['basic', 'fast', 'heavy'].concat(G.day >= 3 ? ['ghost'] : [], G.day >= 4 ? ['sapper'] : []);
  actionsEl.classList.add('tray');
  actionsEl.innerHTML = list.map((k) => '<button class="ub' + (G.selType === k ? ' armed' : '') + '" data-a="deploy" data-k="' + k + '"><canvas width="' + 34 * DPR + '" height="' + 34 * DPR + '" data-eicon="' + k + '"></canvas>' + eName(k).split(' ')[0] + '<span class="cost">' + atkCost(k) + '</span></button>').join('') +
    '<button class="ub" data-a="atkupg" id="aAtkUpg">' + eName(sel).split(' ')[0] + (G.tier[sel] >= 2 ? '<span class="sub">MAX</span>' : '<span class="sub">up to T' + (G.tier[sel] + 2) + '</span><span class="cost">' + atkUpgCost(sel) + '</span>') + '</button>';
  actionsEl.querySelectorAll('canvas[data-eicon]').forEach((c) => { const x = c.getContext('2d'); x.scale(DPR, DPR); const k = c.dataset.eicon; if (k === 'ghost' || k === 'sapper') drawExtraEnemy(x, 34, { type: k, color: eSkin(k).color }, false); else drawEnemy(x, 34, k, false, false); });
  infoEl.innerHTML = sel === 'ghost' ? '<b>' + eName('ghost') + '</b> \u00b7 immune to slows and freezes' : sel === 'sapper' ? '<b>' + eName('sapper') + '</b> \u00b7 disarms traps it walks over for 9 s' : atkInfo();
  lastCoinsUi = -1; refreshActionStates();
}
const _tryBuild = tryBuild;
tryBuild = function (type, c, r) {
  const ok = _tryBuild(type, c, r);
  if (ok) { if (type === 'tesla') P.stats2.teslaBuilt = (P.stats2.teslaBuilt || 0) + 1; if (TRAPS.includes(type)) P.stats2.trapsBuilt = (P.stats2.trapsBuilt || 0) + 1; if (!NEW_DEF.includes(type)) G.onlyTeslaTraps = false; }
  return ok;
};
const _onTileTap = onTileTap;
onTileTap = function (c, r) {
  if (G && !G.atk && G.aimSuper) { fireSuper(G.aimSuper, c + 0.5, r + 0.5); return; }
  _onTileTap(c, r);
};
// track supers/shatters for goals
const _fireSuper = fireSuper;
fireSuper = function (k, x, y) { _fireSuper(k, x, y); P.stats2.supers = (P.stats2.supers || 0) + 1; };
const _questEvent = questEvent;
questEvent = function (ev, arg) { if (ev === 'shatter') P.stats2.shatters = (P.stats2.shatters || 0) + 1; _questEvent(ev, arg); };
const _claimQuest = claimQuest;
claimQuest = function (i, bank) { P.stats2.questsClaimed = (P.stats2.questsClaimed || 0) + 1; _claimQuest(i, bank); };

// ============================================================ v4: UI juice + reward pop
function rewardPop(text) {
  const el = document.createElement('div'); el.className = 'rpop'; el.textContent = text;
  el.addEventListener('click', () => el.remove());
  document.body.appendChild(el); setTimeout(() => { if (el.parentNode) el.remove(); }, 2200);
}
document.addEventListener('pointerdown', (ev) => { const b = ev.target.closest && ev.target.closest('button'); if (b) { b.classList.add('pressed'); setTimeout(() => b.classList.remove('pressed'), 140); } }, { passive: true });

// ============================================================ v4: screens (home quests, settings, focus, quests) and results
function slider(k, label) {
  const v = P.settings[k] ?? 80;
  return '<div class="row" style="margin-top:6px"><span style="flex:0 0 64px;font-weight:700">' + label + '</span><input type="range" min="0" max="100" step="5" value="' + v + '" data-vol="' + k + '" class="grow" aria-label="' + label + ' volume"><span class="vol" style="flex:0 0 36px;text-align:right">' + v + '</span></div>';
}
function settingsV4Html() {
  return '<div class="set" id="setGfx"><div class="lbl">Graphics quality</div>' + seg('gfx', [['high', 'High'], ['low', 'Low']]) + '<div class="hint">High adds glow, particles, fog and animated backgrounds. If frames stay slow, High drops to Low automatically for the session.' + (FXQ.autoLow ? ' (Auto-lowered right now.)' : '') + '</div></div>' +
    window.SpinnerAudio.settingsHtml() +
    '<div class="set"><div class="lbl">Show tower stats</div>' + seg('showStats', [['true', 'On'], ['false', 'Off']]) + '<div class="hint">Shows DPS, range, slow %, burn DPS and combo notes in the info panel. Also toggleable in a mission with the Stats button.</div></div>' +
    '<div class="set"><div class="lbl">Study focus</div><div class="btns"><button data-a="nav" data-s="focus">Choose exams and topics</button></div><div class="hint">' + esc(focusSummary()) + '</div></div>';
}
function focusSummary() { const f = focusCfg(); return (f.mode === 'weak' ? 'Weak areas first' : 'Mixed') + ' \u00b7 ' + f.exams.map((c) => (EXAMS.find((e) => e[0] === c) || [0, c])[1]).join(', ') + ((f.noneExams || []).length ? ' \u00b7 ' + f.noneExams.length + ' exam(s) with no topics' : '') + (f.domains.length ? ' \u00b7 ' + new Set(f.domains.map((k) => { const i = k.indexOf('|'); return k.slice(0, i + 1) + k.slice(i + 1).toLowerCase().trim(); })).size + ' topic(s)' : ((f.noneExams || []).length ? '' : ' \u00b7 all topics')); }
const _showScreen = showScreen;
showScreen = function (s) {
  if (s === 'quests' || s === 'focus') {
    const keepF = s === 'focus' && curScreen === 'focus';
    if (s === 'focus' && !keepF) focusReturnA2 = curScreen === 'study' ? 'study' : 'settings';
    curScreen = s; screenEl.hidden = false; closeModal(); bannerEl.hidden = true;
    const topF = keepF ? screenEl.scrollTop : 0;
    screenEl.innerHTML = s === 'quests' ? questsHtml() : focusHtml(); screenEl.scrollTop = keepF ? topF : 0;
    return;
  }
  _showScreen(s);
  if (s === 'home') {
    refreshDaily();
    const grid = screenEl.querySelector('.grid2');
    if (grid) {
      const n = questBadge();
      const b = document.createElement('button'); b.dataset.a = 'nav'; b.dataset.s = 'quests'; b.className = 'questbtn';
      b.innerHTML = '\u{1F4DC} Daily Quests' + (n ? ' <span class="qbadge">' + n + '</span>' : '');
      grid.insertBefore(b, grid.firstChild);
      const D = dailyState();
      const st = document.createElement('div'); st.className = 'streakchip'; st.innerHTML = '\u{1F525} Streak ' + D.streak + (D.loginClaimed !== D.day ? ' \u00b7 reward ready' : '');
      grid.parentNode.insertBefore(st, grid);
    }
    // mastery stars on mission cards
    screenEl.querySelectorAll('[data-a="play"]').forEach((btn) => {
      const mid = btn.dataset.m, side = menuSide;
      const mc = masteryCount(mid + (side === 'atk' ? '_atk' : ''));
      const f = missionById(mid);
      const info = btn.parentNode.querySelector('.ds:last-of-type');
      if (info && f) info.innerHTML = f.m.waves + (side === 'atk' ? ' pushes' : ' waves') + (f.m.boss ? ' \u00b7 <b style="color:#ff8a8a">BOSS' + (f.m.finale ? ' FINALE' : '') + '</b>' : '') + (mc ? ' \u00b7 <span style="color:#c084fc">\u2726' + mc + '/3</span>' : '');
    });
  }
  if (s === 'settings') {
    let h = screenEl.innerHTML;
    h = h.replace(/<div class="set"><div class="lbl">Difficulty<\/div>[\s\S]*?<\/div><\/div>/, '<div class="set"><div class="lbl">Difficulty</div>' + seg('diff', [['relaxed', 'Relaxed'], ['normal', 'Normal'], ['veteran', 'Veteran']]) + '<div class="hint">Relaxed: casual. Normal: a real challenge, fewer lives and tougher enemies. Veteran: brutal, fast enemies and 12 lives.</div></div>');
    h = h.replace(/<div class="set"><div class="lbl">Sound<\/div>[\s\S]*?<\/div><\/div>/, settingsV4Html());
    screenEl.innerHTML = h;
  }
  if (s === 'study') {
    const b = document.createElement('div'); b.className = 'card'; b.style.marginTop = '10px';
    b.innerHTML = '<div class="kv"><span>Focus</span><b>' + esc(focusSummary()) + '</b></div><div class="btns"><button data-a="nav" data-s="focus">Change study focus</button></div>';
    screenEl.appendChild(b);
  }
  if (s === 'binder') {
    screenEl.querySelectorAll('.bcard').forEach((c) => c.classList.add('shiny'));
  }
};
document.addEventListener('input', (ev) => {
  const el = ev.target; if (!el.dataset || !el.dataset.vol) return;
  P.settings[el.dataset.vol] = +el.value; const lab = el.nextElementSibling; if (lab) lab.textContent = el.value;
  unlockAudio(); audioVol();
});
document.addEventListener('change', (ev) => { const el = ev.target; if (el.dataset && el.dataset.vol) { saveNow(); } });

// results: mastery stars + next unlock + boss fanfare
const _showResults = showResults;
showResults = function () {
  _showResults();
  const extra = document.createElement('div');
  let h = '';
  if (R.mastery) {
    const r = R.mastery;
    h += '<div class="mstars2">' + [['leak', R.atk ? 'Base reached' : 'No leaks'], ['time', 'Under par (' + r.par + ' s)'], ['nosuper', 'No super weapons']].map(([k, l]) => '<span class="' + (r[k] ? 'on' : '') + '">\u2726 ' + l + '</span>').join('') + '</div>' + (r.gained ? '<div class="muted" style="font-size:12px">+' + 25 * r.gained + ' XP for new mastery stars</div>' : '');
  }
  if (R.boss) h = '<div class="bossrw">\u{1F451} BOSS DEFEATED' + (R.first ? ' \u00b7 first clear reward' : '') + '</div>' + h;
  h += nextUnlockHtml();
  extra.innerHTML = h;
  const btns = modalCard.querySelector('.btns');
  if (btns) modalCard.insertBefore(extra, btns); else modalCard.appendChild(extra);
  if (R.cards && R.cards.length) { const best = R.cards.filter((c) => c.id).map((c) => HERO_BY_ID[c.id].rarity).sort((a, b) => ['common', 'rare', 'epic', 'legendary'].indexOf(b) - ['common', 'rare', 'epic', 'legendary'].indexOf(a))[0]; if (best) sfx('card_' + best); }
  if (R.boss && R.first) { rewardPop('BOSS REWARD!'); sfx('reward'); }
};

// theme words for perks and wave cards
const perkName = (p) => (VIEW.words && VIEW.words[p.id]) || p.name;
const cardName = (c) => ((G ? TH : VIEW).cards && (G ? TH : VIEW).cards[c.id]) || c.name;
function applyThemeWords(root) {
  const th = G && screenEl.hidden ? TH : VIEW;
  if (!th.words && !th.cards) return;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes = []; let n; while ((n = walker.nextNode())) nodes.push(n);
  const map = [];
  for (const p of PERKS) if (th.words && th.words[p.id] && th.words[p.id] !== p.name) map.push([p.name, th.words[p.id]]);
  for (const c of CARDS) if (th.cards && th.cards[c.id] && th.cards[c.id] !== c.name) map.push([c.name, th.cards[c.id]]);
  for (const nd of nodes) { let v = nd.nodeValue; for (const [a, b] of map) if (v.includes(a)) v = v.split(a).join(b); if (v !== nd.nodeValue) nd.nodeValue = v; }
}

// click actions for v4
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-a]'); if (!b) return;
  const a = b.dataset.a, ds = b.dataset;
  if (a === 'super') armSuper(ds.k);
  else if (a === 'ult') fireUlt();
  else if (a === 'atksuper') fireAtkSuper();
  else if (a === 'statstog') { P.settings.showStats = !showStats(); saveNow(); G.dirtyUi = true; refreshV4Bar(true); if (G.selTower) rebuildActions(); }
  else if (a === 'claimq') claimQuest(+ds.i, false);
  else if (a === 'claimb') claimQuest(+ds.i, true);
  else if (a === 'reroll') rerollQuest(+ds.i);
  else if (a === 'login') { const r = claimLogin(); if (r) rewardPop('Day ' + r.streak + ' streak: +' + r.rw.xp + ' XP' + (r.cards.length ? ' + card' : '')); showScreen('quests'); }
  else if (a === 'fmode') { focusCfg().mode = ds.v; saveNow(); showScreen('focus'); }
  else if (a === 'fexam') { const f = focusCfg(); if (f.exams.includes(ds.v)) { if (f.exams.length > 1) f.exams = f.exams.filter((x) => x !== ds.v); } else f.exams.push(ds.v); f.domains = f.domains.filter((k) => f.exams.includes(k.split('|')[0])); if (Array.isArray(f.noneExams)) f.noneExams = f.noneExams.filter((k) => f.exams.includes(k)); saveNow(); showScreen('focus'); }
  else if (a === 'fdom') { const f = focusCfg(); f.domains = f.domains.includes(ds.v) ? f.domains.filter((x) => x !== ds.v) : f.domains.concat([ds.v]); saveNow(); showScreen('focus'); }
  else if (a === 'facctoggle') { focusOpenA2[ds.v] = !focusOpenA2[ds.v]; showScreen('focus'); }
  else if (a === 'fgrp') {
    const f = focusCfg(); if (!Array.isArray(f.noneExams)) f.noneExams = [];
    const [c, key] = [ds.v.slice(0, ds.v.indexOf('|')), ds.v.slice(ds.v.indexOf('|') + 1)];
    const grp = topicGroupsA2(c).find((x) => x.key === key);
    if (grp) {
      if (f.noneExams.includes(c)) { f.noneExams = f.noneExams.filter((x) => x !== c); f.domains = f.domains.filter((k) => !k.startsWith(c + '|')); }
      const picked = grp.keys.some((k) => f.domains.includes(k));
      f.domains = picked ? f.domains.filter((k) => !grp.keys.includes(k)) : f.domains.concat(grp.keys.filter((k) => !f.domains.includes(k)));
      if (!f.domains.some((k) => k.startsWith(c + '|')) && picked) { /* all deselected -> all topics for this exam */ }
    }
    saveNow(); showScreen('focus');
  }
  else if (a === 'fall') { const f = focusCfg(); if (!Array.isArray(f.noneExams)) f.noneExams = []; f.noneExams = f.noneExams.filter((x) => x !== ds.v); f.domains = f.domains.filter((k) => !k.startsWith(ds.v + '|')); if (!f.exams.includes(ds.v)) f.exams.push(ds.v); saveNow(); showScreen('focus'); }
  else if (a === 'fnone') { const f = focusCfg(); if (!Array.isArray(f.noneExams)) f.noneExams = []; f.domains = f.domains.filter((k) => !k.startsWith(ds.v + '|')); if (!f.noneExams.includes(ds.v)) f.noneExams.push(ds.v); saveNow(); showScreen('focus'); }
  else if (a === 'freset') { P.settings.focus = { mode: 'mixed', exams: EXAMS.map((e) => e[0]), domains: [], noneExams: [] }; saveNow(); showScreen('focus'); }
  if (a === 'set' && (ds.k === 'gfx')) { FXQ.autoLow = false; applyQuality(); }
  if (a === 'set' || a === 'mute') { audioVol(); }
  setTimeout(() => { if (!screenEl.hidden) applyThemeWords(screenEl); if (!modalEl.hidden) applyThemeWords(modalCard); }, 0);
});
document.addEventListener('click', (ev) => { const b = ev.target.closest('[data-a="ans"],[data-a="qdone"]'); if (b) setTimeout(() => questEvent('answer'), 0); });

// quality auto-drop: if average frame work stays high for a while
let slowAccum = 0, slowFrames = 0;
function qualityWatch(ms) {
  if (!FXQ.high) return;
  slowFrames++; if (ms > 14) slowAccum++;
  if (slowFrames >= 180) { if (slowAccum > 90) { FXQ.autoLow = true; applyQuality(); toast('Graphics lowered to keep things smooth', '#8f9dca'); } slowFrames = 0; slowAccum = 0; }
}

// ============================================================ v4: d20 combat (data-driven; tune D20)
const D20 = {
  tnBase: 8, tierBonus: 2, cardBonus: 1, toHitCap: 8, round: 1.0,
  attacksPerRound: [[1], [1, 2], [2]],      // crit-chart triggers per 1 s round, by tier (T2 alternates 1, 2 = 3/2)
  attacksLabel: ['1', '3/2', '2'],
  fumblesPerRound: 1,                       // fumble checks per round, every tier
  fumbleRerollTier: 2,                      // tier index 2 = T3: re-roll the fumble roll once, keep the better
  crit: [            // second d20 on a natural 20: [maxRoll, multiplier, stun, popup]
    [10, 2, 0, 'NAT 20!'], [15, 3, 0, 'x3!'], [19, 4, 0.5, 'x4!'], [20, 0, 1.0, 'INSTANT KILL!']],
  fumbleJam: [2, 5], jamTime: 3, bigJam: 6, refund: 0.5,
  dmgComp: 1.42,     // defender tower damage compensation for misses (rolls on)
  atkComp: 1.42,     // attacker-side unit damage vs defenses compensation for d20 misses (same as defender dmgComp)
  hpComp: 0.9,       // attacker-side: AI defenses hit less often, so player units get less HP pressure compensation
};
const D20_TOGGLES = [
  ['d20Hit', 'd20 hit rolls', true], ['critChart', 'Crit chart', true], ['doubleKill', 'Instant kill on double 20', true],
  ['bossKill', 'Boss instant kill', false], ['fumbles', 'Fumbles', true], ['fumbleDestroy', 'Fumble can destroy towers', true],
  ['rollPopups', 'Show roll popups', true]];
function d20On(k) { const d = D20_TOGGLES.find((x) => x[0] === k); const v = P.settings[k]; return v === undefined ? d[2] : !!v; }
let D20_RNG = Math.random, D20_FORCE = null;   // tests: seed or force rolls
function d20() { if (D20_FORCE && D20_FORCE.length) return D20_FORCE.shift(); return 1 + Math.floor(D20_RNG() * 20); }
function d20Pop(x, y, txt, col) { if (d20On('rollPopups')) floatText(x, y, txt, col); }
function d20ToHit(tier, cards) { return Math.min(D20.toHitCap, D20.tierBonus * tier + D20.cardBonus * (cards || 0)); }
function towerToHit(t) { return d20ToHit(t.tier, G.cards.dmg || 0); }
function enemyToHit(e) { return d20ToHit((G.tier && G.tier[e.type]) || 0, G.cards.asiege || 0); }
function enemyArmor(e) { return G.armorStripped && !G.atk ? 0 : (e.armor || 0); }
function hitChance(toHit, armor) {   // nat 1 always misses, nat 20 always hits
  let n = 0; for (let r = 2; r <= 19; r++) if (r + toHit >= D20.tnBase + armor) n++;
  return (n + 1) / 20;
}
// returns {hit, mul, stun, kill} ; src is the tower (defender) or enemy unit (attacker) that attacks
function d20Attack(src, armor, x, y, isBossTarget) {
  if (!d20On('d20Hit')) return { hit: true, mul: 1 };
  const toHit = src.d20Enemy ? enemyToHit(src) : towerToHit(src);
  const r = d20();
  const tier = src.d20Enemy ? ((G.tier && G.tier[src.type]) || 0) : (src.tier || 0);
  const rnd = Math.floor(G.t / D20.round);
  if (src.d20Rnd !== rnd) { src.d20Rnd = rnd; src.d20Crits = 0; src.d20Fum = 0; }
  const seq = D20.attacksPerRound[Math.min(tier, D20.attacksPerRound.length - 1)];
  const specialOk = (src.d20Crits || 0) < seq[rnd % seq.length];
  if (r === 20) {
    if (!specialOk || !d20On('critChart')) { d20Pop(x, y - 0.5, 'NAT 20!', '#ffd24a'); return { hit: true, mul: d20On('critChart') ? 1 : 2 }; }
    src.d20Crits = (src.d20Crits || 0) + 1;
    const c = d20();
    const row = D20.crit.find((k) => c <= k[0]);
    if (row[1] === 0) {
      const insta = d20On('doubleKill') && (!isBossTarget || d20On('bossKill'));
      d20Pop(x, y - 0.5, insta ? 'INSTANT KILL!' : 'NAT 20! x2', '#ff5d7a');
      return insta ? { hit: true, kill: true, mul: 1 } : { hit: true, mul: isBossTarget ? 1 : 2, bossPct: isBossTarget ? 0.10 : 0, stun: 1.0 };
    }
    d20Pop(x, y - 0.5, row[3], '#ffd24a');
    return { hit: true, mul: row[1], stun: row[2] };
  }
  if (r === 1) {
    const fumOk = (src.d20Fum || 0) < D20.fumblesPerRound;
    if (!fumOk || !d20On('fumbles')) { d20Pop(x, y - 0.4, 'NAT 1', '#8f9dca'); return { hit: false }; }
    src.d20Fum = (src.d20Fum || 0) + 1;
    let f = d20();
    if (tier >= D20.fumbleRerollTier) f = Math.max(f, d20());   // veteran steadiness
    if (f >= D20.fumbleJam[0] && f <= D20.fumbleJam[1]) { d20Fumble(src, D20.jamTime, false); return { hit: false }; }
    if (f === 1) {
      const g = d20();
      if (g === 1 && d20On('fumbleDestroy')) { d20Fumble(src, 0, true); return { hit: false }; }
      d20Fumble(src, D20.bigJam, false); return { hit: false };
    }
    d20Pop(x, y - 0.4, 'NAT 1', '#8f9dca'); return { hit: false };
  }
  return { hit: r + toHit >= D20.tnBase + armor, mul: 1 };
}
function d20Fumble(src, jam, destroy) {
  if (src.d20Enemy) {   // attacker-side unit
    if (destroy) { d20Pop(src.x, src.y - 0.5, 'NAT 1! unit destroyed', '#ff5d7a'); burst(src.x, src.y, '#888', 18, 3); ring(src.x, src.y, 0.8, '#ff8a3c'); src.hp = 0; kill(src); }
    else { src.stun = Math.max(src.stun || 0, jam); d20Pop(src.x, src.y - 0.5, 'NAT 1! jammed ' + jam + ' s', '#8f9dca'); }
    return;
  }
  if (destroy && !src.destroyed) {
    src.destroyed = true; src.dead = 12; src.hp = 0;
    const refund = Math.floor((src.invested || 0) * D20.refund); if (!G.atk) G.coins += refund;
    burst(src.x, src.y, '#888888', 22, 3); burst(src.x, src.y, '#ff8a3c', 14, 4); ring(src.x, src.y, 1.0, '#ff5d7a'); G.shake = 0.3; sfx('explode');
    d20Pop(src.x, src.y - 0.6, 'NAT 1! tower destroyed' + (!G.atk ? ' +' + refund : ''), '#ff5d7a');
  } else { src.locked = Math.max(src.locked || 0, jam); d20Pop(src.x, src.y - 0.6, 'NAT 1! tower jammed ' + jam + ' s', '#8f9dca'); }
}
function d20Apply(e, res) {
  if (res.stun && e.active) e.stun = Math.max(e.stun || 0, res.stun);
  if (res.kill && e.active) { if (e.boss && !d20On('bossKill')) return; e.hp = 0; kill(e); }
  else if (res.bossPct && e.active) { e.hp -= e.maxHp * res.bossPct; if (e.hp <= 0) kill(e); }
}
function d20MissFx(x, y) { sparks(x, y, '#8f9dca', 2); }


// d20 stats line + settings/pause toggles
function d20AvgMul() {   // expected damage multiplier from the crit chart, per natural 20
  if (!d20On('critChart')) return 2;
  let m = 0, prev = 0;
  for (const [mx, mul] of D20.crit) { const p = (mx - prev) / 20; prev = mx; m += p * (mul || (d20On('doubleKill') ? 6 : 2)); }
  return m;
}
function d20StatsText(type, tier) {
  if (!showStats() || !d20On('d20Hit')) return '';
  if (TRAPS.includes(type) || type === 'slow' || type === 'tank') return ' \u00b7 auto-hit (no d20 roll)';
  const th = d20ToHit(tier, G ? (G.cards.dmg || 0) : 0);
  const hb = hitChance(th, 0), hh = hitChance(th, 4);
  let txt = ' \u00b7 toHit +' + th + ' \u00b7 Hit ' + Math.round(hb * 100) + '% vs Basic, ' + Math.round(hh * 100) + '% vs Heavy \u00b7 crit 5% · Attacks/round: ' + D20.attacksLabel.join(', ') + ' (this tier ' + D20.attacksLabel[Math.min(tier, 2)] + ')';
  const u = UNITS[type] || V4_UNITS[type];
  if (u && u.dmg && u.rate) {
    const dmg = u.dmg[tier] * dmgMul();
    const eff = (h, armor) => { const per = Math.max(dmg * 0.25, dmg - armor); return ((h - 0.05) * per + 0.05 * per * d20AvgMul()) * u.rate[tier]; };
    txt += ' \u00b7 eff. DPS ' + Math.round(eff(hb, 0)) + ' vs Basic, ' + Math.round(eff(hh, 4)) + ' vs Heavy';
  }
  return txt;
}
function d20TogglesHtml() {
  return '<div class="set" id="setD20"><div class="lbl">d20 combat</div>' + D20_TOGGLES.map(([k, l]) => '<div class="row" style="margin-top:4px"><span class="grow" style="font-size:13px">' + l + '</span>' + seg(k, [['true', 'On'], ['false', 'Off']]) + '</div>').join('') + '</div>';
}
const _towerStatsD20 = towerStats;
towerStats = function (t) { return _towerStatsD20(t) + d20StatsText(t.type, t.tier); };
const _armedStatsD20 = armedStats;
armedStats = function (k) { return _armedStatsD20(k) + d20StatsText(k, 0); };
const _settingsV4Html = settingsV4Html;
settingsV4Html = function () { return _settingsV4Html() + d20TogglesHtml(); };
const _showPause = showPause;
showPause = function () {
  _showPause();
  const btns = modalCard.querySelector('.btns');
  const d = document.createElement('details'); d.className = 'd20pause'; d.innerHTML = '<summary>Dice rules</summary>' + d20TogglesHtml();
  if (btns) modalCard.insertBefore(d, btns); else modalCard.appendChild(d);
};

window.__D20 = { on: (k) => d20On(k),
  hitChance, toHit: d20ToHit, pause: () => showPause(), stats: (t) => towerStats(t),
  reset: () => { const t = G.towers[0]; if (t) { t.d20Rnd = -1; t.d20Crits = 0; t.d20Fum = 0; } },
  attack: (rolls, boss) => { D20_FORCE = rolls.slice(); const t = G.towers[0]; const r = d20Attack(t, 0, t.x, t.y, boss); D20_FORCE = null; return r; },
};

// ---------- forced d20 modifiers from daily quests ----------
let PENDING_FORCED = null;   // { quest, forced } chosen from the quest card; consumed by the next mission start
function forcedText(f) {
  return '<div style="font-size:12px;margin-top:2px">' + Object.keys(f).map((k) => { const d = D20_TOGGLES.find((x) => x[0] === k); return '<span class="badge" style="margin:2px 3px 0 0;display:inline-block">\u{1F512} ' + esc(d ? d[1] : k) + ': ' + (f[k] ? 'ON' : 'OFF') + '</span>'; }).join('') + '</div>';
}
function forcedKey(k) { return !!(G && G.forced && k in G.forced && G.state !== 'done'); }
const _d20OnMod = d20On;
d20On = function (k) { if (G && G.forced && k in G.forced) return !!G.forced[k]; return _d20OnMod(k); };
const _startMissionMod = startMission;
startMission = function (m, snap, side) {
  const pend = PENDING_FORCED; PENDING_FORCED = null;
  _startMissionMod(m, snap, side);
  const f = snap && snap.forced ? snap.forced : pend;
  if (f) { G.forced = Object.assign({}, f.forced); G.forcedQuest = f.quest; toast('Modifier run: ' + (QUEST_BY_ID[f.quest] ? QUEST_BY_ID[f.quest].text() : f.quest), '#c084fc'); }
};
const _takeSnapshotMod = takeSnapshot;
takeSnapshot = function () { _takeSnapshotMod(); if (P.snapshot && G && G.forced) P.snapshot.forced = { quest: G.forcedQuest, forced: G.forced }; };
const _endMissionMod = endMission;
endMission = function (won) { const had = G && G.forced; _endMissionMod(won); if (had && G) { G.forcedDone = G.forced; G.forced = null; } };
const _quitMod = quitToMenu;
quitToMenu = function () { if (G) { G.forced = null; G.forcedQuest = null; } PENDING_FORCED = null; return _quitMod.apply(this, arguments); };
// lock forced toggles in settings/pause
const _segMod = seg;
seg = function (k, opts) {
  let h = _segMod(k, opts);
  if (forcedKey(k)) {
    const on = !!G.forced[k];
    h = '<div class="seg grow d20locked" aria-disabled="true" title="Forced by modifier quest">' + opts.map(([v]) => '<button class="' + ((v === 'true') === on ? 'on' : '') + '" disabled style="opacity:.55">\u{1F512} ' + (v === 'true' ? 'On' : 'Off') + '</button>').join('') + '</div>';
  }
  return h;
};
const _showPauseMod = showPause;
showPause = function () {
  _showPauseMod();
  if (G && G.forced) {
    const b = document.createElement('div'); b.className = 'modbadge'; b.style.cssText = 'margin:6px 0;padding:6px 8px;border:1px solid #c084fc;border-radius:8px;font-size:12px';
    b.innerHTML = '<b style="color:#c084fc">\u{1F3B2} Modifier: ' + esc(QUEST_BY_ID[G.forcedQuest] ? QUEST_BY_ID[G.forcedQuest].text() : '') + '</b>' + forcedText(G.forced);
    const h3 = modalCard.querySelector('h3'); if (h3) h3.after(b); else modalCard.prepend(b);
  }
};
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-a="playmod"]'); if (!b) return;
  const q = dailyState().quests[+b.dataset.i]; const def = q && QUEST_BY_ID[q.id]; if (!def || !def.forced) return;
  PENDING_FORCED = { quest: q.id, forced: def.forced };
  showScreen('home'); toast('Pick a mission. Modifier applies to that run: ' + def.text(), '#c084fc');
});


// ---------- v4 polish: coin fly-ups, XP fly-ups, rarity frames, boss telegraph ----------
const flyUps = [];
function coinFly(x, y, n) {
  if (flyUps.length >= 24) flyUps.shift();
  flyUps.push({ x, y, t: 0, T: 0.7, kind: 'coin', tx: 1.2, ty: -0.6 });
}
function xpFly(text) {
  const m = /^\+(\d+)\s*XP/.exec(text);
  const val = m ? +m[1] : 0;
  if (val > 0) {
    for (let i = flyUps.length - 1; i >= 0; i--) {
      const f = flyUps[i];
      if (f.kind === 'xp' && f.t < 0.5 && f.xpVal > 0) {
        f.xpVal += val; f.text = '+' + f.xpVal + ' XP'; f.t = 0; return;
      }
    }
  }
  if (flyUps.length >= 24) flyUps.shift();
  flyUps.push({ x: 4.5, y: 6, t: 0, T: 1.1, kind: 'xp', text, xpVal: val });
}
const _gainXpFly = gainXp;
gainXp = function (n) { const before = P.level; _gainXpFly(n); if (G && screenEl.hidden && G.state !== 'done' && n > 0) xpFly('+' + n + ' XP'); };
function updateFlyUps(dt) { if (G) G.flyN = flyUps.length; for (let i = flyUps.length - 1; i >= 0; i--) { flyUps[i].t += dt; if (flyUps[i].t >= flyUps[i].T) flyUps.splice(i, 1); } }
function drawFlyUps(ctx) {
  if (typeof eyeHidden452 !== 'undefined' && eyeHidden452) return;
  for (const f of flyUps) {
    const k = f.t / f.T;
    if (f.kind === 'coin') {
      const x = (f.x + (f.tx - f.x) * k * 0.3) * tile, y = (f.y - 0.3 - k * 1.2) * tile;
      ctx.globalAlpha = 1 - k * k;
      ctx.fillStyle = '#ffd24a'; ctx.beginPath(); ctx.arc(x, y, tile * 0.16, 0, 7); ctx.fill();
      ctx.strokeStyle = '#a8740a'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = '#fff3b0'; ctx.beginPath(); ctx.arc(x - tile * 0.05, y - tile * 0.05, tile * 0.05, 0, 7); ctx.fill();
    } else {
      ctx.globalAlpha = 1 - k;
      ctx.fillStyle = '#9fe6ff'; ctx.font = 'bold ' + Math.round(tile * 0.42) + 'px system-ui'; ctx.textAlign = 'center';
      ctx.fillText(f.text, f.x * tile, (f.y - k * 1.5) * tile);
    }
  }
  ctx.globalAlpha = 1;
}


// ============================================================ v4.1: daily puzzle, chiptune music, test mode, vivid heroes
// ---------- daily puzzle mission ----------
function puzzleRng(key) {
  const s = 'puzzle|' + key;
  let hsh = 2166136261; for (const c of s) { hsh ^= c.charCodeAt(0); hsh = Math.imul(hsh, 16777619); }
  const rnd = mulberry(hsh >>> 0); for (let w = 0; w < 4; w++) rnd(); return rnd;
}
const PUZZLE_POOLS = [
  ['rapid', 'splash', 'slow'], ['rapid', 'tesla', 'freeze'], ['splash', 'tesla', 'mine'], ['rapid', 'fire', 'tank'],
  ['splash', 'slow', 'fire'], ['tesla', 'freeze', 'fire'], ['rapid', 'splash', 'mine'], ['rapid', 'slow', 'tesla'],
  ['splash', 'tank', 'freeze'], ['rapid', 'splash', 'tesla'],
];
const PUZZLE_TWISTS = {
  fast:   { name: 'Fast enemies', desc: 'Enemies move 30% faster' },
  armor:  { name: 'Armored wave', desc: 'Every enemy gets +2 armor' },
  nosell: { name: 'No selling', desc: 'Towers and traps cannot be sold' },
  bosshp: { name: 'Tough boss', desc: 'Boss has +50% HP' },
};
const PUZZLE_XP = 100;
function puzzleFor(key) {
  key = key || dayKey();
  const rnd = puzzleRng(key), pick = (a) => a[(rnd() * a.length) | 0];
  const th = pick(THEMES);
  const src = pick(th.missions.filter((m) => m.day >= 3 && m.day <= 6));
  const day = 4 + ((rnd() * 2) | 0), waves = 8;
  const pool = pick(PUZZLE_POOLS).slice();
  const budget = 620;   // v4.5.2: +200 so leaked enemies and bosses that loop back stay beatable
  const forced = {}; for (const [k] of D20_TOGGLES) forced[k] = rnd() < 0.5;
  if (!forced.d20Hit) { forced.critChart = false; forced.doubleKill = false; forced.fumbles = false; }
  const tw = Object.keys(PUZZLE_TWISTS), twists = [tw.splice((rnd() * tw.length) | 0, 1)[0]];
  if (rnd() < 0.5) twists.push(tw.splice((rnd() * tw.length) | 0, 1)[0]);
  const m = Object.assign({}, src, { day, waves, boss: true, finale: false, puzzleDay: key, name: 'Daily Puzzle: ' + src.name });
  return { key, theme: th.id, mapId: src.id, mapName: src.name, themeName: th.name, day, waves, pool, budget, forced, twists, m };
}
function puzzleState() {
  const D = dailyState();
  if (!D.puzzle) D.puzzle = { clearedDay: null, streak: 0, best: 0, tries: 0, triesDay: null, total: 0 };
  return D.puzzle;
}
function puzzleStreakNow() { const S = puzzleState(); if (!S.clearedDay) return 0; const gap = dayNum(dayKey()) - dayNum(S.clearedDay); return gap <= 1 ? S.streak : 0; }
function puzzleRulesHtml(pz) {
  const tw = pz.twists.map((k) => '<span class="badge" style="margin:2px 3px 0 0;display:inline-block;border-color:#ff9f43;color:#ff9f43">' + esc(PUZZLE_TWISTS[k].name) + '</span>').join('');
  return '<div style="font-size:12px;margin-top:4px">Map: <b>' + esc(pz.themeName) + ' \u00b7 ' + esc(pz.mapName) + '</b> \u00b7 ' + pz.waves + ' waves, boss on wave ' + pz.waves + '</div>' +
    '<div style="font-size:12px">Budget: <b>' + pz.budget + ' coins</b> to start (kills and wave clears still pay)</div>' +
    '<div style="font-size:12px">Allowed: <b>' + pz.pool.map((k) => { const bt = THEME_BY_ID[pz.theme]; return esc(bt && bt.build && bt.build[k] ? bt.build[k].name : k); }).join(', ') + '</b></div>' +
    '<div style="font-size:12px;margin-top:2px">Twists: ' + tw + '</div>' + forcedText(pz.forced);
}
function puzzleCardHtml() {
  const pz = puzzleFor(dayKey()), S = puzzleState(), done = S.clearedDay === dayKey();
  return '<div class="card puzzlecard" id="puzzleCard" style="border-color:#ff9f43;margin-top:10px"><div class="row"><div class="grow"><b>\u{1F9E9} Daily Puzzle \u00b7 ' + esc(pz.key) + '</b> ' +
    (done ? '<span class="badge" style="background:#124d33;color:#9dffc4">cleared</span>' : '') +
    '<div class="muted" style="font-size:12px">Puzzle streak: ' + puzzleStreakNow() + ' day' + (puzzleStreakNow() === 1 ? '' : 's') + ' \u00b7 best ' + (S.best || 0) + '</div></div>' +
    '<button class="' + (done ? '' : 'gold') + '" data-a="puzzle">' + (done ? 'Replay' : 'Start') + '</button></div>' +
    puzzleRulesHtml(pz) +
    '<div class="muted" style="font-size:12px;margin-top:4px">First clear today: +' + PUZZLE_XP + ' XP + Rare card. Retries allowed. Rules are fixed for the day.</div></div>';
}
let PENDING_PUZZLE = null;
function startPuzzle(snap) {
  // v5.1.0-alpha.1: Weekly Puzzle uses its own key ('W<week>') set by merge_v510.js
  const pz = snap && snap.puzzle ? puzzleFor(snap.puzzle) : puzzleFor(window.__V51_PUZZLE_KEY || dayKey());
  window.__V51_PUZZLE_KEY = null;
  PENDING_PUZZLE = pz;
  const S = puzzleState(); if (!snap) { if (S.triesDay !== pz.key) { S.triesDay = pz.key; S.tries = 0; } S.tries++; }
  startMission(pz.m, snap || null, 'def');
}
const _startMission41 = startMission;
startMission = function (m, snap, side) {
  let pz = PENDING_PUZZLE; PENDING_PUZZLE = null;
  if (!pz && snap && snap.puzzle) pz = puzzleFor(snap.puzzle);
  if (!pz && m && m.puzzleDay) pz = puzzleFor(m.puzzleDay);   // restart / replay
  if (pz) { m = pz.m; PENDING_FORCED = null; }
  _startMission41(m, snap, side);
  if (pz && G) {
    G.puzzle = pz; G.forced = Object.assign({}, pz.forced); G.forcedQuest = 'puzzle';
    if (!snap) G.coins = pz.budget;
    G.dirtyUi = true; rebuildActions(); updateHud(true);
    toast('Daily Puzzle: ' + pz.twists.map((k) => PUZZLE_TWISTS[k].name).join(' + '), '#ff9f43');
  }
};
const _takeSnapshot41 = takeSnapshot;
takeSnapshot = function () { _takeSnapshot41(); if (P.snapshot && G && G.puzzle) P.snapshot.puzzle = G.puzzle.key; };
// allowed pool (puzzle units ignore level locks so the puzzle is fair at any level)
const _unlockInfo41 = unlockInfo;
unlockInfo = function (k) { if (G && G.puzzle && G.state !== 'done' && G.puzzle.pool.includes(k)) return { ok: true, text: '' }; return _unlockInfo41(k); };
const _tryBuild41 = tryBuild;
tryBuild = function (type, c, r) {
  if (G && G.puzzle && !testOn() && !G.puzzle.pool.includes(type)) { toast('Not in today\u2019s puzzle pool', '#ff5d7a'); return false; }
  return _tryBuild41(type, c, r);
};
const _canPlace41 = canPlace;
canPlace = function (type, c, r) { if (G && G.puzzle && !testOn() && !G.puzzle.pool.includes(type)) return 'Not in today\u2019s puzzle pool'; return _canPlace41(type, c, r); };
const _sellTower41 = sellTower;
sellTower = function (t) { if (G && G.puzzle && G.puzzle.twists.includes('nosell')) { toast('No selling in today\u2019s puzzle', '#ff5d7a'); return; } return _sellTower41(t); };
const _rebuildActions41 = rebuildActions;
rebuildActions = function () {
  _rebuildActions41();
  if (G && G.puzzle && !testOn() && !G.atk && !G.selTower) actionsEl.querySelectorAll('[data-k]').forEach((b) => { if (!G.puzzle.pool.includes(b.dataset.k)) { b.classList.add('locked'); b.style.opacity = 0.3; } });
};
// twists on spawns
const _spawnEnemy41 = spawnEnemy;
spawnEnemy = function (type, elite, dist) {
  const e = _spawnEnemy41(type, elite, dist);
  if (e && G && G.puzzle && !G.atk) {
    if (G.puzzle.twists.includes('fast')) e.speed *= 1.3;
    if (G.puzzle.twists.includes('armor')) e.armor = (e.armor || 0) + 2;
  }
  return e;
};
const _spawnBoss41 = spawnBoss;
spawnBoss = function () {
  const e = _spawnBoss41();
  if (e && G && G.puzzle && G.puzzle.twists.includes('bosshp')) { e.maxHp = e.hp = e.maxHp * 1.5; }
  return e;
};
// puzzle end: separate from campaign records
function endPuzzle(won) {
  const pz = G.puzzle, S = puzzleState(), tested = !!(G.tested || P.settings.testMode);
  G.state = 'done'; P.snapshot = null; updateBanner();
  pendingCards.length = 0;
  let xp = 0, cards = [], firstToday = false;
  if (won && !tested && S.clearedDay !== pz.key) {
    firstToday = true;
    S.streak = S.clearedDay && dayNum(pz.key) - dayNum(S.clearedDay) === 1 ? (S.streak || 0) + 1 : 1;
    S.best = Math.max(S.best || 0, S.streak); S.clearedDay = pz.key; S.total = (S.total || 0) + 1;
    xp = PUZZLE_XP; gainXp(xp); cards = grantCards(1, pz.theme, 'def', 'daily puzzle', 'rare');
  } else if (!won && !tested) { xp = 5 * G.wave; gainXp(xp); }
  sfx(won ? 'win' : 'lose');
  saveNow();
  const again = () => { closeModal(); PENDING_PUZZLE = puzzleFor(pz.key); startMission(pz.m, null, 'def'); };
  openModal('<h3>' + (won ? '\u{1F9E9} Daily Puzzle solved!' : 'Puzzle not solved') + '</h3><div class="muted">' + esc(pz.key) + ' \u00b7 ' + esc(pz.themeName) + ' \u00b7 ' + esc(pz.mapName) + '</div>' +
    (won ? '' : '<p class="muted">You cleared ' + G.wave + ' of ' + G.waveN + ' waves. Retry as often as you like.</p>') +
    '<div class="kv"><span>Puzzle XP' + (firstToday ? ' (first clear today)' : '') + '</span><b>+' + xp + '</b></div>' +
    (tested ? '<div class="muted" style="color:#ff9f43">TEST MODE: no XP, cards or streak recorded.</div>' : '') +
    (won && !firstToday && !tested ? '<div class="muted">Today\u2019s puzzle reward was already claimed.</div>' : '') +
    cards.map(cardResultHtml).join('') +
    '<div class="kv"><span>Puzzle streak</span><b>' + puzzleStreakNow() + ' day(s)</b></div>' +
    '<div class="btns">' + (won ? '' : '<button class="pri" data-a="modalbtn" data-v="retry">Retry</button>') + '<button data-a="modalbtn" data-v="menu">' + (window.__V51 ? '← Home' : 'Menu') + '</button></div>',
  (v) => { if (v === 'retry') again(); else { quitToMenu(); if (!window.__V51) showScreen('quests'); } });
  paintHeroCanvases(modalCard);
}
const _endMission41 = endMission;
endMission = function (won) { if (G && G.puzzle) { endPuzzle(won); G.forced = null; return; } return _endMission41(won); };
const _showResults41 = showResults;
// continue button: resume a saved puzzle run with its own rules
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-a="puzzle"]'); if (b) { startPuzzle(); return; }
  const c = ev.target.closest('[data-a="continue"]');
  if (c && P.snapshot && P.snapshot.puzzle) { ev.stopImmediatePropagation(); ev.preventDefault(); const s = P.snapshot; startPuzzle(s); }
}, true);
const _showScreen41 = showScreen;
showScreen = function (s) {
  _showScreen41(s);
  if (s === 'quests') { const h2 = screenEl.querySelector('h2'); const d = document.createElement('div'); d.innerHTML = puzzleCardHtml(); const card = d.firstChild; if (h2) h2.before(card); else screenEl.appendChild(card); }
  if (s === 'home') {
    const grid = screenEl.querySelector('.grid2');
    if (grid && !screenEl.querySelector('#puzzleCard')) { const d = document.createElement('div'); d.innerHTML = puzzleCardHtml(); grid.before(d.firstChild); }
    const snap = P.snapshot; if (snap && snap.puzzle) { const cb = screenEl.querySelector('[data-a="continue"]'); if (cb) cb.textContent = 'Resume Daily Puzzle ' + snap.puzzle + ' \u00b7 wave ' + (snap.wave + 1); }
  }
};

// ---------- test / god mode ----------
const testOn = () => !!P.settings.testMode;
const _unlockInfoT = unlockInfo;
unlockInfo = function (k) { if (testOn()) return { ok: true, text: '' }; return _unlockInfoT(k); };
const _gainXpT = gainXp;
gainXp = function (n) { if (TEST_BLOCK_XP || (G && (G.tested || testOn()))) return; return _gainXpT(n); };
let TEST_BLOCK_XP = false;
const _questEventT = questEvent;
questEvent = function (e, a) { if (G && (G.tested || testOn())) return; return _questEventT(e, a); };
const _startMissionT = startMission;
startMission = function () { _startMissionT.apply(this, arguments); if (G) G.tested = testOn(); };
function markTested() { if (G && testOn()) G.tested = true; }
function testBadge() {
  let b = document.getElementById('testBadge');
  const show = testOn() && G && screenEl.hidden;
  if (!show) { if (b) b.remove(); return; }
  if (!b) { b = document.createElement('div'); b.id = 'testBadge'; b.textContent = 'TEST MODE'; b.style.cssText = 'position:fixed;top:calc(env(safe-area-inset-top,0px) + 44px);left:50%;transform:translateX(-50%);z-index:40;background:#ff9f43;color:#1a0f00;font-weight:900;font-size:11px;padding:2px 8px;border-radius:8px;pointer-events:none;letter-spacing:1px'; document.body.appendChild(b); }
}
setInterval(testBadge, 500);
function testPanelHtml() {
  const on = testOn();
  let h = '<div class="set" id="testPanel" style="margin-top:14px"><div class="lbl">God Mode / Test Mode</div>' + seg('testMode', [['true', 'On'], ['false', 'Off']]) +
    '<div class="hint">Unlocks every tower, trap and super weapon. No XP, quest progress, mission records or puzzle streak while on.</div>';
  if (on && G && G.state !== 'done') {
    const tb = (a, l, extra) => '<button data-a="test" data-v="' + a + '"' + (extra || '') + '>' + l + '</button>';
    h += '<div class="btns" style="flex-wrap:wrap">' + tb('coins', '+1000 coins') + tb('lives', '+10 lives') + tb('max', 'Max selected tower') + tb('skip', 'Skip wave') + tb('boss', 'Jump to boss wave') + tb('spawnboss', 'Spawn boss') + tb('ult', 'Fill ultimate') + '</div>' +
      '<div class="row" style="margin-top:6px;gap:6px"><span style="font-size:12px">Jump to wave</span><input id="testWave" type="number" min="1" max="' + G.waveN + '" value="' + Math.min(G.waveN, G.wave + 1) + '" style="width:56px">' + tb('jumpw', 'Go') +
      '<span style="font-size:12px">Day</span><input id="testDay" type="number" min="1" max="12" value="' + G.day + '" style="width:48px">' + tb('jumpd', 'Set') + '</div>';
  }
  return h + '</div>';
}
const _settingsV4T = settingsV4Html;
settingsV4Html = function () { return _settingsV4T() + testPanelHtml(); };
const _showPauseT = showPause;
showPause = function () { _showPauseT(); modalCard.insertAdjacentHTML('beforeend', testPanelHtml()); };
function clearField() { for (const e of enemies) if (e.active) e.active = false; G.boss = null; G.spawnQ = []; G.qi = 0; }
function jumpWave(n) {
  n = Math.max(1, Math.min(G.waveN, n | 0));
  clearField(); G.wave = n - 1; G.state = 'gap'; G.timer = 3; G.paused = false; closeModal();
  updateBanner(); updateHud(true); rebuildActions();
}
document.addEventListener('click', (ev) => {
  const sb = ev.target.closest('[data-a="set"][data-k="testMode"]');
  if (sb) { setTimeout(() => { if (G && testOn()) G.tested = true; testBadge(); if (G && G.paused) showPause(); rebuildActions(); }, 0); return; }
  const b = ev.target.closest('[data-a="test"]'); if (!b || !G) return;
  G.tested = true;
  const v = b.dataset.v;
  if (v === 'coins') G.coins += 1000;
  else if (v === 'lives') G.lives += 10;
  else if (v === 'max') { const t = G.selTower; if (t) { while (t.tier < 2) { const c = G.coins; G.coins += 1e6; upgradeTower(t); G.coins = c; } } else toast('Select a tower first', '#ff5d7a'); }
  else if (v === 'skip') jumpWave(G.wave + 2 > G.waveN ? G.waveN : G.wave + 2);
  else if (v === 'boss') jumpWave(G.waveN);
  else if (v === 'jumpw') { const i = document.getElementById('testWave'); jumpWave(i ? +i.value : 1); }
  else if (v === 'jumpd') { const i = document.getElementById('testDay'); const d = Math.max(1, Math.min(12, +(i && i.value) || G.day)); if (G.m.puzzleDay || G.puzzle) G.m = Object.assign({}, G.m); G.day = d; G.m.day = d; toast('Day scaling set to ' + d, '#ff9f43'); }
  else if (v === 'spawnboss') { if (G.state !== 'wave') startWave(); spawnBoss(); G.paused = false; closeModal(); }
  else if (v === 'ult') { G.ult = 100; G.ultReady = true; G.ultUsed = false; toast('ULTIMATE READY', '#ffd24a'); }
  G.dirtyUi = true; updateHud(true); refreshActionStates();
});
// test runs leave the save clean: no records, stars, mastery or cards
const _endMissionT = endMission;
endMission = function (won) {
  if (!(G && (G.tested || testOn()))) return _endMissionT(won);
  const puzzle = !!G.puzzle;
  const keep = { missions: JSON.stringify(P.missions), atk: JSON.stringify(P.atkMissions), mastery: JSON.stringify(P.mastery || {}), stats2: JSON.stringify(P.stats2), cards: JSON.stringify(P.cards), level: P.level, xp: P.xp, totalXp: P.totalXp, picks: P.pendingPicks, runs: P.runs, pity: P.pity, goals: JSON.stringify(P.goals || {}), sets: JSON.stringify(P.sets || {}) };
  TEST_BLOCK_XP = true;
  G.tested = true;
  _endMissionT(won);
  TEST_BLOCK_XP = false;
  P.missions = JSON.parse(keep.missions); P.atkMissions = JSON.parse(keep.atk); P.mastery = JSON.parse(keep.mastery); P.stats2 = JSON.parse(keep.stats2); P.cards = JSON.parse(keep.cards);
  P.level = keep.level; P.xp = keep.xp; P.totalXp = keep.totalXp; P.pendingPicks = keep.picks; P.runs = keep.runs; P.pity = keep.pity; P.goals = JSON.parse(keep.goals); P.sets = JSON.parse(keep.sets);
  if (R) { R.cards = []; R.xp = 0; R.chestXp = 0; }
  saveNow();
  if (!puzzle) { const h = document.createElement('div'); h.className = 'muted'; h.style.color = '#ff9f43'; h.textContent = 'TEST MODE: no XP, records, cards or quest progress saved.'; modalCard.insertBefore(h, modalCard.querySelector('.btns')); }
};

// ---------- chiptune sequencer (original melodies; style homage only) ----------
const TRACKS = {
  // home: gentle heroic adventure feel, C major, A A B B
  home: { bpm: 112, duty: [0.5, 0.25],
    leadA: 'E5 . G5 A5 G5 . E5 . D5 . E5 G5 E5 . D5 .  C5 . E5 G5 A5 . G5 . E5 . D5 . C5 . . .  F5 . A5 C6 A5 . F5 . E5 . G5 B5 G5 . E5 .  D5 E5 F5 G5 A5 . B5 . C6 . . . G5 . . .',
    leadB: 'G5 . C6 . B5 C6 D6 . C6 . G5 . E5 . G5 .  A5 . C6 . B5 A5 G5 . F5 . G5 . A5 . . .  F5 . A5 . C6 . A5 . G5 . B5 . D6 . B5 .  C6 B5 A5 G5 F5 . D5 . E5 . . . . . . .',
    bassA: 'C3 . G3 . C3 . G3 .  C3 . G3 . C3 . G3 .  F2 . C3 . F2 . C3 .  G2 . D3 . G2 . D3 .',
    bassB: 'C3 . E3 . G3 . E3 .  F2 . A2 . C3 . A2 .  G2 . B2 . D3 . B2 .  C3 . G2 . C3 . . .',
    arpA: 'C5 E5 G5 E5  C5 E5 G5 E5  F4 A4 C5 A4  G4 B4 D5 B4',
    arpB: 'E5 G5 C6 G5  F5 A5 C6 A5  G5 B5 D6 B5  E5 G5 C6 G5',
    drum: 'k . h . s . h h k . h . s . h .' },
  // waves: bouncy arcade, F major / D minor, swung 8ths feel via short notes
  wave: { bpm: 150, duty: [0.25, 0.125],
    leadA: 'F5 . A5 . C6 A5 . F5 G5 . A5 . F5 . . .  D5 . F5 . A5 F5 . D5 E5 . F5 . D5 . . .  Bb4 . D5 . F5 D5 . Bb4 C5 . D5 . Bb4 . . .  C5 D5 E5 F5 G5 . E5 . F5 . . . C5 . . .',
    leadB: 'A5 . . G5 A5 . C6 . A5 . G5 . F5 . G5 .  A5 . . G5 A5 . D6 . C6 . A5 . G5 . . .  Bb5 . . A5 Bb5 . D6 . C6 . Bb5 . A5 . G5 .  F5 G5 A5 Bb5 C6 . A5 . G5 . E5 . F5 . . .',
    bassA: 'F2 . F3 . C3 . F3 .  D2 . D3 . A2 . D3 .  Bb1 . Bb2 . F2 . Bb2 .  C2 . C3 . G2 . C3 .',
    bassB: 'F2 . C3 . F2 . C3 .  D2 . A2 . D2 . A2 .  Bb1 . F2 . Bb1 . F2 .  C2 . G2 . C2 . C3 .',
    arpA: 'F4 A4 C5 A4  D4 F4 A4 F4  Bb3 D4 F4 D4  C4 E4 G4 E4',
    arpB: 'C5 F5 A5 F5  A4 D5 F5 D5  D5 F5 Bb5 F5  E5 G5 C6 G5',
    drum: 'k . h s . h k . k . h s . h s h' },
  // boss: driving minor, D minor
  boss: { bpm: 168, duty: [0.125, 0.25],
    leadA: 'D5 D5 . F5 A5 . F5 . E5 . D5 . C#5 . E5 .  D5 D5 . F5 A5 . D6 . C6 . A5 . Bb5 . A5 .  G5 . Bb5 . D6 . Bb5 . A5 . G5 . F5 . E5 .  F5 . E5 . D5 . C#5 . D5 . . . A4 . . .',
    leadB: 'A5 . A5 Bb5 A5 . F5 . G5 . G5 A5 G5 . E5 .  F5 . F5 G5 F5 . D5 . E5 . C#5 . E5 . G5 .  Bb5 . A5 . G5 . F5 . E5 . F5 . G5 . A5 .  Bb5 A5 G5 F5 E5 . C#5 . D5 . . . . . . .',
    bassA: 'D2 D2 D3 D2 D2 D2 D3 D2  D2 D2 D3 D2 C#2 C#2 C#3 C#2  G1 G1 G2 G1 G1 G1 G2 G1  A1 A1 A2 A1 A1 A2 C#3 E3',
    bassB: 'D2 D3 D2 D3 F2 F3 F2 F3  Bb1 Bb2 Bb1 Bb2 D2 D3 D2 D3  G1 G2 G1 G2 Bb1 Bb2 Bb1 Bb2  A1 A2 A1 A2 C#2 C#3 E3 C#3',
    arpA: 'D4 F4 A4 F4  C#4 E4 A4 E4  D4 G4 Bb4 G4  C#4 E4 A4 E4',
    arpB: 'A4 D5 F5 D5  Bb4 D5 F5 D5  G4 Bb4 D5 Bb4  A4 C#5 E5 C#5',
    drum: 'k . h s k k h s k . h s k k s s' },
};
const JINGLES = {
  win:  { bpm: 140, lead: 'C5 E5 G5 C6 . G5 C6 . E6 . . . . . . .', bass: 'C3 . . . G2 . . . C3 . . . . . . .', drum: 'k . . s . . k s . . . . . . . .' },
  lose: { bpm: 100, lead: 'G4 . Eb4 . C4 . . . Bb3 . . . G3 . . .', bass: 'C3 . . . Ab2 . . . G2 . . . . . . .', drum: 'k . . . s . . . k . . . . . . .' },
};
const NN = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function tokMidi(t) { if (!t || t === '.') return 0; const m = /^([A-G])([#b]?)(-?\d)$/.exec(t); if (!m) return 0; return 12 * (+m[3] + 1) + NN[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); }
const SEQ_CACHE = {};
function seqOf(str) { if (!SEQ_CACHE[str]) SEQ_CACHE[str] = str.trim().split(/\s+/).map(tokMidi); return SEQ_CACHE[str]; }
function drumOf(str) { return str.trim().split(/\s+/); }
let PW = {};
function pulseWave(duty) {
  if (PW[duty]) return PW[duty];
  const n = 40, re = new Float32Array(n), im = new Float32Array(n);
  for (let k = 1; k < n; k++) re[k] = (2 / (k * Math.PI)) * Math.sin(Math.PI * k * duty);
  return (PW[duty] = ac.createPeriodicWave(re, im));
}
function chipNote(midi, t, d, duty, vol, slide) {
  const o = ac.createOscillator(), g = ac.createGain();
  if (duty === 'tri') o.type = 'triangle'; else if (duty === 'sq') o.type = 'square'; else o.setPeriodicWave(pulseWave(duty));
  o.frequency.setValueAtTime(mtof(midi), t); if (slide) o.frequency.exponentialRampToValueAtTime(mtof(slide), t + d);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.006); g.gain.setValueAtTime(vol, t + d * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g).connect(musicG); o.start(t); o.stop(t + d + 0.03);
}
function chipDrum(kind, t) {
  if (kind === 'k') { chipNote(48, t, 0.11, 'tri', 0.55, 26); return; }
  const src = ac.createBufferSource(); src.buffer = noiseBuf; const f = ac.createBiquadFilter(), g = ac.createGain();
  const d = kind === 's' ? 0.13 : 0.035;
  f.type = kind === 's' ? 'bandpass' : 'highpass'; f.frequency.value = kind === 's' ? 1800 : 7000;
  g.gain.setValueAtTime(kind === 's' ? 0.22 : 0.07, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  src.connect(f).connect(g).connect(musicG); src.start(t); src.stop(t + d + 0.02);
}
let CHIP = { track: null, step: 0, next: 0, jing: null, jingStep: 0, jingNext: 0 };
function wantTrack() {
  if (!G || !screenEl.hidden) return 'home';
  if (G.state === 'done') return 'home';
  if ((G.boss && G.boss.active) || (G.wave + 1 >= G.waveN && G.state === 'wave')) return 'boss';
  return 'wave';
}
function playSeqStep(T, step, t, spb, total) {
  const len = seqOf(T.leadA).length;            // 64 steps = 4 bars
  const bar = Math.floor(step / 16) % 4, inB = Math.floor(step / len) % 2 === 1;
  const s = step % len;
  const lead = seqOf(inB ? T.leadB : T.leadA), bass = seqOf(inB ? T.bassB : T.bassA), arp = seqOf(inB ? T.arpB : T.arpA);
  const duty = T.duty[inB ? 1 : 0];
  // lead: hold a note until the next one ('.' = sustain unless the previous was a rest marker)
  const n = lead[s];
  if (n) { let hold = 1; while (hold < 4 && s + hold < len && !lead[s + hold]) hold++; chipNote(n, t, spb * hold * 0.9, duty, 0.11); }
  const b = bass[step % bass.length ? step % bass.length : 0];
  if (b) chipNote(b, t, spb * 0.85, 'tri', 0.28);
  const a = arp[(bar * 4 + (step % 4)) % arp.length ? (bar * 4 + (step % 4)) % arp.length : 0];
  if (a && step % 2 === 1) chipNote(a, t, spb * 0.8, 0.125, 0.035);
  const dr = drumOf(T.drum), dk = dr[step % dr.length];
  if (dk !== '.') chipDrum(dk, t);
}
musicTick = function () {
  if(window.SpinnerAudio){musicTheme=wantTrack();return;}
  if (!ac || !musicTheme) return;
  const audible = !P.settings.mute && (P.settings.volMusic ?? 45) > 0;
  if (CHIP.jing) {
    const J = JINGLES[CHIP.jing], spb = 60 / J.bpm / 4, lead = seqOf(J.lead), bass = seqOf(J.bass), dr = drumOf(J.drum);
    while (CHIP.jingNext < ac.currentTime + 0.25 && CHIP.jingStep < lead.length) {
      const s = CHIP.jingStep, t = CHIP.jingNext;
      if (audible) { if (lead[s]) chipNote(lead[s], t, spb * 1.8, 0.5, 0.12); if (bass[s]) chipNote(bass[s], t, spb * 2.5, 'tri', 0.28); if (dr[s] !== '.') chipDrum(dr[s], t); }
      CHIP.jingNext += spb; CHIP.jingStep++;
    }
    if (CHIP.jingStep >= lead.length && ac.currentTime > CHIP.jingNext) { CHIP.jing = null; CHIP.next = ac.currentTime + 0.05; }
    return;
  }
  const want = wantTrack();
  if (want !== CHIP.track) { CHIP.track = want; CHIP.step = 0; }
  musicTheme = want;
  const T = TRACKS[want], spb = 60 / T.bpm / 4, total = seqOf(T.leadA).length * 2;
  if (CHIP.next < ac.currentTime - 1) CHIP.next = ac.currentTime + 0.05;
  while (CHIP.next < ac.currentTime + 0.25) {
    if (audible) playSeqStep(T, CHIP.step % total, CHIP.next, spb, total);
    CHIP.next += spb; CHIP.step = (CHIP.step + 1) % total;
  }
};
function playJingle(k) { if(window.SpinnerAudio)return; if (!ac) return; CHIP.jing = k; CHIP.jingStep = 0; CHIP.jingNext = ac.currentTime + 0.05; }
const _sfx41 = sfx;
sfx = function (k) { _sfx41(k); if ((k === 'win' || k === 'lose') && ac && !P.settings.mute) { try { playJingle(k); } catch (e) { /* ignore */ } } };
startMusic = function () {
  musicTheme = wantTrack();
  if (!ac) return;
  if (!musicTimer) { CHIP.next = ac.currentTime + 0.1; musicTimer = setInterval(musicTick, 60); }
};

// ============================================================ beta.8k recorded audio bridge
const audioGameProvider=()=>{
 const visible=id=>{const e=document.getElementById(id);return !!e && !e.hidden && e.getClientRects().length>0;};
 let track='home',owner=null;
 if(G && (screenEl.hidden || G.state==='done')){
   owner=G;
   const day=Number(G.day || (G.m && G.m.day) || 1);
   track=G.puzzle?'tutorial':(day<=2?'battle1':'battle2');
 }
 return {track,owner,muted:!!P.settings.mute,
   question:!!(BZ && curScreen==='blitz' && !screenEl.hidden && (BZ.phase==='q'||BZ.phase==='exp'))};
};
sfx=function(k){
 const map={place:'place',upgrade:'upgrade',branch:'upgrade',sell:'sell',wave:'wave',od:'overcharge',right:'correct',wrong:'wrong',click:'tap'};
 if(k==='win'||k==='lose'){
   if(G && G.state==='done')window.SpinnerAudio.end(G,k==='win');
   else window.SpinnerAudio.play('correct');
   return;
 }
 if(map[k]){window.SpinnerAudio.play(map[k]);return;}
 if(!window.SpinnerAudio.settings.sfx || !ac)return;
 const now=ac.currentTime,gap=(k==='shot'||k==='death'||k==='kill')?.07:.04;
 if(lastSfx[k] && now-lastSfx[k]<gap)return;
 lastSfx[k]=now;
 const f=SFX4[k];if(f){try{f();}catch(e){}}
};
audioVol=function(){
 if(!masterG)return;
 masterG.gain.setTargetAtTime(1,ac.currentTime,.02);
 musicG.gain.setTargetAtTime(0,ac.currentTime,.02);
 sfxG.gain.setTargetAtTime(window.SpinnerAudio.legacySfxGain,ac.currentTime,.02);
};
if(ac)audioVol();
document.addEventListener('input',()=>{if(ac&&masterG)audioVol();});
document.addEventListener('change',()=>{if(ac&&masterG)audioVol();});
document.addEventListener('pointerdown',()=>{if(ac&&masterG)audioVol();});

if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>window.SpinnerAudio.configure('game',audioGameProvider),{once:true});
else setTimeout(()=>window.SpinnerAudio.configure('game',audioGameProvider),0);

// ---------- vivid heroes: portraits, idle bob, aura, battlefield badge ----------
const HERO_LOOK = {
  headset: { hat: 'headset', acc: '#34d1ff' }, cap: { hat: 'cap', acc: '#a3ff5c' }, visor: { hat: 'visor', acc: '#c084fc' },
  shield: { hat: 'helm', acc: '#ffd24a' }, crown: { hat: 'crown', acc: '#ff5d7a' }, cross: { hat: 'medic', acc: '#ff5d5d' },
  star: { hat: 'star', acc: '#ffd24a' }, ghost: { hat: 'hood', acc: '#d8c8ff' }, hook: { hat: 'bandana', acc: '#ff9f43' },
  wrench: { hat: 'goggles', acc: '#8ad1ff' }, bat: { hat: 'mohawk', acc: '#a9743f' }, cleaver: { hat: 'mask', acc: '#d9dde8' }, pompom: { hat: 'bow', acc: '#ff8ac0' },
};
drawHeroArt = function (x, s, h, locked) {
  if (!h) return;
  const th = THEME_BY_ID[h.theme], rc = { common: '#b9c3e6', rare: '#4aa8ff', epic: '#c084fc', legendary: '#ffd24a' }[h.rarity];
  const look = HERO_LOOK[h.art.gear] || { hat: 'cap', acc: '#ffffff' };
  const body = locked ? '#2a3358' : h.art.body, ol = locked ? '#1a2140' : '#0a0e1f';
  const skin = locked ? '#3a446e' : (h.theme === 'zo' && h.side === 'atk') ? '#8fd36a' : '#ffd2ad';
  const acc = locked ? '#3a446e' : look.acc;
  rr(x, 1, 1, s - 2, s - 2, s * 0.14);
  const g = x.createRadialGradient(s * 0.5, s * 0.4, s * 0.05, s * 0.5, s * 0.5, s * 0.75); g.addColorStop(0, locked ? '#1c2447' : th.palette.tileA); g.addColorStop(1, th.palette.bg2); x.fillStyle = g; x.fill();
  x.lineWidth = Math.max(2, s * 0.045); x.strokeStyle = rc; x.stroke();
  const cx = s / 2, hy = s * 0.43, hr = s * 0.2, lw = Math.max(1.5, s * 0.03);
  x.lineJoin = 'round'; x.lineCap = 'round';
  // aura for epic/legendary
  if (!locked && (h.rarity === 'legendary' || h.rarity === 'epic')) { x.save(); x.globalAlpha = 0.35; x.strokeStyle = rc; x.lineWidth = s * 0.02; for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5; x.beginPath(); x.moveTo(cx + Math.cos(a) * s * 0.3, hy + Math.sin(a) * s * 0.3); x.lineTo(cx + Math.cos(a) * s * 0.44, hy + Math.sin(a) * s * 0.44); x.stroke(); } x.restore(); }
  // body / shoulders with outline
  x.beginPath(); x.moveTo(s * 0.16, s * 0.95); x.quadraticCurveTo(s * 0.18, s * 0.62, cx, s * 0.62); x.quadraticCurveTo(s * 0.82, s * 0.62, s * 0.84, s * 0.95); x.closePath();
  x.fillStyle = body; x.fill(); x.lineWidth = lw; x.strokeStyle = ol; x.stroke();
  // cape / collar accent
  x.fillStyle = acc; x.beginPath(); x.moveTo(s * 0.36, s * 0.64); x.lineTo(cx, s * 0.8); x.lineTo(s * 0.64, s * 0.64); x.closePath(); x.fill();
  // head
  x.beginPath(); x.arc(cx, hy, hr, 0, 7); x.fillStyle = skin; x.fill(); x.lineWidth = lw; x.strokeStyle = ol; x.stroke();
  // eyes (big, bright)
  if (!locked) {
    for (const dx of [-0.38, 0.38]) { x.fillStyle = '#ffffff'; x.beginPath(); x.ellipse(cx + hr * dx, hy + hr * 0.02, hr * 0.24, hr * 0.3, 0, 0, 7); x.fill(); x.strokeStyle = ol; x.lineWidth = lw * 0.6; x.stroke(); x.fillStyle = h.side === 'atk' ? '#ff2d55' : '#1a2a6c'; x.beginPath(); x.arc(cx + hr * dx + hr * 0.04, hy + hr * 0.06, hr * 0.13, 0, 7); x.fill(); }
    x.strokeStyle = ol; x.lineWidth = lw * 0.8; x.beginPath();
    if (h.side === 'atk') { x.moveTo(cx - hr * 0.35, hy + hr * 0.55); x.lineTo(cx + hr * 0.35, hy + hr * 0.42); } else { x.arc(cx, hy + hr * 0.22, hr * 0.38, 0.15 * Math.PI, 0.85 * Math.PI); }
    x.stroke();
  }
  // silhouette headgear
  x.fillStyle = body; x.strokeStyle = ol; x.lineWidth = lw;
  const top = hy - hr;
  switch (look.hat) {
    case 'headset': x.strokeStyle = acc; x.lineWidth = s * 0.045; x.beginPath(); x.arc(cx, hy, hr * 1.12, Math.PI, 2 * Math.PI); x.stroke(); x.fillStyle = acc; x.fillRect(cx - hr * 1.3, hy - hr * 0.25, s * 0.06, s * 0.1); x.fillRect(cx + hr * 1.08, hy - hr * 0.25, s * 0.06, s * 0.1); x.beginPath(); x.moveTo(cx + hr * 1.15, hy + hr * 0.3); x.quadraticCurveTo(cx + hr * 0.9, hy + hr * 0.8, cx + hr * 0.3, hy + hr * 0.75); x.stroke(); break;
    case 'cap': case 'bandana': x.beginPath(); x.arc(cx, hy - hr * 0.15, hr * 1.05, Math.PI, 2 * Math.PI); x.fill(); x.stroke(); x.fillStyle = acc; x.fillRect(cx - hr * 0.1, hy - hr * 0.32, hr * 1.6, hr * 0.2); if (look.hat === 'bandana') { x.beginPath(); x.moveTo(cx - hr, hy - hr * 0.4); x.lineTo(cx - hr * 1.6, hy - hr * 0.1); x.lineTo(cx - hr * 1.3, hy - hr * 0.7); x.closePath(); x.fill(); } break;
    case 'visor': case 'goggles': x.fillStyle = acc; rr(x, cx - hr * 0.95, hy - hr * (look.hat === 'goggles' ? 0.75 : 0.3), hr * 1.9, hr * 0.45, hr * 0.18); x.fill(); x.stroke(); if (look.hat === 'goggles') { x.fillStyle = body; x.beginPath(); x.arc(cx, hy - hr * 0.2, hr * 1.02, Math.PI, 2 * Math.PI); x.fill(); } break;
    case 'helm': x.fillStyle = acc; x.beginPath(); x.arc(cx, hy - hr * 0.1, hr * 1.1, Math.PI, 2 * Math.PI); x.fill(); x.stroke(); x.fillRect(cx - hr * 0.12, top - hr * 0.9, hr * 0.24, hr * 0.9); x.fillStyle = '#ff5d7a'; x.beginPath(); x.moveTo(cx, top - hr * 0.9); x.quadraticCurveTo(cx + hr * 1.1, top - hr * 1.3, cx + hr * 0.9, top - hr * 0.2); x.lineTo(cx, top - hr * 0.5); x.fill();
      x.fillStyle = acc; x.beginPath(); x.moveTo(cx, s * 0.72); x.lineTo(cx - s * 0.1, s * 0.77); x.lineTo(cx, s * 0.92); x.lineTo(cx + s * 0.1, s * 0.77); x.closePath(); x.fill(); x.stroke(); break;
    case 'crown': x.fillStyle = '#ffd24a'; x.beginPath(); x.moveTo(cx - hr * 1.05, hy - hr * 0.55); x.lineTo(cx - hr * 0.75, hy - hr * 1.55); x.lineTo(cx - hr * 0.3, hy - hr * 0.8); x.lineTo(cx, hy - hr * 1.8); x.lineTo(cx + hr * 0.3, hy - hr * 0.8); x.lineTo(cx + hr * 0.75, hy - hr * 1.55); x.lineTo(cx + hr * 1.05, hy - hr * 0.55); x.closePath(); x.fill(); x.stroke(); break;
    case 'hood': x.fillStyle = body; x.beginPath(); x.arc(cx, hy - hr * 0.05, hr * 1.3, Math.PI * 0.9, Math.PI * 2.1); x.lineTo(cx + hr * 1.1, hy + hr * 0.9); x.lineTo(cx - hr * 1.1, hy + hr * 0.9); x.closePath(); x.fill(); x.stroke();
      x.fillStyle = skin; x.beginPath(); x.arc(cx, hy + hr * 0.1, hr * 0.85, 0, 7); x.fill();
      if (!locked) { x.fillStyle = '#ff2d55'; for (const dx of [-0.32, 0.32]) { x.beginPath(); x.arc(cx + hr * dx, hy + hr * 0.05, hr * 0.14, 0, 7); x.fill(); } } break;
    case 'mohawk': x.fillStyle = acc; x.beginPath(); x.moveTo(cx - hr * 0.25, hy - hr * 0.8); x.lineTo(cx - hr * 0.1, top - hr * 0.9); x.lineTo(cx + hr * 0.15, hy - hr * 0.9); x.lineTo(cx + hr * 0.3, top - hr * 0.6); x.lineTo(cx + hr * 0.3, hy - hr * 0.7); x.closePath(); x.fill(); x.stroke();
      x.strokeStyle = '#c68a4a'; x.lineWidth = s * 0.06; x.beginPath(); x.moveTo(s * 0.78, s * 0.95); x.lineTo(s * 0.95, s * 0.55); x.stroke(); break;
    case 'mask': x.fillStyle = '#2b2f45'; x.fillRect(cx - hr * 0.95, hy - hr * 0.25, hr * 1.9, hr * 0.4); x.fillStyle = '#d9dde8'; x.fillRect(s * 0.76, s * 0.66, s * 0.18, s * 0.13); x.fillStyle = '#6b4a2a'; x.fillRect(s * 0.72, s * 0.78, s * 0.05, s * 0.15); break;
    case 'bow': x.fillStyle = acc; for (const dx of [-1, 1]) { x.beginPath(); x.moveTo(cx + hr * 0.3 * dx, top + hr * 0.2); x.lineTo(cx + hr * 1.2 * dx, top - hr * 0.5); x.lineTo(cx + hr * 1.1 * dx, top + hr * 0.6); x.closePath(); x.fill(); x.stroke(); } x.beginPath(); x.arc(cx + hr * 0.3, top + hr * 0.2, hr * 0.22, 0, 7); x.fill(); break;
    case 'medic': x.fillStyle = '#ffffff'; x.beginPath(); x.arc(cx, hy - hr * 0.2, hr * 1.02, Math.PI, 2 * Math.PI); x.fill(); x.stroke(); x.fillStyle = acc; x.fillRect(cx - s * 0.025, top - hr * 0.05, s * 0.05, s * 0.12); x.fillRect(cx - s * 0.06, top + hr * 0.2, s * 0.12, s * 0.05);
      x.fillRect(cx - s * 0.03, s * 0.78, s * 0.06, s * 0.15); x.fillRect(cx - s * 0.075, s * 0.825, s * 0.15, s * 0.06); break;
    case 'star': x.fillStyle = body; x.beginPath(); x.moveTo(cx - hr * 1.05, hy - hr * 0.3); x.lineTo(cx, top - hr * 1.1); x.lineTo(cx + hr * 1.05, hy - hr * 0.3); x.closePath(); x.fill(); x.stroke(); x.fillStyle = acc; poly(x, cx, top - hr * 0.25, s * 0.06, 5, -Math.PI / 2); x.fill(); break;
  }
};
// idle bob for portraits
const heroStyle = document.createElement('style');
heroStyle.textContent = 'canvas[data-hero]{animation:herobob 1.8s ease-in-out infinite;transform-origin:50% 90%}@keyframes herobob{0%,100%{transform:translateY(0) scaleY(1)}50%{transform:translateY(-3%) scaleY(1.02)}}.herochip canvas[data-hero]{animation-duration:1.4s}';
document.head.appendChild(heroStyle);
// v4.4: put the hero badge in the board corner that covers the fewest path/base tiles (bottom-left preferred on ties)
function badgeCorner44() {
  if (G._bc44 && G._bc44.p === G.path) return G._bc44;
  const opts = [{ top: false, right: false }, { top: false, right: true }, { top: true, right: false }, { top: true, right: true }];
  let best = opts[0], bs = 1e9;
  for (const o of opts) {
    let sc = 0;
    for (let dc = 0; dc < 2; dc++) for (let dr = 0; dr < 2; dr++) {
      const c = o.right ? COLS - 1 - dc : dc, r = o.top ? dr : ROWS - 1 - dr;
      let k = 'open'; try { k = tileKind(c, r); } catch (e) { /* ignore */ }
      sc += k === 'base' ? 10 : k === 'path' ? 3 : k === 'blocked' ? 0 : 0;
    }
    if (o.top) sc += 1;   // top corners sit near the spawn and the boss bar: small penalty
    if (sc < bs) { bs = sc; best = o; }
  }
  G._bc44 = Object.assign({ p: G.path }, best);
  return G._bc44;
}
// battlefield hero badge (bottom-left of the board) with aura when ultimate is ready or firing
const _render41 = render;
render = function () {
  _render41();
  if (!G) return;
  const h = heroOf(); if (!h) return;
  const s = tile * 1.5, bc = badgeCorner44(), x0 = bc.right ? boardW - s - tile * 0.15 : tile * 0.15, y0 = bc.top ? tile * 0.15 : boardH - s - tile * 0.15;
  const ready = !G.atk && G.ultReady && !G.ultUsed, firing = G.ultFlash > 0 || G.od > 0;
  const t = performance.now() / 1000;
  ctx.save();
  if (ready || firing) {
    const pulse = 0.5 + 0.5 * Math.sin(t * (firing ? 14 : 6));
    ctx.globalCompositeOperation = 'lighter';
    const grd = ctx.createRadialGradient(x0 + s / 2, y0 + s / 2, s * 0.2, x0 + s / 2, y0 + s / 2, s * (0.75 + 0.15 * pulse));
    grd.addColorStop(0, firing ? 'rgba(255,240,170,0.75)' : 'rgba(255,210,74,' + (0.35 + 0.35 * pulse) + ')'); grd.addColorStop(1, 'rgba(255,210,74,0)');
    ctx.fillStyle = grd; ctx.beginPath(); ctx.arc(x0 + s / 2, y0 + s / 2, s, 0, 7); ctx.fill();
    ctx.strokeStyle = firing ? '#ffffff' : '#ffd24a'; ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++) { const a = t * 2 + i * Math.PI / 4; ctx.beginPath(); ctx.moveTo(x0 + s / 2 + Math.cos(a) * s * 0.55, y0 + s / 2 + Math.sin(a) * s * 0.55); ctx.lineTo(x0 + s / 2 + Math.cos(a) * s * (0.7 + 0.1 * pulse), y0 + s / 2 + Math.sin(a) * s * (0.7 + 0.1 * pulse)); ctx.stroke(); }
    ctx.globalCompositeOperation = 'source-over';
  }
  const bob = Math.sin(t * 3.2) * s * 0.03;
  ctx.translate(x0, y0 + bob); ctx.globalAlpha = 0.95;
  drawHeroArt(ctx, s, h, false);
  ctx.restore();
};


// ============================================================ v4.2: build tray grid, T4 specialization branches
// ---------- build tray: 2 rows x 4 columns so every unit (Tesla + traps) is visible without swiping ----------
let lastWrapH = -1;
function trayGroups() {
  const a = actionsEl;
  if (!a.classList.contains('tray')) { a.classList.remove('grp'); return; }
  if (G && G.atk) { a.classList.remove('grp'); return; }
  a.classList.add('grp');
  // spinner sits in column 5 spanning both rows
  const sw = document.getElementById('spinWrap'); if (sw) sw.classList.add('trayspin');
}
const _rebuildActions42 = rebuildActions;
rebuildActions = function () {
  actionsEl.classList.remove('bpick');
  _rebuildActions42();
  if (!G) return;
  if (G.atk || G.selTower) { const sw = document.getElementById('spinWrap'); if (sw) sw.classList.remove('trayspin'); }
  trayGroups();
  // the tray is now two rows: re-fit the board if the panel height changed (otherwise the canvas can overlap the panel)
  if (!G.atk && !G.selTower) branchTrayInfo();
  if (!G.atk && G.selTower) branchPanel();
  // panel height can change with the tray rows or the branch picker: re-fit the board so the canvas never overlaps the panel
  if (wrap.clientHeight !== lastWrapH) { lastWrapH = wrap.clientHeight; layout(); if (G) bakeBg(); }
};
function branchTrayInfo() {
  if (!G.armed && !G.sel) infoEl.innerHTML = 'Tap beside the path, then pick a tower.';
}

// ---------- branches ----------
const BRANCHES = {
  rapid: [
    { id: 'mg', tip: 'Very fast, low dmg', name: 'Machine Gun', short: 'M.Gun', dmg: 5.5, rate: 11, range: 2.8, spread: 0.16, color: '#9ffcff', desc: 'Very high fire rate, low damage per shot, slight spread' },
    { id: 'cannon', tip: 'Slow, big, pierces, splash', name: 'Cannon', short: 'Cannon', dmg: 58, rate: 0.62, range: 3.1, radius: 0.72, pierce: true, color: '#ffd24a', desc: 'Slow, big armor-piercing hits with small splash' },
  ],
  splash: [
    { id: 'mortar', tip: 'Long range, big area', name: 'Mortar', short: 'Mortar', dmg: 64, rate: 0.48, range: 4.8, radius: 1.95, color: '#ffb35c', desc: 'Long range, big area damage' },
    { id: 'napalm', tip: 'Burning ground patches', name: 'Napalm', short: 'Napalm', dmg: 16, rate: 0.7, range: 3.1, patchR: 1.1, patchT: 3.8, burn: 15, color: '#ff5a2a', desc: 'Lobs napalm that leaves a burning patch on the ground' },
  ],
  slow: [
    { id: 'cryo', tip: 'Freezes, shatter bonus', name: 'Cryo', short: 'Cryo', slow: 0.5, cold: 7, rate: 1.1, range: 2.6, freeze: 0.32, freezeT: 1.3, shatter: 30, color: '#b9f3ff', desc: '32% chance per pulse to freeze solid; frozen targets take a shatter hit' },
    { id: 'gravity', tip: 'Pulls enemies back', name: 'Gravity Well', short: 'Gravity', slow: 0.35, cold: 4, rate: 0.8, range: 2.7, pull: 1.1, color: '#c084fc', desc: 'Pulls enemies back along the path, about 0.9 tiles per pulse (bosses resist)' },
  ],
  tank: [
    { id: 'fortress', tip: 'Huge HP, blocks 6', name: 'Fortress', short: 'Fortress', hpMul: 1.9, block: 6, dps: 12, color: '#f7b733', desc: 'Huge HP, blocks up to 6 enemies' },
    { id: 'thorns', tip: 'Reflects 60% damage', name: 'Thorns', short: 'Thorns', hpMul: 1.15, block: 4, dps: 10, reflect: 0.6, color: '#ff7ad9', desc: 'Reflects 60% of the damage blocked enemies deal' },
  ],
  tesla: [
    { id: 'storm', tip: 'Chains to 8 targets', name: 'Storm Coil', short: 'Storm', dmg: 17, rate: 1.15, range: 3.1, chain: 8, chainR: 2.2, stun: 0.3, color: '#7cf4ff', desc: 'Chains to up to 8 targets' },
    { id: 'rail', tip: 'Piercing line shot', name: 'Rail Gun', short: 'Rail', dmg: 85, rate: 0.32, range: 7.0, width: 0.45, color: '#ffffff', desc: 'Slow charge, long piercing line shot that hits everything in the line, ignores armor' },
  ],
  freeze: [{ id: 'deepfreeze', tip: 'Bigger, longer freeze', name: 'Deep Freeze', short: 'Deep', slow: 0.65, slowDur: 3.6, freeze: 2.4, cd: 4.5, radius: 1.2, color: '#b9f3ff', desc: 'Bigger radius, longer freeze' }],
  fire: [{ id: 'inferno', tip: 'Hotter burn, spreads', name: 'Inferno', short: 'Inferno', burn: 18, dur: 5, cd: 3.6, radius: 1.25, spread: 1.8, color: '#ff7a3d', desc: 'Hotter, longer burn that spreads further' }],
  mine: [{ id: 'cluster', tip: 'Blast + 3 bomblets', name: 'Cluster Mine', short: 'Cluster', dmg: 120, radius: 1.35, cd: 5.5, sub: 3, subR: 1.3, subF: 0.35, color: '#ffd24a', desc: 'Big blast plus 3 bomblets around it' }],
};
const BRANCH_BY_ID = {};
for (const k in BRANCHES) for (const b of BRANCHES[k]) { b.type = k; BRANCH_BY_ID[b.id] = b; }
const branchOf = (t) => (t && t.branch && BRANCH_BY_ID[t.branch]) || null;
var branchCost = (t) => Math.round(costOf(t.type, 2) * 1.2);   // v4.3: -20% (AI/players rarely banked 1.5x)
function applyBranchStats(t, frac) {
  const b = branchOf(t); if (!b || t.type !== 'tank') return;
  const f = frac != null ? frac : (t.maxHp ? t.hp / t.maxHp : 1);
  t.maxHp = tankMaxHp(t.tier) * b.hpMul; if (!t.dead) t.hp = t.maxHp * f;
  t.cap = b.block;
}
function canBranch(t) { return !!t && !G.atk && t.tier >= 2 && !t.branch && !!BRANCHES[t.type]; }
function chooseBranch(t, id) {
  if (!t || !G) return false;
  const b = BRANCH_BY_ID[id];
  if (!b || b.type !== t.type) return false;
  if (G.atk) return false;
  if (t.tier < 2) { toast('Reach T3 first to specialize', '#ff5d7a'); return false; }
  if (t.branch) { toast('Already specialized: ' + branchOf(t).name, '#ff5d7a'); return false; }
  const cst = branchCost(t);
  if (G.coins < cst) { toast('Need ' + cst + ' coins', '#ff5d7a'); return false; }
  G.coins -= cst; t.invested += cst; t.branch = id; t.pop = 0.3;
  applyBranchStats(t);
  burst(t.x, t.y, b.color, 18, 3); ring(t.x, t.y, 1.0, b.color); vib(25); sfx('branch');
  toast(uName(t.type) + ' specialized: ' + b.name, b.color);
  G.dirtyUi = true;
  return true;
}
function branchPanel() {
  const t = G.selTower; if (!t) return;
  const b = branchOf(t);
  if (b) {
    infoEl.innerHTML = '<b>' + esc(b.name) + ' [T4]</b> \u00b7 ' + towerStats(t);
    const up = document.getElementById('aUpg'); if (up) up.innerHTML = 'MAX<span class="sub">' + esc(b.short) + '</span>';
    return;
  }
  if (!canBranch(t)) return;
  const list = BRANCHES[t.type], cst = branchCost(t);
  const padBranch = list.length === 1 ? '<button class="ub dis" disabled>Single path<span class="sub">T4</span></button>' : '';
  const tgt = t.type === 'tank'
    ? '<button class="ub dis" disabled>Blocks ' + UNITS.tank.block[t.tier] + '<span class="sub">No target</span></button>'
    : (t.type === 'slow' || NEW_DEF.includes(t.type))
      ? '<button class="ub dis" disabled>MAXED<span class="sub">No target</span></button>'
      : '<button class="ub" data-a="mode">Target<span class="cost">' + TARGET_MODES[t.mode] + '</span></button>';
  actionsEl.classList.remove('tray'); actionsEl.classList.add('bpick');
  actionsEl.innerHTML = list.map((x) => '<button class="ub big brb' + (G.coins < cst ? ' dis' : '') + '" data-a="branch" data-k="' + x.id + '" title="' + esc(x.desc) + '" style="border-color:' + x.color + '"><canvas width="' + 34 * DPR + '" height="' + 34 * DPR + '" data-bicon="' + x.id + '"></canvas>' + '<span>' + esc(x.name) + '<span class="bdesc">' + esc(x.tip || x.desc) + '</span></span><span class="cost">' + cst + '</span></button>').join('') +
    padBranch + tgt +
    '<button class="ub sellbtn" data-a="sell">Sell<span class="cost">+' + Math.floor(t.invested * 0.7) + '</span></button>' +
    '<button class="ub bclose" data-a="desel">Close<span class="sub">\u2715</span></button>';
  actionsEl.querySelectorAll('canvas[data-bicon]').forEach((c) => { const x = c.getContext('2d'); x.scale(DPR, DPR); drawBranchIcon(x, 34, BRANCH_BY_ID[c.dataset.bicon]); });
  const one = list.length === 1;
  infoEl.innerHTML = '<b>' + esc(uName(t.type)) + ' [T3]</b> \u00b7 ' + (one ? 'Tap upgrade' : 'Pick a path');
}
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-a="branch"]'); if (!b || !G) return;
  unlockAudio();
  if (chooseBranch(G.selTower, b.dataset.k)) { sellLockUntil454 = performance.now() + 450; rebuildActions(); updateHud(true); }
});
// God Mode: max goes to T3 and shows the branch choice
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-a="test"][data-v="max"]'); if (!b || !G) return;
  setTimeout(() => { const t = G.selTower; if (t && canBranch(t)) { G.coins = Math.max(G.coins, branchCost(t)); toast('T3 reached: pick a specialization below', '#ff9f43'); } rebuildActions(); }, 0);
});
const _testPanelHtml42 = testPanelHtml;
testPanelHtml = function () { return _testPanelHtml42().replace('>Max selected tower<', '>Max tower to T3 + branch<'); };

// ---------- stats ----------
function branchStats(t) {
  const b = branchOf(t), dm = dmgMul();
  switch (b.id) {
    case 'mg': case 'cannon': case 'mortar': return Math.round(b.dmg * dm) + ' dmg \u00b7 ' + b.rate + '/s' + (b.radius ? ' \u00b7 radius ' + b.radius : '') + (b.pierce ? ' \u00b7 ignores armor' : '') + ' \u00b7 range ' + b.range;
    case 'napalm': return Math.round(b.dmg * dm) + ' hit \u00b7 patch ' + Math.round(b.burn * dm) + ' dps for ' + b.patchT + ' s \u00b7 range ' + b.range;
    case 'cryo': return Math.round(b.slow * 100) + '% slow \u00b7 ' + Math.round(b.cold * dm) + ' cold dps \u00b7 ' + Math.round(b.freeze * 100) + '% freeze ' + b.freezeT + ' s \u00b7 shatter +' + Math.round(b.shatter * dm);
    case 'gravity': return Math.round(b.slow * 100) + '% slow \u00b7 pulls back ' + b.pull + ' tiles per pulse \u00b7 range ' + b.range;
    case 'fortress': case 'thorns': return Math.ceil(t.hp) + '/' + Math.round(t.maxHp) + ' HP \u00b7 blocks ' + b.block + (b.reflect ? ' \u00b7 reflects ' + Math.round(b.reflect * 100) + '%' : '');
    case 'storm': return Math.round(b.dmg * b.rate * dm) + ' dps to first target \u00b7 jumps ' + b.chain + ' \u00b7 range ' + b.range + ' \u00b7 ' + Math.round(b.stun * 100) + '% stun';
    case 'rail': return Math.round(b.dmg * dm) + ' line dmg \u00b7 every ' + (1 / b.rate).toFixed(1) + ' s \u00b7 range ' + b.range + ' \u00b7 ignores armor';
    case 'deepfreeze': return Math.round(b.slow * 100) + '% slow for ' + b.slowDur + ' s \u00b7 freeze ' + b.freeze + ' s \u00b7 radius ' + b.radius + ' \u00b7 recharges ' + b.cd + ' s';
    case 'inferno': return Math.round(b.burn * dm) + ' burn dps for ' + b.dur + ' s \u00b7 spreads ' + b.spread + ' tiles \u00b7 recharges ' + b.cd + ' s';
    case 'cluster': return Math.round(b.dmg * dm) + ' burst + ' + b.sub + ' bomblets \u00d7 ' + Math.round(b.dmg * b.subF * dm) + ' \u00b7 radius ' + b.radius + ' \u00b7 rearms ' + b.cd + ' s';
  }
  return b.desc;
}
const _towerStats42 = towerStats;
towerStats = function (t) {
  const b = branchOf(t);
  if (!b) return _towerStats42(t);
  if (!showStats()) return b.desc;
  let s = branchStats(t);
  if (d20On('d20Hit')) {
    if (TRAPS.includes(t.type) || t.type === 'slow' || t.type === 'tank') s += ' \u00b7 auto-hit (no d20 roll)';
    else {
      const th = d20ToHit(t.tier, G ? (G.cards.dmg || 0) : 0);
      s += ' \u00b7 toHit +' + th + ' \u00b7 Hit ' + Math.round(hitChance(th, 0) * 100) + '% vs Basic, ' + Math.round(hitChance(th, 4) * 100) + '% vs Heavy \u00b7 Attacks/round: ' + D20.attacksLabel[Math.min(t.tier, 2)];
    }
  }
  return s;
};

// ---------- behavior ----------
function rollCrit(d) { if (!G.atk && Math.random() < 0.03 * pr('crit')) d *= 2; return d; }
function branchShot(t, e, dmg, o) {
  const s = alloc(shots); if (!s) return;
  s.active = true; s.src = t; s.target = e; s.tuid = e.uid; s.dmg = dmg; s.x = t.x + Math.cos(t.angle) * 0.35; s.y = t.y + Math.sin(t.angle) * 0.35;
  s.tx = e.x; s.ty = e.y; s.pierce = false; s.arc = 0; s.big = 0; s.napalm = null;
  Object.assign(s, o);
}
const _fire42 = fire;
fire = function (t, e, dmg) { const n0 = shots.length; _fire42(t, e, dmg); for (const s of shots) if (s.active && s.src === t) { s.pierce = false; s.arc = 0; s.big = 0; s.napalm = null; } };
function d20HitOne(t, e, dmg, pierce, dtype) {
  const rr = d20Attack(t, enemyArmor(e), e.x, e.y, e.boss);
  if (!rr.hit) { d20MissFx(e.x, e.y); return false; }
  hurt(e, dmg * (rr.mul || 1), pierce, dtype); d20Apply(e, rr); return true;
}
const _updTower42 = updTower;
updTower = function (t, dt) {
  const b = branchOf(t);
  if (!b || t.type === 'tank') return _updTower42(t, dt);
  if (t.pop > 0) t.pop -= dt; if (t.flash > 0) t.flash -= dt;
  if (t.destroyed) { t.dead -= dt; if (t.dead <= 0) { t.destroyed = false; t.dead = 0; t.hp = t.maxHp; t.pop = 0.3; ring(t.x, t.y, 0.7, '#ffffff'); } return; }
  if (t.locked > 0) { t.locked -= dt; return; }
  t.cd -= dt * rateMul();
  if (t.cd > 0) return;
  const range = b.range * rangeMul();
  if (t.type === 'slow') {
    const list = enemiesNear(t.x, t.y, range, []);
    if (!list.length) { t.cd = 0; return; }
    t.cd = 1 / b.rate; t.flash = 0.15;
    for (const e of list) {
      if (!e.slowImmune) {
        const elite = (e.elite || e.boss) ? 0.6 : 1;
        const p = Math.min(0.75, b.slow * (1 + 0.05 * pr('queue'))) * elite;
        if (p >= e.slowP) e.slowP = p;
        e.slowT = Math.max(e.slowT, 1.6 * (1 + 0.3 * (G.cards.slowdur || 0)));
      }
      e.coldD = Math.max(e.coldD, b.cold * dmgMul()); e.coldT = 2;
      if (b.id === 'cryo') {
        if (e.frozen > 0) { // shatter bonus on already-frozen targets
          hurt(e, b.shatter * 0.25 * dmgMul(), true, 'cold');
        } else if (!e.slowImmune && Math.random() < b.freeze * ((e.elite || e.boss) ? 0.5 : 1)) {
          e.frozen = Math.max(e.frozen, b.freezeT * (e.boss ? 0.4 : 1)); e.frozenMark = 3;
          hurt(e, b.shatter * dmgMul(), true, 'cold');
          if (e.active) floatText(e.x, e.y - 0.4, 'FROZEN', '#b9f3ff');
          sparks(e.x, e.y, '#e8fbff', 4);
        }
      } else if (b.id === 'gravity' && !e.boss || b.id === 'gravity' && e.boss) {
        const pull = b.pull * (e.boss ? 0.3 : (e.elite ? 0.6 : 1));
        if (e.blockedBy) e.blockedBy = null;
        e.dist = Math.max(0, e.dist - pull); pathPos(e.dist, e);
      }
    }
    if (b.id === 'gravity') { G.wells = G.wells || []; G.wells.push({ x: t.x, y: t.y, r: range, life: 0.45 }); sfx('gravity'); }
    else { ring(t.x, t.y, range, 'rgba(185,243,255,0.7)'); sfx('cryo'); }
    return;
  }
  const e = pickTarget(t, range);
  if (!e) { t.cd = 0; return; }
  t.angle = Math.atan2(e.y - t.y, e.x - t.x); t.cd = 1 / b.rate; t.flash = 0.06;
  const dmg = rollCrit(b.dmg * dmgMul() * (G.atk ? 0.85 : 1));
  if (b.id === 'mg') {
    branchShot(t, e, dmg, { k: 0, speed: 16, color: b.color });
    sfx('mg');
  } else if (b.id === 'cannon') {
    branchShot(t, e, dmg, { k: 1, sx: t.x, sy: t.y, t: 0, T: 0.3, radius: b.radius * (1 + 0.2 * (G.cards.radius || 0)), color: b.color, pierce: true, dtype: 'blast', arc: 0.25, big: 0.55 });
    sfx('cannon');
  } else if (b.id === 'mortar') {
    branchShot(t, e, dmg, { k: 1, sx: t.x, sy: t.y, t: 0, T: 0.75, radius: b.radius * (1 + 0.2 * (G.cards.radius || 0)), color: b.color, dtype: 'blast', arc: 1.8, big: 0.62 });
    sfx('mortar');
  } else if (b.id === 'napalm') {
    branchShot(t, e, dmg, { k: 1, sx: t.x, sy: t.y, t: 0, T: 0.55, radius: 0.6, color: b.color, dtype: 'fire', arc: 1.1, big: 0.55, napalm: { r: b.patchR, life: b.patchT, dps: b.burn * dmgMul() } });
    sfx('fire');
  }
};
// machine gun spread: jitter the aim point a little (visual + slight miss chance on small targets is avoided by keeping homing)
const _updNewDef42 = updNewDef;
updNewDef = function (t, dt) {
  const b = branchOf(t);
  if (!b) return _updNewDef42(t, dt);
  if (t.disarmed > 0) { t.disarmed -= dt; return; }
  if (t.type === 'tesla') {
    if (t.locked > 0) { t.locked -= dt; return; }
    t.cd -= dt * rateMul();
    if (b.id === 'rail') { t.charge = Math.max(0, 1 - Math.max(0, t.cd) * b.rate * rateMul()); if (t.cd > 0) return; }
    else if (t.cd > 0) return;
    const range = b.range * rangeMul();
    const first = pickTarget(t, range); if (!first) { t.cd = 0; return; }
    t.cd = 1 / b.rate; t.flash = 0.12;
    if (b.id === 'storm') {
      const hit = [first]; let cur = first;
      while (hit.length < b.chain) {
        let best = null, bd = b.chainR * b.chainR;
        for (let k = 0; k < enemies.length; k++) { const e = enemies[k]; if (!e.active || hit.includes(e) || e.y < -0.2) continue; const dx = e.x - cur.x, dy = e.y - cur.y, d2 = dx * dx + dy * dy; if (d2 < bd) { bd = d2; best = e; } }
        if (!best) break; hit.push(best); cur = best;
      }
      let px = t.x, py = t.y; const base = b.dmg * dmgMul();
      hit.forEach((e, n) => {
        let d = base * Math.pow(0.85, n);
        if (e.frozen > 0 || e.slowT > 0) d *= 1.3;
        addArc(px, py, e.x, e.y); px = e.x; py = e.y;
        if (!d20HitOne(t, e, d, false, 'tesla')) return;
        if (e.active && b.stun && Math.random() < b.stun) tryStun(e, 0.7);
      });
      G.maxChain = Math.max(G.maxChain, hit.length);
      if (hit.length >= 5) questEvent('chain5');
      sfx('zap');
      return;
    }
    // rail gun: line from the tower through the target, extended to full range; hits everything within width
    const ang = Math.atan2(first.y - t.y, first.x - t.x); t.angle = ang;
    const L = range + 0.5, ux = Math.cos(ang), uy = Math.sin(ang);
    const ex = t.x + ux * L, ey = t.y + uy * L;
    const rr = d20Attack(t, enemyArmor(first), first.x, first.y, first.boss);
    let n = 0;
    G.beams = G.beams || [];
    G.beams.push({ x1: t.x, y1: t.y, x2: ex, y2: ey, life: 0.28, max: 0.28, miss: !rr.hit });
    if (rr.hit) {
      for (let k = 0; k < enemies.length; k++) {
        const e = enemies[k]; if (!e.active || e.y < -0.2) continue;
        const px = e.x - t.x, py = e.y - t.y, proj = px * ux + py * uy;
        if (proj < -0.2 || proj > L) continue;
        const perp = Math.abs(px * uy - py * ux);
        if (perp > b.width + (e.r || 0.27)) continue;
        hurt(e, b.dmg * dmgMul() * (rr.mul || 1), true, 'tesla'); n++;
        if (e.active) d20Apply(e, rr);
      }
    } else d20MissFx(first.x, first.y);
    t.lastRailHits = n; t.charge = 0;
    sfx('rail');
    return;
  }
  // trap branches
  if (!t.armed) { t.cool -= dt; if (t.cool <= 0) { t.armed = true; ring(t.x, t.y, 0.5, uSkin(t.type).color); } return; }
  const list = enemiesNear(t.x, t.y, b.radius, []);
  if (!list.length) return;
  t.armed = false; t.cool = b.cd; t.flash = 0.2;
  questEvent('trap', t.type);
  if (b.id === 'deepfreeze') {
    for (const e of list) {
      if (e.slowImmune) continue;
      const res = (e.boss || e.elite) ? 0.5 : 1;
      e.slowP = Math.max(e.slowP, b.slow * res); e.slowT = Math.max(e.slowT, b.slowDur);
      e.frozen = Math.max(e.frozen, b.freeze * (e.boss ? 0.35 : e.elite ? 0.6 : 1)); e.frozenMark = 3;
      sparks(e.x, e.y, '#c8f6ff', 4);
    }
    ring(t.x, t.y, b.radius + 0.3, '#c8f6ff'); sfx('freeze');
  } else if (b.id === 'inferno') {
    const burnList = list.slice();
    for (const e of list) for (let k = 0; k < enemies.length; k++) { const o = enemies[k]; if (o.active && !burnList.includes(o) && Math.hypot(o.x - e.x, o.y - e.y) <= b.spread) burnList.push(o); }
    for (const e of burnList) {
      e.burnT = Math.max(e.burnT, b.dur); e.burnD = Math.max(e.burnD, b.burn * dmgMul());
      if (e.frozenMark > 0 || e.frozen > 0) {
        const bonus = e.maxHp * (e.boss ? 0.015 : 0.08) + 48;
        hurt(e, bonus, true, 'blast'); G.shatters++;
        if (e.active !== false) floatText(e.x, e.y - 0.4, 'SHATTER!', '#b9f3ff');
        e.frozenMark = 0; questEvent('shatter'); comboPop();
      }
      sparks(e.x, e.y, '#ff9f43', 5);
    }
    addPatch(t.x, t.y, b.radius, 2.5, b.burn * 0.5 * dmgMul());
    ring(t.x, t.y, b.radius + 0.3, '#ff7a3d'); sfx('fire');
  } else if (b.id === 'cluster') {
    for (const e of list) hurt(e, b.dmg * dmgMul(), false, 'blast');
    ring(t.x, t.y, b.radius + 0.4, '#ffd24a'); burst(t.x, t.y, '#ffd24a', 18, 3.5);
    for (let q = 0; q < b.sub; q++) {
      const a = q * 2.094 + Math.random(), sx = t.x + Math.cos(a) * b.subR, sy = t.y + Math.sin(a) * b.subR;
      for (const e of enemiesNear(sx, sy, 0.75, [])) hurt(e, b.dmg * b.subF * dmgMul(), false, 'blast');
      ring(sx, sy, 0.8, '#ffb35c'); burst(sx, sy, '#ffb35c', 6, 2.5);
    }
    G.shake = Math.max(G.shake, 0.22); sfx('explode');
  }
};
// napalm patches on the ground
function addPatch(x, y, r, life, dps) { G.patches = G.patches || []; if (G.patches.length > 30) G.patches.shift(); G.patches.push({ x, y, r, life, max: life, dps }); }
// hook the shot landing for napalm: wrap ring()? simpler: detect in updateV4 by watching shots that carry napalm and just landed.
const napWatch = [];
const _updateV442 = updateV4;
updateV4 = function (dt) {
  // record active napalm shots before the step, then see which went inactive
  _updateV442(dt);
  // shots land later in the same step than this hook, so pick up landed napalm shells here (this step or the next)
  for (const s of shots) if (s.napalm && (s.napalmPend || !s.active)) {
    if (s.active) { s.napalmPend = false; continue; }
    addPatch(s.tx, s.ty, s.napalm.r, s.napalm.life, s.napalm.dps); ring(s.tx, s.ty, s.napalm.r, '#ff5a2a'); s.napalm = null; s.napalmPend = false; }
  if (G.patches) for (let i = G.patches.length - 1; i >= 0; i--) {
    const p = G.patches[i]; p.life -= dt; if (p.life <= 0) { G.patches.splice(i, 1); continue; }
    for (const e of enemiesNear(p.x, p.y, p.r, [])) hurt(e, p.dps * dt, true, 'fire');
  }
  if (G.beams) for (let i = G.beams.length - 1; i >= 0; i--) { G.beams[i].life -= dt; if (G.beams[i].life <= 0) G.beams.splice(i, 1); }
  if (G.wells) for (let i = G.wells.length - 1; i >= 0; i--) { G.wells[i].life -= dt; if (G.wells[i].life <= 0) G.wells.splice(i, 1); }
};

// ---------- looks ----------
function drawBranchLook(t, cx, cy, T) {
  const b = branchOf(t); if (!b) return;
  const x = ctx;
  x.save();
  x.strokeStyle = b.color; x.fillStyle = b.color; x.lineWidth = Math.max(2, T * 0.06);
  // gold T4 ring
  x.globalAlpha = 0.9; x.beginPath(); x.arc(cx, cy, T * 0.47, 0, 7); x.strokeStyle = '#ffd24a'; x.lineWidth = Math.max(1.5, T * 0.04); x.stroke();
  x.strokeStyle = b.color; x.lineWidth = Math.max(2, T * 0.06);
  const a = t.angle || 0, dx = Math.cos(a), dy = Math.sin(a);
  switch (b.id) {
    case 'mg': // twin barrels
      for (const o of [-0.07, 0.07]) { x.beginPath(); x.moveTo(cx - dy * o * T, cy + dx * o * T); x.lineTo(cx - dy * o * T + dx * T * 0.46, cy + dx * o * T + dy * T * 0.46); x.stroke(); }
      break;
    case 'cannon': // thick short barrel + muzzle
      x.lineWidth = Math.max(4, T * 0.16); x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + dx * T * 0.36, cy + dy * T * 0.36); x.stroke();
      x.fillStyle = '#3a2a08'; x.beginPath(); x.arc(cx + dx * T * 0.38, cy + dy * T * 0.38, T * 0.1, 0, 7); x.fill();
      break;
    case 'mortar': // tall tube pointing up-ish
      x.lineWidth = Math.max(4, T * 0.14); x.beginPath(); x.moveTo(cx, cy + T * 0.1); x.lineTo(cx + dx * T * 0.2, cy - T * 0.42); x.stroke();
      break;
    case 'napalm': // flame
      x.fillStyle = '#ff5a2a'; x.beginPath(); x.moveTo(cx, cy - T * 0.42); x.quadraticCurveTo(cx + T * 0.2, cy - T * 0.2, cx, cy - T * 0.05); x.quadraticCurveTo(cx - T * 0.2, cy - T * 0.2, cx, cy - T * 0.42); x.fill();
      break;
    case 'cryo': // crystal
      x.strokeStyle = '#e8fbff'; x.beginPath(); for (let q = 0; q < 6; q++) { const an = q * Math.PI / 3; x.moveTo(cx, cy); x.lineTo(cx + Math.cos(an) * T * 0.3, cy + Math.sin(an) * T * 0.3); } x.stroke();
      break;
    case 'gravity': { // swirling ring
      x.strokeStyle = '#c084fc'; x.setLineDash([T * 0.12, T * 0.08]); x.beginPath(); x.arc(cx, cy, T * 0.34, G.t * 2, G.t * 2 + 6); x.stroke(); x.setLineDash([]);
      break; }
    case 'fortress': // battlements
      for (let q = 0; q < 4; q++) { const an = q * Math.PI / 2 + Math.PI / 4; x.fillRect(cx + Math.cos(an) * T * 0.36 - T * 0.07, cy + Math.sin(an) * T * 0.36 - T * 0.07, T * 0.14, T * 0.14); }
      break;
    case 'thorns': // spikes
      for (let q = 0; q < 8; q++) { const an = q * Math.PI / 4; x.beginPath(); x.moveTo(cx + Math.cos(an) * T * 0.3, cy + Math.sin(an) * T * 0.3); x.lineTo(cx + Math.cos(an) * T * 0.5, cy + Math.sin(an) * T * 0.5); x.stroke(); }
      break;
    case 'storm': // triple coil
      for (let q = 0; q < 3; q++) { x.beginPath(); x.arc(cx, cy - T * 0.1, T * (0.14 + q * 0.09), 0, 7); x.stroke(); }
      break;
    case 'rail': // long rail barrel
      x.lineWidth = Math.max(3, T * 0.09); x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + dx * T * 0.62, cy + dy * T * 0.62); x.stroke();
      x.fillStyle = 'rgba(255,255,255,' + (0.3 + 0.6 * (t.charge || 0)) + ')'; x.beginPath(); x.arc(cx, cy, T * 0.12, 0, 7); x.fill();
      break;
    default: // trap upgrades: corner chevrons
      x.beginPath(); x.moveTo(cx - T * 0.4, cy - T * 0.25); x.lineTo(cx - T * 0.4, cy - T * 0.4); x.lineTo(cx - T * 0.25, cy - T * 0.4); x.stroke();
      x.beginPath(); x.moveTo(cx + T * 0.4, cy + T * 0.25); x.lineTo(cx + T * 0.4, cy + T * 0.4); x.lineTo(cx + T * 0.25, cy + T * 0.4); x.stroke();
  }
  x.restore();
}
function drawBranchIcon(x, s, b) {
  drawTower(x, s, b.type, 2);
  x.save(); x.strokeStyle = '#ffd24a'; x.lineWidth = 2; x.beginPath(); x.arc(s / 2, s / 2, s * 0.47, 0, 7); x.stroke(); x.restore();
}
function drawBranchFx() {
  if (!G) return;
  const T = tile;
  if (G.patches && G.patches.length) {
    for (const p of G.patches) {
      const al = Math.min(1, p.life / 0.8);
      ctx.fillStyle = 'rgba(255,80,30,' + (0.28 * al) + ')'; ctx.beginPath(); ctx.arc(p.x * T, p.y * T, p.r * T, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(255,170,60,' + (0.7 * al) + ')'; ctx.lineWidth = 2; ctx.stroke();
      if (FXQ.high) for (let q = 0; q < 3; q++) { const an = G.t * 3 + q * 2.1 + p.x; const g = glowDot('#ffb347', Math.round(T * 0.3)); ctx.globalAlpha = 0.6 * al; ctx.drawImage(g.c, (p.x + Math.cos(an) * p.r * 0.5) * T - g.size / 2, (p.y + Math.sin(an) * p.r * 0.5) * T - g.size / 2 - Math.abs(Math.sin(G.t * 6 + q)) * T * 0.15, g.size, g.size); ctx.globalAlpha = 1; }
    }
  }
  if (G.wells && G.wells.length) {
    for (const w of G.wells) { const f = 1 - w.life / 0.45; ctx.strokeStyle = 'rgba(192,132,252,' + (1 - f) + ')'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(w.x * T, w.y * T, w.r * T * (1 - f * 0.8), 0, 7); ctx.stroke(); }
  }
  if (G.beams && G.beams.length) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const bm of G.beams) {
      const al = bm.life / bm.max;
      ctx.strokeStyle = (bm.miss ? 'rgba(140,150,190,' : 'rgba(120,230,255,') + (0.55 * al) + ')'; ctx.lineWidth = T * 0.32 * al + 2; ctx.beginPath(); ctx.moveTo(bm.x1 * T, bm.y1 * T); ctx.lineTo(bm.x2 * T, bm.y2 * T); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,' + al + ')'; ctx.lineWidth = Math.max(2, T * 0.07); ctx.stroke();
    }
    ctx.restore();
  }
}
// SFX variants
Object.assign(SFX4, {
  mg: () => tone(1200, 0.03, 'square', 0.03, 800),
  cannon: () => { noise(0.25, 0.3, 1200, 'lowpass', 0, 150); tone(120, 0.22, 'sine', 0.18, 50); },
  mortar: () => { tone(300, 0.3, 'sine', 0.06, 900); setTimeout(() => { if (ac) { noise(0.35, 0.3, 1500, 'lowpass', 0, 120); tone(80, 0.3, 'sine', 0.2, 35); } }, 700); },
  cryo: () => { tone(2200, 0.18, 'sine', 0.05, 3200); noise(0.2, 0.08, 6000, 'highpass'); },
  gravity: () => { tone(90, 0.4, 'sawtooth', 0.08, 40); tone(180, 0.4, 'sine', 0.05, 70); },
  rail: () => { tone(200, 0.25, 'sawtooth', 0.12, 2400); noise(0.25, 0.2, 4000, 'highpass'); tone(60, 0.3, 'sine', 0.18, 30); },
  branch: () => { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.16, 'square', 0.07, null, i * 0.06)); },
});
Object.assign(window.__TD, { spawnEnemy: (type, dist, elite) => spawnEnemy(type, !!elite, dist), branches: BRANCHES, branch: (c, r, id) => { const t = G && G.occ.get(c + ',' + r); return t ? chooseBranch(t, id) : false; }, branchCost: (c, r) => { const t = G && G.occ.get(c + ',' + r); return t ? branchCost(t) : null; } });


// ============================================================ v4.3: attacker T4 branches, Endless Waves, Study Blitz
// ---------- attacker branches ----------
const ATK_BRANCHES = {
  basic: [
    { id: 'swarm', name: 'Swarm', tip: 'Cost -35%, speed +20%, HP -20%', hp: 0.8, spd: 1.2, atk: 1, cost: 0.65, color: '#7dff7a' },
    { id: 'brute', name: 'Brute', tip: 'HP +60%, hits +40%, speed -15%', hp: 1.6, spd: 0.85, atk: 1.4, color: '#ff6b6b' },
  ],
  fast: [
    { id: 'blitzer', name: 'Blitzer', tip: 'Speed +40%, HP +10%', hp: 1.1, spd: 1.4, atk: 1, color: '#ffe14a' },
    { id: 'saboteur', name: 'Saboteur', tip: 'Double damage to defenses', hp: 1.1, spd: 1, atk: 2, color: '#ff9f43' },
  ],
  heavy: [
    { id: 'juggernaut', name: 'Juggernaut', tip: 'HP +70%, armor +3', hp: 1.7, spd: 0.95, atk: 1.1, armor: 3, color: '#b0b8ff' },
    { id: 'medic', name: 'Field Medic', tip: 'Heals nearby allies 4% HP/s', hp: 1.2, spd: 1, atk: 0.9, heal: 0.04, color: '#5dffb0' },
  ],
};
const ATK_BR_BY_ID = {};
for (const k in ATK_BRANCHES) for (const b of ATK_BRANCHES[k]) { b.type = k; ATK_BR_BY_ID[b.id] = b; }
const atkBr = (type) => (G && G.atk && G.atkBranch && G.atkBranch[type] && ATK_BR_BY_ID[G.atkBranch[type]]) || null;
const atkBranchCost = (type) => Math.round(ATK_UPG[type][1] * 1.2);
const _applyAtkTier43 = applyAtkTier;
applyAtkTier = function (e) {
  _applyAtkTier43(e);
  const b = atkBr(e.type);
  if (b) { e.maxHp *= b.hp; e.speed *= b.spd; e.atk *= b.atk; e.atkBranch = b.id; } else e.atkBranch = null;
};
const _atkCost43 = atkCost;
atkCost = function (type) { const b = atkBr(type); const c = _atkCost43(type); return b && b.cost ? Math.max(1, Math.round(c * b.cost)) : c; };
function chooseAtkBranch(type, id) {
  if (!G || !G.atk) return false;
  const b = ATK_BR_BY_ID[id]; if (!b || b.type !== type) return false;
  G.atkBranch = G.atkBranch || {};
  if (G.tier[type] < 2) { toast('Reach T3 first to specialize', '#ff5d7a'); return false; }
  if (G.atkBranch[type]) { toast('Already specialized', '#ff5d7a'); return false; }
  const c = atkBranchCost(type);
  if (G.coins < c) { toast('Need ' + c + ' ' + currency(), '#ff5d7a'); return false; }
  G.coins -= c; G.atkBranch[type] = id;
  for (const e of enemies) if (e.active && e.type === type && e.side === 'atk') { const f = e.hp / e.maxHp; applyAtkTier(e); e.hp = e.maxHp * f; }
  toast(eName(type) + ' specialized: ' + b.name, b.color); vib(25); sfx('branch'); G.dirtyUi = true;
  return true;
}
const _rebuildActions43 = rebuildActions;
rebuildActions = function () {
  _rebuildActions43();
  if (!G || !G.atk) return;
  actionsEl.classList.add('grp');
  const sw = document.getElementById('spinWrap'); if (sw) sw.classList.add('trayspin');
  const sel = G.selType || 'basic';
  const list = ATK_BRANCHES[sel]; if (!list) return;
  const cur = atkBr(sel), up = document.getElementById('aAtkUpg');
  if (cur) { if (up) up.innerHTML = eName(sel).split(' ')[0] + '<span class="sub" style="color:' + cur.color + '">' + esc(cur.name) + '</span>'; infoEl.innerHTML = '<b style="color:' + cur.color + '">' + esc(cur.name) + '</b> (' + esc(eName(sel)) + ' T4) \u00b7 ' + esc(cur.tip); return; }
  if (G.tier[sel] < 2) return;
  const c = atkBranchCost(sel);
  actionsEl.insertAdjacentHTML('beforeend', list.map((b) => '<button class="ub brb' + (G.coins < c ? ' dis' : '') + '" data-a="atkbranch" data-t="' + sel + '" data-k="' + b.id + '" style="border-color:' + b.color + '"><span style="color:' + b.color + '">' + esc(b.name) + '</span><span class="sub">' + esc(b.tip) + '</span><span class="cost">' + c + '</span></button>').join(''));
  infoEl.innerHTML = '<b>' + esc(eName(sel)) + ' T3</b> \u00b7 Pick one path (permanent, applies to every ' + esc(eName(sel)) + ')';
};
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-a="atkbranch"]'); if (!b || !G) return;
  unlockAudio(); if (chooseAtkBranch(b.dataset.t, b.dataset.k)) { rebuildActions(); updateHud(true); }
});
// save + restore
const _takeSnapshot43 = takeSnapshot;
takeSnapshot = function () { _takeSnapshot43(); if (P.snapshot && G) { if (G.m.endless) { P.snapshot = null; return; } P.snapshot.atkBranch = G.atkBranch || {}; } };
// AI defender (raid mode) specializes its T3 towers from day 6
function aiBranchTowers() {
  if (!G || !G.atk || G.day < 7) return;
  let left = Math.floor((G.day - 5) / 2) - G.towers.filter((t) => t.branch).length;   // day 7-8: 1, day 9-10: 2, day 11-12: 3
  for (const t of G.towers) if (left > 0 && t.tier >= 2 && !t.branch && BRANCHES[t.type] && !TRAPS.includes(t.type) && Math.random() < 0.5 && left--) { const l = BRANCHES[t.type]; t.branch = l[Math.floor(Math.random() * l.length)].id; applyBranchStats(t); }
}
const _aiBuild43 = aiBuild;
aiBuild = function () { _aiBuild43.apply(this, arguments); aiBranchTowers(); };
// medic heal + branch tint
const _updateV443 = updateV4;
updateV4 = function (dt) {
  _updateV443(dt);
  if (!G.atk) return;
  for (let i = 0; i < enemies.length; i++) {
    const m = enemies[i]; if (!m.active || m.atkBranch !== 'medic') continue;
    for (let k = 0; k < enemies.length; k++) { const e = enemies[k]; if (!e.active || e.side !== 'atk' || e.hp >= e.maxHp) continue; if (Math.abs(e.x - m.x) < 1.5 && Math.abs(e.y - m.y) < 1.5) e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.04 * dt); }
  }
};
const _drawBranchFx43 = drawBranchFx;
drawBranchFx = function () {
  _drawBranchFx43();
  if (!G || !G.atk) return;
  const T = tile;
  for (let i = 0; i < enemies.length; i++) {
    const e = enemies[i]; if (!e.active || !e.atkBranch) continue;
    const b = ATK_BR_BY_ID[e.atkBranch]; ctx.strokeStyle = b.color; ctx.lineWidth = 2.5; ctx.globalAlpha = 0.85;
    ctx.beginPath(); ctx.arc(e.x * T, e.y * T, (e.r || 0.27) * T + 3, 0, 7); ctx.stroke(); ctx.globalAlpha = 1;
  }
};

// ---------- Endless Waves ----------
let ENDLESS_M = null;
function startEndless() {
  const wt = weeklyTheme(), base = wt.missions[Math.min(5, wt.missions.length - 1)];
  ENDLESS_M = Object.assign({}, base, { id: 'endless', name: 'Endless Waves', blurb: 'Waves never stop.', waves: 999, endless: true, boss: false, day: Math.min(base.day, 6), endlessTheme: wt.id });
  startFromMenu(ENDLESS_M, 'def');
}
const _startMission43 = startMission;
startMission = function (m, snap, side) {
  _startMission43.apply(this, arguments);
  if (!G) return;
  G.atkBranch = (snap && snap.atkBranch) || {};
  G.endBoost = 1;
  if (m && m.endless) {
    const wt = THEME_BY_ID[m.endlessTheme] || weeklyTheme();
    if (wt !== TH) { TH = wt; G.th = TH; spriteCache.clear(); applyThemeChrome(); bakeBg(); rebuildActions(); }
    updateHud(true);
  }
};
const _buildWave43 = buildWave;
buildWave = function (day0, w, N) {
  let q = _buildWave43(day0, w, N);
  if (!(G && G.m.endless)) return q;
  let boost = 1;
  if (q.length > 100) { const k = q.length / 100, out = []; for (let i = 0; i < 100; i++) out.push(q[Math.floor(i * k)]); boost = k; q = out; }
  if (w % 10 === 0) { q.push({ t: 2, type: 'boss', elite: false, boss: true }); q.sort((a, b) => a.t - b.t); }
  q.boost = boost;
  return q;
};
const _startWave43 = startWave;
startWave = function () { _startWave43(); if (G && G.m.endless && G.spawnQ) G.endBoost = G.spawnQ.boost || 1; };
const _spawnEnemy43 = spawnEnemy;
spawnEnemy = function (type, elite, dist) {
  const e = _spawnEnemy43(type, elite, dist);
  if (!e || !G) return e;
  if (G.atk) { const b = atkBr(type); if (b && b.armor) e.armor += b.armor; return e; }
  if (G.m.endless) {
    const bo = G.endBoost || 1;
    e.maxHp *= bo; e.hp = e.maxHp;
    e.armor = Math.min(e.armor || 0, 6);              // cap so d20 to-hit (max +8 vs 8+armor) never goes hopeless
    e.reward = Math.round((e.reward || 0) * bo * (1 + 0.02 * G.wave));
  }
  return e;
};
const _spawnBoss43 = spawnBoss;
spawnBoss = function () {
  const e = _spawnBoss43();
  if (e && G && G.m.endless) { e.maxHp *= 1 + 0.12 * G.wave; e.hp = e.maxHp; e.armor = Math.min(e.armor, 8); e.reward = Math.round(e.reward * (1 + 0.05 * G.wave)); }
  return e;
};
const _waveCleared43 = waveCleared;
waveCleared = function () {
  _waveCleared43();
  if (G && G.m.endless && !G.atk && !(G.tested || testOn())) {
    if (G.wave > (P.endlessBest || 0)) { const first = !P.endlessBest; P.endlessBest = G.wave; if (!first && !G.endRecToast) { G.endRecToast = true; toast('New Endless record!', '#ffd24a'); } saveNow(); }
  }
};
// endless: rotate through the theme's real bosses (day 7-12 bosses) every 10 waves
const _bossDef43 = bossDef;
bossDef = function () {
  if (G && G.m.endless && TH.bosses) { const ks = Object.keys(TH.bosses).sort((a, b) => a - b); if (ks.length) return TH.bosses[ks[(Math.max(1, Math.floor((G.wave + 1) / 10)) - 1) % ks.length]]; }
  return _bossDef43();
};
const _jumpWave43 = jumpWave;
jumpWave = function (n) { if (G && G.m.endless && n === G.waveN) n = Math.ceil((G.wave + 1) / 10) * 10; return _jumpWave43(n); };
const _updateHud43 = updateHud;
updateHud = function (f) { _updateHud43(f); if (G && G.m && G.m.endless) { const el = document.getElementById('hWave'); if (el) el.textContent = 'W ' + (G.wave + (G.state === 'wave' ? 1 : 0)) + ' \u221E'; } };

// ---------- Study Blitz (the only study-focused screen) ----------
let BZ = null, bzTimer = null;
function bzPool() { let p = []; try { p = typeof focusPool === 'function' ? focusPool() : []; } catch (e) { p = []; } return p && p.length ? p : QUESTIONS; }
function bzStart(mode) {
  const pool = bzPool().slice();
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  BZ = { mode, t: 60, pool, i: 0, score: 0, streak: 0, bestStreak: 0, right: 0, wrong: 0, dom: {}, phase: 'q', pick: -1, last: 0 };
  clearInterval(bzTimer);
  bzTimer = setInterval(() => {
    if (!BZ || curScreen !== 'blitz') { clearInterval(bzTimer); return; }
    if (BZ.mode === 'time' && BZ.phase === 'q') { BZ.t -= 0.25; if (BZ.t <= 0) { BZ.t = 0; bzEnd(); } else { const el = document.getElementById('bzT'); if (el) el.textContent = Math.ceil(BZ.t) + 's'; } }
  }, 250);
  bzRender();
}
const bzMul = () => 1 + 0.5 * Math.min(4, Math.floor(BZ.streak / 3));
function bzAnswer(k) {
  if (!BZ || BZ.phase !== 'q') return;
  const q = BZ.pool[BZ.i % BZ.pool.length], ok = k === q.answerIndex;
  const d = (q.exam || '') + ' \u00b7 ' + (q.domain || q.objective || 'General');
  BZ.dom[d] = BZ.dom[d] || [0, 0];
  if (ok) { BZ.streak++; BZ.bestStreak = Math.max(BZ.bestStreak, BZ.streak); BZ.last = Math.round(100 * bzMul()); BZ.score += BZ.last; BZ.right++; BZ.dom[d][0]++; sfx('right'); }
  else { BZ.streak = 0; BZ.last = 0; BZ.wrong++; BZ.dom[d][1]++; sfx('wrong'); vib(30); }
  BZ.phase = 'exp'; BZ.pick = k; bzRender();
}
function bzNext() {
  if (!BZ) return;
  BZ.i++;
  if (BZ.mode === 'count' && BZ.i >= 10) { bzEnd(); return; }
  if (BZ.mode === 'time' && BZ.t <= 0) { bzEnd(); return; }
  BZ.phase = 'q'; BZ.pick = -1; bzRender();
}
function bzEnd() {
  if (!BZ || BZ.phase === 'done') return;
  BZ.phase = 'done'; clearInterval(bzTimer);
  P.blitz = P.blitz || { best: {}, runs: 0 };
  P.blitz.runs++;
  BZ.newBest = BZ.score > (P.blitz.best[BZ.mode] || 0);
  if (BZ.newBest) P.blitz.best[BZ.mode] = BZ.score;
  saveNow(); if (BZ.newBest && BZ.score > 0) sfx('win');
  bzRender();
}
function bzRender() {
  if (curScreen !== 'blitz') return;
  const back = '<button class="ghost" data-a="nav" data-s="home" style="margin:-6px 0 6px -8px">\u2190 Back</button>';
  const best = (P.blitz && P.blitz.best) || {};
  let h = back + '<h1>\u26A1 Study Blitz</h1>';
  if (!QUESTIONS.length) { screenEl.innerHTML = h + '<p class="muted">Question bank not loaded yet.</p>'; return; }
  if (!BZ) {
    h += '<p class="muted">Questions only, no tower defense. Streaks raise your multiplier (x1.5 at 3 in a row, up to x3). Uses your Study focus settings.</p>' +
      '<div class="card" style="display:block;padding:12px;margin-bottom:8px"><b>60-second run</b><div class="muted" style="font-size:12px">Clock pauses while you read each explanation. Best: ' + (best.time || 0) + '</div><button class="pri" data-a="bzstart" data-v="time" style="margin-top:8px;min-height:44px;width:100%">Start 60s</button></div>' +
      '<div class="card" style="display:block;padding:12px"><b>10 questions</b><div class="muted" style="font-size:12px">No clock. Best: ' + (best.count || 0) + '</div><button class="pri" data-a="bzstart" data-v="count" style="margin-top:8px;min-height:44px;width:100%">Start 10 questions</button></div>';
  } else if (BZ.phase === 'done') {
    const rows = Object.entries(BZ.dom).sort((a, b) => (b[1][0] + b[1][1]) - (a[1][0] + a[1][1]));
    h += '<div class="card" style="display:block;padding:12px;text-align:center"><div style="font-size:34px;font-weight:900;color:var(--gold)">' + BZ.score + '</div><div class="muted">' + (BZ.newBest && BZ.score ? 'NEW BEST! ' : 'Best ' + (best[BZ.mode] || 0) + ' \u00b7 ') + BZ.right + ' right, ' + BZ.wrong + ' wrong \u00b7 best streak ' + BZ.bestStreak + '</div></div>' +
      '<h2>By domain</h2>' + rows.map(([d, v]) => '<div class="row" style="justify-content:space-between;font-size:13px;padding:4px 0;border-bottom:1px solid var(--line)"><span>' + esc(d) + '</span><span><b style="color:var(--good)">' + v[0] + '\u2713</b> <b style="color:var(--bad)">' + v[1] + '\u2717</b></span></div>').join('') +
      '<div class="btns" style="margin-top:12px"><button class="pri" data-a="bzstart" data-v="' + BZ.mode + '">Play again</button><button data-a="bzmenu">Modes</button></div>';
  } else {
    const q = BZ.pool[BZ.i % BZ.pool.length];
    h += '<div class="row" style="justify-content:space-between;font-weight:800;margin-bottom:6px"><span>Score ' + BZ.score + '</span><span>Streak ' + BZ.streak + ' \u00b7 x' + bzMul() + '</span><span id="bzT">' + (BZ.mode === 'time' ? Math.ceil(BZ.t) + 's' : (BZ.i + 1) + '/10') + '</span></div>' +
      '<div class="muted" style="font-size:12px">' + esc((q.exam || '') + ' \u00b7 ' + (q.domain || '')) + '</div>' + (typeof aslVisual457 === 'function' ? aslVisual457(q) : '') + '<div class="card" style="display:block;padding:12px;margin:6px 0;font-weight:700">' + esc(q.question) + '</div>' +
      q.choices.map((c, k) => { let st = ''; if (BZ.phase === 'exp') { if (k === q.answerIndex) st = 'border-color:var(--good);box-shadow:0 0 0 2px var(--good) inset'; else if (k === BZ.pick) st = 'border-color:var(--bad);box-shadow:0 0 0 2px var(--bad) inset'; } return '<button class="chk" data-a="bzans" data-v="' + k + '" style="min-height:44px;' + st + '">' + esc(c) + '</button>'; }).join('');
    if (BZ.phase === 'exp') h += '<div class="card" style="display:block;padding:10px;margin-top:6px;font-size:13px"><b style="color:' + (BZ.pick === q.answerIndex ? 'var(--good)">Correct +' + BZ.last : 'var(--bad)">Not quite') + '</b><br>' + esc(q.explanation || '') + '</div><button class="pri" data-a="bznext" style="width:100%;min-height:44px;margin-top:8px">Next \u2192</button>';
  }
  screenEl.innerHTML = h;
}
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-a]'); if (!b) return;
  const a = b.dataset.a;
  if (a === 'bzstart') bzStart(b.dataset.v);
  else if (a === 'bzans') bzAnswer(+b.dataset.v);
  else if (a === 'bznext') bzNext();
  else if (a === 'bzmenu') { BZ = null; bzRender(); }
  else if (a === 'endless') startEndless();
});
const _showScreen43 = showScreen;
showScreen = function (s) {
  if (s !== 'blitz') { clearInterval(bzTimer); BZ = null; }
  if (s === 'blitz') { curScreen = s; screenEl.hidden = false; closeModal(); bannerEl.hidden = true; BZ = null; bzRender(); screenEl.scrollTop = 0; return; }
  _showScreen43(s);
  if (s === 'home' && !screenEl.querySelector('#modeRow')) {
    const grid = screenEl.querySelector('.grid2');
    const d = document.createElement('div'); d.id = 'modeRow'; d.className = 'grid2'; d.style.marginTop = '10px';
    d.innerHTML = '<button data-a="endless" style="min-height:52px">\u221E Endless Waves<span style="display:block;font-size:11px;color:var(--dim)">Best wave ' + (P.endlessBest || 0) + '</span></button>' +
      '<button data-a="nav" data-s="blitz" style="min-height:52px">\u26A1 Study Blitz<span style="display:block;font-size:11px;color:var(--dim)">Best ' + Math.max((P.blitz && P.blitz.best.time) || 0, (P.blitz && P.blitz.best.count) || 0) + '</span></button>';
    const anchor = screenEl.querySelector('h2') || grid; if (anchor) anchor.before(d); else screenEl.appendChild(d);
  }
};
Object.assign(window.__TD, { clearField: () => clearField(), jumpWave: (n) => jumpWave(n), atkBranch: (t, id) => chooseAtkBranch(t, id), atkBranchCost: (t) => atkBranchCost(t), endless: () => startEndless(), blitz: () => BZ, bzStart, bzAnswer, bzNext, bzEnd });


// ============================================================ v4.4: Wii/Mii-style toy heroes (big heads, bold faces, gloss, rim light, thick outlines)
const HERO44 = {
  nd_d_intern:   { hat: 'headset', hair: '#6b3f1f', hairS: 'spiky', prop: 'mug', acc: '#34d1ff' },
  nd_d_sysadmin: { hat: 'beanie', hair: '#3b3b48', hairS: 'beard', prop: 'wrench', acc: '#2f5fd0' },
  nd_d_soc:      { hat: 'visor', hair: '#2a1b3d', hairS: 'bob', prop: 'none', acc: '#e04bff' },
  nd_d_zerotrust:{ hat: 'helm', hair: '#000', hairS: 'none', prop: 'shield', acc: '#ffd24a' },
  nd_a_kiddie:   { hat: 'backcap', hair: '#f2c94c', hairS: 'tuft', prop: 'laptop', acc: '#2fbf4a' },
  nd_a_phish:    { hat: 'bucket', hair: '#8a5a2b', hairS: 'none', prop: 'hook', acc: '#ff7a1a' },
  nd_a_ransom:   { hat: 'crown', hair: '#7a2cff', hairS: 'long', prop: 'lock', acc: '#ffd24a' },
  nd_a_apt:      { hat: 'hood', hair: '#000', hairS: 'none', prop: 'wisp', acc: '#b98cff' },
  zo_d_scout:    { hat: 'ranger', hair: '#c46a2a', hairS: 'pony', prop: 'binoc', acc: '#5c8a2e' },
  zo_d_medic:    { hat: 'nurse', hair: '#4a2a18', hairS: 'bun', prop: 'kit', acc: '#ff3b3b' },
  zo_d_sheriff:  { hat: 'cowboy', hair: '#6b4a2a', hairS: 'stache', prop: 'star', acc: '#b07a3a' },
  zo_d_bruiser:  { hat: 'headband', hair: '#000', hairS: 'bald', prop: 'bat', acc: '#ff3b3b' },
  zo_a_patient:  { hat: 'none', hair: '#3d4a2a', hairS: 'messy', prop: 'tag', acc: '#cfe3ff' },
  zo_a_cheer:    { hat: 'none', hair: '#ffcf3a', hairS: 'pigtails', prop: 'pompom', acc: '#ff4fa3' },
  zo_a_butcher:  { hat: 'bandana', hair: '#000', hairS: 'none', prop: 'cleaver', acc: '#c0392b' },
  zo_a_king:     { hat: 'crownT', hair: '#d8d8d8', hairS: 'beard', prop: 'cape', acc: '#ffd24a' },
};
function shade44(hex, f) {
  let n = parseInt(hex.slice(1), 16); if (hex.length === 4) n = parseInt(hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3], 16);
  let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  if (f < 0) { r *= 1 + f; g *= 1 + f; b *= 1 + f; } else { r += (255 - r) * f; g += (255 - g) * f; b += (255 - b) * f; }
  return 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ')';
}
function drawHero44(x, s, h, locked, blink, pose) {
  if (!h) return;
  const th = THEME_BY_ID[h.theme], rc = { common: '#b9c3e6', rare: '#4aa8ff', epic: '#c084fc', legendary: '#ffd24a' }[h.rarity];
  const L = HERO44[h.id] || { hat: 'none', hair: '#333', hairS: 'tuft', prop: 'none', acc: '#fff' };
  const SIL = '#2a3358', OL = locked ? '#141a33' : '#120c1e';
  const C = (c) => locked ? SIL : c;
  const zombie = h.theme === 'zo' && h.side === 'atk';
  const skin = C(zombie ? '#93d46e' : '#ffcfa3'), body = C(h.art.body), acc = C(L.acc), hair = C(L.hair);
  const cx = s / 2, hy = s * 0.42, hr = s * 0.25, lw = Math.max(1.8, s * 0.045);
  const ult = pose === 'ult';
  x.save(); x.lineJoin = 'round'; x.lineCap = 'round';
  // card
  rr(x, 1, 1, s - 2, s - 2, s * 0.16);
  const g = x.createRadialGradient(cx, s * 0.38, s * 0.05, cx, s * 0.5, s * 0.75);
  g.addColorStop(0, locked ? '#1c2447' : (ult ? '#fff3b0' : th.palette.tileA)); g.addColorStop(1, th.palette.bg2); x.fillStyle = g; x.fill();
  x.save(); x.clip();
  if (!locked && (ult || h.rarity === 'legendary' || h.rarity === 'epic')) { // sunburst
    x.globalAlpha = ult ? 0.55 : 0.22; x.fillStyle = ult ? '#ffd24a' : rc;
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; x.beginPath(); x.moveTo(cx, hy); x.arc(cx, hy, s, a, a + Math.PI / 14); x.closePath(); x.fill(); }
    x.globalAlpha = 1;
  }
  const fillO = (col) => { x.fillStyle = col; x.fill(); x.lineWidth = lw; x.strokeStyle = OL; x.stroke(); };
  const gloss = (gx, gy, rx, ry, a) => { if (locked) return; x.save(); x.globalAlpha = 0.5; x.fillStyle = '#ffffff'; x.beginPath(); x.ellipse(gx, gy, rx, ry, a || -0.5, 0, 7); x.fill(); x.restore(); };
  // back layers: cape, long hair, pigtails, hood back
  if (L.prop === 'cape') { x.beginPath(); x.moveTo(cx - s * 0.3, s * 0.66); x.quadraticCurveTo(cx - s * 0.42, s * 0.95, cx - s * 0.38, s * 1.02); x.lineTo(cx + s * 0.38, s * 1.02); x.quadraticCurveTo(cx + s * 0.42, s * 0.95, cx + s * 0.3, s * 0.66); x.closePath(); fillO(C('#8e1b3a')); }
  if (L.hairS === 'long') { x.beginPath(); x.moveTo(cx - hr * 1.1, hy - hr * 0.2); x.quadraticCurveTo(cx - hr * 1.35, hy + hr * 1.3, cx - hr * 0.6, hy + hr * 1.5); x.lineTo(cx + hr * 0.6, hy + hr * 1.5); x.quadraticCurveTo(cx + hr * 1.35, hy + hr * 1.3, cx + hr * 1.1, hy - hr * 0.2); x.closePath(); fillO(hair); }
  if (L.hairS === 'pigtails') for (const d of [-1, 1]) { x.beginPath(); x.ellipse(cx + d * hr * 1.25, hy + hr * 0.1, hr * 0.38, hr * 0.62, d * 0.5, 0, 7); fillO(hair); }
  if (L.hat === 'hood') { x.beginPath(); x.arc(cx, hy, hr * 1.32, 0, 7); fillO(C('#3a2466')); }
  // body: chunky toy torso
  const bw = L.hairS === 'bald' ? s * 0.3 : s * 0.25;
  rr(x, cx - bw, s * 0.66, bw * 2, s * 0.45, s * 0.12); fillO(body);
  x.save(); rr(x, cx - bw, s * 0.66, bw * 2, s * 0.45, s * 0.12); x.clip(); x.fillStyle = locked ? SIL : shade44(h.art.body, -0.25); x.fillRect(cx + bw * 0.35, s * 0.66, bw, s * 0.45); x.restore();
  gloss(cx - bw * 0.5, s * 0.73, bw * 0.35, s * 0.03, -0.2);
  if (L.prop === 'kit' || L.prop === 'tag') { x.fillStyle = acc; x.fillRect(cx - s * 0.025, s * 0.74, s * 0.05, s * 0.14); x.fillRect(cx - s * 0.07, s * 0.785, s * 0.14, s * 0.05); }
  if (L.prop === 'star') { x.fillStyle = C('#ffd24a'); poly(x, cx - s * 0.1, s * 0.8, s * 0.06, 5, -Math.PI / 2); x.fill(); x.lineWidth = lw * 0.6; x.strokeStyle = OL; x.stroke(); }
  if (L.hat === 'bandana') { x.fillStyle = C('#f0f0f0'); rr(x, cx - bw * 0.7, s * 0.72, bw * 1.4, s * 0.3, s * 0.04); x.fill(); x.lineWidth = lw * 0.6; x.strokeStyle = OL; x.stroke(); }
  // mitts (ULT pose: raised)
  for (const d of [-1, 1]) {
    const mx = ult ? cx + d * s * 0.36 : cx + d * (bw + s * 0.04), my = ult ? s * 0.26 : s * 0.86;
    if (ult) { x.strokeStyle = OL; x.lineWidth = s * 0.09; x.beginPath(); x.moveTo(cx + d * bw * 0.8, s * 0.72); x.lineTo(mx, my); x.stroke(); x.strokeStyle = body; x.lineWidth = s * 0.06; x.stroke(); }
    x.beginPath(); x.arc(mx, my, s * 0.055, 0, 7); fillO(skin);
  }
  // head
  x.beginPath(); x.arc(cx, hy, hr, 0, 7);
  if (locked) fillO(SIL); else {
    const baseSkin = zombie ? '#93d46e' : '#ffcfa3';
    const hg = x.createRadialGradient(cx - hr * 0.35, hy - hr * 0.4, hr * 0.1, cx, hy, hr * 1.05);
    hg.addColorStop(0, shade44(baseSkin, 0.38)); hg.addColorStop(0.62, baseSkin); hg.addColorStop(1, shade44(baseSkin, -0.18));
    fillO(hg);
    x.save(); x.beginPath(); x.arc(cx, hy, hr * 0.94, 0, 7); x.clip();
    x.fillStyle = 'rgba(255,255,255,.28)'; x.beginPath(); x.ellipse(cx - hr * 0.38, hy - hr * 0.48, hr * 0.38, hr * 0.18, -0.45, 0, 7); x.fill();
    x.fillStyle = 'rgba(15,23,42,.12)'; x.beginPath(); x.arc(cx + hr * 0.32, hy + hr * 0.36, hr * 0.85, 0.2, 1.35); x.fill();
    x.restore();
  }
  if (!locked) { x.save(); x.globalAlpha = 0.7; x.strokeStyle = '#ffffff'; x.lineWidth = lw * 0.7; x.beginPath(); x.arc(cx, hy, hr - lw * 0.9, 0.05 * Math.PI, 0.42 * Math.PI); x.stroke(); x.restore(); } // rim light
  // face
  const faceHidden = L.hat === 'hood' || L.hat === 'visor';
  if (!locked && !faceHidden) {
    const ey = hy + hr * 0.08, ex = hr * 0.36;
    for (const d of [-1, 1]) {
      if (blink) { x.strokeStyle = '#1b1430'; x.lineWidth = lw * 0.8; x.beginPath(); x.moveTo(cx + d * ex - hr * 0.12, ey); x.lineTo(cx + d * ex + hr * 0.12, ey); x.stroke(); }
      else { x.fillStyle = zombie ? '#3a0d0d' : '#1b1430'; x.beginPath(); x.ellipse(cx + d * ex, ey, hr * 0.12, hr * 0.17, 0, 0, 7); x.fill(); x.fillStyle = '#ffffff'; x.beginPath(); x.arc(cx + d * ex - hr * 0.04, ey - hr * 0.07, hr * 0.05, 0, 7); x.fill(); }
      if (h.side === 'atk') { x.strokeStyle = '#1b1430'; x.lineWidth = lw * 0.8; x.beginPath(); x.moveTo(cx + d * ex - d * hr * 0.16, ey - hr * 0.3); x.lineTo(cx + d * ex + d * hr * 0.14, ey - hr * 0.22); x.stroke(); }
      x.fillStyle = zombie ? 'rgba(120,200,90,.6)' : 'rgba(255,110,130,.45)'; x.beginPath(); x.ellipse(cx + d * hr * 0.6, hy + hr * 0.38, hr * 0.14, hr * 0.09, 0, 0, 7); x.fill();
    }
    x.strokeStyle = '#1b1430'; x.lineWidth = lw * 0.8; x.beginPath();
    if (ult) { x.fillStyle = '#5a1a2a'; x.ellipse(cx, hy + hr * 0.45, hr * 0.17, hr * 0.13, 0, 0, 7); x.fill(); }
    else if (h.side === 'atk') { x.moveTo(cx - hr * 0.2, hy + hr * 0.48); x.quadraticCurveTo(cx + hr * 0.05, hy + hr * 0.58, cx + hr * 0.25, hy + hr * 0.4); x.stroke(); }
    else { x.arc(cx, hy + hr * 0.32, hr * 0.2, 0.2 * Math.PI, 0.8 * Math.PI); x.stroke(); }
    if (L.hairS === 'stache') { x.fillStyle = hair; x.beginPath(); x.ellipse(cx - hr * 0.16, hy + hr * 0.33, hr * 0.18, hr * 0.08, 0.3, 0, 7); x.ellipse(cx + hr * 0.16, hy + hr * 0.33, hr * 0.18, hr * 0.08, -0.3, 0, 7); x.fill(); }
    if (zombie && L.hairS === 'messy') { x.strokeStyle = '#3d5a2a'; x.lineWidth = lw * 0.5; x.beginPath(); x.moveTo(cx + hr * 0.5, hy - hr * 0.5); x.lineTo(cx + hr * 0.2, hy - hr * 0.2); for (let i = 0; i < 3; i++) { const t = i / 2; x.moveTo(cx + hr * (0.45 - 0.25 * t) - hr * 0.08, hy - hr * (0.45 - 0.25 * t) - hr * 0.08); x.lineTo(cx + hr * (0.45 - 0.25 * t) + hr * 0.08, hy - hr * (0.45 - 0.25 * t) + hr * 0.08); } x.stroke(); }
  }
  if (L.hairS === 'beard') { x.beginPath(); x.moveTo(cx - hr * 0.85, hy + hr * 0.2); x.quadraticCurveTo(cx, hy + hr * 1.55, cx + hr * 0.85, hy + hr * 0.2); x.quadraticCurveTo(cx, hy + hr * 0.75, cx - hr * 0.85, hy + hr * 0.2); fillO(hair); }
  // hair on top
  const top = hy - hr;
  const cap = (col, y0) => { x.beginPath(); x.arc(cx, y0, hr * 1.04, Math.PI, 2 * Math.PI); x.closePath(); fillO(col); };
  switch (L.hairS) {
    case 'spiky': x.beginPath(); x.moveTo(cx - hr * 0.95, hy - hr * 0.2); for (let i = 0; i <= 5; i++) { const a = Math.PI + i * Math.PI / 5; x.lineTo(cx + Math.cos(a) * hr * 1.35, hy - hr * 0.15 + Math.sin(a) * hr * 1.3); if (i < 5) { const b = a + Math.PI / 10; x.lineTo(cx + Math.cos(b) * hr * 0.95, hy - hr * 0.15 + Math.sin(b) * hr * 0.95); } } x.closePath(); fillO(hair); break;
    case 'bob': case 'long': case 'pigtails': case 'bun': case 'pony': cap(hair, hy - hr * 0.12); break;
    case 'tuft': case 'messy': x.beginPath(); x.moveTo(cx - hr * 0.3, top + hr * 0.15); x.quadraticCurveTo(cx - hr * 0.1, top - hr * 0.6, cx + hr * 0.1, top + hr * 0.1); x.quadraticCurveTo(cx + hr * 0.35, top - hr * 0.45, cx + hr * 0.45, top + hr * 0.2); fillO(hair); break;
  }
  if (L.hairS === 'bun') { x.beginPath(); x.arc(cx, top - hr * 0.1, hr * 0.3, 0, 7); fillO(hair); }
  if (L.hairS === 'pony') { x.beginPath(); x.ellipse(cx + hr * 1.05, hy - hr * 0.1, hr * 0.25, hr * 0.55, -0.4, 0, 7); fillO(hair); }
  // hats
  switch (L.hat) {
    case 'headset': x.strokeStyle = OL; x.lineWidth = s * 0.07; x.beginPath(); x.arc(cx, hy, hr * 1.15, Math.PI * 1.05, Math.PI * 1.95); x.stroke(); x.strokeStyle = acc; x.lineWidth = s * 0.04; x.stroke();
      for (const d of [-1, 1]) { x.beginPath(); x.ellipse(cx + d * hr * 1.08, hy, hr * 0.2, hr * 0.3, 0, 0, 7); fillO(acc); }
      x.strokeStyle = OL; x.lineWidth = lw * 0.8; x.beginPath(); x.moveTo(cx + hr * 1.08, hy + hr * 0.25); x.quadraticCurveTo(cx + hr * 0.9, hy + hr * 0.75, cx + hr * 0.35, hy + hr * 0.7); x.stroke(); x.beginPath(); x.arc(cx + hr * 0.32, hy + hr * 0.7, hr * 0.1, 0, 7); fillO(C('#222')); break;
    case 'beanie': cap(acc, hy - hr * 0.25); rr(x, cx - hr * 1.08, hy - hr * 0.42, hr * 2.16, hr * 0.32, hr * 0.12); fillO(C(shade44(L.acc, -0.3))); x.beginPath(); x.arc(cx, top - hr * 0.35, hr * 0.2, 0, 7); fillO(C('#ffffff')); break;
    case 'visor': cap(hair, hy - hr * 0.12); rr(x, cx - hr * 1.05, hy - hr * 0.22, hr * 2.1, hr * 0.5, hr * 0.25); fillO(C('#1a1030'));
      if (!locked) { const vg = x.createLinearGradient(cx - hr, 0, cx + hr, 0); vg.addColorStop(0, L.acc); vg.addColorStop(0.5, '#ffffff'); vg.addColorStop(1, L.acc); x.fillStyle = vg; x.globalAlpha = blink ? 0.4 : 0.95; rr(x, cx - hr * 0.85, hy - hr * 0.1, hr * 1.7, hr * 0.24, hr * 0.12); x.fill(); x.globalAlpha = 1; }
      x.strokeStyle = '#1b1430'; x.lineWidth = lw * 0.8; x.beginPath(); x.arc(cx, hy + hr * 0.45, hr * 0.18, 0.2 * Math.PI, 0.8 * Math.PI); x.stroke(); break;
    case 'helm': x.beginPath(); x.arc(cx, hy - hr * 0.05, hr * 1.12, Math.PI, 2 * Math.PI); x.lineTo(cx + hr * 1.12, hy + hr * 0.15); x.lineTo(cx - hr * 1.12, hy + hr * 0.15); x.closePath(); fillO(acc);
      x.beginPath(); x.moveTo(cx, top - hr * 0.1); x.quadraticCurveTo(cx + hr * 0.6, top - hr * 1.0, cx + hr * 1.2, top - hr * 0.5); x.quadraticCurveTo(cx + hr * 0.6, top - hr * 0.2, cx, top - hr * 0.1); fillO(C('#ff4d6d')); gloss(cx - hr * 0.5, hy - hr * 0.7, hr * 0.3, hr * 0.12); break;
    case 'backcap': cap(acc, hy - hr * 0.18); rr(x, cx - hr * 1.45, hy - hr * 0.32, hr * 0.7, hr * 0.22, hr * 0.1); fillO(acc); gloss(cx - hr * 0.3, hy - hr * 0.85, hr * 0.3, hr * 0.12); break;
    case 'bucket': x.beginPath(); x.moveTo(cx - hr * 0.8, hy - hr * 0.3); x.lineTo(cx - hr * 0.6, top - hr * 0.3); x.lineTo(cx + hr * 0.6, top - hr * 0.3); x.lineTo(cx + hr * 0.8, hy - hr * 0.3); x.closePath(); fillO(acc); x.beginPath(); x.ellipse(cx, hy - hr * 0.3, hr * 1.35, hr * 0.28, 0, 0, 7); fillO(acc); x.fillStyle = C('#3a6ad0'); x.beginPath(); x.arc(cx + hr * 0.3, top + hr * 0.15, hr * 0.12, 0, 7); x.fill(); break;
    case 'crown': case 'crownT': x.save(); if (L.hat === 'crownT') { x.translate(cx, top); x.rotate(0.2); x.translate(-cx, -top); }
      x.beginPath(); x.moveTo(cx - hr * 0.8, top + hr * 0.35); x.lineTo(cx - hr * 0.9, top - hr * 0.55); x.lineTo(cx - hr * 0.45, top - hr * 0.1); x.lineTo(cx, top - hr * 0.75); x.lineTo(cx + hr * 0.45, top - hr * 0.1); x.lineTo(cx + hr * 0.9, top - hr * 0.55); x.lineTo(cx + hr * 0.8, top + hr * 0.35); x.closePath(); fillO(C('#ffd24a'));
      x.fillStyle = C('#ff3b6b'); x.beginPath(); x.arc(cx, top + hr * 0.05, hr * 0.12, 0, 7); x.fill(); gloss(cx - hr * 0.4, top - hr * 0.1, hr * 0.15, hr * 0.07); x.restore(); break;
    case 'hood': x.beginPath(); x.arc(cx, hy + hr * 0.1, hr * 0.85, 0, 7); x.fillStyle = C('#0c0618'); x.fill();
      if (!locked) { x.fillStyle = L.acc; x.shadowColor = L.acc; x.shadowBlur = s * 0.06; for (const d of [-1, 1]) { x.beginPath(); x.ellipse(cx + d * hr * 0.3, hy + hr * 0.05, hr * 0.16, blink ? hr * 0.03 : hr * 0.1, d * -0.3, 0, 7); x.fill(); } x.shadowBlur = 0; }
      x.beginPath(); x.moveTo(cx - hr * 1.1, hy - hr * 0.6); x.quadraticCurveTo(cx, top - hr * 0.9, cx + hr * 1.1, hy - hr * 0.6); x.quadraticCurveTo(cx, top - hr * 0.2, cx - hr * 1.1, hy - hr * 0.6); fillO(C('#3a2466')); break;
    case 'ranger': x.beginPath(); x.ellipse(cx, hy - hr * 0.45, hr * 1.55, hr * 0.3, 0, 0, 7); fillO(acc); x.beginPath(); x.moveTo(cx - hr * 0.7, hy - hr * 0.5); x.lineTo(cx - hr * 0.5, top - hr * 0.5); x.quadraticCurveTo(cx, top - hr * 0.2, cx + hr * 0.5, top - hr * 0.5); x.lineTo(cx + hr * 0.7, hy - hr * 0.5); x.closePath(); fillO(acc); x.fillStyle = C('#3a2a18'); x.fillRect(cx - hr * 0.7, hy - hr * 0.75, hr * 1.4, hr * 0.16); break;
    case 'nurse': rr(x, cx - hr * 0.7, top - hr * 0.35, hr * 1.4, hr * 0.55, hr * 0.12); fillO(C('#ffffff')); x.fillStyle = acc; x.fillRect(cx - hr * 0.08, top - hr * 0.27, hr * 0.16, hr * 0.4); x.fillRect(cx - hr * 0.2, top - hr * 0.15, hr * 0.4, hr * 0.16); break;
    case 'cowboy': x.beginPath(); x.moveTo(cx - hr * 1.7, hy - hr * 0.55); x.quadraticCurveTo(cx, hy - hr * 0.1, cx + hr * 1.7, hy - hr * 0.55); x.quadraticCurveTo(cx, hy - hr * 0.6, cx - hr * 1.7, hy - hr * 0.55); fillO(acc);
      x.beginPath(); x.moveTo(cx - hr * 0.75, hy - hr * 0.45); x.lineTo(cx - hr * 0.65, top - hr * 0.55); x.quadraticCurveTo(cx, top - hr * 0.2, cx + hr * 0.65, top - hr * 0.55); x.lineTo(cx + hr * 0.75, hy - hr * 0.45); x.closePath(); fillO(acc); x.fillStyle = C('#3a2414'); x.fillRect(cx - hr * 0.72, hy - hr * 0.72, hr * 1.44, hr * 0.16); break;
    case 'headband': rr(x, cx - hr * 1.02, hy - hr * 0.62, hr * 2.04, hr * 0.26, hr * 0.1); fillO(acc); x.beginPath(); x.moveTo(cx + hr * 0.95, hy - hr * 0.5); x.lineTo(cx + hr * 1.45, hy - hr * 0.2); x.lineTo(cx + hr * 1.35, hy - hr * 0.6); x.closePath(); fillO(acc); gloss(cx - hr * 0.35, top + hr * 0.3, hr * 0.28, hr * 0.12); break;
    case 'bandana': cap(acc, hy - hr * 0.2); x.fillStyle = C('#ffffff'); for (const [px, py] of [[-0.5, -0.6], [0.1, -0.85], [0.55, -0.5]]) { x.beginPath(); x.arc(cx + hr * px, hy + hr * py, hr * 0.07, 0, 7); x.fill(); } break;
  }
  // props (right side)
  const px = s * 0.82, py = s * 0.8;
  switch (L.prop) {
    case 'mug': rr(x, px - s * 0.06, py - s * 0.06, s * 0.11, s * 0.13, s * 0.02); fillO(C('#ffffff')); x.lineWidth = lw * 0.7; x.strokeStyle = OL; x.beginPath(); x.arc(px + s * 0.06, py, s * 0.035, -1.3, 1.3); x.stroke(); break;
    case 'wrench': x.save(); x.translate(px, py - s * 0.05); x.rotate(0.6); rr(x, -s * 0.025, -s * 0.02, s * 0.05, s * 0.2, s * 0.02); fillO(C('#c8d3e6')); x.beginPath(); x.arc(0, -s * 0.03, s * 0.06, 0.6 * Math.PI, 2.4 * Math.PI); fillO(C('#c8d3e6')); x.restore(); break;
    case 'shield': x.beginPath(); x.moveTo(px - s * 0.1, py - s * 0.1); x.lineTo(px + s * 0.1, py - s * 0.1); x.lineTo(px + s * 0.09, py + s * 0.04); x.quadraticCurveTo(px, py + s * 0.14, px - s * 0.09, py + s * 0.04); x.closePath(); fillO(C('#3a6ad0')); x.fillStyle = C('#ffd24a'); poly(x, px, py - s * 0.02, s * 0.04, 5, -Math.PI / 2); x.fill(); break;
    case 'laptop': x.save(); x.translate(px - s * 0.02, py); rr(x, -s * 0.09, -s * 0.08, s * 0.16, s * 0.11, s * 0.015); fillO(C('#3b4252')); x.fillStyle = C('#5dff9b'); x.fillRect(-s * 0.07, -s * 0.06, s * 0.12, s * 0.07); x.restore(); break;
    case 'rod': x.strokeStyle = OL; x.lineWidth = s * 0.04; x.beginPath(); x.moveTo(px, s * 0.98); x.lineTo(px + s * 0.08, s * 0.5); x.stroke(); x.strokeStyle = C('#a0602a'); x.lineWidth = s * 0.022; x.stroke(); x.strokeStyle = C('#ffffff'); x.lineWidth = 1; x.beginPath(); x.moveTo(px + s * 0.08, s * 0.5); x.lineTo(px + s * 0.08, s * 0.66); x.stroke(); x.strokeStyle = C('#c8d3e6'); x.lineWidth = s * 0.02; x.beginPath(); x.arc(px + s * 0.05, s * 0.67, s * 0.03, 0, Math.PI); x.stroke(); break;
    case 'lock': rr(x, px - s * 0.07, py - s * 0.03, s * 0.14, s * 0.11, s * 0.02); fillO(C('#ffd24a')); x.strokeStyle = OL; x.lineWidth = lw; x.beginPath(); x.arc(px, py - s * 0.03, s * 0.045, Math.PI, 2 * Math.PI); x.stroke(); break;
    case 'binoc': for (const d of [-1, 1]) { x.beginPath(); x.arc(px + d * s * 0.035, py, s * 0.04, 0, 7); fillO(C('#2b2f45')); } break;
    case 'kit': rr(x, px - s * 0.08, py - s * 0.05, s * 0.15, s * 0.11, s * 0.02); fillO(C('#ffffff')); x.fillStyle = acc; x.fillRect(px - s * 0.012, py - s * 0.035, s * 0.024, s * 0.08); x.fillRect(px - s * 0.04, py - s * 0.007, s * 0.08, s * 0.024); break;
    case 'bat': x.save(); x.translate(px, s * 0.95); x.rotate(0.35); x.beginPath(); x.moveTo(-s * 0.02, 0); x.lineTo(-s * 0.045, -s * 0.38); x.quadraticCurveTo(0, -s * 0.45, s * 0.045, -s * 0.38); x.lineTo(s * 0.02, 0); x.closePath(); fillO(C('#c68a4a')); x.restore(); break;
    case 'pompom': for (const d of [-1, 1]) { const qx = cx + d * (ult ? s * 0.36 : bw + s * 0.06), qy = ult ? s * 0.22 : s * 0.84; x.fillStyle = acc; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; x.beginPath(); x.arc(qx + Math.cos(a) * s * 0.04, qy + Math.sin(a) * s * 0.04, s * 0.035, 0, 7); x.fill(); } } break;
    case 'cleaver': x.save(); x.translate(px, py); x.rotate(-0.3); rr(x, -s * 0.07, -s * 0.12, s * 0.12, s * 0.1, s * 0.015); fillO(C('#d9dde8')); rr(x, -s * 0.02, -s * 0.03, s * 0.04, s * 0.12, s * 0.01); fillO(C('#6b4a2a')); x.restore(); break;
    case 'hook': x.save(); x.strokeStyle = OL; x.lineWidth = s * 0.045; x.lineCap = 'round';
      x.beginPath(); x.moveTo(px + s * 0.03, py - s * 0.2); x.lineTo(px + s * 0.03, py + s * 0.02); x.arc(px - s * 0.03, py + s * 0.02, s * 0.06, 0, Math.PI); x.stroke();
      x.strokeStyle = C('#ffd24a'); x.lineWidth = s * 0.024; x.stroke();
      x.fillStyle = C('#fff6cc'); x.beginPath(); x.arc(px - s * 0.09, py, s * 0.024, 0, 7); x.fill(); x.restore(); break;
    case 'wisp': x.save(); x.fillStyle = C('#e879f9'); x.globalAlpha = 0.88;
      x.beginPath(); x.arc(px - s * 0.02, py - s * 0.08, s * 0.075, Math.PI, 0);
      x.lineTo(px + s * 0.055, py + s * 0.06); x.lineTo(px + s * 0.015, py + s * 0.02);
      x.lineTo(px - s * 0.02, py + s * 0.07); x.lineTo(px - s * 0.055, py + s * 0.02);
      x.lineTo(px - s * 0.095, py + s * 0.06); x.closePath(); x.fill();
      x.strokeStyle = OL; x.lineWidth = lw * 0.7; x.stroke();
      if (!locked) { x.fillStyle = '#1b1430'; x.beginPath(); x.arc(px - s * 0.045, py - s * 0.07, s * 0.015, 0, 7); x.arc(px + s * 0.005, py - s * 0.07, s * 0.015, 0, 7); x.fill(); }
      x.restore(); break;
    case 'tag': rr(x, px - s * 0.06, py - s * 0.04, s * 0.11, s * 0.07, s * 0.015); fillO(C('#ffffff')); break;
  }
  x.restore();
  // rarity frame
  rr(x, 1, 1, s - 2, s - 2, s * 0.16); x.lineWidth = Math.max(2, s * 0.05); x.strokeStyle = locked ? '#3a446e' : rc; x.stroke();
  if (!locked) { x.save(); x.globalAlpha = 0.25; x.strokeStyle = '#ffffff'; x.lineWidth = Math.max(1, s * 0.015); rr(x, s * 0.05, s * 0.05, s * 0.9, s * 0.9, s * 0.13); x.stroke(); x.restore(); }
  x.restore();
}
// cache: portraits are drawn once per (hero, size, state) into an offscreen canvas; the battlefield badge reuses it every frame
const HERO_CACHE = new Map();
function heroSprite44(h, s, locked, blink, pose) {
  const k = h.id + '|' + Math.round(s) + '|' + (locked ? 1 : 0) + (blink ? 1 : 0) + (pose || '');
  let c = HERO_CACHE.get(k);
  if (!c) { if (HERO_CACHE.size > 120) HERO_CACHE.clear(); c = document.createElement('canvas'); c.width = c.height = Math.ceil(s * DPR); const x = c.getContext('2d'); x.scale(DPR, DPR); drawHero44(x, s, h, locked, blink, pose); HERO_CACHE.set(k, c); }
  return c;
}
drawHeroArt = function (x, s, h, locked) {
  if (!h) return;
  if (typeof ctx !== 'undefined' && x === ctx && G) { // battlefield badge
    const t = performance.now() / 1000, blink = (t % 3.7) < 0.14;
    const pose = (!G.atk && ((G.ultReady && !G.ultUsed) || G.ultFlash > 0)) ? 'ult' : '';
    x.drawImage(heroSprite44(h, s, false, blink, pose), 0, 0, s, s);
    return;
  }
  drawHero44(x, s, h, locked, false, '');
};
// menu portraits blink now and then (only visible canvases, cheap)
setInterval(() => {
  if (screenEl.hidden && modalEl.hidden) return;
  const cs = [...document.querySelectorAll('canvas[data-hero]')].filter((c) => c.dataset.locked !== '1'); if (!cs.length) return;
  const c = cs[Math.floor(Math.random() * cs.length)], h = HERO_BY_ID[c.dataset.hero]; if (!h) return;
  const x = c.getContext('2d'), sz = c.width / DPR;
  x.setTransform(DPR, 0, 0, DPR, 0, 0); x.clearRect(0, 0, sz, sz); drawHero44(x, sz, h, false, true, '');
  setTimeout(() => { x.setTransform(DPR, 0, 0, DPR, 0, 0); x.clearRect(0, 0, sz, sz); drawHero44(x, sz, h, false, false, ''); }, 140);
}, 1600);


// ---------- v4.4: toy-style enemies: thick dark outline, glossy top light, soft underside shade (all shapes, both themes, bosses) ----------
function toyify44(x, s, paint) {
  const W = x.canvas.width, H = x.canvas.height, m = x.getTransform();
  const off = document.createElement('canvas'); off.width = W; off.height = H;
  const o = off.getContext('2d'); o.setTransform(m); paint(o);
  const sil = document.createElement('canvas'); sil.width = W; sil.height = H;
  const q = sil.getContext('2d'); q.drawImage(off, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#120c1e'; q.fillRect(0, 0, W, H);
  const px = s * m.a;   // sprite size in device pixels
  o.setTransform(1, 0, 0, 1, 0, 0); o.globalCompositeOperation = 'source-atop';
  const g = o.createLinearGradient(0, H * 0.05, 0, H * 0.95); g.addColorStop(0, 'rgba(255,255,255,0.38)'); g.addColorStop(0.42, 'rgba(255,255,255,0)'); g.addColorStop(0.7, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.28)');
  o.fillStyle = g; o.fillRect(0, 0, W, H);
  o.fillStyle = 'rgba(255,255,255,0.55)'; o.beginPath(); o.ellipse(px * 0.37, px * 0.3, px * 0.12, px * 0.06, -0.6, 0, 7); o.fill();
  x.save(); x.setTransform(1, 0, 0, 1, 0, 0);
  const d = Math.max(1.5, px * 0.045);
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; x.drawImage(sil, Math.cos(a) * d, Math.sin(a) * d); }
  x.drawImage(off, 0, 0); x.restore();
}
const _drawEnemy44 = drawEnemy;
drawEnemy = function (x, s, type, elite, white, skin) { if (white) return _drawEnemy44(x, s, type, elite, white, skin); toyify44(x, s, (o) => _drawEnemy44(o, s, type, elite, white, skin)); };
const _drawExtraEnemy44 = drawExtraEnemy;
drawExtraEnemy = function (x, s, e, white) { if (white) return _drawExtraEnemy44(x, s, e, white); toyify44(x, s, (o) => _drawExtraEnemy44(o, s, e, white)); };


// ---------- v4.4: three more original NES-style tracks (2 pulses + triangle bass + noise drums), rotated by mission ----------
Object.assign(TRACKS, {
  // overworld: bright G major march
  over: { bpm: 132, duty: [0.25, 0.5],
    leadA: 'G4 . B4 D5 G5 . F#5 . E5 . D5 . B4 . . .  C5 . E5 G5 C6 . B5 . A5 . G5 . E5 . . .  D5 . F#5 A5 D6 . C6 . B5 . A5 . F#5 . G5 .  A5 . G5 . F#5 . D5 . G5 . . . . . . .',
    leadB: 'B5 . . A5 G5 . D5 . E5 . G5 . B5 . . .  C6 . . B5 A5 . E5 . F#5 . A5 . C6 . . .  B5 . A5 . G5 . F#5 . E5 . D5 . C5 . B4 .  A4 . B4 C5 D5 . F#5 . G5 . . . D5 . . .',
    bassA: 'G2 . D3 . G2 . D3 .  C3 . G3 . C3 . G3 .  D3 . A3 . D3 . A3 .  G2 . D3 . G2 G2 A2 B2',
    bassB: 'E2 . B2 . E2 . B2 .  C3 . G2 . C3 . G2 .  D3 . A2 . D3 . A2 .  G2 . D3 . G2 . . .',
    arpA: 'G4 B4 D5 B4  C5 E5 G5 E5  D5 F#5 A5 F#5  G4 B4 D5 B4',
    arpB: 'E4 G4 B4 G4  C5 E5 G5 E5  D5 F#5 A5 F#5  G4 B4 D5 G5',
    drum: 'k . h . s . h . k k h . s . h h' },
  // cave: slow, sparse A minor with a raised 7th
  cave: { bpm: 100, duty: [0.125, 0.25],
    leadA: 'A4 . . . C5 . B4 . A4 . . . E4 . . .  F4 . . . A4 . G#4 . A4 . . . . . . .  A4 . . . C5 . D5 . E5 . . . F5 . E5 .  D5 . C5 . B4 . G#4 . A4 . . . . . . .',
    leadB: 'E5 . . . F5 . E5 . D5 . . . C5 . . .  D5 . . . E5 . D5 . C5 . B4 . A4 . . .  Bb4 . . . A4 . G#4 . A4 . B4 . C5 . D5 .  E5 . . . . . G#4 . A4 . . . . . . .',
    bassA: 'A1 . . . A2 . . .  A1 . . . A2 . . .  F1 . . . F2 . . .  E1 . . . E2 . G#2 .',
    bassB: 'D2 . . . D3 . . .  A1 . . . A2 . . .  Bb1 . . . Bb2 . . .  E2 . . . E1 . . .',
    arpA: 'A3 C4 E4 C4  A3 C4 E4 C4  F3 A3 C4 A3  E3 G#3 B3 G#3',
    arpB: 'D4 F4 A4 F4  A3 C4 E4 C4  Bb3 D4 F4 D4  E4 G#4 B4 G#4',
    drum: 'k . . . . . h . s . . . . . h .' },
  // calm home: F major lullaby
  calm: { bpm: 88, duty: [0.5, 0.5],
    leadA: 'C5 . . . F5 . . . E5 . D5 . C5 . . .  A4 . . . Bb4 . C5 . D5 . . . C5 . . .  Bb4 . . . D5 . . . C5 . Bb4 . A4 . . .  G4 . A4 . Bb4 . G4 . F4 . . . . . . .',
    leadB: 'A5 . . . G5 . F5 . E5 . . . F5 . G5 .  F5 . . . E5 . D5 . C5 . . . . . . .  D5 . . . E5 . F5 . G5 . . . A5 . G5 .  F5 . E5 . G5 . E5 . F5 . . . . . . .',
    bassA: 'F2 . . . C3 . . .  D2 . . . A2 . . .  Bb1 . . . F2 . . .  C2 . . . C3 . . .',
    bassB: 'F2 . . . A2 . . .  C2 . . . E2 . . .  Bb1 . . . D2 . . .  C2 . . . F2 . . .',
    arpA: 'F4 A4 C5 A4  D4 F4 A4 F4  Bb3 D4 F4 D4  C4 E4 G4 E4',
    arpB: 'F4 A4 C5 F5  C4 E4 G4 C5  Bb3 D4 F4 Bb4  C4 E4 G4 Bb4',
    drum: 'k . . . h . . . s . . . h . . .' },
});
const WAVE_ROT44 = ['wave', 'over', 'cave'];
const _wantTrack44 = wantTrack;
wantTrack = function () {
  const w = _wantTrack44();
  if (w === 'home') return (new Date().getDate() % 2) ? 'calm' : 'home';   // home screen alternates by calendar day
  if (w === 'wave' && G && G.m) { const k = G.m.endless ? Math.floor((G.wave || 0) / 5) : ((G.day || 1) - 1); return WAVE_ROT44[((k % 3) + 3) % 3]; }
  return w;
};


// ============================================================ v4.5: Blitz "Review missed"
// P.missed45 maps question id -> consecutive correct answers since the last miss. Wrong answer: id added (count 0).
// Two correct answers in a row (any quiz path) remove it from the list.
function missed45() { return P.missed45 && typeof P.missed45 === 'object' ? P.missed45 : (P.missed45 = {}); }
function noteMissed45(q, ok) {
  if (!q || !q.id) return false;
  const m = missed45();
  if (!ok) { m[q.id] = 0; return false; }
  if (!(q.id in m)) return false;
  m[q.id] = (m[q.id] || 0) + 1;
  if (m[q.id] >= 2) { delete m[q.id]; if (BZ && BZ.mode === 'review') BZ.cleared = (BZ.cleared || 0) + 1; return true; }
  return false;
}
// one-time seed from spaced repetition: questions answered wrong before v4.5 and not yet mastered count as missed
function seedMissed45() {
  if (P.missedSeed45) return;
  const m = missed45();
  for (const [id, s] of Object.entries(P.srs || {})) if (s && s.wrong > 0 && !s.mastered && !(id in m)) m[id] = 0;
  P.missedSeed45 = true;
}
const _recordAnswer45 = recordAnswer;
recordAnswer = function (q, correct) { _recordAnswer45(q, correct); try { seedMissed45(); noteMissed45(q, correct); } catch (e) { /* ignore */ } };
const Q_BY_ID45 = () => { const o = {}; for (const q of QUESTIONS) o[q.id] = q; return o; };
function missedInFocus45() {
  seedMissed45();
  const m = missed45(), by = Q_BY_ID45();
  return bzPool().filter((q) => q.id in m && by[q.id]);
}
function focusLabel45() { try { return focusSummary(); } catch (e) { return 'your Study focus'; } }

const _bzStart45 = bzStart;
bzStart = function (mode) {
  if (mode !== 'review') { _bzStart45(mode); if (BZ) BZ.cleared = 0; return; }
  const pool = missedInFocus45().slice();
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  clearInterval(bzTimer);
  if (!pool.length) { BZ = { mode: 'review', phase: 'empty', pool, i: 0, score: 0, streak: 0, bestStreak: 0, right: 0, wrong: 0, dom: {}, cleared: 0, startN: 0 }; bzRender(); return; }
  BZ = { mode: 'review', t: 0, pool, i: 0, score: 0, streak: 0, bestStreak: 0, right: 0, wrong: 0, dom: {}, phase: 'q', pick: -1, last: 0, cleared: 0, startN: pool.length };
  bzRender();
};
const _bzAnswer45 = bzAnswer;
bzAnswer = function (k) {
  if (!BZ || BZ.phase !== 'q') return;
  const q = BZ.pool[BZ.i % BZ.pool.length], ok = k === q.answerIndex;
  seedMissed45(); noteMissed45(q, ok);   // regular Blitz answers feed the missed list too
  _bzAnswer45(k);
  saveNow();
};
const _bzNext45 = bzNext;
bzNext = function () {
  if (BZ && BZ.mode === 'review') { if (BZ.phase !== 'exp') return; BZ.i++; if (BZ.i >= BZ.pool.length) { bzEnd(); return; } BZ.phase = 'q'; BZ.pick = -1; bzRender(); return; }
  _bzNext45();
};
const _bzRender45 = bzRender;
bzRender = function () {
  if (curScreen !== 'blitz' || !QUESTIONS.length) return _bzRender45();
  if (!BZ) {
    _bzRender45();
    const n = missedInFocus45().length;
    const d = document.createElement('div'); d.className = 'card'; d.id = 'bzReviewCard'; d.style.cssText = 'display:block;padding:12px;margin-top:8px';
    d.innerHTML = '<b>Review missed</b><div class="muted" style="font-size:12px">Only questions you got wrong before that match your Study focus. A question leaves the list after 2 correct answers in a row. ' +
      (n ? n + (n === 1 ? ' question' : ' questions') + ' to review now.' : 'None waiting in your focus.') + '</div><button class="pri" data-a="bzstart" data-v="review" style="margin-top:8px;min-height:44px;width:100%">Start review' + (n ? ' (' + n + ')' : '') + '</button>';
    screenEl.appendChild(d);
    return;
  }
  if (BZ.mode === 'review' && BZ.phase === 'empty') {
    const back = '<button class="ghost" data-a="nav" data-s="home" style="margin:-6px 0 6px -8px">\u2190 Back</button>';
    screenEl.innerHTML = back + '<h1>\u26A1 Study Blitz</h1><div class="card" id="bzEmpty" style="display:block;padding:14px;text-align:center"><div style="font-size:30px">\u2705</div><b>No missed questions in your focus</b>' +
      '<p class="muted" style="font-size:13px;margin:6px 0 10px">Focus: ' + esc(focusLabel45()) + '. Nothing is waiting for review here. You can run a normal Blitz with this focus instead.</p>' +
      '<button class="pri" data-a="bzstart" data-v="count" style="width:100%;min-height:44px">Start a normal Blitz (10 questions)</button>' +
      '<button data-a="bzmenu" style="width:100%;min-height:44px;margin-top:8px">Back to modes</button></div>';
    return;
  }
  _bzRender45();
  if (BZ.mode !== 'review') return;
  if (BZ.phase === 'done') {
    const card = screenEl.querySelector('.card');
    if (card) { const p = document.createElement('div'); p.id = 'bzCleared'; p.style.cssText = 'margin-top:6px;font-weight:800'; p.textContent = 'Cleared ' + (BZ.cleared || 0) + ' of ' + BZ.startN + ' from the missed list \u00b7 ' + missedInFocus45().length + ' still to review in this focus'; card.appendChild(p); }
    return;
  }
  const t = document.getElementById('bzT'); if (t) t.textContent = (BZ.i + 1) + '/' + BZ.pool.length;
};
Object.assign(window.__TD, { missed: () => Object.assign({}, missed45()), missedInFocus: () => missedInFocus45().map((q) => q.id), bzStart, bzAnswer, bzNext });


// ============================================================ v4.5.2: leaked enemies respawn, bosses loop, wave break setting
// ---------- leaked enemies (defense side only) go back to the path start with their current HP ----------
const BOSS_LOOP_COST452 = 1;
const DECAY_OPTS452 = [['1', '1%'], ['2', '2%'], ['3', '3%'], ['0', 'Off']];
const DECAY_CAP452 = 10;          // total decay per loop never exceeds 10% of max HP
const DECAY_BUFF_MAX454 = 3;      // v4.5.4: cap random wave buffs at +3% per mission (default 1% stays 1-4%)
const DECAY_BUFF_CHANCE452 = 0.25; // chance per wave start (missions only) that a buff adds +1%
function decayBase452() { const v = String(P.settings.bossDecay ?? '1'); return DECAY_OPTS452.some(([k]) => k === v) ? +v : 1; }
function decayPct452() { if (!G || G.atk) return 0; const base = decayBase452(); if (base === 0) return 0; return Math.min(DECAY_CAP452, base + (G.puzzle ? 0 : Math.min(DECAY_BUFF_MAX454, G.decayBuff452 || 0))); }
const _breach452 = breach;
breach = function (e) {
  if (!G || G.atk) return _breach452(e);
  // balance: a boss's first breach costs full lives (10); each later loop costs BOSS_LOOP_COST452
  const bossLoop = e.boss && (e.loops || 0) >= 1;
  const base0 = e.base;
  if (bossLoop) e.base = Math.min(e.base, BOSS_LOOP_COST452);
  try { _breach452(e); } finally { e.base = base0; }
  if (G.state === 'done') return;
  e.active = true; e.dist = 0; e.blockedBy = null;
  // clear slows and similar status effects
  e.slowT = 0; e.slowP = 0; e.stun = 0; e.frozen = 0; e.burnT = 0; e.burnD = 0; e.coldT = 0; e.coldD = 0; e.haste = 0;
  if (e.d20Slow !== undefined) e.d20Slow = 0;
  e.loops = (e.loops || 0) + 1;
  // balance: reaching the base cracks a boss's shield, so pools without a shield-breaking damage type can still finish it
  if (e.boss && e.bossShield > 0) { e.bossShield = 0; floatText(e.x, e.y - 0.8, 'Shield cracked!', '#7cf4ff'); }
  if (e.boss) { const dp = decayPct452(); if (dp > 0) { e.hp -= e.maxHp * dp / 100; floatText(e.x, e.y - 1.1, '-' + dp + '% decay', '#c084fc'); } if (e.hp <= 0) { kill(e); return; } }
  pathPos(0, e);
  floatText(e.x, e.y - 0.3, 'Back to start!', '#ff9f43');
};
// ---------- wave break setting ----------
const BREAK_OPTS452 = [['10', '10s'], ['20', '20s'], ['30', '30s'], ['45', '45s'], ['manual', 'Manual']];
function breakSetting452() { const v = String(P.settings.waveBreak ?? '20'); return BREAK_OPTS452.some(([k]) => k === v) ? v : '20'; }
function breakTime452() { const v = breakSetting452(); return v === 'manual' ? Infinity : +v; }
function applyBreak452() { if (G && !G.atk && (G.state === 'gap' || G.state === 'pre')) { G.timer = breakTime452(); hudCache.bt = null; updateBanner(); } }
const _waveCleared452 = waveCleared;
waveCleared = function () { _waveCleared452(); if (G) G.earlyCap454 = null; if (G && !G.atk && G.state === 'gap') applyBreak452(); };
const _startMission452 = startMission;
startMission = function (m, snap, side) { _startMission452(m, snap, side); if (G && !G.atk && G.state === 'pre') applyBreak452(); };
const _updateBannerTimer452 = updateBannerTimer;
updateBannerTimer = function () {
  if (G && !G.atk && breakSetting452() === 'manual' && (G.state === 'gap' || G.state === 'pre')) {
    const el = document.getElementById('bTimer'), go = document.getElementById('bGo');
    if (el && el.textContent !== 'manual start') el.textContent = 'manual start';
    if (go && go.textContent !== '') go.textContent = '';
    return;
  }
  _updateBannerTimer452();
  if (G && !G.atk) { const go = document.getElementById('bGo'); if (go && go.dataset.lbl452 !== '1') { go.dataset.lbl452 = '1'; } }
};
const _updateBanner452 = updateBanner;
updateBanner = function () {
  _updateBanner452();
  if (!G || G.atk || !(G.state === 'gap' || G.state === 'pre')) return;
  const go = bannerEl.querySelector('[data-a="go"]');
  if (go) { const sp = go.querySelector('#bGo'); go.textContent = 'Start next wave now'; if (sp) go.appendChild(sp); else { const s = document.createElement('span'); s.id = 'bGo'; go.appendChild(s); } hudCache.bt = null; updateBannerTimer(); }
};
// countdown restarts in full after a study question is answered and closed
const _finishQ452 = finishQ;
finishQ = function () {
  const had = !!QA;
  _finishQ452();
  if (had && G && !G.atk && (G.state === 'gap' || G.state === 'pre')) applyBreak452();
};
const _showScreen452 = showScreen;
showScreen = function (s) {
  _showScreen452(s);
  if (s === 'settings' && !screenEl.querySelector('#setWaveBreak')) {
    const d = document.createElement('div'); d.className = 'set'; d.id = 'setWaveBreak';
    const cur = breakSetting452();
    d.innerHTML = '<div class="lbl">Time between waves</div><div class="seg grow" style="flex-wrap:wrap">' + BREAK_OPTS452.map(([v, l]) => '<button class="' + (cur === v ? 'on' : '') + '" data-a="set" data-k="waveBreak" data-v="' + v + '">' + l + '</button>').join('') + '</div><div class="hint">Defense side. The countdown starts after any study question is closed. Manual waits until you tap Start next wave now.</div>';
    const anchor = screenEl.querySelector('#setGfx') || screenEl.querySelector('.set');
    if (anchor) anchor.after(d); else screenEl.appendChild(d);
  }
};
Object.assign(window.__TD, { breakSetting: () => breakSetting452() });

// ---------- v4.5.2b: progressive boss decay (setting + random wave buffs) and decay tag on the boss bar ----------
const _startWave452b = startWave;
startWave = function () {
  const before = G ? G.state : null;
  _startWave452b();
  if (!G || G.atk || G.puzzle || before === 'wave' || G.state !== 'wave') return;
  G.earlyCap454 = null;
  if (decayBase452() === 0) return;
  if ((G.decayBuff452 || 0) >= DECAY_BUFF_MAX454) return;
  if (decayBase452() + (G.decayBuff452 || 0) >= DECAY_CAP452) return;
  if (Math.random() < DECAY_BUFF_CHANCE452) {
    G.decayBuff452 = (G.decayBuff452 || 0) + 1;
    floatText(4.5, 1.6, 'Boss decay buff! Now ' + decayPct452() + '% per loop', '#c084fc');
    toast('Boss decay buff: ' + decayPct452() + '% per loop', '#c084fc');
  }
};
const _draw452b = drawV4Overlay;
drawV4Overlay = function () {
  _draw452b();
  const b = G && G.boss;
  if (!b || !b.active || G.atk) return;
  const dp = decayPct452();
  const txt = 'Decay ' + dp + '%/loop';
  ctx.save();
  ctx.font = 'bold 10px system-ui'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  const tw = ctx.measureText(txt).width + 10;
  ctx.fillStyle = 'rgba(0,0,0,.65)'; rr(ctx, 10, 26, tw, 13, 4); ctx.fill();
  ctx.fillStyle = dp > 0 ? '#c084fc' : '#8f9dca'; ctx.fillText(txt, 15, 32.5);
  ctx.restore();
};
const _showScreen452b = showScreen;
showScreen = function (s) {
  _showScreen452b(s);
  if (s === 'settings' && !screenEl.querySelector('#setBossDecay')) {
    const d = document.createElement('div'); d.className = 'set'; d.id = 'setBossDecay';
    const cur = String(decayBase452());
    d.innerHTML = '<div class="lbl">Boss decay per loop</div><div class="seg grow">' + DECAY_OPTS452.map(([v, l]) => '<button class="' + (cur === v ? 'on' : '') + '" data-a="set" data-k="bossDecay" data-v="' + v + '">' + l + '</button>').join('') + '</div>' +
      '<div class="hint">Defense side. Each time a boss reaches your base and loops back, it loses this share of its max HP. In missions, some waves add a +1% buff, up to +3% max per run. Daily Puzzles use the base rate only.</div>';
    const anchor = screenEl.querySelector('#setWaveBreak');
    if (anchor) anchor.after(d); else screenEl.appendChild(d);
  }
};
Object.assign(window.__TD, { decayPct: () => decayPct452(), decayBase: () => decayBase452() });

// ---------- v4.5.2: eye button on end screens (hide overlays for a clean screenshot) ----------
let eyeHidden452 = false, eyeLayer452 = null;
function eyeEligible452() {
  if (!G || modalEl.hidden || G.state !== 'done') return false;
  const h = modalCard.querySelector('h3'); const t = h ? h.textContent : '';
  return /secured!|overrun!|Push repelled|Mission failed|Daily Puzzle solved!|Puzzle not solved/.test(t);
}
function addEye452() {
  if (!eyeEligible452() || modalCard.querySelector('#eyeBtn452')) return;
  const b = document.createElement('button'); b.id = 'eyeBtn452'; b.type = 'button';
  b.setAttribute('aria-label', 'Hide this screen to view the battlefield'); b.title = 'View battlefield';
  b.textContent = '\u{1F441}';
  b.style.cssText = 'position:absolute;top:8px;right:8px;width:38px;height:38px;border-radius:50%;font-size:20px;line-height:1;padding:0;z-index:3';
  if (getComputedStyle(modalCard).position === 'static') modalCard.style.position = 'relative';
  modalCard.appendChild(b);
}
function hideForShot452() {
  if (eyeHidden452) return;
  eyeHidden452 = true;
  modalEl.style.visibility = 'hidden';
  const els = [document.getElementById('toast'), document.getElementById('banner'), document.getElementById('updBar'), document.getElementById('hud'), document.querySelector('header')];
  for (const el of new Set(els)) if (el) { el.dataset.eyeVis452 = el.style.visibility; el.style.visibility = 'hidden'; }
  eyeLayer452 = document.createElement('div'); eyeLayer452.id = 'eyeLayer452';
  eyeLayer452.style.cssText = 'position:fixed;inset:0;z-index:9999;background:transparent';
  eyeLayer452.addEventListener('pointerdown', (ev) => { ev.preventDefault(); ev.stopPropagation(); restoreFromShot452(); }, true);
  document.body.appendChild(eyeLayer452);
}
function restoreFromShot452() {
  if (!eyeHidden452) return;
  eyeHidden452 = false;
  modalEl.style.visibility = '';
  for (const el of document.querySelectorAll('[data-eye-vis452]')) { el.style.visibility = el.dataset.eyeVis452 || ''; delete el.dataset.eyeVis452; }
  if (eyeLayer452) { eyeLayer452.remove(); eyeLayer452 = null; }
}
document.addEventListener('click', (ev) => {
  const b = ev.target.closest && ev.target.closest('#eyeBtn452');
  if (!b) return;
  ev.preventDefault(); ev.stopPropagation();
  hideForShot452();
}, true);
const _showResults452e = showResults;
showResults = function () { _showResults452e(); addEye452(); };
const _openModal452e = openModal;
openModal = function (html, handler) { restoreFromShot452(); _openModal452e(html, handler); addEye452(); };
Object.assign(window.__TD, { eyeHidden: () => eyeHidden452, activeEnemies: () => enemies.filter((e) => e.active).length });

// ---------- v4.5.4: unified Android Back (history.pushState / popstate) ----------
let qGuard452 = false, navGuard454 = false;
let homeBackAtA2 = 0;
try { history.replaceState({ tdRootA2: 1 }, ''); history.pushState({ tdNav454: 1, tdHomeA2: 1 }, ''); } catch (e) { /* ignore */ }
function qOpen452() { return !!QA && !modalEl.hidden; }
function hasBackLayer454() {
  if (qOpen452()) return true;
  if (!modalEl.hidden) return true;
  if (G && screenEl.hidden) return true;
  if (!screenEl.hidden && curScreen !== 'home') return true;
  return false;
}
function ensureNavGuard454() {
  if (!hasBackLayer454() || navGuard454) return;
  try { history.pushState({ tdNav454: 1 }, ''); navGuard454 = true; } catch (e) { /* history unavailable */ }
}
function armBackGuard452() {
  if (!qOpen452()) return;
  qGuard452 = true;
  ensureNavGuard454();
}
window.addEventListener('popstate', () => {
  // 1. Mandatory question open: keep open and re-push guard
  if (qOpen452()) {
    qGuard452 = true;
    try { history.pushState({ tdNav454: 1 }, ''); navGuard454 = true; } catch (e) { /* ignore */ }
    return;
  }
  if (G && G.rivalInterruptA3 && !modalEl.hidden) {
    try { history.pushState({ tdNav454: 1 }, ''); navGuard454 = true; } catch (e) { /* ignore */ }
    return;
  }
  qGuard452 = false;
  navGuard454 = false;
  // 2. Unwind topmost layer: (a) open modal, (b) selected tower panel, (c) pause active mission, (d) sub-screen -> Home
  if (!modalEl.hidden) {
    if (eyeHidden452) restoreFromShot452();
    else if (G && G.paused) { closeModal(); G.paused = false; }
    else if (G && G.state === 'done') { closeModal(); quitToMenu(); }
    else closeModal();
  } else if (G && screenEl.hidden && (G.selTower || G.sel || G.armed)) {
    G.selTower = null; G.sel = null; G.armed = null; G.dirtyUi = true;
  } else if (G && screenEl.hidden && G.state !== 'done') {
    showPause();
  } else if (!screenEl.hidden && curScreen !== 'home') {
    showScreen('home');
  } else {
    // v5.0.0-alpha.2: Home sentinel. First Back on Home stays in the app (Samsung Internet standalone PWA);
    // a second Back within 2.5 s is allowed to leave.
    const now = Date.now();
    if (now - homeBackAtA2 < 2500) { homeBackAtA2 = 0; return; }
    homeBackAtA2 = now;
    try { history.pushState({ tdNav454: 1, tdHomeA2: 1 }, ''); } catch (e) { /* ignore */ }
    toast('Press Back again to exit', '#8f9dca');
    return;
  }
  if (hasBackLayer454()) ensureNavGuard454();
});
const _askQuestion452b = askQuestion;
askQuestion = function (opts, cb) { _askQuestion452b(opts, cb); armBackGuard452(); };
const _finishQ452b = finishQ;
finishQ = function () {
  _finishQ452b();
  if (qGuard452 && !qOpen452()) qGuard452 = false;
  if (!hasBackLayer454()) navGuard454 = false;
};
// ---------- v4.5.5: Weakness Coach ("What to study next") & 1-tap Export Study Log ----------
function getStudyMetrics455() {
  try {
    const raw = localStorage.getItem(STUDY_METRICS_KEY454);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch (e) { return []; }
}
function computeWeaknessReport455() {
  const byId = new Map(QUESTIONS.map((q) => [q.id, q]));
  const metrics = getStudyMetrics455();
  const map = new Map();
  const touch = (q) => {
    const key = q.examCode + '|' + q.objective;
    let rec = map.get(key);
    if (!rec) {
      rec = { key, exam: q.exam, examCode: q.examCode, objective: q.objective, misses: 0, guesses: 0, slow: 0, score: 0, qScore: new Map() };
      map.set(key, rec);
    }
    return rec;
  };
  const metricMissById = new Map();
  for (const m of metrics) {
    const q = byId.get(m.id);
    if (!q) continue;
    const rec = touch(q);
    let qs = rec.qScore.get(q.id) || 0;
    if (!m.ok) { rec.misses++; qs += 3; metricMissById.set(q.id, (metricMissById.get(q.id) || 0) + 1); }
    if (m.guessed) { rec.guesses++; qs += 2; }
    if ((m.ms || 0) >= 12000) { rec.slow++; qs += 1; }
    if (qs > 0) rec.qScore.set(q.id, qs);
  }
  for (const [qid, s] of Object.entries(P.srs || {})) {
    const extra = Math.max(0, (s.wrong || 0) - (metricMissById.get(qid) || 0));
    if (!extra) continue;
    const q = byId.get(qid);
    if (!q) continue;
    const rec = touch(q);
    rec.misses += extra;
    rec.qScore.set(q.id, (rec.qScore.get(q.id) || 0) + extra * 3);
  }
  const list = [];
  for (const rec of map.values()) {
    rec.score = rec.misses * 3 + rec.guesses * 2 + rec.slow;
    if (rec.score <= 0) continue;
    rec.topQuestions = [...rec.qScore.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([id, sc]) => { const q = byId.get(id); return { id, score: sc, question: q ? q.question : id }; });
    delete rec.qScore;
    list.push(rec);
  }
  list.sort((a, b) => (b.score - a.score) || (b.misses - a.misses) || (b.guesses - a.guesses) || a.key.localeCompare(b.key));
  return list;
}
function buildStudyLog455() {
  const now = Date.now();
  const srsEntries = Object.values(P.srs || {});
  const boxCounts = [1, 2, 3, 4].map((b) => srsEntries.filter((s) => !s.mastered && s.box === b).length);
  return {
    schema: 'spinner-td-study-log-v1',
    version: APP_VERSION,
    exportedAt: new Date(now).toISOString(),
    statsSummary: {
      answered: P.stats.answered || 0,
      correct: P.stats.correct || 0,
      streak: P.streak || 0,
      byExam: P.stats.byExam || {},
    },
    srsSummary: {
      totalTracked: srsEntries.length,
      dueNow: srsEntries.filter((s) => s.due <= now).length,
      mastered: srsEntries.filter((s) => s.mastered).length,
      boxCounts,
    },
    weakObjectives: computeWeaknessReport455(),
    studyMetrics: getStudyMetrics455(),
  };
}
function exportStudyLog455() {
  const payload = buildStudyLog455();
  const json = JSON.stringify(payload, null, 2);
  const d = new Date();
  const stamp = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const fname = 'spinner-td-study-log-' + stamp + '.json';
  try {
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = fname;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  } catch (e) { /* ignore download error */ }
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(json).catch(() => {});
  }
  toast('Study log exported (' + fname + ')', '#5dff9b');
  return payload;
}
function drillObjective455(key) {
  if (!key) return;
  const [examCode, objective] = key.split('|');
  askQuestion(
    {
      title: 'Objective Drill · ' + examCode + ' ' + objective,
      note: 'Targeted practice on ' + examCode + ' ' + objective + '. Hints enabled.',
      objectiveFilter: { examCode, objective },
      allowHint: true,
    },
    () => showScreen('coach')
  );
}
function coachHtml455() {
  const list = computeWeaknessReport455();
  const back = '<button class="ghost" data-a="nav" data-s="study" style="margin:-6px 0 6px -8px">\u2190 Study</button>';
  let h = back + '<h1>What to study next</h1>' +
    '<p class="muted">Weakness Coach ranks CompTIA objectives by missed answers, "No clue / Guessed" flags, and slow answers (&ge;12s).</p>' +
    '<div class="btns" style="margin:10px 0"><button class="pri" data-a="exportstudy">Export Study Log</button><button data-a="practice"' + (QUESTIONS.length ? '' : ' disabled') + '>Quick Practice</button></div>';
  if (!list.length) {
    h += '<div class="card coachcard"><b>No weak objectives logged yet!</b><p class="muted" style="margin-top:6px">Play a mission or run Quick Practice. Any missed answer, "No clue / Guessed" flag, or slow answer (&ge;12s) automatically builds your personalized study list here.</p></div>';
  } else {
    h += list.map((rec, idx) =>
      '<div class="card coachcard">' +
      '<div class="coachhead"><div><span class="badge acc">#' + (idx + 1) + ' ' + esc(rec.exam) + ' ' + esc(rec.examCode) + ' · ' + esc(rec.objective) + '</span></div><b>Score ' + rec.score + '</b></div>' +
      '<div class="coachstats"><span class="miss">' + rec.misses + ' missed</span><span class="guess">' + rec.guesses + ' guessed</span><span class="slow">' + rec.slow + ' slow (&ge;12s)</span></div>' +
      '<ol class="coachqs">' + rec.topQuestions.map((q) => '<li>' + esc(q.question) + '</li>').join('') + '</ol>' +
      '<button class="pri" style="width:100%" data-a="drillobj" data-k="' + esc(rec.key) + '">Drill this objective</button>' +
      '</div>'
    ).join('');
  }
  return h;
}
Object.assign(window.__TD, { weaknessReport: () => computeWeaknessReport455(), buildStudyLog: () => buildStudyLog455(), exportStudyLog: () => exportStudyLog455() });

const _showScreenNav454 = showScreen;
showScreen = function (s) {
  if (s === 'coach') {
    curScreen = 'coach'; screenEl.hidden = false; closeModal(); bannerEl.hidden = true;
    screenEl.innerHTML = coachHtml455(); screenEl.scrollTop = 0;
    ensureNavGuard454();
    return;
  }
  _showScreenNav454(s);
  if (s === 'home') {
    const grid = screenEl.querySelector('.grid2');
    if (grid && !grid.querySelector('[data-s="coach"]')) {
      const cb = document.createElement('button'); cb.dataset.a = 'nav'; cb.dataset.s = 'coach';
      cb.textContent = '🎯 Weakness Coach';
      grid.appendChild(cb);
    }
  }
  if (s === 'settings') reorganizeSettings454();
  if (hasBackLayer454()) ensureNavGuard454();
  else navGuard454 = false;
};
const _openModalNav454 = openModal;
openModal = function (html, handler) { _openModalNav454(html, handler); ensureNavGuard454(); };
const _startMissionNav454 = startMission;
startMission = function (m, snap, side) { _startMissionNav454(m, snap, side); ensureNavGuard454(); };
Object.assign(window.__TD, { qOpen: () => qOpen452(), backGuard: () => qGuard452, navGuard: () => navGuard454 });

// ---------- v4.5.4: 4-group Settings reorganization ----------
function reorganizeSettings454() {
  if (curScreen !== 'settings' || screenEl.querySelector('.setgrp')) return;
  const backBtn = screenEl.querySelector('[data-a="nav"][data-s="home"]');
  const h1 = screenEl.querySelector('h1');
  const sets = [...screenEl.querySelectorAll(':scope > .set')];
  const findByLbl = (re) => sets.find((el) => { const l = el.querySelector('.lbl'); return l && re.test(l.textContent); });
  const g1 = [findByLbl(/^Difficulty$/), findByLbl(/^Spin meter$/), findByLbl(/^Auto overdrive$/), screenEl.querySelector('#setWaveBreak'), screenEl.querySelector('#setBossDecay')].filter(Boolean);
  const g2 = [screenEl.querySelector('#setSound'), findByLbl(/^Haptics$/)].filter(Boolean);
  const g3 = [findByLbl(/^Study focus$/), findByLbl(/^Show tower stats$/), screenEl.querySelector('#setGfx'), findByLbl(/^FPS counter$/), findByLbl(/^Theme$/), findByLbl(/^Spinner skin$/)].filter(Boolean);
  const g4 = [screenEl.querySelector('#setD20'), screenEl.querySelector('#testPanel'), findByLbl(/^Version$/)].filter(Boolean);
  // Label Theme clearly as Default weekly override
  const thEl = findByLbl(/^Theme$/);
  if (thEl) { const l = thEl.querySelector('.lbl'); if (l) l.textContent = 'Default weekly override'; }
  const used = new Set([...g1, ...g2, ...g3, ...g4]);
  const extra = sets.filter((el) => !used.has(el));
  g3.push(...extra);
  const wrap = document.createDocumentFragment();
  if (backBtn) wrap.appendChild(backBtn);
  if (h1) wrap.appendChild(h1);
  const mkGrp = (title, items) => {
    const d = document.createElement('div'); d.className = 'setgrp';
    const hh = document.createElement('h2'); hh.textContent = title; d.appendChild(hh);
    for (const it of items) d.appendChild(it);
    return d;
  };
  wrap.appendChild(mkGrp('Run & Gameplay', g1));
  wrap.appendChild(mkGrp('Audio & Feel', g2));
  wrap.appendChild(mkGrp('Study & Display', g3));
  const adv = document.createElement('details'); adv.className = 'advset';
  const sum = document.createElement('summary'); sum.textContent = 'Advanced / Testing'; adv.appendChild(sum);
  for (const it of g4) adv.appendChild(it);
  wrap.appendChild(adv);
  screenEl.innerHTML = '';
  screenEl.appendChild(wrap);
}

// ---------- v4.5.3 + v4.5.4: clean board/flyUps on mission end + forced end-of-level mandatory question ----------
const _endMission453 = endMission;
endMission = function (won) {
  if (!G) return _endMission453(won);
  // Puzzles stay separate (endPuzzle)
  if (G.puzzle) return _endMission453(won);
  // Clear field immediately
  const clearBoard454 = () => {
    for (const e of enemies) e.active = false;
    for (const s of shots) s.active = false;
    for (const t of texts) t.active = false;
    flyUps.length = 0; G.flyN = 0;
    G.boss = null;
    if (G.arcs) G.arcs.length = 0;
  };
  const finishMission454 = () => {
    _endMission453(won);
    clearBoard454();
  };
  if (G.endQDone454 || !QUESTIONS.length) {
    finishMission454();
    return;
  }
  G.endQDone454 = true;
  G.state = 'done';
  clearBoard454();
  updateBanner();
  askQuestion(
    {
      title: won ? 'Mission complete · Study check' : 'Mission debrief · Study check',
      note: 'Answer 1 required question to view your results. Correct: +15 XP.',
      tags: G.m.tags,
      mandatoryEnd: true,
    },
    (ok) => {
      if (ok) gainXp(15);
      finishMission454();
    }
  );
};

// ---------- v4.5.3: eye view shows a slim result strip ----------
let eyeStrip453 = null;
function eyeStripHtml453() {
  const won = !!(typeof R !== 'undefined' && R && R.won);
  const h3 = modalCard.querySelector('h3'); const title = h3 ? h3.textContent : '';
  const victory = /solved!|secured!|overrun!/.test(title) || won;
  const puzzle = G.puzzle ? (G.m.puzzleDay || G.puzzle.key || '') : '';
  const when = puzzle ? 'Puzzle ' + puzzle : 'Day ' + G.m.day;
  const kills = G.kills || 0;
  const now = new Date();
  const stamp = now.toLocaleDateString() + ' ' + now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  return '<b style="color:' + (victory ? '#5dff9b' : '#ff5d7a') + '">' + (victory ? 'Victory' : 'Defeat') + '</b>' +
    '<span>' + esc(G.m.name) + '</span><span>' + esc(when) + '</span>' +
    '<span>Lives ' + Math.max(0, G.lives | 0) + '</span><span>Kills ' + kills + '</span>' +
    '<span>v' + APP_VERSION + '</span><span>' + esc(stamp) + '</span>';
}
function showEyeStrip453() {
  eyeStrip453 = document.createElement('div'); eyeStrip453.id = 'eyeStrip453';
  eyeStrip453.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:9998;display:flex;flex-wrap:wrap;gap:4px 10px;justify-content:center;align-items:center;padding:6px 8px;font:bold 12px system-ui;color:#e6ecff;background:rgba(5,8,24,.82);border-bottom:1px solid rgba(255,255,255,.15);pointer-events:none';
  eyeStrip453.innerHTML = eyeStripHtml453();
  document.body.appendChild(eyeStrip453);
}
const _hideForShot453 = hideForShot452;
hideForShot452 = function () {
  _hideForShot453();
  flyUps.length = 0; if (G) G.flyN = 0;
  const panel = document.getElementById('panel');
  if (panel) { panel.dataset.eyeVis452 = panel.style.visibility; panel.style.visibility = 'hidden'; }
  showEyeStrip453();
};
const _restoreFromShot453 = restoreFromShot452;
restoreFromShot452 = function () {
  _restoreFromShot453();
  if (eyeStrip453) { eyeStrip453.remove(); eyeStrip453 = null; }
};


// ============================================================ v4.5.7: optional ASL Study Pack (off by default, kept apart from CompTIA)
let ASL_PACK457 = null, ASL_QS457 = [], aslDrillIdx457 = 0;
function isAslQ457(q) { return !!q && q.pack === 'asl'; }
const aslOn457 = () => !!(P && P.settings && P.settings.aslPack === true) && ASL_QS457.length > 0;
async function loadAslPack457() {
  try {
    const r = await fetch('pack-asl.json', { cache: 'no-cache' });
    if (!r.ok) throw new Error('pack-asl ' + r.status);
    ASL_PACK457 = await r.json();
    ASL_QS457 = (ASL_PACK457.questions || []).filter((q) => q && q.id && Array.isArray(q.choices) && Number.isInteger(q.answerIndex));
  } catch (e) { ASL_PACK457 = null; ASL_QS457 = []; console.warn('ASL pack not loaded', e); }
}
const ASL_MIX457 = 0.2;
const _pickQuestion457 = pickQuestion;
pickQuestion = function (tags, opts) {
  if (aslOn457() && !(opts && (opts.forceQuestion || opts.objectiveFilter || opts.mandatoryEnd)) && Math.random() < ASL_MIX457) {
    const q = ASL_QS457[(Math.random() * ASL_QS457.length) | 0];
    lastPickRematch454 = false; lastQid = q.id; return q;
  }
  return _pickQuestion457(tags, opts);
};
const _bzPool457 = bzPool;
bzPool = function () {
  const p = _bzPool457();
  return aslOn457() ? p.concat(ASL_QS457) : p;
};
const ASL_AR457 = {"A": "322.782/424.000", "B": "197.507/447.901", "C": "415.831/448.235", "D": "242.375/491.249", "E": "286.335/439.680", "F": "243.996/495.455", "G": "491.338/261.422", "H": "504.174/234.910", "I": "285.687/499.612", "J": "465.875/432.780", "K": "283.498/511.261", "L": "387.383/526.119", "M": "310.294/467.161", "N": "305.111/469.893", "O": "353.416/462.145", "P": "529.673/316.219", "Q": "383.603/485.709", "R": "232.667/478.116", "S": "335.812/438.087", "T": "341.451/450.062", "U": "245.914/533.672", "V": "248.882/515.972", "W": "280.425/550.257", "X": "362.125/521.563", "Y": "516.979/431.842", "Z": "367.757/561.500"};
function aslArrow457(letter) {
  // Overlays use each image's own pixel coordinates so the arrow follows the fingertip path.
  if (letter === 'J') {
    // J image 466x433: pinky starts up at upper left, sweeps down and around to the right.
    return '<svg class="aslArrow" data-letter="J" viewBox="0 0 466 433" preserveAspectRatio="xMidYMid meet" aria-label="Motion arrow for J">' +
      '<path d="M30 150 C22 260 40 380 150 392 C250 402 320 330 330 250" />' +
      '<path class="hd" d="M330 250 L306 272 M330 250 L352 276" /></svg>';
  }
  // Z image 368x562: index finger points up; Z is traced in the air in front of the fingertip.
  return '<svg class="aslArrow" data-letter="Z" viewBox="0 0 368 562" preserveAspectRatio="xMidYMid meet" aria-label="Motion arrow for Z">' +
    '<path d="M150 70 L300 70 L150 190 L300 190" />' +
    '<path class="hd" d="M300 190 L272 172 M300 190 L272 208" /></svg>';
}
function aslVisual457(q) {
  if (!isAslQ457(q) || !q.image) return '';
  const arrow = q.motion ? aslArrow457(q.motion) : '';
  return '<div class="aslFig" data-letter="' + esc(q.letter || '') + '" style="aspect-ratio:' + (ASL_AR457[q.letter] || 'auto') + '"><img src="' + esc(q.image) + '" alt="ASL fingerspelling handshape" draggable="false">' + arrow + '</div>' +
    (q.motion ? '<div class="aslMotionNote">Arrow: ' + esc((ASL_PACK457 && ASL_PACK457.motion && ASL_PACK457.motion[q.motion]) || 'direction of movement') + '</div>' : '');
}
const _askQuestion457 = askQuestion;
askQuestion = function (opts, cb) {
  const r = _askQuestion457(opts, cb);
  try {
    if (QA && isAslQ457(QA.q)) {
      const badge = modalCard.querySelector('.badge.acc');
      if (badge) badge.textContent = 'ASL · ' + ({ FS: 'Fingerspelling', WK: 'Workplace & Deaf culture', PA: 'Amazon PA & warehouse floor', EV: 'Everyday & off-the-clock', WS: 'ASL Word Signs' }[QA.q.objective] || 'Study Pack') + ' · not counted in CompTIA stats';
      const qt = modalCard.querySelector('.qtext');
      const vis = aslVisual457(QA.q);
      if (qt && vis) qt.insertAdjacentHTML('beforebegin', vis);
    }
  } catch (e) { /* visual is optional */ }
  return r;
};
function drillAsl457() {
  if (!aslOn457()) { toast('Turn on the ASL Study Pack in Settings first', '#ffe28a'); return; }
  const q = ASL_QS457[aslDrillIdx457 % ASL_QS457.length];
  aslDrillIdx457++;
  askQuestion({ title: 'ASL Drill', note: 'ASL practice is not counted in CompTIA stats.', allowHint: true, forceQuestion: q }, () => showScreen('study'));
}
function aslSettingsHtml457() {
  const on = !!(P.settings && P.settings.aslPack === true);
  const credit = ASL_PACK457 ? ASL_PACK457.credit : 'ASL pack file not loaded.';
  return '<div class="set" id="setAsl"><div class="lbl">Optional Study Packs</div>' +
    '<div class="row" style="justify-content:space-between;gap:8px"><span>ASL Fingerspelling &amp; Basics' + (ASL_QS457.length ? ' (' + ASL_QS457.length + ')' : '') + '</span>' +
    '<span class="seg"><button class="' + (!on ? 'on' : '') + '" data-a="aslpack" data-v="false">Off</button><button class="' + (on ? 'on' : '') + '" data-a="aslpack" data-v="true">On</button></span></div>' +
    '<div class="hint packsNoteA2">Packs are off by default and excluded from CompTIA A+/Network+ stats. When a pack is on, its questions can mix into study breaks and Study Blitz, or be drilled.</div>' +
    (on ? '<div class="btns"><button data-a="asldrill">Drill ASL</button></div>' : '') +
    '<div class="hint" style="font-size:11px">' + esc(credit) + ' Motion arrows for J and Z are added by Spinner TD.</div></div>';
}
const _showScreen457 = showScreen;
showScreen = function (s) {
  const g = _showScreen457(s);
  if (s === 'settings') screenEl.insertAdjacentHTML('beforeend', aslSettingsHtml457());
  if (s === 'study' && aslOn457()) {
    const b = document.createElement('div'); b.className = 'card'; b.style.marginTop = '10px'; b.id = 'aslStudyCard';
    b.innerHTML = '<div class="kv"><span>ASL Fingerspelling &amp; Basics</span><b>' + ASL_QS457.length + ' questions</b></div><div class="btns"><button data-a="asldrill">Drill ASL</button></div><div class="hint">Excluded from CompTIA A+/Network+ stats.</div>';
    screenEl.appendChild(b);
  }
  return g;
};
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-a="aslpack"],[data-a="asldrill"]');
  if (!b) return;
  ev.stopPropagation();
  if (b.dataset.a === 'aslpack') { P.settings.aslPack = b.dataset.v === 'true'; saveNow(); showScreen('settings'); }
  else drillAsl457();
}, true);
// v4.5.7: if a new service worker takes control during an active run, wait until the run is over before reloading.
let pendingReload457 = false;
function runActive457() { return !!(G && G.state && G.state !== 'done' && screenEl.hidden); }
function flushPendingReload457() {
  if (!pendingReload457 || runActive457()) return;
  pendingReload457 = false; reloading = true; saveNow(); location.reload();
}
navigator.serviceWorker && navigator.serviceWorker.addEventListener('controllerchange', () => {
  if (reloading) return;
  if (runActive457()) {
    pendingReload457 = true;
    const bar = $('#updBar'); if (bar) { bar.hidden = false; bar.textContent = 'Update ready · reloads after this run'; }
    return;
  }
  reloading = true; saveNow(); location.reload();
});
setInterval(flushPendingReload457, 1500);
Object.assign(window.__TD, {
  asl: () => ({ loaded: ASL_QS457.length, on: aslOn457(), setting: !!(P.settings && P.settings.aslPack), ids: ASL_QS457.map((q) => q.id) }),
  aslDrill: () => drillAsl457(), pickQuestion: (o) => pickQuestion(null, o || {}), bzPoolIds: () => bzPool().map((q) => q.id), pendingReload: () => pendingReload457,
  comptiaIds: () => QUESTIONS.map((q) => q.id), metrics: () => { try { return JSON.parse(localStorage.getItem(STUDY_METRICS_KEY454) || '[]'); } catch (e) { return []; } },
});


// ============================================================ v4.5.9: optional Python + AI Linguistics packs (off by default, kept apart from CompTIA)
const PACKS459 = [
  { key: 'python', setting: 'pythonPack', file: 'pack-python.json', label: 'Python', drill: 'Drill Python', badge: 'Python' },
  { key: 'ai-ling', setting: 'aiLingPack', file: 'pack-ai-ling.json', label: 'AI Linguistics', drill: 'Drill AI Linguistics', badge: 'AI Linguistics' },
  { key: 'geometry', setting: 'geometryPack', file: 'pack-geometry.json', label: 'Higher-D Geometry', drill: 'Drill Higher-D Geometry', badge: 'Higher-D Geometry' },
  { key: 'azure', setting: 'azurePack', file: 'pack-azure.json', label: 'Azure AI', drill: 'Drill Azure AI', badge: 'Azure AI' },
];
const PACK_QS459 = { python: [], 'ai-ling': [], geometry: [], azure: [] }, packDrillIdx459 = { python: 0, 'ai-ling': 0, geometry: 0, azure: 0 };
function isOptionalPackQ459(q) { return isAslQ457(q) || (!!q && (q.pack === 'python' || q.pack === 'ai-ling' || q.pack === 'geometry' || q.pack === 'azure')); }
const packOn459 = (p) => !!(P && P.settings && P.settings[p.setting] === true) && PACK_QS459[p.key].length > 0;
function activePackQs459() { let out = []; for (const p of PACKS459) if (packOn459(p)) out = out.concat(PACK_QS459[p.key]); return out; }
async function loadPacks459() {
  await Promise.all(PACKS459.map(async (p) => {
    try {
      const r = await fetch(p.file, { cache: 'no-cache' });
      if (!r.ok) throw new Error(p.file + ' ' + r.status);
      const d = await r.json();
      PACK_QS459[p.key] = (d.questions || []).filter((q) => q && q.pack === p.key && q.id && Array.isArray(q.choices) && q.choices.length === 4 && Number.isInteger(q.answerIndex));
    } catch (e) { PACK_QS459[p.key] = []; console.warn(p.label + ' pack not loaded', e); }
  }));
}
const PACK_MIX459 = 0.2;
const _pickQuestion459 = pickQuestion;
pickQuestion = function (tags, opts) {
  const q = _pickQuestion459(tags, opts);
  const extra = activePackQs459();
  if (extra.length && !(q && isAslQ457(q)) && !(opts && (opts.forceQuestion || opts.objectiveFilter || opts.mandatoryEnd)) && Math.random() < PACK_MIX459) {
    const x = extra[(Math.random() * extra.length) | 0];
    lastPickRematch454 = false; lastQid = x.id; return x;
  }
  return q;
};
const _bzPool459 = bzPool;
bzPool = function () { return _bzPool459().concat(activePackQs459()); };
const _askQuestion459 = askQuestion;
askQuestion = function (opts, cb) {
  const r = _askQuestion459(opts, cb);
  try {
    if (QA && QA.q) {
      const qt = modalCard.querySelector('.qtext');
      if (qt) qt.style.whiteSpace = String(QA.q.question || '').includes('\n') ? 'pre-wrap' : '';
      if (QA.q.pack === 'python' || QA.q.pack === 'ai-ling' || QA.q.pack === 'geometry' || QA.q.pack === 'azure') {
        const badge = modalCard.querySelector('.badge.acc');
        const p = PACKS459.find((x) => x.key === QA.q.pack);
        if (badge && p) badge.textContent = p.badge + ' · ' + (QA.q.objective || 'Study Pack') + ' · not counted in CompTIA stats';
        if (qt && String(QA.q.question).includes('\n')) qt.style.fontFamily = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
        else if (qt) qt.style.fontFamily = '';
      } else if (qt) qt.style.fontFamily = '';
    }
  } catch (e) { /* display tweak is optional */ }
  return r;
};
function drillPack459(key) {
  const p = PACKS459.find((x) => x.key === key);
  if (!p || !packOn459(p)) { toast('Turn on the ' + (p ? p.label : '') + ' pack in Settings first', '#ffe28a'); return; }
  const qs = PACK_QS459[key];
  const q = qs[packDrillIdx459[key] % qs.length];
  packDrillIdx459[key]++;
  askQuestion({ title: p.label + ' Drill', note: p.label + ' practice is not counted in CompTIA stats.', allowHint: true, forceQuestion: q }, () => showScreen('study'));
}
function packRowsHtml459() {
  return PACKS459.map((p) => {
    const on = !!(P.settings && P.settings[p.setting] === true);
    const loaded = PACK_QS459[p.key].length;
    return '<div class="row packRow459" data-pack="' + p.key + '" style="justify-content:space-between;gap:8px;margin-top:10px"><span>' + esc(p.label) + (loaded ? ' (' + loaded + ')' : '') + '</span>' +
      '<span class="seg"><button class="' + (!on ? 'on' : '') + '" data-a="pack459" data-k="' + p.key + '" data-v="false">Off</button><button class="' + (on ? 'on' : '') + '" data-a="pack459" data-k="' + p.key + '" data-v="true">On</button></span></div>' +
      (loaded ? '' : '<div class="hint">(Pack file not loaded.)</div>') +
      (on && loaded ? '<div class="btns"><button data-a="packdrill459" data-k="' + p.key + '">' + esc(p.drill) + '</button></div>' : '');
  }).join('');
}
const _showScreen459 = showScreen;
showScreen = function (s) {
  const g = _showScreen459(s);
  if (s === 'settings') { const box = document.getElementById('setAsl'); if (box) box.insertAdjacentHTML('beforeend', packRowsHtml459()); }
  if (s === 'study') {
    for (const p of PACKS459) {
      if (!packOn459(p)) continue;
      const b = document.createElement('div'); b.className = 'card'; b.style.marginTop = '10px'; b.id = 'packStudyCard459-' + p.key;
      b.innerHTML = '<div class="kv"><span>' + esc(p.label) + '</span><b>' + PACK_QS459[p.key].length + ' questions</b></div><div class="btns"><button data-a="packdrill459" data-k="' + p.key + '">' + esc(p.drill) + '</button></div><div class="hint">Excluded from CompTIA A+/Network+ stats.</div>';
      screenEl.appendChild(b);
    }
  }
  return g;
};
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-a="pack459"],[data-a="packdrill459"]');
  if (!b) return;
  ev.stopPropagation();
  const p = PACKS459.find((x) => x.key === b.dataset.k);
  if (!p) return;
  if (b.dataset.a === 'pack459') { P.settings[p.setting] = b.dataset.v === 'true'; saveNow(); showScreen('settings'); }
  else drillPack459(p.key);
}, true);
Object.assign(window.__TD, {
  packs459: () => PACKS459.map((p) => ({ key: p.key, loaded: PACK_QS459[p.key].length, on: packOn459(p), setting: !!(P.settings && P.settings[p.setting]), ids: PACK_QS459[p.key].map((q) => q.id) })),
  packDrill459: (k) => drillPack459(k),
});


// v4.5.9: keep the Settings scroll position when a setting re-renders the Settings screen.
const _showScreenScroll459 = showScreen;
showScreen = function (s) {
  const keep = s === 'settings' && curScreen === 'settings' && !screenEl.hidden;
  const top = keep ? screenEl.scrollTop : 0, wy = keep ? window.scrollY : 0;
  const g = _showScreenScroll459(s);
  if (s === 'settings') groupSettingsAlpha500();
  if (keep) {
    screenEl.scrollTop = top;
    if (wy) window.scrollTo(0, wy);
    requestAnimationFrame(() => { if (curScreen === 'settings' && screenEl.scrollTop !== top) screenEl.scrollTop = top; });
  }
  return g;
};


// ============================================================ v5.0.0-alpha.1: Character Stories, Comic Flow & Canvas 2D Board Upgrades
function levelPalette500() {
  const mp = G && G.m && G.m.palette;
  const tp = TH.palette;
  if (mp) {
    return {
      floor: mp.floor, floor2: shade44(mp.floor, -0.22),
      tileA: shade44(mp.floor, 0.14), tileB: shade44(mp.floor, 0.08),
      path: mp.path, pathIn: shade44(mp.path, -0.14), curb: mp.curb, accent: mp.accent,
      blocked: shade44(mp.floor, -0.3), baseFill: shade44(mp.path, 0.12), entry: tp.entry,
    };
  }
  return {
    floor: tp.bg, floor2: tp.bg2, tileA: tp.tileA, tileB: tp.tileB,
    path: tp.path, pathIn: tp.pathIn, curb: tp.accent, accent: tp.accent,
    blocked: tp.blocked, baseFill: tp.baseFill, entry: tp.entry,
  };
}

// Upgrade 1 & 2: Cached 3-layer floor (vignette, under-pad PCB traces, beveled pads) + recessed conduit path with corner bend chevrons
const _bakeBg500 = bakeBg;
bakeBg = function () {
  bgCv.width = boardW * DPR; bgCv.height = boardH * DPR;
  const b = bgCv.getContext('2d'); b.setTransform(DPR, 0, 0, DPR, 0, 0);
  const pal = levelPalette500(), T = tile;
  // Layer A: vertical gradient + subtle radial vignette
  const g = b.createLinearGradient(0, 0, 0, boardH); g.addColorStop(0, pal.floor); g.addColorStop(1, pal.floor2);
  b.fillStyle = g; b.fillRect(0, 0, boardW, boardH);
  const vg = b.createRadialGradient(boardW * 0.5, boardH * 0.45, boardW * 0.12, boardW * 0.5, boardH * 0.5, boardH * 0.72);
  vg.addColorStop(0, 'rgba(255,255,255,0.03)'); vg.addColorStop(1, 'rgba(0,0,0,0.34)');
  b.fillStyle = vg; b.fillRect(0, 0, boardW, boardH);
  // Layer C: glowing under-pad PCB circuit traces & solder vias
  b.save();
  b.strokeStyle = pal.curb; b.globalAlpha = 0.14; b.lineWidth = 1.4;
  for (let r = 1; r < ROWS; r += 2) {
    const y = r * T;
    b.beginPath(); b.moveTo(T * 0.3, y); b.lineTo(boardW - T * 0.3, y); b.stroke();
    b.fillStyle = pal.accent;
    for (let c = 1; c < COLS; c += 2) { b.beginPath(); b.arc(c * T, y, 2.2, 0, 7); b.fill(); }
  }
  for (let c = 1; c < COLS; c += 2) {
    const x = c * T;
    b.beginPath(); b.moveTo(x, T * 0.3); b.lineTo(x, boardH - T * 0.3); b.stroke();
  }
  b.restore();
  // Layer B: beveled buildable server pads
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const k = tileKind(c, r); if (k === 'path' || k === 'base') continue;
    const x0 = c * T + 2.5, y0 = r * T + 2.5, w = T - 5, rad = T * 0.15;
    if (k === 'blocked') {
      rr(b, x0, y0, w, w, rad); b.fillStyle = pal.blocked; b.fill();
      b.save(); b.clip(); b.strokeStyle = pal.accent; b.globalAlpha = 0.25; b.lineWidth = 1.8;
      for (let i = -T; i < T * 2; i += 8) { b.beginPath(); b.moveTo(c * T + i, r * T); b.lineTo(c * T + i + T, r * T + T); b.stroke(); }
      b.restore(); continue;
    }
    // 2px bottom-right drop shadow
    rr(b, x0 + 1.5, y0 + 2, w, w, rad); b.fillStyle = 'rgba(0,0,0,0.38)'; b.fill();
    rr(b, x0, y0, w, w, rad); b.fillStyle = (r + c) % 2 ? pal.tileA : pal.tileB; b.fill();
    // 1px top-left highlight bevel
    b.save(); b.strokeStyle = 'rgba(255,255,255,0.10)'; b.lineWidth = 1;
    b.beginPath(); b.moveTo(x0 + rad, y0 + 0.5); b.lineTo(x0 + w - rad, y0 + 0.5); b.moveTo(x0 + 0.5, y0 + rad); b.lineTo(x0 + 0.5, y0 + w - rad); b.stroke();
    // faint corner pad bolts
    b.fillStyle = pal.curb; b.globalAlpha = 0.18;
    for (const [bx, by] of [[4, 4], [w - 4, 4], [4, w - 4], [w - 4, w - 4]]) b.fillRect(x0 + bx - 0.8, y0 + by - 0.8, 1.6, 1.6);
    b.restore();
  }
  // v5.0.0-alpha.7: choke-point pads. Open pads hugging a path bend (esp. the inside corner) get a
  // brass corner-bracket frame so the strongest range-overlap spots read at a glance. Visual only: no tile changes.
  if (G && G.path) {
    const P_ = G.path.pts, bends = [];
    for (let i = 1; i < P_.length - 1; i++) {
      const a0 = P_[i - 1], m0 = P_[i], n0 = P_[i + 1];
      const d1 = [Math.sign(m0.x - a0.x), Math.sign(m0.y - a0.y)], d2 = [Math.sign(n0.x - m0.x), Math.sign(n0.y - m0.y)];
      if (d1[0] === d2[0] && d1[1] === d2[1]) continue;
      if (m0.y < 0 || m0.y > ROWS) continue;
      bends.push({ c: Math.floor(m0.x), r: Math.floor(m0.y), ix: -(d1[0] + d2[0]), iy: -(d1[1] + d2[1]) });
    }
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      if (tileKind(c, r) !== 'open') continue;
      let best = 0;
      for (const bd of bends) {
        const dc = c - bd.c, dr = r - bd.r;
        if (Math.max(Math.abs(dc), Math.abs(dr)) !== 1) continue;
        const inside = bd.ix !== 0 && bd.iy !== 0 && dc === bd.ix && dr === bd.iy;
        best = Math.max(best, inside ? 2 : 1);
      }
      if (!best) continue;
      const x0 = c * T + 2.5, y0 = r * T + 2.5, w = T - 5, k = T * 0.24;
      b.save();
      if (best === 2) { rr(b, x0, y0, w, w, T * 0.15); b.fillStyle = 'rgba(250,204,21,0.10)'; b.fill(); }
      b.strokeStyle = best === 2 ? 'rgba(253,224,71,0.85)' : 'rgba(253,224,71,0.45)'; b.lineWidth = best === 2 ? 2.2 : 1.6; b.lineCap = 'round';
      const X1 = x0 + w, Y1 = y0 + w;
      b.beginPath();
      b.moveTo(x0, y0 + k); b.lineTo(x0, y0); b.lineTo(x0 + k, y0);
      b.moveTo(X1 - k, y0); b.lineTo(X1, y0); b.lineTo(X1, y0 + k);
      b.moveTo(X1, Y1 - k); b.lineTo(X1, Y1); b.lineTo(X1 - k, Y1);
      b.moveTo(x0 + k, Y1); b.lineTo(x0, Y1); b.lineTo(x0, Y1 - k);
      b.stroke(); b.restore();
    }
  }
  // Recessed conduit path with curb highlight, dark trough, centerline, and bend chevrons
  const pts = G.path.pts;
  const strokePath = (w, col, dash, alpha) => {
    b.save(); b.globalAlpha = alpha === undefined ? 1 : alpha;
    b.beginPath(); pts.forEach((p, i) => i ? b.lineTo(p.x * T, p.y * T) : b.moveTo(p.x * T, p.y * T));
    b.lineWidth = w; b.strokeStyle = col; b.lineJoin = 'round'; b.lineCap = 'round'; b.setLineDash(dash || []); b.stroke();
    b.restore();
  };
  strokePath(T * 0.88 + 5, '#090E1A', null, 1); // comic ink outline around path curb
  strokePath(T * 0.88, pal.curb, null, 0.35);
  strokePath(T * 0.82, '#040712', null, 0.92);
  strokePath(T * 0.72, pal.path, null, 1);
  strokePath(T * 0.56, pal.pathIn, null, 1);
  strokePath(1.6, pal.curb, [5, 9], 0.38);
  // Subtle directional bend chevrons
  b.save(); b.strokeStyle = pal.curb; b.globalAlpha = 0.45; b.lineWidth = 1.8; b.lineCap = 'round'; b.lineJoin = 'round';
  for (let i = 1; i < pts.length - 1; i++) {
    const a = pts[i - 1], m = pts[i], n = pts[i + 1];
    const ang = Math.atan2(n.y - m.y, n.x - m.x);
    const cx = m.x * T, cy = m.y * T, sz = T * 0.14;
    b.save(); b.translate(cx, cy); b.rotate(ang);
    b.beginPath(); b.moveTo(-sz, -sz * 0.85); b.lineTo(sz * 0.5, 0); b.lineTo(-sz, sz * 0.85); b.stroke();
    b.restore();
  }
  b.restore();
  // Static base chassis (reactive aura & blinking LEDs drawn live in drawAmbient)
  const [bc, br] = G.path.baseKey.split(',').map(Number);
  const bx = bc * T, by = br * T;
  rr(b, bx + T * 0.12, by + T * 0.08, T * 0.76, T * 0.84, T * 0.14);
  b.fillStyle = pal.baseFill; b.fill();
  b.strokeStyle = '#090E1A'; b.lineWidth = 2.5; b.stroke();
  for (let j = 0; j < 3; j++) { b.fillStyle = '#070b18'; b.fillRect(bx + T * 0.22, by + T * (0.2 + j * 0.21), T * 0.56, T * 0.12); }
};

// 8 Signature Animated Dead-Zone Landmarks (auto-disabled when Low graphics mode is enabled)
function drawLandmark500(T, pal) {
  if (!FXQ.high || !G || !G.m || !G.m.landmark) return;
  const lm = G.m.landmark, t = G.t;
  ctx.save(); ctx.globalAlpha = 0.34;
  if (lm === 'ticker') {
    const x = 7.05 * T, y = 0.85 * T, w = 1.9 * T, h = 1.25 * T;
    rr(ctx, x, y, w, h, 8); ctx.fillStyle = '#091124'; ctx.fill(); ctx.strokeStyle = pal.curb; ctx.lineWidth = 1.5; ctx.stroke();
    const off = (t * 16) % (T * 0.5);
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = i === 1 ? pal.accent : '#34d399';
      ctx.fillRect(x + 6 + ((off + i * 14) % (w - 22)), y + 8 + i * (h * 0.27), 12, 4);
    }
    // coffee steam wisp
    ctx.strokeStyle = pal.accent; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(x + w * 0.82, y - 2); ctx.quadraticCurveTo(x + w * 0.82 + Math.sin(t * 4) * 5, y - 10, x + w * 0.82, y - 18); ctx.stroke();
  } else if (lm === 'racks') {
    for (const [cx, cy] of [[0.12, 1.8], [8.12, 1.8]]) {
      rr(ctx, cx * T, cy * T, 0.76 * T, 1.4 * T, 6); ctx.fillStyle = '#07131e'; ctx.fill(); ctx.strokeStyle = pal.curb; ctx.stroke();
      for (let i = 0; i < 5; i++) {
        ctx.fillStyle = ((Math.floor(t * 4) + i + (cx > 4 ? 2 : 0)) % 3 === 0) ? pal.accent : '#22d3ee';
        ctx.fillRect(cx * T + 5, cy * T + 6 + i * (T * 0.24), T * 0.45, 3);
      }
    }
    // cooling fan rotor lower-left
    const fx = 0.5 * T, fy = 10.5 * T;
    ctx.save(); ctx.translate(fx, fy); ctx.rotate(t * 3.5);
    ctx.strokeStyle = pal.curb; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, T * 0.34, 0, 7); ctx.stroke();
    for (let i = 0; i < 4; i++) { ctx.rotate(Math.PI / 2); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(T * 0.28, 0); ctx.stroke(); }
    ctx.restore();
  } else if (lm === 'radar') {
    const cx = 4.5 * T, cy = 5.5 * T, rad = T * 0.82;
    ctx.strokeStyle = pal.curb; ctx.lineWidth = 1.4;
    for (const f of [0.35, 0.68, 1]) { ctx.beginPath(); ctx.arc(cx, cy, rad * f, 0, 7); ctx.stroke(); }
    const a = (t * 1.9) % (Math.PI * 2);
    ctx.fillStyle = pal.accent; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, rad, a - 0.55, a); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx + Math.cos(a - 0.2) * rad * 0.62, cy + Math.sin(a - 0.2) * rad * 0.62, 3, 0, 7); ctx.fill();
  } else if (lm === 'lasers') {
    ctx.strokeStyle = pal.accent; ctx.lineWidth = 2.2;
    const pulse = 0.55 + 0.45 * Math.sin(t * 6);
    ctx.globalAlpha = 0.24 + 0.22 * pulse;
    for (const [cx, cy] of [[4, 2], [4, 5], [4, 8]]) {
      ctx.beginPath(); ctx.moveTo(cx * T, (cy + 0.12) * T); ctx.lineTo(cx * T, (cy + 0.88) * T); ctx.stroke();
      ctx.fillStyle = pal.curb; ctx.fillRect(cx * T - 3, (cy + 0.08) * T, 6, 4); ctx.fillRect(cx * T - 3, (cy + 0.88) * T - 4, 6, 4);
    }
  } else if (lm === 'crt') {
    const x = 7.05 * T, y = 0.85 * T, w = 1.9 * T, h = 1.3 * T;
    rr(ctx, x, y, w, h, 8); ctx.fillStyle = '#06150f'; ctx.fill(); ctx.strokeStyle = pal.curb; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.fillStyle = pal.curb;
    for (let i = 0; i < 4; i++) ctx.fillRect(x + 6, y + 7 + i * 9, ((Math.sin(t * 3 + i * 2) + 1.4) * 0.34) * (w - 14), 3);
    if (Math.floor(t * 3) % 2 === 0) { ctx.fillStyle = pal.accent; ctx.fillRect(x + 6, y + h - 10, 8, 4); }
  } else if (lm === 'pier') {
    const cx = 4.5 * T, cy = 5.5 * T, bob = Math.sin(t * 2.6) * 4;
    // dock ticks
    ctx.strokeStyle = pal.curb; ctx.lineWidth = 2;
    for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(cx + i * T * 0.28, cy + T * 0.75); ctx.lineTo(cx + i * T * 0.28, cy + T * 0.95); ctx.stroke(); }
    // concentric holo ripples
    const r1 = ((t * 24) % (T * 0.85)) + T * 0.2;
    ctx.strokeStyle = pal.accent; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(cx, cy + bob, r1, 0, 7); ctx.stroke();
    // hovering golden envelope
    rr(ctx, cx - T * 0.32, cy - T * 0.2 + bob, T * 0.64, T * 0.4, 5); ctx.fillStyle = '#fbbf24'; ctx.fill();
    ctx.strokeStyle = '#1f1630'; ctx.beginPath(); ctx.moveTo(cx - T * 0.3, cy - T * 0.18 + bob); ctx.lineTo(cx, cy + T * 0.04 + bob); ctx.lineTo(cx + T * 0.3, cy - T * 0.18 + bob); ctx.stroke();
  } else if (lm === 'padlock') {
    const cx = 4.5 * T, cy = 5.5 * T;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(t * 0.7);
    ctx.strokeStyle = pal.curb; ctx.lineWidth = 2; ctx.setLineDash([6, 5]);
    ctx.beginPath(); ctx.arc(0, 0, T * 0.62, 0, 7); ctx.stroke(); ctx.setLineDash([]);
    ctx.restore();
    rr(ctx, cx - T * 0.26, cy - T * 0.06, T * 0.52, T * 0.4, 6); ctx.fillStyle = pal.accent; ctx.fill();
    ctx.strokeStyle = pal.curb; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy - T * 0.06, T * 0.18, Math.PI, 2 * Math.PI); ctx.stroke();
  } else if (lm === 'phasegrid') {
    ctx.strokeStyle = pal.accent; ctx.lineWidth = 1.2;
    const shift = (t * 22) % T;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath(); ctx.moveTo(0, (i * 0.5 + 0.2) * T + shift * 0.3); ctx.lineTo(2.2 * T, (i * 0.5 + 0.2) * T + shift * 0.3); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(6.8 * T, (9.4 + i * 0.5) * T - shift * 0.3); ctx.lineTo(9 * T, (9.4 + i * 0.5) * T - shift * 0.3); ctx.stroke();
    }
    if (Math.sin(t * 17) > 0.92) { ctx.fillStyle = pal.accent; ctx.fillRect(0.2 * T, 1.1 * T, T * 0.7, 3); }
  }
  ctx.restore();
}

// Upgrade 2, 3, 4 & 5: Animated path data-pulses, Entry Breach portal, Reactive Core portal, Landmark, Overdrive/Boss lighting
const _drawAmbient500 = drawAmbient;
drawAmbient = function () {
  if (!G || !G.path) return;
  const T = tile, pal = levelPalette500(), t = G.t;
  // 1. Signature landmark in dead zone
  drawLandmark500(T, pal);
  // 2. Animated data-pulse packets gliding along path centerline
  const count = FXQ.high ? 7 : 3, spd = (G.od > 0 ? 2.4 : 1.15);
  ctx.save();
  for (let i = 0; i < count; i++) {
    const d = ((t * spd + (i / count) * G.path.len) % G.path.len);
    const p = { x: 0, y: 0 }; pathPos(d, p);
    ctx.fillStyle = G.od > 0 ? '#ffd24a' : pal.curb;
    ctx.globalAlpha = FXQ.high ? 0.65 : 0.4;
    ctx.beginPath(); ctx.arc(p.x * T, p.y * T, T * (G.od > 0 ? 0.085 : 0.065), 0, 7); ctx.fill();
  }
  ctx.restore();
  // 3. Glowing Entry Breach portal (top of path)
  const ep = G.path.pts[0], ex = ep.x * T, ey = Math.max(T * 0.25, (ep.y + 1.15) * T);
  const preWarn = (G.state === 'pre' || G.state === 'gap') ? (0.55 + 0.45 * Math.sin(t * 9)) : 0.4;
  ctx.save();
  ctx.strokeStyle = pal.accent; ctx.lineWidth = 2.2; ctx.globalAlpha = 0.55 + 0.35 * preWarn;
  ctx.beginPath(); ctx.arc(ex, ey, T * (0.34 + 0.05 * Math.sin(t * 5)), 0, Math.PI); ctx.stroke();
  if (FXQ.high) {
    const eg = ctx.createRadialGradient(ex, ey, 2, ex, ey, T * 0.65);
    eg.addColorStop(0, pal.accent); eg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.28 + 0.2 * preWarn; ctx.fillStyle = eg;
    ctx.beginPath(); ctx.arc(ex, ey, T * 0.65, 0, 7); ctx.fill();
  }
  ctx.restore();
  // 4. Reactive Core Server portal (aura shifts cyan -> amber -> red; shield-ripple on leak)
  const [bc, br] = G.path.baseKey.split(',').map(Number);
  const bx = (bc + 0.5) * T, by = (br + 0.5) * T;
  const maxL = Math.max(1, G.maxLives || 20), ratio = G.lives / maxL;
  const coreCol = ratio <= 0.25 ? '#ff4d6d' : (ratio <= 0.5 ? '#fbbf24' : pal.curb);
  ctx.save();
  if (FXQ.high) {
    const cg = ctx.createRadialGradient(bx, by, T * 0.1, bx, by, T * 0.85);
    cg.addColorStop(0, coreCol); cg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = (ratio <= 0.25 ? 0.32 + 0.2 * Math.sin(t * 10) : 0.26);
    ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(bx, by, T * 0.85, 0, 7); ctx.fill();
  }
  // Blinking rack LEDs
  for (let j = 0; j < 3; j++) {
    ctx.fillStyle = ((Math.floor(t * 3.5) + j) % 3 === 0) ? '#5dff9b' : coreCol;
    ctx.globalAlpha = 0.9;
    ctx.beginPath(); ctx.arc(bc * T + T * 0.3, br * T + T * (0.26 + j * 0.21), 2.3, 0, 7); ctx.fill();
  }
  // Shield-ripple ring on leak (driven by G.flash)
  if (G.flash > 0) {
    ctx.strokeStyle = '#ff5d7a'; ctx.lineWidth = 2.5; ctx.globalAlpha = Math.min(1, G.flash * 2.2);
    ctx.beginPath(); ctx.arc(bx, by, T * (0.5 + (0.45 - G.flash) * 2.1), 0, 7); ctx.stroke();
  }
  ctx.restore();
  // 5. Wave / Overdrive / Boss lighting shift
  if (FXQ.high) {
    if (G.od > 0) {
      ctx.save();
      const og = ctx.createRadialGradient(boardW * 0.5, boardH * 0.5, boardW * 0.3, boardW * 0.5, boardH * 0.5, boardH * 0.65);
      og.addColorStop(0, 'rgba(255,210,74,0)'); og.addColorStop(1, 'rgba(255,210,74,0.16)');
      ctx.fillStyle = og; ctx.fillRect(0, 0, boardW, boardH); ctx.restore();
    } else if (G.boss && G.boss.active) {
      ctx.save();
      ctx.fillStyle = 'rgba(244,63,94,' + (0.06 + 0.04 * Math.sin(t * 8)) + ')';
      ctx.fillRect(0, 0, boardW, boardH); ctx.restore();
    }
  }
};

// ---------- Character Stories UI & Comic Flow ----------
function characterStoriesHtml500(t) {
  const list = t.heroes.filter((h) => h.story && h.signatureLevel);
  if (!list.length) return '';
  return '<h2>Character Stories</h2><div class="storyGrid" id="charStories">' + list.map((h) => {
    const sl = h.signatureLevel, done = !!(P.storyCleared && P.storyCleared[h.id]);
    return '<button class="storyCard" data-a="playstory" data-id="' + h.id + '">' +
      '<canvas width="' + 46 * DPR + '" height="' + 46 * DPR + '" data-hero="' + h.id + '"></canvas>' +
      '<div class="grow"><div class="sn">' + esc(h.name) + '</div><div class="sl">' + esc(sl.name) + '</div>' +
      '<span class="sb' + (h.side === 'atk' ? ' atk' : '') + '">' + (h.side === 'atk' ? 'Attack' : 'Defend') + '</span></div>' +
      (done ? '<span class="sck" title="Cleared">\u2713</span>' : '') + '</button>';
  }).join('') + '</div>';
}

let storyTwistTimer500 = null;
function clearStoryTwist500() {
  if (storyTwistTimer500) { clearTimeout(storyTwistTimer500); storyTwistTimer500 = null; }
  const el = document.getElementById('storyTwistToast'); if (el) el.remove();
}
function showStoryTwist500(h) {
  if (!h || !h.story) return;
  clearStoryTwist500();
  const pal = (h.signatureLevel && h.signatureLevel.palette) || { curb: '#38bdf8' };
  const div = document.createElement('div');
  div.id = 'storyTwistToast';
  div.style.borderColor = pal.curb;
  div.innerHTML = '<canvas width="' + 46 * DPR + '" height="' + 46 * DPR + '" data-hero="' + h.id + '"></canvas>' +
    '<div class="grow"><div class="twName">' + esc(h.name) + ' · MID-WAVE TWIST</div><div class="twLine">' + esc(h.story.quips.twist) + '</div></div>';
  document.body.appendChild(div);
  paintHeroCanvases(div);
  storyTwistTimer500 = setTimeout(clearStoryTwist500, 3500);
}

function showStoryIntro500(h) {
  if (!h || !h.story || !h.signatureLevel) return;
  const sl = h.signatureLevel, pal = sl.palette || { floor: '#0e1629', curb: '#38bdf8', accent: '#facc15' };
  const rival = HERO_BY_ID[h.story.rivalryId];
  openModal(
    '<div id="storyIntroCard" class="comicPanel comicIntro' + (h.side === 'atk' ? ' hack' : '') + '" data-hero-id="' + h.id + '" style="background:linear-gradient(155deg,' + pal.floor + ',#090e1d);border-color:' + pal.curb + '">' +
      '<div class="badge acc" style="background:rgba(255,255,255,.1);color:' + pal.accent + '">' + esc(sl.name) + ' · ' + (h.side === 'atk' ? 'Attack' : 'Defend') + '</div>' +
      '<canvas width="' + 96 * DPR + '" height="' + 96 * DPR + '" data-hero="' + h.id + '"></canvas>' +
      '<div style="font-weight:800;font-size:17px">' + esc(h.name) + '</div>' +
      (rival ? '<div class="comicMeta">Rival: ' + esc(rival.name) + '</div>' : '') +
      '<div class="comicBubble">' + esc(h.story.quips.intro) + '</div>' +
      '<div class="muted" style="font-size:11.5px">' + esc(sl.blurb) + '</div>' +
      '<div class="btns" style="width:100%"><button class="pri" style="width:100%" data-a="modalbtn" data-v="go">Play</button></div>' +
    '</div>',
    () => { closeModal(); }
  );
  paintHeroCanvases(modalCard);
  // Tap anywhere on the intro card to skip/start
  const card = document.getElementById('storyIntroCard');
  if (card) card.addEventListener('click', (ev) => { if (!ev.target.closest('button')) closeModal(); });
}

function startSignatureLevel500(heroId) {
  const h = HERO_BY_ID[heroId];
  if (!h || !h.signatureLevel) return;
  clearStoryTwist500();
  startMission(h.signatureLevel, null, h.side);
  if (G) {
    G.storyHero = h;
    G.hero = h;
    G.storyTwistShown = false;
    bakeBg();
    updateHud(true);
    showStoryIntro500(h);
  }
}

// Hook startWave for non-blocking Mid-Wave Twist comic toast
const _startWave500 = startWave;
startWave = function () {
  const r = _startWave500();
  if (G && G.storyHero && !G.storyTwistShown && (G.wave + 1) >= Math.ceil(G.waveN / 2)) {
    G.storyTwistShown = true;
    showStoryTwist500(G.storyHero);
  }
  return r;
};

// Hook endMission to persist storyCleared & show Victory comic banner
const _endMission500 = endMission;
endMission = function (won) {
  clearStoryTwist500();
  const sh = G && G.storyHero;
  if (sh && won) {
    P.storyCleared = P.storyCleared || {};
    P.storyCleared[sh.id] = true;
    saveNow();
  }
  const r = _endMission500(won);
  if (sh && won && sh.story && modalCard) {
    const inject = () => {
      if (!modalCard || modalEl.hidden || modalCard.querySelector('.storyWinBanner')) return;
      if (modalCard.querySelector('#qChoices')) return; // wait until after study check
      const b = document.createElement('div'); b.className = 'storyWinBanner';
      b.innerHTML = '<canvas width="' + 56 * DPR + '" height="' + 56 * DPR + '" data-hero="' + sh.id + '" data-pose="win"></canvas>' +
        '<div class="grow"><div style="font-size:11px;font-weight:800;color:#fde047">STORY CLEARED · ' + esc(sh.name) + '</div><div style="font-size:13px;font-weight:700;margin-top:2px">' + esc(sh.story.quips.victory) + '</div></div>';
      modalCard.insertBefore(b, modalCard.firstChild);
      paintHeroCanvases(b);
    };
    setTimeout(inject, 60);
    setTimeout(inject, 300);
  }
  return r;
};

// Upgrade paintHeroCanvases to respect data-pose (e.g. 'win')
const _paintHero500 = paintHeroCanvases;
paintHeroCanvases = function (root) {
  _paintHero500(root);
  (root || document).querySelectorAll('canvas[data-hero][data-pose]').forEach((cv) => {
    const h = HERO_BY_ID[cv.dataset.hero]; if (!h) return;
    const x = cv.getContext('2d'); x.setTransform(DPR, 0, 0, DPR, 0, 0);
    x.clearRect(0, 0, cv.width / DPR, cv.height / DPR);
    drawHero44(x, cv.width / DPR, h, !!cv.dataset.locked, false, cv.dataset.pose);
  });
};

// Upgrade Hero Binder detail modal with 2-sentence backstory, rivalry, Play Story Level button & 3-panel comic strip
const _showHeroDetail500 = showHeroDetail;
showHeroDetail = function (id) {
  const h = HERO_BY_ID[id], c = P.cards[id], t = THEME_BY_ID[h.theme];
  if (!h || !h.story || !h.signatureLevel) return _showHeroDetail500(id);
  const sel = P.heroes[h.side][h.theme] === id;
  const cleared = !!(P.storyCleared && P.storyCleared[id]);
  const pal = h.signatureLevel.palette || { floor: '#0e1629', curb: '#38bdf8' };
  const rival = HERO_BY_ID[h.story.rivalryId];
  const strip =
    '<div class="comicStrip" id="binderComicStrip">' +
      '<div class="comicPanel cP1" style="background:' + pal.floor + ';border-color:' + pal.curb + '">' +
        '<canvas width="' + 52 * DPR + '" height="' + 52 * DPR + '" data-hero="' + id + '"></canvas>' +
        '<div class="grow"><div class="cTag">1 · Intro</div><div class="cTxt">' + esc(h.story.quips.intro) + '</div></div>' +
      '</div>' +
      '<div class="comicPanel cP2' + (cleared ? '' : ' cLock') + '" style="background:' + pal.floor + ';border-color:' + pal.curb + '">' +
        '<div class="cTag">2 · Twist</div>' +
        '<canvas width="' + 44 * DPR + '" height="' + 44 * DPR + '" data-hero="' + id + '"' + (cleared ? '' : ' data-locked="1"') + '></canvas>' +
        '<div class="cTxt">' + (cleared ? esc(h.story.quips.twist) : 'Clear story level to unlock') + '</div>' +
      '</div>' +
      '<div class="comicPanel cP3' + (cleared ? '' : ' cLock') + '" style="background:' + pal.floor + ';border-color:' + pal.curb + '">' +
        '<div class="cTag">3 · Victory</div>' +
        '<canvas width="' + 44 * DPR + '" height="' + 44 * DPR + '" data-hero="' + id + '" data-pose="win"' + (cleared ? '' : ' data-locked="1"') + '></canvas>' +
        '<div class="cTxt">' + (cleared ? esc(h.story.quips.victory) : 'Clear story level to unlock') + '</div>' +
      '</div>' +
    '</div>';
  openModal(
    '<div style="text-align:center"><canvas width="' + 104 * DPR + '" height="' + 104 * DPR + '" data-hero="' + id + '"' + (c ? '' : ' data-locked="1"') + '></canvas></div>' +
    '<h3 style="text-align:center;margin:4px 0 2px">' + esc(h.name) + '</h3>' +
    '<div class="muted" style="text-align:center;font-size:12px">' + RARITY[h.rarity].name + ' · ' + esc(t.name) + ' · ' + esc(sideWord(t, h.side)) + (c ? ' · Lv ' + c.lvl : ' · Story preview') + '</div>' +
    '<p style="font-size:12.5px;margin:8px 0 6px">' + esc(h.story.backstory) + '</p>' +
    (rival ? '<p class="muted" style="font-size:12px;margin:0 0 6px"><b>Rival (' + esc(rival.name) + '):</b> ' + esc(h.story.rivalry) + '</p>' : '') +
    (c ? '<p style="font-size:12px;margin:4px 0">\u26A1 <b>' + esc(h.power.name) + '</b>: ' + esc(heroDesc(h, c.lvl)) + ' · <span class="muted">' + esc(h.passive.desc) + '</span></p>' : '') +
    strip +
    '<div class="btns">' +
      '<button class="pri" data-a="modalbtn" data-v="story">Play Story Level</button>' +
      (c && !sel ? '<button data-a="modalbtn" data-v="pick">Use this hero</button>' : '') +
      '<button data-a="modalbtn" data-v="close">Close</button>' +
    '</div>',
    (v) => {
      if (v === 'story') { closeModal(); startSignatureLevel500(id); return; }
      if (v === 'pick') { P.heroes[h.side][h.theme] = id; saveNow(); }
      closeModal(); showScreen('binder');
    }
  );
  paintHeroCanvases(modalCard);
};

// Wire playstory click handler
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-a="playstory"]');
  if (!b) return;
  ev.stopPropagation();
  startSignatureLevel500(b.dataset.id);
}, true);

Object.assign(window.__TD, {
  themes: () => THEMES.map((t) => ({ id: t.id, name: t.name, heroes: t.heroes.length, missions: t.missions.length })),
  startSignature: (id, st) => startSignatureLevel500(id, st),
  storyCleared: () => Object.assign({}, P.storyCleared || {}),
  showHeroDetail: (id) => showHeroDetail(id),
  triggerTwist: () => { if (G && G.storyHero) showStoryTwist500(G.storyHero); },
});

async function boot() {
  await loadSave();
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  await loadQuestions();
  await loadAslPack457();
  await loadPacks459();
  applyQuality(); refreshDaily();
  layout(); updateHud(true); refreshAutoOdBtn(); showScreen('home');
  if (dailyState().loginClaimed !== dailyState().day) setTimeout(() => { if (!screenEl.hidden && curScreen === 'home' && modalEl.hidden && !(G && screenEl.hidden)) rewardPop('Daily streak reward ready in Quests'); }, 800);
  setupUpdates();
}
boot();

// v5.0.0-alpha.1: Settings grouped into 3 collapsible categories (open state kept in memory across re-renders).
const settingsCatOpen500 = { gameplay: true, study: false, saveapp: false };
function groupSettingsAlpha500() {
  if (curScreen !== 'settings' || screenEl.querySelector('.setcat500')) return;
  const nodes = [...screenEl.children];
  const catOf = (el) => {
    const grp = el.classList.contains('setgrp') ? el : el.closest && el.closest('.setgrp');
    const t = grp ? ((grp.querySelector('h2') || {}).textContent || '') : '';
    if (el.id === 'setAsl' || (el.classList.contains('set') && /^Study focus$/.test(((el.querySelector('.lbl') || {}).textContent || '')))) return 'study';
    if (/Study/.test(t)) return 'mixed';
    if (/Advanced/.test(t) || el.classList.contains('advset')) return 'saveapp';
    return 'gameplay';
  };
  const buckets = { gameplay: [], study: [], saveapp: [] };
  const keepTop = [];
  for (const el of nodes) {
    if (el.matches('h1, [data-a="nav"]')) { keepTop.push(el); continue; }
    const c = catOf(el);
    if (c === 'mixed') {
      // "3. Study & Display" group: split Study focus into Study & Packs, rest into Gameplay & Display
      const kids = [...el.children].filter((k) => k.tagName !== 'H2');
      const studyKids = kids.filter((k) => /^Study focus$/.test(((k.querySelector('.lbl') || {}).textContent || '')));
      const rest = kids.filter((k) => !studyKids.includes(k));
      buckets.study.push(...studyKids);
      if (rest.length) { const d = document.createElement('div'); d.className = 'setgrp'; rest.forEach((k) => d.appendChild(k)); buckets.gameplay.push(d); }
      continue;
    }
    buckets[c].push(el);
  }
  // study focus may be a direct .set outside groups
  const titles = { gameplay: 'Gameplay & Display', study: 'Study & Packs', saveapp: 'Save & App' };
  const frag = document.createDocumentFragment();
  keepTop.forEach((el) => frag.appendChild(el));
  for (const key of ['gameplay', 'study', 'saveapp']) {
    const d = document.createElement('details'); d.className = 'setcat500 advset'; d.dataset.cat = key; d.open = !!settingsCatOpen500[key];
    const sm = document.createElement('summary'); sm.textContent = titles[key]; d.appendChild(sm);
    buckets[key].forEach((el) => d.appendChild(el));
    if (key === 'saveapp') {
      const link = document.createElement('div'); link.className = 'set';
      link.innerHTML = '<div class="lbl">Backups &amp; saves</div><div class="btns"><button data-a="nav" data-s="save">\u{1F4BE} Backups, export &amp; import</button></div><div class="hint">Download, restore, export, or import your save from the Save screen.</div>';
      d.appendChild(link);
    }
    d.addEventListener('toggle', () => { if (d.isConnected) settingsCatOpen500[key] = d.open; });
    frag.appendChild(d);
  }
  screenEl.innerHTML = '';
  screenEl.appendChild(frag);
}


// ============================================================ v5.0.0-alpha.2 bundle: Back/Exit safety + character unlocks + unique card sets
function cardBonusMulA2(stat) { try { return G && !G.atk && typeof window.__heroBonusA2 === 'function' ? 1 + window.__heroBonusA2(G.heroId, stat) : 1; } catch (e) { return 1; } }
(function bundleA2() {
  window.__heroBonusA2 = (hid, stat) => heroBonusA2(hid, stat);
  // ---------- 1. Story intro no longer starts the mission; explicit Back / Play ----------
  let pendingStoryA2 = null;
  showStoryIntro500 = function (h, previewOnly) {
    if (!h || !h.story || !h.signatureLevel) return;
    pendingStoryA2 = h.id;
    const sl = h.signatureLevel, pal = sl.palette || { floor: '#0e1629', curb: '#38bdf8', accent: '#facc15' };
    const rival = HERO_BY_ID[h.story.rivalryId];
    const locked = !charUnlockedA2(h.id);
    openModal(
      '<div id="storyIntroCard" class="comicPanel comicIntro' + (h.side === 'atk' ? ' hack' : '') + '" data-hero-id="' + h.id + '" style="background:linear-gradient(155deg,' + pal.floor + ',#090e1d);border-color:' + pal.curb + '">' +
        '<button class="ghost introBackA2" data-intro-back="1" style="align-self:flex-start;margin:-4px 0 2px -8px">\u2190 Back</button>' +
        '<div class="badge acc" style="background:rgba(255,255,255,.1);color:' + pal.accent + '">' + esc(sl.name) + ' \u00b7 ' + (h.side === 'atk' ? 'Attack' : 'Defend') + '</div>' +
        '<canvas width="' + 96 * DPR + '" height="' + 96 * DPR + '" data-hero="' + h.id + '"' + (locked ? ' data-locked="1"' : '') + '></canvas>' +
        '<div style="font-weight:800;font-size:17px">' + esc(h.name) + '</div>' +
        (rival ? '<div class="comicMeta">Rival: ' + esc(rival.name) + '</div>' : '') +
        '<div class="comicBubble">' + esc(h.story.quips.intro) + '</div>' +
        '<div class="muted" style="font-size:11.5px">' + esc(sl.blurb) + '</div>' +
        (locked ? '<div class="lockNoteA2">\u{1F512} Locked \u00b7 ' + esc(unlockTextA2(h.id)) + '</div>' : '') +
        '<div class="btns" style="width:100%">' +
          (locked ? '<button disabled style="flex:1;opacity:.6">\u{1F512} Story level locked</button>' : '<button class="pri" style="flex:1" data-intro-play="1">\u25B6 Play</button>') +
          '<button style="flex:1" data-intro-back="1">Back</button>' +
        '</div>' +
      '</div>',
      () => { closeModal(); }
    );
    modalCard.dataset.storyIntroA2 = '1';
    paintHeroCanvases(modalCard);
  };
  function closeIntroA2() { pendingStoryA2 = null; delete modalCard.dataset.storyIntroA2; closeModal(); }
  function playIntroA2() {
    const id = pendingStoryA2; pendingStoryA2 = null; delete modalCard.dataset.storyIntroA2; closeModal();
    if (id && charUnlockedA2(id)) launchSignatureA2(id);
  }
  function launchSignatureA2(id) {
    const h = HERO_BY_ID[id];
    if (!h || !h.signatureLevel) return;
    clearStoryTwist500();
    startMission(h.signatureLevel, null, h.side);
    if (G) { G.storyHero = h; G.hero = h; G.storyTwistShown = false; G.introPausedA2 = false; bakeBg(); updateHud(true); }
  }
  startSignatureLevel500 = function (heroId) {
    const h = HERO_BY_ID[heroId];
    if (!h || !h.signatureLevel) return;
    showStoryIntro500(h, true);
  };
  document.addEventListener('click', (ev) => {
    if (modalEl.hidden || !modalCard.dataset.storyIntroA2) return;
    const back = ev.target.closest('[data-intro-back]');
    const play = ev.target.closest('[data-intro-play]');
    if (back) { ev.preventDefault(); ev.stopPropagation(); closeIntroA2(); return; }
    if (play) { ev.preventDefault(); ev.stopPropagation(); playIntroA2(); return; }
  }, true);

  // popstate: story intro Back never drops into a mission; live mission Back opens Pause/Exit
  window.addEventListener('popstate', () => {
    // runs after the existing handler; nothing extra needed if intro is preview-only
  });
  const _popExisting = null;

  // ---------- Exit / Pause control ----------
  const pb = document.getElementById('bPause');
  if (pb) { pb.innerHTML = '\u275A\u275A<span class="exitLblA2">Exit</span>'; pb.setAttribute('aria-label', 'Pause / Exit'); pb.classList.add('exitBtnA2'); }
  showPause = function () {
    G.paused = true;
    openModal('<h3>Paused</h3><p class="muted">' + esc(G.m.name) + ' \u00b7 wave ' + Math.min(G.waveN, G.wave + 1) + '/' + G.waveN + '. Your run is saved at each wave end.</p>' +
      '<div class="btns"><button class="pri" data-a="resume">\u25B6 Resume</button></div>' +
      '<div class="btns"><button data-a="restart">\u21BB Restart</button><button class="exitMenuA2" data-a="quit">\u23F9 Exit to Menu</button></div>' +
      '<details class="pausemoreA2"><summary><span class="pmCaretA2"></span>Settings</summary>' +
      '<div class="set"><div class="lbl">Spin meter</div>' + seg('spin', [['auto', 'Auto'], ['charge', 'Charge']]) + '</div>' +
      '<div class="set"><div class="lbl">Auto overdrive</div>' + seg('autoOverdrive', [['true', 'On'], ['false', 'Off']]) + '</div>' +
      '<div class="set"><div class="lbl">Sound</div>' + seg('sound', [['true', 'On'], ['false', 'Off']]) + '</div>' +
      '<div class="set"><div class="lbl">Haptics</div>' + seg('haptics', [['true', 'On'], ['false', 'Off']]) + '</div></details>');
    modalCard.dataset.pauseA2 = '1';
  };

  // ---------- 2. Character unlocks over time ----------
  const STARTERS_A2 = ['nd_d_intern', 'nd_a_kiddie'];
  const starsAllA2 = () => starsTotal('def') + starsTotal('atk');
  const UNLOCK_A2 = {
    nd_d_sysadmin: { txt: 'Earn 2 stars (any mode)', ok: () => starsAllA2() >= 2, prog: () => [Math.min(2, starsAllA2()), 2] },
    nd_a_phish:    { txt: 'Earn 4 stars (any mode)', ok: () => starsAllA2() >= 4, prog: () => [Math.min(4, starsAllA2()), 4] },
    nd_d_soc:      { txt: 'Earn 6 stars (any mode)', ok: () => starsTotal('def') + starsTotal('atk') >= 6, prog: () => [Math.min(6, starsTotal('def') + starsTotal('atk')), 6] },
    nd_a_ransom:   { txt: 'Earn 10 stars (any mode)', ok: () => starsTotal('def') + starsTotal('atk') >= 10, prog: () => [Math.min(10, starsTotal('def') + starsTotal('atk')), 10] },
    nd_d_zerotrust:{ txt: 'Earn 16 stars (any mode)', ok: () => starsTotal('def') + starsTotal('atk') >= 16, prog: () => [Math.min(16, starsTotal('def') + starsTotal('atk')), 16] },
    nd_a_apt:      { txt: 'Earn 22 stars (any mode)', ok: () => starsTotal('def') + starsTotal('atk') >= 22, prog: () => [Math.min(22, starsTotal('def') + starsTotal('atk')), 22] },
  };
  function ensureCharStateA2() {
    if (!P.charUnlocksA2 || typeof P.charUnlocksA2 !== 'object') {
      P.charUnlocksA2 = {};
      // alpha.1 -> alpha.2: starter pair only; card ownership no longer grants a character
    }
    // equipped hero must be unlocked; otherwise fall back to the starter for that side
    for (const t of THEMES) for (const side of ['def', 'atk']) {
      const sel = P.heroes[side] && P.heroes[side][t.id];
      if (sel && !P.charUnlocksA2[sel]) {
        const starter = STARTERS_A2.find((id) => HERO_BY_ID[id] && HERO_BY_ID[id].side === side && HERO_BY_ID[id].theme === t.id);
        if (starter) P.heroes[side][t.id] = starter;
      }
    }
    for (const id of STARTERS_A2) P.charUnlocksA2[id] = true;
    if (!P.charCardsA2 || typeof P.charCardsA2 !== 'object') P.charCardsA2 = {};
    if (typeof P.heroShardsA2 !== 'number') P.heroShardsA2 = 0;
  }
  function charUnlockedA2(id) { ensureCharStateA2(); return !!P.charUnlocksA2[id]; }
  function unlockReadyA2(id) { const u = UNLOCK_A2[id]; return !!u && u.ok(); }
  function unlockTextA2(id) {
    const u = UNLOCK_A2[id]; if (!u) return 'Starter';
    const [a, b] = u.prog();
    return u.txt + ' (' + a + '/' + b + ')' + (u.ok() ? ' \u00b7 ready to unlock' : '');
  }
  

  // Card drops no longer unlock characters by themselves; unlocks follow the visible paths.
  const _addCardToA2 = addCardTo;
  addCardTo = function (p, id) {
    const save = P; P = p;
    let locked = false;
    try { ensureCharStateA2(); locked = !P.charUnlocksA2[id] && !p.cards[id]; } catch (e) { locked = false; }
    P = save;
    if (locked) { p.heroShardsA2 = (p.heroShardsA2 || 0) + 1; return { id, isNew: false, levelUp: 0, dust: 0, shards: 1 }; }
    return _addCardToA2(p, id);
  };
  // ---------- Unique card sets ----------
  const CARDSETS_A2 = {
    nd_d_intern:    [['Ticket Queue', 'rapid', 'dmg'], ['Password Reset', 'slow', 'rate'], ['Remote Session', 'tesla', 'dmg']],
    nd_d_sysadmin:  [['Patch Tuesday', 'splash', 'dmg'], ['Firewall Rule', 'tank', 'hp'], ['Backup Restore', 'mine', 'dmg']],
    nd_d_soc:       [['Alert Triage', 'rapid', 'rate'], ['Log Sweep', 'freeze', 'rate'], ['Incident Drill', 'fire', 'dmg']],
    nd_d_zerotrust: [['Verify Always', 'tesla', 'dmg'], ['Micro-segment', 'tank', 'hp'], ['Least Privilege', 'slow', 'rate']],
    nd_a_kiddie:    [['Copy-Paste Script', 'basic', 'hp'], ['Lag Spike', 'fast', 'spd'], ['Desk Lamp HQ', 'basic', 'atk']],
    nd_a_phish:     [['Golden Hook', 'fast', 'spd'], ['Fake Coupon', 'basic', 'hp'], ['Spam Blast', 'heavy', 'atk']],
    nd_a_ransom:    [['Crown Key', 'heavy', 'atk'], ['Locked Files', 'heavy', 'hp'], ['Ransom Note', 'basic', 'spd']],
    nd_a_apt:       [['Silent Footprint', 'fast', 'spd'], ['Long Dwell', 'heavy', 'hp'], ['Zero-Day', 'heavy', 'atk']],
  };
  const STAT_A2 = { dmg: ['damage', 4], rate: ['fire rate', 3], hp: ['HP', 5], spd: ['speed', 3], atk: ['attack', 4] };
  const MAX_CARD_LV_A2 = 5;
  const cardCostA2 = (lvl) => 2 * lvl; // Lv1->2 costs 2, then 4, 6, 8
  function cardLvA2(hid, i) { ensureCharStateA2(); const m = P.charCardsA2[hid] || {}; return Math.max(1, Math.min(MAX_CARD_LV_A2, m[i] | 0 || 1)); }
  function heroBonusA2(hid, stat) {
    const set = CARDSETS_A2[hid]; if (!set || !hid || !charUnlockedA2(hid)) return 0;
    let pct = 0;
    set.forEach((c, i) => { if (c[2] === stat) pct += STAT_A2[stat][1] * (cardLvA2(hid, i) - 1); });
    return pct / 100;
  }
  const activeHeroA2 = () => (G && G.heroId) || null;



  function applyAtkBonusA2(e) {
    if (!G || !G.atk || !e) return;
    const hid = activeHeroA2();
    const hp = heroBonusA2(hid, 'hp'), spd = heroBonusA2(hid, 'spd'), atk = heroBonusA2(hid, 'atk');
    if (hp) { e.baseHp *= 1 + hp; e.hp = e.maxHp = e.baseHp; }
    if (spd) e.baseSpeed *= 1 + spd;
    if (atk) e.baseAtk *= 1 + atk;
  }
  const _spawnA2 = spawnEnemy;
  spawnEnemy = function (type, elite, atPath) { const e = _spawnA2(type, elite, atPath); if (e && e.side === 'atk') applyAtkBonusA2(e); return e; };

  // Tank HP bonus


  const _quitA2 = quitToMenu;
  quitToMenu = function () {
    const live = G && G.state !== 'done' && !G.shardPaidA2;
    if (live) { ensureCharStateA2(); P.heroShardsA2 += 1; G.shardPaidA2 = true; }
    return _quitA2();
  };
  // Shards from play (both modes)
  const _endA2 = endMission;
  endMission = function (won) {
    const live = G && G.state !== 'done';
    const r = _endA2(won);
    if (!live) return r;
    ensureCharStateA2();
    const gain = won ? 3 : 1;
    P.heroShardsA2 += gain;
    if (G) G.shardPaidA2 = true;
    saveNow();
    return r;
  };

  // ---------- Binder / stories UI ----------
  function decorateBinderA2() {
    if (curScreen !== 'binder') return;
    ensureCharStateA2();
    const h1 = screenEl.querySelector('h1');
    if (h1) h1.textContent = 'Characters';
    if (!screenEl.querySelector('.shardBarA2')) {
      const bar = document.createElement('div'); bar.className = 'shardBarA2';
      bar.innerHTML = '\u{1F48E} <b>' + P.heroShardsA2 + '</b> hero shards \u00b7 earned by playing (+3 win, +1 loss)';
      const p = screenEl.querySelector('p.muted'); if (p) p.after(bar); else screenEl.prepend(bar);
    }
    screenEl.querySelectorAll('.bcard[data-id]').forEach((btn) => {
      const id = btn.dataset.id, h = HERO_BY_ID[id]; if (!h) return;
      const un = charUnlockedA2(id);
      btn.classList.toggle('locked', !un);
      const cv = btn.querySelector('canvas'); if (cv) { if (un) delete cv.dataset.locked; else cv.dataset.locked = '1'; }
      const bn = btn.querySelector('.bn'), br = btn.querySelector('.br');
      if (bn) bn.textContent = h.name;
      btn.querySelectorAll('.unlockA2').forEach((x) => x.remove());
      const tag = document.createElement('div'); tag.className = 'unlockA2';
      if (un) { tag.textContent = STARTERS_A2.includes(id) ? 'Starter' : 'Unlocked'; if (br && !P.cards[id]) br.textContent = RARITY[h.rarity].name; }
      else { const u = UNLOCK_A2[id]; const [a, b] = u ? u.prog() : [0, 1]; tag.innerHTML = (u && u.ok() ? '\u2728 Unlock ready' : '\u{1F512} ' + esc(u ? u.txt : '')) + '<div class="dupbar"><i style="width:' + Math.round(100 * a / b) + '%"></i></div>'; }
      btn.appendChild(tag);
    });
  }
  function decorateStoriesA2() {
    ensureCharStateA2();
    screenEl.querySelectorAll('.storyCard[data-id]').forEach((btn) => {
      const id = btn.dataset.id;
      btn.querySelectorAll('.lockBadgeA2').forEach((x) => x.remove());
      if (!charUnlockedA2(id)) {
        btn.classList.add('storyLockedA2');
        const s = document.createElement('span'); s.className = 'lockBadgeA2';
        s.textContent = unlockReadyA2(id) ? '\u2728' : '\u{1F512}';
        btn.appendChild(s);
      } else btn.classList.remove('storyLockedA2');
    });
  }
  const _showScreenA2 = showScreen;
  showScreen = function (s) {
    ensureCharStateA2();
    _showScreenA2(s);
    decorateBinderA2();
    decorateStoriesA2();
    if (hasBackLayer454()) ensureNavGuard454();
  };

  const CARD_ROLE_A2 = { rapid: 'Rapid', splash: 'Splash', slow: 'Slow/Cold', tank: 'Tank', tesla: 'Tesla', freeze: 'Freeze', fire: 'Fire', mine: 'Mine', basic: 'Basic', fast: 'Fast', heavy: 'Heavy' };
  function cardRoleA2(k) { const s = CARD_ROLE_A2[k] || String(k); return s.charAt(0).toUpperCase() + s.slice(1); }
  function cardSetHtmlA2(id) {
    const set = CARDSETS_A2[id] || [];
    const un = charUnlockedA2(id);
    return '<div class="cardSetA2" id="cardSetA2"><div class="csHead"><b>Unique card set</b><span class="muted">\u{1F48E} ' + P.heroShardsA2 + ' shards</span></div>' +
      set.map((c, i) => {
        const lv = cardLvA2(id, i), st = STAT_A2[c[2]], maxed = lv >= MAX_CARD_LV_A2, cost = cardCostA2(lv);
        const unitName = cardRoleA2(c[1]);
        return '<div class="csRow" data-card="' + i + '"><div class="grow"><b>' + esc(c[0]) + '</b> <span class="muted">\u00b7 ' + esc(unitName) + '</span>' +
          '<div class="csLv">' + (lv === 1 ? 'Lv 1 (base)' : 'Lv ' + lv + (maxed ? ' \u00b7 MAX' : '') + ' \u00b7 +' + (st[1] * (lv - 1)) + '% ' + st[0]) + (maxed ? '' : ' <span class="csNext">\u2192 next +' + (st[1] * lv) + '% ' + st[0] + '</span>') + '</div></div>' +
          (maxed ? '<button disabled>Max</button>' : '<button class="' + (un && P.heroShardsA2 >= cost ? 'pri' : '') + '" data-cardup-hero="' + id + '" data-cardup="' + i + '"' + (un ? '' : ' disabled') + '>Upgrade<br><small>\u{1F48E} ' + cost + '</small></button>') +
          '</div>';
      }).join('') + (un ? '' : '<div class="muted" style="font-size:12px">Unlock this character to level its cards.</div>') + '</div>';
  }
  function unlockBlockA2(id) {
    if (charUnlockedA2(id)) return '';
    const ready = unlockReadyA2(id);
    return '<div class="lockNoteA2">\u{1F512} ' + esc(unlockTextA2(id)) + '</div>' + (ready ? '<div class="btns"><button class="pri" data-unlock-a2="' + id + '">Unlock Now</button></div>' : '');
  }

  const _detailA2 = showHeroDetail;
  showHeroDetail = function (id) {
    ensureCharStateA2();
    _detailA2(id);
    const h = HERO_BY_ID[id]; if (!h || modalEl.hidden) return;
    const un = charUnlockedA2(id);
    const btns = modalCard.querySelector('.btns');
    const story = modalCard.querySelector('[data-v="story"]');
    if (story && !un) { story.disabled = true; story.classList.remove('pri'); story.textContent = '\u{1F512} Story level locked'; }
    const pick = modalCard.querySelector('[data-v="pick"]');
    if (pick && !un) pick.remove();
    const wrap = document.createElement('div');
    wrap.innerHTML = unlockBlockA2(id) + cardSetHtmlA2(id);
    if (btns) btns.before(...wrap.childNodes); else modalCard.appendChild(wrap);
    modalCard.dataset.detailA2 = id;
  };
  document.addEventListener('click', (ev) => {
    const up = ev.target.closest('[data-cardup]');
    if (up) {
      ev.preventDefault(); ev.stopPropagation();
      const hid = up.dataset.cardupHero, i = +up.dataset.cardup;
      ensureCharStateA2();
      if (!charUnlockedA2(hid)) return;
      const lv = cardLvA2(hid, i); if (lv >= MAX_CARD_LV_A2) return;
      const cost = cardCostA2(lv);
      if (P.heroShardsA2 < cost) { rewardPop('Need ' + cost + ' shards'); return; }
      P.heroShardsA2 -= cost;
      P.charCardsA2[hid] = P.charCardsA2[hid] || {};
      P.charCardsA2[hid][i] = lv + 1;
      saveNow();
      showHeroDetail(hid);
      rewardPop(CARDSETS_A2[hid][i][0] + ' \u2192 Lv ' + (lv + 1));
      return;
    }
    const ub = ev.target.closest('[data-unlock-a2]');
    if (ub) {
      ev.preventDefault(); ev.stopPropagation();
      const id = ub.dataset.unlockA2;
      if (unlockReadyA2(id)) { P.charUnlocksA2[id] = true; if (!P.cards[id]) P.cards[id] = { lvl: 1, dup: 0, fresh: false }; saveNow(); showHeroDetail(id); rewardPop(HERO_BY_ID[id].name + ' unlocked!'); decorateBinderA2(); }
    }
  }, true);

  // Locked heroes selected? keep selection on unlocked ones
  Object.assign(window.__TD, {
    charState: () => { ensureCharStateA2(); return { unlocks: Object.assign({}, P.charUnlocksA2), cards: JSON.parse(JSON.stringify(P.charCardsA2)), shards: P.heroShardsA2 }; },
    setShards: (n) => { ensureCharStateA2(); P.heroShardsA2 = n; saveNow(); },
    heroBonus: (hid, stat) => heroBonusA2(hid, stat),
    unlockAllA2: () => { ensureCharStateA2(); for (const id in HERO_BY_ID) { P.charUnlocksA2[id] = true; if (!P.cards[id]) P.cards[id] = { lvl: 1, dup: 0, fresh: false }; } saveNow(); },
    pendingStory: () => pendingStoryA2, studyBreak: () => doStudyBreak(),
    dmgMulNow: () => dmgMul(),
  });

// ============================================================ pre-push refinement: PvZ Heroes comic visual pass + UX fixes
(function refineC() {
  const INK = '#090E1A';
  const isAtkSide = () => !!(G && G.atk);
  // C1: faction board palettes
  const _palC = levelPalette500;
  levelPalette500 = function () {
    const p = _palC();
    if (isAtkSide()) return Object.assign({}, p, { floor: '#081812', floor2: '#06120D', tileA: '#102B20', tileB: '#0D251B', blocked: '#0A1E16' });
    return Object.assign({}, p, { floor: '#0A1328', floor2: '#081024', tileA: '#112142', tileB: '#0F1D3B', blocked: '#0B1730' });
  };
  const _bakeC = bakeBg;
  bakeBg = function () {
    _bakeC();
    if (!G || !G.path) return;
    const b = bgCv.getContext('2d'); b.setTransform(DPR, 0, 0, DPR, 0, 0);
    const T = tile, atk = isAtkSide();
    // faint 2-tone diagonal halftone dots (10-12% opacity)
    b.save();
    const step = Math.max(7, T * 0.28);
    for (let y = step / 2, row = 0; y < boardH; y += step, row++) {
      for (let x = step / 2 + (row % 2 ? step / 2 : 0); x < boardW; x += step) {
        b.fillStyle = ((row + Math.round(x / step)) % 2) ? (atk ? 'rgba(163,230,53,0.11)' : 'rgba(56,189,248,0.11)') : (atk ? 'rgba(244,114,182,0.10)' : 'rgba(250,204,21,0.10)');
        b.beginPath(); b.arc(x, y, Math.max(1.2, T * 0.045), 0, Math.PI * 2); b.fill();
      }
    }
    b.restore();
    // faction crest watermark in a dead-zone corner tile
    const corners = [[0, 0], [COLS - 1, 0], [0, ROWS - 1], [COLS - 1, ROWS - 1], [COLS - 2, 0], [1, ROWS - 1]];
    let spot = null;
    for (const [c, r] of corners) { const k = tileKind(c, r); if ((k === 'blocked' || k === 'open') && !G.occ.has(c + ',' + r)) { spot = [c, r]; break; } }
    if (spot) {
      const cx = (spot[0] + 0.5) * T, cy = (spot[1] + 0.5) * T;
      b.save(); b.translate(cx, cy); b.rotate(-0.18); b.globalAlpha = 0.55;
      b.font = '900 ' + Math.round(T * 0.5) + 'px system-ui, sans-serif'; b.textAlign = 'center'; b.textBaseline = 'middle';
      b.lineWidth = 2.5; b.strokeStyle = INK;
      const txt = atk ? '#!' : '</>';
      b.strokeText(txt, 0, 0);
      b.fillStyle = atk ? '#A3E635' : '#38BDF8'; b.fillText(txt, 0, 0);
      b.restore();
    }
  };

  // ink ring + offset shadow behind towers/enemies (drawn under sprites)
  function inkUnder(cx, cy, rad) {
    ctx.save();
    ctx.fillStyle = 'rgba(9,14,26,0.85)';
    ctx.beginPath(); ctx.ellipse(cx + 2, cy + 3, rad, rad * 0.92, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(cx, cy, rad * 0.98, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  // starburst SFX
  let burstC = null;
  function heroSfx() { const h = heroOf(); return (h && h.story && h.story.sfx) || (isAtkSide() ? '*BREACH!*' : '*ZAP!*'); }
  function showBurst(text) {
    if (!G) return;
    burstC = { text, t: 0.8 };
  }
  function drawBurst() {
    if (!burstC || !G) return;
    const k = Math.max(0, burstC.t / 0.8);
    const cx = boardW * 0.5, cy = boardH * 0.38, R = Math.min(boardW, boardH) * 0.24;
    ctx.save(); ctx.globalAlpha = Math.min(1, k * 2.5);
    ctx.translate(cx, cy); ctx.rotate(-6 * Math.PI / 180);
    const pop = 1 + (1 - k) * 0.08;
    ctx.scale(pop, pop);
    ctx.beginPath();
    for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2 - Math.PI / 2; const rr2 = i % 2 ? R * 0.72 : R; const x = Math.cos(a) * rr2 * 1.25, y = Math.sin(a) * rr2 * 0.8; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
    ctx.closePath();
    ctx.fillStyle = 'rgba(9,14,26,0.9)'; ctx.save(); ctx.translate(2, 3); ctx.fill(); ctx.restore();
    ctx.fillStyle = isAtkSide() ? '#F472B6' : '#FACC15'; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = INK; ctx.stroke();
    ctx.fillStyle = INK; ctx.font = 'italic 900 ' + Math.round(R * 0.42) + 'px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(burstC.text, 0, 0);
    ctx.restore();
  }
  const _odC = triggerOD;
  triggerOD = function (m) { const r = _odC(m); if (G && G.od > 0) showBurst(heroSfx()); return r; };
  const _ultC = fireUlt;
  fireUlt = function () { const before = G && G.ultUsed; const r = _ultC(); if (G && G.ultUsed && !before) showBurst(heroSfx()); return r; };
  const _atkC = fireAtkSuper;
  fireAtkSuper = function () { const before = G && G.atkSuperUsed; const r = _atkC(); if (G && G.atkSuperUsed && !before) showBurst(heroSfx()); return r; };

  const _renderC = render;
  render = function () {
    _renderC();
    if (!G) return;
    drawBurst();
  };
  const _updateC = update;
  update = function (dt) { const r = _updateC(dt); if (burstC) { burstC.t -= dt; if (burstC.t <= 0) burstC = null; } return r; };

  // ---------- A1: hide reward popup while a mission is live ----------
  const _rewardC = rewardPop;
  rewardPop = function (text) {
    if (G && screenEl.hidden) { pendingMenuPopC = text; return; }
    return _rewardC(text);
  };
  let pendingMenuPopC = null;
  const _quitC = quitToMenu;
  quitToMenu = function () { const r = _quitC(); if (pendingMenuPopC && curScreen === 'home') { const t = pendingMenuPopC; pendingMenuPopC = null; setTimeout(() => _rewardC(t), 300); } return r; };

  const _startC = startMission;
  startMission = function () { const r = _startC.apply(this, arguments); document.querySelectorAll('.rpop').forEach((e) => { pendingMenuPopC = pendingMenuPopC || e.textContent; e.remove(); }); return r; };
  // ---------- A4/C2/C3: character sheet close button, monikers, comic styling ----------
  const _detailC = showHeroDetail;
  showHeroDetail = function (id) {
    _detailC(id);
    if (modalEl.hidden) return;
    const h = HERO_BY_ID[id]; if (!h) return;
    if (!modalCard.querySelector('.sheetCloseC')) {
      const x = document.createElement('button'); x.className = 'sheetCloseC'; x.setAttribute('aria-label', 'Close'); x.dataset.sheetClose = '1'; x.textContent = '\u2715';
      modalCard.insertBefore(x, modalCard.firstChild);
    }
    modalCard.classList.add('comicSheetC');
    modalCard.dataset.side = h.side;
    if (h.story && h.story.moniker && !modalCard.querySelector('.monikerC')) {
      const m = document.createElement('div'); m.className = 'monikerC ' + (h.side === 'atk' ? 'hack' : 'prog'); m.textContent = h.story.moniker;
      const h3 = modalCard.querySelector('h3'); if (h3) h3.after(m);
    }
    const panels = modalCard.querySelectorAll('.comicPanel');
    panels.forEach((pn, i) => {
      pn.classList.add('comicInkC');
      const txt = pn.querySelector('.cTxt');
      if (txt && !txt.classList.contains('bubbleC')) txt.classList.add('bubbleC');
      if (i === 0 && h.story && h.story.sfx && !pn.classList.contains('cLock') && !pn.querySelector('.sfxPillC')) {
        const s = document.createElement('span'); s.className = 'sfxPillC'; s.textContent = h.story.sfx; pn.appendChild(s);
      }
    });
    const intro = modalCard.querySelector('#storyIntroCard');
    void intro;
  };
  document.addEventListener('click', (ev) => {
    const x = ev.target.closest('[data-sheet-close]');
    if (!x) return;
    ev.preventDefault(); ev.stopPropagation();
    closeModal();
  }, true);
  // intro card SFX pill
  const _introC = showStoryIntro500;
  showStoryIntro500 = function (h, previewOnly) {
    _introC(h, previewOnly);
    const card = document.getElementById('storyIntroCard');
    if (card && h && h.story && h.story.sfx && !card.querySelector('.sfxPillC')) { const s = document.createElement('span'); s.className = 'sfxPillC'; s.textContent = h.story.sfx; card.appendChild(s); }
    if (card && h && h.story && h.story.moniker && !card.querySelector('.monikerC')) { const m = document.createElement('div'); m.className = 'monikerC ' + (h.side === 'atk' ? 'hack' : 'prog'); m.textContent = h.story.moniker; const nm = card.children[3]; if (nm) nm.after(m); }
  };

  // binder faction headers + trading card monikers
  const _showC = showScreen;
  showScreen = function (s) {
    _showC(s);
    if (curScreen !== 'binder') return;
    screenEl.querySelectorAll('h2').forEach((h2) => {
      if (h2.querySelector('.facBadgeC')) return;
      const t = h2.textContent;
      if (/Defenders/.test(t)) h2.innerHTML = '<span class="facBadgeC prog">PROGRAMMERS <b>&lt;/&gt;</b></span> <span class="muted">' + esc(t.split('·').pop().trim()) + '</span>';
      else if (/Intruders|Attackers/.test(t)) h2.innerHTML = '<span class="facBadgeC hack">HACKERS <b>#!</b></span> <span class="muted">' + esc(t.split('·').pop().trim()) + '</span>';
    });
    screenEl.querySelectorAll('.bcard[data-id]').forEach((btn) => {
      const h = HERO_BY_ID[btn.dataset.id]; if (!h) return;
      btn.classList.add('tcardC', h.side === 'atk' ? 'hack' : 'prog');
      if (h.story && h.story.moniker && !btn.querySelector('.monikerC')) { const m = document.createElement('div'); m.className = 'monikerC ' + (h.side === 'atk' ? 'hack' : 'prog'); m.textContent = h.story.moniker; btn.appendChild(m); }
    });
    screenEl.querySelectorAll('.storyCard[data-id]').forEach((btn) => btn.classList.add('tcardC'));
  };
  // story cards on home
  const _showHomeC = showScreen;
  showScreen = function (s) {
    _showHomeC(s);
    screenEl.querySelectorAll('.storyCard[data-id]').forEach((btn) => {
      const h = HERO_BY_ID[btn.dataset.id]; if (!h || !h.story) return;
      btn.classList.add(h.side === 'atk' ? 'hack' : 'prog', 'tcardC');
      const sl = btn.querySelector('.sl'); if (sl && h.signatureLevel) sl.textContent = h.signatureLevel.name;
    });
  };
})();

})();



// ============================================================ v5.0.0-alpha.3: Full Rivalry Story Arcs (3-Stage Mini-Arcs, 3-Panel Canvas 2D Storyboards, Live Rival Interrupts, Rival Boss, Victory Finale)
(function alpha3StoryArcs() {
  const INK = '#090E1A';
  const STAGE_DEFS = [
    { idx: 1, tag: 'Stage 1', name: 'Opening Skirmish', blurb: 'Hold the line on the signature map and establish your counter-strategy.', twistHint: 'Mid-wave Rival Interrupt with emergency counter-supply.' },
    { idx: 2, tag: 'Stage 2', name: 'Rival Escalation', blurb: 'Faster waves, armored elites, and tighter margins as the feud heats up.', twistHint: 'Escalated wave speed + reinforced Rival Interrupt squad.' },
    { idx: 3, tag: 'Stage 3', name: 'Rival Showdown (Boss)', blurb: 'Final clash against your arch-nemesis as a Named Rival Boss! (+2 bonus shards)', twistHint: 'Named Rival Boss wave with signature boss ability & HP bar!' },
  ];

  const RIVAL_TAUNTS = {
    nd_d_intern: {
      1: "Hope you like 999 unread tickets, rookie—my copy-paste flood is live!",
      2: "Still awake? I just pasted a turbo script from page two of the forum!",
      3: "Enough warmups! I'm crashing your lobby router myself—*CTRL+V!*"
    },
    nd_d_sysadmin: {
      1: "Free pizza in the breakroom, Sam! Just click this totally normal link!",
      2: "Nice duct tape—too bad my VIP admin badge just walked past your racks!",
      3: "Step aside, wrench-boy! I'm taking the whole datacenter on the company dime!"
    },
    nd_d_soc: {
      1: "Cute little monitors, darling—wait till my royal encryption dims every screen!",
      2: "Your radar is blinking red? That's just my glitter-trail rolling in!",
      3: "Bow to Her Royal Lockdown! Your SOC is about to become my velvet vault!"
    },
    nd_d_zerotrust: {
      1: "Three badges and a velvet rope? Good thing ghosts don't use the front door.",
      2: "Seal the lobby all you want—I'm already drifting through your side vents.",
      3: "Let's test that shiny shield against a real zero-day phantom!"
    },
    nd_a_kiddie: {
      1: "Hey! Stop spamming my help desk with forum scripts—I just poured this coffee!",
      2: "Forty red alerts?! Jokes on you, I'm mashing every patch button at once!",
      3: "Ticket closed, script blocked—I'm locking down your bedroom Wi-Fi myself!"
    },
    nd_a_phish: {
      1: "I spotted your fake pizza email a mile away, Phil—enjoy my decoy rack!",
      2: "Keep reeling, con-man! Every server you grabbed is bolted-down honeypot!",
      3: "Time to meet the Iron Wrench face-to-face—no refunds on this firewall!"
    },
    nd_a_ransom: {
      1: "Nice tiara, Queen—shame your malware lights up my neon radar like a flare!",
      2: "Spotlight's on you! Cranking Overdrive before you can encrypt a single byte!",
      3: "Target locked! Your royal lockdown ends right here on my console!"
    },
    nd_a_apt: {
      1: "No badge, no entry—and stealth mode doesn't count as a VIP pass!",
      2: "Heard you in the side vent! Sealing every bulkhead on this grid!",
      3: "End of the line, Phantom! Nothing slips past the Unbreakable Bouncer!"
    },
  };

  const BOSS_ABILS = {
    nd_a_kiddie: { name: 'Script Flood', mech: 'summon', shieldType: 'energy', sfx: '*CTRL+V!*' },
    nd_a_phish:  { name: 'Admin Spoof', mech: 'shield', shieldType: 'energy', sfx: '*YOINK!*' },
    nd_a_ransom: { name: 'Royal Lockdown', mech: 'finale', shieldType: 'fire', sfx: '*CLANK!*' },
    nd_a_apt:    { name: 'Phantom Blink', mech: 'shield', shieldType: 'energy', sfx: '*WHOOSH!*' },
    nd_d_intern: { name: 'Ticket Barrage', mech: 'summon', shieldType: 'energy', sfx: '*PING!*' },
    nd_d_sysadmin:{ name: 'Rack Fortress', mech: 'shield', shieldType: 'fire', sfx: '*CLANG!*' },
    nd_d_soc:    { name: 'Radar Lock', mech: 'shield', shieldType: 'energy', sfx: '*LOCK-ON!*' },
    nd_d_zerotrust:{ name: 'Vault Seal', mech: 'finale', shieldType: 'fire', sfx: '*DENIED!*' },
  };

  const STORY_LINES_A3 = {"nd_d_intern": {"1": {"p1": "Have you tried turning your evil plot off and back on again?", "p2": "Hope you like 999 unread tickets, rookie—my copy-paste flood is live!", "p3": "Every ticket you send, I close before lunch!", "ir": "Copy-paste all you want—I'm speed-running every ticket!", "ih": "Whoa—forty red alerts at once?! Time to mash every button!", "vic": "Bug squashed, ticket closed, and my coffee's still hot!"}, "2": {"p1": "Espresso number three. Bring on the next flood!", "p2": "Still awake? I just pasted a turbo script from page two of the forum!", "p3": "Turbo script? I'll close it in turbo time!", "ir": "Faster waves, faster pastes—can your keyboard keep up?", "ih": "Patch incoming—every button on this desk is mine!", "vic": "Round two closed, and the printer finally stopped jamming!"}, "3": {"p1": "Final ticket of the day: one Copy-Paste Menace.", "p2": "Enough warmups! I'm crashing your lobby router myself—CTRL+V!", "p3": "Showdown time—let's close this feud for good!", "ir": "Boss mode on! My mega-script is coming for your router!", "ih": "Overdrive ready—your copy-paste days are over!", "vic": "Final boss ticket closed—clocking out a hero!"}}, "nd_d_sysadmin": {"1": {"p1": "Touch one wire in my rack and you're meeting the wrench!", "p2": "Free pizza in the breakroom, Sam! Just click this totally normal link!", "p3": "Nobody phishes my servers and gets away clean!", "ir": "Free pizza, free admin rights—who's hungry?", "ih": "Ha! That shiny server you bit is pure bolted-down decoy!", "vic": "All green LEDs across the board—didn't even need a reboot."}, "2": {"p1": "Duct tape, spare parts, and a very patient wrench.", "p2": "Nice duct tape—too bad my VIP admin badge just walked past your racks!", "p3": "That badge is fake, Phil—and so is your pizza!", "ir": "My bait gets shinier every round, wrench-boy!", "ih": "Decoys armed—let him bite the bolted-down one!", "vic": "Bait taken, racks safe, and the tape still holds!"}, "3": {"p1": "Last aisle, last stand—Phil meets the Iron Wrench.", "p2": "Step aside, wrench-boy! I'm taking the whole datacenter on the company dime!", "p3": "Boss or bait, you're getting bolted down tonight!", "ir": "Time for my biggest catch—the whole server room!", "ih": "Wrench up! This datacenter stays mine!", "vic": "Phish caught, racks humming—reboot not required!"}}, "nd_d_soc": {"1": {"p1": "Visor hot, radar locked—let's see who's crashing the server!", "p2": "Cute little monitors, darling—wait till my royal encryption dims every screen!", "p3": "Your glitter-trail is already lighting up my radar!", "ir": "Dim my screens? I'll dim your crown first!", "ih": "Spotted the real signal behind the noise—cranking Overdrive!", "vic": "Zero threats left on radar and a brand-new high score!"}, "2": {"p1": "Six screens, one visor, and no blind spots tonight.", "p2": "Your radar is blinking red? That's just my glitter-trail rolling in!", "p3": "Glitter can't hide from a neon visor!", "ir": "Let's see your radar track a royal escape act!", "ih": "Threat hunt engaged—marking every encrypted byte!", "vic": "Trail tracked, screens bright, high score climbing!"}, "3": {"p1": "Final scan: Her Royal Lockdown, right in my sights.", "p2": "Bow to Her Royal Lockdown! Your SOC is about to become my velvet vault!", "p3": "No coronation today—your vault gets unlocked!", "ir": "Guards! Lock every screen in the war room!", "ih": "Lock-on complete—this kingdom falls on my console!", "vic": "Queen dethroned, radar clear—new high score!"}}, "nd_d_zerotrust": {"1": {"p1": "No badge, no entry—and being a ghost isn't a VIP pass!", "p2": "Three badges and a velvet rope? Good thing ghosts don't use the front door.", "p3": "Every door, vent, and packet gets checked twice!", "ir": "Shadows slip where bouncers never look.", "ih": "Movement in the side vent?! Locking down every bulkhead!", "vic": "Zero breaches, zero exceptions, and not a scratch on the shield."}, "2": {"p1": "Second shift at the rope—still checking every ID twice.", "p2": "Seal the lobby all you want—I'm already drifting through your side vents.", "p3": "Vents sealed, bulkheads locked—nowhere left to drift!", "ir": "Sealed vents? I wrote the book on side doors.", "ih": "Shield raised—no exceptions, not even for ghosts!", "vic": "Phantom turned away, shield shining, rope still velvet!"}, "3": {"p1": "Final check: the Ghost in the Code meets the Bouncer.", "p2": "Let's test that shiny shield against a real zero-day phantom!", "p3": "Test away—this shield has zero exceptions!", "ir": "One last slip through the cracks, bouncer!", "ih": "Denied! This vault stays sealed!", "vic": "Zero breaches, ghost gone, shield spotless!"}}, "nd_a_kiddie": {"1": {"p1": "Behold my 'original' mega-hack from page four of a forum!", "p2": "Hey! Stop spamming my help desk with forum scripts—I just poured this coffee!", "p3": "Your coffee break ends when my flood begins!", "ir": "Spam? I call it efficiency, rookie!", "ih": "Whoa, it actually compiled?! Hit paste again—flood the lane!", "vic": "Top of the leaderboard, and Mom didn't even unplug the router!"}, "2": {"p1": "Forum page five has an even bigger mega-hack!", "p2": "Forty red alerts?! Jokes on you, I'm mashing every patch button at once!", "p3": "Mash away—I've got forty more tabs open!", "ir": "Patch buttons can't out-click my paste key!", "ih": "Turbo paste engaged—flood every lane twice!", "vic": "Leaderboard updated, router still humming!"}, "3": {"p1": "Boss run: one Intern, one lobby router, zero mercy.", "p2": "Ticket closed, script blocked—I'm locking down your bedroom Wi-Fi myself!", "p3": "Lock my Wi-Fi? I'll paste my way right through!", "ir": "Close this ticket if you can, sidekick!", "ih": "Mega-paste finale—let's crash that lobby!", "vic": "Top score, Wi-Fi mine, and bedtime is cancelled!"}}, "nd_a_phish": {"1": {"p1": "Congrats, lucky winner—just click my shiny hook to claim it!", "p2": "I spotted your fake pizza email a mile away, Phil—enjoy my decoy rack!", "p3": "Decoys can't resist a golden hook!", "ir": "Spotted me? Then you've already taken the bait.", "ih": "Jackpot, an admin key! Whole crew's on the company dime!", "vic": "Pleasure doing business—don't forget to check your spam folder!"}, "2": {"p1": "New bait today: totally real prize vouchers!", "p2": "Keep reeling, con-man! Every server you grabbed is bolted-down honeypot!", "p3": "Honeypots still click when the prize looks sweet!", "ir": "Reel me in? I'm the one holding the line!", "ih": "VIP badge spoofed—walking right past the racks!", "vic": "Another catch logged—spam folder filling up nicely!"}, "3": {"p1": "Final cast: the Iron Wrench himself takes the hook.", "p2": "Time to meet the Iron Wrench face-to-face—no refunds on this firewall!", "p3": "No refunds, no problem—I'm taking the whole rack!", "ir": "Face-to-face? Perfect, my best bait is up close!", "ih": "Golden hook finale—reel in the datacenter!", "vic": "Biggest catch yet—check your spam folder, Sam!"}}, "nd_a_ransom": {"1": {"p1": "Bow to your Queen and pay the royal unlock fee before zero!", "p2": "Nice tiara, Queen—shame your malware lights up my neon radar like a flare!", "p3": "A flare? Darling, it's a royal spotlight!", "ir": "Radar or not, my coronation proceeds on schedule.", "ih": "Guards, raise the encryption armor—nobody ruins my coronation!", "vic": "Every file locked in gold—this kingdom is officially mine!"}, "2": {"p1": "Round two of the coronation—polish the padlocks!", "p2": "Spotlight's on you! Cranking Overdrive before you can encrypt a single byte!", "p3": "Overdrive? My armor was built for spotlights!", "ir": "Crank away—gold locks faster than radar blinks!", "ih": "Royal guard deployed—encrypt the war room!", "vic": "Second vault sealed, crown gleaming brighter!"}, "3": {"p1": "Final decree: the Neon Tracker kneels or pays.", "p2": "Target locked! Your royal lockdown ends right here on my console!", "p3": "Locked on? Then watch the Queen lock everything else!", "ir": "Your console is about to become my throne!", "ih": "Coronation finale—raise the golden armor!", "vic": "Kingdom secured, files in gold—long live the Queen!"}}, "nd_a_apt": {"1": {"p1": "Ignore the cold breeze—you'll only notice I was here tomorrow.", "p2": "No badge, no entry—and stealth mode doesn't count as a VIP pass!", "p3": "Badges are for people who use doors.", "ir": "Then enjoy the lobby—I'll take the vents.", "ih": "Front hall's sealed—slipping sideways through the shadows!", "vic": "In, out, and gone before the alarm light finished blinking."}, "2": {"p1": "The vents remember me. The logs do not.", "p2": "Heard you in the side vent! Sealing every bulkhead on this grid!", "p3": "Seal them—shadows don't need bulkheads.", "ir": "Heard me? Then you're already too late.", "ih": "Sideways again, through the quietest node.", "vic": "Grid crossed, no footprints, alarm still asleep."}, "3": {"p1": "Final drift: past the Bouncer, into the core.", "p2": "End of the line, Phantom! Nothing slips past the Unbreakable Bouncer!", "p3": "Every line ends somewhere—mine ends inside.", "ir": "Nothing slips past? Watch the shadows.", "ih": "Last shadow, last slip—core, here I come!", "vic": "In, out, gone—and the Bouncer never saw me leave."}}};
  const linesA3 = (id, st) => (STORY_LINES_A3[id] && STORY_LINES_A3[id][String(st)]) || null;
  function ensureArcsA3() {
    if (!P.storyArcs || typeof P.storyArcs !== 'object') P.storyArcs = {};
    return P.storyArcs;
  }
  function arcRecA3(heroId, stageIdx) {
    const a = ensureArcsA3()[heroId];
    return (a && a[stageIdx]) ? a[stageIdx] : { clears: 0, stars: 0 };
  }
  function stageUnlockedA3(heroId, stageIdx) {
    if (typeof window.__TD !== 'undefined' && window.__TD.charState) {
      const st = window.__TD.charState();
      if (!st.unlocks || !st.unlocks[heroId]) return false;
    }
    if (stageIdx <= 1) return true;
    return arcRecA3(heroId, stageIdx - 1).clears > 0;
  }
  function buildStageMissionA3(h, stageIdx) {
    const sl = h.signatureLevel;
    const def = STAGE_DEFS[stageIdx - 1] || STAGE_DEFS[0];
    const day = Math.min(12, sl.day + (stageIdx - 1));
    const waves = stageIdx === 1 ? sl.waves : Math.max(6, sl.waves);
    return Object.assign({}, sl, {
      id: 'sig_' + h.id + (stageIdx === 1 ? '' : '_s' + stageIdx),
      day,
      waves,
      boss: stageIdx === 3,
      storyStageA3: stageIdx,
      name: sl.name + ' · ' + def.tag + ': ' + def.name,
      blurb: stageIdx === 1 ? sl.blurb : def.blurb,
    });
  }

  // ---------- Canvas 2D Comic Helpers ----------
  function drawHalftoneA3(x, w, h, atk) {
    const g = x.createLinearGradient(0, 0, w, h);
    if (atk) { g.addColorStop(0, '#102B20'); g.addColorStop(1, '#071710'); }
    else { g.addColorStop(0, '#132852'); g.addColorStop(1, '#091328'); }
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    const step = 9;
    for (let py = 4, r = 0; py < h; py += step, r++) {
      for (let px = 4 + (r % 2 ? 4.5 : 0); px < w; px += step) {
        x.fillStyle = ((r + Math.round(px / step)) % 2)
          ? (atk ? 'rgba(163,230,53,0.13)' : 'rgba(56,189,248,0.13)')
          : (atk ? 'rgba(244,114,182,0.11)' : 'rgba(250,204,21,0.11)');
        x.beginPath(); x.arc(px, py, 1.5, 0, Math.PI * 2); x.fill();
      }
    }
    // watermark crest
    x.save(); x.globalAlpha = 0.22; x.font = '900 28px system-ui, sans-serif';
    x.fillStyle = atk ? '#A3E635' : '#38BDF8'; x.textAlign = 'right'; x.textBaseline = 'bottom';
    x.fillText(atk ? '#!' : '</>', w - 8, h - 4); x.restore();
  }

  function drawStarburstA3(x, cx, cy, R, text, bg) {
    x.save(); x.translate(cx, cy); x.rotate(-0.11);
    x.beginPath();
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2 - Math.PI / 2;
      const r2 = i % 2 ? R * 0.68 : R;
      const px = Math.cos(a) * r2 * 1.38, py = Math.sin(a) * r2 * 0.72;
      i ? x.lineTo(px, py) : x.moveTo(px, py);
    }
    x.closePath();
    x.fillStyle = INK; x.save(); x.translate(2, 3); x.fill(); x.restore();
    x.fillStyle = bg || '#FACC15'; x.fill();
    x.lineWidth = 2.2; x.strokeStyle = INK; x.stroke();
    x.fillStyle = INK; x.font = 'italic 900 ' + Math.max(10, Math.round(R * 0.44)) + 'px system-ui, sans-serif';
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(text, 0, 1);
    x.restore();
  }

  function drawCaptionA3(x, tx, ty, label, bg) {
    x.save(); x.translate(tx, ty); x.transform(1, 0, -0.14, 1, 0, 0);
    x.font = '900 10px system-ui, sans-serif';
    const tw = x.measureText(label).width + 14;
    x.fillStyle = INK; x.fillRect(2, 2, tw, 18);
    x.fillStyle = bg || '#FACC15'; x.fillRect(0, 0, tw, 18);
    x.strokeStyle = INK; x.lineWidth = 1.8; x.strokeRect(0, 0, tw, 18);
    x.fillStyle = INK; x.textAlign = 'left'; x.textBaseline = 'middle';
    x.fillText(label, 7, 9.5);
    x.restore();
  }

  function drawPortraitBoxA3(x, px, py, sz, hero, pose, locked) {
    x.save();
    x.fillStyle = INK; rr(x, px + 2, py + 3, sz, sz, 9); x.fill();
    rr(x, px, py, sz, sz, 9);
    x.fillStyle = hero.side === 'atk' ? '#0F2E22' : '#12264D'; x.fill();
    x.save(); x.translate(px, py); drawHero44(x, sz, hero, !!locked, false, pose || ''); x.restore();
    rr(x, px, py, sz, sz, 9); x.lineWidth = 2.5; x.strokeStyle = INK; x.stroke();
    x.strokeStyle = 'rgba(255,255,255,0.65)'; x.lineWidth = 1.5;
    x.beginPath(); x.moveTo(px + 6, py + 2); x.lineTo(px + sz * 0.6, py + 2); x.stroke();
    x.restore();
  }

  function drawHeroPropsA3(x, heroId, w, h) {
    x.save(); x.lineWidth = 2.2; x.strokeStyle = INK;
    const rx = w * 0.56, ry = h * 0.5;
    if (heroId === 'nd_d_intern') {
      // Server rack + espresso mug + sticky tickets
      x.fillStyle = '#1e293b'; rr(x, rx + 26, 18, 52, 86, 6); x.fill(); x.stroke();
      for (let i = 0; i < 4; i++) {
        x.fillStyle = '#0f172a'; x.fillRect(rx + 33, 27 + i * 18, 38, 11);
        x.fillStyle = i % 2 ? '#38bdf8' : '#4ade80'; x.beginPath(); x.arc(rx + 38, 32.5 + i * 18, 2.5, 0, 7); x.fill();
      }
      // Espresso mug
      x.fillStyle = '#f8fafc'; rr(x, rx - 22, 62, 32, 34, 6); x.fill(); x.stroke();
      x.beginPath(); x.arc(rx + 10, 78, 9, -1.3, 1.3); x.stroke();
      x.strokeStyle = '#fde047'; x.lineWidth = 2;
      for (let s = 0; s < 3; s++) { x.beginPath(); x.moveTo(rx - 14 + s * 8, 56); x.quadraticCurveTo(rx - 10 + s * 8, 46, rx - 14 + s * 8, 38); x.stroke(); }
      // Yellow ticket note
      x.strokeStyle = INK; x.fillStyle = '#facc15'; x.save(); x.translate(rx - 12, 24); x.rotate(-0.15); x.fillRect(0, 0, 24, 18); x.strokeRect(0, 0, 24, 18); x.restore();
    } else if (heroId === 'nd_d_sysadmin') {
      // Duct-tape roll + wrench + rack
      x.fillStyle = '#1e3a5f'; rr(x, rx + 32, 18, 48, 86, 6); x.fill(); x.stroke();
      x.fillStyle = '#94a3b8'; x.beginPath(); x.arc(rx - 6, 74, 22, 0, 7); x.fill(); x.stroke();
      x.fillStyle = '#0f172a'; x.beginPath(); x.arc(rx - 6, 74, 9, 0, 7); x.fill(); x.stroke();
      x.save(); x.translate(rx + 4, 48); x.rotate(-0.55); x.fillStyle = '#cbd5e1'; rr(x, -26, -6, 54, 12, 4); x.fill(); x.stroke();
      x.beginPath(); x.arc(-26, 0, 11, 0.6, 5.7); x.fill(); x.stroke(); x.restore();
    } else if (heroId === 'nd_d_soc') {
      // Triple glowing SOC monitors + radar sweep
      for (let i = 0; i < 3; i++) {
        const mx = rx - 24 + i * 38, my = i === 1 ? 22 : 34;
        x.fillStyle = '#0f172a'; rr(x, mx, my, 34, 28, 4); x.fill(); x.stroke();
        x.strokeStyle = i === 1 ? '#f472b6' : '#38bdf8'; x.lineWidth = 1.8;
        x.beginPath(); x.moveTo(mx + 4, my + 16); x.lineTo(mx + 12, my + 10); x.lineTo(mx + 20, my + 20); x.lineTo(mx + 30, my + 9); x.stroke();
        x.strokeStyle = INK; x.lineWidth = 2;
      }
      x.fillStyle = '#134e4a'; x.beginPath(); x.arc(rx + 30, 82, 24, 0, 7); x.fill(); x.stroke();
      x.strokeStyle = '#5eead4'; x.beginPath(); x.arc(rx + 30, 82, 14, 0, 7); x.stroke();
      x.beginPath(); x.moveTo(rx + 30, 82); x.lineTo(rx + 48, 70); x.stroke();
    } else if (heroId === 'nd_d_zerotrust') {
      // Golden padlock vault + laser beams
      x.strokeStyle = '#38bdf8'; x.lineWidth = 2;
      x.beginPath(); x.moveTo(rx - 30, 18); x.lineTo(rx + 90, 96); x.moveTo(rx + 90, 18); x.lineTo(rx - 30, 96); x.stroke();
      x.strokeStyle = INK; x.lineWidth = 2.4;
      x.beginPath(); x.arc(rx + 28, 48, 18, Math.PI, 0); x.lineWidth = 7; x.strokeStyle = '#eab308'; x.stroke();
      x.lineWidth = 2.2; x.strokeStyle = INK; x.fillStyle = '#facc15'; rr(x, rx + 4, 48, 48, 44, 8); x.fill(); x.stroke();
      x.fillStyle = INK; x.beginPath(); x.arc(rx + 28, 66, 6, 0, 7); x.fill(); x.fillRect(rx + 25, 68, 6, 12);
    } else if (heroId === 'nd_a_kiddie') {
      // Glowing hacker laptop + forum window
      x.fillStyle = '#052e16'; rr(x, rx - 14, 26, 76, 48, 6); x.fill(); x.stroke();
      x.fillStyle = '#4ade80'; x.font = 'bold 10px monospace'; x.fillText('CTRL+V >>', rx - 4, 46); x.fillText('FORUM PG.4', rx - 4, 62);
      x.fillStyle = '#334155'; x.beginPath(); x.moveTo(rx - 22, 74); x.lineTo(rx + 70, 74); x.lineTo(rx + 82, 92); x.lineTo(rx - 30, 92); x.closePath(); x.fill(); x.stroke();
    } else if (heroId === 'nd_a_phish') {
      // Golden fishing hook + envelope bait
      x.strokeStyle = '#fde047'; x.lineWidth = 2.2; x.beginPath(); x.moveTo(rx + 28, 8); x.lineTo(rx + 28, 52); x.stroke();
      x.strokeStyle = '#facc15'; x.lineWidth = 4; x.beginPath(); x.arc(rx + 18, 56, 12, 0, Math.PI * 1.15); x.stroke();
      x.strokeStyle = INK; x.lineWidth = 2.2; x.fillStyle = '#fef08a'; rr(x, rx - 18, 62, 50, 32, 4); x.fill(); x.stroke();
      x.beginPath(); x.moveTo(rx - 18, 64); x.lineTo(rx + 7, 80); x.lineTo(rx + 32, 64); x.stroke();
    } else if (heroId === 'nd_a_ransom') {
      // Encrypted crown terminal + locked files
      x.fillStyle = '#3b0764'; rr(x, rx - 10, 32, 72, 56, 8); x.fill(); x.stroke();
      x.fillStyle = '#facc15'; x.beginPath(); x.moveTo(rx + 6, 32); x.lineTo(rx + 12, 14); x.lineTo(rx + 26, 26); x.lineTo(rx + 40, 14); x.lineTo(rx + 46, 32); x.closePath(); x.fill(); x.stroke();
      x.fillStyle = '#f472b6'; rr(x, rx + 12, 50, 28, 24, 5); x.fill(); x.stroke();
      x.fillStyle = INK; x.beginPath(); x.arc(rx + 26, 61, 4, 0, 7); x.fill();
    } else {
      // APT Phantom shadowy grid nodes
      const pts = [[rx - 18, 30], [rx + 24, 22], [rx + 68, 38], [rx + 4, 78], [rx + 56, 82]];
      x.strokeStyle = '#c084fc'; x.lineWidth = 2;
      for (let i = 0; i < pts.length - 1; i++) { x.beginPath(); x.moveTo(pts[i][0], pts[i][1]); x.lineTo(pts[i + 1][0], pts[i + 1][1]); x.stroke(); }
      for (const [nx, ny] of pts) { x.fillStyle = '#a855f7'; x.beginPath(); x.arc(nx, ny, 7, 0, 7); x.fill(); x.strokeStyle = INK; x.stroke(); }
    }
    x.restore();
  }

  function drawStoryPanelA3(cv, h, rival, panelIdx, stageDef, locked) {
    const w = cv.width / DPR, hh = cv.height / DPR;
    const x = cv.getContext('2d'); x.setTransform(DPR, 0, 0, DPR, 0, 0);
    const atk = h.side === 'atk';
    drawHalftoneA3(x, w, hh, atk);

    if (panelIdx === 1) {
      drawHeroPropsA3(x, h.id, w, hh);
      drawPortraitBoxA3(x, 14, 28, 72, h, '', locked);
      drawCaptionA3(x, 12, 7, 'PANEL 1 · SETUP', atk ? '#A3E635' : '#FACC15');
    } else if (panelIdx === 2) {
      // Opposing faction slash + speed lines + rival crash-in + SFX starburst
      const rAtk = rival && rival.side === 'atk';
      x.save();
      x.fillStyle = rAtk ? 'rgba(163,230,53,0.22)' : 'rgba(56,189,248,0.22)';
      x.beginPath(); x.moveTo(w * 0.32, 0); x.lineTo(w, 0); x.lineTo(w, hh); x.lineTo(w * 0.16, hh); x.closePath(); x.fill();
      x.strokeStyle = rAtk ? '#A3E635' : '#38BDF8'; x.lineWidth = 2;
      for (let i = 0; i < 8; i++) {
        x.beginPath(); x.moveTo(w * 0.18 + i * 16, 12 + (i % 3) * 28); x.lineTo(w * 0.58 + i * 10, 26 + (i % 3) * 24); x.stroke();
      }
      x.restore();
      if (rival) drawPortraitBoxA3(x, w - 88, 26, 72, rival, '', false);
      const sfxTxt = (rival && rival.story && rival.story.sfx) || (h.story && h.story.sfx) || '*BOOM!*';
      drawStarburstA3(x, w * 0.36, hh * 0.58, 36, sfxTxt, rAtk ? '#F472B6' : '#FACC15');
      drawCaptionA3(x, 12, 7, 'PANEL 2 · RIVAL CRASH-IN', rAtk ? '#F472B6' : '#38BDF8');
    } else {
      // Panel 3: Split-panel VS showdown
      x.save();
      x.fillStyle = atk ? '#132852' : '#102B20';
      x.beginPath(); x.moveTo(w * 0.54, 0); x.lineTo(w, 0); x.lineTo(w, hh); x.lineTo(w * 0.44, hh); x.closePath(); x.fill();
      x.strokeStyle = INK; x.lineWidth = 4;
      x.beginPath(); x.moveTo(w * 0.54, 0); x.lineTo(w * 0.44, hh); x.stroke();
      x.restore();
      drawPortraitBoxA3(x, 16, 28, 68, h, 'win', locked);
      if (rival) drawPortraitBoxA3(x, w - 84, 28, 68, rival, '', false);
      drawStarburstA3(x, w * 0.5, hh * 0.54, 26, 'VS', '#FACC15');
      drawCaptionA3(x, 12, 7, 'PANEL 3 · ' + stageDef.tag.toUpperCase(), '#FACC15');
    }
    // Outer ink frame
    x.strokeStyle = INK; x.lineWidth = 3; x.strokeRect(1.5, 1.5, w - 3, hh - 3);
  }

  function drawInterruptCanvasA3(cv, h, rival, bossSoon) {
    const w = cv.width / DPR, hh = cv.height / DPR;
    const x = cv.getContext('2d'); x.setTransform(DPR, 0, 0, DPR, 0, 0);
    drawHalftoneA3(x, w, hh, rival.side === 'atk');
    x.save();
    x.fillStyle = h.side === 'atk' ? '#102B20' : '#132852';
    x.beginPath(); x.moveTo(w * 0.52, 0); x.lineTo(w, 0); x.lineTo(w, hh); x.lineTo(w * 0.44, hh); x.closePath(); x.fill();
    x.strokeStyle = INK; x.lineWidth = 4; x.beginPath(); x.moveTo(w * 0.52, 0); x.lineTo(w * 0.44, hh); x.stroke();
    x.restore();
    drawPortraitBoxA3(x, 14, 30, 74, rival, '', false);
    drawPortraitBoxA3(x, w - 88, 30, 74, h, 'win', false);
    const sfxTxt = bossSoon ? '*BOSS!*' : ((rival.story && rival.story.sfx) || '*TWIST!*');
    drawStarburstA3(x, w * 0.5, hh * 0.56, 30, sfxTxt, '#F472B6');
    drawCaptionA3(x, 10, 6, bossSoon ? 'FINAL WAVE · RIVAL BOSS' : 'RIVAL INTERRUPT!', '#FACC15');
    x.strokeStyle = INK; x.lineWidth = 3; x.strokeRect(1.5, 1.5, w - 3, hh - 3);
  }

  function drawVictoryCanvasA3(cv, h, rival) {
    const w = cv.width / DPR, hh = cv.height / DPR;
    const x = cv.getContext('2d'); x.setTransform(DPR, 0, 0, DPR, 0, 0);
    drawHalftoneA3(x, w, hh, h.side === 'atk');
    // Golden victory sunburst rays behind hero
    x.save(); x.translate(82, hh * 0.52);
    for (let i = 0; i < 12; i++) {
      x.rotate(Math.PI / 6);
      x.fillStyle = i % 2 ? 'rgba(250,204,21,0.25)' : 'rgba(255,255,255,0.08)';
      x.beginPath(); x.moveTo(0, 0); x.lineTo(-10, -120); x.lineTo(10, -120); x.closePath(); x.fill();
    }
    x.restore();
    drawPortraitBoxA3(x, 22, 26, 82, h, 'win', false);
    if (rival) {
      x.save(); x.globalAlpha = 0.78;
      x.translate(w - 58, hh - 52); x.rotate(0.18);
      drawPortraitBoxA3(x, -26, -26, 52, rival, '', true);
      // Dizzy stars
      x.fillStyle = '#FACC15'; x.font = 'bold 14px system-ui'; x.fillText('★  ★', -18, -30);
      x.restore();
    }
    const winSfx = h.side === 'atk' ? '*PWNED!*' : ((h.story && h.story.sfx) || '*DENIED!*');
    drawStarburstA3(x, w * 0.54, 46, 32, winSfx, '#FACC15');
    drawCaptionA3(x, 12, 6, 'STAGE VICTORY!', '#5dff9b');
    x.strokeStyle = INK; x.lineWidth = 3; x.strokeRect(1.5, 1.5, w - 3, hh - 3);
  }

  // ---------- Arc Selector Modal ----------
  let arcHeroA3 = null, pendingHeroA3 = null, pendingStageA3 = 1, fromArcA3 = false, panelStepA3 = 1;

  function openStoryArcA3(heroId) {
    const h = HERO_BY_ID[heroId];
    if (!h || !h.story || !h.signatureLevel) return;
    arcHeroA3 = heroId;
    const rival = HERO_BY_ID[h.story.rivalryId];
    const heroUnlocked = stageUnlockedA3(heroId, 1);
    const UNLOCK_TXT_A3 = { nd_d_sysadmin: 'Earn 2 stars (any mode)', nd_a_phish: 'Earn 4 stars (any mode)', nd_d_soc: 'Earn 6 stars (any mode)', nd_a_ransom: 'Earn 10 stars (any mode)', nd_d_zerotrust: 'Earn 16 stars (any mode)', nd_a_apt: 'Earn 22 stars (any mode)' };
    const lockTxt = !heroUnlocked ? (UNLOCK_TXT_A3[heroId] || 'Earn more stars in either mode') : '';
    const rows = STAGE_DEFS.map((st) => {
      const rec = arcRecA3(heroId, st.idx);
      const un = stageUnlockedA3(heroId, st.idx);
      const starsStr = rec.stars ? '\u2605'.repeat(rec.stars) + '\u2606'.repeat(3 - rec.stars) : '';
      return '<div class="arcStageRowA3' + (un ? '' : ' locked') + '" data-stage="' + st.idx + '">' +
        '<div class="grow">' +
          '<div class="arcStTitle">' + esc(st.tag + ': ' + st.name) + (st.idx === 3 ? ' <span class="bossTagA3">BOSS</span>' : '') + '</div>' +
          '<div class="muted" style="font-size:11.5px">' + esc(st.idx === 1 ? h.signatureLevel.blurb : st.blurb) + '</div>' +
          (rec.clears > 0 ? '<div class="arcStarsA3">' + starsStr + ' · Cleared</div>' : (!un ? '<div class="muted" style="font-size:11px">\u{1F512} ' + (heroUnlocked ? 'Clear Stage ' + (st.idx - 1) + ' to unlock' : 'Unlock ' + esc(h.name) + ' first') + '</div>' : '')) +
        '</div>' +
        (un ? '<button class="pri arcPlayBtnA3" data-arc-stage="' + st.idx + '">' + (rec.clears > 0 ? 'Replay' : '\u25B6 Play') + '</button>'
            : '<button disabled style="opacity:.55">\u{1F512}</button>') +
      '</div>';
    }).join('');

    openModal(
      '<div id="storyArcCard" class="comicArcA3 ' + (h.side === 'atk' ? 'hack' : 'prog') + '" data-hero-id="' + h.id + '">' +
        '<button class="ghost" data-arc-back="1" style="align-self:flex-start;margin:-4px 0 4px -8px">\u2190 Back</button>' +
        '<div class="arcHeadA3">' +
          '<canvas width="' + 56 * DPR + '" height="' + 56 * DPR + '" data-hero="' + h.id + '"' + (heroUnlocked ? '' : ' data-locked="1"') + '></canvas>' +
          '<div class="grow">' +
            '<div class="arcIssueA3">' + esc(h.signatureLevel.name) + '</div>' +
            '<div style="font-weight:900;font-size:16px">' + esc(h.name) + '</div>' +
            '<div class="monikerC ' + (h.side === 'atk' ? 'hack' : 'prog') + '">' + esc(h.story.moniker || '') + '</div>' + (rival ? '<div class="arcVsA3">VS ' + esc(rival.name) + '</div>' : '') +
          '</div>' +
        '</div>' +
        (!heroUnlocked ? '<div class="lockNoteA2">\u{1F512} Locked · ' + esc(lockTxt) + '</div>' : '') +
        '<div class="arcListA3">' + rows + '</div>' +
      '</div>',
      () => { closeModal(); }
    );
    modalCard.dataset.storyArcA3 = heroId;
    paintHeroCanvases(modalCard);
    ensureNavGuard454();
  }

  // ---------- 3-Panel Illustrated Canvas 2D Storyboard ----------
  function renderStoryboardStepA3() {
    const wrap = document.getElementById('storyboardPanelsA3');
    if (!wrap) return;
    wrap.querySelectorAll('.sbPanelA3').forEach((el) => {
      const idx = +el.dataset.panel;
      el.hidden = idx > panelStepA3;
    });
    const nextBtn = modalCard.querySelector('[data-intro-next="1"]');
    if (nextBtn) {
      if (panelStepA3 >= 3) { nextBtn.hidden = true; }
      else { nextBtn.hidden = false; nextBtn.textContent = 'Next Panel (' + panelStepA3 + '/3) \u2192'; }
    }
    const skipBtn = modalCard.querySelector('[data-intro-skip="1"]');
    if (skipBtn) skipBtn.hidden = panelStepA3 >= 3;
  }

  function showStoryboardA3(h, stageIdx, openedFromArc) {
    if (!h || !h.story || !h.signatureLevel) return;
    stageIdx = Math.max(1, Math.min(3, stageIdx || 1));
    pendingHeroA3 = h.id;
    pendingStageA3 = stageIdx;
    fromArcA3 = !!openedFromArc;
    panelStepA3 = 1;
    const rival = HERO_BY_ID[h.story.rivalryId];
    const stDef = STAGE_DEFS[stageIdx - 1];
    const locked = !stageUnlockedA3(h.id, stageIdx);
    const L3 = linesA3(h.id, stageIdx);
    const taunt = L3 ? L3.p2 : ((RIVAL_TAUNTS[h.id] && RIVAL_TAUNTS[h.id][stageIdx]) || "Think you can stop me?");
    const p1Line = L3 ? L3.p1 : h.story.quips.intro;
    const p3Line = L3 ? L3.p3 : h.story.quips.twist;

    openModal(
      '<div id="storyIntroCard" class="comicPanel comicIntro sbWrapA3' + (h.side === 'atk' ? ' hack' : '') + '" data-hero-id="' + h.id + '" data-stage="' + stageIdx + '">' +
        '<div class="sbTopBarA3">' +
          '<button class="ghost introBackA2" data-intro-back="1">\u2190 Back</button>' +
          '<span class="badge acc">' + esc(h.signatureLevel.name.split(':')[0] + ' · ' + stDef.tag) + '</span>' +
          '<button class="ghost" data-intro-skip="1">Skip \u23ED</button>' +
        '</div>' +
        '<div id="storyboardPanelsA3" class="sbPanelsA3">' +
          '<div class="sbPanelA3 p1" data-panel="1">' +
            '<canvas class="sbCanvasA3" data-sb="1" width="' + Math.round(332 * DPR) + '" height="' + Math.round(118 * DPR) + '"></canvas>' +
            '<div class="comicBubble bubbleC">' + esc(p1Line) + '</div>' +
          '</div>' +
          '<div class="sbPanelA3 p2" data-panel="2" hidden>' +
            '<canvas class="sbCanvasA3" data-sb="2" width="' + Math.round(332 * DPR) + '" height="' + Math.round(118 * DPR) + '"></canvas>' +
            '<div class="comicBubble bubbleC rivalBubA3"><b>' + esc(rival ? rival.name : 'Rival') + ':</b> ' + esc(taunt) + '</div>' +
          '</div>' +
          '<div class="sbPanelA3 p3" data-panel="3" hidden>' +
            '<canvas class="sbCanvasA3" data-sb="3" width="' + Math.round(332 * DPR) + '" height="' + Math.round(118 * DPR) + '"></canvas>' +
            '<div class="comicBubble bubbleC"><b>' + esc(h.name) + ':</b> ' + esc(p3Line) + '</div>' +
            '<div class="twistPrevA3">\u26A1 ' + esc(stDef.twistHint) + '</div>' +
          '</div>' +
        '</div>' +
        (locked ? '<div class="lockNoteA2">\u{1F512} Locked · ' + (stageIdx > 1 ? 'Clear Stage ' + (stageIdx - 1) + ' first' : 'Earn more stars in either mode') + '</div>' : '') +
        '<div class="btns" style="width:100%">' +
          '<button data-intro-next="1" style="flex:1">Next Panel (1/3) \u2192</button>' +
          (locked ? '<button disabled style="flex:1;opacity:.6">\u{1F512} Locked</button>'
                  : '<button class="pri" style="flex:1" data-intro-play="1">\u25B6 Play Stage</button>') +
        '</div>' +
      '</div>',
      () => { pendingHeroA3 = null; closeModal(); }
    );
    modalCard.dataset.storyIntroA3 = '1';
    modalCard.querySelectorAll('canvas[data-sb]').forEach((cv) => {
      drawStoryPanelA3(cv, h, rival, +cv.dataset.sb, stDef, locked);
    });
    renderStoryboardStepA3();
    ensureNavGuard454();
  }

  function launchStoryStageA3(heroId, stageIdx) {
    const h = HERO_BY_ID[heroId];
    if (!h || !h.signatureLevel) return;
    if (!stageUnlockedA3(heroId, stageIdx)) return;
    const m = buildStageMissionA3(h, stageIdx);
    const rival = HERO_BY_ID[h.story.rivalryId];
    clearStoryTwist500();
    startMission(m, null, h.side);
    if (G) {
      G.storyHero = h;
      G.hero = h;
      G.heroId = h.id;
      G.storyRival = rival || null;
      G.storyStage = stageIdx;
      G.storyTwistShown = false;
      G.storyInterruptShownA3 = false;
      G.storyBossInterruptShown = false;
      G.rivalInterruptA3 = false;
      G.lastTwistAppliedA3 = null;
      // Stage 2 & 3 escalation tweaks
      if (stageIdx === 2) {
        if (G.atk) G.coins += 25;
        else G.coins += 20;
      } else if (stageIdx === 3) {
        if (G.atk) G.coins += 45;
        else G.coins += 35;
      }
      bakeBg();
      updateHud(true);
    }
  }

  // Override showStoryIntro500 and startSignatureLevel500
  showStoryIntro500 = function (h, previewOnly) { showStoryboardA3(h, 1, false); };
  startSignatureLevel500 = function (heroId, stageIdx) {
    const h = HERO_BY_ID[heroId];
    if (!h || !h.signatureLevel) return;
    showStoryboardA3(h, stageIdx || 1, false);
  };

  // Capture clicks on Home .storyCard -> open Arc Selector; plus Arc Selector & Storyboard controls
  document.addEventListener('click', (ev) => {
    const sc = ev.target.closest('.storyCard[data-a="playstory"]');
    if (sc && !screenEl.hidden) {
      ev.preventDefault(); ev.stopImmediatePropagation();
      openStoryArcA3(sc.dataset.id);
      return;
    }
    if (modalEl.hidden) return;
    if (modalCard.dataset.storyArcA3) {
      const bk = ev.target.closest('[data-arc-back]');
      if (bk) { ev.preventDefault(); ev.stopPropagation(); delete modalCard.dataset.storyArcA3; closeModal(); return; }
      const st = ev.target.closest('[data-arc-stage]');
      if (st) {
        ev.preventDefault(); ev.stopPropagation();
        const hid = modalCard.dataset.storyArcA3, idx = +st.dataset.arcStage;
        delete modalCard.dataset.storyArcA3;
        showStoryboardA3(HERO_BY_ID[hid], idx, true);
        return;
      }
    }
    if (modalCard.dataset.storyIntroA3) {
      const bk = ev.target.closest('[data-intro-back]');
      if (bk) {
        ev.preventDefault(); ev.stopPropagation();
        const hid = pendingHeroA3, backToArc = fromArcA3;
        pendingHeroA3 = null; delete modalCard.dataset.storyIntroA3; closeModal();
        if (backToArc && hid) openStoryArcA3(hid);
        return;
      }
      const nx = ev.target.closest('[data-intro-next]');
      if (nx) {
        ev.preventDefault(); ev.stopPropagation();
        if (panelStepA3 < 3) { panelStepA3++; renderStoryboardStepA3(); }
        return;
      }
      const sk = ev.target.closest('[data-intro-skip]');
      if (sk) {
        ev.preventDefault(); ev.stopPropagation();
        panelStepA3 = 3; renderStoryboardStepA3();
        return;
      }
      const pl = ev.target.closest('[data-intro-play]');
      if (pl) {
        ev.preventDefault(); ev.stopPropagation();
        const hid = pendingHeroA3, st = pendingStageA3;
        pendingHeroA3 = null; delete modalCard.dataset.storyIntroA3; closeModal();
        if (hid) launchStoryStageA3(hid, st);
        return;
      }
      const cv = ev.target.closest('.sbCanvasA3');
      if (cv && panelStepA3 < 3) {
        ev.preventDefault(); ev.stopPropagation();
        panelStepA3++; renderStoryboardStepA3();
        return;
      }
    }
    if (modalCard.dataset.rivalInterruptA3) {
      const go = ev.target.closest('[data-interrupt-go]');
      if (go) {
        ev.preventDefault(); ev.stopPropagation();
        resumeFromRivalInterruptA3();
        return;
      }
    }
    if (modalCard.dataset.victoryFinaleA3) {
      const nx = ev.target.closest('[data-finale-next]');
      if (nx) {
        ev.preventDefault(); ev.stopPropagation();
        const hid = nx.dataset.hero, st = +nx.dataset.stage;
        delete modalCard.dataset.victoryFinaleA3;
        quitToMenu();
        showStoryboardA3(HERO_BY_ID[hid], st, true);
        return;
      }
      const rp = ev.target.closest('[data-finale-replay]');
      if (rp) {
        ev.preventDefault(); ev.stopPropagation();
        const hid = rp.dataset.hero, st = +rp.dataset.stage;
        delete modalCard.dataset.victoryFinaleA3;
        closeModal();
        launchStoryStageA3(hid, st);
        return;
      }
      const mn = ev.target.closest('[data-finale-menu]');
      if (mn) {
        ev.preventDefault(); ev.stopPropagation();
        delete modalCard.dataset.victoryFinaleA3;
        closeModal();
        quitToMenu();
        return;
      }
    }
  }, true);

  // Also intercept "Play Story Level" inside Character Sheet -> open Arc Selector
  const _detailA3 = showHeroDetail;
  showHeroDetail = function (id) {
    _detailA3(id);
    if (modalEl.hidden) return;
    const btn = modalCard.querySelector('[data-v="story"]');
    if (btn && !btn.disabled) {
      btn.textContent = '\u{1F4D6} Story Arc (3 Stages)';
      btn.addEventListener('click', (ev) => {
        ev.preventDefault(); ev.stopImmediatePropagation();
        closeModal();
        openStoryArcA3(id);
      }, true);
    }
  };

  // ---------- Named Rival Boss (Stage 3) ----------
  const _bossDefA3 = bossDef;
  bossDef = function () {
    if (G && G.storyStage === 3 && G.storyRival) {
      const rv = G.storyRival;
      const ab = BOSS_ABILS[rv.id] || { name: 'Rival Surge', mech: 'shield', shieldType: 'energy', sfx: '*BOOM!*' };
      return {
        name: rv.name + ' · ' + (rv.story && rv.story.moniker ? rv.story.moniker : 'Rival Boss'),
        rivalHero: rv,
        mech: ab.mech,
        shieldType: ab.shieldType,
        immune: '',
        immuneLabel: 'RIVAL BOSS · ' + ab.name.toUpperCase(),
        tele: ab.name,
        cadence: 10,
      };
    }
    return _bossDefA3();
  };

  const _spawnBossA3 = spawnBoss;
  spawnBoss = function () {
    const e = _spawnBossA3();
    if (e && G && G.storyStage === 3 && G.storyRival) {
      e.rivalHero = G.storyRival;
      e.rivalName = G.storyRival.name;
      e.rivalMoniker = (G.storyRival.story && G.storyRival.story.moniker) || 'Rival Boss';
      toast('RIVAL BOSS: ' + e.rivalName + '!', '#ff5d7a');
    }
    return e;
  };

  function spawnAttackerRivalBossA3() {
    if (!G || !G.atk || !G.storyRival || (G.boss && G.boss.active)) return null;
    const rv = G.storyRival;
    const [bc, br] = G.path.baseKey.split(',').map(Number);
    const fake = {
      active: true, boss: true, elite: true, type: 'boss',
      x: bc + 0.5, y: br + 0.5, r: 0.62, dist: G.path.len,
      hp: G.baseHp, maxHp: G.baseMax, phase: 1,
      bossShield: Math.round(G.baseMax * 0.2), bossShieldMax: Math.round(G.baseMax * 0.2),
      cadence: 10, tele: 0, teleT: 0, enraged: false,
      rivalHero: rv, rivalName: rv.name, rivalMoniker: (rv.story && rv.story.moniker) || 'Rival Boss',
      atkFortress: true,
    };
    G.boss = fake;
    toast('RIVAL BOSS: ' + rv.name + ' guards the core!', '#ff5d7a');
    return fake;
  }

  // Keep attacker fortress boss HP synced with baseHp and draw Rival Boss portrait & crown on boss bar
  const _updateA3 = update;
  update = function (dt) {
    const r = _updateA3(dt);
    if (G && G.boss && G.boss.atkFortress) {
      G.boss.hp = Math.max(0, G.baseHp);
      G.boss.maxHp = Math.max(1, G.baseMax);
      if (G.boss.hp <= 0) G.boss.active = false;
    }
    return r;
  };

  const _renderA3 = render;
  render = function () {
    _renderA3();
    if (!G || !G.boss || !G.boss.active || !G.boss.rivalHero) return;
    const b = G.boss, rv = b.rivalHero, T = tile;
    // Draw Rival mini portrait + crown badge on the boss unit on the board
    ctx.save();
    const bx = b.x * T, by = b.y * T, sz = Math.max(28, Math.round(T * 0.85));
    ctx.translate(bx - sz / 2, by - sz / 2);
    rr(ctx, -2, -2, sz + 4, sz + 4, 8); ctx.fillStyle = '#FACC15'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = INK; ctx.stroke();
    drawHero44(ctx, sz, rv, false, false, '');
    ctx.font = 'bold 14px system-ui'; ctx.textAlign = 'center'; ctx.fillText('\u{1F451}', sz / 2, -4);
    ctx.restore();
  };

  // ---------- Live Mid-Mission Rival Interrupt Panel ----------
  function showRivalInterruptA3(bossSoon) {
    if (!G || !G.storyHero || !G.storyRival) return;
    const h = G.storyHero, rv = G.storyRival, st = G.storyStage || 1;
    G.paused = true;
    G.rivalInterruptA3 = true;
    clearStoryTwist500();
    const LI = linesA3(h.id, st);
    const taunt = LI ? LI.ir : ((RIVAL_TAUNTS[h.id] && RIVAL_TAUNTS[h.id][st]) || "Surprise! Didn't expect me here!");
    const reply = LI ? LI.ih : ((h.story && h.story.quips.twist) || "Bring it on!");
    const twistDesc = G.atk
      ? (bossSoon ? 'Rival Boss enters! Defender reinforces turrets · Attacker gains +35 Energy & +50% Surge charge!'
                  : 'Defender deploys an emergency turret · Attacker triggers Zero-Day Window (+35 Energy & +50% Surge)!')
      : (bossSoon ? 'Named Rival Boss incoming! Hero triggers Emergency Patch (+40 Coins & +50% Overdrive)!'
                  : 'Rival deploys 3 shielded speed-boosted units · Hero triggers Emergency Patch (+40 Coins & +50% Overdrive)!');

    openModal(
      '<div id="rivalInterruptCard" class="comicInterruptA3" data-hero-id="' + h.id + '" data-rival-id="' + rv.id + '">' +
        '<canvas id="rivalInterruptCv" width="' + Math.round(332 * DPR) + '" height="' + Math.round(136 * DPR) + '"></canvas>' +
        '<div class="bubbleC rivalBubA3"><b>' + esc(rv.name) + ':</b> ' + esc(taunt) + '</div>' +
        '<div class="bubbleC"><b>' + esc(h.name) + ':</b> ' + esc(reply) + '</div>' +
        '<div class="twistBadgeA3"><b>GAMEPLAY TWIST:</b> ' + esc(twistDesc) + '</div>' +
        '<div class="btns" style="width:100%"><button class="pri" style="width:100%" data-interrupt-go="1">\u25B6 Continue</button></div>' +
      '</div>',
      () => { resumeFromRivalInterruptA3(); }
    );
    modalCard.dataset.rivalInterruptA3 = '1';
    const cv = document.getElementById('rivalInterruptCv');
    if (cv) drawInterruptCanvasA3(cv, h, rv, !!bossSoon);
    ensureNavGuard454();
  }

  function resumeFromRivalInterruptA3() {
    delete modalCard.dataset.rivalInterruptA3;
    closeModal();
    if (!G) return;
    G.rivalInterruptA3 = false;
    G.paused = false;
    // Apply real gameplay twist!
    if (G.atk) {
      // Defender reinforces an existing tower or adds one; Attacker gets +35 energy & +50% charge
      const boosted = G.towers.filter((t) => !t.destroyed);
      if (boosted.length) {
        const t = boosted[0];
        t.maxHp = Math.round((t.maxHp || 100) * 1.25);
        t.hp = t.maxHp;
        ring(t.x, t.y, 1.2, '#38bdf8');
      }
      G.coins += 35;
      addCharge(CHARGE_CAP * 0.5);
      floatText(4.5, 5.5, '+35 Energy · +50% Surge!', '#a3e635');
      G.lastTwistAppliedA3 = { side: 'atk', coinsDelta: 35, chargeDelta: CHARGE_CAP * 0.5 };
    } else {
      // Rival spawns 3 speed-boosted shielded units; Hero gets +40 coins & +50% overdrive charge
      let spawned = 0;
      for (let i = 0; i < 3; i++) {
        const e = spawnEnemy(i === 2 ? 'fast' : 'basic', false, 0.25 + i * 0.35);
        if (e) { e.speed *= 1.3; e.shield = Math.max(e.shield || 0, 35); spawned++; }
      }
      G.coins += 40;
      addCharge(CHARGE_CAP * 0.5);
      floatText(4.5, 5.5, '+40c · +50% OD!', '#5dff9b');
      G.lastTwistAppliedA3 = { side: 'def', spawned, coinsDelta: 40, chargeDelta: CHARGE_CAP * 0.5 };
    }
    updateHud(true);
  }

  // Hook startWave for Stage 2 escalation, Stage 3 Rival Boss, and Mid-Mission Rival Interrupt
  const _startWaveA3 = startWave;
  startWave = function () {
    const r = _startWaveA3();
    if (!G || !G.storyHero) return r;
    const wNum = G.wave + 1;
    // Stage 2 escalation: faster spawn cadence + extra elite
    if (G.storyStage === 2 && !G.atk && G.spawnQ && G.spawnQ.length) {
      G.spawnQ.forEach((s) => { s.t *= 0.86; });
      if (wNum >= 3) G.spawnQ.push({ t: 3.5, type: 'heavy', elite: true });
    }
    // Stage 3 final wave: Named Rival Boss!
    if (G.storyStage === 3 && wNum === G.waveN) {
      if (G.atk) {
        spawnAttackerRivalBossA3();
      } else {
        if (!G.spawnQ.some((s) => s.boss)) G.spawnQ.push({ t: 1.8, boss: true });
      }
      if (!G.storyBossInterruptShown) {
        G.storyBossInterruptShown = true;
        showRivalInterruptA3(true);
        return r;
      }
    }
    // Mid-wave Rival Interrupt
    if (!G.storyInterruptShownA3 && wNum >= Math.ceil(G.waveN / 2)) {
      G.storyInterruptShownA3 = true;
      showRivalInterruptA3(false);
    }
    return r;
  };

  // ---------- Playable Victory Comic Finale Panel ----------
  const _endMissionA3 = endMission;
  endMission = function (won) {
    const sh = G && G.storyHero;
    const st = (G && G.storyStage) || 1;
    const rv = G && G.storyRival;
    let bossBonusShards = 0;
    if (sh && won) {
      const arcs = ensureArcsA3();
      arcs[sh.id] = arcs[sh.id] || {};
      const rec = arcs[sh.id][st] || (arcs[sh.id][st] = { clears: 0, stars: 0 });
      const earnedStars = G.atk
        ? ((G.wave + 1) <= Math.ceil(G.waveN * 0.6) ? 3 : (G.wave + 1) <= Math.ceil(G.waveN * 0.85) ? 2 : 1)
        : (G.livesLost === 0 ? 3 : G.livesLost <= 3 ? 2 : 1);
      rec.clears = (rec.clears || 0) + 1;
      rec.stars = Math.max(rec.stars || 0, earnedStars);
      if (st === 3 && !rec.bossShardPaid) {
        rec.bossShardPaid = true;
        bossBonusShards = 2;
        P.heroShardsA2 = (P.heroShardsA2 || 0) + 2;
      }
      P.storyCleared = P.storyCleared || {};
      P.storyCleared[sh.id] = true;
      saveNow();
    }
    if (sh && won && sh.story && G) {
      G.victoryFinalePendingA3 = { sh, st, rv, bossBonusShards };
    }
    const r = _endMissionA3(won);
    return r;
  };
  const _showResultsA3 = showResults;
  showResults = function () {
    const r = _showResultsA3();
    if (G && G.victoryFinalePendingA3 && R && R.won) {
      const { sh, st, rv, bossBonusShards } = G.victoryFinalePendingA3;
      const earnedStars = R.stars || 1;
      const totalShardsGain = 3 + (bossBonusShards || 0);
      const starsHtml = '\u2605'.repeat(earnedStars) + '\u2606'.repeat(3 - earnedStars);
      const stDef = STAGE_DEFS[st - 1] || STAGE_DEFS[0];
      openModal(
        '<div id="victoryFinaleCard" class="comicFinaleA3" data-hero-id="' + sh.id + '" data-stage="' + st + '">' +
          '<canvas id="victoryFinaleCv" width="' + Math.round(332 * DPR) + '" height="' + Math.round(132 * DPR) + '"></canvas>' +
          '<div class="finaleHeadA3"><b>' + esc(sh.name) + '</b> · ' + esc(stDef.tag + ': ' + stDef.name) + '</div>' +
          '<div class="bubbleC">' + esc((linesA3(sh.id, st) || {}).vic || sh.story.quips.victory) + '</div>' +
          '<div class="finaleRewardsA3">' +
            '<span class="finalePillA3 gold">' + starsHtml + '</span>' +
            '<span class="finalePillA3">\u{1F48E} +' + totalShardsGain + ' shards' + (bossBonusShards ? ' (incl. +2 Boss!)' : '') + '</span>' +
          '</div>' +
          '<div class="btns" style="width:100%">' +
            (st < 3 ? '<button class="pri" style="flex:1" data-finale-next="1" data-hero="' + sh.id + '" data-stage="' + (st + 1) + '">\u25B6 Next Stage</button>' : '') +
            '<button style="flex:1" data-finale-replay="1" data-hero="' + sh.id + '" data-stage="' + st + '">\u21BB Replay</button>' +
            '<button style="flex:1" data-finale-menu="1">\u2190 Back to Menu</button>' +
          '</div>' +
        '</div>',
        () => { closeModal(); quitToMenu(); }
      );
      modalCard.dataset.victoryFinaleA3 = '1';
      const cv = document.getElementById('victoryFinaleCv');
      if (cv) drawVictoryCanvasA3(cv, sh, rv);
    }
    return r;
  };

  // Expose alpha.3 test & inspection helpers on __TD
  Object.assign(window.__TD, {
    openStoryArc: (id) => openStoryArcA3(id),
    storyArcs: () => JSON.parse(JSON.stringify(ensureArcsA3())),
    launchStoryStage: (id, st) => launchStoryStageA3(id, st || 1),
    triggerRivalInterrupt: (bossSoon) => showRivalInterruptA3(!!bossSoon),
    spawnRivalBoss: () => (G && G.atk ? spawnAttackerRivalBossA3() : spawnBoss()),
    askStudyQ: (title, note, cb) => askQuestion({ title: title || 'Study Challenge', note: note || '', tags: [] }, cb),
  openDailyPuzzle: () => { try { showScreen('puzzle'); } catch (e) {} },
    winMissionA3: () => { if (G) endMission(true); },
  });

})();


// ============================================================ v5.0.0-alpha.7: live Twisted Rules (2D Classic)
function applyTwistA7(snap) {
  if (!G) return;
  const t = window.__TD && window.__TD.twist && window.__TD.twist.active;
  G.twistA7 = (!snap && t && (t.mode === '2d' || t.mode === 'atk')) ? t.id : null;
  G.twistNameA7 = G.twistA7 ? t.name : null;
  if (G.twistA7 === 'firewall') { G.lives = Math.max(1, Math.round(G.lives * 0.75)); G.startLives = G.lives; }
  let pill = document.getElementById('twistPillClassicA7');
  if (G.twistA7) {
    if (!pill) { pill = document.createElement('div'); pill.id = 'twistPillClassicA7'; pill.className = 'twistPillA7 clA7'; document.body.appendChild(pill); }
    pill.textContent = '\u{1F300} TWISTED: ' + G.twistNameA7;
    const hud = document.getElementById('hud');
    const hr = hud ? hud.getBoundingClientRect() : null;
    pill.style.cssText = 'position:fixed;z-index:40;pointer-events:none;margin:0;padding:2px 8px;border-radius:999px;font-size:10px;font-weight:900;background:linear-gradient(180deg,#f97316,#c2410c);color:#fff7ed;border:1px solid #fed7aa;white-space:nowrap;left:50%;transform:translateX(-50%);top:' + Math.round(((document.getElementById('banner') && document.getElementById('banner').getBoundingClientRect().height ? document.getElementById('banner').getBoundingClientRect().bottom : (hr ? hr.bottom : 48))) + 6) + 'px';
    pill.hidden = false;
    const placeA7 = () => { const bn = document.getElementById('banner'); if (bn && !bn.hidden && bn.getBoundingClientRect().height) pill.style.top = Math.round(bn.getBoundingClientRect().bottom + 6) + 'px'; };
    requestAnimationFrame(placeA7); setTimeout(placeA7, 120);
  } else if (pill) pill.hidden = true;
}
function finishTwistA7(won) {
  if (!G || !G.twistA7) return;
  const id = G.twistA7; G.twistA7 = null;
  const pill = document.getElementById('twistPillClassicA7'); if (pill) pill.hidden = true;
  if (won && (id === 'shard' || id === 'flood' || id === 'firewall')) { const b = id === 'firewall' ? 6 : 4; P.heroShardsA2 = (P.heroShardsA2 || 0) + b; }
  const tw = window.__TD && window.__TD.twist;
  if (!tw) return;
  if (won && tw.complete) tw.complete(); else if (tw.clear) tw.clear();
}


// ============================================================ v5.0.0-beta.3: D&D classes, stats, save slots & Beta hooks
// All behaviour lives in dnd_beta3.js (window.__DND). Every hook is a no-op until a save slot has a character.
(function beta3Hooks() {
  const D = () => window.__DND;
  const call = (fn, dflt, a, b, c) => { const d = D(); if (!d || typeof d[fn] !== 'function') return dflt; try { const v = d[fn](a, b, c); return v === undefined ? dflt : v; } catch (e) { return dflt; } };

  // Early-return guard for Beta Auto-Win Questions: never pulls a question, never opens the modal, never touches study data.
  const _askB3 = askQuestion;
  askQuestion = function (opts, cb) {
    const d = D();
    if (d && typeof d.betaAutoWinActive === 'function' && d.betaAutoWinActive()) { d.resolveAutoWin(opts || {}, cb); return; }
    const r = _askB3(opts, cb);
    try { if (d && d.onQuestionShown) d.onQuestionShown(opts || {}); } catch (e) {}
    return r;
  };
  const _finishQB3 = finishQ;
  finishQ = function () { const ok = QA ? QA.correct : null; const r = _finishQB3(); try { const d = D(); if (d && d.onQuestionDone && ok !== null) d.onQuestionDone(!!ok); } catch (e) {} return r; };

  // Stat multipliers
  const _dmgB3 = dmgMul; dmgMul = () => _dmgB3() * call('dmgMult', 1);
  const _rateB3 = rateMul; rateMul = () => _rateB3() * call('rateMult', 1);
  const _rangeB3 = rangeMul; rangeMul = () => _rangeB3() * call('rangeMult', 1);
  const _costB3 = costOf; costOf = (type, i) => { const c = _costB3(type, i); return i > 0 ? Math.max(1, Math.round(c * call('upgradeCostMult', 1))) : c; };
  const _branchB3 = branchCost; branchCost = (t) => Math.max(1, Math.round(_branchB3(t) * call('upgradeCostMult', 1)));

  // Per-tower class bonuses (Firewall Brute chokepoint / direct damage, SysAdmin mesh fire rate)
  const _updTB3 = updTower;
  updTower = function (t, dt) { const m = call('towerRate', 1, t); if (m === 1) return _updTB3(t, dt); return _updTB3(t, dt * m); };
  const _slowB3 = applySlow;
  applySlow = function (e, t) { const before = e.slowT || 0; const r = _slowB3(e, t); try { const m = call('radiusMult', 1); if (m !== 1 && e.slowT > before) e.slowT = before + (e.slowT - before) * m; } catch (x) {} return r; };
  const _updNB3 = updNewDef;
  updNewDef = function (t, dt) {
    const m = call('towerRate', 1, t); const rm = call('radiusMult', 1);
    const u = V4_UNITS[t && t.type];
    let oldR = null;
    if (u && u.radius && rm !== 1 && t.type !== 'mine') { oldR = u.radius; u.radius = oldR.map((x) => x * rm); }
    try { return m === 1 ? _updNB3(t, dt) : _updNB3(t, dt * m); } finally { if (oldR) u.radius = oldR; }
  };
  const _fireB3 = fire;
  fire = function (t, e, dmg) {
    const r = _fireB3(t, e, dmg * call('towerDmg', 1, t));
    try { const m = call('radiusMult', 1); if (m !== 1) for (const sh of shots) if (sh.active && sh.src === t && sh.k === 1) sh.radius *= m; } catch (x) {}
    return r;
  };
  const _hurtB3 = hurt;
  hurt = function (e, dmg, pierce, dtype) {
    const src = dmgCredit2d;
    if (src && src !== 'tank') dmg *= call('creditDmg', 1, src);
    dmg *= call('hurtMult', 1, e, pierce);
    return _hurtB3(e, dmg, pierce, dtype);
  };
  // Firewall Brute: +10% shield/armor shred (armored targets take +10%)
  // (handled inside hurtMult)

  const _sellB3 = sellTower;
  sellTower = function (t) {
    const before = G ? G.coins : 0; const inv = t ? t.invested : 0;
    const r = _sellB3(t);
    try { const d = D(); if (d && G && t && G.coins > before && !G.towers.includes(t)) { const base = Math.floor(inv * 0.7); const want = Math.floor(inv * d.sellRefund()); const diff = want - base; if (diff) { G.coins += diff; } } } catch (e) {}
    return r;
  };
  const _killB3 = kill;
  kill = function (e) { const before = G ? G.coins : 0; const r = _killB3(e); try { const m = call('goldMult', 1); if (G && !G.atk && m !== 1 && G.coins > before) G.coins += Math.round((G.coins - before) * (m - 1)); } catch (x) {} return r; };

  const _gainB3 = gainXp;
  gainXp = function (n) { const m = call('xpMult', 1); return _gainB3(m !== 1 && n > 0 ? Math.round(n * m) : n); };

  const _startB3 = startMission;
  startMission = function (m, snap, side) {
    const r = _startB3(m, snap, side);
    try { const d = D(); if (d && d.onMissionStart && G) d.onMissionStart(!!snap); } catch (e) {}
    return r;
  };
  const _waveB3 = waveCleared;
  waveCleared = function () {
    const w0 = G ? G.wave : 0; const lives0 = G ? G.lives : 0;
    const r = _waveB3();
    try { const d = D(); if (d && d.onWaveCleared && G) d.onWaveCleared(w0); } catch (e) {}
    return r;
  };
  const _breachB3 = breach;
  breach = function (e) {
    const d = D();
    const god = !!(d && d.godOn && d.godOn() && G && !G.atk);
    const lives0 = G ? G.lives : 0;
    const r = _breachB3(e);
    try {
      if (d && d.onBreach && G && !G.atk) d.onBreach(e);
      if (god && G && G.lives < lives0) { G.lives = lives0; if (G.state === 'down') G.state = 'wave'; }
    } catch (x) {}
    return r;
  };
  // Active abilities: cooldown + power (INT) and class perks
  const _fireSuperB3 = fireSuper;
  fireSuper = function (k, x, y) {
    const d = D();
    const ch0 = G ? G.superCharges : 0;
    let pm = 1, free = false;
    try { if (d && d.abilityCast) { const a = d.abilityCast(k); if (a) { pm = a.power || 1; free = !!a.free; } } } catch (e) {}
    const sv = { o: SUPER.orbital.dmg, a: SUPER.air.dmg, e: SUPER.emp.stun };
    SUPER.orbital.dmg = sv.o * pm; SUPER.air.dmg = sv.a * pm; SUPER.emp.stun = sv.e * pm;
    let r;
    try { r = _fireSuperB3(k, x, y); } finally { SUPER.orbital.dmg = sv.o; SUPER.air.dmg = sv.a; SUPER.emp.stun = sv.e; }
    try {
      if (G && G.supers && d && d.cooldownMult) G.supers[k] = G.supers[k] * d.cooldownMult();
      if (free && G && G.superCharges < ch0) G.superCharges = ch0;
    } catch (e) {}
    return r;
  };

  // Server Board tutorial XP is account XP, independent of any Classic mission or Classic test run.
  window.__TD.tacticsQuestionPool = function () {
    let out = QUESTIONS.slice();
    try { if (typeof aslOn457 === 'function' && aslOn457()) out = out.concat(ASL_QS457); } catch (e) {}
    try { if (typeof activePackQs459 === 'function') out = out.concat(activePackQs459()); } catch (e) {}
    return out;
  };
  window.__TD.recordTacticsAnswer = function (q, correct) {
    if (!q || !P) return;
    const now = Date.now();
    const s = P.srs[q.id] || (P.srs[q.id] = { box: 0, due: 0, right: 0, wrong: 0, mastered: false, seen: 0 });
    s.seen++;
    if (correct) {
      s.right++;
      if (s.box >= 4) { s.mastered = true; s.due = now + MASTER_DAYS * DAY_MS; }
      else { s.box++; s.due = now + SRS_DAYS[s.box - 1] * DAY_MS; }
    } else { s.wrong++; s.box = 1; s.mastered = false; s.due = now + SRS_DAYS[0] * DAY_MS; }
    if (!isOptionalPackQ459(q)) {
      P.stats.answered++; if (correct) P.stats.correct++;
      const be = P.stats.byExam[q.exam] || (P.stats.byExam[q.exam] = { a: 0, c: 0 });
      be.a++; if (correct) be.c++;
    }
    saveNow();
  };
  window.__TD.grantPreXp = function (n) {
    if (!P || !(n > 0)) return false;
    const m = call('xpMult', 1);
    const amount = m !== 1 ? Math.round(n * m) : n;
    P.xp = (Number.isFinite(P.xp) ? P.xp : 0) + amount;
    P.totalXp = (Number.isFinite(P.totalXp) ? P.totalXp : 0) + amount;
    let up = false;
    while (P.xp >= xpNeed(P.level || 1)) { P.xp -= xpNeed(P.level || 1); P.level = (P.level || 1) + 1; P.pendingPicks = (P.pendingPicks || 0) + 1; up = true; }
    saveNow();
    try { const d = D(); if (d && d.persistPreXp) d.persistPreXp(); } catch (e) { console.error(e); }
    try { if (up) { toast('LEVEL ' + P.level + '!', '#5dff9b'); vib(40); sfx('level'); } updateHud(true); } catch (e) { console.error(e); }
    return true;
  };
  const _saveB3 = saveNow;
  saveNow = function () { try { const d = D(); if (d && d.beforeSave) d.beforeSave(); } catch (e) {} const w = _saveB3(); try { const d = D(); if (d && d.afterSave) d.afterSave(); } catch (e) {} return w; };

  Object.assign(window.__TD, {
    replaceProfile: (o) => { const n = migrateProfile(JSON.parse(JSON.stringify(o || {}))); for (const k of Object.keys(P)) delete P[k]; Object.assign(P, n); return P; },
    freshProfile: () => migrateProfile(newProfile()),
    showScreenB3: (s) => showScreen(s),
    upgradeCostMultB3: () => call('upgradeCostMult', 1),
  });
})();

// ============================================================ v5.0.0-beta.5 (local): Fork-Bomb Swarm Engine for 2D Defender
// Zombie Daemon (producer) -> Packet Mirror (adjacency multiplier) -> Core Dump Cannon (on-death payoff).
// Self-contained: wraps existing hooks, adds 3 tower types, leaves classic towers/levels/saves untouched.
(function synergy2d() {
  const SYN = ['daemon', 'mirror', 'coredump'];
  const isSyn = (k) => SYN.includes(k);
  const SYN_UNITS = {
    daemon:   { cost: [60, 55, 100],  range: [2.2, 2.5, 2.8], spawn: [3.4, 2.8, 2.3], count: [1, 2, 2], chip: [4, 6, 9] },
    mirror:   { cost: [75, 70, 130],  range: [2.0, 2.2, 2.4], cloneCd: [2.2, 1.8, 1.5], shotMul: [0.6, 0.75, 0.9] },
    coredump: { cost: [90, 85, 150],  range: [2.6, 2.9, 3.2], dmg: [7, 11, 16], rate: [0.8, 0.9, 1.0], shock: [16, 24, 34], shockR: [4.5, 5.0, 5.5] },
  };
  const SYN_SKIN = {
    daemon:   { name: 'Zombie Daemon', short: 'Daemon', color: '#a3ff5c', info: 'Spawns decoy packets that march back up the path, chip and briefly slow intruders, then expire.' },
    mirror:   { name: 'Packet Mirror', short: 'Mirror', color: '#c084fc', info: 'Links to adjacent towers: clones an extra decoy per adjacent Daemon spawn, and mirrors adjacent tower shots on a cooldown.' },
    coredump: { name: 'Core Dump Cannon', short: 'CoreDump', color: '#ff7a3d', info: 'Modest baseline shot, plus a piercing shockwave bolt at the lead intruder whenever an allied decoy dies or expires.' },
  };
  for (const th of THEMES) { th.units = th.units || {}; for (const k of SYN) if (!th.units[k]) th.units[k] = SYN_SKIN[k]; }
  const DECOY_CAP = 40, OVERFLOW_CAP = 25, OVERFLOW_DMG = 0.08, DECOY_TTL = 4.5, DECOY_SPEED = 1.25;
  const SHOCK_PER_FRAME = 6, MIRROR_SHOT_CAP = 12;

  function synClass() {
    try { const D = window.__DND; const SL = D && typeof D.slots === 'function' ? D.slots() : null; if (!SL || !Array.isArray(SL.slots)) return null; const s = SL.slots[SL.activeSlot]; return s && typeof s.classId === 'string' ? s.classId : null; } catch (e) { return null; }
  }
  const alive = (t) => t && !(t.dead > 0) && !t.destroyed;
  function adjacent(m, o) {
    const dc = Math.abs(m.c - o.c), dr = Math.abs(m.r - o.r);
    if (dc + dr === 0) return false;
    if (synClass() === 'sysadmin') return dc <= 1 && dr <= 1;       // SysAdmin: 8-neighbor links
    return dc + dr === 1;                                          // default: orthogonal only
  }
  function mirrorsNextTo(t) { return G.towers.filter((m) => m.type === 'mirror' && alive(m) && adjacent(m, t)); }
  function mirrorCd(m) {
    let cd = SYN_UNITS.mirror.cloneCd[m.tier];
    const c = synClass();
    if (c === 'netmage') cd *= 0.8;
    if (c === 'sysadmin') cd /= 1.15;
    return cd;
  }
  function synInit(g) {
    if (!g) return;
    g.decoys = []; g.overflowStacks = 0; g.overflowFrac = 0; g.synShots = []; g.synBeams = [];
    g.synStats = { spawned: 0, cloned: 0, decoyDeaths: 0, triggers: 0, shockShots: 0, mirrorShots: 0, overflowEvents: 0, peakDecoys: 0 };
    g.synFrame = 0;
  }

  // ---------- costs / placement ----------
  const _costSyn = costOf;
  costOf = function (type, i) { if (isSyn(type)) return Math.round(SYN_UNITS[type].cost[i] * (1 - 0.03 * pr('bulk'))); return _costSyn(type, i); };
  const _canPlaceSyn = canPlace;
  canPlace = function (type, c, r) {
    if (!isSyn(type) || !G) return _canPlaceSyn(type, c, r);
    if (G.atk) return 'Defender only';
    const k = tileKind(c, r);
    if (G.occ.has(c + ',' + r)) return 'occupied';
    if (k === 'path') return SYN_SKIN[type].name + ' goes beside the path';
    if (k !== 'open') return 'Can\u2019t build there';
    return '';
  };
  const _placeSyn = placeTower;
  placeTower = function (type, c, r, free, from) {
    const t = _placeSyn(type, c, r, free, from);
    if (t && isSyn(type)) { t.cd = type === 'daemon' ? 1.2 : 0; t.synMcd = 0; t.shockQ = 0; t.shockFrame = -1; t.shockN = 0; t.links = 0; }
    return t;
  };

  // ---------- decoys ----------
  function nearestPathDist(x, y) {
    const { pts, cum } = G.path; let best = 0, bd = Infinity;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      const vx = b.x - a.x, vy = b.y - a.y, L2 = vx * vx + vy * vy || 1;
      const u = Math.max(0, Math.min(1, ((x - a.x) * vx + (y - a.y) * vy) / L2));
      const px = a.x + vx * u, py = a.y + vy * u, d = Math.hypot(px - x, py - y);
      if (d < bd) { bd = d; best = cum[i] + Math.hypot(px - a.x, py - a.y); }
    }
    return { dist: best, gap: bd };
  }
  function addOverflow() {
    G.synStats.overflowEvents++;
    if (G.overflowStacks < OVERFLOW_CAP) { G.overflowStacks++; if (G.overflowStacks === 1 || G.overflowStacks % 5 === 0) floatText(COLS / 2, 1.2, 'OVERFLOW x' + G.overflowStacks, '#ff7a3d'); }
  }
  // returns true if a decoy entity was created
  function spawnDecoy(dist, chip, src, clone) {
    if (G.decoys.length >= DECOY_CAP) { addOverflow(); return false; }
    const d = { dist: Math.max(0.05, Math.min(G.path.len - 0.05, dist)), ttl: DECOY_TTL, chip, src, clone: !!clone, wob: Math.random() * 6.28, x: 0, y: 0, dead: false };
    pathPos(d.dist, d); G.decoys.push(d);
    G.synStats.spawned++; if (clone) G.synStats.cloned++;
    G.synStats.peakDecoys = Math.max(G.synStats.peakDecoys, G.decoys.length);
    ring(d.x, d.y, 0.35, clone ? '#c084fc' : '#a3ff5c');
    return true;
  }
  function daemonSpawn(t) {
    const u = SYN_UNITS.daemon, np = nearestPathDist(t.x, t.y);
    const n = u.count[t.tier];
    for (let i = 0; i < n; i++) spawnDecoy(np.dist + (i - (n - 1) / 2) * 0.3, u.chip[t.tier], t, false);
    // each adjacent Packet Mirror clones one extra decoy (stacking across mirrors)
    const ms = mirrorsNextTo(t);
    ms.forEach((m, j) => { spawnDecoy(np.dist + 0.45 + j * 0.25, u.chip[t.tier], t, true); m.flash = 0.18; m.synPulse = 0.35; });
    t.flash = 0.15; burst(t.x, t.y, '#a3ff5c', 4, 1.6);
  }
  function decoyDie(d, hitEnemy) {
    if (d.dead) return; d.dead = true;
    G.synStats.decoyDeaths++;
    burst(d.x, d.y, hitEnemy ? '#eaffb0' : '#7fbf5a', hitEnemy ? 6 : 3, 1.8);
    // On-death trigger: every Core Dump Cannon queues a shockwave
    for (const t of G.towers) if (t.type === 'coredump' && alive(t)) { t.shockQ = Math.min(24, (t.shockQ || 0) + 1); G.synStats.triggers++; }
  }
  function updateDecoys(dt) {
    if (!G.decoys.length) return;
    for (const d of G.decoys) {
      if (d.dead) continue;
      d.ttl -= dt;
      d.dist -= DECOY_SPEED * dt;
      pathPos(Math.max(0, d.dist), d);
      if (d.ttl <= 0 || d.dist <= 0.05) { decoyDie(d, false); continue; }
      for (let i = 0; i < enemies.length; i++) {
        const e = enemies[i]; if (!e.active || e.y < -0.2) continue;
        if (Math.abs(e.dist - d.dist) > 0.36) continue;
        dmgCredit2d = 'daemon'; hurt(e, d.chip * dmgMul(), false, 'kinetic'); dmgCredit2d = null;
        if (e.active && !e.slowImmune) { const res = (e.boss || e.elite) ? 0.5 : 1; e.slowP = Math.max(e.slowP || 0, 0.25 * res); e.slowT = Math.max(e.slowT || 0, 0.7); }
        decoyDie(d, true);
        break;
      }
    }
    G.decoys = G.decoys.filter((d) => !d.dead);
  }

  // ---------- shots (custom list, never touches the shared shot pool) ----------
  function synShot(t, e, dmg, kind, pierce) {
    if (!e || !e.active) return false;
    if (G.synShots.length > 80) G.synShots.shift();
    G.synShots.push({ x: t.x, y: t.y, target: e, tuid: e.uid, tx: e.x, ty: e.y, dmg, kind, pierce: !!pierce, src: t, speed: kind === 'shock' ? 16 : 13 });
    t.angle = Math.atan2(e.y - t.y, e.x - t.x); t.flash = 0.1;
    return true;
  }
  function updateSynShots(dt) {
    for (let i = G.synShots.length - 1; i >= 0; i--) {
      const s = G.synShots[i];
      const ok = s.target && s.target.active && s.target.uid === s.tuid;
      if (ok) { s.tx = s.target.x; s.ty = s.target.y; }
      const dx = s.tx - s.x, dy = s.ty - s.y, d = Math.hypot(dx, dy), stp = s.speed * dt;
      if (!ok && d > 0.2) { G.synShots.splice(i, 1); continue; }
      if (d <= stp + 0.12) {
        G.synShots.splice(i, 1);
        if (ok) {
          dmgCredit2d = s.src ? s.src.type : null; hurt(s.target, s.dmg, s.pierce, s.kind === 'shock' ? 'blast' : 'kinetic'); dmgCredit2d = null;
          if (s.kind === 'shock') { ring(s.tx, s.ty, 0.7, '#ffb35c'); sparks(s.tx, s.ty, '#ff7a3d', 6); } else sparks(s.tx, s.ty, s.kind === 'mirror' ? '#c084fc' : '#ff7a3d', 3);
        }
      } else { s.x += dx / d * stp; s.y += dy / d * stp; }
    }
    for (let i = G.synBeams.length - 1; i >= 0; i--) { G.synBeams[i].life -= dt; if (G.synBeams[i].life <= 0) G.synBeams.splice(i, 1); }
  }

  // ---------- Packet Mirror: mirrored bonus shots ----------
  let mirrorGuard = false, mirrorFrame = -1, mirrorFrameN = 0;
  function onTowerFired(t, e, dmg) {
    if (mirrorGuard || !G || G.atk || !t || !isSyn(t.type) && !t.type) return;
    if (t.type === 'mirror') return;
    for (const m of mirrorsNextTo(t)) {
      if (m.synMcd > 0) continue;
      if (mirrorFrame !== G.synFrame) { mirrorFrame = G.synFrame; mirrorFrameN = 0; }
      if (mirrorFrameN >= MIRROR_SHOT_CAP) break;
      let tgt = e && e.active ? e : pickTarget(m, SYN_UNITS.mirror.range[m.tier] * rangeMul() + 1.5);
      if (!tgt) continue;
      const base = dmg > 0 ? dmg : 6;
      mirrorGuard = true;
      try { synShot(m, tgt, base * SYN_UNITS.mirror.shotMul[m.tier] * dmgMul(), 'mirror', false); } finally { mirrorGuard = false; }
      mirrorFrameN++; G.synStats.mirrorShots++;
      m.synMcd = mirrorCd(m); m.synPulse = 0.3;
    }
  }
  const _fireSyn = fire;
  fire = function (t, e, dmg) { const r = _fireSyn(t, e, dmg); try { onTowerFired(t, e, dmg); } catch (x) {} return r; };

  // ---------- tower updates ----------
  const _updTowerSyn = updTower;
  updTower = function (t, dt) {
    if (!isSyn(t.type)) return _updTowerSyn(t, dt);
    if (t.pop > 0) t.pop -= dt; if (t.flash > 0) t.flash -= dt;
    if (G.atk) return;
    if (t.locked > 0) { t.locked -= dt; return; }
    if (t.type === 'daemon') {
      if (G.state !== 'wave') return;   // daemons idle between waves (no decoy churn / overflow farming in gaps)
      t.cd -= dt * rateMul();
      if (t.cd <= 0) { t.cd = SYN_UNITS.daemon.spawn[t.tier]; daemonSpawn(t); }
    } else if (t.type === 'coredump') {
      t.cd -= dt * rateMul() * (serverLinked2d(t) ? 1.15 : 1);
      if (t.cd <= 0) {
        const u = SYN_UNITS.coredump, e = pickTarget(t, u.range[t.tier] * rangeMul());
        if (!e) { t.cd = 0; return; }
        t.cd = 1 / u.rate[t.tier];
        const dmg = u.dmg[t.tier] * dmgMul();
        if (synShot(t, e, dmg, 'base', false)) onTowerFired(t, e, dmg);
      }
    }
  };
  const _updNewSyn = updNewDef;
  updNewDef = function (t, dt) {
    const f0 = t.flash || 0;
    const r = _updNewSyn(t, dt);
    try { if (t && t.type === 'tesla' && t.flash > f0 && !G.atk) onTowerFired(t, null, V4_UNITS.tesla.dmg[t.tier]); } catch (x) {}
    return r;
  };

  function shockTarget(t) {
    const R = SYN_UNITS.coredump.shockR[t.tier] * rangeMul(), R2 = R * R;
    let lead = null, near = null, nd = Infinity;
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i]; if (!e.active || e.y < -0.2) continue;
      if (!lead || e.dist > lead.dist) lead = e;
      const dx = e.x - t.x, dy = e.y - t.y, d2 = dx * dx + dy * dy;
      if (d2 <= R2 && d2 < nd) { nd = d2; near = e; }
    }
    if (lead && (lead.x - t.x) ** 2 + (lead.y - t.y) ** 2 <= R2) return lead;
    return near;
  }
  function shockDmg(t) {
    let d = SYN_UNITS.coredump.shock[t.tier] * dmgMul();
    d *= 1 + OVERFLOW_DMG * Math.min(OVERFLOW_CAP, G.overflowStacks || 0);
    if (synClass() === 'firewall_brute') d *= 1.25;
    return d;
  }
  function processShocks() {
    for (const t of G.towers) {
      if (t.type !== 'coredump' || !(t.shockQ > 0) || !alive(t)) continue;
      if (t.shockFrame !== G.synFrame) { t.shockFrame = G.synFrame; t.shockN = 0; }
      while (t.shockQ > 0 && t.shockN < SHOCK_PER_FRAME) {
        const e = shockTarget(t);
        if (!e) { t.shockQ = 0; break; }       // nothing to hit: drop stale triggers instead of hoarding
        t.shockQ--; t.shockN++;
        const dmg = shockDmg(t);
        synShot(t, e, dmg, 'shock', true);
        if (G.synBeams.length < 30) G.synBeams.push({ x1: t.x, y1: t.y, x2: e.x, y2: e.y, life: 0.22, max: 0.22 });
        G.synStats.shockShots++;
        onTowerFired(t, e, dmg);
      }
    }
  }

  const _updateV4Syn = updateV4;
  updateV4 = function (dt) {
    const r = _updateV4Syn(dt);
    if (!G || G.atk) return r;
    if (!Array.isArray(G.decoys)) synInit(G);
    G.synFrame++;
    for (const t of G.towers) { if (t.type === 'mirror') { if (t.synMcd > 0) t.synMcd -= dt; if (t.synPulse > 0) t.synPulse -= dt; } }
    if (G.state === 'wave' || G.state === 'gap' || G.state === 'pre') updateDecoys(dt);
    processShocks();
    updateSynShots(dt);
    // overflow stacks decay slowly between waves (1 stack per 3 s)
    if (G.overflowStacks > 0 && G.state !== 'wave') { G.overflowFrac = (G.overflowFrac || 0) + dt / 3; while (G.overflowFrac >= 1 && G.overflowStacks > 0) { G.overflowFrac -= 1; G.overflowStacks--; } }
    return r;
  };

  const _startSyn = startMission;
  startMission = function (m, snap, side) { const r = _startSyn(m, snap, side); synInit(G); return r; };
  const _waveSyn = waveCleared;
  waveCleared = function () {
    // decoys don't carry across waves; clear quietly (no shockwave spam on an empty board)
    if (G && !G.atk && Array.isArray(G.decoys)) { G.decoys = []; G.synShots = []; G.synBeams = []; for (const t of G.towers) if (t.type === 'coredump') t.shockQ = 0; }
    return _waveSyn();
  };

  // ---------- drawing ----------
  const _drawTowerSyn = drawTower;
  drawTower = function (x, s, type, tier, skin) {
    if (!isSyn(type)) return _drawTowerSyn(x, s, type, tier, skin);
    const u = SYN_SKIN[type], c = s / 2;
    rr(x, s * 0.08, s * 0.08, s * 0.84, s * 0.84, s * 0.2);
    x.fillStyle = '#17224d'; x.fill();
    x.lineWidth = 1.5 + tier * 0.7; x.strokeStyle = u.color; x.globalAlpha = 0.5 + 0.25 * tier; x.stroke(); x.globalAlpha = 1;
    x.fillStyle = u.color; x.strokeStyle = u.color;
    if (type === 'daemon') {           // little zombie head with antenna
      rr(x, c - s * 0.2, c - s * 0.16, s * 0.4, s * 0.36, s * 0.08); x.fill();
      x.strokeStyle = u.color; x.lineWidth = 1.5; x.beginPath(); x.moveTo(c, c - s * 0.16); x.lineTo(c, c - s * 0.3); x.stroke();
      x.beginPath(); x.arc(c, c - s * 0.32, s * 0.035, 0, 7); x.fill();
      x.fillStyle = '#0d1f05'; x.fillRect(c - s * 0.12, c - s * 0.07, s * 0.08, s * 0.08); x.fillRect(c + s * 0.04, c - s * 0.07, s * 0.08, s * 0.08);
      x.fillRect(c - s * 0.1, c + s * 0.09, s * 0.2, s * 0.035);
    } else if (type === 'mirror') {    // diamond mirror with reflection line
      x.save(); x.translate(c, c); x.rotate(Math.PI / 4); x.globalAlpha = 0.35; x.fillRect(-s * 0.2, -s * 0.2, s * 0.4, s * 0.4); x.globalAlpha = 1; x.lineWidth = 2; x.strokeRect(-s * 0.2, -s * 0.2, s * 0.4, s * 0.4); x.restore();
      x.strokeStyle = '#67e8f9'; x.lineWidth = 2; x.beginPath(); x.moveTo(c - s * 0.1, c + s * 0.1); x.lineTo(c + s * 0.1, c - s * 0.1); x.stroke();
    } else {                           // cannon barrel + dump core
      x.fillRect(c - s * 0.06, c - s * 0.32, s * 0.12, s * 0.3);
      x.beginPath(); x.arc(c, c + s * 0.05, s * 0.2, 0, 7); x.fill();
      x.fillStyle = '#3a1406'; x.beginPath(); x.arc(c, c + s * 0.05, s * 0.09, 0, 7); x.fill();
    }
    x.fillStyle = '#fff';
    for (let i = 0; i <= tier; i++) { x.beginPath(); x.arc(c + (i - tier / 2) * s * 0.13, s * 0.83, s * 0.04, 0, 7); x.fill(); }
  };

  function drawSynergy(T) {
    if (!G || G.atk || !Array.isArray(G.decoys)) return;
    ctx.save();
    // mirror links
    ctx.lineCap = 'round';
    for (const m of G.towers) {
      if (m.type !== 'mirror' || !alive(m)) continue;
      for (const o of G.towers) {
        if (o === m || !alive(o) || !adjacent(m, o)) continue;
        const pulse = m.synPulse > 0 ? 0.95 : 0.6;
        ctx.strokeStyle = o.type === 'daemon' ? 'rgba(103,232,249,' + pulse + ')' : 'rgba(192,132,252,' + (pulse * 0.8) + ')';
        ctx.lineWidth = Math.max(1.5, T * (m.synPulse > 0 ? 0.07 : 0.045));
        ctx.setLineDash([T * 0.16, T * 0.12]); ctx.lineDashOffset = -(G.t || 0) * T * 0.9;
        ctx.beginPath(); ctx.moveTo(m.x * T, m.y * T); ctx.lineTo(o.x * T, o.y * T); ctx.stroke();
      }
    }
    ctx.setLineDash([]);
    // shockwave beams
    for (const b of G.synBeams) {
      const a = b.life / b.max;
      ctx.strokeStyle = 'rgba(255,150,70,' + (0.85 * a) + ')'; ctx.lineWidth = Math.max(3, T * 0.16 * a + 1);
      ctx.beginPath(); ctx.moveTo(b.x1 * T, b.y1 * T); ctx.lineTo(b.x2 * T, b.y2 * T); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,240,210,' + (0.9 * a) + ')'; ctx.lineWidth = Math.max(1, T * 0.05);
      ctx.beginPath(); ctx.moveTo(b.x1 * T, b.y1 * T); ctx.lineTo(b.x2 * T, b.y2 * T); ctx.stroke();
    }
    // decoys: small lime packets (violet outline if mirror-cloned) with a TTL ring
    for (const d of G.decoys) {
      const cx = d.x * T, cy = d.y * T, s = T * 0.2;
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(Math.PI / 4 + Math.sin((G.t || 0) * 6 + d.wob) * 0.15);
      ctx.fillStyle = d.clone ? '#d8b4fe' : '#bef264'; ctx.strokeStyle = '#0b1020'; ctx.lineWidth = 1.5;
      ctx.fillRect(-s / 2, -s / 2, s, s); ctx.strokeRect(-s / 2, -s / 2, s, s);
      ctx.restore();
      ctx.strokeStyle = 'rgba(190,242,100,.55)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(cx, cy, T * 0.19, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0, d.ttl / DECOY_TTL)); ctx.stroke();
    }
    // custom shots
    for (const s of G.synShots) {
      const col = s.kind === 'shock' ? '#ff9a4d' : s.kind === 'mirror' ? '#c084fc' : '#ffb35c';
      const g = glowDot(col, Math.round(T * (s.kind === 'shock' ? 0.5 : 0.32)));
      ctx.drawImage(g.c, s.x * T - g.size / 2, s.y * T - g.size / 2, g.size, g.size);
    }
    // overflow badge on Core Dump Cannons + board HUD
    const ov = G.overflowStacks || 0;
    if (ov > 0) {
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = 'bold ' + Math.max(9, Math.round(T * 0.24)) + 'px system-ui';
      for (const t of G.towers) if (t.type === 'coredump') {
        const txt = '+' + Math.round(ov * OVERFLOW_DMG * 100) + '%', w = ctx.measureText(txt).width + 8;
        ctx.fillStyle = 'rgba(40,12,4,.85)'; ctx.fillRect(t.x * T - w / 2, t.y * T + T * 0.3, w, T * 0.28);
        ctx.strokeStyle = '#ff7a3d'; ctx.lineWidth = 1; ctx.strokeRect(t.x * T - w / 2, t.y * T + T * 0.3, w, T * 0.28);
        ctx.fillStyle = '#ffd2b0'; ctx.fillText(txt, t.x * T, t.y * T + T * 0.44);
      }
      const label = 'OVERFLOW x' + ov + '  Core Dump +' + Math.round(ov * OVERFLOW_DMG * 100) + '%';
      ctx.font = 'bold ' + Math.max(10, Math.round(T * 0.3)) + 'px system-ui';
      const w = ctx.measureText(label).width + 14, h = Math.max(16, T * 0.42);
      ctx.fillStyle = 'rgba(40,12,4,.82)'; rr(ctx, boardW / 2 - w / 2, 4, w, h, 6); ctx.fill();
      ctx.strokeStyle = '#ff7a3d'; ctx.lineWidth = 1.5; rr(ctx, boardW / 2 - w / 2, 4, w, h, 6); ctx.stroke();
      ctx.fillStyle = '#ffd2b0'; ctx.fillText(label, boardW / 2, 4 + h / 2);
    }
    ctx.restore();
  }
  const _renderSyn = render;
  render = function () {
    _renderSyn();
    if (!G || G.state === 'done') return;
    try {
      const T = tile; let ox = 0, oy = 0;
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      drawSynergy(T);
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    } catch (e) { /* never break the frame */ }
  };

  // ---------- UI ----------
  function synStatsText(k, i) {
    const u = SYN_UNITS[k];
    if (k === 'daemon') return 'spawns ' + u.count[i] + ' decoy' + (u.count[i] > 1 ? 's' : '') + ' every ' + u.spawn[i] + ' s \u00b7 decoy chip ' + u.chip[i] + ' + 25% micro-slow \u00b7 TTL ' + DECOY_TTL + ' s \u00b7 range ' + u.range[i];
    if (k === 'mirror') return 'clone cd ' + u.cloneCd[i] + ' s \u00b7 mirrored shot ' + Math.round(u.shotMul[i] * 100) + '% dmg \u00b7 +1 decoy per adjacent Daemon spawn';
    return Math.round(u.dmg[i] * u.rate[i]) + ' dps baseline \u00b7 shockwave ' + u.shock[i] + ' piercing per decoy death \u00b7 shock range ' + u.shockR[i];
  }
  const _towerStatsSyn = towerStats;
  towerStats = function (t) { if (t && isSyn(t.type)) return showStats() ? synStatsText(t.type, t.tier) : SYN_SKIN[t.type].info; return _towerStatsSyn(t); };
  const _armedStatsSyn = armedStats;
  armedStats = function (k) { if (isSyn(k)) return synStatsText(k, 0); return _armedStatsSyn(k); };
  const _rebuildSyn = rebuildActions;
  rebuildActions = function () {
    _rebuildSyn();
    if (!G || G.atk) return;
    if (G.selTower && isSyn(G.selTower.type)) {
      // classic panel shows a Target button for unknown types; these towers auto-target
      const mb = actionsEl.querySelector('[data-a="mode"]');
      if (mb) { mb.outerHTML = '<button class="ub dis" disabled>Target<span class="sub">auto</span></button>'; }
      return;
    }
    if (G.selTower || !actionsEl.classList.contains('tray')) return;
    if (actionsEl.querySelector('[data-k="daemon"]')) return;
    actionsEl.insertAdjacentHTML('beforeend', SYN.map((k) => '<button class="ub synbtn' + (G.armed === k ? ' armed' : '') + '" data-a="unit" data-k="' + k + '"><canvas width="' + 34 * DPR + '" height="' + 34 * DPR + '" data-icon="' + k + '"></canvas>' + SYN_SKIN[k].short + '<span class="cost">' + costOf(k, 0) + '</span></button>').join(''));
    actionsEl.querySelectorAll('canvas[data-icon]').forEach((c) => { if (!isSyn(c.dataset.icon)) return; const x = c.getContext('2d'); x.scale(DPR, DPR); drawTower(x, 34, c.dataset.icon, 0); });
    actionsEl.classList.add('syn3');
    lastCoinsUi = -1; refreshActionStates();
    if (wrap.clientHeight !== lastWrapH) { lastWrapH = wrap.clientHeight; layout(); if (G) bakeBg(); }
  };


  // ==================== beta.8b: Classic 2D tower popover anchored at the tapped tower ====================
  let c2Pop = null, c2BranchOpen = false, c2PopTower = null;
  function c2Ensure() {
    if (c2Pop) return c2Pop;
    c2Pop = document.createElement('div');
    c2Pop.id = 'c2Pop';
    c2Pop.className = 'c2Pop';
    c2Pop.hidden = true;
    c2Pop.setAttribute('role', 'dialog');
    wrap.appendChild(c2Pop);
    c2Pop.addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-c2]');
      if (!b || !G || !G.selTower) return;
      ev.preventDefault(); ev.stopPropagation();
      const a = b.dataset.c2;
      if (a === 'branch') { c2BranchOpen = !c2BranchOpen; rebuildActions(); }
    });
    return c2Pop;
  }
  function c2StatPair(t) {
    const i = t.tier, n = Math.min(2, i + 1), u = UNITS[t.type];
    const f = (x) => Math.round(x * 10) / 10;
    if (typeof isSyn === 'function' && isSyn(t.type)) {
      const s = SYN_UNITS[t.type];
      if (t.type === 'daemon') return i >= 2 ? 'Decoys ' + s.count[i] : 'Decoys ' + s.count[i] + ' → ' + s.count[n];
      if (t.type === 'mirror') return i >= 2 ? 'Mirror ' + Math.round(s.shotMul[i] * 100) + '%' : 'Mirror ' + Math.round(s.shotMul[i] * 100) + '% → ' + Math.round(s.shotMul[n] * 100) + '%';
      return i >= 2 ? 'DPS ' + Math.round(s.dmg[i] * s.rate[i]) : 'DPS ' + Math.round(s.dmg[i] * s.rate[i]) + ' → ' + Math.round(s.dmg[n] * s.rate[n]);
    }
    const br = branchOf(t);
    if (br) return 'T4 · ' + br.short;
    if (t.type === 'rapid') {
      const d0 = Math.round(u.dmg[i] * u.rate[i] * dmgMul()), d1 = Math.round(u.dmg[n] * u.rate[n] * dmgMul());
      return i >= 2 ? 'DPS ' + d0 + ' · R ' + u.range[i] : 'DPS ' + d0 + ' → ' + d1 + ' · R ' + u.range[i] + ' → ' + u.range[n];
    }
    if (t.type === 'splash') return i >= 2 ? 'DMG ' + Math.round(u.dmg[i] * dmgMul()) : 'DMG ' + Math.round(u.dmg[i] * dmgMul()) + ' → ' + Math.round(u.dmg[n] * dmgMul());
    if (t.type === 'slow') return i >= 2 ? 'SLOW ' + Math.round(u.slow[i] * 100) + '%' : 'SLOW ' + Math.round(u.slow[i] * 100) + '% → ' + Math.round(u.slow[n] * 100) + '%';
    if (t.type === 'tank') return i >= 2 ? 'HP ' + Math.round(t.maxHp) : 'HP ' + Math.round(tankMaxHp(i)) + ' → ' + Math.round(tankMaxHp(n));
    if (NEW_DEF.includes(t.type)) return i >= 2 ? 'T3' : 'T' + (i + 1) + ' → T' + (n + 1);
    return '';
  }
  function c2Render() {
    const pop = c2Ensure();
    const t = G && !G.atk && G.selTower && G.state !== 'done' ? G.selTower : null;
    if (!t || !screenEl.hidden) { pop.hidden = true; c2PopTower = null; c2BranchOpen = false; return; }
    if (c2PopTower !== t) { c2PopTower = t; c2BranchOpen = false; }
    const maxed = t.tier >= 2, cst = maxed ? 0 : costOf(t.type, t.tier + 1);
    const branch = canBranch(t);
    const syn = typeof isSyn === 'function' && isSyn(t.type);
    const noTarget = t.type === 'tank' || t.type === 'slow' || NEW_DEF.includes(t.type) || syn;
    const upLabel = branch ? 'SPECIALIZE' : maxed ? 'MAX' : '▲ UPGRADE';
    const upSub = branch ? crCost(branchCost(t)) : maxed ? 'T' + (t.tier + 1) : 'T' + (t.tier + 2) + ' · ' + crCost(cst);
    const poor = branch ? G.coins < branchCost(t) : (!maxed && G.coins < cst);
    const tgt = noTarget
      ? '<button type="button" class="c2Btn tgt" disabled><b>TARGET</b><small>' + (t.type === 'tank' ? 'blocks ' + UNITS.tank.block[t.tier] : 'auto') + '</small></button>'
      : '<button type="button" class="c2Btn tgt" data-a="mode" id="c2Mode"><b>TARGET</b><small>' + TARGET_MODES[t.mode] + '</small></button>';
    let html = '<div class="c2Head"><b>' + esc(branchOf(t) ? branchOf(t).name : uName(t.type)) + '</b><span>T' + (branchOf(t) ? 4 : t.tier + 1) + '</span></div>' +
      '<div class="c2Stats">' + esc(c2StatPair(t)) + '</div>' +
      '<div class="c2Btns">' +
      '<button type="button" class="c2Btn up' + (poor ? ' poor' : '') + '" ' + (branch ? 'data-c2="branch"' : 'data-a="upg"') + ' id="c2Up"' + (maxed && !branch ? ' disabled' : '') + '><b>' + upLabel + '</b><small>' + upSub + '</small></button>' +
      '<button type="button" class="c2Btn sell" data-a="sell" id="c2Sell"><b>SELL</b><small>+' + Math.floor(t.invested * 0.7) + '</small></button>' +
      tgt +
      '<button type="button" class="c2Btn close" data-a="desel" aria-label="Close tower menu"><b>✕</b></button>' +
      '</div>';
    if (branch && c2BranchOpen) {
      html += '<div class="c2Branches">' + BRANCHES[t.type].map((x) => '<button type="button" class="c2Btn br' + (G.coins < branchCost(t) ? ' poor' : '') + '" data-a="branch" data-k="' + x.id + '" style="border-color:' + x.color + '"><b>' + esc(x.short) + '</b><small>' + branchCost(t) + '</small></button>').join('') + '</div>';
    }
    pop.innerHTML = html + '<i class="c2Arrow" aria-hidden="true"></i>';
    pop.hidden = false;
    c2Place(t);
  }
  function crCost(n) { return n + ''; }
  function c2Place(t) {
    const pop = c2Pop;
    const cr = cv.getBoundingClientRect(), wr = wrap.getBoundingClientRect();
    const tx = cr.left - wr.left + (t.c + 0.5) * tile, ty = cr.top - wr.top + (t.r + 0.5) * tile;
    const half = tile / 2;
    const w = pop.offsetWidth, h = pop.offsetHeight;
    const W = wrap.clientWidth, H = wrap.clientHeight;
    const edge = 4, gap = 6;
    const lim = (v, lo, hi) => Math.max(lo, Math.min(v, Math.max(lo, hi)));
    const paths = [];
    for (let r = t.r - 8; r <= t.r + 8; r++) for (let c = t.c - 8; c <= t.c + 8; c++) {
      if (r < 0 || c < 0 || r >= ROWS || c >= COLS) continue;
      if (!G.path.pathTiles.has(c + ',' + r)) continue;
      paths.push({ x: cr.left - wr.left + c * tile, y: cr.top - wr.top + r * tile, d: Math.abs(r - t.r) + Math.abs(c - t.c) });
    }
    const overlap = (x, y, q) => Math.max(0, Math.min(x + w, q.x + tile) - Math.max(x, q.x)) * Math.max(0, Math.min(y + h, q.y + tile) - Math.max(y, q.y));
    const tower = { x: tx - half, y: ty - half };
    let px = 0, py = 0;
    paths.forEach((q) => { const cx = q.x + tile / 2 - tx, cy = q.y + tile / 2 - ty; const d = Math.hypot(cx, cy) || 1; px += cx / d / (q.d || 1); py += cy / d / (q.d || 1); });
    const opts = [];
    const consider = (side, x, y) => {
      if (x < edge || y < edge || x + w > W - edge || y + h > H - edge) { return; }
      if (overlap(x, y, tower) > 1) { return; }
      let lane = 0;
      paths.forEach((q) => { lane += overlap(x, y, q); });
      if (lane > 1) { return; }
      const mx = x + w / 2 - tx, my = y + h / 2 - ty;
      const dist = Math.hypot(mx, my);
      const towardPath = (mx * px + my * py) / (Math.hypot(px, py) || 1);
      opts.push({ side, x, y, score: dist + Math.max(0, towardPath) * 0.6 });
    };
    const sides = {
      above: [tx - w / 2, ty - half - gap - h],
      below: [tx - w / 2, ty + half + gap],
      left: [tx - half - gap - w, ty - h / 2],
      right: [tx + half + gap, ty - h / 2],
    };
    Object.keys(sides).forEach((side) => {
      const bx = sides[side][0], by = sides[side][1];
      consider(side, bx, by);
      for (let sh = -160; sh <= 160; sh += 8) {
        if (side === 'above' || side === 'below') consider(side, bx + sh, by);
        else consider(side, bx, by + sh);
      }
    });
    // Wider search if the nearby sides all cross the lane: stay close to the tower.
    if (!opts.length) {
      for (let y = edge; y <= H - edge - h; y += 6) for (let x = edge; x <= W - edge - w; x += 6) {
        const side = (y + h / 2 < ty) ? 'above' : (y > ty ? 'below' : (x + w / 2 < tx ? 'left' : 'right'));
        consider(side, x, y);
      }
    }
    let pick;
    if (opts.length) { opts.sort((a, b) => a.score - b.score); pick = opts[0]; }
    else pick = { side: 'above', x: lim(tx - w / 2, edge, W - edge - w), y: lim(ty - half - gap - h, edge, H - edge - h) };
    pop.style.left = pick.x + 'px';
    pop.style.top = pick.y + 'px';
    pop.dataset.side = pick.side;
    const arrow = pop.querySelector('.c2Arrow');
    if (arrow) {
      if (pick.side === 'above' || pick.side === 'below') arrow.style.left = lim(tx - pick.x, 12, w - 12) + 'px';
      else arrow.style.top = lim(ty - pick.y, 12, h - 12) + 'px';
    }
  }
  const _rebuildC2 = rebuildActions;
  rebuildActions = function () {
    _rebuildC2();
    if (!G || G.atk) { if (c2Pop) c2Pop.hidden = true; return; }
    if (G.selTower) {
      // Keep the build tray; the tower menu now opens on the tower itself.
      if (!actionsEl.classList.contains('tray')) {
        actionsEl.classList.remove('bpick');
        actionsEl.classList.add('tray');
        actionsEl.innerHTML = BUILD_ORDER.map((k) => {
          const locked = NEW_DEF.includes(k) && !unlockInfo(k).ok;
          return '<button class="ub' + (locked ? ' locked' : '') + '" data-a="unit" data-k="' + k + '"><canvas width="' + 34 * DPR + '" height="' + 34 * DPR + '" data-icon="' + k + '"></canvas>' + (uSkin(k).short || uSkin(k).name) + '<span class="cost">' + (locked ? '🔒 Lv ' + UNLOCK_LVL[k] : costOf(k, 0)) + '</span></button>';
        }).join('');
        actionsEl.querySelectorAll('canvas[data-icon]').forEach((c) => { const x = c.getContext('2d'); x.scale(DPR, DPR); drawTower(x, 34, c.dataset.icon, 0); });
        trayGroups();
      }
      const t = G.selTower;
      infoEl.innerHTML = '<b>' + esc(branchOf(t) ? branchOf(t).name : uName(t.type)) + ' [T' + (branchOf(t) ? 4 : t.tier + 1) + ']</b> · R ' + (UNITS[t.type] && UNITS[t.type].range ? UNITS[t.type].range[t.tier] : '—');
      if (typeof isSyn === 'function' && isSyn(t.type)) infoEl.innerHTML = '<b>' + esc(uName(t.type)) + ' [T' + (t.tier + 1) + ']</b>';
    }
    c2Render();
    if (wrap.clientHeight !== lastWrapH) { lastWrapH = wrap.clientHeight; layout(); if (G) bakeBg(); }
  };

  // Outside tap closes the tower popover and does not act on what is underneath.
  function c2Outside(ev) {
    if (!c2Pop || c2Pop.hidden || !G || !G.selTower) return false;
    if (ev.target instanceof Element && ev.target.closest('#c2Pop')) return false;
    return true;
  }
  document.addEventListener('pointerdown', (ev) => {
    if (!c2Outside(ev)) return;
    // Let the popover's own buttons through; everything else is swallowed on click.
    ev.stopPropagation();
  }, true);
  document.addEventListener('click', (ev) => {
    if (!c2Outside(ev)) return;
    ev.preventDefault(); ev.stopPropagation();
    G.selTower = null; G.sel = null; G.dirtyUi = true;
    rebuildActions();
  }, true);
  document.addEventListener('pointerup', (ev) => {
    if (!c2Pop || c2Pop.hidden) return;
    if (ev.target === cv) { ev.stopPropagation(); }
  }, true);

  // debug/QA hooks (read-only friendly)
  Object.assign(window.__TD, {
    syn: {
      types: SYN.slice(), units: SYN_UNITS, cap: DECOY_CAP, overflowCap: OVERFLOW_CAP,
      state: () => G ? { decoys: (G.decoys || []).length, clones: (G.decoys || []).filter((d) => d.clone).length, overflow: G.overflowStacks || 0, stats: Object.assign({}, G.synStats || {}), cls: synClass(), shots: (G.synShots || []).length } : null,
      links: () => { if (!G) return []; const out = []; for (const m of G.towers) if (m.type === 'mirror') for (const o of G.towers) if (o !== m && adjacent(m, o)) out.push([m.c + ',' + m.r, o.type, o.c + ',' + o.r]); return out; },
      forceSpawn: (n) => { if (!G) return 0; const d = G.towers.find((t) => t.type === 'daemon'); const at = d ? nearestPathDist(d.x, d.y).dist : G.path.len * 0.5; for (let i = 0; i < n; i++) spawnDecoy(at + (i % 5) * 0.2, SYN_UNITS.daemon.chip[d ? d.tier : 0], d || null, false); return G.decoys.length; },
      reset: () => synInit(G),
      mirrorCd: (c, r) => { const m = G && G.occ.get(c + ',' + r); return m && m.type === 'mirror' ? mirrorCd(m) : null; },
      dmgMul: () => dmgMul(),
      shockDmg: (c, r) => { const t = G && G.occ.get(c + ',' + r); return t && t.type === 'coredump' ? shockDmg(t) : null; },
    },
  });
})();

})();
