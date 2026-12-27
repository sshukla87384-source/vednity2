'use strict';
/** Everything under /account: a client's own sign-in, requests, messages and details. */
const express = require('express');
const { settings } = require('../config');
const activity = require('../features/activity');
const codes = require('../features/codes');
const { random } = require('../features/credentials');
const details = require('../features/details');
const google = require('../features/google');
const leads = require('../features/leads');
const mail = require('../features/mail');
const mails = require('../mails');
const people = require('../features/people');
const doors = require('../account/door');
const pages = require('../account/pages');
const { needs } = require('../content');
const { names, cookies, page, go, guard, small, headers, sameSite, signed, wantsJson, yes, no, enter, leave, lend, takeBack, inside, failed } = require('./private');

const COOKIE = names('vednity-client');
const safe = inside('account', ['login', 'logout', 'join', 'code', 'forgot', 'reset', 'google', 'agree', 'stop']);
const device = (req) => cookies(req)[COOKIE.device];
const agent = (req) => req.headers['user-agent'];
const ticket = (req) => cookies(req)[COOKIE.code];
const first = (person) => mails.first(person.name);
/** The person signed in on this request, if any. The enquiry form uses it too. */
const who = (req) => { const token = cookies(req)[COOKIE.session]; const session = token ? people.session(token) : null; return session ? { ...session, token } : null; };

/* A cookie the public pages may read: it holds the first name and nothing else, so the menu can say who is signed in. */
const HELLO = 'vednity-hello';
const helloCookie = { secure: settings.production, sameSite: 'lax', path: '/' };
function welcomeIn(req, res, result) {
  enter(res, COOKIE, result);
  res.cookie(HELLO, first(result.person).slice(0, 20), { ...helloCookie, ...(result.maxAge ? { maxAge: result.maxAge } : {}) });
  takeBack(res, COOKIE.code);
  people.place(result.person.id, req.body.zone);
}
const goodbye = (res) => { leave(res, COOKIE); res.clearCookie(HELLO, helloCookie); };

const router = express.Router();
router.use(headers, (req, res, next) => { details.refresh(); next(); });

/* Offer emails off. Mail programs press this button for people, without coming from our site, so the signed link is the proof. */
router.get('/stop', (req, res) => page(res, doors.stop({ id: req.query.p, key: req.query.k, bad: !people.mayStop(req.query.p, req.query.k) })));
router.post('/stop', small, (req, res) => {
  const { p: id, k: key } = req.query;
  if (!people.mayStop(id, key)) return page(res, doors.stop({ bad: true }), 400);
  people.setOffers(id, false);
  return page(res, doors.stop({ done: true }));
});

router.use(sameSite);

/* ---------- The door ---------- */

/** Gives the page a fresh question for Google to answer, and lets Google's button load on it. */
function withGoogle(req, res, next) {
  if (!google.on()) return next();
  const nonce = random(18);
  lend(res, COOKIE.nonce, nonce, 60);
  req.google = { clientId: settings.google.clientId, nonce };
  res.set('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  const open = 'https://accounts.google.com/gsi/';
  const more = { 'script-src': `${open}client`, 'style-src': `${open}style`, 'connect-src': open };
  const policy = String(res.getHeader('Content-Security-Policy') || '').split(';').map((rule) => { const [name] = rule.trim().split(' '); return more[name] ? `${rule} ${more[name]}` : rule; });
  res.set('Content-Security-Policy', [...policy, `frame-src ${open}`].join(';'));
  return next();
}

/** Sends a code and remembers in this browser what it is for. */
async function ask(req, res, { purpose, email, name = '', data = {}, real = true }) {
  const from = activity.device(agent(req));
  const started = codes.start({ purpose, email, data: { ...data, name }, ip: req.ip, real });
  if (!started.ok) return started;
  const sending = real ? mail.send({ to: email, first: true, ...mails.code({ name, code: started.code, purpose, from }) }) : true;
  // For a forgotten password the page answers at once, so nobody can tell from the time it takes whether the address has an account.
  if (purpose !== 'forgot' && !await mail.briefly(sending, 9000)) return { ok: false, status: 503, message: 'We could not send the code just now. Try again in a minute, or message us on WhatsApp.' };
  lend(res, COOKIE.code, started.ticket);
  return { ok: true };
}
const NO_MAIL = { ok: false, status: 503, message: 'New accounts are closed for a moment, because we cannot send the code. Message us on WhatsApp.' };
const unread = (person) => leads.ofPerson(person).filter((l) => leads.unread(l, 'client')).length;

router.get('/login', withGoogle, (req, res) => (who(req) ? go(res, safe(req.query.next)) : page(res, doors.signIn({ next: safe(req.query.next), google: req.google, left: req.query.out === '1' }))));
router.post('/login', small, withGoogle, guard(async (req, res) => {
  const { email, password, next, stay } = req.body;
  const refuse = (result) => no(req, res, { status: 401, ...result }, () => doors.signIn({ error: result.message, next: safe(next), typed: String(email || '').slice(0, 120), stay: Boolean(stay), google: req.google }));
  let result = await people.signIn({ email, password, stay: Boolean(stay), ip: req.ip, agent: agent(req), device: device(req) });
  if (!result.ok) return refuse(result);
  if (result.unproven) {
    const { person } = result;
    if (mail.ready()) {
      const asked = await ask(req, res, { purpose: 'login', email: person.email, name: person.name, data: { id: person.id, stay: Boolean(stay), next: safe(next) } });
      return asked.ok ? yes(req, res, '/account/code') : refuse(asked);
    }
    result = people.confirm(person.id, { agent: agent(req), stay: Boolean(stay) });
  }
  welcomeIn(req, res, result);
  return yes(req, res, safe(next));
}));

router.get('/join', withGoogle, (req, res) => (who(req) ? go(res, '/account') : page(res, doors.join({ typed: { t: leads.issueToken() }, google: req.google }))));
router.post('/join', small, withGoogle, guard(async (req, res) => {
  const refuse = (result) => no(req, res, result, () => doors.join({ errors: result.errors, message: result.message, typed: { ...req.body, t: leads.issueToken() }, google: req.google }));
  if (!mail.ready()) return refuse(NO_MAIL);
  const result = await people.prepare(req.body, { ip: req.ip });
  if (!result.ok) return refuse(result);
  const { email, name } = result.details;
  const asked = await ask(req, res, { purpose: 'join', email, name, data: { details: result.details, stay: Boolean(req.body.stay) } });
  return asked.ok ? yes(req, res, '/account/code') : refuse(asked);
}));

router.post('/google', small, guard(async (req, res) => {
  const refuse = (message, status = 401) => no(req, res, { status, message }, () => doors.signIn({ error: message }));
  if (!google.on()) return refuse('Signing in with Google is not switched on.', 404);
  let person = null;
  try { person = await google.read(req.body.credential, cookies(req)[COOKIE.nonce]); } catch (err) { console.error('[google]', err && err.message); }
  if (!person) return refuse('Google\'s answer did not reach us in time. Reload the page and try again.');
  const how = { agent: agent(req), stay: true };
  const result = people.withGoogle(person, { ...how, proven: person.sure });
  if (!result.ok) return refuse(result.message);
  if (result.unproven) {
    // Google does not run this mailbox, so the address is checked with a code, like everybody else's.
    if (!mail.ready()) return refuse(NO_MAIL.message, 503);
    const asked = await ask(req, res, { purpose: 'google', email: person.email, name: person.name, data: { who: person, stay: true, next: safe(req.body.next) } });
    return asked.ok ? yes(req, res, '/account/code') : refuse(asked.message, asked.status);
  }
  if (result.fresh) return yes(req, res, toAgree(res, person));
  welcomeIn(req, res, result);
  return yes(req, res, safe(req.body.next));
}));

/* Someone new who came with Google: they say yes to the terms, and then they have an account. */
function toAgree(res, person) { lend(res, COOKIE.code, codes.hold({ purpose: 'agree', email: person.email, data: { who: person, name: person.name } }), 20); return '/account/agree'; }
router.get('/agree', (req, res) => { const record = codes.passed(ticket(req), 'agree'); return record ? page(res, doors.agree({ person: record.data.who })) : go(res, '/account/join'); });
router.post('/agree', small, guard(async (req, res) => {
  const record = codes.passed(ticket(req), 'agree');
  if (!record) return startAgain(req, res);
  const person = record.data.who;
  const refuse = (result) => no(req, res, result, () => doors.agree({ person, errors: result.errors, message: result.message, typed: req.body }));
  if (!req.body.agree) return refuse({ errors: { agree: people.AGREE } });
  const result = people.make({ name: person.name, email: person.email, google: person.sub, offers: Boolean(req.body.offers), agreed: people.consent(req.body.offers) }, { agent: agent(req), stay: true });
  if (!result.ok) return refuse(result);
  codes.drop(record);
  welcomeIn(req, res, result);
  await mail.briefly(greet(result.person), 2000);
  return yes(req, res, '/account?done=joined');
}));

/** Two emails for a new account: a welcome for them, a note for the owner. */
function greet(person) { mail.send(mails.newClient(person)); return mail.send({ to: person.email, ...mails.welcome(person) }); }

/* The code */
const lastOf = (req) => { const record = codes.open(ticket(req)); return record && !record.passed ? record : null; };
const showCode = (record, more = {}) => doors.code({ email: record.email, purpose: record.purpose, wait: codes.waitFor(record), minutes: codes.MINUTES, ...more });
const startAgain = (req, res) => { takeBack(res, COOKIE.code); return no(req, res, { status: 410, message: 'This page was open for too long. Start again.' }, () => doors.signIn({ error: 'That took too long. Start again.' })); };
router.get('/code', (req, res) => { const record = lastOf(req); return record ? page(res, showCode(record, { sent: req.query.sent === '1' })) : go(res, '/account/login'); });
router.post('/code', small, guard(async (req, res) => {
  const before = lastOf(req);
  if (!before) return startAgain(req, res);
  const answer = codes.check(ticket(req), req.body.code);
  if (!answer.ok) return no(req, res, { field: 'code', message: answer.message }, () => showCode(before, { error: answer.message }));
  const { record } = answer;
  const { data, purpose } = record;
  if (purpose === 'forgot') return yes(req, res, '/account/reset', { title: 'That is the one.', text: 'Now choose a new password.' });
  codes.drop(record);
  const how = { agent: agent(req), stay: Boolean(data.stay) };
  const result = purpose === 'join' ? people.make(data.details, how) : purpose === 'google' ? people.withGoogle(data.who, { ...how, proven: true }) : people.confirm(data.id, how);
  if (!result.ok) return no(req, res, result, () => doors.signIn({ error: result.message }));
  if (result.fresh) return yes(req, res, toAgree(res, data.who), { title: 'That is the one.', text: 'One last thing, then you are in.' });
  welcomeIn(req, res, result);
  if (result.made) await mail.briefly(greet(result.person), 2000);
  const { person } = result;
  return yes(req, res, result.made ? '/account?done=joined' : safe(data.next), { title: result.made ? `Welcome, ${first(person)}.` : `Hello again, ${first(person)}.`, text: result.made ? 'Your account is ready.' : 'We know this device now.' });
}));
router.post('/code/again', small, guard(async (req, res) => {
  const result = codes.again(ticket(req), req.ip);
  if (result.gone) return startAgain(req, res);
  const record = result.record || lastOf(req);
  const refuse = (more) => no(req, res, { status: 429, again: more.wait || 0, message: more.message }, () => showCode(record, { error: more.message }));
  if (!result.ok) return refuse(result);
  const sending = result.code ? mail.send({ to: record.email, first: true, ...mails.code({ name: record.data.name, code: result.code, purpose: record.purpose, from: activity.device(agent(req)) }) }) : true;
  if (record.purpose !== 'forgot' && !await mail.briefly(sending, 9000)) return refuse({ message: 'We could not send the code just now. Try again in a minute.' });
  return wantsJson(req) ? res.json({ ok: true, again: 45, message: `A new code is on its way to ${record.email}.` }) : go(res, '/account/code?sent=1');
}));

/* A forgotten password */
router.get('/forgot', (req, res) => page(res, doors.forgot({ mailReady: mail.ready(), email: String(req.query.email || '').slice(0, 120) })));
/** The answer is the same whether or not the address has an account. */
const forgotten = async (req, res, typed) => {
  const email = String(typed || '').trim().toLowerCase().slice(0, 120);
  const refuse = (result) => no(req, res, result, () => doors.forgot({ mailReady: mail.ready(), email, error: result.errors ? result.errors.email : result.message }));
  if (!details.isEmail(email)) return refuse({ errors: { email: 'That email address looks incomplete.' } });
  if (!mail.ready()) return refuse(NO_MAIL);
  const person = people.byEmail(email);
  const asked = await ask(req, res, { purpose: 'forgot', email, name: person ? person.name : '', data: { id: person ? person.id : '' }, real: Boolean(person) && !person.blocked });
  return asked.ok ? yes(req, res, '/account/code') : refuse(asked);
};
router.post('/forgot', small, guard((req, res) => forgotten(req, res, req.body.email)));
router.get('/reset', (req, res) => page(res, doors.reset({ proven: Boolean(codes.passed(ticket(req), 'forgot')) })));
router.post('/reset', small, guard(async (req, res) => {
  const record = codes.passed(ticket(req), 'forgot');
  const result = await people.reset({ ...req.body, proven: record ? record.data.id : '', agent: agent(req) });
  if (!result.ok) return no(req, res, result, () => doors.reset({ error: { [result.field]: result.message }, key: String(req.body.key || '').slice(0, 300), proven: Boolean(record) }));
  codes.drop(record);
  welcomeIn(req, res, result);
  return yes(req, res, '/account?done=password');
}));

/* ---------- From here on, only someone who is signed in ---------- */

router.use((req, res, next) => {
  req.session = who(req);
  if (req.session) { req.person = req.session.person; return next(); }
  if (req.method !== 'GET') return go(res, '/account/login');
  return go(res, `/account/login${req.path === '/' ? '' : `?next=${encodeURIComponent(safe(`/account${req.path}`))}`}`);
});
const post = (address, handler) => router.post(address, small, signed, guard(handler));
const mine = (req) => leads.ofPerson(req.person);
const base = (req) => ({ csrf: req.session.csrf, person: req.person, notice: String(req.query.done || ''), mailReady: mail.ready(), waiting: unread(req.person) });

router.get('/', (req, res) => page(res, pages.home({ ...base(req), list: mine(req) })));

router.get('/new', (req, res) => page(res, pages.fresh({ ...base(req), typed: { need: needs.includes(req.query.need) ? [req.query.need] : [] } })));
const often = leads.rateLimiter({ windowMs: 60 * 60 * 1000, max: 12 });
post('/new', async (req, res) => {
  const { person } = req;
  const typed = { need: [].concat(req.body.need || []), message: String(req.body.message || '').slice(0, 2000), business: String(req.body.business || '').slice(0, 140) };
  const back = (errors, status = 422) => page(res, pages.fresh({ ...base(req), errors, typed }), status);
  if (typed.message.trim().length < 5) return back({ message: 'Write a line or two, so we know where to start.' });
  if (!often(person.id)) return back({ form: 'That is a lot of requests in an hour. Write to us under one of them instead.' }, 429);
  await leads.submit({ ...typed, name: person.name, phone: person.phone ? details.phoneText(person.phone) : '', email: person.email, page: '/account/new' }, { ip: req.ip, account: person.id });
  return go(res, '/account?done=sent');
});

const one = (req) => (/^[a-f0-9]{10}$/.test(req.params.id) ? mine(req).find((l) => l.id === req.params.id) : null);
router.get('/requests/:id', (req, res, next) => {
  const lead = one(req);
  if (!lead) return next();
  leads.saw(lead, 'client');
  return page(res, pages.request({ ...base(req), lead, messages: leads.thread(lead.id) }));
});
post('/requests/:id', async (req, res, next) => {
  const lead = one(req);
  if (!lead) return next();
  if (!often(`says ${req.person.id}`)) return go(res, `/account/requests/${lead.id}#messages`);
  const said = await leads.say(lead.id, 'client', req.body.message);
  if (said) {
    // Writing under a closed request opens it again.
    if (lead.stage === 'lost') leads.mark(lead.id, { stage: 'talking' });
    await mail.briefly(mail.send({ ...mails.clientWrote(lead, req.person, said.text), replyTo: req.person.email }), 5000);
  }
  return go(res, `/account/requests/${lead.id}${said ? '?done=said' : ''}#messages`);
});

/* Details */
const showDetails = (req, res, more = {}, status = 200) => page(res, pages.details({ ...base(req), devices: req.session.devices, days: people.STAY_DAYS, ...more }), status);
router.get('/details', (req, res) => showDetails(req, res));
post('/details', (req, res) => {
  const result = people.saveDetails(req.person.id, req.body);
  return result.ok ? go(res, '/account/details?done=saved') : showDetails(req, res, { errors: result.errors, typed: req.body }, 422);
});
post('/password', async (req, res) => {
  const result = await people.changePassword(req.person.id, { ...req.body, token: req.session.token, ip: req.ip, device: device(req) });
  return result.ok ? go(res, '/account/details?done=password') : showDetails(req, res, { errors: { [result.field]: result.message } }, 422);
});
/* Someone who came with Google and wants a password too: the code goes to their own address, then they choose one. */
post('/password/first', (req, res) => forgotten(req, res, req.person.email));
post('/others', (req, res) => { people.closeOthers(req.person.id, req.session.token); go(res, '/account/details?done=others'); });
post('/logout', (req, res) => { people.close(req.person.id, req.session.token); goodbye(res); go(res, '/account/login?out=1'); });
post('/erase', async (req, res) => {
  const result = await people.eraseSelf(req.person.id, { old: req.body.gone, ip: req.ip, device: device(req) });
  if (!result.ok) return showDetails(req, res, { errors: { [result.field]: result.message } }, 422);
  goodbye(res);
  return go(res, '/');
});

router.use((req, res) => go(res, '/account'));
router.use(failed('account'));

module.exports = { router, who };
