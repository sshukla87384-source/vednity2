'use strict';
/** Inside a client's account: the first page, one request, a new one, and their own details. */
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

/** Good morning where they are, not where we are. */
function greeting(person, now = new Date()) {
  const hour = Number(new Intl.DateTimeFormat('en-GB', { timeZone: person.zone || 'Asia/Kolkata', hour: '2-digit', hourCycle: 'h23' }).format(now));
  return hour >= 5 && hour < 12 ? 'Good morning' : hour >= 12 && hour < 17 ? 'Good afternoon' : 'Good evening';
}
/** Is somebody at the desk? The hours are India time. */
function deskOpen(now = new Date()) {
  const at = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', weekday: 'long', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(now).map((part) => [part.type, part.value]));
  const time = `${at.hour}:${at.minute}`;
  return site.openDays.includes(at.weekday) && time >= site.opens && time < site.closes;
}
const count = (n, one, many) => (n === 1 ? one : `${['No', 'One', 'Two', 'Three', 'Four', 'Five'][n] || n} ${many}`);
/** One sentence that says how things stand. */
function standing(list) {
  const fresh = list.filter((l) => leads.unread(l, 'client')).length;
  const open = list.filter((l) => l.stage !== 'lost');
  if (fresh) return `${count(fresh, 'One new answer is', 'new answers are')} waiting for you.`;
  if (open.some((l) => l.stage === 'new')) return `We have your request. A person replies within ${site.replyTime}.`;
  if (open.length) return `${count(open.length, 'One request is', 'requests are')} open. Nothing is waiting for you.`;
  return list.length ? 'Nothing is open right now.' : 'This is where your work with us lives.';
}
const lastAt = (l) => (l.last ? l.last.at : l.at);
const latest = (l) => (l.last ? `${l.last.from === 'client' ? 'You' : 'Vednity'}: ${l.last.text}` : l.message);

function home({ person, list, notice, waiting }) {
  const sorted = [...list].sort((a, b) => lastAt(b).localeCompare(lastAt(a)));
  const answer = sorted.find((l) => leads.unread(l, 'client'));
  const joined = notice === 'joined';
  const starters = ['Website', 'Web app', 'SEO', 'Google Ads', 'Video production'].filter((need) => needs.includes(need));
  const body = html`<header class="hey"><div><h1 class="huge">${joined ? 'Welcome' : greeting(person)}, ${first(person.name)}.</h1><p class="lead">${joined ? 'Your account is ready, and your email is confirmed.' : standing(list)}</p></div>${list.length ? html`<a class="btn btn--big" href="/account/new">New request</a>` : ''}</header>
${answer ? html`<a class="answer" href="/account/requests/${answer.id}#messages"><span class="answer__top"><b>Vednity answered</b><time datetime="${answer.last.at}">${when.short(answer.last.at)}</time></span><span class="answer__text">${answer.last.text}</span><span class="answer__go">Read and reply, about ${answer.need}</span></a>` : ''}
<div class="house"><section>${list.length ? html`<h2 class="big">Your requests</h2><ul class="asks">${sorted.map((l) => html`<li><a class="ask-card" href="/account/requests/${l.id}"><span class="ask-card__top"><b>${l.need}</b><time datetime="${lastAt(l)}">${when.short(lastAt(l))}</time></span>
  ${latest(l) ? html`<span class="ask-card__text">${latest(l)}</span>` : ''}${track(l.stage)}${leads.unread(l, 'client') ? html`<span class="stage stage--new">New answer</span>` : ''}</a></li>`)}</ul>`
    : html`<h2 class="big">What do you want to make or sell?</h2><p class="house__say">Choose one to start. You can add details, and your request stays here with where it stands.</p><ul class="starts">${starters.map((need) => html`<li><a href="/account/new?need=${encodeURIComponent(need)}">${need}</a></li>`)}<li><a href="/account/new">Something else</a></li></ul>`}</section>
<aside class="panel"><h2>Talk to us</h2><p>${deskOpen() ? html`<b>Our desk is open now.</b> ` : 'Our desk is closed right now. '}${site.hours}.</p>
  <div class="btnrow"><a class="btn btn--wa" href="${whatsappLink('Hi Vednity, I am writing from my account.')}" target="_blank" rel="noopener">${icons.whatsapp}WhatsApp</a><a class="btn btn--line" href="tel:${site.phoneLink}">Call</a></div>
  ${person.phone ? '' : html`<p class="fine">You have not given us a phone number. <a href="/account/details">Add one</a> if you would like a call.</p>`}</aside></div>`;
  return shell({ title: 'Home', tab: 'requests', body, notice: joined ? '' : notice, waiting, person });
}

function request({ person, lead, messages, notice, waiting, csrf }) {
  const body = html`<p class="back"><a href="/account">Home</a></p>
<header class="title title--lead"><h1 class="huge">${lead.need}</h1><p>Sent ${when.full(lead.at)}</p></header>
${track(lead.stage)}<p class="lead track__line">${LINE[lead.stage] || LINE.new}</p>
<div class="split"><div>${lead.message ? html`<p class="said">${lead.message}</p>` : html`<p class="fine">You did not write a message with this one.</p>`}
  <p class="reply reply--wa"><a class="btn btn--wa" href="${whatsappLink(`Hi Vednity, about my request (${lead.need}):`)}" target="_blank" rel="noopener">${icons.whatsapp}WhatsApp us</a></p></div>
  ${thread({ messages, side: 'client', them: 'Vednity', action: `/account/requests/${lead.id}`, csrf, empty: 'Nothing yet. Add a detail, a link or a question.' })}</div>`;
  return shell({ title: lead.need, tab: 'requests', body, notice, waiting, person });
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
  return shell({ title: 'New request', tab: 'new', body, waiting, person });
}

function details({ person, typed = {}, errors = {}, notice, devices, days, waiting, csrf }) {
  const user = html`<input class="only-read" type="text" name="user" value="${person.email}" autocomplete="username" tabindex="-1" aria-hidden="true" readonly>`;
  const offers = 'name' in typed ? Boolean(typed.offers) : person.offers;
  const body = html`<header class="title"><h1 class="huge">Details</h1></header>
${Object.keys(errors).length ? html`<p class="notice notice--bad" role="alert">Not saved yet. Check the boxes marked below.</p>` : ''}
<section class="part"><header><h2 class="big">You</h2><p class="fine">Your email is <b>${person.email}</b>. To change it, message us.</p></header>
<form class="stack" method="post" action="/account/details">${token(csrf)}
  ${input({ name: 'name', label: 'Your name', value: typed.name || person.name, errors, attrs: 'autocomplete="name" required maxlength="80"' })}
  ${input({ name: 'phone', label: 'Phone or WhatsApp', note: 'optional', value: typed.phone || (person.phone ? phoneText(person.phone) : ''), errors, type: 'tel', attrs: 'autocomplete="tel" inputmode="tel" maxlength="24"' })}
  <label class="tick"><input type="checkbox" name="offers" value="1"${offers ? raw(' checked') : ''}><span>Email me offers now and then</span></label>
  <button class="btn" type="submit" data-busy="Saving">Save</button>
</form></section>
<section class="part"><header><h2 class="big">How you sign in</h2><p class="fine">${person.google ? (person.password ? 'With Google, or with your email and password.' : 'With Google. Add a password if you also want to sign in without it.') : 'With your email and password.'}${person.password ? ' Changing the password signs every other device out.' : ''}</p></header>
${person.password ? html`<form class="stack" method="post" action="/account/password">${token(csrf)}${user}
  ${passwordInput({ name: 'old', label: 'Current password', auto: 'current-password', errors })}
  ${passwordInput({ name: 'password', label: 'New password', help: 'At least 10 characters. Three or four words together work well.', auto: 'new-password', errors })}
  ${passwordInput({ name: 'again', label: 'The new password again', auto: 'new-password' })}
  <button class="btn" type="submit" data-busy="Saving">Change password</button>
</form>` : html`<form class="stack" method="post" action="/account/password/first">${token(csrf)}<p>We email you a code first, to be sure it is you.</p><button class="btn" type="submit" data-busy="Sending the code">Add a password</button></form>`}</section>
<section class="part"><header><h2 class="big">Signed in</h2><p class="fine">${devices === 1 ? 'Only on this device.' : `On ${devices} devices.`} With "Keep me signed in" it lasts ${days} days.</p></header>
<div class="btnrow"><form method="post" action="/account/logout">${token(csrf)}<button class="btn" type="submit">Sign out</button></form>${devices > 1 ? html`<form method="post" action="/account/others">${token(csrf)}<button class="btn btn--line" type="submit">Sign out the others</button></form>` : ''}</div></section>
<section class="part"><header><h2 class="big">Close the account</h2><p class="fine">Erases your name, email, phone and password from your account. Requests you already sent stay with us as enquiries. Ask us and we erase those too.</p></header>
<form class="stack" method="post" action="/account/erase" data-sure="Close your account? This cannot be undone.">${token(csrf)}${user}
  ${person.password ? passwordInput({ name: 'gone', label: 'Your password', auto: 'current-password', errors }) : input({ name: 'gone', label: 'Type your email to be sure', errors, type: 'email', attrs: 'autocomplete="off" autocapitalize="none" spellcheck="false" required maxlength="120"' })}<button class="btn btn--line" type="submit">Close my account</button></form></section>`;
  return shell({ title: 'Details', tab: 'details', body, notice, waiting, person });
}

module.exports = { home, greeting, request, fresh, details };
