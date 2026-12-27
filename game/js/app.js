// ============================================
// ניהול המסכים והזרימה
// ============================================
import { CONFIG, prizeByTier, fullPrize, prizeForScore, nextPrize, minOf, needsAll, maxScore } from './config.js?v=202612272227';
import { icon } from './icons.js?v=202612272227';
import { store, normalizePhone, AlreadyPlayed } from './store.js?v=202612272227';
import { runGame } from './game.js?v=202612272227';
import { makeStoryImage, shareImage } from './share.js?v=202612272227';

const $ = (s) => document.querySelector(s);
let me = null; // השחקנית הנוכחית
let isDev = false; // מצב בדיקה (?dev=1): עוקף תאריכים ומאפשר לשחק שוב ושוב
let storyBlob = null; // תמונת הסטורי נוצרת מראש, כדי שהשיתוף יקרה מיד בלחיצה (חשוב באייפון)

// ---------- כלים ----------
function show(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.toggle('on', s.id === id));
  // סרטוני המתנות המיוחדות – מתנגנים רק במסך ההוראות
  document.querySelectorAll('#giftCard video').forEach(v => { if (id === 's-howto') v.play().catch(() => {}); else v.pause(); });
}
const loading = (on) => { $('#loading').hidden = !on; };
function fillConditions() {
  document.querySelectorAll('[data-cond]').forEach(el => { el.textContent = CONFIG.prizeCondition; });
}
function fillIcons(root = document) {
  root.querySelectorAll('[data-icon]').forEach(el => { el.innerHTML = icon(el.dataset.icon); });
}
const firstName = (n) => (n || '').trim().split(/\s+/)[0];

function waLink(p) {
  const pr = prizeByTier(p.tier);
  const text = `היי רעות! 🤍\nשיחקתי במשחק העשור וזכיתי ב${fullPrize(pr)}\nשם: ${p.name}\nנקודות: ${p.score ?? ''}\nקוד: ${p.code}\n(${CONFIG.prizeCondition})`;
  return `https://wa.me/${CONFIG.reutWhatsapp}?text=${encodeURIComponent(text)}`;
}

function campaignState() {
  const dev = new URLSearchParams(location.search).has('dev') || sessionStorage.getItem('rk10.dev');
  if (dev) { sessionStorage.setItem('rk10.dev', '1'); isDev = true; return 'open'; }
  const now = Date.now();
  if (CONFIG.campaign.start && now < Date.parse(CONFIG.campaign.start)) return 'before';
  if (CONFIG.campaign.end && now > Date.parse(CONFIG.campaign.end)) return 'after';
  return 'open';
}
const fmtDate = (iso) => new Date(iso).toLocaleDateString('he-IL', { day: 'numeric', month: 'long', timeZone: 'Asia/Jerusalem' });

// ---------- מסכים ----------
function renderLegend() {
  const top = Math.max(...CONFIG.items.map(i => i.points));
  $('#legend').innerHTML = [...CONFIG.items].sort((a, b) => b.points - a.points).map(it => `
    <div><span class="charm${it.points === top ? ' star' : ''}">${icon(it.id)}</span>
    <b>${it.name}</b><span class="pv">${it.points} נק׳</span></div>`).join('');
  $('#ladder').hidden = !CONFIG.showPrizeLadder;
  $('#ladder').innerHTML = '<p class="ladder-title">ההטבות לפי נקודות</p>'
    + [...CONFIG.prizes].sort((a, b) => a.tier - b.tier).map(p => `
    <div><span class="s">${needsAll(p) ? 'הכל' : p.minScore ? p.minScore + '+' : ''}</span><span><b>${p.name}</b> <span class="d">${p.desc}</span></span></div>`).join('');
  $('#secs').textContent = `${CONFIG.gameSeconds} שניות`;
}

function renderResult(p, prefix) {
  const pr = prizeByTier(p.tier);
  storyBlob = CONFIG.showShare ? makeStoryImage(pr).catch(e => { console.error(e); return null; }) : null;
  const charm = $(prefix === 'a' ? '#aCharm' : '#prizeCharm');
  charm.className = 'charm big' + (pr.tier === 1 ? ' star' : '');
  charm.innerHTML = icon('gift');
  const left = store.attemptsLeft(p);
  const leftText = left === 1 ? 'נשאר ניסיון אחד' : `נשארו ${left} ניסיונות`;
  const retryBtn = $(prefix === 'a' ? '#aRetryBtn' : '#retryBtn');
  retryBtn.hidden = left <= 0;
  retryBtn.textContent = `עוד ניסיון · ${leftText}`;
  if (prefix === 'a') {
    $('#aPrize').hidden = false; $('#aShareBtn').hidden = !CONFIG.showShare;
    $('#aWaText').textContent = 'שלחי לרעות בוואטסאפ';
    $('#alreadySub').innerHTML = left > 0
      ? `שיחקת ${p.attempts} מתוך ${CONFIG.maxAttempts} ניסיונות.<br>ההטבה שלך כרגע:`
      : `ניצלת את כל ${CONFIG.maxAttempts} הניסיונות.<br>הנה ההטבה שלך:`;
    $('#alreadyTitle').textContent = `כבר שיחקת, ${firstName(p.name)}`;
    $('#aName').textContent = pr.name;
    $('#aDesc').textContent = pr.desc;
    $('#aCode').textContent = p.code;
    $('#aWaBtn').href = waLink(p);
  } else {
    // המתנה תמיד לפי התוצאה הכי טובה מכל הניסיונות (p.tier / p.score)
    const scores = p.scores?.length ? p.scores : [p.score ?? 0];
    const s = scores[scores.length - 1];
    const prevBest = scores.length > 1 ? Math.max(...scores.slice(0, -1)) : null;
    const line = s >= maxScore() ? `מושלם! תפסת את כל הפריטים · ${s} נקודות` : `צברת ${s} נקודות`;
    let html = `ניסיון ${p.attempts} מתוך ${CONFIG.maxAttempts} · ${line}`;
    if (prevBest != null && s > prevBest) html += `<br><span class="bestline">שיפרת את התוצאה! 🎉</span>`;
    else if (prevBest != null) html += `<br><span class="bestline">הפעם לא היה שיפור – נשארת עם התוצאה הכי טובה שלך: ${p.score}</span>`;
    $('#caughtText').innerHTML = html;
    $('#prizeLabel').textContent = scores.length > 1 ? `ההטבה שלך · לפי התוצאה הכי טובה (${p.score} נקודות)` : 'ההטבה שלך';
    $('#congrats').textContent = `מזל טוב, ${firstName(p.name)}`;
    $('#prizeName').textContent = pr.name;
    $('#prizeDesc').textContent = pr.desc;
    $('#prizeCode').textContent = p.code;
    $('#waBtn').href = waLink(p);
    startPetals();
  }
}

// הטלפון כבר שיחק ממכשיר אחר – לא מציגים פרטים (הם שמורים אצל רעות)
function renderElsewhere(name, phone) {
  $('#alreadyTitle').textContent = 'כבר שיחקת עם המספר הזה';
  $('#alreadySub').innerHTML = 'אפשר להמשיך את הניסיונות רק מהטלפון ומהדפדפן שבהם התחלת.<br>ההטבה שלך שמורה אצל רעות 🤍';
  $('#aPrize').hidden = true; $('#aShareBtn').hidden = true; $('#aRetryBtn').hidden = true;
  $('#aWaText').textContent = 'כתבי לרעות בוואטסאפ';
  const text = `היי רעות! 🤍
שיחקתי במשחק העשור
שם: ${name}
טלפון: ${phone}`;
  $('#aWaBtn').href = `https://wa.me/${CONFIG.reutWhatsapp}?text=${encodeURIComponent(text)}`;
  show('s-already');
}

const sleep = (ms) => new Promise(r => setTimeout(r, ms));
async function retry(fn, tries = 4) {
  for (let i = 1; ; i++) {
    try { return await fn(); }
    catch (e) { if (e instanceof AlreadyPlayed || i >= tries) throw e; await sleep(1200 * i); }
  }
}
const netError = () => alert('יש בעיה בחיבור לאינטרנט. בדקי את החיבור ונסי שוב');

function startPetals() {
  const box = $('#petals'); box.innerHTML = '';
  for (let i = 0; i < 18; i++) {
    const s = document.createElement('span');
    const pearl = i % 3 === 2;
    const w = pearl ? 4 + Math.random() * 3 : 7 + Math.random() * 6;
    s.style.cssText = `left:${Math.random() * 100}%;width:${w}px;height:${pearl ? w : w * 1.5}px;`
      + (pearl ? 'border-radius:50%;background:radial-gradient(circle at 35% 35%,#fff,#EADFD4 70%,#D9CBBE);'
               : `border-radius:50% 0 50% 0;background:${i % 2 ? '#F4E4DE' : '#EBD3CB'};opacity:${.55 + Math.random() * .4};`)
      + `--drift:${(Math.random() - .5) * 80}px;--spin:${Math.random() * 540 - 270}deg;`
      + `animation-duration:${7 + Math.random() * 6}s;animation-delay:${-Math.random() * 10}s;`;
    box.appendChild(s);
  }
}

async function onShare(btn) {
  if (!me?.tier) return;
  btn.disabled = true;
  try {
    const blob = (await storyBlob) || await makeStoryImage(prizeByTier(me.tier));
    const shared = await shareImage(blob);
    if (!shared) {
      const url = URL.createObjectURL(blob);
      $('#storyImg').src = url;
      $('#storyDownload').href = url;
      $('#storyModal').hidden = false;
    }
  } catch (e) { console.error(e); alert('לא הצלחנו ליצור את התמונה, נסי שוב'); }
  finally { btn.disabled = false; }
}

// ---------- זרימה ----------
async function start() {
  try { await startFlow(); }
  catch (e) {
    // מידע ישן או פגום במכשיר לא יתקע את המשחק – מתחילים מההרשמה
    console.error(e); loading(false); store.forgetMe(); me = null; show('s-register');
  }
}
async function startFlow() {
  store.warmup();
  me = await store.currentPlayer();
  if (me?.test && !isDev) { store.forgetMe(); me = null; } // משחקי בדיקה לא נגררים למצב אמיתי
  if (me?.id) {
    // מסנכרנים עם השרת: אם רעות איפסה את המשתתפת בדף הניהול – מתחילים מחדש עם 3 ניסיונות
    loading(true);
    try {
      const fresh = await store.refresh(me);
      me = fresh || store.draft({ name: me.name, phone: me.phone, weddingDate: me.weddingDate, consent: me.consent, test: me.test });
    } finally { loading(false); }
  }
  if (me?.id && me.finished < me.attempts) {
    // ניסיון התחיל אבל לא נשמרה תוצאה (רענון / סגירה באמצע). אם הניקוד נשמר במכשיר – משתמשים בו, אחרת 0
    loading(true);
    const pend = me.pending?.attempt === me.attempts ? me.pending : null;
    try { me = await retry(() => store.finish(me, pend?.score ?? 0, pend?.count ?? 0, !pend)); }
    catch (e) { console.error(e); netError(); return; }
    finally { loading(false); }
  }
  if (me?.tier) { renderResult(me, 'a'); return show('s-already'); }
  show(me ? 's-howto' : 's-register');
}

async function onRegister(e) {
  e.preventDefault();
  const f = e.target, err = $('#regErr');
  const name = f.name.value.trim(), phone = normalizePhone(f.phone.value);
  err.textContent = '';
  if (name.length < 2) return (err.textContent = 'נא למלא שם מלא');
  if (!/^05\d{8}$/.test(phone)) return (err.textContent = 'נא למלא מספר נייד תקין');
  loading(true);
  try {
    const r = await retry(() => store.lookup(phone, isDev));
    if (r.status === 'elsewhere') return renderElsewhere(name, phone);
    if (r.status === 'mine') {
      me = r.player;
      if (me.id && me.finished < me.attempts) me = await retry(() => store.finish(me, 0, 0, true));
      if (me.tier) { renderResult(me, 'a'); return show('s-already'); }
    } else {
      me = store.draft({ name, phone, weddingDate: f.weddingDate.value, consent: f.consent.checked, test: isDev });
    }
    show('s-howto');
  } catch (e) { console.error(e); err.textContent = 'יש בעיה בחיבור. נסי שוב בעוד רגע'; }
  finally { loading(false); }
}

async function play() {
  // יוצרים את הרשומה לפני שהמשחק מתחיל – מכאן זה נחשב כמשחק
  loading(true);
  try { me = await retry(() => store.startGame(me)); }
  catch (e) {
    if (e instanceof AlreadyPlayed) return renderElsewhere(me.name, me.phone);
    console.error(e); return netError();
  } finally { loading(false); }

  resetZoom();
  show('s-game');
  const field = $('#field'), cd = $('#countdown');
  field.innerHTML = '';
  $('#score').textContent = '0';
  $('#timeLeft').textContent = `0:${String(CONFIG.gameSeconds).padStart(2, '0')}`;
  $('#timerArc').style.strokeDashoffset = 0;
  $('.pill').classList.remove('hurry');
  updateStatus(0, true);

  for (const n of ['3', '2', '1']) {
    cd.innerHTML = `<span>${n}</span>`;
    await new Promise(r => setTimeout(r, 850));
  }
  cd.innerHTML = '';

  runGame({
    field,
    onTick(left, total) {
      const s = Math.ceil(left / 1000);
      $('#timeLeft').textContent = `0:${String(s).padStart(2, '0')}`;
      $('#timerArc').style.strokeDashoffset = 56.55 * (1 - left / total);
      if (s <= 5) $('.pill').classList.add('hurry');
    },
    onCatch({ score }) {
      $('#score').textContent = score;
      updateStatus(score);
    },
    onMiss() {
      if (!missed) { missed = true; updateStatus(lastScore); }
    },
    async onEnd({ score, count }) {
      loading(true);
      me.pending = { score, count, attempt: me.attempts };
      localStorage.setItem('rk10.me', JSON.stringify(me)); // אם החיבור ייפול – התוצאה תישמר בכניסה הבאה
      try {
        me = await retry(() => store.finish(me, score, count));
        renderResult(me, 'r');
        show('s-result');
      } catch (e) { console.error(e); netError(); }
      finally { loading(false); }
    },
  });
}

// שורת "המתנה שלך כרגע" + התקדמות למתנה הבאה
let shownTier = null;
let missed = false, lastScore = 0;
function updateStatus(score, reset = false) {
  if (reset) missed = false;
  lastScore = score;
  $('#status').hidden = !CONFIG.showPrizeStatus;
  if (!CONFIG.showPrizeStatus) return; // לא חושפים את המתנות בזמן המשחק
  const cur = prizeForScore(score), nxt = nextPrize(score, missed);
  const st = $('#status');
  if (reset) shownTier = null;
  $('#statusNow').innerHTML = reset ? 'לחצי על הפריטים שנופלים' : `ההטבה שלך כרגע · <b>${cur ? cur.short : '—'}</b>`;
  const from = cur ? minOf(cur) : 0;
  $('#statusBar').style.width = nxt ? `${Math.min(100, ((score - from) / (minOf(nxt) - from)) * 100)}%` : '100%';
  $('#statusNext').textContent = !nxt ? (missed ? '' : 'הגעת להטבה הכי גדולה!')
    : needsAll(nxt) ? `תפסי את כל הפריטים ל${nxt.short}` : `עוד ${minOf(nxt) - score} נק׳ ל${nxt.short}`;
  if (!reset && cur && cur.tier !== shownTier) {
    shownTier = cur.tier;
    st.classList.remove('bump'); void st.offsetWidth; st.classList.add('bump');
  }
}

// ---------- חסימת הגדלת מסך ----------
// אייפון (ספארי ואינסטגרם) מתעלם מ־user-scalable=no, אז חוסמים את מחוות הצביטה בקוד
function lockZoom() {
  const stop = (e) => e.preventDefault();
  ['gesturestart', 'gesturechange', 'gestureend'].forEach(t => document.addEventListener(t, stop, { passive: false }));
  document.addEventListener('touchmove', e => { if (e.touches.length > 1 || (e.scale && e.scale !== 1)) e.preventDefault(); }, { passive: false });
  document.addEventListener('dblclick', stop, { passive: false });
  // במסך המשחק: כל נגיעה היא רק לחיצה על פריט (התפיסה עצמה נקלטת ב־pointerdown, שקורה לפני touchstart)
  $('#s-game').addEventListener('touchstart', stop, { passive: false });
  // בשאר המסכים: הקשה שנייה מהירה לא מגדילה את המסך
  let last = { t: -1e9, x: 0, y: 0 };
  document.addEventListener('touchend', e => {
    const t = e.changedTouches[0]; if (!t) return;
    const cur = { t: e.timeStamp, x: t.clientX, y: t.clientY };
    const near = Math.abs(cur.x - last.x) < 40 && Math.abs(cur.y - last.y) < 40;
    if (cur.t - last.t < 350 && near && !e.target.closest('input, select, textarea, label')) e.preventDefault();
    last = cur;
  }, { passive: false });
}
// אם בכל זאת המסך מוגדל – מחזירים לגודל רגיל (לפני המשחק)
function resetZoom() {
  if (!window.visualViewport || visualViewport.scale <= 1.01) return;
  const m = document.querySelector('meta[name=viewport]');
  const c = m.getAttribute('content');
  m.setAttribute('content', c.replace(/maximum-scale=[\d.]+/, 'maximum-scale=1.0001'));
  requestAnimationFrame(() => m.setAttribute('content', c));
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
}

// ---------- אתחול ----------
function init() {
  lockZoom();
  fillIcons();
  renderLegend();
  fillConditions();
  const ig = `https://www.instagram.com/${CONFIG.instagram}/`;
  $('#igLink2').href = ig;
  document.querySelectorAll('.ig-follow').forEach(a => { a.href = ig; });

  document.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => {
    if (b.dataset.go === 'start') start();
    if (b.dataset.go === 'play') play();
  }));
  $('#regForm').addEventListener('submit', onRegister);
  $('#shareBtn').hidden = $('#aShareBtn').hidden = !CONFIG.showShare;
  $('#shareBtn').addEventListener('click', e => onShare(e.currentTarget));
  $('#aShareBtn').addEventListener('click', e => onShare(e.currentTarget));
  const again = async () => {
    loading(true);
    try { me = store.nextAttempt(me); show('s-howto'); }
    finally { loading(false); }
  };
  $('#againBtn').addEventListener('click', again);
  // המתנות המיוחדות: לחיצה על הכרטיס פותחת את הסרטונים בגדול
  const giftFull = $('#giftFull'), vSmall = [...document.querySelectorAll('#giftCard video')], vFull = [...giftFull.querySelectorAll('video')];
  const openGift = () => { giftFull.hidden = false; vSmall.forEach(v => v.pause()); vFull.forEach(v => v.play().catch(() => {})); };
  const closeGift = () => { giftFull.hidden = true; vFull.forEach(v => v.pause()); if ($('#s-howto').classList.contains('on')) vSmall.forEach(v => v.play().catch(() => {})); };
  $('#giftCard').addEventListener('click', openGift);
  $('#giftCard').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openGift(); } });
  $('#giftClose').addEventListener('click', closeGift);
  $('#giftPlay').addEventListener('click', () => { closeGift(); play(); });
  const retryAttempt = () => { if (store.attemptsLeft(me) > 0) show('s-howto'); };
  $('#retryBtn').addEventListener('click', retryAttempt);
  $('#aRetryBtn').addEventListener('click', retryAttempt);
  $('#aAgainBtn').addEventListener('click', again);
  $('#storyClose').addEventListener('click', () => { $('#storyModal').hidden = true; });

  const state = campaignState();
  if (isDev) {
    document.querySelectorAll('.dev-only').forEach(b => { b.hidden = false; });
    const badge = document.createElement('div');
    badge.className = 'dev-badge'; badge.textContent = 'מצב בדיקה';
    $('#app').appendChild(badge);
  }
  if (state !== 'open') {
    $('#closedTitle').textContent = state === 'before' ? 'המשחק עוד לא התחיל' : 'המשחק הסתיים';
    $('#closedText').innerHTML = state === 'before'
      ? `משחק העשור נפתח ב־${fmtDate(CONFIG.campaign.start)}.<br>שווה לחזור!`
      : 'תודה לכל הכלות שהשתתפו 🤍<br>נתראה בחתונה';
    return show('s-closed');
  }
  show('s-welcome');
}

init();
