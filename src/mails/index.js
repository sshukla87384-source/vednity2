'use strict';
/**
 * Every email the site sends, as { subject, text, html }.
 *
 * An email is a list of blocks. Both versions, the designed one and the plain one, are made from the same
 * list, so they can never say different things. The design has to work with every picture blocked, which is
 * how a first email from a new sender is shown, so all that matters is text: only offers have a picture. Colours are chosen to survive the dark mode of mail apps.
 */
const { html, raw } = require('../ui/html');
const { site } = require('../config');
const when = require('../admin/when');
const { phoneText } = require('../features/details');

const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const INK = '#0d0b16'; const SOFT = '#5b5966'; const HAIR = '#dedee5';
const SHADOWS = 'box-shadow:-5px 6px 0 #12b8ff,0 10px 0 #ff3f97,5px 6px 0 #ffc913';
const picture = (name) => `${site.origin}/assets/img/mail/${name}`;
const first = (name) => { const word = String(name || '').trim().split(/\s+/)[0] || 'there'; return word.charAt(0).toUpperCase() + word.slice(1); };
const table = (style, inside, width = '100%') => html`<table role="presentation" width="${width}" cellpadding="0" cellspacing="0" border="0" style="${raw(style)}">${inside}</table>`;

/* ---------- The blocks ---------- */

const BLOCKS = {
  p: {
    html: ({ text }) => html`<p style="margin:0 0 18px;font:400 16px/1.6 ${raw(FONT)};color:${INK};white-space:pre-line">${text}</p>`,
    text: ({ text }) => text,
  },
  small: {
    html: ({ text }) => html`<p style="margin:0 0 14px;font:400 14px/1.55 ${raw(FONT)};color:${SOFT}">${text}</p>`,
    text: ({ text }) => text,
  },
  code: {
    // One piece of text, so a long press copies all six digits together.
    html: ({ text }) => table(`margin:6px 0 38px;border-collapse:separate;border:2px solid ${INK};border-radius:18px;${SHADOWS}`, html`<tr><td align="center" style="padding:24px 8px 22px;font:700 42px/1 ${raw(FONT)};letter-spacing:9px;color:${INK}"><span style="padding-left:9px">${text}</span></td></tr>`),
    text: ({ text }) => text,
  },
  price: {
    html: ({ text }) => html`<p style="margin:0 0 14px;font:700 34px/1.1 ${raw(FONT)};letter-spacing:-1px;color:${INK}">${text}</p>`,
    text: ({ text }) => text,
  },
  quote: {
    html: ({ text }) => table('margin:2px 0 26px', html`<tr><td width="4" style="background:#ff3f97;font-size:0;line-height:0">&nbsp;</td><td style="padding:4px 0 4px 18px;font:400 17px/1.55 ${raw(FONT)};color:${INK};white-space:pre-line">${text}</td></tr>`),
    text: ({ text }) => text,
  },
  facts: {
    html: ({ rows }) => table('margin:2px 0 28px', rows.map(([name, value]) => html`<tr><td style="padding:12px 16px 12px 0;border-top:1px solid ${HAIR};font:400 15px/1.45 ${raw(FONT)};color:${SOFT};vertical-align:top;width:34%">${name}</td><td style="padding:12px 0;border-top:1px solid ${HAIR};font:600 15px/1.45 ${raw(FONT)};color:${INK};word-break:break-word">${value}</td></tr>`)),
    text: ({ rows }) => rows.map(([name, value]) => `${name}: ${value}`).join('\n'),
  },
  button: {
    html: ({ label, url }) => table('margin:8px 0 36px;border-collapse:separate', html`<tr><td style="border-radius:99px;background:${INK};${raw(SHADOWS.replace(/5px 6px/g, '4px 6px').replace('10px', '9px'))}"><a href="${url}" style="display:inline-block;padding:16px 30px 15px;font:600 16px/1.2 ${raw(FONT)};color:#ffffff;text-decoration:none;border-radius:99px">${label}</a></td></tr>`, 'auto'),
    text: ({ label, url }) => `${label}: ${url}`,
  },
  coupon: {
    html: ({ text }) => table('margin:4px 0 26px;border-collapse:separate', html`<tr><td style="padding:14px 24px 13px;border:2px dashed ${INK};border-radius:16px;font:700 24px/1.2 ${raw(FONT)};letter-spacing:2px;color:${INK}">${text}</td></tr>`, 'auto'),
    text: ({ text }) => `Code: ${text}`,
  },
  sign: {
    html: () => html`<p style="margin:0 0 18px;font:600 16px/1.45 ${raw(FONT)};color:${INK}">${site.founder}<br><span style="font-weight:400;color:${SOFT}">Founder, Vednity</span></p>`,
    text: () => `${site.founder}\nFounder, Vednity`,
  },
};
const b = {
  p: (text) => ({ is: 'p', text }), small: (text) => ({ is: 'small', text }), code: (text) => ({ is: 'code', text }), price: (text) => ({ is: 'price', text }), quote: (text) => ({ is: 'quote', text }),
  coupon: (text) => ({ is: 'coupon', text }), sign: () => ({ is: 'sign' }), button: (label, url) => ({ is: 'button', label, url }),
  facts: (rows) => ({ is: 'facts', rows: rows.filter(([, value]) => value) }),
};

/**
 * `peek` is the line an inbox shows after the subject. `why` says in the footer why this person got the email.
 * `stop` is the link that ends offers.
 */
function compose({ subject, title, peek, image, blocks, why = '', stop = '' }) {
  const parts = blocks.filter((block) => block && (block.is !== 'facts' || block.rows.length));
  const address = `Vednity, ${site.city}, ${site.region} ${site.postalCode}, India`;
  const small = `font:400 13px/1.6 ${FONT};color:${SOFT}`;
  const text = [title, ...parts.map((block) => BLOCKS[block.is].text(block)), '--', [why, stop && `Stop them: ${stop}`, address, site.origin].filter(Boolean).join('\n')].join('\n\n');
  const page = `<!doctype html>${html`<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><title>${title}</title></head>
<body style="margin:0;padding:0;background:#ffffff"><div style="display:none;max-height:0;overflow:hidden;opacity:0">${peek}${raw('&#847;&zwnj;&nbsp;'.repeat(40))}</div>
${table('background:#ffffff', html`<tr>${['#12b8ff', '#ff3f97', '#ffc913'].map((colour) => html`<td width="33.33%" height="7" style="background:${colour};height:7px;font-size:0;line-height:0">&nbsp;</td>`)}</tr><tr><td colspan="3" align="center" style="padding:0 22px">
${table('max-width:540px', html`<tr><td style="padding:26px 0 30px"><a href="${site.origin}/" style="font:700 25px/1 ${raw(FONT)};letter-spacing:-0.9px;color:${INK};text-decoration:none">Vednity</a></td></tr>
${image ? html`<tr><td style="padding:0 0 26px"><img src="${image.startsWith('http') ? image : picture(image)}" width="540" alt="" style="display:block;width:100%;height:auto;border:0;border-radius:20px"></td></tr>` : ''}
<tr><td style="padding:0 0 14px"><h1 style="margin:0 0 18px;font:700 30px/1.14 ${raw(FONT)};letter-spacing:-0.9px;color:${INK}">${title}</h1>
${parts.map((block) => BLOCKS[block.is].html(block))}</td></tr>
<tr><td style="padding:20px 0 40px;border-top:1px solid ${HAIR};${raw(small)}">${why ? html`${why}${stop ? html` <a href="${stop}" style="color:${INK}">Stop these emails</a>` : ''}<br>` : ''}${address}<br><a href="${site.origin}/" style="color:${SOFT}">${site.domain}</a> &nbsp; <a href="https://wa.me/${site.whatsapp}" style="color:${SOFT}">WhatsApp</a> &nbsp; <a href="${site.origin}${site.links.privacy}" style="color:${SOFT}">Privacy</a></td></tr>`)}
</td></tr>`)}</body></html>`}`;
  return { subject, text, html: page };
}

/* ---------- To the owner ---------- */

const admin = (path) => `${site.desk}/admin${path}`;
const enquiry = (lead, id, answerable = false) => compose({
  subject: `New enquiry: ${lead.name} (${lead.need})`, title: `${lead.name} wrote to you.`, peek: lead.message || lead.need,
  blocks: [
    lead.message && b.quote(lead.message),
    b.facts([['Needs', lead.need], ['Phone', lead.phone], ['Email', lead.email], ['Business', lead.business], ['When', lead.when], ['Budget', lead.budget], ['Website check', lead.checkedSite && `${lead.checkedSite} (${lead.checkedScore || 'no score'})`]]),
    b.button('Open the enquiry', admin(`/enquiries/${id}`)), answerable && lead.email && b.small('Reply to this email and it goes straight to them.'),
  ],
});
const alert = ({ subject, line, detail, event }) => compose({
  subject, title: subject.replace(/ (to|at) your Vednity admin$/, '.').replace(/^Your Vednity admin (.+)$/, 'Your $1.'), peek: `${event.device}, ${when.full(event.at)}`,
  blocks: [b.p(line), detail && b.p(detail), b.facts([['When', `${when.full(event.at)} (India time)`], ['Device', event.device], ['Internet address', event.ip || 'not known']]), b.p('If this was you, there is nothing to do. If it was not, change your password and sign out the other devices.'), b.button('Open your account', admin('/account'))],
});
const test = () => compose({
  subject: 'Your website can email you', title: 'Your website can email you.', peek: 'This is the test you asked for.',
  blocks: [b.p('This is the test you asked for. From now on you get a copy of every new enquiry, and a note when someone signs in to your admin.'), b.p('If you found this in spam, open it and press "Not spam". Gmail learns from that.'), b.button('Back to the admin', admin('/site'))],
});
const newClient = (person) => compose({
  subject: `New account: ${person.name}`, title: `${person.name} made an account.`, peek: person.email,
  blocks: [b.facts([['Email', person.email], ['Phone', person.phone && phoneText(person.phone)], ['Signed up with', person.google ? 'Google' : 'An emailed code'], ['Wants offers', person.offers ? 'Yes' : 'No']]), b.button('Open the client', admin(`/clients/${person.id}`))],
});
const clientWrote = (lead, person, words) => compose({
  subject: `${person.name} sent a message`, title: `${first(person.name)} sent a message.`, peek: words,
  blocks: [b.quote(words), b.small(`About: ${lead.need}`), b.button('Answer', admin(`/enquiries/${lead.id}#messages`))],
});
const agreed = (lead, person, quote) => compose({
  subject: `${person.name} said yes to ${quote.amount}`, title: `${first(person.name)} said yes.`, peek: `${quote.amount} for ${lead.need}`,
  blocks: [b.price(quote.amount), b.quote(quote.covers), b.facts([['For', lead.need], ['Agreed', `${when.full(quote.agreed)} (India time)`]]), b.p('The request is marked as won. Send the details for the advance next.'), b.button('Open the request', admin(`/enquiries/${lead.id}`))],
});

/* ---------- To a client ---------- */

const mine = (path) => `${site.accounts}/account${path}`;
const HOLDER = `You have an account on ${new URL(site.accounts).host}.`;
/** The code is in the subject too, so it can be read, or copied, from the notification. */
const code = (name, digits, kind, device = '') => {
  const unusual = kind === 'check' || kind === 'owner';
  return compose({
    subject: `${digits} is your Vednity code`, title: kind === 'join' ? 'Finish making your account.' : 'Confirm it is you.', peek: 'It works for 15 minutes.',
    blocks: [
      b.p(unusual ? `Hi ${first(name)}, someone typed your password on ${device}. If it was you, type this code there.` : `Hi ${first(name)}, type this code on the page you have open.`),
      b.code(digits), b.p('It works for 15 minutes. We never ask for it by phone or in a chat.'),
      b.small(unusual ? 'If it was not you, do not share this code with anyone, and change your password: someone else knows it.' : 'If you did not ask for it, ignore this email. Nothing happens without the code.'),
    ],
    why: `This address was typed on ${site.domain}.`,
  });
};
const welcome = (person) => compose({
  subject: `Welcome to Vednity, ${first(person.name)}`, title: `Welcome, ${first(person.name)}.`, peek: 'Your account is ready.',
  blocks: [b.p('Your account is ready. Here is what you can do in it:'), b.facts([['Send a request', 'Ads, films, websites, web apps'], ['Get a price', 'We ask what we need to know, then write it down'], ['Follow the work', 'From the first message to delivery'], ['Write to us', `A person answers within ${site.replyTime}`]]), b.button('Open my account', mine('')), b.sign()],
  why: HOLDER,
});
const reset = (name, url, life) => compose({
  subject: 'Choose a new Vednity password', title: 'Choose a new password.', peek: `The link works once, for ${life}.`,
  blocks: [b.p(`Hi ${first(name)}, someone asked for a new password for your account. If it was you, open this link.`), b.button('Choose a new password', url), b.small(`It works once, for ${life}. If you did not ask for it, ignore this email. Your password stays as it is.`)],
  why: HOLDER,
});
const signedIn = (person, { device, at }) => compose({
  subject: 'New sign-in to your Vednity account', title: 'New sign-in to your account.', peek: `${device}, ${when.full(at)}`,
  blocks: [b.p(`Hi ${first(person.name)}, your account was just opened on a device we have not seen before.`), b.facts([['Device', device], ['When', `${when.full(at)} (India time)`]]), b.p('If this was you, there is nothing to do. If it was not, sign that device out and change your password.'), b.button('See my devices', mine('/details#devices'))],
  why: HOLDER,
});
const ownerWrote = (lead, person, words) => compose({
  subject: 'Vednity answered you', title: 'You have an answer.', peek: words,
  blocks: [b.p(`Hi ${first(person.name)}, about your request (${lead.need}):`), b.quote(words), b.button('Read and answer', mine(`/requests/${lead.id}#messages`))], why: HOLDER,
});
const quoted = (lead, person, quote) => compose({
  subject: `The price for your ${lead.need.split(',')[0]} request`, title: 'Here is the price.', peek: `${quote.amount}. Have a look and tell us.`,
  blocks: [b.p(`Hi ${first(person.name)}, for your request (${lead.need}):`), b.price(quote.amount), b.quote(quote.covers), b.p('If it looks right, say yes in your account and we start. If not, write to us there and we talk.'), b.button('See it and answer', mine(`/requests/${lead.id}`)), b.sign()],
  why: HOLDER,
});
const offer = (o, person, stop) => compose({
  subject: o.subject, title: o.title, peek: o.text, image: o.image ? `${site.origin}/media/${o.image.file}` : 'offer.jpg',
  blocks: [b.p(`Hi ${first(person.name)},`), ...o.text.split(/\n{2,}/).map(b.p), o.code && b.coupon(o.code), o.url && b.button(o.button || 'Have a look', o.url)],
  why: `You get this because you asked for offers on ${site.domain}.`, stop,
});

module.exports = { compose, blocks: b, enquiry, alert, test, newClient, clientWrote, agreed, code, welcome, reset, signedIn, ownerWrote, quoted, offer, first };
