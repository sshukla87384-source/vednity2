'use strict';
/** Messages about one request, seen from either side. */
const { html, raw } = require('./html');
const when = require('../admin/when');

module.exports = ({ messages, side, them, action, csrf, empty }) => html`<section class="thread" id="messages"><h2 class="big">Messages</h2>
${messages.length ? html`<ol>${messages.map((m) => html`<li class="bubble${m.from === side ? ' bubble--mine' : ''}"><p>${m.text}</p><span>${m.from === side ? 'You' : them}, ${when.short(m.at)}${/[ap]m$/.test(when.short(m.at)) ? '' : `, ${when.clock(m.at)}`}</span></li>`)}</ol>` : html`<p class="fine">${empty}</p>`}
<form method="post" action="${action}">${raw(`<input type="hidden" name="csrf" value="${csrf}">`)}<label class="label" for="message">Write to ${them}</label><textarea class="field" id="message" name="message" rows="3" maxlength="3000" required></textarea><button class="btn" type="submit" data-busy="Sending">Send</button></form></section>`;
