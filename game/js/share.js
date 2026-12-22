// ============================================
// יצירת תמונת סטורי (1080x1920) ושיתוף
// ============================================
import { CONFIG } from './config.js?v=202612221536';
import { iconImage } from './icons.js?v=202612221536';

const C = { bg: '#FBF4EF', card: '#FFFDFA', line: '#E6D8BF', gold: '#BFA06A', rose: '#A87B70', mocha: '#5A4740', text: '#5E504B', muted: '#9A8B85' };

function archPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x, y + r);
  ctx.arc(x + w / 2, y + r, w / 2, Math.PI, 0);
  ctx.lineTo(x + w, y + h);
  ctx.closePath();
}

function pearl(ctx, x, y, r) {
  const g = ctx.createRadialGradient(x - r * .35, y - r * .35, r * .1, x, y, r);
  g.addColorStop(0, '#fff'); g.addColorStop(.7, '#F1E8DF'); g.addColorStop(1, '#DCCDBF');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
}

function spaced(ctx, text, x, y, spacing) {
  if ('letterSpacing' in ctx) { ctx.letterSpacing = spacing + 'px'; ctx.fillText(text, x, y); ctx.letterSpacing = '0px'; return; }
  ctx.fillText(text.split('').join(' '), x, y);
}

export async function makeStoryImage(prize) {
  await Promise.all([
    document.fonts.load('90px "Pinyon Script"'),
    document.fonts.load('110px Bellefair', 'פרס'),
    document.fonts.load('300 44px Heebo', 'זכיתי'),
    document.fonts.load('500 54px "Cormorant Garamond"'),
  ]).catch(() => {});

  const W = 1080, H = 1920;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d');

  ctx.fillStyle = C.bg; ctx.fillRect(0, 0, W, H);

  // קשת
  const ax = 120, ay = 250, aw = W - 240, ah = 1530;
  archPath(ctx, ax, ay, aw, ah, aw / 2);
  ctx.fillStyle = C.card; ctx.fill();
  ctx.strokeStyle = C.line; ctx.lineWidth = 3; ctx.stroke();
  archPath(ctx, ax + 16, ay + 16, aw - 32, ah - 32, (aw - 32) / 2);
  ctx.lineWidth = 1.5; ctx.stroke();

  const cx = W / 2;
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';

  // פפיון
  const bow = await iconImage('bow', 220);
  ctx.drawImage(bow, cx - 90, 380, 180, 180);

  ctx.fillStyle = C.rose; ctx.font = '96px "Pinyon Script"';
  ctx.fillText('Reut Klein', cx, 620);
  ctx.fillStyle = C.gold; ctx.font = '500 30px "Cormorant Garamond"';
  spaced(ctx, 'TEN YEARS OF BRIDES', cx, 680, 9);

  // תליון הפרס
  const cy = 920, r = 175;
  ctx.save();
  ctx.shadowColor = 'rgba(191,160,106,.28)'; ctx.shadowBlur = 50; ctx.shadowOffsetY = 14;
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = prize.tier === 1 ? C.gold : C.line; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  if (prize.tier === 1) { ctx.strokeStyle = C.line; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, r + 14, 0, Math.PI * 2); ctx.stroke(); }
  const ic = await iconImage('gift', 512);
  ctx.drawImage(ic, cx - 120, cy - 125, 240, 240);

  ctx.direction = 'rtl';
  ctx.fillStyle = C.muted; ctx.font = '300 46px Heebo';
  ctx.fillText('זכיתי ב־', cx, 1200);
  ctx.fillStyle = C.rose; ctx.font = '112px Bellefair';
  ctx.fillText(prize.name, cx, 1320);
  ctx.fillStyle = C.text; ctx.font = '300 46px Heebo';
  ctx.fillText(prize.desc, cx, 1395);
  ctx.fillStyle = C.muted; ctx.font = '300 38px Heebo';
  ctx.fillText('במשחק העשור של רעות קליין', cx, 1468);
  ctx.fillStyle = C.rose; ctx.font = '400 34px Heebo';
  ctx.fillText(CONFIG.prizeCondition, cx, 1530);

  // פנינים
  [-2, -1, 0, 1, 2].forEach(i => pearl(ctx, cx + i * 34, 1585, i === 0 ? 11 : 8));

  ctx.direction = 'ltr';
  ctx.fillStyle = C.mocha; ctx.font = '500 56px "Cormorant Garamond"';
  spaced(ctx, '@' + CONFIG.instagram, cx, 1655, 2);
  ctx.direction = 'rtl';
  ctx.fillStyle = C.muted; ctx.font = '300 36px Heebo';
  ctx.fillText('רוצה לשחק? הקישור אצל רעות', cx, 1715);

  return new Promise(res => cv.toBlob(res, 'image/png'));
}

// מנסה לשתף ישירות (טלפון), ואם אי אפשר – מחזיר false כדי להציג את התמונה לשמירה
export async function shareImage(blob) {
  // שיתוף ישיר רק בטלפון. במחשב מציגים את התמונה להורדה.
  if (!matchMedia('(pointer: coarse)').matches) return false;
  const file = new File([blob], 'reut-klein-10.png', { type: 'image/png' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return true; }
    catch (e) { if (e.name === 'AbortError') return true; }
  }
  return false;
}
