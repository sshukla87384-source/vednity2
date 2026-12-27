/** Is the desk open right now, and how do our hours sit in the visitor's own day? */
import { $, $$, el } from './tools.js';

const ZONE = 'Asia/Kolkata'; const OFFSET = 330;
const NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const clock = (minutes) => { const m = ((minutes % 1440) + 1440) % 1440; const h = Math.floor(m / 60); const rest = m % 60; return `${(h + 11) % 12 + 1}${rest ? `:${String(rest).padStart(2, '0')}` : ''}\u00a0${h < 12 ? 'am' : 'pm'}`; };
const toMinutes = (text) => Number(text.slice(0, 2)) * 60 + Number(text.slice(3));
const here = -new Date().getTimezoneOffset();

$$('[data-hours]').forEach((node) => {
  const days = node.dataset.days.split(',').map(Number); const opens = toMinutes(node.dataset.opens); const closes = toMinutes(node.dataset.closes);
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: ZONE, weekday: 'long', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map((p) => [p.type, p.value]));
  const today = NAMES.indexOf(parts.weekday); const now = Number(parts.hour) * 60 + Number(parts.minute); const away = here !== OFFSET ? ', India time' : '';
  const open = days.includes(today) && now >= opens && now < closes;
  if (open) node.textContent = `Open now, until ${clock(closes)}${away}`;
  else if (days.includes(today) && now < opens) node.textContent = `Closed now. Opens today at ${clock(opens)}${away}`;
  else { let next = 1; while (!days.includes((today + next) % 7)) next += 1; node.textContent = `Closed now. Opens ${next === 1 ? 'tomorrow' : NAMES[(today + next) % 7]} at ${clock(opens)}${away}`; }
  node.classList.add(open ? 'is-open' : 'is-closed'); node.hidden = false;
});

const world = $('[data-world]');
if (world) {
  const shift = here - OFFSET; const opens = toMinutes(world.dataset.opens) + shift; const closes = toMinutes(world.dataset.closes) + shift;
  const bar = $('[data-world-bar]', world); const day = [9 * 60, 18 * 60];
  const wrap = (from, to) => { const start = ((from % 1440) + 1440) % 1440; const end = start + (to - from); return end > 1440 ? [[start, 1440], [0, end - 1440]] : [[start, end]]; };
  const strip = (kind, ranges) => { const row = el('div', `day__row day__row--${kind}`); ranges.forEach(([a, b]) => { const part = el('i'); part.style.left = `${a / 14.4}%`; part.style.width = `${(b - a) / 14.4}%`; row.append(part); }); return row; };
  const desk = wrap(opens, closes); const now = new Date(); const minutes = now.getHours() * 60 + now.getMinutes();
  const needle = el('b', 'day__needle'); needle.style.left = `${minutes / 14.4}%`; needle.append(el('span', '', `Now, ${clock(minutes)}`));
  if (minutes > 1080) needle.classList.add('is-late');
  const scale = el('div', 'day__scale'); [0, 6, 12, 18, 24].forEach((h) => { const s = el('span', '', h === 24 ? '' : clock(h * 60)); s.style.left = `${h / 0.24}%`; scale.append(s); });
  bar.replaceChildren(strip('desk', desk), strip('you', [day]), needle, scale);
  const shared = desk.reduce((sum, [a, b]) => sum + Math.max(0, Math.min(b, day[1]) - Math.max(a, day[0])), 0) / 60;
  const line = $('[data-world-line]', world); const days = world.dataset.daysText.replace(/^Every/, 'every');
  if (here === OFFSET) line.textContent = `You and we keep the same clock. Our desk is open ${clock(opens)} to ${clock(closes)}, ${days}.`;
  else if (shared >= 1) line.textContent = `Our desk is open ${clock(opens)} to ${clock(closes)} your time. That is ${Number(shared.toFixed(1))} hours of your working day, ${days}.`;
  else line.textContent = `Our desk is open ${clock(opens)} to ${clock(closes)} your time. You send notes in the evening and find our replies in the morning.`;
}
