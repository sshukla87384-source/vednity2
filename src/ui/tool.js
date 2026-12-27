'use strict';
/** Page frame and form pieces for the private pages: the owner's admin and a client's account. Plain forms, so they work without JavaScript. */
const { html, raw, asset } = require('./parts');
const icons = require('./icons');

const draw = (body) => raw(`<svg class="icon" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</g></svg>`);

const page = ({ title, body, className = '', nav = '', manifest = '', script = 'desk' }) => `<!doctype html>\n${html`<html lang="en-IN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${title}</title>
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#ffffff">
<meta name="color-scheme" content="light">
<link rel="icon" href="${asset('img/favicon.svg')}" type="image/svg+xml">
<link rel="apple-touch-icon" href="${asset('img/apple-touch-icon.png')}">
${manifest ? html`<meta name="apple-mobile-web-app-title" content="Vednity admin"><link rel="manifest" href="${manifest}">` : ''}
<link rel="preload" href="${asset('fonts/special-gothic.woff2')}" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${asset('css/site.css')}">
<link rel="stylesheet" href="${asset('css/desk.css')}">
${script === 'door' ? html`<link rel="stylesheet" href="${asset('css/door.css')}">` : ''}
<script type="module" src="${asset(`js/${script}.js`)}"></script>
</head>
<body class="tool ${className}">
<a class="skip" href="#main">Skip to content</a>
${nav}
<main id="main">${body}</main>
</body>
</html>`}`;

const brand = (href, label) => html`<a class="brand" href="${href}" aria-label="${label}">${icons.mark}<span class="brand__name">Vednity</span></a>`;

/** A signed-in page: bar, tabs (at the bottom on phones) and the notice after something was done. */
const desk = ({ home, label, tabs, tab, counts = {}, notices = {}, notice, title, body, manifest }) => {
  const waiting = Object.values(counts).reduce((sum, n) => sum + n, 0);
  return page({
    title: `${waiting ? `(${waiting}) ` : ''}${title} | ${label}`,
    manifest,
    className: `tool--${tabs.length}`,
    nav: html`<header class="bar"><div class="desk bar__row">${brand(home, label)}
    <nav class="tabs" aria-label="${label}"><ul>${tabs.map((t) => html`<li><a href="${t.href}"${t.id === tab ? raw(' aria-current="page"') : ''}>${t.icon}<span>${t.label}</span>${counts[t.id] ? html`<b class="tabs__count">${counts[t.id]}<span class="only-read"> new</span></b>` : ''}</a></li>`)}</ul></nav>
    <a class="bar__site" href="/">See website</a></div></header>`,
    body: html`<div class="desk">${notices[notice] ? html`<p class="notice" role="status">${notices[notice]}</p>` : ''}${body}</div>`,
  });
};

const token = (csrf) => html`<input type="hidden" name="csrf" value="${csrf}">`;
const problem = (errors, key) => html`<p class="error" id="error-${key}" data-error="${key}">${errors[key] || ''}</p>`;

function input({ name, label, note = '', value = '', errors = {}, type = 'text', attrs = '', help = '' }) {
  return html`<div class="row-field"><label class="label" for="f-${name}">${label}${note ? html` <span class="label__note">${note}</span>` : ''}</label>
  ${help ? html`<p class="fine" id="help-${name}">${help}</p>` : ''}
  <input class="field" id="f-${name}" name="${name}" type="${type}" value="${value}" ${raw(attrs)}${errors[name] ? raw(' aria-invalid="true"') : ''} aria-describedby="${help ? `help-${name} ` : ''}error-${name}">${problem(errors, name)}</div>`;
}
/** `dial` rolls each character in like the number wheel of a lock. */
const passwordInput = ({ name, label, help = '', errors = {}, auto, dial = false, extra = '' }) => html`<div class="row-field"><label class="label" for="f-${name}">${label}</label>
  ${help ? html`<p class="fine" id="help-${name}">${help}</p>` : ''}
  <div class="secret"><input class="field" id="f-${name}" name="${name}" type="password" autocomplete="${auto}" autocapitalize="none" spellcheck="false" required maxlength="200"${dial ? raw(' data-dial') : ''}${errors[name] ? raw(' aria-invalid="true"') : ''} aria-describedby="${help ? `help-${name} ` : ''}error-${name}"><button class="secret__show" type="button" data-show="f-${name}" hidden>Show</button></div>${extra}${problem(errors, name)}</div>`;

module.exports = { html, raw, icons, draw, page, desk, brand, token, problem, input, passwordInput };
