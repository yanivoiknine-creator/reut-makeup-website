// ============================================
// משחק העשור – הגדרות
// כאן משנים פרסים, ניקוד, תאריכים, מהירויות וכו'.
// ============================================

export const CONFIG = {
  // תאריכי המבצע (שעון ישראל). מחוץ לטווח – מוצג מסך "המשחק סגור".
  // לבדיקות: הוסיפו ?dev=1 לכתובת כדי לעקוף את התאריכים.
  campaign: {
    start: null,                          // null = פתוח מעכשיו. לפתיחה בתאריך: למשל '2027-02-01T00:00:00+02:00'
    end:   null,                          // null = המשחק לא נסגר לבד. לסגירה: למשל '2027-01-31T23:59:59+02:00'
  },

  reutWhatsapp: '972508551565',      // לכפתור "שלחי לרעות בוואטסאפ"
  instagram: 'reutklein.makeup',

  gameSeconds: 20,
  maxAttempts: 3,                    // כמה ניסיונות לכל טלפון (המתנה לפי התוצאה הכי טובה). אם משנים – לשנות גם ב־firebase/firestore.rules                   // אורך משחק
  prizeCondition: 'ההטבות מותנות במעקב אחרי רעות באינסטגרם', // מופיע בכל המסכים ובוואטסאפ
  showPrizeStatus: false,            // להציג בזמן המשחק "המתנה שלך כרגע / עוד X נק׳ ל…"? (לא – המתנות נחשפות רק בסוף)
  showShare: false,                  // כפתור "שתפי בסטורי" במסך הזכייה
  showPrizeLadder: false,            // להציג במסך ההוראות את רשימת המתנות לפי נקודות?
  speed: 0.68,                       // מכפיל מהירות כללי לכל הפריטים (1 = מהירות המקור; 0.68 = 20% ואז עוד 15% יותר לאט)

  // סיסמת עמוד הניהול – רק לגרסה המקומית! בגרסה באוויר תוחלף בהתחברות אמיתית.
  // ---- Firebase: כאן מדביקים את ה־firebaseConfig מהקונסול של Firebase ----
  // כל עוד זה null המשחק עובד במצב מקומי (נתונים רק בדפדפן הזה) – לבדיקות במחשב.
  firebase: {
    apiKey: 'AIzaSyCKKd18YN9NAv3CygtCgQP26eVZv_GhcvQ',
    authDomain: 'reut-klein-game.firebaseapp.com',
    projectId: 'reut-klein-game',
    storageBucket: 'reut-klein-game.firebasestorage.app',
    messagingSenderId: '156806061928',
    appId: '1:156806061928:web:1ef9bf10970ea2defb00dd',
  },
  // הכניסה לדף הניהול ב־Firebase: רק החשבון של רעות (נאכף בכללי האבטחה, firebase/firestore.rules)
  adminEmail: 'reut.kleinoiknine@gmail.com',
  adminPassword: 'reut10',          // רק למצב מקומי (בלי Firebase)

  // ------------------------------------------
  // הפריטים שנופלים. ככל שהפריט מהיר יותר – הוא שווה יותר נקודות.
  // points   – כמה נקודות שווה תפיסה
  // perGame  – כמה פעמים הפריט נופל בכל משחק (כל הכלות מקבלות בדיוק אותם פריטים, בסדר אקראי)
  // fallSec  – כמה שניות לוקח לפריט ליפול מלמעלה עד למטה (קטן = מהיר)
  // ------------------------------------------
  items: [
    { id: 'ring',     name: 'טבעת',   points: 10, perGame: 2,  fallSec: 0.8 },
    { id: 'veil',     name: 'הינומה', points: 6,  perGame: 4,  fallSec: 1.1 },
    { id: 'bouquet',  name: 'זר כלה', points: 4,  perGame: 6,  fallSec: 1.4 },
    { id: 'perfume',  name: 'בושם',   points: 3,  perGame: 8,  fallSec: 1.65 },
    { id: 'lipstick', name: 'שפתון',  points: 2,  perGame: 10, fallSec: 1.85 },
    { id: 'brush',    name: 'מברשת',  points: 1,  perGame: 10, fallSec: 2.05 },
  ],

  // ------------------------------------------
  // המתנות, לפי ניקוד. tier 1 = הכי שווה.
  // minScore – הניקוד המינימלי לזכייה בפרס הזה (לכייל אחרי משחקי ניסיון!)
  //            'all' = רק מי שתופסת את כל הפריטים (ניקוד מושלם)
  // name+desc – איך הפרס מוצג (name בגדול, desc מתחת)
  // short    – שם קצר לשורת "הפרס שלך כרגע" במשחק
  // stock    – כמה פעמים אפשר לזכות בפרס בכל המבצע (null = ללא הגבלה).
  //            אם נגמר – הכלה מקבלת את הפרס הבא ברשימה.
  // ------------------------------------------
  prizes: [
    { tier: 1, minScore: 120,   name: '100₪ הנחה', desc: 'לאיפור כלה',                          short: '100₪ לכלה',          stock: null },
    { tier: 2, minScore: 95, name: '20% הנחה',  desc: 'על מלווה ראשונה בסגירת איפור כלה',   short: '20% למלווה ראשונה',  stock: null },
    { tier: 3, minScore: 75, name: '10% הנחה',  desc: 'על מלווה ראשונה בסגירת איפור כלה',   short: '10% למלווה ראשונה',  stock: null },
    { tier: 4, minScore: 0,  name: '20% הנחה',  desc: 'על מלווה שנייה בסגירת איפור כלה',    short: '20% למלווה שנייה',   stock: null },
  ],
};

// מתנה לפי דרגה. דרגה שכבר לא קיימת (ממשחק ישן) → המתנה הנמוכה ביותר
export const prizeByTier = (tier) => CONFIG.prizes.find(p => p.tier === tier) || CONFIG.prizes[CONFIG.prizes.length - 1];
export const itemById = (id) => CONFIG.items.find(i => i.id === id);
export const fullPrize = (p) => `${p.name} ${p.desc}`;
export const maxScore = () => CONFIG.items.reduce((s, i) => s + i.points * i.perGame, 0);

// הניקוד הנדרש לפרס ('all' = כל הנקודות האפשריות)
export const minOf = (p) => p.minScore === 'all' ? maxScore() : p.minScore;
export const needsAll = (p) => p.minScore === 'all';

// הפרס לפי ניקוד (בלי להתחשב במלאי)
export function prizeForScore(score) {
  const sorted = [...CONFIG.prizes].sort((a, b) => minOf(b) - minOf(a));
  return sorted.find(p => score >= minOf(p)) || null;
}
// הפרס הבא שאפשר להגיע אליו (אם הכלה כבר פספסה פריט – "הכל" כבר לא אפשרי)
export function nextPrize(score, missed = false) {
  const sorted = [...CONFIG.prizes].sort((a, b) => minOf(a) - minOf(b));
  return sorted.find(p => minOf(p) > score && !(missed && needsAll(p))) || null;
}
