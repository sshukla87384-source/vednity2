'use strict';
/** Contact details, email, Google sign-in, visit counting. And the owner's own account. */
const { html, raw, icons, shell, token, problem, input, passwordInput } = require('./shell');
const { DAYS, NETWORKS, MAIL_HOSTS } = require('../features/details');
const when = require('./when');

function site({ values: v, errors = {}, notice, post, google, mailResult, fresh, csrf }) {
  const phoneAttrs = 'inputmode="tel" maxlength="30" autocomplete="off" required';
  const linkAttrs = 'inputmode="url" maxlength="300" autocapitalize="none" spellcheck="false" autocomplete="off"';
  const bad = Object.keys(errors).length;
  const body = html`<header class="title"><h1 class="huge">Site</h1></header>
${bad ? html`<p class="notice notice--bad" role="alert">Not saved yet. Check the boxes marked below.</p>` : ''}
<section class="part" id="contact"><header><h2 class="big">How people reach you</h2><p class="fine">Used on every page, in the footer, on WhatsApp buttons and in Google's data about you.</p></header>
<form class="stack" method="post" action="/admin/site/contact">${token(csrf)}
  <div class="pair">${input({ name: 'phone', label: 'Phone', value: v.phone, errors, type: 'tel', attrs: phoneAttrs })}${input({ name: 'whatsapp', label: 'WhatsApp', value: v.whatsapp, errors, type: 'tel', attrs: phoneAttrs })}</div>
  ${input({ name: 'email', label: 'Email shown to visitors', value: v.email, errors, type: 'email', attrs: 'maxlength="120" autocomplete="off" required' })}
  <fieldset class="chips"><legend class="label">Open on</legend>${DAYS.map((day) => html`<label class="chip"><input type="checkbox" name="days" value="${day}"${v.days.includes(day) ? raw(' checked') : ''}><span>${day.slice(0, 3)}</span></label>`)}${problem(errors, 'days')}</fieldset>
  <div class="pair pair--short">${input({ name: 'opens', label: 'Opens', value: v.opens, type: 'time', attrs: 'required' })}${input({ name: 'closes', label: 'Closes', value: v.closes, type: 'time', attrs: 'required' })}</div>${problem(errors, 'hours')}
  <div class="pair">${NETWORKS.map((n) => input({ name: n.id, label: n.label, note: 'optional', value: v[n.id], errors, attrs: linkAttrs }))}</div>
  <button class="btn" type="submit" data-busy="Saving">Save contact details</button>
</form></section>

<section class="part" id="email"><header><h2 class="big">Emails</h2>
  <p>${post.by === 'off' ? 'Off. Nothing is sent until you save a mailbox here.' : html`On. They leave from <b>${post.from}</b>, and yours arrive at <b>${post.to}</b>.`}</p>${post.by === 'server' ? html`<p class="fine">The server sends about 100 a day. Your own mailbox sends more.</p>` : ''}
  ${post.by === 'server' ? html`<p class="fine">${post.signed ? 'Each one is signed with your domain, so Gmail can check it is really from you.' : 'Not signed yet, so many land in spam. Add this TXT record to your DNS:'}</p>${post.signed ? '' : html`<dl class="facts"><div><dt>Name</dt><dd>${post.record.name}</dd></div><div><dt>Value</dt><dd>${post.record.value}</dd></div></dl>`}` : ''}
  ${post.by === 'off' ? '' : html`<form method="post" action="/admin/site/mail/test">${token(csrf)}<button class="btn btn--line" type="submit" data-busy="Sending">Send me a test</button></form>`}
  ${mailResult ? html`<p class="notice${mailResult.ok ? '' : ' notice--bad'}" role="status">${mailResult.message}</p>` : ''}</header>
<details class="fold"${v.hasMail || bad ? raw(' open') : ''}><summary><span><b>Use your own mailbox instead</b><small>${v.hasMail ? v.mail_user : 'Optional. Gmail or Hostinger'}</small></span>${icons.plus}</summary><div class="fold__in"><form class="stack" method="post" action="/admin/site/mail">${token(csrf)}
  <fieldset class="chips"><legend class="label">Send from</legend>${Object.entries(MAIL_HOSTS).map(([id, m]) => html`<label class="chip"><input type="radio" name="kind" value="${id}"${id === v.kind ? raw(' checked') : ''}><span>${m.label}</span></label>`)}</fieldset>
  ${input({ name: 'mail_user', label: 'Mailbox address', value: v.mail_user, errors, type: 'email', attrs: 'maxlength="120" autocomplete="off"' })}
  ${input({ name: 'mail_pass', label: 'Mailbox password', errors, type: 'password', help: v.hasMail ? 'Saved. Leave this empty to keep it.' : 'For Gmail, make an app password in your Google account and paste it here. Your normal Gmail password will not work.', attrs: 'maxlength="200" autocomplete="off"' })}
  ${input({ name: 'mail_to', label: 'Send enquiries to', note: 'if it is another address', value: v.mail_to, errors, type: 'email', attrs: 'maxlength="120" autocomplete="off"' })}
  <div class="btnrow"><button class="btn" type="submit" data-busy="Saving">Save mailbox</button>${v.hasMail ? html`<button class="btn btn--line" type="submit" name="remove" value="1" formnovalidate>Remove it</button>` : ''}</div>
</form></div></details></section>

<section class="part" id="google"><header><h2 class="big">Continue with Google</h2><p>${google.on ? 'On. Clients can sign in with one tap.' : v.google_id ? 'Almost. Google does not know our address yet.' : 'Off.'}</p>${google.on || !v.google_id ? '' : html`<p class="fine">The button appears by itself a few minutes after you do these two things.</p>`}</header>
<div class="stack">${google.on ? '' : html`<ol class="steps steps--plain">
  <li><b>Open your client in Google Cloud</b><span><a href="https://console.cloud.google.com/auth/clients" target="_blank" rel="noopener noreferrer">console.cloud.google.com/auth/clients</a>. Under "Authorised redirect URIs" add this line and save:</span><code class="copy" data-copy>${google.back}</code></li>
  <li><b>Publish the app</b><span>On the Audience page press "Publish app". Otherwise only you can sign in with it.</span></li></ol>`}
<form class="stack" method="post" action="/admin/site/google">${token(csrf)}
  ${input({ name: 'google_id', label: 'Client ID', value: v.google_id, errors, help: 'Only the ID. The secret is not needed.', attrs: 'maxlength="200" autocapitalize="none" spellcheck="false" autocomplete="off" placeholder="….apps.googleusercontent.com"' })}
  <div class="btnrow"><button class="btn" type="submit" data-busy="Saving">Save</button>${v.google_id ? html`<button class="btn btn--line" type="submit" name="remove" value="1" formnovalidate>Switch it off</button>` : ''}</div>
</form></div></section>

<section class="part" id="counting"><header><h2 class="big">Counting visitors</h2><p class="fine">Each visitor is asked first, and nothing loads until they say yes. Leave both empty to count nobody.</p></header>
<form class="stack" method="post" action="/admin/site/counting">${token(csrf)}
  <div class="pair">${input({ name: 'ga4', label: 'Google Analytics ID', value: v.ga4, errors, attrs: 'maxlength="20" autocapitalize="characters" spellcheck="false" autocomplete="off" placeholder="G-XXXXXXXXXX"' })}${input({ name: 'meta_pixel', label: 'Meta Pixel ID', value: v.meta_pixel, errors, attrs: 'maxlength="24" inputmode="numeric" autocomplete="off"' })}</div>
  <button class="btn" type="submit" data-busy="Saving">Save counting</button>
</form></section>`;
  return shell({ title: 'Site', tab: 'site', body, notice, fresh });
}

function account({ errors = {}, typed = {}, email, notice, devices, days, activity, mailReady, fresh, csrf }) {
  const body = html`<header class="title"><h1 class="huge">Account</h1></header>
<section class="part"><header><h2 class="big">Sign-in email</h2><p class="fine">You sign in with <b>${email}</b>.</p></header>
<form class="stack" method="post" action="/admin/account/email">${token(csrf)}
  ${input({ name: 'email', label: 'New email', value: typed.email || '', errors, type: 'email', attrs: 'autocomplete="email" autocapitalize="none" spellcheck="false" required maxlength="120"' })}
  ${passwordInput({ name: 'now', label: 'Your password', auto: 'current-password', errors })}
  <button class="btn" type="submit" data-busy="Saving">Change email</button>
</form></section>
<section class="part"><header><h2 class="big">Password</h2><p class="fine">Changing it signs every other device out.</p></header>
<form class="stack" method="post" action="/admin/account/password">${token(csrf)}<input class="only-read" type="text" name="user" value="${email}" autocomplete="username" tabindex="-1" aria-hidden="true" readonly>
  ${passwordInput({ name: 'old', label: 'Current password', auto: 'current-password', errors })}
  ${passwordInput({ name: 'password', label: 'New password', help: 'At least 10 characters. Three or four words together work well.', auto: 'new-password', errors })}
  ${passwordInput({ name: 'again', label: 'The new password again', auto: 'new-password' })}
  <button class="btn" type="submit" data-busy="Saving">Change password</button>
</form></section>
<section class="part"><header><h2 class="big">Signed in</h2><p class="fine">${devices === 1 ? 'Only on this device.' : `On ${devices} devices.`} You stay signed in for ${days} days. On a new device we also email you a code.</p></header>
<div class="btnrow"><form method="post" action="/admin/logout">${token(csrf)}<button class="btn" type="submit">Sign out</button></form>
  ${devices > 1 ? html`<form method="post" action="/admin/account/others">${token(csrf)}<button class="btn btn--line" type="submit">Sign out the other ${devices === 2 ? 'device' : `${devices - 1} devices`}</button></form>` : ''}</div></section>
<section class="part"><header><h2 class="big">Recent activity</h2><p class="fine">${mailReady ? 'You also get an email when someone signs in, is blocked, or changes the password.' : html`To get these by email too, <a href="/admin/site#email">set up the email</a>.`}</p></header>
<ul class="events">${activity.length ? activity.map((e) => html`<li${e.alarming ? raw(' class="is-alarm"') : ''}><b>${e.label}</b><time datetime="${e.at}">${when.short(e.at)}${/[ap]m$/.test(when.short(e.at)) ? '' : `, ${when.clock(e.at)}`}</time><span>${e.device}${e.ip ? `, ${e.ip}` : ''}</span></li>`) : html`<li>Nothing yet. Sign-ins from now on are listed here.</li>`}</ul></section>`;
  return shell({ title: 'Account', tab: 'account', body, notice, fresh });
}

module.exports = { site, account };
