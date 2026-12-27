'use strict';
/** Sign in, and choosing the password the first time. */
const { html, door, input, passwordInput } = require('./shell');

// Password managers file a password under the address it belongs to, so show them which one.
const { email } = require('../features/auth');
const user = () => html`<input class="only-read" type="text" name="user" value="${email()}" autocomplete="username" tabindex="-1" aria-hidden="true" readonly>`;

const signIn = ({ error = '', next = '', typed = '' } = {}) => door({ title: 'Sign in', body: html`<h1 class="big">Sign in</h1>
<form class="stack" method="post" action="/admin/login"><input type="hidden" name="next" value="${next}">
  ${input({ name: 'email', label: 'Email', value: typed, type: 'email', attrs: 'autocomplete="username" autocapitalize="none" spellcheck="false" required maxlength="120"' })}
  ${passwordInput({ name: 'password', label: 'Password', auto: 'current-password', errors: { password: error } })}
  <button class="btn btn--big" type="submit" data-busy="Signing in">Sign in</button>
</form>
<details class="hint"><summary>Forgot the password?</summary><p>In hPanel, open this website's environment variables and give ADMIN_SETUP_KEY a new value of 16 or more letters and numbers. Then <a href="/admin/setup">choose a new password</a>.</p></details>` });

const setup = ({ error = {}, key = '', again = false } = {}) => door({ title: 'Choose a password', body: html`<h1 class="big">${again ? 'Choose a new password' : 'Choose your password'}</h1>
<p>Only you will know it. It is not sent to anyone, and nobody can look it up later, so save it in your phone.</p>
<form class="stack" method="post" action="/admin/setup" data-setup>${user()}
  <div data-key-row>${input({ name: 'key', label: 'Setup key', value: key, errors: { key: error.key }, attrs: 'autocomplete="off" autocapitalize="none" spellcheck="false" required maxlength="300"' })}</div>
  ${passwordInput({ name: 'password', label: 'New password', help: 'At least 10 characters. Three or four words together work well.', auto: 'new-password', errors: { password: error.password } })}
  ${passwordInput({ name: 'again', label: 'The same password again', auto: 'new-password' })}
  <button class="btn btn--big" type="submit" data-busy="Saving">Save and open the admin</button>
</form>` });

const closed = ({ hasPassword }) => door({ title: 'Setup', body: hasPassword
  ? html`<h1 class="big">This link has been used</h1><p>A password is already set. Sign in with it. If you did not set it yourself, put a new ADMIN_SETUP_KEY in hPanel and choose another one here.</p><a class="btn btn--big" href="/admin/login">Sign in</a>`
  : html`<h1 class="big">Setup is not open</h1><p>In hPanel, open this website's environment variables and add ADMIN_SETUP_KEY with 16 or more letters and numbers. Then open this page again.</p>` });

module.exports = { signIn, setup, closed };
