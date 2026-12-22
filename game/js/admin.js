import { CONFIG, prizeByTier, fullPrize, maxScore, minOf, needsAll } from './config.js?v=202612221536';
import { icon } from './icons.js?v=202612221536';
import { store, hasFirebase } from './store.js?v=202612221536';

const $ = (s) => document.querySelector(s);
let all = [];      // כל המשחקים (אמיתיים + בדיקות)
let players = [];  // מה שמוצג לפי הסינון

const fmt = (iso) => iso ? new Date(iso).toLocaleString('he-IL', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';
const fmtD = (d) => d ? new Date(d).toLocaleDateString('he-IL') : '';
const maskPhone = (p) => p ? `${p.slice(0, 3)}-${p.slice(3, 6)}-${p.slice(6)}` : '';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const key = (p) => `${p.col}/${p.id}`;

async function load() {
  try { all = await store.listPlayers(); }
  catch (e) {
    if (e.message === 'denied') return denied();
    console.error(e); alert('לא הצלחנו לטעון את הנתונים. נסי לרענן'); return;
  }
  const tests = all.filter(p => p.test).length;
  $('#testsN').textContent = tests;
  if (!load.done) { $('#showTests').checked = Date.now() < Date.parse(CONFIG.campaign.start); load.done = true; } // עד פתיחת המבצע – מציגים גם בדיקות
  render();
}

function render() {
  players = all.filter(p => $('#showTests').checked || !p.test);
  const q = $('#search').value.trim();
  const list = players.filter(p => !q || p.name.includes(q) || p.phone.includes(q.replace(/\D/g, '') || '§') || (p.code || '').includes(q.toUpperCase()));
  $('#stReg').textContent = players.length;
  $('#stPlayed').textContent = players.filter(p => p.tier).length;
  $('#stRedeemed').textContent = players.filter(p => p.redeemed).length;
  const end = Date.parse(CONFIG.campaign.end), start = Date.parse(CONFIG.campaign.start), now = Date.now();
  if (now < start) { $('#stDays').textContent = Math.ceil((start - now) / 864e5); $('#stDaysL').textContent = 'ימים עד הפתיחה'; }
  else if (CONFIG.campaign.end) { $('#stDays').textContent = Math.max(0, Math.ceil((end - now) / 864e5)); }
  else { $('#stDays').textContent = Math.floor((now - start) / 864e5) + 1; $('#stDaysL').textContent = 'ימים מאז הפתיחה'; }

  $('#rows').innerHTML = list.length ? list.map(p => {
    const pr = p.tier ? prizeByTier(p.tier) : null;
    return `<tr>
      <td>${esc(p.name)}${p.test ? ` <span class="testtag">בדיקה${p.attempt > 1 ? ' ' + p.attempt : ''}</span>` : ''}${p.interrupted ? ' <span class="flag" title="המשחק נקטע באמצע (רענון או סגירה)">נקטע</span>' : ''}</td>
      <td class="ltr">${maskPhone(p.phone)}</td>
      <td class="hide-sm muted">${fmtD(p.weddingDate)}</td>
      <td class="muted">${p.playedAt ? fmt(p.playedAt) : 'באמצע משחק'}<div style="font-size:11px">${p.attempts ? `ניסיון ${p.attempts}/${CONFIG.maxAttempts}${p.finished < p.attempts ? ' · משחקת עכשיו' : ''}` : ''}</div></td>
      <td>${pr ? `<span class="ic">${icon('gift')}</span>${pr.name} <span class="muted">${pr.desc}</span>` : ''}</td>
      <td class="mono">${p.code || ''}</td>
      <td class="mono" style="text-align:center">${p.tier ? (p.score ?? '') : ''}${(p.scores?.length > 1 || p.attempts > 1) ? `<div class="tries" title="ניקוד בכל ניסיון">${p.scores.join(' · ')}${p.finished < p.attempts ? ' · …' : ''}</div>` : ''}</td>
      <td>${p.tier ? `<button class="tgl${p.redeemed ? ' on' : ''}" data-key="${esc(key(p))}" title="סימון מימוש">${p.redeemed ? '✓' : ''}</button>` : ''}</td>
      <td><button class="del" data-key="${esc(key(p))}" title="מחיקה (הטלפון יוכל לשחק שוב)">✕</button></td>
    </tr>`;
  }).join('') : `<tr><td colspan="9" class="empty">עוד אין משתתפות</td></tr>`;

  const used = {};
  players.forEach(p => { if (p.tier) used[p.tier] = (used[p.tier] || 0) + 1; });
  const playedN = players.filter(p => p.tier).length || 1;
  $('#stock').innerHTML = CONFIG.prizes.map(pr => {
    const u = used[pr.tier] || 0;
    const pct = (u / playedN) * 100;
    return `<div class="r"><div class="t"><span>${pr.name} <span class="muted">${pr.desc}</span></span><span dir="ltr">${u} · ${Math.round(pct)}%</span></div>
      <div class="bar"><i style="width:${Math.min(100, pct)}%"></i></div><div class="muted" style="font-size:11px;margin-top:2px">${needsAll(pr) ? `רק ניקוד מושלם (${maxScore()})` : pr.minScore ? `מ־${minOf(pr)} נקודות` : 'כל השאר'}</div></div>`;
  }).join('');
  const top = players.filter(p => p.tier && p.score != null)
    .sort((a, b) => b.score - a.score || (a.playedAt || '').localeCompare(b.playedAt || '')).slice(0, 5);
  $('#leaders').innerHTML = top.length ? top.map(p => `<li>${esc(p.name)}${p.test ? ' <span class="testtag">בדיקה</span>' : ''} <span class="s">${p.score}</span>
    <div class="muted" style="font-size:11px"><span dir="ltr">${maskPhone(p.phone)}</span> · ${fmt(p.playedAt)}</div></li>`).join('')
    : '<li class="muted" style="list-style:none">עוד אין תוצאות</li>';
  const scores = players.filter(p => p.tier && p.score != null).map(p => p.score);
  $('#scoreStats').textContent = scores.length
    ? `ממוצע ${Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)} נקודות · שיא ${Math.max(...scores)} · מקסימום אפשרי ${maxScore()}`
    : `מקסימום אפשרי: ${maxScore()} נקודות`;
}

function exportCsv() {
  const head = ['שם', 'טלפון', 'תאריך חתונה', 'מאשרת עדכונים', 'התחילה', 'סיימה', 'מתנה', 'קוד', 'נקודות (הכי טוב)', 'ניסיונות', 'ניקוד בכל ניסיון', 'פריטים שנתפסו', 'מומש', 'בדיקה', 'נקטע'];
  const rows = players.map(p => [p.name, p.phone, fmtD(p.weddingDate), p.consent ? 'כן' : 'לא', fmt(p.startedAt || p.createdAt), fmt(p.playedAt),
    p.tier ? fullPrize(prizeByTier(p.tier)) : '', p.code || '', p.tier ? p.score : '', p.attempts || '', (p.scores || []).join(' / '), p.tier ? p.caught : '', p.redeemed ? 'כן' : 'לא',
    p.test ? 'כן' : '', p.interrupted ? 'כן' : '']);
  const csv = [head, ...rows].map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n');
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `משחק-העשור-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
}

// ---------- כניסה ----------
function showDash() { $('#gate').hidden = true; $('#dash').hidden = false; load(); }
function showGate(msg = '') { $('#dash').hidden = true; $('#gate').hidden = false; $('#gateErr').innerHTML = msg; }
async function denied() {
  const u = await store.adminUser();
  showGate(`החשבון ${esc(u?.email || '')} לא מורשה לצפות בנתונים.<br>הכניסה רק עם החשבון של רעות.`);
  $('#switchUser').hidden = false;
  $('#enter').hidden = true;
}

async function enter() {
  $('#gateErr').textContent = '';
  try {
    await store.adminLogin($('#pw').value);
    showDash();
  } catch (e) {
    if (e.code === 'auth/popup-closed-by-user' || e.code === 'auth/cancelled-popup-request') return;
    console.error(e);
    $('#gateErr').textContent = e.code === 'auth/popup-blocked' ? 'הדפדפן חסם את חלון הכניסה – אפשרי חלונות קופצים ונסי שוב'
      : e.code === 'auth/unauthorized-domain' ? 'הדומיין הזה לא מאושר ב־Firebase (Authorized domains)'
      : (e.message || 'הכניסה נכשלה');
  }
}

if (hasFirebase()) {
  $('#enter').innerHTML = 'כניסה עם Google';
  $('#modeNote').textContent = 'משחקי בדיקה הם משחקים שנכנסו אליהם עם ?dev=1. הם לא נחשבים כמשתתפות אמיתיות.';
} else {
  $('#pw').hidden = false;
  $('#demo').hidden = false; $('#reset').hidden = false;
  $('#modeNote').textContent = 'מצב מקומי: הנתונים נשמרים רק בדפדפן הזה (Firebase עוד לא מחובר).';
}

$('#enter').addEventListener('click', enter);
$('#pw').addEventListener('keydown', e => { if (e.key === 'Enter') enter(); });
$('#switchUser').addEventListener('click', async () => {
  await store.adminLogout(); $('#switchUser').hidden = true; $('#enter').hidden = false; enter();
});
$('#logout').addEventListener('click', async () => { await store.adminLogout(); showGate(); });
$('#search').addEventListener('input', render);
$('#showTests').addEventListener('change', render);
$('#refresh').addEventListener('click', load);
$('#export').addEventListener('click', exportCsv);
$('#demo').addEventListener('click', async () => { await store.addDemo(); load(); });
$('#reset').addEventListener('click', async () => { if (confirm('למחוק את כל הנתונים המקומיים?')) { await store.resetAll(); load(); } });
$('#delTests').addEventListener('click', async () => {
  const n = all.filter(p => p.test).length;
  if (!n) return alert('אין משחקי בדיקה');
  if (!confirm(`למחוק ${n} משחקי בדיקה? משחקים אמיתיים לא יימחקו.`)) return;
  await store.deleteTests(); load();
});
$('#rows').addEventListener('click', async e => {
  const d = e.target.closest('.del');
  if (d) {
    const p = all.find(x => key(x) === d.dataset.key); if (!p) return;
    if (!confirm(`למחוק את המשחק של ${p.name} (${p.phone})?
אחרי המחיקה אפשר יהיה לשחק שוב עם הטלפון הזה.`)) return;
    try { await store.deletePlayer(p); load(); } catch (err) { console.error(err); alert('המחיקה נכשלה'); }
    return;
  }
  const b = e.target.closest('.tgl'); if (!b) return;
  const p = all.find(x => key(x) === b.dataset.key); if (!p) return;
  b.disabled = true;
  try { await store.setRedeemed(p, !p.redeemed); p.redeemed = !p.redeemed; render(); }
  catch (err) { console.error(err); alert('השמירה נכשלה'); b.disabled = false; }
});
if (!hasFirebase()) window.addEventListener('storage', load); // מתעדכן כשמשחקים בטאב אחר

store.adminUser().then(u => { if (u) showDash(); });
