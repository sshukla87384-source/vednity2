'use strict';
/** The owner's way in: sign in, choose the first password, replace a forgotten one. */
const { html, door, said, tick, choose, codeForm, input, passwordInput } = require('../ui/door');
const { email } = require('../features/auth');

const base = { label: 'Vednity admin', home: '/', manifest: '/admin/app.webmanifest' };

const signIn = ({ error = '', next = '', typed = '', stay = true } = {}) => door({ ...base, title: 'Sign in', heading: 'Admin sign-in', body: html`
<form class="stack" method="post" action="/admin/login" data-door-form novalidate><input type="hidden" name="next" value="${next}">
  ${said(error)}
  ${input({ name: 'email', label: 'Email', value: typed, type: 'email', attrs: 'autocomplete="username" autocapitalize="none" spellcheck="false" required maxlength="120"' })}
  ${passwordInput({ name: 'password', label: 'Password', auto: 'current-password' })}
  ${tick({ name: 'stay', label: 'Keep me signed in on this device', checked: stay })}
  <button class="btn btn--big btn--deep" type="submit" data-busy="Signing in">Sign in</button>
</form><p class="door__foot"><a href="/admin/forgot">Forgot the password?</a></p>` });

const forgot = ({ mailReady, email: typed = '', error = '' }) => door({ ...base, title: 'Forgot the password', heading: 'Forgot the password?', body: html`${mailReady ? html`<p>Type your sign-in email. We send a code, and then you choose a new password.</p>
<form class="stack" method="post" action="/admin/forgot" data-door-form novalidate>${said('')}${input({ name: 'email', label: 'Email', value: typed, errors: { email: error }, type: 'email', attrs: 'autocomplete="username" autocapitalize="none" spellcheck="false" required maxlength="120"' })}
  <button class="btn btn--big btn--deep" type="submit" data-busy="Sending the code">Send me a code</button></form>` : html`<p>The website cannot send email yet, so do it from hPanel: open this website's environment variables, give ADMIN_SETUP_KEY a new value of 16 or more letters and numbers, then <a href="/admin/setup">choose a new password</a>.</p>`}
<p class="door__foot"><a href="/admin/login">Back to sign-in</a></p>` });

const code = ({ purpose, ...rest }) => { const login = purpose === 'adminLogin'; return door({ ...base, lock: true, title: 'The code from your email', heading: login ? 'Is this you?' : 'Check your email', body: codeForm({ root: '/admin', why: login ? 'The admin does not know this device yet, so it checks that it is you.' : '', back: login ? { href: '/admin/login', label: 'Start again' } : { href: '/admin/forgot', label: 'Use another email' }, ...rest }) }); };

const setup = ({ error = {}, key = '', again = false } = {}) => door({ ...base, title: 'Choose a password', heading: again ? 'Choose a new password' : 'Choose your password', body: html`<p>Only you will know it. Nobody can look it up later, so save it in your phone.</p>
${choose({ action: '/admin/setup', button: 'Save and sign in', key, keyLabel: 'Setup key', error, user: email() })}` });

const reset = ({ error = {} } = {}) => door({ ...base, title: 'Choose a new password', heading: 'Choose a new password', body: html`<p>Other devices are signed out when you save it.</p>${choose({ action: '/admin/reset', button: 'Save and sign in', error, user: email(), proven: true })}` });

const closed = ({ hasPassword, by = 'setup' }) => door({ ...base, title: 'Setup', heading: by === 'reset' ? 'That took too long' : hasPassword ? 'This link has been used' : 'Setup is not open', body: by === 'reset'
  ? html`<p>Ask for a new code, and choose the password within 15 minutes.</p><a class="btn btn--big btn--deep" href="/admin/forgot">Send me a new code</a>`
  : hasPassword
    ? html`<p>A password is already set. Sign in with it. If you did not set it yourself, put a new ADMIN_SETUP_KEY in hPanel and choose another one here.</p><a class="btn btn--big btn--deep" href="/admin/login">Sign in</a>`
    : html`<p>In hPanel, open this website's environment variables and add ADMIN_SETUP_KEY with 16 or more letters and numbers. Then open this page again.</p>` });

module.exports = { signIn, forgot, code, setup, reset, closed };
