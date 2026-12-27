'use strict';
/** Inside a client's account: home, requests, one request with its price and messages, a new one, and their own details. */
const { html, raw, asset, icons, draw, shell, token, problem, input, passwordInput } = require('./shell');
const { openNow } = require('../ui/parts');
const thread = require('../ui/thread');
const leads = require('../features/leads');
const activity = require('../features/activity');
const { services, needs } = require('../content');
const { site, whatsappLink } = require('../config');
const when = require('../admin/when');
const { phoneText } = require('../features/details');

// What the owner calls a stage, in words for the person waiting.
const STEPS = [{ id: 'new', label: 'Received' }, { id: 'talking', label: 'Talking' }, { id: 'won', label: 'Making' }, { id: 'done', label: 'Delivered' }];
const LINE = { new: `We have it. A person answers within ${site.replyTime}.`, talking: 'We are talking it through with you.', won: 'We are working on it.', done: 'Delivered. Write below if anything is not right.', lost: 'This one is closed. Write below to open it again.' };
const first = (name) => name.split(/\s+/)[0];
const go = draw('<path d="M9 5.500l6.500 6.500L9 18.500"/>');

/* ---------- Pieces ---------- */

const track = (stage) => { const at = STEPS.findIndex((s) => s.id === stage); return stage === 'lost' ? html`<p class="stage stage--lost">Closed</p>` : html`<ol class="track" aria-label="Progress">${STEPS.map((s, i) => html`<li class="${i < at ? 'is-past' : i === at ? 'is-now' : ''}"${i === at ? raw(' aria-current="step"') : ''}><i></i><span>${s.label}</span></li>`)}</ol>`; };
/** The 3D picture of the first service in a request. */
const pictureOf = (need) => { const word = String(need || '').split(', ')[0]; const found = services.find((s) => s.need_label === word); return asset(found ? `img/services/${found.slug}.webp` : 'img/services/branding.webp'); };
const tiles = html`<ul class="tiles">${services.map((s) => html`<li><a href="/account/new?need=${encodeURIComponent(s.need_label)}"><img src="${asset(`img/services/${s.slug}.webp`)}" width="720" height="720" alt=""><span>${s.need_label === 'Facebook and Instagram ads' ? 'Insta and FB ads' : s.name}</span></a></li>`)}</ul>`;
const flag = (lead) => ({ price: html`<span class="stage stage--price">Price ready</span>`, answer: html`<span class="stage stage--new">New answer</span>` })[leads.waits(lead)] || '';
const card = (l) => html`<li><a class="ask-card" href="/account/requests/${l.id}"><img src="${pictureOf(l.need)}" width="720" height="720" alt="">
  <span class="ask-card__words"><b>${l.need}</b><span class="ask-card__text">${l.last ? html`${l.last.from === 'owner' ? 'Vednity: ' : 'You: '}${l.last.text}` : l.message}</span></span>
  <time datetime="${l.last ? l.last.at : l.at}">${when.short(l.last ? l.last.at : l.at)}</time>${track(l.stage)}${flag(l)}</a></li>`;
const person = () => html`<section class="human"><div class="human__face" aria-hidden="true">${site.founder.split(' ').map((w) => w[0]).join('')}</div><div><h2 class="big">${site.founder}</h2><p>Founder. Reads every request.</p>${openNow()}</div>
  <div class="btnrow"><a class="btn btn--wa" href="${whatsappLink('Hi Vednity, I have a question.')}" target="_blank" rel="noopener">${icons.whatsapp}WhatsApp</a><a class="btn btn--line" href="tel:${site.phoneLink}">Call</a></div></section>`;

/* ---------- Pages ---------- */

function home({ person: me, list, notice, waiting }) {
  const open = list.filter((l) => !['done', 'lost'].includes(l.stage));
  const next = list.find((l) => leads.waits(l) === 'price') || list.find((l) => leads.waits(l) === 'answer');
  const lead = next && (next.quote && leads.waits(next) === 'price'
    ? { title: 'Your price is ready.', big: next.quote.amount, text: next.need, button: 'See it and answer' }
    : { title: 'You have an answer.', big: '', text: next.last.text, button: 'Read and answer' });
  const start = html`<section class="block"><header class="block__head"><h2 class="big">${list.length ? 'Start something new' : 'Pick what you need'}</h2></header>${tiles}<p class="block__foot"><a class="link" href="/account/new">Not sure? Write it in your own words</a></p></section>`;
  const body = html`<header class="hello-top"><p>Hello, ${first(me.name)}.</p><h1 class="huge">${lead ? lead.title : open.length ? 'We are on it.' : list.length ? 'What comes next?' : 'What shall we make?'}</h1></header>
${lead ? html`<a class="next" href="/account/requests/${next.id}">${lead.big ? html`<b class="next__price">${lead.big}</b>` : ''}<span class="next__text">${lead.text}</span><span class="btn btn--white">${lead.button}</span></a>` : ''}
${list.length ? html`<section class="block"><header class="block__head"><h2 class="big">Your requests</h2>${list.length > 3 ? html`<a class="link" href="/account/requests">All ${list.length}</a>` : ''}</header><ul class="asks">${(open.length ? open : list).slice(0, 3).map(card)}</ul></section>` : ''}
${start}
${list.length ? '' : html`<section class="block"><header class="block__head"><h2 class="big">What happens then</h2></header><ol class="steps">
  <li><b>You write to us</b><span>Two lines are enough.</span></li><li><b>We ask, then send a price</b><span>Within ${site.replyTime}. It says what is included.</span></li><li><b>You say yes</b><span>Here, with one tap. Nothing starts before that.</span></li><li><b>We make it</b><span>You see where it stands and write to us any time.</span></li></ol></section>`}
${person()}
<nav class="rows" aria-label="Also useful"><a href="${site.links.check}"><span><b>Check your website</b><small>Twelve things, free, in a few seconds</small></span>${go}</a><a href="${site.links.report}"><span><b>What could ads bring back?</b><small>Move the sliders and see</small></span>${go}</a>${me.phone ? '' : html`<a href="/account/details#you"><span><b>Add your phone number</b><small>So we can call you about a request</small></span>${go}</a>`}</nav>`;
  return shell({ title: 'Home', tab: 'home', body, notice, waiting });
}

function requests({ list, notice, waiting }) {
  const open = list.filter((l) => !['done', 'lost'].includes(l.stage));
  const past = list.filter((l) => ['done', 'lost'].includes(l.stage));
  const body = html`<header class="title"><h1 class="huge">Requests</h1>${list.length ? html`<a class="btn" href="/account/new">New request</a>` : ''}</header>
${open.length ? html`<ul class="asks">${open.map(card)}</ul>` : ''}
${past.length ? html`<h2 class="big asks__head">Finished</h2><ul class="asks">${past.map(card)}</ul>` : ''}
${list.length ? '' : html`<div class="empty"><p class="big">Nothing sent yet.</p><p>Your requests appear here, with the price, the messages and where each one stands.</p><a class="btn" href="/account/new">Send the first one</a></div>`}`;
  return shell({ title: 'Requests', tab: 'requests', body, notice, waiting });
}

const priceCard = ({ lead, csrf }) => { const q = lead.quote; return html`<section class="price" id="price"><p class="price__for">The price for this work</p><p class="price__sum">${q.amount}</p><p class="price__covers">${q.covers}</p>
${q.agreed ? html`<p class="price__yes">${icons.pass}You said yes on ${when.full(q.agreed)}.</p>` : html`<div class="btnrow"><form method="post" action="/account/requests/${lead.id}/agree" data-sure="Say yes to ${q.amount}?">${token(csrf)}<input type="hidden" name="at" value="${q.at}"><button class="btn btn--big" type="submit" data-busy="Sending">Yes, go ahead</button></form><a class="btn btn--big btn--line" href="#messages">Ask first</a></div>
<p class="fine">With your yes the <a href="${site.links.terms}">terms</a> and the <a href="${site.links.refunds}">refund policy</a> apply. You pay nothing on this page.</p>`}</section>`; };

function request({ lead, messages, notice, waiting, csrf }) {
  const body = html`<p class="back"><a href="/account/requests">All requests</a></p>
<header class="topic"><img src="${pictureOf(lead.need)}" width="720" height="720" alt=""><div><h1 class="huge">${lead.need}</h1><p>Sent ${when.full(lead.at)}</p></div></header>
${track(lead.stage)}<p class="lead track__line">${lead.quote && !lead.quote.agreed && lead.stage !== 'lost' ? 'The price is ready. Have a look and tell us.' : LINE[lead.stage] || LINE.new}</p>
<div class="split split--talk"><div>${lead.quote ? priceCard({ lead, csrf }) : ''}
  <details class="fold"${messages.length || lead.quote ? '' : raw(' open')}><summary><span><b>What you sent</b></span>${icons.plus}</summary><div class="fold__in">${lead.message ? html`<p class="said">${lead.message}</p>` : html`<p class="fine">You did not write a message with this one.</p>`}
  <dl class="facts">${[['When', lead.when], ['Budget', lead.budget], ['Business', lead.business]].filter(([, v]) => v).map(([k, v]) => html`<div><dt>${k}</dt><dd>${v}</dd></div>`)}</dl></div></details>
  <p class="reply reply--wa"><a class="btn btn--line" href="${whatsappLink(`Hi Vednity, about my request (${lead.need}):`)}" target="_blank" rel="noopener">${icons.whatsapp}Talk on WhatsApp</a></p></div>
  ${thread({ messages, side: 'client', them: 'Vednity', action: `/account/requests/${lead.id}`, csrf, empty: 'Nothing yet. Add a detail, a link or a question.' })}</div>`;
  return shell({ title: lead.need, tab: 'requests', body, notice, waiting });
}

function fresh({ person: me, errors = {}, typed = {}, waiting, csrf }) {
  const chosen = [].concat(typed.need || []);
  const pick = (value, label, image) => html`<label class="pick"><input type="checkbox" name="need" value="${value}"${chosen.includes(value) ? raw(' checked') : ''}><span>${image ? html`<img src="${asset(image)}" width="720" height="720" alt="">` : ''}<b>${label}</b></span></label>`;
  const others = needs.filter((n) => !services.some((s) => s.need_label === n));
  const body = html`<header class="title"><h1 class="huge">New request</h1></header>
${Object.keys(errors).length ? html`<p class="notice notice--bad" role="alert">${errors.form || 'Not sent yet. Check the boxes marked below.'}</p>` : ''}
<form class="stack stack--wide wish" method="post" action="/account/new">${token(csrf)}
  <fieldset class="picks"><legend class="label">What do you need? <span class="label__note">Tap as many as you like</span></legend>${services.map((s) => pick(s.need_label, s.need_label === 'Facebook and Instagram ads' ? 'Insta and FB ads' : s.name, `img/services/${s.slug}.webp`))}</fieldset>
  <fieldset class="chips chips--more"><legend class="only-read">Or</legend>${others.map((n) => html`<label class="chip"><input type="checkbox" name="need" value="${n}"${chosen.includes(n) ? raw(' checked') : ''}><span>${n}</span></label>`)}</fieldset>
  <div class="row-field"><label class="label" for="f-message">Tell us about it</label><textarea class="field" id="f-message" name="message" rows="5" maxlength="2000" required placeholder="What you sell, who buys it, and what you want to happen">${typed.message || ''}</textarea>${problem(errors, 'message')}</div>
  <fieldset class="chips"><legend class="label">When do you need it? <span class="label__note">optional</span></legend>${leads.WHEN.map((w) => html`<label class="chip"><input type="radio" name="when" value="${w}"${typed.when === w ? raw(' checked') : ''}><span>${w}</span></label>`)}</fieldset>
  <div class="pair">${input({ name: 'budget', label: 'What do you plan to spend?', note: 'optional', value: typed.budget || '', errors, attrs: 'maxlength="60" autocomplete="off" placeholder="In any currency"' })}
  ${input({ name: 'business', label: 'Business name or website', note: 'optional', value: typed.business || '', errors, attrs: 'maxlength="140" autocomplete="organization"' })}</div>
  <button class="btn btn--big" type="submit" data-busy="Sending">Send it</button>
  <p class="fine">We answer ${me.phone ? 'here, by email or on your phone' : 'here and by email'} within ${site.replyTime}.</p>
</form>`;
  return shell({ title: 'New request', tab: 'new', body, waiting });
}

/** One closed drawer on the details page. It opens by itself when something inside needs fixing. */
const fold = ({ id, title, now, open = false, body }) => html`<details class="fold" id="${id}"${open ? raw(' open') : ''}><summary><span><b>${title}</b><small>${now}</small></span>${icons.plus}</summary><div class="fold__in">${body}</div></details>`;

function details({ person: me, typed = {}, errors = {}, notice, said, devices, days, mailReady, google, waiting, csrf }) {
  const user = html`<input class="only-read" type="text" name="user" value="${me.email}" autocomplete="username" tabindex="-1" aria-hidden="true" readonly>`;
  const form = (action, inside, sure = '') => html`<form class="stack" method="post" action="/account/${action}"${sure ? html` data-sure="${sure}"` : ''}>${token(csrf)}${inside}</form>`;
  const button = (label, kind = 'btn', busy = 'Saving') => html`<button class="${kind}" type="submit" data-busy="${busy}">${label}</button>`;
  const link = mailReady ? form('password/link', button(me.password ? 'I forgot the current one' : 'Email me a link to set one', me.password ? 'link' : 'btn', 'Sending')) : '';
  const wrong = (...names) => names.some((n) => errors[n]);
  const body = html`<div class="self"><header class="me"><div class="me__face" aria-hidden="true">${first(me.name).charAt(0).toUpperCase()}</div><div><h1 class="big">${me.name}</h1><p>${me.email}</p><p class="fine">With us since ${when.month(me.at)}</p></div></header>
<div>${said ? html`<p class="notice${said.ok ? '' : ' notice--bad'}" role="alert">${said.message}</p>` : ''}
${Object.keys(errors).length ? html`<p class="notice notice--bad" role="alert">Not saved yet. Check the boxes marked below.</p>` : ''}
<div class="folds">
${fold({ id: 'you', title: 'About you', now: [me.phone ? phoneText(me.phone) : 'No phone number yet', me.business].filter(Boolean).join(', '), open: wrong('name', 'phone') || !me.phone, body: form('details', html`
  ${input({ name: 'name', label: 'Your name', value: typed.name || me.name, errors, attrs: 'autocomplete="name" required maxlength="80"' })}
  ${input({ name: 'phone', label: 'Phone or WhatsApp', note: 'optional', value: typed.phone || (me.phone ? phoneText(me.phone) : ''), errors, type: 'tel', attrs: 'autocomplete="tel" inputmode="tel" maxlength="24"' })}
  ${input({ name: 'business', label: 'Business name or website', note: 'optional', value: typed.business || me.business || '', errors, attrs: 'maxlength="140" autocomplete="organization"' })}
  <p class="fine">You sign in with ${me.email}. To change it, message us.</p>${button('Save')}`) })}
${google || me.google ? fold({ id: 'google', title: 'Google', now: me.google ? `Joined, as ${me.google.email}` : 'Not joined', body: me.google
    ? html`<p>You can open your account with "Continue with Google".</p>${me.password ? form('google/leave', button('Stop using Google', 'btn btn--line')) : html`<p class="fine">To stop using it, set a password first.</p>`}`
    : html`<p>Join your Google account and sign in with one tap. We see your name and email address, nothing else.</p><a class="btn btn--google" href="/account/google?join=1"><img src="${asset('img/google.svg')}" width="22" height="22" alt="">Join my Google account</a>` }) : ''}
${fold({ id: 'password', title: 'Password', now: me.password ? `Set ${when.day(me.password.at)}` : 'None. You sign in with Google', open: wrong('old', 'password'), body: me.password ? html`${form('password', html`${user}
  ${passwordInput({ name: 'old', label: 'Current password', auto: 'current-password', errors })}
  ${passwordInput({ name: 'password', label: 'New password', help: 'At least 10 characters. Three or four words together work well.', auto: 'new-password', errors })}
  ${passwordInput({ name: 'again', label: 'The new password again', auto: 'new-password' })}
  <p class="fine">Changing it signs every other device out.</p>${button('Change password')}`)}${link}` : html`<p>With a password you can also get in without Google.</p>${link}` })}
${fold({ id: 'devices', title: 'Devices', now: devices.length === 1 ? 'Signed in on this one only' : `Signed in on ${devices.length}`, body: html`<ul class="devices">${devices.map((d) => html`<li><span><b>${activity.device(d.agent)}</b><small>${d.here ? 'This device' : `Since ${when.short(new Date(d.at).toISOString())}`}</small></span>${d.here ? '' : html`<form method="post" action="/account/devices">${token(csrf)}<input type="hidden" name="device" value="${d.id}"><button class="link" type="submit">Sign out</button></form>`}</li>`)}</ul>${devices.length > 1 ? form('others', button('Sign out all the others', 'btn btn--line')) : ''}<p class="fine">With "Keep me signed in" a device stays in for ${days} days.</p>` })}
${fold({ id: 'offers', title: 'Offer emails', now: me.offers ? 'On' : 'Off', body: form('offers', html`<label class="tick"><input type="checkbox" name="offers" value="1"${me.offers ? raw(' checked') : ''}><span>Email me offers now and then</span></label><p class="fine">Answers to your requests always come by email.</p>${button('Save')}`) })}
${fold({ id: 'close', title: 'Close the account', now: 'Erases your details', open: wrong('gone'), body: html`<p>This erases your name, email, phone and password from your account. Requests you already sent stay with us as enquiries. Ask us and we erase those too.</p>${form('erase', html`${me.password ? html`${user}${passwordInput({ name: 'gone', label: 'Your password', auto: 'current-password', errors })}` : input({ name: 'gone', label: `Type ${me.email} to be sure`, errors, type: 'email', attrs: 'autocomplete="off" autocapitalize="none" required maxlength="120"' })}${button('Close my account', 'btn btn--line', 'Closing')}`, 'Close your account? This cannot be undone.')}` })}
</div>
<form class="signout" method="post" action="/account/logout">${token(csrf)}<button class="btn btn--big btn--line" type="submit">Sign out</button></form></div></div>`;
  return shell({ title: 'You', tab: 'details', body, notice, waiting });
}

module.exports = { home, requests, request, fresh, details };
