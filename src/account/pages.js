'use strict';
/** Inside a client's account: requests, one request, a new one, and their own details. */
const { html, raw, icons, shell, token, problem, input, passwordInput } = require('./shell');
const thread = require('../ui/thread');
const leads = require('../features/leads');
const { needs } = require('../content');
const { site, whatsappLink } = require('../config');
const when = require('../admin/when');
const { phoneText } = require('../features/details');

// What the owner calls a stage, in words for the person waiting.
const STEPS = [{ id: 'new', label: 'Received' }, { id: 'talking', label: 'In conversation' }, { id: 'won', label: 'In progress' }];
const LINE = { new: `We have it. A person replies within ${site.replyTime}.`, talking: 'We are talking it through with you.', won: 'We are working on it.', lost: 'This one is closed. Write below to open it again.' };
const first = (name) => name.split(/\s+/)[0];
const track = (stage) => { const at = STEPS.findIndex((s) => s.id === stage); return stage === 'lost' ? html`<p class="stage stage--lost">Closed</p>` : html`<ol class="track" aria-label="Progress">${STEPS.map((s, i) => html`<li class="${i < at ? 'is-past' : i === at ? 'is-now' : ''}"${i === at ? raw(' aria-current="step"') : ''}><i></i><span>${s.label}</span></li>`)}</ol>`; };

function requests({ person, list, notice, waiting, mailReady, csrf }) {
  const body = html`<header class="title"><h1 class="huge">Hello, ${first(person.name)}.</h1><a class="btn" href="/account/new">New request</a></header>
${!person.verified && mailReady ? html`<div class="notice notice--ask notice--row"><p>Confirm your email so our answers reach you at <b>${person.email}</b>.</p><form method="post" action="/account/confirm/again">${token(csrf)}<button class="link" type="submit">Send the link again</button></form></div>` : ''}
${list.length ? html`<ul class="asks">${list.map((l) => html`<li><a class="ask-card" href="/account/requests/${l.id}"><span class="ask-card__top"><b>${l.need}</b><time datetime="${l.at}">${when.short(l.at)}</time></span>
  ${l.message ? html`<span class="ask-card__text">${l.message}</span>` : ''}${track(l.stage)}${leads.unread(l, 'client') ? html`<span class="stage stage--new">New answer</span>` : ''}</a></li>`)}</ul>`
    : html`<div class="empty"><p class="big">Tell us what you want to make or sell.</p><p>Your request appears here with where it stands, and you can write to us about it.</p><a class="btn" href="/account/new">Send the first one</a></div>`}`;
  return shell({ title: 'Requests', tab: 'requests', body, notice, waiting });
}

function request({ lead, messages, notice, waiting, csrf }) {
  const body = html`<p class="back"><a href="/account">All requests</a></p>
<header class="title title--lead"><h1 class="huge">${lead.need}</h1><p>Sent ${when.full(lead.at)}</p></header>
${track(lead.stage)}<p class="lead track__line">${LINE[lead.stage] || LINE.new}</p>
<div class="split"><div>${lead.message ? html`<p class="said">${lead.message}</p>` : html`<p class="fine">You did not write a message with this one.</p>`}
  <p class="reply reply--wa"><a class="btn btn--wa" href="${whatsappLink(`Hi Vednity, about my request (${lead.need}):`)}" target="_blank" rel="noopener">${icons.whatsapp}WhatsApp us</a></p></div>
  ${thread({ messages, side: 'client', them: 'Vednity', action: `/account/requests/${lead.id}`, csrf, empty: 'Nothing yet. Add a detail, a link or a question.' })}</div>`;
  return shell({ title: lead.need, tab: 'requests', body, notice, waiting });
}

function fresh({ person, errors = {}, typed = {}, waiting, csrf }) {
  const chosen = [].concat(typed.need || []);
  const body = html`<header class="title"><h1 class="huge">New request</h1></header>
${Object.keys(errors).length ? html`<p class="notice notice--bad" role="alert">${errors.form || 'Not sent yet. Check the boxes marked below.'}</p>` : ''}
<form class="stack stack--wide" method="post" action="/account/new">${token(csrf)}
  <fieldset class="chips"><legend class="label">What do you need? <span class="label__note">Tick as many as you like</span></legend>${needs.map((item) => html`<label class="chip"><input type="checkbox" name="need" value="${item}"${chosen.includes(item) ? raw(' checked') : ''}><span>${item}</span></label>`)}</fieldset>
  <div class="row-field"><label class="label" for="f-message">Tell us about it</label><textarea class="field" id="f-message" name="message" rows="5" maxlength="2000" required placeholder="What you sell, who buys it, and what you want to happen">${typed.message || ''}</textarea>${problem(errors, 'message')}</div>
  ${input({ name: 'business', label: 'Business name or website', note: 'optional', value: typed.business || '', errors, attrs: 'maxlength="140" autocomplete="organization"' })}
  <button class="btn btn--big" type="submit" data-busy="Sending">Send it</button>
  <p class="fine">We answer ${person.phone ? 'here, by email or on your phone' : 'here and by email'} within ${site.replyTime}.</p>
</form>`;
  return shell({ title: 'New request', tab: 'new', body, waiting });
}

function details({ person, typed = {}, errors = {}, notice, devices, days, mailReady, waiting, csrf }) {
  const user = html`<input class="only-read" type="text" name="user" value="${person.email}" autocomplete="username" tabindex="-1" aria-hidden="true" readonly>`;
  const offers = 'name' in typed ? Boolean(typed.offers) : person.offers;
  const body = html`<header class="title"><h1 class="huge">Details</h1></header>
${Object.keys(errors).length ? html`<p class="notice notice--bad" role="alert">Not saved yet. Check the boxes marked below.</p>` : ''}
<section class="part"><header><h2 class="big">You</h2><p class="fine">You sign in with <b>${person.email}</b>${person.verified ? ', confirmed.' : '.'} To change it, message us.</p>${!person.verified && mailReady ? html`<form method="post" action="/account/confirm/again">${token(csrf)}<button class="btn btn--line" type="submit">Confirm my email</button></form>` : ''}</header>
<form class="stack" method="post" action="/account/details">${token(csrf)}
  ${input({ name: 'name', label: 'Your name', value: typed.name || person.name, errors, attrs: 'autocomplete="name" required maxlength="80"' })}
  ${input({ name: 'phone', label: 'Phone or WhatsApp', note: 'optional', value: typed.phone || (person.phone ? phoneText(person.phone) : ''), errors, type: 'tel', attrs: 'autocomplete="tel" inputmode="tel" maxlength="24"' })}
  <label class="tick"><input type="checkbox" name="offers" value="1"${offers ? raw(' checked') : ''}><span>Email me offers now and then</span></label>${offers && !person.verified ? html`<p class="fine">Offers start once your email is confirmed.</p>` : ''}
  <button class="btn" type="submit" data-busy="Saving">Save</button>
</form></section>
<section class="part"><header><h2 class="big">Password</h2><p class="fine">Changing it signs every other device out.</p></header>
<form class="stack" method="post" action="/account/password">${token(csrf)}${user}
  ${passwordInput({ name: 'old', label: 'Current password', auto: 'current-password', errors })}
  ${passwordInput({ name: 'password', label: 'New password', help: 'At least 10 characters. Three or four words together work well.', auto: 'new-password', errors })}
  ${passwordInput({ name: 'again', label: 'The new password again', auto: 'new-password' })}
  <button class="btn" type="submit" data-busy="Saving">Change password</button>
</form></section>
<section class="part"><header><h2 class="big">Signed in</h2><p class="fine">${devices === 1 ? 'Only on this device.' : `On ${devices} devices.`} With "Keep me signed in" it lasts ${days} days.</p></header>
<div class="btnrow"><form method="post" action="/account/logout">${token(csrf)}<button class="btn" type="submit">Sign out</button></form>${devices > 1 ? html`<form method="post" action="/account/others">${token(csrf)}<button class="btn btn--line" type="submit">Sign out the others</button></form>` : ''}</div></section>
<section class="part"><header><h2 class="big">Close the account</h2><p class="fine">Erases your name, email, phone and password from your account. Requests you already sent stay with us as enquiries. Ask us and we erase those too.</p></header>
<form class="stack" method="post" action="/account/erase" data-sure="Close your account? This cannot be undone.">${token(csrf)}${user}
  ${passwordInput({ name: 'gone', label: 'Your password', auto: 'current-password', errors })}<button class="btn btn--line" type="submit">Close my account</button></form></section>`;
  return shell({ title: 'Details', tab: 'details', body, notice, waiting });
}

module.exports = { requests, request, fresh, details };
