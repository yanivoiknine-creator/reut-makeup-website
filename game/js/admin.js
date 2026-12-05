import { CONFIG, prizeByTier, fullPrize, maxScore, minOf, needsAll } from './config.js';
import { icon } from './icons.js';
import { store } from './store.js';

const $ = (s) => document.querySelector(s);
let players = [];

const fmt = (iso) => iso ? new Date(iso).toLocaleString('he-IL', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';
const fmtD = (d) => d ? new Date(d).toLocaleDateString('he-IL') : '';
const maskPhone = (p) => p ? `${p.slice(0, 3)}-${p.slice(3, 6)}-${p.slice(6)}` : '';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

async function load() {
  players = await store.listPlayers();
  render();
}

function render() {
  const q = $('#search').value.trim();
  const list = players.filter(p => !q || p.name.includes(q) || p.phone.includes(q.replace(/\D/g, '') || '§') || (p.code || '').includes(q.toUpperCase()));
  $('#stReg').textContent = players.length;
  $('#stPlayed').textContent = players.filter(p => p.tier).length;
  $('#stRedeemed').textContent = players.filter(p => p.redeemed).length;
  const end = Date.parse(CONFIG.campaign.end), start = Date.parse(CONFIG.campaign.start), now = Date.now();
  if (now < start) { $('#stDays').textContent = Math.ceil((start - now) / 864e5); $('#stDaysL').textContent = 'ימים עד הפתיחה'; }
  else { $('#stDays').textContent = Math.max(0, Math.ceil((end - now) / 864e5)); }

  $('#rows').innerHTML = list.length ? list.map(p => {
    const pr = p.tier ? prizeByTier(p.tier) : null;
    return `<tr>
      <td>${esc(p.name)}${p.test ? ` <span class="testtag">בדיקה${p.attempt > 1 ? ' ' + p.attempt : ''}</span>` : ''}</td>
      <td class="ltr">${maskPhone(p.phone)}</td>
      <td class="hide-sm muted">${fmtD(p.weddingDate)}</td>
      <td class="muted">${p.playedAt ? fmt(p.playedAt) : '<span class="muted">עוד לא שיחקה</span>'}</td>
      <td>${pr ? `<span class="ic">${icon('gift')}</span>${pr.name} <span class="muted">${pr.desc}</span>` : ''}</td>
      <td class="mono">${p.code || ''}</td>
      <td class="mono" style="text-align:center">${p.tier ? (p.score ?? '') : ''}</td>
      <td>${p.tier ? `<button class="tgl${p.redeemed ? ' on' : ''}" data-id="${p.id}" title="סימון מימוש">${p.redeemed ? '✓' : ''}</button>` : ''}</td>
    </tr>`;
  }).join('') : `<tr><td colspan="8" class="empty">עוד אין משתתפות</td></tr>`;

  const used = {};
  players.forEach(p => { if (p.tier) used[p.tier] = (used[p.tier] || 0) + 1; });
  const playedN = players.filter(p => p.tier).length || 1;
  $('#stock').innerHTML = CONFIG.prizes.map(pr => {
    const u = used[pr.tier] || 0;
    const pct = pr.stock ? (u / pr.stock) * 100 : (u / playedN) * 100;
    const right = pr.stock ? `${u} / ${pr.stock}` : `${u} · ${Math.round((u / playedN) * 100)}%`;
    return `<div class="r"><div class="t"><span>${pr.name} <span class="muted">${pr.desc}</span></span><span dir="ltr">${right}</span></div>
      <div class="bar"><i style="width:${Math.min(100, pct)}%"></i></div><div class="muted" style="font-size:11px;margin-top:2px">${needsAll(pr) ? `רק ניקוד מושלם (${maxScore()})` : pr.minScore ? `מ־${minOf(pr)} נקודות` : 'כל השאר'}</div></div>`;
  }).join('');
  const scores = players.filter(p => p.tier && p.score != null).map(p => p.score);
  $('#scoreStats').textContent = scores.length
    ? `ממוצע ${Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)} נקודות · שיא ${Math.max(...scores)} · מקסימום אפשרי ${maxScore()}`
    : `מקסימום אפשרי: ${maxScore()} נקודות`;
}

function exportCsv() {
  const head = ['שם', 'טלפון', 'תאריך חתונה', 'מאשרת עדכונים', 'נרשמה', 'שיחקה', 'מתנה', 'קוד', 'נקודות', 'פריטים שנתפסו', 'מומש'];
  const rows = players.map(p => [p.name, p.phone, fmtD(p.weddingDate), p.consent ? 'כן' : 'לא', fmt(p.createdAt), fmt(p.playedAt),
    p.tier ? fullPrize(prizeByTier(p.tier)) : '', p.code || '', p.tier ? p.score : '', p.tier ? p.caught : '', p.redeemed ? 'כן' : 'לא']);
  const csv = [head, ...rows].map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n');
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `משחק-העשור-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
}

async function addDemo() {
  const names = ['נועה כהן', 'שירה לוי', 'מאיה דהן', 'יעל ברק', 'טל אברהם', 'הדר מזרחי', 'רוני פרץ', 'עדי שמש', 'ליאן גולן', 'אור ביטון', 'תמר אזולאי', 'דנה רוזן', 'מיכל חדד', 'אגם סער', 'ענבל קליין'];
  for (const n of names) {
    const phone = '05' + Math.floor(10000000 + Math.random() * 89999999);
    const p = await store.register({ name: n, phone, weddingDate: `2027-0${1 + Math.floor(Math.random() * 9)}-1${Math.floor(Math.random() * 9)}`, consent: Math.random() > .2 });
    const score = Math.max(5, Math.min(maxScore(), Math.round(60 + (Math.random() + Math.random() + Math.random() - 1.5) * 40)));
    await store.claimPrize(p.id, score, Math.round(score / 3));
    if (Math.random() < .3) await store.setRedeemed(p.id, true);
  }
  load();
}

function enter() {
  if ($('#pw').value === CONFIG.adminPassword) {
    sessionStorage.setItem('rk10.admin', '1');
    $('#gate').hidden = true; $('#dash').hidden = false; load();
  } else $('#gateErr').textContent = 'סיסמה שגויה';
}

$('#enter').addEventListener('click', enter);
$('#pw').addEventListener('keydown', e => { if (e.key === 'Enter') enter(); });
$('#search').addEventListener('input', render);
$('#refresh').addEventListener('click', load);
$('#export').addEventListener('click', exportCsv);
$('#demo').addEventListener('click', addDemo);
$('#reset').addEventListener('click', async () => { if (confirm('למחוק את כל הנתונים המקומיים?')) { await store.resetAll(); load(); } });
$('#rows').addEventListener('click', async e => {
  const b = e.target.closest('.tgl'); if (!b) return;
  await store.setRedeemed(b.dataset.id, !b.classList.contains('on'));
  load();
});
window.addEventListener('storage', load); // מתעדכן כשמשחקים בטאב אחר

if (sessionStorage.getItem('rk10.admin')) { $('#gate').hidden = true; $('#dash').hidden = false; load(); }
