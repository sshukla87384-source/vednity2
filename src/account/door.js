'use strict';
/** A client's way in: sign in, make an account, type the code from the email, replace a forgotten password. */
const { html, door, said, meter, tick, agreeing, zone, googleButton, choose, codeForm, input, passwordInput, HELP } = require('../ui/door');
const { whatsappLink } = require('../config');

const base = { label: 'Vednity', home: '/' };
const emailBox = (value = '', errors = {}) => input({ name: 'email', label: 'Email', value, errors, type: 'email', attrs: 'autocomplete="username" autocapitalize="none" spellcheck="false" required maxlength="120"' });
const deep = (href, label) => html`<a class="btn btn--big btn--deep" href="${href}">${label}</a>`;

const signIn = ({ error = '', next = '', typed = '', stay = true, google = null, left = false } = {}) => door({ ...base, title: 'Sign in', heading: 'Sign in', body: html`${googleButton(google, next)}
<form class="stack" method="post" action="/account/login" data-door-form novalidate><input type="hidden" name="next" value="${next}">${zone}
  ${left && !error ? said('You are signed out.', 'good') : said(error)}${emailBox(typed)}
  ${passwordInput({ name: 'password', label: 'Password', auto: 'current-password' })}
  ${tick({ name: 'stay', label: 'Keep me signed in on this device', checked: stay })}
  <button class="btn btn--big btn--deep" type="submit" data-busy="Signing in">Sign in</button>
</form><div class="door__foot door__foot--split"><a href="/account/join">Make an account</a><a href="/account/forgot">Forgot the password?</a></div>` });

const join = ({ errors = {}, message = '', typed = {}, google = null } = {}) => door({ ...base, title: 'Make an account', heading: 'Make an account', body: html`<p>Send requests, see where each one stands and read our answers, in one place.</p>${googleButton(google)}
<form class="stack" method="post" action="/account/join" data-door-form novalidate>${zone}
  ${said(message)}
  ${input({ name: 'name', label: 'Your name', value: typed.name || '', errors, attrs: 'autocomplete="name" required maxlength="80"' })}
  ${emailBox(typed.email, errors)}
  ${input({ name: 'phone', label: 'Phone or WhatsApp', note: 'optional', value: typed.phone || '', errors, type: 'tel', attrs: 'autocomplete="tel" inputmode="tel" maxlength="24"' })}
  ${passwordInput({ name: 'password', label: 'Choose a password', help: HELP, auto: 'new-password', errors, extra: meter })}
  ${agreeing({ typed, errors })}<input type="hidden" name="stay" value="1">
  <div class="trap" aria-hidden="true"><label for="f-ref">Leave this box empty</label><input id="f-ref" name="ref_code" type="text" tabindex="-1" autocomplete="off"></div><input type="hidden" name="t" value="${typed.t || ''}">
  <button class="btn btn--big btn--deep" type="submit" data-busy="Sending the code">Send me a code</button>
  <p class="fine">We email you six digits, to be sure the address is yours. Your account is made when you type them.</p>
</form><p class="door__foot"><a href="/account/login">I have an account</a></p>` });

/** After Google, for someone new. */
const agree = ({ person, errors = {}, message = '', typed = {} }) => door({ ...base, title: 'Make an account', heading: 'One last thing', body: html`<p>Google says you are <b>${person.name}</b>, ${person.email}. Say yes below and your account is ready.</p>
<form class="stack" method="post" action="/account/agree" data-door-form novalidate>${zone}${said(message)}${agreeing({ typed, errors })}
  <button class="btn btn--big btn--deep" type="submit" data-busy="Making it">Make my account</button></form><p class="door__foot"><a href="/account/login">Not now</a></p>` });

const WORDS = { join: { heading: 'Check your email', back: { href: '/account/join', label: 'Use another email' } }, google: { heading: 'Check your email', back: { href: '/account/login', label: 'Start again' } }, login: { heading: 'Is this you?', back: { href: '/account/login', label: 'Start again' } }, forgot: { heading: 'Check your email', back: { href: '/account/forgot', label: 'Use another email' } } };
const code = ({ purpose, ...rest }) => { const words = WORDS[purpose] || WORDS.join; return door({ ...base, lock: true, title: 'The code from your email', heading: words.heading, body: codeForm({ root: '/account', back: words.back, why: purpose === 'login' ? 'We do not know this device yet, so we check that it is you.' : '', ...rest }) }); };

const forgot = ({ mailReady, email = '', error = '' }) => door({ ...base, title: 'Forgot the password', heading: 'Forgot the password?', body: html`${mailReady ? html`<p>Type your email. We send a code, and then you choose a new password.</p>
<form class="stack" method="post" action="/account/forgot" data-door-form novalidate>${said('')}${emailBox(email, { email: error })}<button class="btn btn--big btn--deep" type="submit" data-busy="Sending the code">Send me a code</button></form>` : html`<p>Message us on WhatsApp from the number in your account and we send you a link to choose a new one.</p>${deep(whatsappLink('Hi Vednity, I forgot the password of my account. My email is: '), 'WhatsApp us')}`}
<p class="door__foot"><a href="/account/login">Back to sign-in</a></p>` });

const reset = ({ error = {}, key = '', proven = false } = {}) => door({ ...base, title: 'Choose a new password', heading: 'Choose a new password', body: html`${proven ? html`<p>Other devices are signed out when you save it.</p>` : ''}${choose({ action: '/account/reset', button: 'Save and sign in', key, keyLabel: 'Code from the link', error, proven })}` });

const stop = ({ done = false, id, key, bad = false }) => door({ ...base, title: 'Offer emails', heading: bad ? 'This link is not right' : done ? 'No more offers' : 'Stop offer emails?', body: bad
  ? html`<p>Open the link in the newest email again, or change it in your account.</p>${deep('/account/details', 'Open my account')}`
  : done ? html`<p>We will not email you offers. Answers to your own requests still come. You can switch offers on again in your account.</p>${deep('/', 'Go to the website')}`
    : html`<p>Answers to your own requests still come.</p><form class="stack" method="post" action="/account/stop?p=${id}&amp;k=${key}"><button class="btn btn--big btn--deep" type="submit">Stop them</button></form>` });

module.exports = { signIn, join, agree, code, forgot, reset, stop };
