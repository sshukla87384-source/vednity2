'use strict';
/** The owner's way in: sign in, choose the first password, replace a forgotten one. */
const { html, door, said, tick, choose, input, passwordInput } = require('../ui/door');
const { email } = require('../features/auth');

const base = { label: 'Vednity admin', home: '/', manifest: '/admin/app.webmanifest' };

const signIn = ({ error = '', next = '', typed = '', stay = true } = {}) => door({ ...base, title: 'Sign in', heading: 'Admin sign-in', body: html`
<form class="stack" method="post" action="/admin/login" data-door-form novalidate><input type="hidden" name="next" value="${next}">
  ${said(error)}
  ${input({ name: 'email', label: 'Email', value: typed, type: 'email', attrs: 'autocomplete="username" autocapitalize="none" spellcheck="false" required maxlength="120"' })}
  ${passwordInput({ name: 'password', label: 'Password', auto: 'current-password', dial: true })}
  ${tick({ name: 'stay', label: 'Keep me signed in on this device', checked: stay })}
  <button class="btn btn--big btn--deep" type="submit" data-busy="Checking">Open</button>
</form><p class="door__foot"><a href="/admin/forgot">Forgot the password?</a></p>` });

const forgot = ({ sent = false, mailReady }) => door({ ...base, title: 'Forgot the password', heading: sent ? 'Look in your email' : 'Forgot the password?', body: sent
  ? html`<p>If that is the admin's address, a link is on its way. It works once, for 30 minutes. Look in spam too.</p><p class="door__foot"><a href="/admin/login">Back to sign-in</a></p>`
  : html`${mailReady ? html`<p>Type your sign-in email and we send a link to choose a new one.</p>
<form class="stack" method="post" action="/admin/forgot">${input({ name: 'email', label: 'Email', type: 'email', attrs: 'autocomplete="username" autocapitalize="none" spellcheck="false" required maxlength="120"' })}
  <button class="btn btn--big btn--deep" type="submit" data-busy="Sending">Send the link</button></form>` : html`<p>The website cannot send email yet, so do it from hPanel: open this website's environment variables, give ADMIN_SETUP_KEY a new value of 16 or more letters and numbers, then <a href="/admin/setup">choose a new password</a>.</p>`}
<p class="door__foot"><a href="/admin/login">Back to sign-in</a></p>` });

const setup = ({ error = {}, key = '', again = false } = {}) => door({ ...base, title: 'Choose a password', mode: 'close', heading: again ? 'Choose a new password' : 'Choose your password', body: html`<p>Only you will know it. Nobody can look it up later, so save it in your phone.</p>
${choose({ action: '/admin/setup', button: 'Save and lock', key, keyLabel: 'Setup key', error, user: email() })}` });

const reset = ({ error = {}, key = '' } = {}) => door({ ...base, title: 'Choose a new password', mode: 'close', heading: 'Choose a new password', body: choose({ action: '/admin/reset', button: 'Save and lock', key, keyLabel: 'Code from the email', error, user: email() }) });

const closed = ({ hasPassword, by = 'setup' }) => door({ ...base, title: 'Setup', heading: by === 'reset' ? 'This link is too old' : hasPassword ? 'This link has been used' : 'Setup is not open', body: by === 'reset'
  ? html`<p>It has been used, or 30 minutes have passed.</p><a class="btn btn--big btn--deep" href="/admin/forgot">Send a new link</a>`
  : hasPassword
    ? html`<p>A password is already set. Sign in with it. If you did not set it yourself, put a new ADMIN_SETUP_KEY in hPanel and choose another one here.</p><a class="btn btn--big btn--deep" href="/admin/login">Sign in</a>`
    : html`<p>In hPanel, open this website's environment variables and add ADMIN_SETUP_KEY with 16 or more letters and numbers. Then open this page again.</p>` });

module.exports = { signIn, forgot, setup, reset, closed };
