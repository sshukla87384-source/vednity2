'use strict';
/** Everything under /admin. Nothing here is cached, indexed or shown without a session. */
const express = require('express');
const { site } = require('../config');
const auth = require('../features/auth');
const codes = require('../features/codes');
const dkim = require('../features/dkim');
const google = require('../features/google');
const details = require('../features/details');
const leads = require('../features/leads');
const projects = require('../features/projects');
const store = require('../features/store');
const activity = require('../features/activity');
const mail = require('../features/mail');
const mails = require('../mails');
const people = require('../features/people');
const offers = require('../features/offers');
const doors = require('../admin/door');
const enquiries = require('../admin/enquiries');
const clients = require('../admin/clients');
const work = require('../admin/work');
const siteDesk = require('../admin/site');
const { names, cookies, page, go, guard, small, large, headers, sameSite, signed, wantsJson, yes, no, enter, leave, lend, takeBack, inside, failed } = require('./private');

const COOKIE = names('vednity');
const safe = inside('admin', ['login', 'logout', 'setup', 'forgot', 'code', 'reset']);
const device = (req) => cookies(req)[COOKIE.device];

const router = express.Router();
router.use(headers, (req, res, next) => { details.refresh(); projects.refresh(); next(); }, sameSite);

router.get('/app.webmanifest', (req, res) => res.type('application/manifest+json').send(JSON.stringify({
  name: 'Vednity admin', short_name: 'Vednity', start_url: '/admin', scope: '/admin', display: 'standalone', background_color: '#ffffff', theme_color: '#ffffff',
  icons: [192, 512].map((size) => ({ src: `/assets/img/icon-${size}.png`, sizes: `${size}x${size}`, type: 'image/png' })),
})));

/* ---------- The door ---------- */

/** Writes it in the activity list, and emails the owner when it matters. */
const note = (req, kind, more = {}) => activity.record(kind, { ip: req.ip, agent: req.headers['user-agent'], to: auth.email(), ...more }).catch((err) => console.error('[admin] activity:', err && err.message));

const owner = site.founder.split(' ')[0];
const waiting = () => leads.list().filter((l) => l.stage === 'new' || leads.unread(l, 'owner')).length;
router.get('/login', (req, res) => {
  if (auth.session(cookies(req)[COOKIE.session])) return go(res, safe(req.query.next));
  if (!auth.setupState().hasPassword) return go(res, '/admin/setup');
  return page(res, doors.signIn({ next: safe(req.query.next) }));
});
router.post('/login', small, guard(async (req, res) => {
  const { email, password, next, stay } = req.body;
  let result = await auth.signIn({ email, password, stay: Boolean(stay), ip: req.ip, agent: req.headers['user-agent'], device: device(req) });
  if (result.unproven) {
    if (mail.ready()) {
      const from = activity.device(req.headers['user-agent']);
      const started = codes.start({ purpose: 'adminLogin', email: auth.email(), ip: req.ip, data: { stay: Boolean(stay), next: safe(next) } });
      if (started.ok && await mail.briefly(mail.send({ to: auth.email(), first: true, ...mails.code({ name: site.founder, code: started.code, purpose: 'adminLogin', from }) }), 9000)) { lend(res, COOKIE.code, started.ticket); return yes(req, res, '/admin/code'); }
      result = started.ok ? { ok: false, status: 503, message: 'The code could not be sent just now. Try again in a minute.' } : started;
    } else result = auth.letIn({ agent: req.headers['user-agent'], stay: Boolean(stay) });
  }
  if (result.wrong) await note(req, result.last ? 'locked' : 'wrong');
  if (!result.ok) return no(req, res, { status: 401, ...result }, () => doors.signIn({ error: result.message, next: safe(next), typed: String(email || '').slice(0, 120), stay: Boolean(stay) }));
  await note(req, 'in');
  enter(res, COOKIE, result);
  return yes(req, res, safe(next));
}));
router.get('/setup', (req, res) => {
  const state = auth.setupState();
  return state.ready ? page(res, doors.setup({ again: state.hasPassword })) : page(res, doors.closed(state), state.hasPassword ? 410 : 200);
});
/* A forgotten password: a code to the owner's email, then a new password. */
const ticket = (req) => cookies(req)[COOKIE.code];
router.get('/forgot', (req, res) => page(res, doors.forgot({ mailReady: mail.ready() })));
router.post('/forgot', small, guard(async (req, res) => {
  const typed = String(req.body.email || '').trim().toLowerCase().slice(0, 120);
  // The answer is the same, and comes as fast, whether or not the address is the right one.
  const real = mail.ready() && auth.isOwner(typed);
  const started = details.isEmail(typed) ? codes.start({ purpose: 'admin', email: typed, ip: req.ip, real }) : { ok: false, message: 'That email address looks incomplete.' };
  if (!started.ok) return no(req, res, started, () => doors.forgot({ mailReady: mail.ready(), error: started.message, email: typed }));
  if (real) { note(req, 'forgot'); mail.send({ to: typed, first: true, ...mails.code({ name: site.founder, code: started.code, purpose: 'admin' }) }); }
  lend(res, COOKIE.code, started.ticket);
  return yes(req, res, '/admin/code');
}));
const lastOf = (req) => { const record = codes.open(ticket(req)); return record && !record.passed ? record : null; };
const showCode = (record, more = {}) => doors.code({ email: record.email, purpose: record.purpose, wait: codes.waitFor(record), minutes: codes.MINUTES, ...more });
const startAgain = (req, res) => { takeBack(res, COOKIE.code); return no(req, res, { status: 410, message: 'This page was open for too long. Start again.' }, () => doors.forgot({ mailReady: mail.ready() })); };
router.get('/code', (req, res) => { const record = lastOf(req); return record ? page(res, showCode(record, { sent: req.query.sent === '1' })) : go(res, '/admin/forgot'); });
router.post('/code', small, guard(async (req, res) => {
  const before = lastOf(req);
  if (!before) return startAgain(req, res);
  const answer = codes.check(ticket(req), req.body.code);
  if (!answer.ok) return no(req, res, { field: 'code', message: answer.message }, () => showCode(before, { error: answer.message }));
  if (before.purpose !== 'adminLogin') return yes(req, res, '/admin/reset', { title: 'That is the one.', text: 'Now choose a new password.' });
  codes.drop(before);
  takeBack(res, COOKIE.code);
  enter(res, COOKIE, auth.letIn({ agent: req.headers['user-agent'], stay: Boolean(before.data.stay) }));
  await note(req, 'in');
  return yes(req, res, safe(before.data.next), { title: `Hello, ${owner}.`, text: 'We know this device now.' });
}));
router.post('/code/again', small, (req, res) => {
  const result = codes.again(ticket(req), req.ip);
  if (result.gone) return startAgain(req, res);
  if (!result.ok) return no(req, res, { status: 429, again: result.wait || 0, message: result.message }, () => showCode(lastOf(req), { error: result.message }));
  if (result.code) mail.send({ to: result.record.email, first: true, ...mails.code({ name: site.founder, code: result.code, purpose: result.record.purpose, from: activity.device(req.headers['user-agent']) }) });
  return wantsJson(req) ? res.json({ ok: true, again: 45, message: `A new code is on its way to ${result.record.email}.` }) : go(res, '/admin/code?sent=1');
});
const proven = (req) => { const record = codes.passed(ticket(req), 'admin'); return Boolean(record) && auth.isOwner(record.email); };
router.get('/reset', (req, res) => page(res, proven(req) ? doors.reset() : doors.closed({ by: 'reset' })));
for (const by of ['setup', 'reset']) {
  router.post(`/${by}`, small, guard(async (req, res) => {
    const { key, password, again } = req.body;
    const result = await auth[by]({ key, password, again, proven: by === 'reset' && proven(req), ip: req.ip, agent: req.headers['user-agent'] });
    const old = () => doors.closed({ ...auth.setupState(), by });
    if (result.closed) return no(req, res, { status: 410, message: by === 'setup' ? 'This link has been used. Sign in instead.' : 'That took too long. Ask for a new code.' }, old);
    if (!result.ok) return no(req, res, result, () => doors[by]({ error: { [result.field || 'form']: result.message }, key: String(key || '').slice(0, 300), again: auth.setupState().hasPassword }));
    await note(req, 'setup');
    if (by === 'reset') { codes.drop(codes.passed(ticket(req), 'admin')); takeBack(res, COOKIE.code); }
    enter(res, COOKIE, result);
    return yes(req, res, '/admin');
  }));
}

/* ---------- From here on, only the owner ---------- */

router.use((req, res, next) => {
  req.token = cookies(req)[COOKIE.session];
  req.session = auth.session(req.token);
  if (req.session) { offers.resume(); return next(); }
  if (req.method !== 'GET') return go(res, '/admin/login');
  return go(res, `/admin/login${req.path === '/' ? '' : `?next=${encodeURIComponent(safe(`/admin${req.path}`))}`}`);
});
const post = (address, handler) => router.post(address, small, signed, guard(handler));
const base = (req) => ({ csrf: req.session.csrf, notice: String(req.query.done || ''), fresh: waiting(), mailReady: mail.ready() });

/* Enquiries */
router.get('/', (req, res) => {
  const view = enquiries.VIEWS.some((v) => v.id === req.query.view) ? req.query.view : 'open';
  const query = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 80) : '';
  page(res, enquiries.list({ ...base(req), leads: leads.list(), spam: leads.list({ spam: true }), view, query, durable: store.isDurable() }));
});
router.get('/enquiries.csv', (req, res) => res.type('text/csv; charset=utf-8').set('Content-Disposition', 'attachment; filename="Vednity enquiries.csv"').send(enquiries.csv(leads.list())));
router.param('id', (req, res, next, id) => (/^[a-f0-9]{10}$/.test(id) ? next() : next('route')));
router.get('/enquiries/:id', (req, res, next) => {
  const lead = leads.find(req.params.id);
  if (!lead) return next();
  leads.saw(lead, 'owner');
  const person = lead.account ? people.get(lead.account) : null;
  return page(res, enquiries.one({ ...base(req), lead, person, messages: person ? leads.thread(lead.id) : [] }));
});
post('/enquiries/:id', (req, res, next) => {
  if (!leads.find(req.params.id)) return next();
  leads.mark(req.params.id, { stage: req.body.stage, note: req.body.note });
  return go(res, `/admin/enquiries/${req.params.id}?done=noted`);
});
post('/enquiries/:id/say', async (req, res, next) => {
  const lead = leads.find(req.params.id);
  const person = lead && lead.account ? people.get(lead.account) : null;
  if (!person) return next();
  const said = await leads.say(lead.id, 'owner', req.body.message);
  if (said) {
    if (lead.stage === 'new') leads.mark(lead.id, { stage: 'talking' });
    // Only to an address its owner has confirmed. Otherwise the answer waits in the account.
    if (person.verified) await mail.briefly(mail.send({ to: person.email, ...mails.ownerWrote(lead, person, said.text) }), 5000);
  }
  return go(res, `/admin/enquiries/${lead.id}${said ? '?done=sent' : ''}#messages`);
});
post('/enquiries/:id/erase', (req, res) => { leads.erase([req.params.id]); go(res, '/admin?done=erased'); });
post('/enquiries/:id/restore', async (req, res) => { await leads.notSpam(req.params.id); go(res, `/admin/enquiries/${req.params.id}?done=restored`); });
post('/spam/erase', (req, res) => { leads.erase(leads.list({ spam: true }).map((l) => l.id)); go(res, '/admin?done=erased'); });

/* Clients and offers */
router.param('client', (req, res, next, id) => { req.client = people.get(id); return req.client ? next() : next('route'); });
const showClient = (req, res, more = {}) => page(res, clients.one({ ...base(req), person: people.get(req.client.id), requests: leads.ofPerson(req.client), ...more }));
router.get('/clients', (req, res) => {
  const counts = new Map();
  leads.list().forEach((l) => { if (l.account) counts.set(l.account, (counts.get(l.account) || 0) + 1); });
  page(res, clients.list({ ...base(req), people: people.all(), requests: (id) => counts.get(id) || 0, ready: people.wantOffers().length, offers: offers.all() }));
});
router.get('/clients/:client', (req, res) => showClient(req, res));
post('/clients/:client/link', (req, res) => showClient(req, res, { link: people.resetLink(req.client) }));
post('/clients/:client/block', (req, res) => { people.block(req.client.id, true); go(res, `/admin/clients/${req.client.id}?done=blocked`); });
post('/clients/:client/open', (req, res) => { people.block(req.client.id, false); go(res, `/admin/clients/${req.client.id}?done=unblocked`); });
post('/clients/:client/erase', (req, res) => { people.erase(req.client.id); go(res, '/admin/clients?done=erased'); });

router.param('offer', (req, res, next, id) => { req.offer = offers.get(id); return req.offer ? next() : next('route'); });
const showOffer = (req, res, more = {}) => page(res, clients.offerPage({ ...base(req), offer: offers.get(req.offer.id), ready: people.wantOffers().length, bulk: mail.bulk(), paused: offers.paused(), me: auth.email(), ...more }));
router.get('/offers/new', (req, res) => page(res, clients.offerForm(base(req))));
router.get('/offers/:offer', (req, res) => showOffer(req, res));
router.get('/offers/:offer/change', (req, res) => (req.offer.state === 'draft' ? page(res, clients.offerForm({ ...base(req), offer: req.offer, id: req.offer.id })) : go(res, `/admin/offers/${req.offer.id}`)));
/** The email itself, in a frame that may show its own styles and our pictures, and nothing else. */
router.get('/offers/:offer/view', (req, res) => {
  res.set('Content-Security-Policy', "default-src 'none'; img-src 'self' https:; style-src 'unsafe-inline'; frame-ancestors 'self'");
  page(res, offers.preview(req.offer).replaceAll(`${site.origin}/assets/`, '/assets/').replaceAll(`${site.origin}/media/`, '/media/'));
});
const saveOffer = (req, res, next) => {
  const id = req.offer ? req.offer.id : '';
  const result = offers.save(id, req.body);
  if (result.missing) return next();
  return result.ok ? go(res, `/admin/offers/${result.id}`) : page(res, clients.offerForm({ ...base(req), id, errors: result.errors, offer: { ...req.body, image: req.offer ? req.offer.image : null } }), 422);
};
router.post('/offers', large, signed, guard(saveOffer));
router.post('/offers/:offer', large, signed, guard(saveOffer));
post('/offers/:offer/test', async (req, res) => { const ok = await offers.sample(req.offer, auth.email(), site.founder); showOffer(req, res, { said: ok ? { ok, message: `Test sent to ${auth.email()}.` } : { ok, message: 'The test could not be sent. Check the mailbox under Site.' } }); });
post('/offers/:offer/send', (req, res) => { offers.start(req.offer.id); go(res, `/admin/offers/${req.offer.id}`); });
post('/offers/:offer/erase', (req, res) => { offers.erase(req.offer.id); go(res, '/admin/clients?done=erased'); });

/* Work */
router.get('/work', (req, res) => page(res, work.list({ ...base(req), projects: projects.all() })));
router.get('/work/new', (req, res) => page(res, work.form(base(req))));
router.get('/work/:id', (req, res, next) => {
  const project = projects.get(req.params.id);
  return project ? page(res, work.form({ ...base(req), project, id: project.id })) : next();
});
const saveProject = (req, res, next) => {
  const { id = '' } = req.params;
  const result = projects.save(id, req.body);
  if (result.missing) return next();
  if (result.ok) return go(res, `/admin/work?done=${projects.get(result.id).published ? 'published' : 'hidden'}`);
  return page(res, work.form({ ...base(req), id, errors: result.errors, project: { ...req.body, image: id ? projects.get(id).image : null } }), 422);
};
router.post('/work', large, signed, guard(saveProject));
router.post('/work/:id', large, signed, guard(saveProject));
post('/work/:id/front', (req, res) => { projects.toFront(req.params.id); go(res, '/admin/work?done=front'); });
post('/work/:id/erase', (req, res) => { projects.remove(req.params.id); go(res, '/admin/work?done=erased'); });

/* Site */
const showSite = async (req, res, more = {}, status = 200) => page(res, siteDesk.site({ ...base(req), route: mail.route(), signing: mail.route() === 'server' ? { name: dkim.name(), record: dkim.record(), ...await dkim.check() } : null, values: { ...details.current(), ...more.typed }, errors: more.errors, mailResult: more.mailResult }), status);
router.get('/site', guard((req, res) => showSite(req, res)));
post('/site/google', (req, res) => {
  const result = details.saveGoogle(req.body);
  return result.ok ? go(res, `/admin/site?done=${google.on() ? 'google' : 'ungoogled'}#google`) : showSite(req, res, { errors: result.errors, typed: { google_id: req.body.google_id } }, 422);
});
post('/site/contact', (req, res) => {
  const result = details.saveContact(req.body);
  return result.ok ? go(res, '/admin/site?done=saved') : showSite(req, res, { errors: result.errors, typed: { ...req.body, days: [].concat(req.body.days || []) } }, 422);
});
post('/site/mail', (req, res) => {
  const result = details.saveMail(req.body);
  if (result.ok) return go(res, `/admin/site?done=${result.removed ? 'unmailed' : 'mail'}#email`);
  const { kind, mail_user: user, mail_to: to } = req.body;
  return showSite(req, res, { errors: result.errors, typed: { kind, mail_user: user, mail_to: to } }, 422);
});
post('/site/mail/test', async (req, res) => showSite(req, res, { mailResult: await mail.test() }));
post('/site/counting', (req, res) => {
  const result = details.saveCounting(req.body);
  return result.ok ? go(res, '/admin/site?done=saved') : showSite(req, res, { errors: result.errors, typed: { ga4: req.body.ga4, meta_pixel: req.body.meta_pixel } }, 422);
});

/* Account */
const showAccount = (req, res, errors, status = 200, typed = {}) => page(res, siteDesk.account({ ...base(req), errors, typed, email: auth.email(), devices: auth.count(), days: auth.SESSION_DAYS, activity: activity.recent() }), status);
router.get('/account', (req, res) => showAccount(req, res));
post('/account/password', async (req, res) => {
  const result = await auth.changePassword({ ...req.body, token: req.token, ip: req.ip, device: device(req) });
  if (result.ok) await note(req, 'password');
  return result.ok ? go(res, '/admin/account?done=password') : showAccount(req, res, { [result.field]: result.message }, 422);
});
post('/account/email', async (req, res) => {
  const before = auth.email();
  const result = await auth.changeEmail({ email: req.body.email, old: req.body.now, ip: req.ip, device: device(req) });
  // Both addresses hear about it, so a stranger cannot move the admin quietly.
  if (result.ok) await note(req, 'email', { to: [before, auth.email()], detail: `From ${before} to ${auth.email()}.` });
  return result.ok ? go(res, '/admin/account?done=email') : showAccount(req, res, { [result.field]: result.message }, 422, { email: String(req.body.email || '').slice(0, 120) });
});
post('/account/others', async (req, res) => { auth.closeOthers(req.token); await note(req, 'others'); go(res, '/admin/account?done=others'); });
post('/logout', async (req, res) => { auth.close(req.token); await note(req, 'out'); leave(res, COOKIE); go(res, '/admin/login'); });

// Something that was erased, or an address that never existed.
router.use((req, res) => go(res, '/admin'));

router.use(failed('admin'));

module.exports = router;
