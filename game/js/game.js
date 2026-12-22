// ============================================
// מנוע המשחק: פריטים נופלים, לחיצה = נקודות.
// ============================================
import { CONFIG, itemById } from './config.js?v=202612221536';
import { icon } from './icons.js?v=202612221536';

const rand = (a, b) => a + Math.random() * (b - a);
const shuffle = (arr) => { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; };

// כל משחק מקבל בדיוק אותם פריטים (הוגן לכולן), בסדר אקראי
function buildSchedule() {
  const ids = shuffle(CONFIG.items.flatMap(it => Array(it.perGame).fill(it.id)));
  // הפריט הכי מהיר לא נופל ב-2 השניות הראשונות ולא ברצף
  const fastest = [...CONFIG.items].sort((a, b) => a.fallSec - b.fallSec)[0].id;
  for (let i = 0; i < ids.length; i++) {
    if (ids[i] !== fastest) continue;
    if (i < 4 || ids[i - 1] === fastest) {
      const j = ids.findIndex((x, k) => k >= 4 && x !== fastest && ids[k - 1] !== fastest && ids[k + 1] !== fastest);
      if (j >= 0) [ids[i], ids[j]] = [ids[j], ids[i]];
    }
  }
  // הפריטים האחרונים צריכים להספיק ליפול עד סוף הזמן
  const span = CONFIG.gameSeconds * 1000 - 1500;
  const step = span / ids.length;
  return ids.map((id, i) => ({ id, at: 250 + i * step + rand(-step * .25, step * .25) }));
}

export function runGame({ field, onTick, onCatch, onMiss, onEnd }) {
  const W = field.clientWidth, H = field.clientHeight;
  const size = Math.round(Math.max(54, Math.min(74, W * 0.165)));
  const duration = CONFIG.gameSeconds * 1000;
  const schedule = buildSchedule();
  const items = [];
  let elapsed = 0, last = performance.now(), next = 0, running = true, count = 0, score = 0, lastX = -999;

  field.style.setProperty('--size', size + 'px');

  function spawn(id) {
    const def = itemById(id);
    const top = def.points === Math.max(...CONFIG.items.map(i => i.points));
    let x, tries = 0;
    do { x = rand(10, W - size - 10); } while (Math.abs(x - lastX) < size * 1.1 && ++tries < 8);
    lastX = x;
    const el = document.createElement('div');
    el.className = 'item' + (top ? ' fast' : '');
    el.innerHTML = `<div class="charm${top ? ' star' : ''}">${icon(def.id)}<span class="pts">${def.points}</span></div>`;
    field.appendChild(el);
    const it = { el, def, x, y: -size - 10, vy: (H + size * 2) * (CONFIG.speed || 1) / (def.fallSec * 1000), rot: rand(-12, 12), phase: rand(0, 6.28), caught: false, t: 0 };
    el._it = it;
    items.push(it);
    place(it);
  }

  function place(it) {
    const sway = Math.sin(it.t / 380 + it.phase) * 5;
    it.el.style.transform = `translate3d(${it.x + sway}px, ${it.y}px, 0) rotate(${it.rot}deg)`;
  }

  function catchItem(it) {
    if (it.caught || !running) return;
    it.caught = true;
    count++;
    score += it.def.points;
    it.el.classList.add('caught');
    const cx = it.x + size / 2, cy = it.y + size / 2;
    const pop = document.createElement('div');
    pop.className = 'pop' + (it.def.points >= 6 ? ' big' : '');
    pop.innerHTML = `<span dir="ltr">+${it.def.points}</span>`;
    pop.style.left = cx + 'px'; pop.style.top = (cy - size * 0.75) + 'px';
    field.appendChild(pop);
    for (let k = 0; k < 4; k++) {
      const s = document.createElement('div');
      s.className = 'spark';
      s.innerHTML = icon('spark');
      const a = (k / 4) * Math.PI * 2 + rand(-.4, .4), d = size * rand(.6, .85);
      s.style.left = cx + 'px'; s.style.top = cy + 'px';
      s.style.setProperty('--dx', Math.cos(a) * d + 'px');
      s.style.setProperty('--dy', Math.sin(a) * d + 'px');
      field.appendChild(s);
      setTimeout(() => s.remove(), 700);
    }
    setTimeout(() => pop.remove(), 800);
    setTimeout(() => remove(it), 420);
    if (navigator.vibrate) navigator.vibrate(12);
    onCatch?.({ item: it.def, count, score });
  }

  function remove(it) {
    const i = items.indexOf(it);
    if (i >= 0) items.splice(i, 1);
    it.el.remove();
  }

  function onPointer(e) {
    const el = e.target.closest('.item');
    if (el && el._it) { e.preventDefault(); catchItem(el._it); }
  }
  field.addEventListener('pointerdown', onPointer);

  function frame(now) {
    const dt = Math.min(50, now - last); // אם הטאב ברקע – הזמן "נעצר"
    last = now;
    if (running) {
      elapsed += dt;
      while (next < schedule.length && schedule[next].at <= elapsed) spawn(schedule[next++].id);
      for (const it of [...items]) {
        if (it.caught) continue;
        it.t += dt;
        it.y += it.vy * dt;
        place(it);
        if (it.y > H + 10) { remove(it); onMiss?.(it.def); }
      }
      onTick?.(Math.max(0, duration - elapsed), duration);
      if (elapsed >= duration) return finish();
    }
    requestAnimationFrame(frame);
  }

  function finish() {
    running = false;
    field.removeEventListener('pointerdown', onPointer);
    for (const it of [...items]) { it.el.classList.add('fade'); setTimeout(() => remove(it), 400); }
    setTimeout(() => onEnd?.({ score, count }), 700);
  }

  requestAnimationFrame((t) => { last = t; requestAnimationFrame(frame); });
}
