'use strict';
/** The admin's page frame and the form pieces its pages share. Plain forms: everything but photo upload works without JavaScript. */
const { html, raw, asset } = require('../ui/parts');
const icons = require('../ui/icons');

const draw = (body) => raw(`<svg class="icon" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</g></svg>`);
const TABS = [
  { id: 'enquiries', href: '/admin', label: 'Enquiries', icon: draw('<path d="M4 5.5h16v11H10l-4.5 3.8v-3.8H4z"/><path d="M8 9.5h8M8 12.7h5"/>') },
  { id: 'work', href: '/admin/work', label: 'Work', icon: draw('<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><path d="M4 16l4.5-4.3 3.4 3.1 3-2.6 5 4.4"/><circle cx="15.8" cy="9" r="1.2"/>') },
  { id: 'site', href: '/admin/site', label: 'Site', icon: draw('<path d="M4 7.5h9M18 7.5h2M4 16.5h2M11 16.5h9"/><circle cx="15.5" cy="7.5" r="2.3"/><circle cx="8.5" cy="16.5" r="2.3"/>') },
  { id: 'account', href: '/admin/account', label: 'Account', icon: draw('<circle cx="12" cy="8.3" r="3.8"/><path d="M4.8 20c.7-3.9 3.6-6 7.2-6s6.500 2.100 7.200 6"/>') },
];

const NOTICES = {
  saved: 'Saved. The website shows it now.',
  noted: 'Saved.',
  erased: 'Erased.',
  restored: 'Moved to your enquiries.',
  published: 'Saved. It is on your Work page now.',
  hidden: 'Saved. Visitors cannot see it yet.',
  front: 'It is first on your Work page now.',
  email: 'Saved. Use the new email the next time you sign in.',
  password: 'Password changed. Other devices are signed out.',
  others: 'Other devices are signed out.',
  mail: 'Mailbox saved. Send yourself a test to be sure.',
  unmailed: 'Mailbox removed. Enquiries still arrive here.',
};

const page = ({ title, body, className = '', nav = '' }) => `<!doctype html>\n${html`<html lang="en-IN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${title}</title>
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#ffffff">
<meta name="color-scheme" content="light">
<meta name="apple-mobile-web-app-title" content="Vednity admin">
<link rel="icon" href="${asset('img/favicon.svg')}" type="image/svg+xml">
<link rel="apple-touch-icon" href="${asset('img/apple-touch-icon.png')}">
<link rel="manifest" href="/admin/app.webmanifest">
<link rel="stylesheet" href="${asset('css/site.css')}">
<link rel="stylesheet" href="${asset('css/admin.css')}">
<script type="module" src="${asset('js/admin.js')}"></script>
</head>
<body class="admin ${className}">
<a class="skip" href="#main">Skip to content</a>
${nav}
<main id="main">${body}</main>
</body>
</html>`}`;

const brand = (href) => html`<a class="brand" href="${href}" aria-label="Vednity admin">${icons.mark}<span class="brand__name">Vednity</span></a>`;

/** A page behind the sign-in. */
const shell = ({ title, tab, body, notice, fresh = 0 }) => page({
  title: `${fresh ? `(${fresh}) ` : ''}${title} | Vednity admin`,
  nav: html`<header class="bar"><div class="desk bar__row">${brand('/admin')}
    <nav class="tabs" aria-label="Admin"><ul>${TABS.map((t) => html`<li><a href="${t.href}"${t.id === tab ? raw(' aria-current="page"') : ''}>${t.icon}<span>${t.label}</span>${t.id === 'enquiries' && fresh ? html`<b class="tabs__count">${fresh}<span class="only-read"> new</span></b>` : ''}</a></li>`)}</ul></nav>
    <a class="bar__site" href="/" target="_blank" rel="noopener">See website</a></div></header>`,
  body: html`<div class="desk">${NOTICES[notice] ? html`<p class="notice" role="status">${NOTICES[notice]}</p>` : ''}${body}</div>`,
});

/** The sign-in and setup pages: one card on its three shadows. */
const door = ({ title, body }) => page({ title: `${title} | Vednity admin`, className: 'admin--door', body: html`<div class="door">${brand('/')}<div class="door__card">${body}</div></div>` });

const token = (csrf) => html`<input type="hidden" name="csrf" value="${csrf}">`;
const problem = (errors, key) => html`<p class="error" id="error-${key}">${errors[key] || ''}</p>`;

function input({ name, label, note = '', value = '', errors = {}, type = 'text', attrs = '', help = '' }) {
  return html`<div class="row-field"><label class="label" for="f-${name}">${label}${note ? html` <span class="label__note">${note}</span>` : ''}</label>
  ${help ? html`<p class="fine" id="help-${name}">${help}</p>` : ''}
  <input class="field" id="f-${name}" name="${name}" type="${type}" value="${value}" ${raw(attrs)}${errors[name] ? raw(' aria-invalid="true"') : ''} aria-describedby="${help ? `help-${name} ` : ''}error-${name}">${problem(errors, name)}</div>`;
}
const passwordInput = ({ name, label, help = '', errors = {}, auto }) => html`<div class="row-field"><label class="label" for="f-${name}">${label}</label>
  ${help ? html`<p class="fine" id="help-${name}">${help}</p>` : ''}
  <div class="secret"><input class="field" id="f-${name}" name="${name}" type="password" autocomplete="${auto}" autocapitalize="none" spellcheck="false" required maxlength="200"${errors[name] ? raw(' aria-invalid="true"') : ''} aria-describedby="${help ? `help-${name} ` : ''}error-${name}"><button class="secret__show" type="button" data-show="f-${name}" hidden>Show</button></div>${problem(errors, name)}</div>`;

module.exports = { html, raw, icons, shell, door, token, problem, input, passwordInput };
