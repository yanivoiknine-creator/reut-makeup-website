// ============================================
// שכבת הנתונים.
// כרגע: שמירה מקומית בדפדפן (localStorage) – לבדיקות בלבד.
// בשלב ההעלאה: אותן פונקציות בדיוק יעבדו מול Firebase, ושאר הקוד לא ישתנה.
// ============================================
import { CONFIG, prizeByTier, prizeForScore } from './config.js';

const K_PLAYERS = 'rk10.players';
const K_ME = 'rk10.me';

const load = () => JSON.parse(localStorage.getItem(K_PLAYERS) || '[]');
const save = (list) => localStorage.setItem(K_PLAYERS, JSON.stringify(list));
const delay = (v) => new Promise(r => setTimeout(() => r(v), 120)); // מדמה רשת

export const normalizePhone = (p) => (p || '').replace(/\D/g, '').replace(/^972/, '0');

function makeCode(list) {
  let code;
  do { code = 'RK10-' + String(Math.floor(1000 + Math.random() * 9000)); }
  while (list.some(p => p.code === code));
  return code;
}

function usage(list) {
  const u = {};
  for (const p of list) if (p.tier) u[p.tier] = (u[p.tier] || 0) + 1;
  return u;
}

export const store = {
  async findPlayer(phone) {
    const ph = normalizePhone(phone);
    return delay(load().filter(p => p.phone === ph).pop() || null); // הניסיון האחרון
  },

  async register({ name, phone, weddingDate, consent, test = false }) {
    const list = load();
    const ph = normalizePhone(phone);
    const existing = list.filter(p => p.phone === ph).pop();
    if (existing) return delay(existing);
    const player = {
      id: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      name: name.trim(), phone: ph, weddingDate: weddingDate || '', consent: !!consent,
      createdAt: new Date().toISOString(),
      startedAt: null, playedAt: null, tier: null, code: null, score: 0, caught: 0, redeemed: false,
      test: !!test, attempt: 1,
    };
    list.push(player); save(list);
    return delay(player);
  },

  // מצב בדיקה: ניסיון נוסף לאותה שחקנית (נשמר כשורה חדשה, כדי שיהיו נתונים לכיול)
  async newAttempt(id) {
    const list = load(); const p = list.find(x => x.id === id);
    if (!p) return delay(null);
    const n = list.filter(x => x.phone === p.phone).length + 1;
    const a = { ...p, id: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      createdAt: new Date().toISOString(), startedAt: null, playedAt: null, tier: null, code: null,
      score: 0, caught: 0, redeemed: false, test: true, attempt: n };
    list.push(a); save(list);
    return delay(a);
  },

  async markStarted(id) {
    const list = load(); const p = list.find(x => x.id === id);
    if (p && !p.startedAt) { p.startedAt = new Date().toISOString(); save(list); }
    return delay(p);
  },

  // שומר את התוצאה: הפרס נקבע לפי הניקוד. אם המלאי של הפרס נגמר – יורדים לפרס הבא שיש לו מלאי.
  async claimPrize(id, score, caught) {
    const list = load(); const p = list.find(x => x.id === id);
    if (!p) throw new Error('player not found');
    if (p.tier) return delay(p); // כבר שיחקה – לא משנים
    const u = usage(list);
    const earned = prizeForScore(score);
    const tierCaught = earned ? earned.tier : Infinity;
    const tiers = CONFIG.prizes.map(x => x.tier).sort((a, b) => a - b);
    let tier = null;
    for (const t of tiers) {
      if (t < tierCaught) continue;
      const pr = prizeByTier(t);
      if (pr.stock == null || (u[t] || 0) < pr.stock) { tier = t; break; }
    }
    p.tier = tier ?? tiers[tiers.length - 1];
    p.code = makeCode(list);
    p.score = score;
    p.caught = caught;
    p.playedAt = new Date().toISOString();
    save(list);
    return delay(p);
  },

  async getStockUsage() { return delay(usage(load())); },

  // ---- ניהול ----
  async listPlayers() { return delay(load().sort((a, b) => (b.playedAt || b.createdAt).localeCompare(a.playedAt || a.createdAt))); },
  async setRedeemed(id, val) {
    const list = load(); const p = list.find(x => x.id === id);
    if (p) { p.redeemed = !!val; save(list); }
    return delay(p);
  },
  async resetAll() { localStorage.removeItem(K_PLAYERS); localStorage.removeItem(K_ME); return delay(true); },

  // ---- "אני" במכשיר הזה ----
  rememberMe(id) { localStorage.setItem(K_ME, id); },
  forgetMe() { localStorage.removeItem(K_ME); },
  async currentPlayer() {
    const id = localStorage.getItem(K_ME);
    return delay(id ? load().find(p => p.id === id) || null : null);
  },
};
