'use strict';
/**
 * Every email the site sends, as { subject, text, html }. One frame, built from tables because mail
 * programs are old-fashioned; the colours and the 3D pictures are the site's own. The plain text says
 * the same thing for people and programs that do not show pictures.
 */
const { html, raw } = require('../ui/html');
const { site } = require('../config');
const when = require('../admin/when');
const { phoneText } = require('../features/details');

const FONT = "'Helvetica Neue',Helvetica,Arial,sans-serif";
const picture = (name) => `${site.origin}/assets/img/mail/${name}`;
const first = (name) => { const word = String(name || '').trim().split(/\s+/)[0] || 'there'; return word.charAt(0).toUpperCase() + word.slice(1); };

const p = (text, more = '') => html`<p style="margin:0 0 16px;font:400 17px/1.55 ${raw(FONT)};color:#0d0b16;${raw(more)}">${text}</p>`;
const button = (label, url) => html`<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:10px 0 30px"><tr><td style="border-radius:99px;background:#0d0b16;box-shadow:-4px 6px 0 #12b8ff,0 9px 0 #ff3f97,4px 6px 0 #ffc913"><a href="${url}" style="display:inline-block;padding:16px 30px 14px;font:600 17px/1.2 ${raw(FONT)};color:#ffffff;text-decoration:none;border-radius:99px">${label}</a></td></tr></table>`;
const facts = (rows) => html`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:4px 0 24px">${rows.filter(([, value]) => value).map(([name, value]) => html`<tr><td style="padding:11px 16px 11px 0;border-top:1px solid #dedee5;font:400 15px/1.45 ${raw(FONT)};color:#5b5966;vertical-align:top;width:34%">${name}</td><td style="padding:11px 0;border-top:1px solid #dedee5;font:600 15px/1.45 ${raw(FONT)};color:#0d0b16;word-break:break-word">${value}</td></tr>`)}</table>`;
const quote = (text) => html`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:4px 0 24px"><tr><td style="padding:18px 20px;border-radius:18px;background:#f2f2f5;font:400 17px/1.5 ${raw(FONT)};color:#0d0b16;white-space:pre-line">${text}</td></tr></table>`;

/** `peek` is the line an inbox shows after the subject. */
function frame({ title, peek, image, tint = '#ffffff', body, foot }) {
  return `<!doctype html>${html`<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><title>${title}</title></head>
<body style="margin:0;padding:0;background:#f2f2f5"><div style="display:none;max-height:0;overflow:hidden;opacity:0">${peek}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f2f2f5"><tr><td align="center" style="padding:28px 14px 40px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;background:#ffffff;border-radius:28px;overflow:hidden">
<tr><td style="padding:26px 32px 6px"><a href="${site.origin}/" style="text-decoration:none">${raw('<!--logo-->')}<img src="${picture('logo.png')}" width="136" height="36" alt="Vednity" style="display:block;border:0;font:700 24px/36px ${raw(FONT)};color:#0d0b16">${raw('<!--/logo-->')}</a></td></tr>
${image ? html`${raw('<!--picture-->')}<tr><td style="background:${tint}"><img src="${image.startsWith('http') ? image : picture(image)}" width="600" alt="" style="display:block;width:100%;height:auto;border:0"></td></tr>${raw('<!--/picture-->')}` : ''}
<tr><td style="padding:${image ? '10px' : '22px'} 32px 22px"><h1 style="margin:0 0 18px;font:700 34px/1.06 ${raw(FONT)};letter-spacing:-1.2px;color:#0d0b16">${title}</h1>${body}</td></tr>
</table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px"><tr><td style="padding:22px 32px 0;font:400 13px/1.6 ${raw(FONT)};color:#5b5966">${foot || ''}Vednity, ${site.city}, ${site.region} ${site.postalCode}, India. <a href="${site.origin}/" style="color:#5b5966">${site.domain}</a> &nbsp; <a href="${site.origin}/privacy" style="color:#5b5966">Privacy</a></td></tr></table>
</td></tr></table></body></html>`}`;
}
/**
 * The same email without pictures. The hosting server's emails are trusted less, and a short email with a
 * large picture looks like advertising to a spam filter. Through a mailbox the pictures stay.
 */
const plain = (markup) => String(markup || '').replace(/<!--picture-->[\s\S]*?<!--\/picture-->/g, '').replace(/<!--logo-->[\s\S]*?<!--\/logo-->/g, `<span style="font:700 24px/36px ${FONT};letter-spacing:-.8px;color:#0d0b16">Vednity</span>`);
const lines = (...parts) => parts.flat().filter((part) => part !== null && part !== undefined && part !== false).join('\n');

/* ---------- To the owner ---------- */

const enquiry = (lead, id) => {
  const rows = [['Name', lead.name], ['Phone', lead.phone], ['Email', lead.email], ['Business', lead.business], ['Needs', lead.need], ['Website check', lead.checkedSite && `${lead.checkedSite} (${lead.checkedScore || 'no score'})`]].filter(([, value]) => value);
  const url = `${site.origin}/admin/enquiries/${id}`;
  return {
    subject: `New enquiry: ${lead.name} (${lead.need})`,
    text: lines(rows.map(([name, value]) => `${name}: ${value}`), lead.message && `\n${lead.message}`, `\nOpen it: ${url}`, `Sent from ${site.origin}${lead.page || '/'}`),
    html: frame({ title: `${lead.name} wrote to you.`, peek: lead.message || lead.need, image: 'enquiry.jpg', body: html`${lead.message ? quote(lead.message) : ''}${facts(rows)}${button('Open the enquiry', url)}${lead.email ? p(html`Answer them: <a href="mailto:${lead.email}" style="color:#0d0b16">${lead.email}</a>`, 'font-size:15px;margin:0') : ''}` }),
  };
};
const alert = ({ subject, line, detail, event }) => ({
  subject,
  text: lines(line, detail || null, '', `When: ${when.full(event.at)} (India time)`, `Device: ${event.device}`, `Internet address: ${event.ip || 'not known'}`, '', 'If this was you, there is nothing to do.', `If it was not, open ${site.origin}/admin/account, change your password and sign out the other devices.`),
  html: frame({ title: subject.replace(/ (to|at) your Vednity admin$/, '.').replace(/^Your Vednity admin (.+)$/, 'Your $1.'), peek: `${event.device}, ${when.full(event.at)}`, image: 'lock.jpg', body: html`${p(line)}${detail ? p(detail) : ''}${facts([['When', `${when.full(event.at)} (India time)`], ['Device', event.device], ['Internet address', event.ip || 'not known']])}${p('If this was you, there is nothing to do. If it was not, change your password and sign out the other devices.')}${button('Open your account', `${site.origin}/admin/account`)}` }),
});
const test = () => ({
  subject: 'Your website can email you',
  text: `This is a test from ${site.origin}/admin.\n\nFrom now on you get a copy of every new enquiry, and a note when someone signs in to your admin.`,
  html: frame({ title: 'Your website can email you.', peek: 'This is the test you asked for.', image: 'welcome.jpg', body: html`${p('From now on you get a copy of every new enquiry, and a note when someone signs in to your admin.')}${p('New clients get a welcome email that looks like this one.')}${button('Back to the admin', `${site.origin}/admin/site`)}` }),
});
const newClient = (person) => ({
  subject: `New account: ${person.name}`,
  text: lines(`${person.name} made an account on ${site.domain}.`, '', `Email: ${person.email}`, person.phone && `Phone: ${phoneText(person.phone)}`, person.google && 'Signs in with: Google', person.offers ? 'Wants offers: yes' : 'Wants offers: no', '', `Open it: ${site.origin}/admin/clients/${person.id}`),
  html: frame({ title: `${person.name} made an account.`, peek: person.email, image: 'enquiry.jpg', body: html`${facts([['Email', person.email], ['Phone', person.phone && phoneText(person.phone)], ['Signs in with', person.google ? 'Google' : 'Email and password'], ['Wants offers', person.offers ? 'Yes' : 'No']])}${button('Open the client', `${site.origin}/admin/clients/${person.id}`)}` }),
});
const clientWrote = (lead, person, words) => ({
  subject: `${person.name} sent a message`,
  text: lines(words, '', `Answer: ${site.origin}/admin/enquiries/${lead.id}#messages`),
  html: frame({ title: `${first(person.name)} sent a message.`, peek: words, image: 'enquiry.jpg', body: html`${quote(words)}${p(`About: ${lead.need}`, 'color:#5b5966;font-size:15px')}${button('Answer', `${site.origin}/admin/enquiries/${lead.id}#messages`)}` }),
});

/* ---------- To a client ---------- */

const WHY = {
  join: { subject: 'is your Vednity code', title: 'Your code', line: 'Type it on the page you have open, and your account is ready.', not: 'If you did not ask for an account, ignore this email. Nothing is made without the code.' },
  google: { subject: 'is your Vednity code', title: 'Your code', line: 'Type it on the page you have open to finish signing in.', not: 'If this was not you, ignore this email. Nobody gets in without the code.' },
  login: { subject: 'is your Vednity sign-in code', title: 'Is this you?', line: 'Someone is signing in with your password on a device we do not know. If it is you, type this code on the page you have open.', not: 'If it is not you, do not share the code. Someone knows your password, so change it.' },
  forgot: { subject: 'is your Vednity code', title: 'Your code', line: 'Type it on the page you have open. Then you choose a new password.', not: 'If you did not ask for it, ignore this email. Your password stays as it is.' },
  adminLogin: { subject: 'is your Vednity admin code', title: 'Is this you?', line: 'Someone is signing in to your website admin with your password, on a device it does not know. If it is you, type this code on the page you have open.', not: 'If it is not you, do not share the code. Someone knows your password, so change it.' },
  admin: { subject: 'is your Vednity admin code', title: 'Your admin code', line: 'Type it on the page you have open. Then you choose a new password.', not: 'If you did not ask for it, ignore this email. Your password stays as it is.' },
};
/** The code stands in the subject too, so it can be read from a notification. No picture and no button: there is one thing to do. */
const code = ({ name, code: digits, purpose, from = '' }) => {
  const why = WHY[purpose] || WHY.join;
  const spaced = `${digits.slice(0, 3)} ${digits.slice(3)}`;
  const login = /ogin$/.test(purpose);
  const hi = login ? (name ? `Hi ${first(name)}.` : 'Hello.') : name ? `Hi ${first(name)}, here is your code.` : 'Here is your code.';
  return {
    subject: `${digits} ${why.subject}`,
    text: lines(hi, '', digits, '', why.line, 'It works for 10 minutes.', login && from && `Device: ${from}`, '', why.not),
    html: frame({ title: why.title, peek: `${spaced}. It works for 10 minutes.`, body: html`${p(`${hi} ${why.line}`)}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:6px 0 22px"><tr><td align="center" style="padding:24px 10px 20px;border:2px solid #0d0b16;border-radius:20px;font:700 44px/1 ${raw(FONT)};letter-spacing:8px;color:#0d0b16;white-space:nowrap">${spaced}</td></tr></table>
${p('It works for 10 minutes.', 'font-weight:600')}${login && from ? facts([['Device', from]]) : ''}${p(why.not, 'color:#5b5966;font-size:15px;margin:0')}` }),
  };
};
const welcome = (person) => ({
  subject: `Welcome to Vednity, ${first(person.name)}`,
  text: lines(`Welcome, ${first(person.name)}.`, '', 'Your account is ready. You can send us a request, see where it stands, and write to us about it, all in one place.', '', `Open your account: ${site.origin}/account`, '', site.founder, 'Founder, Vednity'),
  html: frame({ title: `Welcome, ${first(person.name)}.`, peek: 'Your account is ready.', image: 'welcome.jpg', body: html`${p('Your account is ready. You can send us a request, see where it stands, and write to us about it, all in one place.')}${button('Open my account', `${site.origin}/account`)}${facts([['Send a request', 'Ads, films, websites, web apps'], ['See where it stands', 'Received, in conversation, in progress'], ['Write to us', `We answer within ${site.replyTime}`]])}${p(html`${site.founder}<br><span style="color:#5b5966">Founder, Vednity</span>`, 'margin:0')}` }),
});
const ownerWrote = (lead, person, words) => ({
  subject: 'Vednity answered you',
  text: lines(`Hi ${first(person.name)},`, '', words, '', `Answer: ${site.origin}/account/requests/${lead.id}`),
  html: frame({ title: 'You have an answer.', peek: words, image: 'reply.jpg', body: html`${p(`Hi ${first(person.name)}, about your request (${lead.need}):`)}${quote(words)}${button('Read and answer', `${site.origin}/account/requests/${lead.id}`)}` }),
});
const offer = (o, person, stopUrl) => ({
  subject: o.subject,
  text: lines(`Hi ${first(person.name)},`, '', o.title, '', o.text, o.code && `\nCode: ${o.code}`, o.url && `\n${o.button || 'Open'}: ${o.url}`, '', `You get this because you asked for offers on ${site.domain}.`, `Stop them: ${stopUrl}`),
  html: frame({ title: o.title, peek: o.text, image: o.image ? `${site.origin}/media/${o.image.file}` : 'offer.jpg', body: html`${p(`Hi ${first(person.name)},`)}${o.text.split(/\n{2,}/).map((part) => p(part, 'white-space:pre-line'))}
${o.code ? html`<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:6px 0 24px"><tr><td style="padding:14px 24px 12px;border:2px dashed #0d0b16;border-radius:16px;background:#ffc913;font:700 24px/1.2 ${raw(FONT)};letter-spacing:2px;color:#0d0b16">${o.code}</td></tr></table>` : ''}${o.url ? button(o.button || 'Have a look', o.url) : ''}`,
  foot: html`You get this because you asked for offers on ${site.domain}. <a href="${stopUrl}" style="color:#0d0b16">Stop these emails</a><br>` }),
});

module.exports = { plain, enquiry, alert, test, newClient, clientWrote, code, welcome, ownerWrote, offer, first };
