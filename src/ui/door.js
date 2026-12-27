'use strict';
/**
 * The sign-in pages, for the owner and for clients: a combination padlock in 3D beside one card.
 * `mode: 'open'` shows a closed lock that opens when the details are right; `mode: 'close'` starts
 * open and snaps shut, for someone who is making an account.
 */
const { html, raw, page, brand, input, passwordInput } = require('./tool');
const { asset } = require('./parts');
const { whatsappLink } = require('../config');

/** `need`: what to say when it has to be ticked and is not. */
const tick = ({ name, label, checked = false, need = '', error = '' }) => html`<label class="tick"><input type="checkbox" name="${name}" value="1"${checked ? raw(' checked') : ''}${need ? html` required data-need="${need}" aria-describedby="error-${name}"` : ''}><span>${label}</span></label>${need ? html`<p class="error" id="error-${name}" data-error="${name}">${error || ''}</p>` : ''}`;

/** Six number wheels over one ordinary box, so typing, pasting and the phone's own "fill in the code" all work. */
const codeInput = ({ error = '' } = {}) => html`<div class="row-field"><label class="label" for="f-code">The six digits</label>
  <div class="wheels" data-wheels><input class="wheels__box field" id="f-code" name="code" type="text" inputmode="numeric" pattern="[0-9 ]*" autocomplete="one-time-code" maxlength="6" required aria-describedby="error-code"${error ? raw(' aria-invalid="true"') : ''}></div>
  <p class="error" id="error-code" data-error="code" role="alert">${error}</p></div>`;

/** The words and the form inside the card. On its own it can also replace the card of a page that is open. */
const card = ({ heading, body }) => html`<h1 class="big" tabindex="-1">${heading}</h1>${body}`;

const door = ({ title, label, heading, body, home = '/', manifest = '', mode = 'open' }) => page({
  title: `${title} | ${label}`, manifest, className: 'tool--door', script: 'door',
  body: html`<div class="vault" data-vault="${mode}" data-shapes="${asset('3d/lock.bin')}" data-shut="${asset('img/lock/shut.webp')}" data-open="${asset('img/lock/open.webp')}" data-done="${asset('img/lock/done.webp')}" aria-hidden="true"><canvas></canvas></div>
<div class="door"><div class="door__top">${brand(home, 'Vednity home')}</div>
  <div class="door__spot" data-spot><noscript><img src="${asset(`img/lock/${mode === 'open' ? 'shut' : 'open'}.webp`)}" width="900" height="900" alt=""></noscript></div>
  <div class="door__card" data-card>${card({ heading, body })}</div>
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
  ${passwordInput({ name: 'password', label: 'New password', help: HELP, auto: 'new-password', errors: error, extra: meter })}
  ${passwordInput({ name: 'again', label: 'The same password again', auto: 'new-password', errors: error })}
  <button class="btn btn--big btn--deep" type="submit" data-busy="Saving">${button}</button>
</form>`;

/** The step after the email is on its way. `wait`: seconds until it can be sent again. */
const WHY = {
  join: ['Type them here and your account is made.', 'Make my account'],
  verify: ['Type them here once, so we know the address is yours.', 'Open my account'],
  check: ['We do this when a sign-in looks unusual, for example on a new device.', 'Open my account'],
  owner: ['The admin asks for them on a new device, or after wrong passwords.', 'Open the admin'],
};
const codeCard = ({ root, to, kind, from, wait = 0, more = true, error = '', note = '' }) => ({ heading: 'Look in your email', body: html`<p>We sent six digits to <b class="door__to">${to}</b>. ${WHY[kind][0]}</p>
<form class="stack" method="post" action="${root}/code" data-door-form data-by-code novalidate>
  ${said(note, 'good')}${codeInput({ error })}
  <button class="btn btn--big btn--deep" type="submit" data-busy="Checking">${WHY[kind][1]}</button>
</form>
<p class="fine">Not there? Look in spam, and mark it "Not spam". It comes from ${from}.</p>
<div class="door__foot door__foot--row">${more ? html`<form method="post" action="${root}/code/again" data-again="${wait}"><button class="link" type="submit">Send it again</button></form>` : html`<a href="${whatsappLink('Hi Vednity, my sign-in code is not arriving. My email is: ')}" rel="noopener">Get help on WhatsApp</a>`}<form method="post" action="${root}/code/stop"><button class="link" type="submit">Use another email</button></form></div>` });
const codePage = (state) => door({ label: 'Vednity', home: '/', ...state.frame, title: 'Type the code', mode: state.kind === 'join' ? 'close' : 'open', ...codeCard(state) });
const codePart = (state) => String(card(codeCard(state)));

module.exports = { codePage, codePart, html, raw, asset, door, said, meter, tick, choose, input, passwordInput, HELP };
