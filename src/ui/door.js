'use strict';
/**
 * The sign-in pages, for the owner and for clients: one calm card with ordinary boxes.
 *
 * Only the page that asks for the code from an email has the padlock in 3D (`lock: true`). Each digit
 * turns a wheel, and the right code opens the lock.
 */
const { html, raw, page, brand, input, passwordInput, problem } = require('./tool');
const { asset } = require('./parts');

const tick = ({ name, label, checked = false }) => html`<label class="tick"><input type="checkbox" name="${name}" value="1"${checked ? raw(' checked') : ''}><span>${label}</span></label>`;

/** The yes to the terms, and next to it, on its own, the yes to offers. Neither is ticked beforehand. */
const agreeing = ({ typed = {}, errors = {} } = {}) => html`<div class="yeses"><div><label class="tick tick--top"><input type="checkbox" name="agree" value="1" required${typed.agree ? raw(' checked') : ''}${errors.agree ? raw(' aria-invalid="true"') : ''} aria-describedby="error-agree"><span>I agree to the <a href="/terms" target="_blank">terms</a>, and I have read the <a href="/privacy" target="_blank">privacy policy</a>.</span></label>${problem(errors, 'agree')}</div>
  ${tick({ name: 'offers', label: 'Email me offers now and then. I can stop them any time.', checked: Boolean(typed.offers) })}</div>`;

const vault = html`<div class="vault" data-vault data-shapes="${asset('3d/lock.bin')}" data-shut="${asset('img/lock/shut.webp')}" data-open="${asset('img/lock/open.webp')}" data-done="${asset('img/lock/done.webp')}" aria-hidden="true"><canvas></canvas></div>`;
const door = ({ title, label, heading, body, home = '/', manifest = '', lock = false }) => page({
  title: `${title} | ${label}`, manifest, className: lock ? 'tool--door' : 'tool--door is-plain', script: lock ? 'code' : 'door',
  body: html`${lock ? vault : ''}
<div class="door"><div class="door__top">${brand(home, 'Vednity home')}</div>
  ${lock ? html`<div class="door__spot" data-spot><noscript><img src="${asset('img/lock/shut.webp')}" width="900" height="900" alt=""></noscript></div>` : ''}
  <div class="door__card" data-card><h1 class="big">${heading}</h1>${body}</div>
  ${lock ? html`<div class="hello" data-hello role="status" hidden><p class="huge" data-hello-title></p><p class="lead" data-hello-text></p></div>` : ''}</div>`,
});

/** The form's own message, for problems that belong to no single box. */
const said = (message, kind = 'bad') => html`<p class="door__said${kind === 'bad' ? '' : ' door__said--good'}" data-said role="${kind === 'bad' ? 'alert' : 'status'}"${message ? '' : raw(' hidden')}>${message || ''}</p>`;
const meter = html`<p class="meter" data-meter hidden><i></i><i></i><i></i><span data-meter-word></span></p>`;
const HELP = 'At least 10 characters. Three or four words together work well.';
/** Sent along so times and the greeting fit the person's own day. */
const zone = html`<input type="hidden" name="zone" value="" data-zone>`;

/** Google draws this button itself, so it looks the way people know it. Nothing shows until it is ready. */
const googleButton = (google, next = '') => (google ? html`<div class="google" data-google data-client="${google.clientId}" data-nonce="${google.nonce}" data-next="${next}"><div class="google__spot" data-google-spot></div><p class="or"><span>or with your email</span></p></div>` : '');

/** Choosing a password: with the key a link carried after its #, or right after the code. */
const choose = ({ action, button, key = '', keyLabel = '', error = {}, user, proven = false }) => html`<form class="stack" method="post" action="${action}" data-door-form${proven ? '' : raw(' data-carries-key')} novalidate>${zone}
  <input class="only-read" type="text" name="user" value="${user || ''}" autocomplete="username" tabindex="-1" aria-hidden="true" readonly>
  ${said(error.form || (proven ? error.key : ''))}${proven ? '' : html`<div data-key-row>${input({ name: 'key', label: keyLabel, value: key, errors: { key: error.key }, attrs: 'autocomplete="off" autocapitalize="none" spellcheck="false" required maxlength="300"' })}</div>`}
  ${passwordInput({ name: 'password', label: 'New password', help: HELP, auto: 'new-password', errors: error, extra: meter })}
  ${passwordInput({ name: 'again', label: 'The same password again', auto: 'new-password', errors: error })}
  <button class="btn btn--big btn--deep" type="submit" data-busy="Saving">${button}</button>
</form>`;

/** The code from the email. `root` is /account or /admin. */
const codeForm = ({ root, email, error = '', wait = 0, minutes, sent = false, back, why = '' }) => html`<p>${why ? `${why} ` : ''}We sent six digits to <b>${email}</b>. They work for ${minutes} minutes.</p>
<form class="stack" method="post" action="${root}/code" data-code-form novalidate>${zone}
  ${said(sent ? `A new code is on its way to ${email}.` : '', 'good')}
  <div class="row-field"><label class="label" for="f-code">Code from the email</label>
    <div class="wheels" data-wheels><input class="field wheels__box" id="f-code" name="code" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="12" required aria-describedby="error-code"${error ? raw(' aria-invalid="true"') : ''}></div>${problem({ code: error }, 'code')}</div>
  <button class="btn btn--big btn--deep" type="submit" data-busy="Checking">Confirm</button>
</form>
<div class="door__foot door__foot--split"><form method="post" action="${root}/code/again" data-again data-wait="${wait}"><button class="link" type="submit">Send a new code</button></form><a href="${back.href}">${back.label}</a></div>
<p class="fine">Not in your inbox? Look in spam, and mark it as not spam.</p>`;

module.exports = { html, raw, door, said, meter, tick, agreeing, zone, googleButton, choose, codeForm, input, passwordInput, HELP };
