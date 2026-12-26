'use strict';
/**
 * Tiny HTML templating: html`<p>${value}</p>` escapes every interpolated
 * value unless it is already a Safe string (another html`` result or raw()).
 */
const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

class Safe {
  constructor(value) { this.value = value; }
  toString() { return this.value; }
}

const esc = (value) => String(value).replace(/[&<>"']/g, (c) => ENTITIES[c]);
const raw = (value) => new Safe(String(value));

function render(value) {
  if (value === null || value === undefined || value === false || value === true) return '';
  if (value instanceof Safe) return value.value;
  if (Array.isArray(value)) return value.map(render).join('');
  return esc(value);
}

function html(strings, ...values) {
  let out = '';
  for (let i = 0; i < strings.length; i += 1) {
    out += strings[i];
    if (i < values.length) out += render(values[i]);
  }
  return new Safe(out);
}

/** JSON safe to place inside a <script type="application/ld+json"> block. */
const jsonLd = (data) => raw(JSON.stringify(data).replace(/</g, '\\u003c'));

module.exports = { html, raw, esc, jsonLd, Safe };
