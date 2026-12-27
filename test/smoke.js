'use strict';
/**
 * Smoke tests. Run with: npm test
 * Starts the real app on a spare port plus a small fixture site, then checks
 * pages, the website checker, its request guard, and the enquiry pipeline.
 */
const assert = require('assert');
const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');

const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vednity-test-'));
process.env.DATA_DIR = dataDir;
process.env.NODE_ENV = 'test';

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
