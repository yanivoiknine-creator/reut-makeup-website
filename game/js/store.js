// ============================================
// שכבת הנתונים.
// אם ב־config.js מוגדר firebase – הכל נשמר ב־Firebase (Firestore), במקום אחד לכל הכלות.
// אם לא – שמירה מקומית בדפדפן (localStorage), לבדיקות במחשב בלבד.
// שאר הקוד מדבר רק עם הפונקציות כאן, ולא משנה לו איפה הנתונים.
//
// מבנה הנתונים:
//   players/{טלפון}  – משחק אמיתי. מזהה המסמך הוא הטלפון, ולכן כל טלפון משחק פעם אחת.
//   tests/{מזהה}     – משחקי בדיקה (?dev=1). לא נחשבים, אפשר למחוק מדף הניהול.
// המסמך נוצר ברגע שהמשחק מתחיל (לא בהרשמה), כדי שרענון באמצע לא יאפשר לשחק שוב.
// ============================================
import { CONFIG, prizeForScore } from './config.js?v=202612272205';

const K_ME = 'rk10.me';            // השחקנית במכשיר הזה (עותק מקומי)
const K_LOCAL = 'rk10.players';    // מצב מקומי: כל המשחקים
const ALPHA = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // בלי אותיות שמתבלבלות (O/0, I/1)

export const normalizePhone = (p) => (p || '').replace(/\D/g, '').replace(/^972/, '0');
// ?local=1 (רק במחשב, לא באתר האמיתי): עובדים בלי Firebase – הנתונים נשמרים רק בדפדפן
const forceLocal = (() => {
  try {
    if (/(^|\.)reutklein\.co\.il$/.test(location.hostname)) return false;
    const q = new URLSearchParams(location.search).get('local');   // local=1 מדליק, local=0 מכבה
    if (q === '0') localStorage.removeItem('rk10.local'); else if (q != null) localStorage.setItem('rk10.local', '1');
    return !!localStorage.getItem('rk10.local');
  } catch { return false; }
})();
export const hasFirebase = () => !forceLocal && !!(CONFIG.firebase && CONFIG.firebase.apiKey);

const nowIso = () => new Date().toISOString();
const newId = () => 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const makeCode = (test) => (test ? 'TEST-' : 'RK10-') + Array.from({ length: 4 }, () => ALPHA[Math.floor(Math.random() * ALPHA.length)]).join('');
const tierFor = (score) => (prizeForScore(score) || CONFIG.prizes[CONFIG.prizes.length - 1]).tier;

export class AlreadyPlayed extends Error {}

// ---------- Firebase (נטען רק כשצריך, כדי שמסך הפתיחה יעלה מהר) ----------
const SDK = 'https://www.gstatic.com/firebasejs/13.4.0/';
let fbPromise = null;
function fb() {
  if (!fbPromise) fbPromise = (async () => {
    const [app, auth, fs] = await Promise.all([
      import(SDK + 'firebase-app.js'), import(SDK + 'firebase-auth.js'), import(SDK + 'firebase-firestore-lite.js'),
    ]);
    const a = app.initializeApp(CONFIG.firebase);
    return { auth, fs, A: auth.getAuth(a), db: fs.getFirestore(a) };
  })();
  return fbPromise;
}
// כלה: כניסה אנונימית (בלי סיסמה ובלי Google) – רק כדי שרק היא תוכל לראות ולעדכן את המשחק שלה
async function fbPlayer() {
  const f = await fb();
  await f.A.authStateReady();
  if (!f.A.currentUser) await f.auth.signInAnonymously(f.A);
  return f;
}
const isDenied = (e) => e && (e.code === 'permission-denied' || e.code === 'firestore/permission-denied');
const iso = (v) => (v && v.toDate ? v.toDate().toISOString() : v || null);
// רשומות מהגרסה הקודמת (משחק אחד בלי ניסיונות) נחשבות כאילו כל הניסיונות נוצלו
function normalize(p) {
  if (!p || !p.id || p.attempts != null) return p;
  const n = CONFIG.maxAttempts;
  return { ...p, attempts: n, finished: n, scores: p.score != null ? [p.score] : [] };
}
const fromDoc = (snap, col) => {
  const d = snap.data();
  return normalize({ ...d, id: snap.id, col, createdAt: iso(d.createdAt), startedAt: iso(d.startedAt), playedAt: iso(d.playedAt) });
};

// ---------- מצב מקומי ----------
const loadLocal = () => JSON.parse(localStorage.getItem(K_LOCAL) || '[]');
const saveLocal = (list) => localStorage.setItem(K_LOCAL, JSON.stringify(list));
const wait = (v) => new Promise(r => setTimeout(() => r(v), 120)); // מדמה רשת

function saveMe(p) { localStorage.setItem(K_ME, JSON.stringify(p)); return p; }
function readMe() { try { return normalize(JSON.parse(localStorage.getItem(K_ME) || 'null')); } catch { return null; } }

export const store = {
  mode: hasFirebase() ? 'firebase' : 'local',

  // טוען את Firebase ברקע (למשל כשלוחצים "בואי נשחק")
  warmup() { if (hasFirebase()) fbPlayer().catch(e => console.warn(e)); },

  // ---------------- כלה ----------------

  // מה ידוע על הטלפון הזה?  {status:'new'} | {status:'mine', player} | {status:'elsewhere'}
  async lookup(phone, test = false) {
    const ph = normalizePhone(phone);
    const mine = readMe();
    if (test) return mine && mine.phone === ph && mine.test ? { status: 'mine', player: mine } : { status: 'new' };
    if (!hasFirebase()) {
      const p = loadLocal().find(x => x.phone === ph && !x.test);
      return wait(p ? { status: 'mine', player: p } : { status: 'new' });
    }
    const f = await fbPlayer();
    try {
      const snap = await f.fs.getDoc(f.fs.doc(f.db, 'players', ph));
      return snap.exists() ? { status: 'mine', player: saveMe(fromDoc(snap, 'players')) } : { status: 'new' };
    } catch (e) {
      if (isDenied(e)) return { status: 'elsewhere' }; // שיחקו כבר עם הטלפון הזה ממכשיר אחר
      throw e;
    }
  },

  // שחקנית חדשה – נשמרת רק במכשיר עד שהמשחק מתחיל
  draft({ name, phone, weddingDate, consent, test = false, attempt = 1 }) {
    return saveMe({
      id: null, col: test ? 'tests' : 'players',
      name: name.trim(), phone: normalizePhone(phone), weddingDate: weddingDate || '', consent: !!consent,
      test: !!test, attempt, attempts: 0, finished: 0, scores: [],
      startedAt: null, playedAt: null, tier: null, code: null, score: null, caught: null,
      redeemed: false, interrupted: false,
    });
  },

  // מצב בדיקה: משתתפת חדשה (מאפס את 3 הניסיונות)
  nextAttempt(p) {
    return this.draft({ ...p, test: true, attempt: (p.attempt || 1) + 1 });
  },

  // כמה ניסיונות נשארו
  attemptsLeft(p) { return Math.max(0, CONFIG.maxAttempts - (p?.attempts || 0)); },

  // ניסיון מתחיל. ניסיון ראשון יוצר את הרשומה (אם הטלפון כבר שיחק ממכשיר אחר – AlreadyPlayed),
  // ניסיון 2–3 מעדכן אותה.
  async startGame(p) {
    if (p.id && p.finished < p.attempts) return p; // ניסיון שכבר התחיל
    if (p.id && p.attempts >= CONFIG.maxAttempts) throw new AlreadyPlayed();
    if (!p.id) {
      const base = {
        name: p.name, phone: p.phone, weddingDate: p.weddingDate, consent: p.consent, test: p.test, attempt: p.attempt,
        attempts: 1, finished: 0, scores: [],
        tier: null, code: null, score: null, caught: null, playedAt: null, redeemed: false, interrupted: false,
      };
      if (!hasFirebase()) {
        const list = loadLocal();
        if (!p.test && list.some(x => x.phone === p.phone && !x.test)) throw new AlreadyPlayed();
        const rec = { ...base, id: newId(), col: p.col, createdAt: nowIso(), startedAt: nowIso() };
        list.push(rec); saveLocal(list);
        return wait(saveMe(rec));
      }
      const f = await fbPlayer();
      const data = { ...base, uid: f.A.currentUser.uid, createdAt: f.fs.serverTimestamp(), startedAt: f.fs.serverTimestamp() };
      try {
        let ref;
        if (p.test) ref = await f.fs.addDoc(f.fs.collection(f.db, 'tests'), data);
        else { ref = f.fs.doc(f.db, 'players', p.phone); await f.fs.setDoc(ref, data); }
        return saveMe({ ...base, uid: data.uid, id: ref.id, col: p.col, createdAt: nowIso(), startedAt: nowIso() });
      } catch (e) {
        if (isDenied(e)) throw new AlreadyPlayed();
        throw e;
      }
    }
    // ניסיון נוסף
    const next = { attempts: p.attempts + 1 };
    if (!hasFirebase()) {
      const list = loadLocal(); const rec = list.find(x => x.id === p.id);
      Object.assign(rec, next, { startedAt: nowIso() }); saveLocal(list);
      return wait(saveMe(rec));
    }
    const f = await fbPlayer();
    const ref = f.fs.doc(f.db, p.col, p.id);
    try {
      await f.fs.updateDoc(ref, { ...next, startedAt: f.fs.serverTimestamp() });
      return saveMe({ ...p, ...next, startedAt: nowIso() });
    } catch (e) {
      const snap = await f.fs.getDoc(ref).catch(() => null);
      if (snap && snap.exists()) {
        const cur = fromDoc(snap, p.col);
        saveMe(cur);
        if (cur.finished < cur.attempts) return cur;         // הניסיון כבר נפתח (למשל בקשה כפולה)
        if (cur.attempts >= CONFIG.maxAttempts) throw new AlreadyPlayed();
      }
      throw e;
    }
  },

  // סוף ניסיון: מוסיפים את הניקוד. המתנה והקוד נקבעים לפי התוצאה הכי טובה.
  async finish(p, score, caught, interrupted = false) {
    if (p.finished >= p.attempts) return p;
    const scores = [...(p.scores || []), score];
    const better = p.score == null || score >= p.score;
    const best = better ? score : p.score;
    const res = {
      finished: p.attempts, scores, score: best, caught: better ? caught : p.caught,
      tier: tierFor(best), code: p.code || makeCode(p.test), interrupted: !!(p.interrupted || interrupted),
    };
    if (!hasFirebase()) {
      const list = loadLocal(); const rec = list.find(x => x.id === p.id);
      if (!rec) throw new Error('player not found');
      if (rec.finished < rec.attempts) { Object.assign(rec, res, { playedAt: nowIso() }); saveLocal(list); }
      return wait(saveMe({ ...rec, pending: null }));
    }
    const f = await fbPlayer();
    const ref = f.fs.doc(f.db, p.col, p.id);
    try {
      await f.fs.updateDoc(ref, { ...res, playedAt: f.fs.serverTimestamp() });
      return saveMe({ ...p, ...res, playedAt: nowIso(), pending: null });
    } catch (e) {
      // אולי הניסיון כבר נשמר (למשל מטאב אחר) – מביאים את המצב העדכני
      const snap = await f.fs.getDoc(ref);
      if (snap.exists() && snap.data().finished >= snap.data().attempts) return saveMe(fromDoc(snap, p.col));
      throw e;
    }
  },

  // מצב עדכני מהשרת. null = הרשומה נמחקה (רעות איפסה). בלי חיבור – נשארים עם העותק המקומי
  async refresh(p) {
    if (!p?.id) return p;
    if (!hasFirebase()) {
      const rec = loadLocal().find(x => x.id === p.id);
      return rec ? saveMe({ ...normalize(rec), pending: p.pending || null }) : null;
    }
    try {
      const f = await fbPlayer();
      const snap = await f.fs.getDoc(f.fs.doc(f.db, p.col, p.id));
      if (!snap.exists()) return null;
      return saveMe({ ...fromDoc(snap, p.col), pending: p.pending || null });
    } catch (e) { console.warn(e); return p; }
  },

  // השחקנית במכשיר הזה (אם כבר נרשמה/שיחקה כאן)
  async currentPlayer() { return readMe(); },
  forgetMe() { localStorage.removeItem(K_ME); },

  // ---------------- ניהול (רעות) ----------------

  // מחזיר את המשתמש המחובר, או null. ב־Firebase: רק החשבון של רעות מורשה (נאכף בכללי האבטחה)
  async adminUser() {
    if (!hasFirebase()) return sessionStorage.getItem('rk10.admin') ? { email: 'local' } : null;
    const f = await fb();
    await f.A.authStateReady();
    const u = f.A.currentUser;
    return u && !u.isAnonymous ? u : null;
  },
  async adminLogin(password) {
    if (!hasFirebase()) {
      if (password !== CONFIG.adminPassword) throw new Error('סיסמה שגויה');
      sessionStorage.setItem('rk10.admin', '1');
      return { email: 'local' };
    }
    const f = await fb();
    const provider = new f.auth.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    return (await f.auth.signInWithPopup(f.A, provider)).user;
  },
  async adminLogout() {
    if (!hasFirebase()) { sessionStorage.removeItem('rk10.admin'); return; }
    const f = await fb(); await f.auth.signOut(f.A);
  },

  // כל המשחקים (אמיתיים + בדיקות). ב־Firebase נכשל עם 'denied' אם החשבון לא של רעות
  async listPlayers() {
    let list;
    if (!hasFirebase()) list = loadLocal().map(normalize);
    else {
      const f = await fb();
      try {
        const [a, b] = await Promise.all(['players', 'tests'].map(c => f.fs.getDocs(f.fs.collection(f.db, c))));
        list = [...a.docs.map(s => fromDoc(s, 'players')), ...b.docs.map(s => fromDoc(s, 'tests'))];
      } catch (e) { if (isDenied(e)) throw new Error('denied'); throw e; }
    }
    return list.sort((x, y) => (y.playedAt || y.createdAt || '').localeCompare(x.playedAt || x.createdAt || ''));
  },
  async setRedeemed(p, val) {
    if (!hasFirebase()) {
      const list = loadLocal(); const rec = list.find(x => x.id === p.id);
      if (rec) { rec.redeemed = !!val; saveLocal(list); }
      return;
    }
    const f = await fb();
    await f.fs.updateDoc(f.fs.doc(f.db, p.col, p.id), { redeemed: !!val });
  },
  // מחיקת משחק אחד (למשל כדי לאפשר לכלה לשחק שוב)
  async deletePlayer(p) {
    if (!hasFirebase()) { saveLocal(loadLocal().filter(x => x.id !== p.id)); return; }
    const f = await fb();
    await f.fs.deleteDoc(f.fs.doc(f.db, p.col, p.id));
  },
  async deleteTests() {
    if (!hasFirebase()) { saveLocal(loadLocal().filter(x => !x.test)); return; }
    const f = await fb();
    const snap = await f.fs.getDocs(f.fs.collection(f.db, 'tests'));
    await Promise.all(snap.docs.map(d => f.fs.deleteDoc(d.ref)));
  },
  // מצב מקומי בלבד
  async resetAll() { localStorage.removeItem(K_LOCAL); localStorage.removeItem(K_ME); },
  async addDemo(n = 15) {
    const names = ['נועה כהן', 'שירה לוי', 'מאיה דהן', 'יעל ברק', 'טל אברהם', 'הדר מזרחי', 'רוני פרץ', 'עדי שמש', 'ליאן גולן', 'אור ביטון', 'תמר אזולאי', 'דנה רוזן', 'מיכל חדד', 'אגם סער', 'ענבל קליין'];
    const list = loadLocal();
    for (let i = 0; i < n; i++) {
      const score = Math.max(5, Math.min(122, Math.round(60 + (Math.random() + Math.random() + Math.random() - 1.5) * 40)));
      const t = nowIso();
      list.push({ id: newId(), col: 'players', name: names[i % names.length], phone: '05' + Math.floor(10000000 + Math.random() * 89999999),
        weddingDate: `2027-0${1 + Math.floor(Math.random() * 9)}-1${Math.floor(Math.random() * 9)}`, consent: Math.random() > .2,
        test: false, attempt: 1, attempts: 1, finished: 1, scores: [score], createdAt: t, startedAt: t, playedAt: t, tier: tierFor(score), code: makeCode(false),
        score, caught: Math.round(score / 3), redeemed: Math.random() < .3, interrupted: false });
    }
    saveLocal(list);
  },
};
