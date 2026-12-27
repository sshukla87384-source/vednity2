'use strict';
/** People with an account, one of them, and the offers sent to those who asked for them. */
const { html, raw, icons, shell, token, problem, input } = require('./shell');
const { STAGES } = require('../features/leads');
const when = require('./when');

const label = (id) => (STAGES.find((s) => s.id === id) || STAGES[0]).label;
const marks = (p) => html`${p.blocked ? html`<span class="stage stage--lost">Closed</span>` : ''}${p.offers ? html`<span class="stage stage--${p.verified ? 'won' : 'lost'}">${p.verified ? 'Wants offers' : 'Wants offers, email not confirmed'}</span>` : ''}`;

function list({ people, requests, ready, offers, mailReady, notice, fresh }) {
  const body = html`<header class="title"><h1 class="huge">Clients</h1><a class="btn" href="/admin/offers/new">Write an offer</a></header>
${mailReady ? '' : html`<p class="notice notice--ask">No emails go out yet, so there is no welcome email and no offer. <a href="/admin/site#email">Set up the email</a></p>`}
${offers.length ? html`<section class="part"><header><h2 class="big">Offers</h2><p class="fine">${ready === 1 ? 'One client gets' : `${ready} clients get`} offers right now: they asked for them and confirmed their email.</p></header>
<ul class="leads">${offers.map((o) => html`<li class="lead-row"><a class="lead-row__open" href="/admin/offers/${o.id}"><span class="lead-row__top"><b>${o.subject}</b><time datetime="${o.at}">${when.short(o.started || o.at)}</time></span><span class="stage stage--${{ draft: 'lost', sending: 'talking', sent: 'won' }[o.state]}">${o.state === 'draft' ? 'Not sent' : o.state === 'sending' ? `Sending, ${o.done || 0} of ${o.to.length}` : `Sent to ${o.done || 0}`}</span></a></li>`)}</ul></section>` : ''}
${people.length ? html`<ul class="leads">${people.map((p) => html`<li class="lead-row"><a class="lead-row__open" href="/admin/clients/${p.id}"><span class="lead-row__top"><b>${p.name}</b><time datetime="${p.at}">${when.short(p.at)}</time></span><span class="lead-row__need">${p.email}</span><span class="lead-row__text">${requests(p.id) === 1 ? 'One request' : `${requests(p.id) || 'No'} requests`}</span><span class="marks">${marks(p)}</span></a></li>`)}</ul>`
    : html`<div class="empty"><p class="big">Nobody has an account yet.</p><p>Clients make their own on the website, under Sign in. They appear here, and you get an email.</p></div>`}`;
  return shell({ title: 'Clients', tab: 'clients', body, notice, fresh });
}

function one({ person: p, requests, link, notice, fresh, csrf }) {
  const button = (action, text, sure = '') => html`<form method="post" action="/admin/clients/${p.id}/${action}"${sure ? raw(` data-sure="${sure}"`) : ''}>${token(csrf)}<button class="btn btn--line" type="submit">${text}</button></form>`;
  const hand = link && p.phone ? `https://wa.me/${p.phone}?text=${encodeURIComponent(`Hi ${p.name.split(/\s+/)[0]}, open this link to choose a new password for your Vednity account. It works once, for an hour: ${link}`)}` : '';
  const body = html`<p class="back"><a href="/admin/clients">All clients</a></p>
<header class="title title--lead"><h1 class="huge">${p.name}</h1><p>${p.email}</p></header>
<div class="reply">${p.phone ? html`<a class="btn btn--big btn--wa" href="https://wa.me/${p.phone}" target="_blank" rel="noopener">${icons.whatsapp}WhatsApp</a><a class="btn btn--big" href="tel:+${p.phone}">Call</a>` : ''}<a class="btn btn--big btn--line" href="mailto:${p.email}">Email</a></div>
<div class="split"><section><h2 class="big">Requests</h2>${requests.length ? html`<ul class="leads">${requests.map((l) => html`<li class="lead-row"><a class="lead-row__open" href="/admin/enquiries/${l.id}"><span class="lead-row__top"><b>${l.need}</b><time datetime="${l.at}">${when.short(l.at)}</time></span>${l.message ? html`<span class="lead-row__text">${l.message}</span>` : ''}<span class="stage stage--${l.stage}">${label(l.stage)}</span></a></li>`)}</ul>` : html`<p class="fine">None yet.</p>`}</section>
<div class="panel"><dl class="facts"><div><dt>Account since</dt><dd>${when.full(p.at)}</dd></div><div><dt>Last sign-in</dt><dd>${p.seen ? when.full(p.seen) : 'Never'}</dd></div><div><dt>Email</dt><dd>${p.verified ? 'Confirmed' : 'Not confirmed yet'}</dd></div><div><dt>Signs in with</dt><dd>${p.google ? (p.password ? 'Google or a password' : 'Google') : 'A password'}</dd></div><div><dt>Agreed to the terms</dt><dd>${p.agreed && p.agreed.terms ? when.full(p.agreed.terms) : 'Before this was asked'}</dd></div><div><dt>Offers</dt><dd>${p.offers ? `Yes${p.agreed && p.agreed.offers ? `, since ${when.full(p.agreed.offers)}` : ''}` : p.agreed && p.agreed.stopped ? `Stopped ${when.full(p.agreed.stopped)}` : 'No'}</dd></div></dl>
${link ? html`<div class="linkbox"><p><b>Link for a new password.</b> It works once, for an hour. Send it only to this person.</p><code>${link}</code>${hand ? html`<a class="btn btn--wa" href="${hand}" target="_blank" rel="noopener">${icons.whatsapp}Send on WhatsApp</a>` : ''}</div>` : html`<div class="btnrow">${button('link', 'They forgot their password')}${p.blocked ? button('open', 'Open the account again') : button('block', 'Close the account', 'Close this account? They are signed out and cannot sign in.')}</div>`}</div></div>
<form class="erase" method="post" action="/admin/clients/${p.id}/erase" data-sure="Erase this account? Their requests stay in your enquiries.">${token(csrf)}<button class="link" type="submit">Erase this account</button></form>`;
  return shell({ title: p.name, tab: 'clients', body, notice, fresh });
}

function offerForm({ offer = {}, id = '', errors = {}, notice, fresh, csrf }) {
  const v = (key) => offer[key] || '';
  const body = html`<p class="back"><a href="/admin/clients">Clients and offers</a></p><header class="title"><h1 class="huge">${id ? 'Change the offer' : 'Write an offer'}</h1></header>
${Object.keys(errors).length ? html`<p class="notice notice--bad" role="alert">${errors.form || 'Not saved yet. Check the boxes marked below.'}</p>` : ''}
<form class="stack stack--wide" method="post" action="/admin/offers${id ? `/${id}` : ''}">${token(csrf)}
  ${input({ name: 'subject', label: 'Subject', value: v('subject'), errors, help: 'What they see in their inbox. Say the offer itself, not "Special offer".', attrs: 'maxlength="90" required autocomplete="off"' })}
  ${input({ name: 'title', label: 'Headline in the email', value: v('title'), errors, attrs: 'maxlength="70" required autocomplete="off"' })}
  <div class="row-field"><label class="label" for="f-text">The offer</label><p class="fine" id="help-text">What they get, who it is for, and the last day. It starts with "Hi" and their name by itself.</p><textarea class="field" id="f-text" name="text" rows="7" maxlength="1800" required aria-describedby="help-text error-text">${v('text')}</textarea>${problem(errors, 'text')}</div>
  <div class="pair">${input({ name: 'code', label: 'Offer code', note: 'optional', value: v('code'), errors, attrs: 'maxlength="24" autocapitalize="characters" autocomplete="off"' })}${input({ name: 'button', label: 'Words on the button', note: 'optional', value: v('button'), errors, attrs: 'maxlength="30" autocomplete="off" placeholder="Have a look"' })}</div>
  ${input({ name: 'url', label: 'Where the button leads', note: 'optional', value: v('url'), errors, attrs: 'inputmode="url" maxlength="300" autocapitalize="none" spellcheck="false" autocomplete="off" placeholder="vednity.in/contact"' })}
  <div class="row-field"><span class="label" id="image-label">Picture <span class="label__note">optional, there is a 3D one if you add none</span></span><div class="drop" data-drop><div class="drop__view" data-drop-view>${offer.image ? html`<img src="/media/${offer.image.file}" width="${offer.image.width}" height="${offer.image.height}" alt="The picture used now">` : ''}</div>
    <label class="btn btn--line drop__pick"><input type="file" accept="image/*" data-drop-file aria-labelledby="image-label"><span data-drop-label>${offer.image ? 'Choose another' : 'Choose a photo'}</span></label></div><input type="hidden" name="image_data" value="" data-drop-data><p class="error" data-drop-error>${errors.image || ''}</p></div>
  <button class="btn btn--big" type="submit" data-busy="Saving">Save and see it</button>
</form>`;
  return shell({ title: 'Offer', tab: 'clients', body, notice, fresh });
}

function offerPage({ offer: o, ready, bulk, paused, me, notice, said, fresh, csrf }) {
  const draft = o.state === 'draft';
  const body = html`<p class="back"><a href="/admin/clients">Clients and offers</a></p><header class="title title--lead"><h1 class="huge">${o.subject}</h1><p>${draft ? 'Not sent yet' : o.state === 'sending' ? `Sending: ${o.done || 0} of ${o.to.length} so far` : `Sent to ${o.done || 0} ${o.done === 1 ? 'person' : 'people'}, ${when.full(o.ended || o.started)}`}</p></header>
${said ? html`<p class="notice${said.ok ? '' : ' notice--bad'}" role="status">${said.message}</p>` : ''}
<div class="split"><iframe class="mail-view" src="/admin/offers/${o.id}/view" title="How the email looks" sandbox></iframe>
<div class="panel">${draft ? html`${bulk ? html`<h2>Send it</h2><p>${ready ? `It goes to ${ready === 1 ? 'one client' : `${ready} clients`} who asked for offers and confirmed their email. Each email has a link to stop them.` : 'No client has asked for offers and confirmed their email yet. Save it here and send it later.'}</p>
  <form method="post" action="/admin/offers/${o.id}/test">${token(csrf)}<button class="btn btn--line" type="submit" data-busy="Sending">Send a test to ${me}</button></form>
  ${ready ? html`<form method="post" action="/admin/offers/${o.id}/send" data-sure="Send this offer to ${ready} ${ready === 1 ? 'client' : 'clients'} now? It cannot be taken back.">${token(csrf)}<button class="btn" type="submit" data-busy="Sending">Send to ${ready} ${ready === 1 ? 'client' : 'clients'}</button></form>` : ''}` : html`<p>Offers need a mailbox, because the hosting server sends only a few emails a day. <a href="/admin/site#email">Connect a mailbox</a></p>`}
  <a class="link" href="/admin/offers/${o.id}/change">Change it</a>`
    : html`<dl class="facts"><div><dt>Sent</dt><dd>${o.done || 0} of ${o.to.length}</dd></div>${o.failed ? html`<div><dt>Could not be sent</dt><dd>${o.failed}</dd></div>` : ''}</dl>${o.state === 'sending' ? html`<p>${paused ? 'Your mailbox has a daily limit. The rest go out tomorrow, by themselves.' : 'They go out one by one. You can leave this page.'}</p>` : ''}`}</div></div>
${o.state === 'sending' ? '' : html`<form class="erase" method="post" action="/admin/offers/${o.id}/erase" data-sure="Erase this offer from the list?">${token(csrf)}<button class="link" type="submit">Erase this offer</button></form>`}`;
  return shell({ title: o.subject, tab: 'clients', body, notice, fresh });
}

module.exports = { list, one, offerForm, offerPage };
