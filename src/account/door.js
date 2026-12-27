'use strict';
/** A client's way in: sign in, make an account, replace a forgotten password, confirm an address. */
const { html, door, said, meter, tick, choose, input, passwordInput, HELP } = require('../ui/door');
const { whatsappLink } = require('../config');

const base = { label: 'Vednity', home: '/' };
const emailBox = (value = '', errors = {}) => input({ name: 'email', label: 'Email', value, errors, type: 'email', attrs: 'autocomplete="username" autocapitalize="none" spellcheck="false" required maxlength="120"' });

const signIn = ({ error = '', next = '', typed = '', stay = true } = {}) => door({ ...base, title: 'Sign in', heading: 'Sign in', body: html`
<form class="stack" method="post" action="/account/login" data-door-form novalidate><input type="hidden" name="next" value="${next}">
  ${said(error)}${emailBox(typed)}
  ${passwordInput({ name: 'password', label: 'Password', auto: 'current-password', dial: true })}
  ${tick({ name: 'stay', label: 'Keep me signed in on this device', checked: stay })}
  <button class="btn btn--big btn--deep" type="submit" data-busy="Checking">Open my account</button>
</form><p class="door__foot"><a href="/account/join">Make an account</a> &nbsp; <a href="/account/forgot">Forgot the password?</a></p>` });

const join = ({ errors = {}, message = '', typed = {} } = {}) => door({ ...base, title: 'Make an account', mode: 'close', heading: 'Make an account', body: html`<p data-intro>See where your requests stand and write to us about them, in one place.</p>
<form class="stack" method="post" action="/account/join" data-door-form novalidate>
  ${said(message)}
  <div class="stack" data-step="Make an account">
  ${input({ name: 'name', label: 'Your name', value: typed.name || '', errors, attrs: 'autocomplete="name" required maxlength="80"' })}
  ${emailBox(typed.email, errors)}
  ${input({ name: 'phone', label: 'Phone or WhatsApp', note: 'optional', value: typed.phone || '', errors, type: 'tel', attrs: 'autocomplete="tel" inputmode="tel" maxlength="24"' })}
  </div>
  <div class="stack" data-step="Set your lock">
  ${passwordInput({ name: 'password', label: 'Choose a password', help: HELP, auto: 'new-password', errors, dial: true, extra: meter })}
  <div>${tick({ name: 'offers', label: 'Email me offers now and then', checked: Boolean(typed.offers) })}${tick({ name: 'stay', label: 'Keep me signed in on this device', checked: true })}</div>
  </div>
  <div class="trap" aria-hidden="true"><label for="f-ref">Leave this box empty</label><input id="f-ref" name="ref_code" type="text" tabindex="-1" autocomplete="off"></div><input type="hidden" name="t" value="${typed.t || ''}">
  <button class="btn btn--big btn--deep" type="submit" data-busy="Locking">Make my account</button>
  <p class="fine">We use these details to run your account. <a href="/privacy">Privacy</a></p>
</form><p class="door__foot"><a href="/account/login">I have an account</a><button class="link" type="button" data-back hidden>Back</button></p>` });

const forgot = ({ sent = false, mailReady }) => door({ ...base, title: 'Forgot the password', heading: sent ? 'Look in your email' : 'Forgot the password?', body: sent
  ? html`<p>If there is an account with that address, a link is on its way. It works once, for an hour. Look in spam too.</p><p class="door__foot"><a href="/account/login">Back to sign-in</a></p>`
  : html`${mailReady ? html`<p>Type your email and we send a link to choose a new one.</p>
<form class="stack" method="post" action="/account/forgot">${emailBox()}<button class="btn btn--big btn--deep" type="submit" data-busy="Sending">Send the link</button></form>` : html`<p>Message us on WhatsApp from the number in your account and we send you a link to choose a new one.</p><a class="btn btn--big btn--deep" href="${whatsappLink('Hi Vednity, I forgot the password of my account. My email is: ')}" rel="noopener">WhatsApp us</a>`}
<p class="door__foot"><a href="/account/login">Back to sign-in</a></p>` });

const reset = ({ error = {}, key = '' } = {}) => door({ ...base, title: 'Choose a new password', mode: 'close', heading: 'Choose a new password', body: choose({ action: '/account/reset', button: 'Save and open', key, keyLabel: 'Code from the link', error }) });

const confirm = ({ error = '', csrf }) => door({ ...base, title: 'Confirm your email', heading: 'Confirm your email', body: html`<form class="stack" method="post" action="/account/confirm" data-door-form data-carries-key novalidate><input type="hidden" name="csrf" value="${csrf}">
  ${said(error)}<div data-key-row>${input({ name: 'key', label: 'Code from the email', attrs: 'autocomplete="off" autocapitalize="none" spellcheck="false" required maxlength="300"' })}</div>
  <p>This is the address we send answers to.</p><button class="btn btn--big btn--deep" type="submit" data-busy="Checking">Yes, this is my email</button></form>` });

const stop = ({ done = false, id, key, bad = false }) => door({ ...base, title: 'Offer emails', mode: done ? 'open' : 'close', heading: bad ? 'This link is not right' : done ? 'No more offers' : 'Stop offer emails?', body: bad
  ? html`<p>Open the link in the newest email again, or change it in your account.</p><a class="btn btn--big btn--deep" href="/account/details">Open my account</a>`
  : done ? html`<p>We will not email you offers. Answers to your own requests still come. You can switch offers on again in your account.</p><a class="btn btn--big btn--deep" href="/">Go to the website</a>`
    : html`<p>Answers to your own requests still come.</p><form class="stack" method="post" action="/account/stop?p=${id}&amp;k=${key}"><button class="btn btn--big btn--deep" type="submit">Stop them</button></form>` });

module.exports = { signIn, join, forgot, reset, confirm, stop };
