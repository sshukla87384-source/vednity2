'use strict';
/** Everything under /account: a client's own sign-in, requests, prices, messages and details. */
const express = require('express');
const activity = require('../features/activity');
const details = require('../features/details');
const google = require('../features/google');
const leads = require('../features/leads');
const mail = require('../features/mail');
const mails = require('../mails');
const people = require('../features/people');
const doors = require('../account/door');
const pages = require('../account/pages');
const codeDoor = require('./codedoor');
const { names, cookies, page, go, guard, small, headers, sameSite, signed, yes, no, enter, hold, leave, inside, failed } = require('./private');

const COOKIE = names('vednity-client');
const safe = inside('account', ['login', 'logout', 'join', 'code', 'google', 'forgot', 'reset', 'stop']);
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

/** Signs someone in, sends the emails that go with it, and answers with the words for the success screen. */
async function welcome(req, res, result) {
  enter(res, COOKIE, result);
  const { person } = result;
  if (result.made) {
    mail.send(mails.newClient(person));
    await mail.briefly(mail.send({ to: person.email, ...mails.welcome(person) }), 2500);
    return { title: `Welcome, ${first(person)}.`, text: 'Your account is ready.' };
  }
  if (result.known === false && !result.first) mail.send({ to: person.email, ...mails.signedIn(person, { device: activity.device(agent(req)), at: new Date().toISOString() }) });
  const waiting = leads.ofPerson(person).filter(leads.waits).length;
  return { title: `Welcome back, ${first(person)}.`, text: waiting ? `${waiting === 1 ? 'Something is' : `${waiting} things are`} waiting for you.` : 'Opening your account.' };
}

const toCode = codeDoor(router, {
  root: '/account', cookie: COOKIE.code, kinds: people.KINDS, isIn: who, enter: welcome,
  finish: (id, typed, req) => people.finish(id, typed, { agent: agent(req) }),
  signIn: (message) => doors.signIn({ error: message }),
});

// The first look at whether Google knows our address may take a moment, so nobody waits for it long.
const googleFirst = guard(async (req, res, next) => { await Promise.race([google.watch(), new Promise((done) => { setTimeout(done, 1500); })]); next(); });
router.get('/login', googleFirst, (req, res) => (who(req) ? go(res, safe(req.query.next)) : page(res, doors.signIn({ next: safe(req.query.next) }))));
router.post('/login', small, guard(async (req, res) => {
  const { email, password, next, stay } = req.body;
  const result = await people.signIn({ email, password, stay: Boolean(stay), ip: req.ip, agent: agent(req), device: device(req) });
  if (!result.ok) return no(req, res, { status: 401, ...result }, () => doors.signIn({ error: result.message, next: safe(next), typed: String(email || '').slice(0, 120), stay: Boolean(stay) }));
  if (result.ticket) return toCode(req, res, result.ticket);
  return yes(req, res, safe(next), await welcome(req, res, result));
}));

router.get('/join', googleFirst, (req, res) => (who(req) ? go(res, '/account') : page(res, doors.join({ typed: { t: leads.issueToken() } }))));
router.post('/join', small, guard(async (req, res) => {
  const result = await people.begin(req.body, { ip: req.ip });
  if (!result.ok) return no(req, res, result, () => doors.join({ errors: result.errors, message: result.message, typed: { ...req.body, t: leads.issueToken() } }));
  return toCode(req, res, result.ticket);
}));

/* Continue with Google */
const allowGoogle = leads.rateLimiter({ windowMs: 10 * 60 * 1000, max: 20 });
router.get('/google', (req, res) => {
  const signedIn = who(req); const joining = Boolean(req.query.join);
  if (!google.ready() || (signedIn ? !joining : joining)) return go(res, signedIn ? '/account' : '/account/login');
  const trip = google.begin({ next: safe(req.query.next), link: joining ? signedIn.person.id : '' });
  hold(res, COOKIE.google, trip.note, trip.maxAge);
  return res.redirect(302, trip.url);
});
/* Google puts its note after the #, so the page that opens hands it in from our own address, with all our cookies. */
router.get('/google/done', (req, res) => page(res, doors.fromGoogle()));
router.post('/google/done', small, guard(async (req, res) => {
  const note = cookies(req)[COOKIE.google];
  hold(res, COOKIE.google, null);
  const session = who(req);
  const sorry = (message, status = 422) => no(req, res, { status, message }, () => doors.signIn({ error: message }));
  if (!google.ready() || !allowGoogle(req.ip)) return sorry('Try that again in a few minutes.', 429);
  const profile = await google.finish({ token: req.body.id_token, state: req.body.state, error: req.body.error }, note);
  if (!profile.ok) return sorry(profile.message);
  if (profile.link && (!session || session.person.id !== profile.link)) return sorry('You were signed out in between. Sign in and join Google again.');
  const result = people.withGoogle(profile, { agent: agent(req), device: device(req), link: profile.link });
  if (!result.ok) return sorry(result.message);
  if (session) people.close(session.person.id, session.token);
  if (profile.link) { enter(res, COOKIE, result); return yes(req, res, '/account/details?done=google', { title: 'Joined.', text: 'You can sign in with Google from now on.' }); }
  return yes(req, res, safe(profile.next), await welcome(req, res, result));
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
const base = (req) => ({ csrf: req.session.csrf, person: req.person, notice: String(req.query.done || ''), waiting: mine(req).filter(leads.waits).length });

router.get('/', (req, res) => page(res, pages.home({ ...base(req), list: mine(req) })));
router.get('/requests', (req, res) => page(res, pages.requests({ ...base(req), list: mine(req) })));

router.get('/new', (req, res) => page(res, pages.fresh({ ...base(req), typed: { need: [].concat(req.query.need || []).map(String), business: req.person.business } })));
const often = leads.rateLimiter({ windowMs: 60 * 60 * 1000, max: 12 });
post('/new', async (req, res) => {
  const { person } = req;
  const word = (name, max) => String(req.body[name] || '').slice(0, max);
  const typed = { need: [].concat(req.body.need || []), message: word('message', 2000), business: word('business', 140), when: word('when', 40), budget: word('budget', 60) };
  const back = (errors, status = 422) => page(res, pages.fresh({ ...base(req), errors, typed }), status);
  if (typed.message.trim().length < 5) return back({ message: 'Write a line or two, so we know where to start.' });
  if (!often(person.id)) return back({ form: 'That is a lot of requests in an hour. Write to us under one of them instead.' }, 429);
  await leads.submit({ ...typed, name: person.name, phone: person.phone ? details.phoneText(person.phone) : '', email: person.email, page: '/account/new' }, { ip: req.ip, account: person.id });
  const [sent] = leads.ofPerson(person);
  return go(res, sent ? `/account/requests/${sent.id}?done=sent` : '/account');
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
  if (!often(`says ${req.person.id}`)) return go(res, `/account/requests/${lead.id}?done=slow#messages`);
  const said = await leads.say(lead.id, 'client', req.body.message);
  if (said) {
    // Writing under a closed request opens it again.
    if (lead.stage === 'lost') leads.mark(lead.id, { stage: 'talking' });
    await mail.briefly(mail.send({ ...mails.clientWrote(lead, req.person, said.text), replyTo: req.person.email }), 5000);
  }
  return go(res, `/account/requests/${lead.id}${said ? '?done=said' : ''}#messages`);
});
post('/requests/:id/agree', async (req, res, next) => {
  const lead = one(req);
  if (!lead) return next();
  const quote = leads.agree(lead, req.body.at);
  if (!quote) return go(res, `/account/requests/${lead.id}?done=changed`);
  await leads.say(lead.id, 'client', `I agree to the price: ${quote.amount}.`);
  await mail.briefly(mail.send({ ...mails.agreed(lead, req.person, quote), replyTo: req.person.email }), 5000);
  return go(res, `/account/requests/${lead.id}?done=agreed`);
});

/* Details */
function detailsOf(req, session = req.session) { return { csrf: session.csrf, person: people.get(session.person.id), notice: String(req.query.done || ''), waiting: leads.ofPerson(session.person).filter(leads.waits).length, devices: session.devices, days: people.STAY_DAYS, mailReady: mail.ready(), google: google.ready() }; }
const showDetails = (req, res, more = {}, status = 200) => page(res, pages.details({ ...detailsOf(req), ...more }), status);
router.get('/details', (req, res) => showDetails(req, res));
post('/details', (req, res) => {
  const result = people.saveDetails(req.person.id, req.body);
  return result.ok ? go(res, '/account/details?done=saved') : showDetails(req, res, { errors: result.errors, typed: req.body }, 422);
});
post('/offers', (req, res) => { people.setOffers(req.person.id, req.body.offers); go(res, '/account/details?done=saved'); });
post('/password', async (req, res) => {
  const result = await people.changePassword(req.person.id, { ...req.body, token: req.session.token, ip: req.ip, device: device(req) });
  return result.ok ? go(res, '/account/details?done=password') : showDetails(req, res, { errors: { [result.field]: result.message } }, 422);
});
/** For someone who came with Google, or who does not remember the current one. */
post('/password/link', async (req, res) => { await mail.briefly(Promise.resolve(people.forgot(req.person.email)), 6000); go(res, '/account/details?done=link'); });
post('/google/leave', (req, res) => go(res, `/account/details?done=${people.leaveGoogle(req.person.id) ? 'ungoogle' : 'needpass'}`));
post('/devices', (req, res) => { people.closeOne(req.person.id, String(req.body.device || '')); go(res, '/account/details?done=device#devices'); });
post('/others', (req, res) => { people.closeOthers(req.person.id, req.session.token); go(res, '/account/details?done=others#devices'); });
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
