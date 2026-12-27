'use strict';
/** Dates the way a person says them, in India time. */
const ZONE = 'Asia/Kolkata';
const format = (options) => new Intl.DateTimeFormat('en-GB', { timeZone: ZONE, ...options });
const key = (date) => format({ year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
const time = (date) => format({ hour: 'numeric', minute: '2-digit', hour12: true }).format(date).toLowerCase().replace(/^0:/, '12:');

function short(iso, now = new Date()) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  if (key(date) === key(now)) return time(date);
  if (key(date) === key(new Date(now.getTime() - 24 * 3600 * 1000))) return 'Yesterday';
  const year = format({ year: 'numeric' });
  return format({ day: 'numeric', month: 'short', ...(year.format(date) === year.format(now) ? {} : { year: 'numeric' }) }).format(date);
}
const full = (iso) => { const date = new Date(iso); return `${format({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(date)}, ${time(date)}`; };
const stamp = (iso) => { const date = new Date(iso); return `${format({ year: 'numeric' }).format(date)}-${format({ month: '2-digit' }).format(date)}-${format({ day: '2-digit' }).format(date)} ${format({ hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(date)}`; };

const month = (iso) => format({ month: 'long', year: 'numeric' }).format(new Date(iso));

/** Like `short`, but without the hour: today, yesterday, 3 Jan. */
const day = (iso) => { const text = short(iso); return /[ap]m$/.test(text) ? 'today' : text === 'Yesterday' ? 'yesterday' : text; };

module.exports = { month, day, clock: (iso) => time(new Date(iso)), short, full, stamp };
