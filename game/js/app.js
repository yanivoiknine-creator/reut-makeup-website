// ============================================
// ניהול המסכים והזרימה
// ============================================
import { CONFIG, prizeByTier, fullPrize, prizeForScore, nextPrize, minOf, needsAll, maxScore } from './config.js';
import { icon } from './icons.js';
import { store, normalizePhone } from './store.js';
import { runGame } from './game.js';
import { makeStoryImage, shareImage } from './share.js';

const $ = (s) => document.querySelector(s);
let me = null; // השחקנית הנוכחית
let isDev = false; // מצב בדיקה (?dev=1): עוקף תאריכים ומאפשר לשחק שוב ושוב
let storyBlob = null; // תמונת הסטורי נוצרת מראש, כדי שהשיתוף יקרה מיד בלחיצה (חשוב באייפון)

// ---------- כלים ----------
function show(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.toggle('on', s.id === id));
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
  if (now < Date.parse(CONFIG.campaign.start)) return 'before';
  if (now > Date.parse(CONFIG.campaign.end)) return 'after';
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
  $('#ladder').innerHTML = '<p class="ladder-title">המתנות לפי נקודות</p>'
    + [...CONFIG.prizes].sort((a, b) => a.tier - b.tier).map(p => `
    <div><span class="s">${needsAll(p) ? 'הכל' : p.minScore ? p.minScore + '+' : ''}</span><span><b>${p.name}</b> <span class="d">${p.desc}</span></span></div>`).join('');
  $('#secs').textContent = `${CONFIG.gameSeconds} שניות`;
}

function renderResult(p, prefix) {
  const pr = prizeByTier(p.tier);
  storyBlob = makeStoryImage(pr).catch(e => { console.error(e); return null; });
  const charm = $(prefix === 'a' ? '#aCharm' : '#prizeCharm');
  charm.className = 'charm big' + (pr.tier === 1 ? ' star' : '');
  charm.innerHTML = icon('gift');
  if (prefix === 'a') {
    $('#alreadyTitle').textContent = `כבר שיחקת, ${firstName(p.name)}`;
    $('#aName').textContent = pr.name;
    $('#aDesc').textContent = pr.desc;
    $('#aCode').textContent = p.code;
    $('#aWaBtn').href = waLink(p);
  } else {
    $('#caughtText').textContent = p.score >= maxScore() ? `מושלם! תפסת את כל הפריטים · ${p.score} נקודות` : `צברת ${p.score ?? 0} נקודות`;
    $('#congrats').textContent = `מזל טוב, ${firstName(p.name)}`;
    $('#prizeName').textContent = pr.name;
    $('#prizeDesc').textContent = pr.desc;
    $('#prizeCode').textContent = p.code;
    $('#waBtn').href = waLink(p);
    startPetals();
  }
}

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
  me = await store.currentPlayer();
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
    const existing = await store.findPlayer(phone);
    me = existing || await store.register({ name, phone, weddingDate: f.weddingDate.value, consent: f.consent.checked, test: isDev });
    store.rememberMe(me.id);
    if (me.tier) { renderResult(me, 'a'); show('s-already'); }
    else show('s-howto');
  } finally { loading(false); }
}

async function play() {
  show('s-game');
  const field = $('#field'), cd = $('#countdown');
  field.innerHTML = '';
  $('#score').textContent = '0';
  $('#timeLeft').textContent = `0:${String(CONFIG.gameSeconds).padStart(2, '0')}`;
  $('#timerArc').style.strokeDashoffset = 0;
  $('.pill').classList.remove('hurry');
  updateStatus(0, true);

  await store.markStarted(me.id);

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
      try {
        me = await store.claimPrize(me.id, score, count);
        renderResult(me, 'r');
        show('s-result');
      } finally { loading(false); }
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
  $('#statusNow').innerHTML = reset ? 'לחצי על הפריטים שנופלים' : `המתנה שלך כרגע · <b>${cur ? cur.short : '—'}</b>`;
  const from = cur ? minOf(cur) : 0;
  $('#statusBar').style.width = nxt ? `${Math.min(100, ((score - from) / (minOf(nxt) - from)) * 100)}%` : '100%';
  $('#statusNext').textContent = !nxt ? (missed ? '' : 'הגעת למתנה הכי גדולה!')
    : needsAll(nxt) ? `תפסי את כל הפריטים ל${nxt.short}` : `עוד ${minOf(nxt) - score} נק׳ ל${nxt.short}`;
  if (!reset && cur && cur.tier !== shownTier) {
    shownTier = cur.tier;
    st.classList.remove('bump'); void st.offsetWidth; st.classList.add('bump');
  }
}

// ---------- אתחול ----------
function init() {
  fillIcons();
  renderLegend();
  fillConditions();
  $('#endText').textContent = `עד ${fmtDate(CONFIG.campaign.end)}`;
  const ig = `https://www.instagram.com/${CONFIG.instagram}/`;
  $('#igLink2').href = ig;

  document.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => {
    if (b.dataset.go === 'start') start();
    if (b.dataset.go === 'play') play();
  }));
  $('#regForm').addEventListener('submit', onRegister);
  $('#shareBtn').addEventListener('click', e => onShare(e.currentTarget));
  $('#aShareBtn').addEventListener('click', e => onShare(e.currentTarget));
  const again = async () => {
    loading(true);
    try { me = await store.newAttempt(me.id); store.rememberMe(me.id); show('s-howto'); }
    finally { loading(false); }
  };
  $('#againBtn').addEventListener('click', again);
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
