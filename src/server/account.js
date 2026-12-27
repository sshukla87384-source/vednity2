'use strict';
/** Everything under /account: a client's own sign-in, requests, messages and details. */
const express = require('express');
const details = require('../features/details');
const leads = require('../features/leads');
const mail = require('../features/mail');
const mails = require('../mails');
const people = require('../features/people');
const doors = require('../account/door');
const pages = require('../account/pages');
const { names, cookies, page, go, guard, small, headers, sameSite, signed, yes, no, enter, leave, inside, failed } = require('./private');

const COOKIE = names('vednity-client');
const safe = inside('account', ['login', 'logout', 'join', 'forgot', 'reset', 'stop']);
const device = (req) => cookies(req)[COOKIE.device];
const agent = (req) => req.headers['user-agent'];
const first = (person) => mails.first(person.name);
/** The person signed in on this request, if any. The enquiry form uses it too. */
const who = (req) => { const token = cookies(req)[COOKIE.session]; const session = token ? people.session(token) : null; return session ? { ...session, token } : null; };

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

router.get('/login', (req, res) => (who(req) ? go(res, safe(req.query.next)) : page(res, doors.signIn({ next: safe(req.query.next) }))));
router.post('/login', small, guard(async (req, res) => {
  const { email, password, next, stay } = req.body;
  const result = await people.signIn({ email, password, stay: Boolean(stay), ip: req.ip, agent: agent(req), device: device(req) });
  if (!result.ok) return no(req, res, { status: 401, ...result }, () => doors.signIn({ error: result.message, next: safe(next), typed: String(email || '').slice(0, 120), stay: Boolean(stay) }));
  enter(res, COOKIE, result);
  const waiting = leads.ofPerson(result.person).filter((l) => leads.unread(l, 'client')).length;
  return yes(req, res, safe(next), { title: `Welcome back, ${first(result.person)}.`, text: waiting ? `${waiting === 1 ? 'A new answer is' : `${waiting} new answers are`} waiting for you.` : 'Opening your account.' });
}));

router.get('/join', (req, res) => (who(req) ? go(res, '/account') : page(res, doors.join({ typed: { t: leads.issueToken() } }))));
router.post('/join', small, guard(async (req, res) => {
  const result = await people.create(req.body, { ip: req.ip, agent: agent(req), stay: Boolean(req.body.stay) });
  if (!result.ok) return no(req, res, result, () => doors.join({ errors: result.errors, message: result.message, typed: { ...req.body, t: leads.issueToken() } }));
  enter(res, COOKIE, result);
  const { person } = result;
  // Two emails, sent while the person watches the lock close: a welcome for them, a note for the owner.
  mail.send(mails.newClient(person));
  const welcomed = await mail.briefly(people.sendVerify(person.id, { welcome: true }), 2500);
  return yes(req, res, '/account', { title: `Welcome, ${first(person)}.`, text: welcomed ? `Your account is ready. We sent a welcome to ${person.email}.` : 'Your account is ready.' });
}));

router.get('/forgot', (req, res) => page(res, doors.forgot({ mailReady: mail.ready() })));
router.post('/forgot', small, (req, res) => { if (mail.ready()) people.forgot(req.body.email); page(res, doors.forgot({ sent: true })); });
router.get('/reset', (req, res) => page(res, doors.reset()));
router.post('/reset', small, guard(async (req, res) => {
  const result = await people.reset({ ...req.body, agent: agent(req) });
  if (!result.ok) return no(req, res, result, () => doors.reset({ error: { [result.field]: result.message }, key: String(req.body.key || '').slice(0, 300) }));
  enter(res, COOKIE, result);
  return yes(req, res, '/account', { title: 'New password set.', text: 'Other devices are signed out.' });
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
const base = (req) => ({ csrf: req.session.csrf, person: req.person, notice: String(req.query.done || ''), mailReady: mail.ready(), waiting: mine(req).filter((l) => leads.unread(l, 'client')).length });

router.get('/', (req, res) => page(res, pages.requests({ ...base(req), list: mine(req) })));

router.get('/new', (req, res) => page(res, pages.fresh(base(req))));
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

/* Confirming the address */
router.get('/confirm', (req, res) => (req.person.verified ? go(res, '/account') : page(res, doors.confirm({ csrf: req.session.csrf }))));
post('/confirm', (req, res) => {
  const done = people.verify(req.body.key, req.person.id);
  const result = { message: 'This link is too old, or belongs to another account. Ask for a new one in your account.' };
  if (!done) return no(req, res, result, () => doors.confirm({ csrf: req.session.csrf, error: result.message }));
  return yes(req, res, '/account?done=confirmed', { title: 'Confirmed.', text: 'Our answers reach you by email now.' });
});
post('/confirm/again', async (req, res) => { await mail.briefly(people.sendVerify(req.person.id), 5000); go(res, '/account?done=asked'); });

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
post('/others', (req, res) => { people.closeOthers(req.person.id, req.session.token); go(res, '/account/details?done=others'); });
post('/logout', (req, res) => { people.close(req.person.id, req.session.token); leave(res, COOKIE); go(res, '/account/login'); });
post('/erase', async (req, res) => {
  const result = await people.eraseSelf(req.person.id, { old: req.body.gone, ip: req.ip, device: device(req) });
  if (!result.ok) return showDetails(req, res, { errors: { [result.field]: result.message } }, 422);
  leave(res, COOKIE);
  return go(res, '/');
});

router.use((req, res) => go(res, '/account'));
router.use(failed('account'));

module.exports = { router, who };
