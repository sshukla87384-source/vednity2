'use strict';
/**
 * Smoke tests. Run with: npm test
 * Starts the real app on a spare port plus a small fixture site, then checks
 * pages, the website checker, its request guard, and the enquiry pipeline.
 */
const assert = require('assert');
const crypto = require('crypto');
const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');

const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vednity-test-'));
process.env.DATA_DIR = dataDir;
process.env.NODE_ENV = 'test';
process.env.ADMIN_SETUP_KEY = 'a-one-time-key-for-tests';
process.env.ADMIN_EMAIL = 'Owner@example.com';

const results = [];
const test = (name, fn) => results.push({ name, fn });

const GOOD_PAGE = `<!doctype html><html lang="en"><head><title>Sharma Dental Clinic in Gomti Nagar, Lucknow</title>
<meta name="description" content="Family dentist in Gomti Nagar. Painless root canals, braces and cleaning. Open seven days. Call or WhatsApp to book.">
<meta name="viewport" content="width=device-width, initial-scale=1"><meta property="og:title" content="Sharma Dental"><meta property="og:image" content="/og.png">
<script async src="https://www.googletagmanager.com/gtag/js?id=G-ABC1234567"></script><script>gtag('config', 'G-ABC1234567');</script>
</head><body><h1>Dentist in Gomti Nagar</h1><img src="a.jpg" alt="Clinic front"><a href="tel:+911234567890">Call</a><a href="https://wa.me/911234567890">WhatsApp</a>
<form><input name="q"></form><p>${'Text about the clinic. '.repeat(40)}</p></body></html>`;

const BAD_PAGE = `<html><head><title>Home</title></head><body><h1>One</h1><h1>Two</h1><img src="a.jpg"><img src="b.jpg"><img src="c.jpg" alt="ok">
<meta name="robots" content="noindex, nofollow"><script src="/a.js"></script><p>Hello</p></body></html>`;

function fixtureSite() {
  const server = http.createServer((req, res) => {
    const send = (status, type, body, extra = {}) => { res.writeHead(status, { 'Content-Type': type, ...extra }); res.end(body); };
    if (req.url === '/good') return send(200, 'text/html; charset=utf-8', GOOD_PAGE);
    if (req.url === '/bad') return send(200, 'text/html', BAD_PAGE);
    if (req.url === '/moved') return send(301, 'text/plain', '', { Location: '/good' });
    if (req.url === '/loop') return send(302, 'text/plain', '', { Location: '/loop' });
    if (req.url === '/pdf') return send(200, 'application/pdf', '%PDF');
    if (req.url === '/forbidden') return send(403, 'text/html', 'no');
    if (req.url === '/huge') return send(200, 'text/html', `<html><head><title>Huge page for testing limits</title></head><body>${'x'.repeat(3 * 1024 * 1024)}</body></html>`);
    if (req.url === '/robots.txt') return send(200, 'text/plain', 'User-agent: *\nAllow: /\nSitemap: /sitemap.xml\n');
    if (req.url === '/sitemap.xml') return send(200, 'application/xml', '<?xml version="1.0"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>');
    return send(404, 'text/html', 'missing');
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server)));
}

function request(base, method, pathname, body, headers = {}) {
  return new Promise((resolve, reject) => {
    const payload = body === undefined ? null : typeof body === 'string' ? body : JSON.stringify(body);
    const req = http.request(`${base}${pathname}`, {
      method,
      headers: { ...(payload ? { 'Content-Type': typeof body === 'string' ? 'application/x-www-form-urlencoded' : 'application/json', 'Content-Length': Buffer.byteLength(payload) } : {}), ...headers },
    }, (res) => {
      let text = '';
      res.on('data', (chunk) => { text += chunk; });
      res.on('end', () => {
        let json = null;
        try { json = JSON.parse(text); } catch { /* not json */ }
        resolve({ status: res.statusCode, headers: res.headers, text, json });
      });
    });
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

(async () => {
  const check = require('../src/features/check');
  const leads = require('../src/features/leads');
  const pages = require('../src/pages');

  /* ----- request guard (before test mode is switched on) ----- */
  test('guard rejects addresses that are not public websites', () => {
    for (const bad of ['http://127.0.0.1/', 'localhost', 'http://10.0.0.5/admin', 'http://[::1]/', 'ftp://example.com', 'example.com:8080', 'user:pass@example.com', 'intranet', 'http://router.local/', 'file:///etc/passwd', '']) {
      assert.throws(() => check.normaliseInput(bad), (err) => err.friendly === true, `should reject ${bad}`);
    }
    assert.strictEqual(check.normaliseInput('Example.com/Shop?a=1').url.href, 'https://example.com/Shop?a=1');
    assert.strictEqual(check.normaliseInput('example.com').assumedScheme, true);
  });
  test('guard blocks private and reserved addresses', () => {
    for (const address of ['127.0.0.1', '10.1.2.3', '172.16.5.4', '192.168.1.1', '169.254.169.254', '100.64.0.1', '0.0.0.0', '224.0.0.1']) assert.ok(check.isBlockedAddress(address, 4), address);
    for (const address of ['::1', 'fe80::1', 'fd00::1', '::ffff:127.0.0.1', '::ffff:10.0.0.1', '2002:7f00:1::', 'ff02::1']) assert.ok(check.isBlockedAddress(address, 6), address);
    for (const address of ['8.8.8.8', '1.1.1.1', '93.184.216.34']) assert.ok(!check.isBlockedAddress(address, 4), address);
    assert.ok(!check.isBlockedAddress('2606:4700:4700::1111', 6));
  });
  test('lookup refuses a hostname that resolves to this machine', async () => {
    const err = await new Promise((resolve) => check.safeLookup('localhost', {}, (e) => resolve(e)));
    assert.ok(err && err.code === 'EBLOCKED');
  });
  test('lookup passes public addresses through, in both callback shapes', async () => {
    const dns = require('dns');
    const original = dns.lookup;
    dns.lookup = (host, options, cb) => cb(null, [{ address: '2606:2800:220:1:248:1893:25c8:1946', family: 6 }, { address: '93.184.216.34', family: 4 }]);
    try {
      const single = await new Promise((resolve) => check.safeLookup('example.com', {}, (e, address, family) => resolve({ e, address, family })));
      assert.deepStrictEqual(single, { e: null, address: '93.184.216.34', family: 4 });
      const all = await new Promise((resolve) => check.safeLookup('example.com', { all: true }, (e, list) => resolve({ e, list })));
      assert.deepStrictEqual(all, { e: null, list: [{ address: '93.184.216.34', family: 4 }] });
      dns.lookup = (host, options, cb) => cb(null, [{ address: '93.184.216.34', family: 4 }, { address: '10.0.0.7', family: 4 }]);
      const mixed = await new Promise((resolve) => check.safeLookup('rebind.example.com', { all: true }, (e) => resolve(e)));
      assert.strictEqual(mixed.code, 'EBLOCKED');
    } finally {
      dns.lookup = original;
    }
  });

  /* ----- checker against the fixture site ----- */
  const fixture = await fixtureSite();
  const site = `http://localhost:${fixture.address().port}`;
  const status = (result, id) => result.rows.find((r) => r.id === id).status;

  test('a well-built page passes the things it should', async () => {
    check.enableTestMode();
    const result = await check.checkWebsite(`${site}/good`);
    assert.strictEqual(result.ok, true);
    assert.strictEqual(result.total, 12);
    for (const id of ['title', 'description', 'heading', 'mobile', 'images', 'tracking', 'contact', 'share', 'search', 'weight']) assert.strictEqual(status(result, id), 'pass', id);
    assert.strictEqual(status(result, 'https'), 'fail');
    assert.strictEqual(result.rows.find((r) => r.id === 'tracking').value, 'Google Analytics');
    assert.deepStrictEqual(result.alerts, []);
  });
  test('a neglected page fails and raises alerts', async () => {
    const result = await check.checkWebsite(`${site}/bad`);
    assert.strictEqual(status(result, 'title'), 'warn');
    assert.strictEqual(status(result, 'description'), 'fail');
    assert.strictEqual(status(result, 'heading'), 'warn');
    assert.strictEqual(status(result, 'mobile'), 'fail');
    assert.strictEqual(status(result, 'images'), 'fail');
    assert.strictEqual(status(result, 'tracking'), 'fail');
    assert.strictEqual(status(result, 'contact'), 'fail');
    assert.ok(result.alerts.some((text) => /noindex/.test(text)));
    assert.strictEqual(result.note, 'Nothing is counting your visitors. Fix this first.');
    assert.ok(result.rows.filter((r) => r.status !== 'pass').every((r) => r.fix.length > 10));
  });
  test('redirects are followed, loops and non-pages are reported plainly', async () => {
    assert.strictEqual((await check.checkWebsite(`${site}/moved`)).url, `${site}/good`);
    await assert.rejects(check.checkWebsite(`${site}/loop`), (err) => err.code === 'redirect');
    await assert.rejects(check.checkWebsite(`${site}/pdf`), (err) => err.code === 'nothtml');
    await assert.rejects(check.checkWebsite(`${site}/forbidden`), (err) => err.code === 'blocked');
    await assert.rejects(check.checkWebsite(`${site}/missing`), (err) => err.code === 'status');
  });
  test('very large pages are cut off rather than read whole', async () => {
    const result = await check.checkWebsite(`${site}/huge`);
    assert.strictEqual(status(result, 'weight'), 'fail');
    assert.ok(/^20\d\d KB/.test(result.rows.find((r) => r.id === 'weight').value));
  });

  /* ----- enquiries ----- */
  test('enquiry validation', () => {
    assert.strictEqual(leads.validate({ name: 'A', phone: '' }).ok, false);
    assert.ok(leads.validate({ name: 'Asha', phone: '12345' }).errors.phone);
    assert.ok(leads.validate({ name: 'Asha', email: 'nope' }).errors.email);
    assert.strictEqual(leads.validate({ name: 'Asha Verma', phone: '+91 98765 43210' }).ok, true);
    assert.strictEqual(leads.validate({ name: 'Asha Verma', email: 'asha@example.com', need: 'Hacking' }).lead.need, 'Not sure yet');
  });
  test('spam scoring', () => {
    const fresh = leads.issueToken(Date.now() - 20000);
    const lead = (extra) => leads.validate({ name: 'Asha Verma', phone: '9876543210', ...extra }).lead;
    assert.strictEqual(leads.spamCheck(lead({}), { t: fresh }).isSpam, false);
    assert.strictEqual(leads.spamCheck(lead({}), {}).isSpam, false);
    assert.strictEqual(leads.spamCheck(lead({}), { t: fresh, ref_code: 'x' }).isSpam, true);
    assert.strictEqual(leads.spamCheck(lead({}), { t: leads.issueToken() }).isSpam, true);
    assert.strictEqual(leads.spamCheck(lead({ message: 'Ваш сайт http://spam.example www.more.example' }), { t: fresh }).isSpam, true);
    assert.strictEqual(leads.tokenAge('123.abc'), null);
    assert.strictEqual(leads.tokenAge(`${Date.now()}.${'0'.repeat(32)}`), null);
  });

  /* ----- the app itself ----- */
  const app = require('../server');
  const server = await new Promise((resolve) => { const s = app.listen(0, '127.0.0.1', () => resolve(s)); });
  const base = `http://127.0.0.1:${server.address().port}`;

  test('every page in the sitemap renders', async () => {
    for (const p of pages.routes.keys()) {
      const res = await request(base, 'GET', p);
      assert.strictEqual(res.status, 200, p);
      assert.ok(res.text.includes('</html>'), p);
      assert.ok(/<title>[^<]{10,70}<\/title>/.test(res.text), `title length on ${p}`);
      const description = (res.text.match(/<meta name="description" content="([^"]*)"/) || [])[1] || '';
      assert.ok(description.length >= 50 && description.length <= 170, `description length on ${p}: ${description.length}`);
      assert.strictEqual((res.text.match(/<h1[\s>]/g) || []).length, 1, `one h1 on ${p}`);
      assert.ok(!/undefined|\[object Object\]|NaN/.test(res.text.replace(/<script[\s\S]*?<\/script>/g, '')), `stray value on ${p}`);
    }
  });
  test('all five policies are published, linked and indexed', async () => {
    const slugs = ['privacy', 'terms', 'refunds', 'cookies', 'disclaimer'];
    assert.deepStrictEqual(pages.legalSlugs, slugs);
    const home = (await request(base, 'GET', '/')).text;
    const sitemap = (await request(base, 'GET', '/sitemap.xml')).text;
    for (const slug of slugs) {
      const res = await request(base, 'GET', `/${slug}`);
      assert.strictEqual(res.status, 200, slug);
      assert.ok(res.text.includes('Last updated'), `date on ${slug}`);
      assert.ok(res.text.includes('id="contact"'), `contact section on ${slug}`);
      assert.ok(home.includes(`href="/${slug}"`), `footer link to ${slug}`);
      assert.ok(sitemap.includes(`/${slug}</loc>`), `sitemap entry for ${slug}`);
      // Every entry in the page's index points at a section that exists.
      for (const [, id] of res.text.matchAll(/<li><a href="#([^"]+)">/g)) assert.ok(res.text.includes(`id="${id}"`), `${slug} #${id}`);
    }
    const refunds = (await request(base, 'GET', '/refunds')).text;
    assert.ok(refunds.includes('Delivered work is not refundable.'));
    assert.ok(refunds.includes('The advance is not refundable once work has started.'));
    assert.strictEqual((await request(base, 'GET', '/refund-policy')).headers.location, '/refunds');
  });
  test('contact card, security contact and the comparison form', async () => {
    const card = await request(base, 'GET', '/vednity.vcf');
    assert.strictEqual(card.status, 200);
    assert.ok(/^text\/vcard/.test(card.headers['content-type']));
    assert.ok(card.text.startsWith('BEGIN:VCARD\r\n') && card.text.includes('TEL;TYPE=CELL,VOICE:+91'));
    const security = await request(base, 'GET', '/.well-known/security.txt');
    assert.ok(/^Contact: mailto:/m.test(security.text) && /^Expires: \d{4}-/m.test(security.text));
    const check = (await request(base, 'GET', '/check')).text;
    assert.ok(check.includes('name="rival"') && check.includes('data-versus-rows'));
    assert.ok(!(await request(base, 'GET', '/')).text.includes('name="rival"'));
    assert.ok((await request(base, 'GET', '/services')).text.includes('The phone does not ring.'));
    // The sample film is where it belongs, says it is a sample, and streams in ranges.
    for (const p of ['/', '/work', '/services/video-production']) assert.ok((await request(base, 'GET', p)).text.includes('kairi-film.mp4'), p);
    for (const p of ['/', '/work', '/services/websites']) assert.ok(/does not exist|brand we invented/.test((await request(base, 'GET', p)).text), `sample is labelled on ${p}`);
    const film = await request(base, 'GET', '/assets/video/kairi-film.mp4', undefined, { Range: 'bytes=0-99' });
    assert.strictEqual(film.status, 206);
    assert.strictEqual(film.headers['content-type'], 'video/mp4');
  });
  test('nine services in three groups, each with its page and picture', async () => {
    const c = require('../src/content');
    assert.deepStrictEqual(c.groups.flatMap((g) => g.slugs).sort(), c.services.map((s) => s.slug).sort());
    const { exists } = require('../src/server/assets');
    for (const s of c.services) {
      assert.ok(exists(`img/services/${s.slug}.webp`), s.slug);
      const page = (await request(base, 'GET', `/services/${s.slug}`)).text;
      assert.ok(page.includes(`data-set="${s.slug}"`), `${s.slug} has its set`);
      assert.ok(c.needs.includes(s.need_label), `${s.slug} can be ticked on the form`);
    }
    assert.ok(!/Lucknow/.test((await request(base, 'GET', '/')).text.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<li>Office: Lucknow[^<]*<\/li>/, '')), 'Lucknow is only the office address');
  });
  test('every file the pages ask for exists, and carries the stamp', async () => {
    const { exists, version } = require('../src/server/assets');
    const asked = new Set();
    for (const p of [...pages.routes.keys(), '/thanks', '/nope']) for (const [, file, stamp] of (await request(base, 'GET', p)).text.matchAll(/["(]\/assets\/([^"?)]+)\?v=([a-f0-9]+)/g)) { asked.add(file); assert.strictEqual(stamp, version); }
    for (const file of asked) assert.ok(file === 'css/site.css' || exists(file), file);
    const main = await request(base, 'GET', `/assets/js/check.js?v=${version}`);
    assert.ok(main.text.includes(`tools.js?v=${version}`));
    const css = (await request(base, 'GET', '/assets/css/site.css')).text;
    for (const [, file] of css.matchAll(/url\("\.\.\/([^"?]+)/g)) assert.ok(exists(file), file);
  });
  test('security headers, redirects and 404s', async () => {
    const home = await request(base, 'GET', '/');
    assert.ok(/default-src 'self'/.test(home.headers['content-security-policy']));
    assert.strictEqual(home.headers['x-content-type-options'], 'nosniff');
    assert.strictEqual((await request(base, 'GET', '/privacy.html')).status, 301);
    assert.strictEqual((await request(base, 'GET', '/services/')).headers.location, '/services');
    assert.strictEqual((await request(base, 'GET', '/services/nope')).status, 404);
    assert.strictEqual((await request(base, 'GET', '/assets/nope.css')).status, 404);
    assert.strictEqual((await request(base, 'GET', '/api/nope')).status, 404);
    assert.ok((await request(base, 'GET', '/sitemap.xml')).text.includes('/services/seo'));
    assert.ok((await request(base, 'GET', '/robots.txt')).text.includes('Sitemap:'));
  });
  test('check API answers and refuses unsafe addresses', async () => {
    const good = await request(base, 'POST', '/api/check', { url: `${site}/good` });
    assert.strictEqual(good.status, 200);
    assert.strictEqual(good.json.total, 12);
    const empty = await request(base, 'POST', '/api/check', { url: '' });
    assert.strictEqual(empty.status, 422);
    assert.ok(empty.json.message.length > 10);
  });
  test('enquiry API saves real leads and files spam separately', async () => {
    const token = (await request(base, 'GET', '/api/form-token')).json.token;
    const tooFast = await request(base, 'POST', '/api/lead', { name: 'Speedy Bot', phone: '9876543210', t: token });
    assert.strictEqual(tooFast.status, 200);
    const invalid = await request(base, 'POST', '/api/lead', { name: 'Asha' });
    assert.strictEqual(invalid.status, 422);
    assert.ok(invalid.json.errors.phone);
    const ok = await request(base, 'POST', '/api/lead', { name: 'Asha Verma', phone: '98765 43210', need: 'SEO', message: 'Clinic in Aliganj', t: leads.issueToken(Date.now() - 30000), checked_site: 'https://example.com/', checked_score: '7 of 12' });
    assert.strictEqual(ok.status, 200);
    assert.ok(ok.json.whatsapp.startsWith('https://wa.me/919569999205?text='));
    const form = await request(base, 'POST', '/contact', 'name=Ravi+Kumar&phone=9123456780&need=Website&need=Web+app');
    assert.strictEqual(form.status, 303);
    assert.strictEqual(form.headers.location, '/thanks');
    const formBad = await request(base, 'POST', '/contact', 'name=R');
    assert.strictEqual(formBad.status, 422);
    assert.ok(formBad.text.includes('role="alert"'));
    await new Promise((resolve) => setTimeout(resolve, 100));
    const saved = fs.readFileSync(path.join(dataDir, 'leads.jsonl'), 'utf8').trim().split('\n').map((line) => JSON.parse(line));
    assert.strictEqual(saved.length, 2);
    assert.strictEqual(saved[0].name, 'Asha Verma');
    assert.strictEqual(saved[0].checkedScore, '7 of 12');
    assert.strictEqual(saved[1].need, 'Website, Web app');
    assert.ok(!('ip' in saved[0]));
    const spam = fs.readFileSync(path.join(dataDir, 'spam.jsonl'), 'utf8').trim().split('\n');
    assert.strictEqual(spam.length, 1);
  });
  test('enquiries are rate limited per sender', async () => {
    let limited = false;
    for (let i = 0; i < 6; i += 1) {
      const res = await request(base, 'POST', '/api/lead', { name: 'Asha Verma', phone: '9876543210' });
      if (res.status === 429) limited = true;
    }
    assert.ok(limited);
  });

  /* ----- the admin ----- */
  const store = require('../src/features/store');
  const jar = {};
  const keep = (res) => { for (const line of res.headers['set-cookie'] || []) { const [pair] = line.split(';'); const at = pair.indexOf('='); jar[pair.slice(0, at)] = pair.slice(at + 1); } return res; };
  const cookie = () => Object.entries(jar).map(([k, v]) => `${k}=${v}`).join('; ');
  const same = { Origin: base };
  const form = (fields) => new URLSearchParams(fields).toString();
  const see = (address) => request(base, 'GET', address, undefined, { Cookie: cookie() });
  let csrf = '';
  const send = (address, fields = {}, headers = {}) => request(base, 'POST', address, form({ csrf, ...fields }), { ...same, Cookie: cookie(), ...headers });
  const PASS = 'mango lamp river 42';
  const DOT = 'data:image/png;base64,' + (() => { const b = Buffer.alloc(64); b.writeUInt32BE(0x89504e47, 0); b.writeUInt32BE(0x0d0a1a0a, 4); b.writeUInt32BE(0x49484452, 12); b.writeUInt32BE(1200, 16); b.writeUInt32BE(750, 20); return b.toString('base64'); })();
  const inbox = () => store.readLines('leads.jsonl');

  test('the admin shows nothing to a stranger', async () => {
    const id = inbox()[0].id;
    for (const address of ['/admin', '/admin/enquiries.csv', `/admin/enquiries/${id}`, '/admin/work', '/admin/work/new', '/admin/site', '/admin/account']) {
      const res = await request(base, 'GET', address);
      assert.strictEqual(res.status, 303, address);
      assert.ok(res.headers.location.startsWith('/admin/login'), address);
      assert.ok(!res.text.includes('Asha'), address);
      assert.ok(/no-store/.test(res.headers['cache-control']) && /noindex/.test(res.headers['x-robots-tag']), address);
    }
    for (const address of [`/admin/enquiries/${id}`, `/admin/enquiries/${id}/erase`, '/admin/spam/erase', '/admin/work', '/admin/site/contact', '/admin/site/mail', '/admin/site/mail/test', '/admin/account/password']) {
      const res = await request(base, 'POST', address, form({ stage: 'won' }), same);
      assert.strictEqual(res.headers.location, '/admin/login', address);
    }
    assert.strictEqual(inbox().length >= 2, true);
    assert.ok(!(await request(base, 'GET', '/robots.txt')).text.includes('admin'));
    assert.ok(!(await request(base, 'GET', '/sitemap.xml')).text.includes('admin'));
  });
  test('the first password needs the setup key, and the key works once', async () => {
    const setup = (fields, headers = same) => request(base, 'POST', '/admin/setup', form(fields), headers);
    assert.strictEqual((await setup({ key: 'a-one-time-key-for-tests', password: PASS, again: PASS }, {})).status, 403, 'no origin');
    assert.strictEqual((await setup({ key: 'a-one-time-key-for-tests', password: PASS, again: PASS }, { Origin: 'https://elsewhere.example' })).status, 403, 'other origin');
    assert.strictEqual((await setup({ key: 'wrong', password: PASS, again: PASS })).status, 422);
    assert.strictEqual((await setup({ key: 'a-one-time-key-for-tests', password: 'vednity2026', again: 'vednity2026' })).status, 422, 'easy to guess');
    assert.strictEqual((await setup({ key: 'a-one-time-key-for-tests', password: PASS, again: `${PASS}!` })).status, 422, 'not the same twice');
    const ok = keep(await setup({ key: 'a-one-time-key-for-tests', password: PASS, again: PASS }));
    assert.strictEqual(ok.headers.location, '/admin');
    assert.ok((ok.headers['set-cookie'] || []).every((line) => /HttpOnly/.test(line) && /SameSite=Lax/.test(line)));
    assert.strictEqual((await setup({ key: 'a-one-time-key-for-tests', password: 'another long one 77', again: 'another long one 77' })).status, 410, 'used key');
    const kept = fs.readFileSync(path.join(dataDir, 'admin.json'), 'utf8');
    assert.ok(!kept.includes(PASS) && !kept.includes(jar.vednity), 'only hashes are kept');
    csrf = /name="csrf" value="([^"]+)"/.exec((await see('/admin/account')).text)[1];
  });
  test('enquiries can be read, moved, noted, exported and erased', async () => {
    const [first, second] = inbox();
    const list = (await see('/admin')).text;
    assert.ok(list.includes('Asha Verma') && list.includes('Ravi Kumar'));
    assert.ok((await see('/admin?q=98765')).text.includes('Asha Verma') && !(await see('/admin?q=98765')).text.includes('Ravi Kumar'));
    assert.ok((await see(`/admin/enquiries/${first.id}`)).text.includes('https://wa.me/919876543210?text='));
    assert.strictEqual((await request(base, 'POST', `/admin/enquiries/${first.id}`, form({ stage: 'won', csrf: 'x' }), { ...same, Cookie: cookie() })).status, 403, 'form key');
    await send(`/admin/enquiries/${first.id}`, { stage: 'won', note: '<script>alert(1)</script>' });
    const page = (await see(`/admin/enquiries/${first.id}`)).text;
    assert.ok(page.includes('&lt;script&gt;alert(1)') && !page.includes('<script>alert(1)'));
    assert.ok(!(await see('/admin')).text.includes('Asha Verma'), 'won ones leave the open list');
    await send(`/admin/enquiries/${second.id}`, { note: '=HYPERLINK("http://x")' });
    const csv = await see('/admin/enquiries.csv');
    assert.ok(csv.text.includes(`"'=HYPERLINK(""http://x"")"`) && csv.text.includes('"98765 43210"'));
    const [spam] = store.readLines('spam.jsonl');
    await send(`/admin/enquiries/${spam.id}/restore`);
    assert.ok(inbox().some((l) => l.id === spam.id));
    await send(`/admin/enquiries/${spam.id}/erase`);
    assert.ok(!inbox().some((l) => l.id === spam.id) && inbox().some((l) => l.id === first.id));
  });
  test('changed details reach every page, and mistakes are not saved', async () => {
    const good = { phone: '99999 88888', whatsapp: '+44 20 7946 0958', email: 'hi@example.com', opens: '10:00', closes: '18:30', instagram: 'instagram.com/vednity' };
    const body = `${form({ csrf, ...good })}&days=Monday&days=Tuesday&days=Friday`;
    const post = (text) => request(base, 'POST', '/admin/site/contact', text, { ...same, Cookie: cookie() });
    const bad = await post(body.replace('instagram.com', 'evil.example'));
    assert.strictEqual(bad.status, 422);
    assert.ok((await request(base, 'GET', '/contact')).text.includes('+91 95699 99205'));
    assert.strictEqual((await post(body)).headers.location, '/admin/site?done=saved');
    const contact = (await request(base, 'GET', '/contact')).text;
    for (const piece of ['+91 99999 88888', 'wa.me/442079460958', 'hi@example.com', 'Monday, Tuesday and Friday, 10 am to 6:30 pm IST', 'https://instagram.com/vednity']) assert.ok(contact.includes(piece), piece);
    assert.ok((await request(base, 'GET', '/vednity.vcf')).text.includes('+919999988888'));
    await send('/admin/site/counting', { ga4: 'G-ABC1234567' });
    const home = await request(base, 'GET', '/');
    assert.ok(home.text.includes('data-ga4="G-ABC1234567"') && home.headers['content-security-policy'].includes('googletagmanager'));
    await send('/admin/site/mail', { kind: 'gmail', mail_user: 'me@example.com', mail_pass: 'abcd efgh ijkl mnop', mail_to: '' });
    const { settings } = require('../src/config');
    assert.strictEqual(settings.smtp.host, 'smtp.gmail.com');
    assert.strictEqual(settings.smtp.pass, 'abcdefghijklmnop');
    assert.ok(!(await see('/admin/site')).text.includes('abcdefghijklmnop'), 'the mailbox password never comes back');
    await send('/admin/site/mail', { remove: '1' });
    assert.strictEqual(settings.smtp.pass, '');
  });
  test('client projects lead the Work page once they are published', async () => {
    const project = { client: 'Client One', title: 'A launch film', services: 'video-production', url: 'youtu.be/abc' };
    const fake = `data:image/png;base64,${Buffer.from('<svg onload=alert(1)>'.repeat(5)).toString('base64')}`;
    assert.strictEqual((await send('/admin/work', { ...project, published: 1, agreed: 1, image_data: fake })).status, 422, 'not a picture');
    assert.strictEqual((await send('/admin/work', { ...project, published: 1, image_data: DOT })).status, 422, 'client has not agreed');
    assert.strictEqual((await send('/admin/work', { ...project, url: 'javascript:alert(1)', image_data: DOT })).status, 422, 'not a link');
    assert.ok(!fs.existsSync(path.join(dataDir, 'media')) || !fs.readdirSync(path.join(dataDir, 'media')).length, 'refused pictures are not kept');
    await send('/admin/work', { ...project, image_data: DOT });
    assert.ok(!(await request(base, 'GET', '/work')).text.includes('Client One'), 'hidden');
    const [saved] = store.readJson('projects.json', []);
    await send(`/admin/work/${saved.id}`, { ...project, published: 1, agreed: 1 });
    const work = (await request(base, 'GET', '/work')).text;
    assert.ok(work.includes('Client One') && work.includes('Watch on YouTube') && work.includes('Kairi Pop is a sample'));
    assert.strictEqual((work.match(/<h1/g) || []).length, 1);
    const picture = await request(base, 'GET', /\/media\/[a-f0-9]{20}\.png/.exec(work)[0]);
    assert.strictEqual(picture.headers['content-type'], 'image/png');
    for (const address of ['/media/../admin.json', '/media/%2e%2e%2fadmin.json', '/media/admin.json']) assert.strictEqual((await request(base, 'GET', address)).status, 404, address);
    await send(`/admin/work/${saved.id}/erase`);
    assert.ok(!(await request(base, 'GET', '/work')).text.includes('Client One'));
  });
  test('wrong passwords are slowed down, and the owner can still get in', async () => {
    const guess = (password, headers = {}, email = ' owner@Example.com ') => request(base, 'POST', '/admin/login', form({ email, password, next: 'https://evil.example/admin' }), { ...same, ...headers });
    for (let i = 0; i < 5; i += 1) assert.strictEqual((await guess(`guess number ${i}`)).status, i < 4 ? 401 : 429);
    assert.strictEqual((await guess(PASS)).status, 429, 'locked, even with the right password');
    await send('/admin/logout');
    assert.strictEqual((await see('/admin/work')).status, 303, 'signed out');
    const mine = { Cookie: `vednity-device=${jar['vednity-device']}` };
    const stranger = await guess(PASS, mine, 'someone@example.com');
    assert.strictEqual(stranger.status, 401, 'right password, wrong email');
    assert.ok(!/owner@example/i.test(stranger.text), 'the right email is not given away');
    const back = keep(await guess(PASS, { Cookie: `vednity-device=${jar['vednity-device']}` }));
    assert.strictEqual(back.headers.location, '/admin', 'known device gets in and is not sent elsewhere');
    csrf = /name="csrf" value="([^"]+)"/.exec((await see('/admin/account')).text)[1];
    assert.strictEqual((await send('/admin/account/email', { email: 'new@example.com', now: 'nope' })).status, 422);
    assert.strictEqual((await send('/admin/account/email', { email: 'new@example.com', now: PASS })).headers.location, '/admin/account?done=email');
    assert.ok((await see('/admin/account')).text.includes('new@example.com'));
    assert.strictEqual((await send('/admin/account/password', { old: 'nope', password: 'a new long one 88', again: 'a new long one 88' })).status, 422);
    assert.strictEqual((await send('/admin/account/password', { old: PASS, password: 'a new long one 88', again: 'a new long one 88' })).headers.location, '/admin/account?done=password');
  });

  test('emails, client accounts, messages, offers and forgotten passwords', async () => {
    const sent = [];
    const post = require('net').createServer((socket) => {
      let inside = false; let text = ''; let to = [];
      socket.write('220 test\r\n');
      socket.on('data', (chunk) => {
        text += chunk;
        for (;;) {
          if (inside) {
            const end = text.indexOf('\r\n.\r\n'); if (end < 0) return;
            sent.push({ to, text: text.slice(0, end).replace(/=\r\n/g, '') }); text = text.slice(end + 5); inside = false; to = []; socket.write('250 ok\r\n');
          } else {
            const end = text.indexOf('\r\n'); if (end < 0) return;
            const line = text.slice(0, end); text = text.slice(end + 2);
            if (/^EHLO/i.test(line)) socket.write('250-test\r\n250 AUTH PLAIN\r\n');
            else if (/^AUTH/i.test(line)) socket.write('235 ok\r\n');
            else if (/^RCPT/i.test(line)) { to.push(/<([^>]+)>/.exec(line)[1]); socket.write('250 ok\r\n'); } else if (/^DATA/i.test(line)) { inside = true; socket.write('354 go\r\n'); } else if (/^QUIT/i.test(line)) socket.end('221 bye\r\n'); else socket.write('250 ok\r\n');
          }
        }
      });
      socket.on('error', () => {});
    });
    await new Promise((resolve) => post.listen(0, '127.0.0.1', resolve));
    const { settings } = require('../src/config');
    require('../src/features/details').refresh();
    Object.assign(settings.smtp, { host: '127.0.0.1', port: post.address().port, secure: false, user: 'box@example.com', pass: 'x', from: 'box@example.com', to: 'owner@example.com' });
    const take = () => sent.splice(0);

    await leads.submit({ name: 'Meera Iyer', email: 'meera@example.org', need: 'SEO', message: 'Two clinics', t: leads.issueToken(Date.now() - 30000) });
    let [mail, more] = take();
    assert.ok(mail && !more, 'one copy');
    assert.deepStrictEqual(mail.to, ['owner@example.com']);
    assert.ok(/Subject: New enquiry: Meera Iyer/.test(mail.text) && /Reply-To: meera@example.org/.test(mail.text) && /Two clinics/.test(mail.text) && /\/admin\/enquiries\/[a-f0-9]{10}/.test(mail.text));

    fs.rmSync(path.join(dataDir, 'admin-attempts.json'), { force: true });
    const login = (password, known = false) => request(base, 'POST', '/admin/login', form({ email: 'new@example.com', password }), { ...same, 'User-Agent': 'Mozilla/5.0 (Linux; Android 15) Chrome/140.0 Mobile Safari/537.36', ...(known ? { Cookie: `vednity-device=${jar['vednity-device']}` } : {}) });
    fs.rmSync(path.join(dataDir, 'activity.jsonl'), { force: true });
    keep(await login('a new long one 88', true));
    [mail, more] = take();
    assert.ok(mail && !more && mail.to[0] === 'new@example.com' && /New sign-in/.test(mail.text) && /Chrome on Android/.test(mail.text) && /India time/.test(mail.text));
    const away = await request(base, 'POST', '/admin/login', form({ email: 'new@example.com', password: 'a new long one 88' }), { ...same, Accept: 'application/json' });
    assert.ok(away.json.card && !away.headers['set-cookie'].some((line) => /^vednity=/.test(line)), 'the owner needs a code on a new device');
    [mail] = take(); const pass = /^vednity-code=[^;]+/.exec(away.headers['set-cookie'].find((line) => /^vednity-code=/.test(line)))[0];
    const letIn = await request(base, 'POST', '/admin/code', form({ code: /Subject: (\d{6}) is/.exec(mail.text)[1] }), { ...same, Accept: 'application/json', Cookie: pass });
    assert.ok(mail.to[0] === 'new@example.com' && letIn.json.ok && letIn.headers['set-cookie'].some((line) => /^vednity=/.test(line)), JSON.stringify(letIn.json)); take();
    for (let i = 0; i < 7; i += 1) await login(`guess ${i}`);
    const alarms = take();
    assert.strictEqual(alarms.length, 1, 'one email for the whole attack');
    assert.ok(/They did not get in/.test(alarms[0].text));
    csrf = /name="csrf" value="([^"]+)"/.exec((await see('/admin/account')).text)[1];
    await send('/admin/account/email', { email: 'third@example.com', now: 'a new long one 88' });
    assert.deepStrictEqual(take().map((m) => m.to[0]).sort(), ['new@example.com', 'third@example.com']);
    const page = (await see('/admin/account')).text;
    for (const piece of ['Signed in', 'Blocked after 5 wrong tries', 'Wrong email or password', 'Sign-in email changed']) assert.ok(page.includes(piece), piece);

    /* ----- clients: their own accounts, on the same stand-in mail server ----- */
    const people = require('../src/features/people');
    const offers = require('../src/features/offers');
    const plain = (m) => m.text.split(/Content-Type: text\/html/)[0].replace(/=3D/g, '=').replace(/=\r?\n/g, '');
    const client = () => {
      const box = {}; let key = '';
      const cookies = () => Object.entries(box).map(([k, v]) => `${k}=${v}`).join('; ');
      const hold = (res) => { for (const line of res.headers['set-cookie'] || []) { const [pair] = line.split(';'); const at = pair.indexOf('='); box[pair.slice(0, at)] = pair.slice(at + 1); } return res; };
      const open = (address) => request(base, 'GET', address, undefined, { Cookie: cookies() });
      return {
        box, open,
        post: async (address, fields = {}) => { if (!key && !/login|join|reset|code/.test(address)) key = (/name="csrf" value="([^"]+)"/.exec((await open('/account/details')).text) || [])[1] || ''; return hold(await request(base, 'POST', address, form({ csrf: key, ...fields }), { ...same, Cookie: cookies() })); },
        ask: async (address, fields) => { if (/login|code/.test(address)) key = ''; return hold(await request(base, 'POST', address, form(fields), { ...same, Cookie: cookies(), Accept: 'application/json' })); },
      };
    };
    const old = () => leads.issueToken(Date.now() - 30000);
    // An enquiry sent earlier from the same address, by someone we cannot yet be sure about.
    await leads.submit({ name: 'Asha Verma', email: 'asha@example.org', need: 'SEO', message: 'An older question', t: old() }); take();
    const asha = client();
    assert.strictEqual((await asha.open('/account')).headers.location, '/account/login');
    assert.ok((await asha.ask('/account/join', { name: 'A', email: 'nope', password: 'short', t: old() })).json.errors.email);
    assert.ok(/easy to guess/.test((await asha.ask('/account/join', { name: 'Asha Verma', email: 'asha@example.org', password: 'asha12345!', t: old() })).json.errors.password));
    const wish = { name: 'asha verma', email: 'Asha@Example.org', phone: '98765 11111', password: 'blue kite 9 roofs', offers: 1, stay: 1 };
    assert.ok((await asha.ask('/account/join', { ...wish, t: old() })).json.errors.agree, 'nobody joins without agreeing to the terms');
    assert.strictEqual(take().length, 0);
    const codeIn = (list, to) => /Subject: (\d{6}) is your Vednity code/.exec(list.find((m) => m.to[0] === to).text)[1];
    const wrongCode = (right) => String((Number(right) + 1) % 1000000).padStart(6, '0');
    const asked = await asha.ask('/account/join', { ...wish, agree: 1, t: old() });
    assert.ok(asked.json.ok && asked.json.at === '/account/code' && asked.json.card.includes('one-time-code') && asked.json.card.includes('asha@example.org'), JSON.stringify(asked.json));
    assert.strictEqual(people.all().length, 0, 'there is no account before the code comes back');
    assert.strictEqual((await asha.open('/account')).status, 303);
    let box = take();
    assert.deepStrictEqual(box.map((m) => m.to[0]), ['asha@example.org'], 'the owner hears nothing yet');
    const digits = codeIn(box, 'asha@example.org');
    for (const file of fs.readdirSync(path.join(dataDir, 'codes'))) assert.ok(!fs.readFileSync(path.join(dataDir, 'codes', file), 'utf8').includes(digits) && !fs.readFileSync(path.join(dataDir, 'codes', file), 'utf8').includes('blue kite'), 'neither the code nor the password is kept');
    assert.ok((await asha.open('/account/code')).text.includes('asha@example.org'), 'the page can be opened again');
    assert.strictEqual((await client().ask('/account/code', { code: digits })).status, 410, 'the code is worth nothing in another browser');
    assert.strictEqual((await request(base, 'POST', '/admin/code', form({ code: digits }), { ...same, Cookie: `vednity-code=${asha.box['vednity-client-code']}`, Accept: 'application/json' })).status, 410, 'nor at the admin');
    assert.ok(/4 tries left/.test((await asha.ask('/account/code', { code: wrongCode(digits) })).json.errors.code));
    assert.strictEqual((await asha.ask('/account/code/again', {})).status, 422, 'not again within seconds');
    const joined = await asha.ask('/account/code', { code: `${digits.slice(0, 3)} ${digits.slice(3)}` });
    assert.ok(joined.json.ok && joined.json.next === '/account' && /Welcome, Asha/.test(joined.json.hello.title), JSON.stringify(joined.json));
    box = take();
    const welcome = box.find((m) => m.to[0] === 'asha@example.org');
    assert.ok(/Subject: Welcome to Vednity, Asha/.test(welcome.text) && /text\/html/.test(welcome.text));
    assert.ok(box.some((m) => m.to[0] === 'owner@example.com' && /New account: Asha Verma/.test(m.text)), 'the owner hears about it');
    const [made] = people.all();
    assert.ok(made.verified && made.offers && made.offersAt && made.agreed.terms && Date.now() - Date.parse(made.agreed.at) < 60000, 'when and to what they agreed is kept');
    assert.ok(!fs.readdirSync(path.join(dataDir, 'people')).some((name) => fs.readFileSync(path.join(dataDir, 'people', name), 'utf8').includes('blue kite')), 'only a hash is kept');
    assert.ok(/already an account/.test((await client().ask('/account/join', { ...wish, password: 'another good one 5', agree: 1, t: old() })).json.errors.email));
    assert.ok((await asha.open('/account')).text.includes('An older question'), 'a proven address brings its older enquiries');

    // Five wrong codes and it is over.
    const clumsy = client(); await clumsy.ask('/account/join', { ...wish, email: 'clumsy@example.org', agree: 1, t: old() }); const real = codeIn(take(), 'clumsy@example.org');
    for (let i = 0; i < 4; i += 1) assert.strictEqual((await clumsy.ask('/account/code', { code: wrongCode(real) })).status, 422);
    assert.strictEqual((await clumsy.ask('/account/code', { code: wrongCode(real) })).status, 410);
    assert.strictEqual((await clumsy.ask('/account/code', { code: real })).status, 410, 'even the right one is too late');
    // Without JavaScript the same steps are pages.
    const thief = client();
    const step = await thief.post('/account/join', { name: 'Tara Rao', email: 'tara@example.org', password: 'seven green doors', agree: 1, t: old() });
    assert.strictEqual(step.headers.location, '/account/code');
    assert.strictEqual((await thief.post('/account/code', { code: codeIn(take(), 'tara@example.org') })).headers.location, '/account'); take();
    assert.ok(!(await thief.open('/account')).text.includes('An older question'));

    /* A sign-in that looks unusual needs a code, a familiar one does not. */
    const login2 = (who, password = 'blue kite 9 roofs', more = {}) => who.ask('/account/login', { email: 'asha@example.org', password, ...more });
    await asha.post('/account/logout');
    assert.ok((await login2(asha)).json.hello, 'this device is known'); assert.strictEqual(take().length, 0);
    const laptop = client(); const unusual = await login2(laptop);
    assert.ok(unusual.json.card && !unusual.headers['set-cookie'].some((line) => /^vednity-client=/.test(line)), 'the right password alone does not open a new device');
    const check = take(); assert.ok(/someone typed your password on/.test(plain(check[0])));
    assert.ok((await laptop.ask('/account/code', { code: codeIn(check, 'asha@example.org') })).json.ok); assert.strictEqual(take().length, 0);
    for (let i = 0; i < 3; i += 1) await login2(client(), `wrong ${i}`);
    assert.ok((await login2(asha)).json.card, 'after wrong tries even a known device is asked'); take();
    const devices = (await laptop.open('/account/details')).text; const other = /name="device" value="([a-f0-9]{16})"/.exec(devices);
    if (other) await laptop.post('/account/devices', { device: other[1] });
    fs.rmSync(path.join(dataDir, 'people-attempts.json'), { force: true });
    // An account from before there were codes proves its address once.
    const olds = people.all().find((x) => x.email === 'tara@example.org'); store.writeJson(`people/${olds.id}.json`, { ...olds, verified: false });
    await thief.post('/account/logout'); const prove = await thief.ask('/account/login', { email: 'tara@example.org', password: 'seven green doors', stay: 1 });
    assert.ok(prove.json.card); assert.ok((await thief.ask('/account/code', { code: codeIn(take(), 'tara@example.org') })).json.ok && people.get(olds.id).verified); take();
    fs.rmSync(path.join(dataDir, 'codes-sent.json'), { force: true });
    await asha.ask('/account/login', { email: 'asha@example.org', password: 'blue kite 9 roofs', stay: 1 }); await asha.ask('/account/code', { code: codeIn(take(), 'asha@example.org') }); take();

    await asha.post('/account/new', { need: 'Website', message: 'A shop for handmade lamps' });
    const mine = leads.list().find((l) => l.message === 'A shop for handmade lamps');
    assert.strictEqual(mine.phone, '+91 98765 11111');
    assert.ok(!(await thief.open('/account')).text.includes('lamps'));
    assert.strictEqual((await thief.open(`/account/requests/${mine.id}`)).headers.location, '/account', 'nobody opens another person\'s request');
    await thief.post(`/account/requests/${mine.id}`, { message: 'let me in' });
    assert.strictEqual(leads.thread(mine.id).length, 0);
    for (const address of ['/admin', '/admin/clients']) assert.strictEqual((await asha.open(address)).status, 303, 'a client is not the owner');
    take();
    await asha.post(`/account/requests/${mine.id}`, { message: 'Photos too?' });
    assert.ok(take().some((m) => m.to[0] === 'owner@example.com' && /Photos too\?/.test(m.text)));
    /* A price: written by the owner, agreed to by the client, once. */
    await send(`/admin/enquiries/${mine.id}/price`, { amount: 'cheap', covers: 'Everything' });
    assert.ok(!leads.find(mine.id).quote, 'an amount has a number in it');
    await send(`/admin/enquiries/${mine.id}/price`, { amount: '₹40,000', covers: 'A shop with 20 products' });
    const first = leads.find(mine.id).quote.at;
    await new Promise((resolve) => setTimeout(resolve, 5));
    await send(`/admin/enquiries/${mine.id}/price`, { amount: '₹55,000', covers: 'A shop with 40 products' });
    assert.strictEqual(take().filter((m) => m.to[0] === 'asha@example.org').length, 2);
    assert.ok((await asha.open('/account')).text.includes('₹55,000'));
    await asha.post(`/account/requests/${mine.id}/agree`, { at: first });
    assert.ok(!leads.find(mine.id).quote.agreed, 'nobody agrees to a price that has changed');
    await thief.post(`/account/requests/${mine.id}/agree`, { at: leads.find(mine.id).quote.at });
    assert.ok(!leads.find(mine.id).quote.agreed, 'or to somebody else\'s');
    await asha.post(`/account/requests/${mine.id}/agree`, { at: leads.find(mine.id).quote.at });
    assert.ok(leads.find(mine.id).quote.agreed && leads.find(mine.id).stage === 'won');
    assert.ok(take().some((m) => m.to[0] === 'owner@example.com' && /said yes/.test(plain(m))));
    leads.mark(mine.id, { stage: 'talking' });
    await send(`/admin/enquiries/${mine.id}`, { note: 'SECRET NOTE' });
    await send(`/admin/enquiries/${mine.id}/say`, { message: 'Yes, in <January>' });
    assert.ok(take().some((m) => m.to[0] === 'asha@example.org' && /Vednity answered you/.test(m.text)));
    const seen = (await asha.open(`/account/requests/${mine.id}`)).text;
    assert.ok(seen.includes('Yes, in &lt;January&gt;') && seen.includes('Talking') && !seen.includes('SECRET NOTE'), 'the owner\'s note stays private');

    /* Offers go once, only to people who asked and confirmed, and stop when asked. */
    await send('/admin/offers', { subject: 'Ten off', title: 'Ten off this week', text: 'Order this week and we take ten percent off.', url: 'vednity.in/contact' });
    const [draft] = offers.all(); take();
    assert.strictEqual((await see(`/admin/offers/${draft.id}/view`)).headers['content-security-policy'].includes('unsafe-inline'), true);
    await send(`/admin/offers/${draft.id}/send`);
    for (let i = 0; i < 40 && offers.get(draft.id).state !== 'sent'; i += 1) await new Promise((resolve) => setTimeout(resolve, 50));
    offers.resume(); await send(`/admin/offers/${draft.id}/send`);
    const out = take();
    assert.deepStrictEqual(out.map((m) => m.to[0]), ['asha@example.org'], 'Tara did not ask for offers');
    assert.ok(/List-Unsubscribe-Post: List-Unsubscribe=One-Click/.test(out[0].text));
    const stop = /Stop them: https:\/\/vednity\.in(\/account\/stop\?p=[a-f0-9]+&k=[\w-]+)/.exec(plain(out[0]))[1];
    assert.strictEqual((await request(base, 'POST', stop.replace(/k=./, 'k=~'), 'x=1')).status, 400, 'a made-up link does nothing');
    assert.strictEqual((await request(base, 'POST', stop, 'List-Unsubscribe=One-Click')).status, 200, 'mail programs can press it');
    assert.strictEqual(people.wantOffers().length, 0);

    /* Forgotten passwords: the same answer for everyone, a link that works once. */
    const unknown = await request(base, 'POST', '/account/forgot', form({ email: 'nobody@example.org' }), same);
    const known = await request(base, 'POST', '/account/forgot', form({ email: 'asha@example.org' }), same);
    assert.strictEqual(unknown.text, known.text);
    await new Promise((resolve) => setTimeout(resolve, 150));
    const code = /#key=([a-f0-9]{12}\.[\w-]+)/.exec(plain(take().find((m) => m.to[0] === 'asha@example.org')))[1];
    const elsewhere = client();
    assert.ok((await elsewhere.ask('/account/reset', { key: code, password: 'three red boats', again: 'three red boats' })).json.ok);
    assert.strictEqual((await client().ask('/account/reset', { key: code, password: 'four red boats', again: 'four red boats' })).status, 422, 'once');
    assert.strictEqual((await asha.open('/account')).status, 303, 'other devices are signed out');
    const visitor = elsewhere; await visitor.post('/account/logout');
    assert.strictEqual((await visitor.ask('/account/login', { email: 'asha@example.org', password: 'blue kite 9 roofs' })).status, 401);
    const short = await visitor.ask('/account/login', { email: 'asha@example.org', password: 'three red boats', next: 'https://evil.example' });
    assert.ok(short.json.ok && short.json.next === '/account' && short.headers['set-cookie'].some((line) => /^vednity-client=/.test(line) && !/Max-Age/.test(line)), 'without "keep me signed in" the cookie ends with the browser');
    for (let i = 0; i < 5; i += 1) await client().ask('/account/login', { email: 'asha@example.org', password: `no ${i}` });
    const held = await client().ask('/account/login', { email: 'tara@example.org', password: 'seven green doors' });
    assert.ok(held.status === 429 && held.json.wait > 0);

    /* The owner's side, and leaving. */
    const { id } = people.all().find((x) => x.email === 'asha@example.org');
    assert.ok((await see('/admin/clients')).text.includes('Asha Verma') && (await see(`/admin/clients/${id}`)).text.includes('A shop for handmade lamps'));
    assert.ok(/account\/reset#key=/.test((await send(`/admin/clients/${id}/link`)).text));
    await send(`/admin/clients/${id}/block`);
    assert.strictEqual((await visitor.open('/account')).status, 303, 'closed by the owner');
    await send(`/admin/clients/${id}/open`);
    assert.strictEqual((await thief.post('/account/erase', { gone: 'wrong one' })).status, 422);
    fs.rmSync(path.join(dataDir, 'people-attempts.json'), { force: true });
    assert.strictEqual((await thief.post('/account/erase', { gone: 'seven green doors' })).headers.location, '/');
    assert.ok(!people.all().some((x) => x.email === 'tara@example.org'));

    /* The owner's own link for a forgotten password. */
    take();
    await request(base, 'POST', '/admin/forgot', form({ email: 'asha@example.org' }), same);
    await request(base, 'POST', '/admin/forgot', form({ email: 'third@example.com' }), same);
    await new Promise((resolve) => setTimeout(resolve, 150));
    const mailed = take().filter((m) => /Choose a new Vednity password/.test(m.text));
    assert.deepStrictEqual(mailed.map((m) => m.to[0]), ['third@example.com'], 'only the owner gets one');
    const ownerCode = /admin\/reset#key=([\w-]+)/.exec(plain(mailed[0]))[1];
    assert.strictEqual((await request(base, 'POST', '/admin/reset', form({ key: ownerCode, password: 'nine tall ships', again: 'nine tall ships' }), { ...same, Accept: 'application/json' })).json.ok, true);
    assert.strictEqual((await see('/admin')).status, 303, 'the old session is gone');

    // A dead mail server must not lose an enquiry or an answer.
    await new Promise((resolve) => post.close(resolve));
    assert.strictEqual((await leads.submit({ name: 'Late Person', phone: '9876543210', t: leads.issueToken(Date.now() - 30000) })).ok, true);
    assert.ok(inbox().some((l) => l.name === 'Late Person'));
  });

  test('Google: a new account, an old one joined, and nothing for a forged answer', async () => {
    const google = require('../src/features/google'); const people = require('../src/features/people'); const details = require('../src/features/details'); const { settings } = require('../src/config');
    const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 }); const stranger = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 }).privateKey;
    const plain = google.fetch; let listed = false; let looks = 0;
    google.fetch = async (url) => {
      if (url.includes('/certs')) return { ok: true, headers: new Headers({ 'cache-control': 'max-age=600' }), json: async () => ({ keys: [{ ...publicKey.export({ format: 'jwk' }), kid: 'k1', alg: 'RS256' }] }) };
      looks += 1; return { status: 302, headers: new Headers({ location: listed ? 'https://accounts.google.com/v3/signin/identifier?flow=1' : 'https://accounts.google.com/signin/oauth/error?authError=x' }) };
    };
    assert.ok(!(await request(base, 'GET', '/account/login')).text.includes('Continue with Google') && looks === 1, 'no button while Google does not know our address');
    assert.strictEqual((await request(base, 'GET', '/account/google')).headers.location, '/account/login');
    listed = true; store.writeJson('google.json', { ...store.readJson('google.json', {}), at: 0 });
    assert.ok((await request(base, 'GET', '/account/login')).text.includes('Continue with Google'), 'the button comes by itself');
    assert.ok(details.saveGoogle({ google_id: 'nope' }).errors.google_id);
    const seal = (claims, key = privateKey, head = { alg: 'RS256', kid: 'k1' }) => { const text = [head, claims].map((x) => Buffer.from(JSON.stringify(x)).toString('base64url')).join('.'); return `${text}.${head.alg === 'none' ? '' : crypto.sign('RSA-SHA256', Buffer.from(text), key).toString('base64url')}`; };
    /** One trip to Google and back. */
    const trip = async (who, { state, cookie, key, head } = {}) => {
      const out = await request(base, 'GET', '/account/google'); const ask = new URL(out.headers.location); const q = ask.searchParams;
      assert.ok(ask.origin === 'https://accounts.google.com' && q.get('redirect_uri') === 'https://vednity.in/account/google/done' && q.get('scope') === 'openid email profile' && q.get('response_type') === 'id_token');
      const token = seal({ iss: 'https://accounts.google.com', aud: settings.google.id, iat: Date.now() / 1000, exp: Date.now() / 1000 + 600, email_verified: true, nonce: q.get('nonce'), ...who }, key, head);
      const res = await request(base, 'POST', '/account/google/done', form({ id_token: token, state: state || q.get('state') }), { ...same, Accept: 'application/json', Cookie: cookie === undefined ? /^vednity-client-google=[^;]+/.exec(out.headers['set-cookie'][0])[0] : cookie });
      return { ...res, in: (res.headers['set-cookie'] || []).some((line) => /^vednity-client=[^;]{20}/.test(line)) };
    };
    const ravi = { sub: '777', email: 'Ravi@example.org', name: 'Ravi Kumar' };
    assert.ok((await request(base, 'GET', '/account/google/done')).text.includes('data-google-back'));
    for (const [why, who, how] of [['state', ravi, { state: 'x' }], ['nonce', { ...ravi, nonce: 'x' }], ['cookie', ravi, { cookie: '' }], ['somebody else signed it', ravi, { key: stranger }], ['nobody signed it', ravi, { head: { alg: 'none', kid: 'k1' } }], ['not confirmed', { ...ravi, email_verified: false }], ['for another website', { ...ravi, aud: 'x' }], ['too old', { ...ravi, exp: 1 }]]) assert.ok(!(await trip(who, how)).in, why);
    assert.ok(!people.all().some((p) => p.email === 'ravi@example.org'));
    const come = await trip(ravi); assert.ok(come.in && come.json.ok && /Welcome, Ravi/.test(come.json.hello.title), JSON.stringify(come.json));
    const one = people.all().filter((p) => p.email === 'ravi@example.org');
    assert.ok(one.length === 1 && one[0].verified && !one[0].password && one[0].google.sub === '777' && one[0].agreed.terms);
    assert.ok(/Welcome back, Ravi/.test((await trip({ ...ravi, email: 'changed@example.org' })).json.hello.title) && !people.all().some((p) => p.email === 'changed@example.org'), 'the Google account opens the same one, whatever its address is now');
    assert.ok((await people.signIn({ email: 'ravi@example.org', password: '', ip: '9.9.9.9' })).ok === false, 'no password means none works');
    // Someone else made an account with this address and never proved it: the old way in is gone.
    const squat = people.get(one[0].id); store.writeJson(`people/${squat.id}.json`, { ...squat, verified: false, google: null, password: { salt: 'AA==', hash: 'AA==' }, sessions: [{ id: 'x', at: 1, until: Date.now() + 1e9 }] });
    for (const name of store.names('people').filter((n) => n.startsWith('google-'))) store.remove(`people/${name}`);
    assert.ok((await trip(ravi)).in); const now = people.get(squat.id);
    assert.ok(now.password === null && now.verified && !now.sessions.some((x) => x.id === 'x'));
    assert.strictEqual(people.leaveGoogle(now.id), false, 'not without a password');
    // The shape two keys had for one afternoon.
    store.writeJson(`people/${now.id}.json`, { ...now, google: '777', agreed: { terms: '2026-12-27T12:00:00.000Z', version: '27 December 2026', offers: '2026-12-27T12:00:00.000Z' } });
    const old = people.get(now.id); assert.ok(old.google.sub === '777' && old.agreed.terms === '27 December 2026' && old.offersAt);
    details.saveGoogle({ remove: 1 }); assert.ok(!(await request(base, 'GET', '/account/login')).text.includes('Continue with Google'));
    google.fetch = plain;
  });
  test('without a mailbox emails leave through the server, signed with our key', async () => {
    const { settings } = require('../src/config'); const mail = require('../src/features/mail'); const seal = require('../src/features/seal');
    const program = path.join(dataDir, 'sendmail'); const out = path.join(dataDir, 'out.eml');
    fs.writeFileSync(program, `#!/bin/sh\necho "args $*" > ${out}\ncat >> ${out}\n`, { mode: 0o755 });
    Object.assign(settings.smtp, { user: '', pass: '', to: 'owner@example.com' });
    assert.strictEqual(mail.ready(), false); settings.sendmail = program; assert.strictEqual(mail.route(), 'server');
    const { promises } = require('dns'); const lookup = promises.resolveTxt; const { name, value } = seal.record(); const asked = [];
    promises.resolveTxt = async (host) => { asked.push(host); return [[value.slice(0, 200), value.slice(200)]]; };
    assert.strictEqual(await mail.send({ to: 'asha@example.org', subject: 'Hello', text: 'Hi', html: '<p>Hi</p>' }), true);
    promises.resolveTxt = lookup;
    const sent = fs.readFileSync(out, 'utf8');
    assert.deepStrictEqual(asked, [`${name}.vednity.in`]);
    assert.ok(/From: Vednity <hello@vednity\.in>/.test(sent) && new RegExp(`DKIM-Signature: [\\s\\S]*d=vednity\\.in;[\\s\\S]*s=${name.split('.')[0]};`).test(sent) && /asha@example\.org/.test(sent.split('\n')[0]));
    assert.ok((await mail.test()).ok && fs.readFileSync(out, 'utf8').includes('owner@example.com'));
    settings.sendmail = '';
  });

  let failed = 0;
  for (const { name, fn } of results) {
    try {
      await fn();
      console.log(`  ok    ${name}`);
    } catch (err) {
      failed += 1;
      console.log(`  FAIL  ${name}\n        ${String(err && err.stack ? err.stack : err).split('\n').slice(0, 4).join('\n        ')}`);
    }
  }
  server.close();
  fixture.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
  console.log(failed ? `\n${failed} of ${results.length} failed` : `\nall ${results.length} passed`);
  process.exit(failed ? 1 : 0);
})().catch((err) => { console.error(err); process.exit(1); });
