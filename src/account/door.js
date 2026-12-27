'use strict';
/** A client's way in: sign in, make an account, replace a forgotten password. The step with the emailed code is in ui/door.js. */
const { html, asset, door, said, meter, tick, choose, input, passwordInput, HELP } = require('../ui/door');
const { site, whatsappLink } = require('../config');

const { links } = site;
const google = require('../features/google');

const base = { label: 'Vednity', home: '/' };
const emailBox = (value = '', errors = {}) => input({ name: 'email', label: 'Email', value, errors, type: 'email', attrs: 'autocomplete="username" autocapitalize="none" spellcheck="false" required maxlength="120"' });
/** Shown only when it works, so nobody meets a button that leads nowhere. */
const withGoogle = (next = '') => (google.ready() ? html`<div class="other" data-other><a class="btn btn--google" href="/account/google${next ? `?next=${encodeURIComponent(next)}` : ''}"><img src="${asset('img/google.svg')}" width="22" height="22" alt="">Continue with Google</a><p class="fine other__terms">With Google you agree to our <a href="${links.terms}">terms</a> and <a href="${links.privacy}">privacy policy</a>.</p><p class="other__or"><span>or</span></p></div>` : '');

const signIn = ({ error = '', next = '', typed = '', stay = true } = {}) => door({ ...base, title: 'Sign in', heading: 'Sign in', body: html`${withGoogle(next)}
<form class="stack" method="post" action="/account/login" data-door-form novalidate><input type="hidden" name="next" value="${next}">
  ${said(error)}${emailBox(typed)}
  ${passwordInput({ name: 'password', label: 'Password', auto: 'current-password' })}
  ${tick({ name: 'stay', label: 'Keep me signed in on this device', checked: stay })}
  <button class="btn btn--big btn--deep" type="submit" data-busy="Checking">Open my account</button>
</form><p class="door__foot"><a href="/account/join">Make an account</a> &nbsp; <a href="/account/forgot">Forgot the password?</a></p>` });

const join = ({ errors = {}, message = '', typed = {} } = {}) => door({ ...base, title: 'Make an account', mode: 'close', heading: 'Make an account', body: html`<p data-intro>Send requests, agree on a price and follow the work, in one place.</p>${withGoogle()}
<form class="stack" method="post" action="/account/join" data-door-form novalidate>
  ${said(message)}
  <div class="stack" data-step="Make an account">
  ${input({ name: 'name', label: 'Your name', value: typed.name || '', errors, attrs: 'autocomplete="name" required maxlength="80"' })}
  ${emailBox(typed.email, errors)}
  ${input({ name: 'phone', label: 'Phone or WhatsApp', note: 'optional', value: typed.phone || '', errors, type: 'tel', attrs: 'autocomplete="tel" inputmode="tel" maxlength="24"' })}
  </div>
  <div class="stack" data-step="Choose a password">
  ${passwordInput({ name: 'password', label: 'Password', help: HELP, auto: 'new-password', errors, extra: meter })}
  <div class="ticks-row">${tick({ name: 'agree', label: html`I agree to the <a href="${links.terms}" target="_blank">terms</a> and the <a href="${links.privacy}" target="_blank">privacy policy</a>`, checked: Boolean(typed.agree), need: 'Tick this to make an account.', error: errors.agree })}${tick({ name: 'offers', label: 'Email me offers now and then', checked: Boolean(typed.offers) })}${tick({ name: 'stay', label: 'Keep me signed in on this device', checked: true })}</div>
  </div>
  <div class="trap" aria-hidden="true"><label for="f-ref">Leave this box empty</label><input id="f-ref" name="ref_code" type="text" tabindex="-1" autocomplete="off"></div><input type="hidden" name="t" value="${typed.t || ''}">
  <button class="btn btn--big btn--deep" type="submit" data-busy="Sending your code">Email me a code</button>
</form><p class="door__foot"><a href="/account/login">I have an account</a><button class="link" type="button" data-back hidden>Back</button></p>` });

/** Where Google sends people back to. The page reads the note Google put after the #, which no server sees, and hands it in. */
const fromGoogle = () => door({ ...base, title: 'One moment', heading: 'One moment', body: html`<p data-google-wait>We check with Google that it is you.</p><form method="post" action="/account/google/done" data-google-back>${said('')}<input type="hidden" name="id_token"><input type="hidden" name="state"><input type="hidden" name="error"></form>
<noscript><p>Google sign-in needs JavaScript. <a href="/account/login">Sign in with your email</a> instead.</p></noscript><p class="door__foot" data-google-foot hidden><a href="/account/login">Back to sign-in</a></p>` });

const forgot = ({ sent = false, mailReady }) => door({ ...base, title: 'Forgot the password', heading: sent ? 'Look in your email' : 'Forgot the password?', body: sent
  ? html`<p>If there is an account with that address, a link is on its way. It works once, for an hour. Look in spam too.</p><p class="door__foot"><a href="/account/login">Back to sign-in</a></p>`
  : html`${mailReady ? html`<p>Type your email and we send a link to choose a new one.</p>
<form class="stack" method="post" action="/account/forgot">${emailBox()}<button class="btn btn--big btn--deep" type="submit" data-busy="Sending">Send the link</button></form>` : html`<p>Message us on WhatsApp from the number in your account and we send you a link to choose a new one.</p><a class="btn btn--big btn--deep" href="${whatsappLink('Hi Vednity, I forgot the password of my account. My email is: ')}" rel="noopener">WhatsApp us</a>`}
<p class="door__foot"><a href="/account/login">Back to sign-in</a></p>` });

const reset = ({ error = {}, key = '' } = {}) => door({ ...base, title: 'Choose a new password', mode: 'close', heading: 'Choose a new password', body: choose({ action: '/account/reset', button: 'Save and open', key, keyLabel: 'Code from the link', error }) });

const stop = ({ done = false, id, key, bad = false }) => door({ ...base, title: 'Offer emails', mode: done ? 'open' : 'close', heading: bad ? 'This link is not right' : done ? 'No more offers' : 'Stop offer emails?', body: bad
  ? html`<p>Open the link in the newest email again, or change it in your account.</p><a class="btn btn--big btn--deep" href="/account/details">Open my account</a>`
  : done ? html`<p>We will not email you offers. Answers to your own requests still come. You can switch offers on again in your account.</p><a class="btn btn--big btn--deep" href="/">Go to the website</a>`
    : html`<p>Answers to your own requests still come.</p><form class="stack" method="post" action="/account/stop?p=${id}&amp;k=${key}"><button class="btn btn--big btn--deep" type="submit">Stop them</button></form>` });

module.exports = { signIn, join, fromGoogle, forgot, reset, stop };
