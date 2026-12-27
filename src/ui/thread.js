'use strict';
/** Messages about one request, seen from either side. While the page is open, desk.js fetches new ones by itself. */
const { html, raw } = require('./html');
const when = require('../admin/when');

/** Turns the addresses in a message into links. Everything else stays plain text. */
const linked = (text) => String(text).split(/(https?:\/\/[^\s<>"']+[^\s<>"'.,;:!?)\]])/g).map((part, i) => (i % 2 ? html`<a href="${part}" target="_blank" rel="noopener noreferrer nofollow">${part.replace(/^https?:\/\/(www\.)?/, '')}</a>` : part));
const time = (at) => { const short = when.short(at); return /[ap]m$/.test(short) ? short : `${short}, ${when.clock(at)}`; };

module.exports = ({ messages, side, them, action, csrf, empty }) => html`<section class="thread" id="messages" data-live><h2 class="big">Messages</h2>
<div data-live-list>${messages.length ? html`<ol>${messages.map((m) => html`<li class="bubble${m.from === side ? ' bubble--mine' : ''}"><p>${linked(m.text)}</p><span>${m.from === side ? 'You' : them}, ${time(m.at)}</span></li>`)}</ol>` : html`<p class="fine">${empty}</p>`}</div>
<form method="post" action="${action}">${raw(`<input type="hidden" name="csrf" value="${csrf}">`)}<label class="label" for="message">Write to ${them}</label><textarea class="field" id="message" name="message" rows="3" maxlength="3000" required></textarea><p class="error" data-live-error role="alert"></p><button class="btn" type="submit" data-busy="Sending">Send</button></form></section>`;
