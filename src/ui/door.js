'use strict';
/**
 * The sign-in pages, for the owner and for clients: a combination padlock in 3D beside one card.
 * `mode: 'open'` shows a closed lock that opens when the details are right; `mode: 'close'` starts
 * open and snaps shut, for someone who is making an account.
 */
const { html, raw, page, brand, input, passwordInput } = require('./tool');
const { asset } = require('./parts');

const tick = ({ name, label, checked = false }) => html`<label class="tick"><input type="checkbox" name="${name}" value="1"${checked ? raw(' checked') : ''}><span>${label}</span></label>`;

const door = ({ title, label, heading, body, home = '/', manifest = '', mode = 'open' }) => page({
  title: `${title} | ${label}`, manifest, className: 'tool--door', script: 'door',
  body: html`<div class="vault" data-vault="${mode}" data-shapes="${asset('3d/lock.bin')}" data-shut="${asset('img/lock/shut.webp')}" data-open="${asset('img/lock/open.webp')}" data-done="${asset('img/lock/done.webp')}" aria-hidden="true"><canvas></canvas></div>
<div class="door"><div class="door__top">${brand(home, 'Vednity home')}</div>
  <div class="door__spot" data-spot><noscript><img src="${asset(`img/lock/${mode === 'open' ? 'shut' : 'open'}.webp`)}" width="900" height="900" alt=""></noscript></div>
  <div class="door__card" data-card><h1 class="big">${heading}</h1>${body}</div>
  <div class="hello" data-hello role="status" hidden><p class="huge" data-hello-title></p><p class="lead" data-hello-text></p></div></div>`,
});

/** The form's own message, for problems that belong to no single box. */
const said = (message, kind = 'bad') => html`<p class="door__said${kind === 'bad' ? '' : ' door__said--good'}" data-said role="alert"${message ? '' : raw(' hidden')}>${message || ''}</p>`;
const meter = html`<p class="meter" data-meter hidden><i></i><i></i><i></i><span data-meter-word></span></p>`;
const keyRow = ({ label, value = '', error }) => html`<div data-key-row>${input({ name: 'key', label, value, errors: { key: error }, attrs: 'autocomplete="off" autocapitalize="none" spellcheck="false" required maxlength="300"' })}</div>`;
const HELP = 'At least 10 characters. Three or four words together work well.';

/** Choosing a password with the key a link carried after its #. */
const choose = ({ action, button, key = '', keyLabel, error = {}, user }) => html`<form class="stack" method="post" action="${action}" data-door-form data-carries-key novalidate>
  <input class="only-read" type="text" name="user" value="${user || ''}" autocomplete="username" tabindex="-1" aria-hidden="true" readonly>
  ${said(error.form)}${keyRow({ label: keyLabel, value: key, error: error.key })}
  ${passwordInput({ name: 'password', label: 'New password', help: HELP, auto: 'new-password', errors: error, dial: true, extra: meter })}
  ${passwordInput({ name: 'again', label: 'The same password again', auto: 'new-password', errors: error, dial: true })}
  <button class="btn btn--big btn--deep" type="submit" data-busy="Saving">${button}</button>
</form>`;

module.exports = { html, raw, door, said, meter, tick, choose, input, passwordInput, HELP };
