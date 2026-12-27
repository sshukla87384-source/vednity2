'use strict';
/** Everything under /admin. Nothing here is cached, indexed or shown without a session. */
const express = require('express');
const { settings } = require('../config');
const auth = require('../features/auth');
const details = require('../features/details');
const leads = require('../features/leads');
const projects = require('../features/projects');
const store = require('../features/store');
const activity = require('../features/activity');
const mail = require('../features/mail');
const doors = require('../admin/door');
const enquiries = require('../admin/enquiries');
const work = require('../admin/work');
const site = require('../admin/site');

// The __Host- prefix makes browsers refuse the cookie unless it is secure and belongs to this exact address.
const NAMES = settings.production ? { session: '__Host-vednity', device: '__Host-vednity-device' } : { session: 'vednity', device: 'vednity-device' };
const cookieBase = { httpOnly: true, secure: settings.production, sameSite: 'lax', path: '/' };
const cookies = (req) => Object.fromEntries(String(req.headers.cookie || '').split(';').map((part) => part.trim().split('=')).filter(([name]) => name).map(([name, ...rest]) => [name, rest.join('=')]));
const page = (res, markup, status = 200) => res.status(status).type('html').send(markup);
const go = (res, address) => res.redirect(303, address);
const guard = (work_) => (req, res, next) => Promise.resolve(work_(req, res, next)).catch(next);
const small = express.urlencoded({ extended: false, limit: '40kb', parameterLimit: 60 });
const large = express.urlencoded({ extended: false, limit: '6mb', parameterLimit: 60 });

const router = express.Router();
router.use((req, res, next) => {
  // `no-transform` also keeps the page out of compression, which could otherwise leak the form key.
  res.set({ 'Cache-Control': 'no-store, no-transform', 'X-Robots-Tag': 'noindex, nofollow', 'Referrer-Policy': 'same-origin', 'X-Frame-Options': 'DENY', 'Cross-Origin-Resource-Policy': 'same-origin' });
  details.refresh();
  projects.refresh();
  next();
});

/** A form may only be sent from this site. */
router.use((req, res, next) => {
  if (req.method === 'GET' || req.method === 'HEAD') return next();
  const { origin, host } = req.headers;
  let from = '';
  try { from = new URL(origin).host; } catch { /* missing or "null" */ }
  if (req.method !== 'POST' || !from || from !== host) return res.status(403).type('text/plain').send('This form was sent from another place. Open the admin and try again.');
  return next();
});

router.get('/app.webmanifest', (req, res) => res.type('application/manifest+json').send(JSON.stringify({
  name: 'Vednity admin', short_name: 'Vednity', start_url: '/admin', scope: '/admin', display: 'standalone', background_color: '#ffffff', theme_color: '#ffffff',
  icons: [192, 512].map((size) => ({ src: `/assets/img/icon-${size}.png`, sizes: `${size}x${size}`, type: 'image/png' })),
})));

/* ---------- The door ---------- */

function welcome(res, result) {
  res.cookie(NAMES.session, result.token, { ...cookieBase, maxAge: result.maxAge });
  res.cookie(NAMES.device, result.device, { ...cookieBase, maxAge: 390 * 24 * 3600 * 1000 });
}
/** Writes it in the activity list, and emails the owner when it matters. */
const note = (req, kind, more = {}) => activity.record(kind, { ip: req.ip, agent: req.headers['user-agent'], to: auth.email(), ...more }).catch((err) => console.error('[admin] activity:', err && err.message));
const inside = (address) => (/^\/admin(\/[a-z0-9/-]*)?$/.test(String(address || '')) && !/^\/admin\/(login|logout|setup)/.test(address) ? address : '/admin');

router.get('/login', (req, res) => {
  if (auth.session(cookies(req)[NAMES.session])) return go(res, inside(req.query.next));
  if (!auth.setupState().hasPassword) return go(res, '/admin/setup');
  return page(res, doors.signIn({ next: inside(req.query.next) }));
});
router.post('/login', small, guard(async (req, res) => {
  const result = await auth.signIn({ email: req.body.email, password: req.body.password, ip: req.ip, agent: req.headers['user-agent'], device: cookies(req)[NAMES.device] });
  if (result.wrong) await note(req, result.last ? 'locked' : 'wrong');
  if (!result.ok) return page(res, doors.signIn({ error: result.message, next: inside(req.body.next), typed: String(req.body.email || '').slice(0, 120) }), result.status || 401);
  await note(req, 'in');
  welcome(res, result);
  return go(res, inside(req.body.next));
}));
router.get('/setup', (req, res) => {
  const state = auth.setupState();
  return state.ready ? page(res, doors.setup({ again: state.hasPassword })) : page(res, doors.closed(state), state.hasPassword ? 410 : 200);
});
router.post('/setup', small, guard(async (req, res) => {
  const result = await auth.setup({ key: req.body.key, password: req.body.password, again: req.body.again, ip: req.ip, agent: req.headers['user-agent'] });
  if (result.closed) return page(res, doors.closed(auth.setupState()), 410);
  if (!result.ok) return page(res, doors.setup({ error: { [result.field || 'password']: result.message }, key: String(req.body.key || '').slice(0, 300), again: auth.setupState().hasPassword }), 422);
  await note(req, 'setup');
  welcome(res, result);
  return go(res, '/admin');
}));

/* ---------- From here on, only the owner ---------- */

router.use((req, res, next) => {
  req.token = cookies(req)[NAMES.session];
  req.session = auth.session(req.token);
  if (req.session) return next();
  if (req.method !== 'GET') return go(res, '/admin/login');
  return go(res, `/admin/login${req.path === '/' ? '' : `?next=${encodeURIComponent(inside(`/admin${req.path}`))}`}`);
});
/** Each form carries a key tied to this session. Runs after the body is read. */
const signed = (req, res, next) => (req.body && req.body.csrf === req.session.csrf ? next() : res.status(403).type('text/plain').send('This page was open for too long. Go back, reload it and try again.'));
const post = (address, ...handlers) => router.post(address, small, signed, ...handlers.map(guard));
const base = (req) => ({ csrf: req.session.csrf, notice: String(req.query.done || ''), fresh: leads.list().filter((l) => l.stage === 'new').length });

/* Enquiries */
router.get('/', (req, res) => {
  const view = enquiries.VIEWS.some((v) => v.id === req.query.view) ? req.query.view : 'open';
  const query = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 80) : '';
  page(res, enquiries.list({ ...base(req), leads: leads.list(), spam: leads.list({ spam: true }), view, query, mailReady: details.current().mailReady, durable: store.isDurable() }));
});
router.get('/enquiries.csv', (req, res) => res.type('text/csv; charset=utf-8').set('Content-Disposition', 'attachment; filename="Vednity enquiries.csv"').send(enquiries.csv(leads.list())));
router.param('id', (req, res, next, id) => (/^[a-f0-9]{10}$/.test(id) ? next() : next('route')));
router.get('/enquiries/:id', (req, res, next) => {
  const lead = leads.find(req.params.id);
  return lead ? page(res, enquiries.one({ ...base(req), lead })) : next();
});
post('/enquiries/:id', (req, res, next) => {
  if (!leads.find(req.params.id)) return next();
  leads.mark(req.params.id, { stage: req.body.stage, note: req.body.note });
  return go(res, `/admin/enquiries/${req.params.id}?done=noted`);
});
post('/enquiries/:id/erase', (req, res) => { leads.erase([req.params.id]); go(res, '/admin?done=erased'); });
post('/enquiries/:id/restore', async (req, res) => { await leads.notSpam(req.params.id); go(res, `/admin/enquiries/${req.params.id}?done=restored`); });
post('/spam/erase', (req, res) => { leads.erase(leads.list({ spam: true }).map((l) => l.id)); go(res, '/admin?done=erased'); });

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
const showSite = (req, res, more = {}, status = 200) => page(res, site.site({ ...base(req), values: { ...details.current(), ...more.typed }, errors: more.errors, mailResult: more.mailResult }), status);
router.get('/site', (req, res) => showSite(req, res));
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
const showAccount = (req, res, errors, status = 200, typed = {}) => page(res, site.account({ ...base(req), errors, typed, email: auth.email(), devices: auth.count(), days: auth.SESSION_DAYS, activity: activity.recent(), mailReady: details.current().mailReady }), status);
router.get('/account', (req, res) => showAccount(req, res));
post('/account/password', async (req, res) => {
  const result = await auth.changePassword({ ...req.body, token: req.token, ip: req.ip, device: cookies(req)[NAMES.device] });
  if (result.ok) await note(req, 'password');
  return result.ok ? go(res, '/admin/account?done=password') : showAccount(req, res, { [result.field]: result.message }, 422);
});
post('/account/email', async (req, res) => {
  const before = auth.email();
  const result = await auth.changeEmail({ email: req.body.email, old: req.body.now, ip: req.ip, device: cookies(req)[NAMES.device] });
  // Both addresses hear about it, so a stranger cannot move the admin quietly.
  if (result.ok) await note(req, 'email', { to: [before, auth.email()], detail: `From ${before} to ${auth.email()}.` });
  return result.ok ? go(res, '/admin/account?done=email') : showAccount(req, res, { [result.field]: result.message }, 422, { email: String(req.body.email || '').slice(0, 120) });
});
post('/account/others', async (req, res) => { auth.closeOthers(req.token); await note(req, 'others'); go(res, '/admin/account?done=others'); });
post('/logout', async (req, res) => { auth.close(req.token); await note(req, 'out'); res.clearCookie(NAMES.session, cookieBase); go(res, '/admin/login'); });

// Something that was erased, or an address that never existed.
router.use((req, res) => go(res, '/admin'));

// eslint-disable-next-line no-unused-vars
router.use((err, req, res, next) => {
  const status = err.status || err.statusCode || 500;
  if (status >= 500) console.error('[admin]', err);
  res.status(status).type('text/plain').send(status === 413 ? 'That picture is too large. Go back and choose a smaller one.' : 'That did not work. Go back and try again.');
});

module.exports = router;
