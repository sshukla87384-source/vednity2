'use strict';
/**
 * Website check: fetches one public page and reports twelve things that
 * decide whether it brings enquiries.
 *
 * The visitor supplies the address, so every outgoing request is guarded:
 * only http/https on default ports, no IP literals, and the address the
 * socket actually connects to is checked against private and reserved ranges
 * (which also closes DNS-rebinding tricks). Redirects are re-validated hop by hop.
 */
const dns = require('dns');
const http = require('http');
const https = require('https');
const net = require('net');
const zlib = require('zlib');

// htmlparser2 ships as an ES module; a dynamic import loads it from CommonJS on every Node version.
let parserModule = null;
async function loadParser() {
  if (!parserModule) parserModule = await import('htmlparser2');
  return parserModule.Parser;
}

const MAX_BYTES = 2 * 1024 * 1024;
const REQUEST_TIMEOUT_MS = 9000;
const SIDE_TIMEOUT_MS = 4000;
const MAX_REDIRECTS = 5;
const USER_AGENT = 'Mozilla/5.0 (compatible; VednityCheck/1.0; +https://vednity.in/check)';

/* ---------- Outbound request guard ---------- */

/**
 * Tests point the checker at a fixture server on this machine. Test mode only
 * relaxes the loopback rule and the port rule; every request still goes
 * through the same guarded lookup. Nothing reachable from a request sets it.
 */
let testMode = false;
function enableTestMode() { testMode = true; }
const blockedLoopback = new net.BlockList();
blockedLoopback.addSubnet('127.0.0.0', 8, 'ipv4');

const blocked = new net.BlockList();
[
  ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16],
  ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.0.2.0', 24], ['192.88.99.0', 24], ['192.168.0.0', 16],
  ['198.18.0.0', 15], ['198.51.100.0', 24], ['203.0.113.0', 24], ['224.0.0.0', 4], ['240.0.0.0', 4],
].forEach(([address, prefix]) => blocked.addSubnet(address, prefix, 'ipv4'));
[
  ['::', 127], ['64:ff9b::', 96], ['100::', 64], ['2001::', 32], ['2001:db8::', 32],
  ['2002::', 16], ['fc00::', 7], ['fe80::', 10], ['ff00::', 8],
].forEach(([address, prefix]) => blocked.addSubnet(address, prefix, 'ipv6'));

// IPv4 rules also cover IPv4-mapped IPv6 addresses (::ffff:a.b.c.d); BlockList maps them itself.
function isBlockedAddress(address, family) {
  const kind = family === 6 || net.isIPv6(address) ? 'ipv6' : 'ipv4';
  if (testMode && (address === '::1' || blockedLoopback.check(address, kind))) return false;
  return blocked.check(address, kind);
}

class CheckError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
    this.friendly = true;
  }
}

/** dns.lookup replacement that refuses private or reserved addresses. */
function safeLookup(hostname, options, callback) {
  const cb = typeof options === 'function' ? options : callback;
  const wantsAll = typeof options === 'object' && options !== null && options.all;
  dns.lookup(hostname, { all: true }, (err, found) => {
    if (err) return cb(err);
    const list = Array.isArray(found) ? found : [];
    if (!list.length) return cb(Object.assign(new Error('No address found'), { code: 'ENOTFOUND' }));
    if (list.some((entry) => isBlockedAddress(entry.address, entry.family))) {
      return cb(Object.assign(new Error('Address is not public'), { code: 'EBLOCKED' }));
    }
    const pick = list.find((entry) => entry.family === 4) || list[0];
    return wantsAll ? cb(null, [pick]) : cb(null, pick.address, pick.family);
  });
}

function normaliseInput(input) {
  let text = String(input || '').trim().replace(/\s+/g, '');
  if (!text) throw new CheckError('empty', 'Type your website address, for example yourbusiness.com.');
  if (text.length > 300) throw new CheckError('invalid', 'That address is too long to be a website.');
  let assumedScheme = false;
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(text)) {
    text = `https://${text}`;
    assumedScheme = true;
  }
  let url;
  try {
    url = new URL(text);
  } catch {
    throw new CheckError('invalid', 'That does not look like a website address. Try yourbusiness.com.');
  }
  assertAllowed(url);
  url.hash = '';
  return { url, assumedScheme };
}

function assertAllowed(url) {
  const host = url.hostname.replace(/^\[|\]$/g, '');
  const bad = () => new CheckError('invalid', 'That does not look like a public website address. Try yourbusiness.com.');
  if (url.protocol !== 'http:' && url.protocol !== 'https:') throw bad();
  if (testMode && host === 'localhost') return;
  if (url.username || url.password || url.port) throw bad();
  if (net.isIP(host) || !host.includes('.') || host.length > 253) throw bad();
  if (/\.(local|localhost|internal|lan|home|corp|test|invalid|example)$/i.test(host)) throw bad();
}

const elapsedMs = (start) => Number((process.hrtime.bigint() - start) / 1000000n);

function requestOnce(url, { timeout = REQUEST_TIMEOUT_MS, maxBytes = MAX_BYTES } = {}) {
  return new Promise((resolve, reject) => {
    const lib = url.protocol === 'https:' ? https : http;
    const started = process.hrtime.bigint();
    let settled = false;
    // The socket timeout only catches silence; this stops a server that drips bytes forever.
    const hardStop = setTimeout(() => req.destroy(Object.assign(new Error('Timed out'), { code: 'ETIMEDOUT' })), timeout + 4000);
    const req = lib.request({
      protocol: url.protocol,
      hostname: url.hostname,
      port: url.port || undefined,
      path: `${url.pathname}${url.search}`,
      method: 'GET',
      agent: false,
      lookup: safeLookup,
      timeout,
      headers: {
        'User-Agent': USER_AGENT,
        Accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.5',
        'Accept-Language': 'en-IN,en;q=0.9,hi;q=0.8',
        'Accept-Encoding': 'gzip, deflate, br',
      },
    }, (res) => {
      const ttfb = elapsedMs(started);
      const encoding = String(res.headers['content-encoding'] || '').toLowerCase();
      let stream = res;
      if (encoding.includes('br')) stream = res.pipe(zlib.createBrotliDecompress());
      else if (encoding.includes('gzip')) stream = res.pipe(zlib.createGunzip());
      else if (encoding.includes('deflate')) stream = res.pipe(zlib.createInflate());

      const chunks = [];
      let size = 0;
      let wireBytes = 0;
      let truncated = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        clearTimeout(hardStop);
        resolve({
          status: res.statusCode || 0,
          headers: res.headers,
          body: Buffer.concat(chunks),
          wireBytes,
          ttfb,
          total: elapsedMs(started),
          truncated,
          compressed: Boolean(encoding),
        });
      };
      res.on('data', (chunk) => { wireBytes += chunk.length; });
      stream.on('data', (chunk) => {
        if (settled) return;
        size += chunk.length;
        if (size > maxBytes) {
          truncated = true;
          chunks.push(chunk.subarray(0, Math.max(0, chunk.length - (size - maxBytes))));
          finish();
          req.destroy();
          return;
        }
        chunks.push(chunk);
      });
      stream.on('end', finish);
      stream.on('error', () => { truncated = true; finish(); });
      res.on('error', () => { truncated = true; finish(); });
    });
    req.on('timeout', () => req.destroy(Object.assign(new Error('Timed out'), { code: 'ETIMEDOUT' })));
    req.on('error', (err) => { clearTimeout(hardStop); if (!settled) { settled = true; reject(err); } });
    req.end();
  });
}

async function fetchFollowing(startUrl, options) {
  let url = startUrl;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    assertAllowed(url);
    const res = await requestOnce(url, options);
    if ([301, 302, 303, 307, 308].includes(res.status) && res.headers.location) {
      let next;
      try { next = new URL(res.headers.location, url); } catch { throw new CheckError('redirect', 'The site redirects to an address we could not read.'); }
      url = next;
      continue;
    }
    return { res, url, hops: hop };
  }
  throw new CheckError('redirect', 'The site keeps redirecting in a loop, so no page ever loads.');
}

const TLS_CODES = new Set([
  'CERT_HAS_EXPIRED', 'DEPTH_ZERO_SELF_SIGNED_CERT', 'SELF_SIGNED_CERT_IN_CHAIN', 'ERR_TLS_CERT_ALTNAME_INVALID',
  'UNABLE_TO_VERIFY_LEAF_SIGNATURE', 'UNABLE_TO_GET_ISSUER_CERT_LOCALLY', 'CERT_NOT_YET_VALID', 'EPROTO',
  'ERR_SSL_WRONG_VERSION_NUMBER',
]);

function friendlyError(err) {
  if (err && err.friendly) return err;
  const code = err && err.code;
  if (code === 'ENOTFOUND' || code === 'EAI_AGAIN') return new CheckError('notfound', 'We could not find that website. Check the spelling of the address.');
  if (code === 'EBLOCKED') return new CheckError('invalid', 'That address is not a public website.');
  if (code === 'ETIMEDOUT' || code === 'ESOCKETTIMEDOUT') return new CheckError('timeout', 'The site took more than 9 seconds to answer. Most visitors leave long before that.');
  if (TLS_CODES.has(code)) return new CheckError('tls', 'The security certificate on this site is broken, so browsers will warn visitors away.');
  if (code === 'ECONNREFUSED' || code === 'ECONNRESET' || code === 'EHOSTUNREACH' || code === 'ENETUNREACH') return new CheckError('refused', 'The site refused the connection. It may be down right now.');
  return new CheckError('failed', 'We could not read that site just now. Try again in a minute.');
}

/* ---------- Reading the page ---------- */

const TRACKERS = [
  { name: 'Google Analytics', kind: 'analytics', test: /googletagmanager\.com\/gtag\/js|google-analytics\.com\/(analytics|g\/collect)|gtag\(\s*['"]config['"]\s*,\s*['"]G-/i },
  { name: 'Google Tag Manager', kind: 'analytics', test: /googletagmanager\.com\/(gtm\.js|ns\.html)|['"]GTM-[A-Z0-9]{4,}['"]/i },
  { name: 'Microsoft Clarity', kind: 'analytics', test: /clarity\.ms\/tag/i },
  { name: 'Plausible', kind: 'analytics', test: /plausible\.io\/js/i },
  { name: 'Matomo', kind: 'analytics', test: /matomo\.(js|php)|piwik\.js/i },
  { name: 'Hotjar', kind: 'analytics', test: /static\.hotjar\.com/i },
  { name: 'Meta Pixel', kind: 'ads', test: /connect\.facebook\.net\/[^"']*fbevents\.js|fbq\(\s*['"]init['"]|facebook\.com\/tr\?/i },
  { name: 'Google Ads tag', kind: 'ads', test: /gtag\(\s*['"]config['"]\s*,\s*['"]AW-|googleadservices\.com\/pagead\/conversion/i },
  { name: 'LinkedIn tag', kind: 'ads', test: /snap\.licdn\.com/i },
];

function analyse(markup, Parser) {
  const a = {
    title: '', description: null, viewport: null, canonical: null, robotsMeta: '', lang: null,
    h1Count: 0, firstH1: '', images: 0, imagesNoAlt: 0, scripts: 0, stylesheets: 0,
    ogTitle: false, ogImage: false, jsonLd: 0, tel: false, whatsapp: false, mailto: false, forms: 0,
    trackers: new Set(), textLength: 0,
  };
  const stack = { title: false, h1: false, script: false, style: false, noscript: false };
  let h1Text = '';
  let scriptText = '';
  const sniff = (text) => {
    if (!text) return;
    for (const tracker of TRACKERS) if (tracker.test.test(text)) a.trackers.add(tracker.name);
  };

  const parser = new Parser({
    onopentag(name, attrs) {
      switch (name) {
        case 'html': if (attrs.lang) a.lang = attrs.lang; break;
        case 'title': if (!a.title) stack.title = true; break;
        case 'meta': {
          const key = String(attrs.name || attrs.property || '').toLowerCase();
          const content = attrs.content || '';
          if (key === 'description' && a.description === null) a.description = content.trim();
          else if (key === 'viewport') a.viewport = content;
          else if (key === 'robots' || key === 'googlebot') a.robotsMeta += ` ${content.toLowerCase()}`;
          else if (key === 'og:title' && content) a.ogTitle = true;
          else if (key === 'og:image' && content) a.ogImage = true;
          break;
        }
        case 'link': {
          const rel = String(attrs.rel || '').toLowerCase();
          if (rel.includes('canonical')) a.canonical = attrs.href || null;
          if (rel.includes('stylesheet')) a.stylesheets += 1;
          break;
        }
        case 'h1': a.h1Count += 1; stack.h1 = true; h1Text = ''; break;
        case 'img':
          a.images += 1;
          if (attrs.alt === undefined) a.imagesNoAlt += 1;
          sniff(attrs.src);
          break;
        case 'iframe': sniff(attrs.src); break;
        case 'script': {
          stack.script = true;
          scriptText = '';
          const type = String(attrs.type || '').toLowerCase();
          if (type === 'application/ld+json') a.jsonLd += 1;
          else a.scripts += 1;
          sniff(attrs.src);
          break;
        }
        case 'style': stack.style = true; break;
        case 'noscript': stack.noscript = true; break;
        case 'form': a.forms += 1; break;
        case 'a': {
          const href = String(attrs.href || '').trim().toLowerCase();
          if (href.startsWith('tel:')) a.tel = true;
          else if (href.startsWith('mailto:')) a.mailto = true;
          else if (/wa\.me\/|api\.whatsapp\.com\/send|whatsapp:\/\/send|web\.whatsapp\.com\/send|chat\.whatsapp\.com/.test(href)) a.whatsapp = true;
          break;
        }
        default:
      }
    },
    ontext(text) {
      if (stack.title) a.title += text;
      else if (stack.script) { if (scriptText.length < 200000) scriptText += text; }
      else if (stack.style) { /* ignore */ }
      else {
        if (stack.h1) h1Text += text;
        if (!stack.noscript) a.textLength += text.replace(/\s+/g, ' ').trim().length;
        else sniff(text);
      }
    },
    onclosetag(name) {
      if (name === 'title') stack.title = false;
      else if (name === 'h1') { stack.h1 = false; if (!a.firstH1) a.firstH1 = h1Text.replace(/\s+/g, ' ').trim(); }
      else if (name === 'script') { stack.script = false; sniff(scriptText); scriptText = ''; }
      else if (name === 'style') stack.style = false;
      else if (name === 'noscript') stack.noscript = false;
    },
  }, { decodeEntities: true });
  parser.write(markup);
  parser.end();
  a.title = a.title.replace(/\s+/g, ' ').trim();
  return a;
}

/* ---------- Turning facts into rows ---------- */

const row = (id, label, value, status, fix = '') => ({ id, label, value, status, fix });

function buildRows({ final, res, a, robots, sitemap }) {
  const rows = [];
  const secure = final.protocol === 'https:';
  rows.push(row('https', 'Secure connection', secure ? 'Yes' : 'No', secure ? 'pass' : 'fail',
    secure ? '' : 'Install an SSL certificate. Most hosts include one free.'));

  const seconds = res.ttfb / 1000;
  const speed = seconds <= 0.8 ? 'pass' : seconds <= 1.8 ? 'warn' : 'fail';
  rows.push(row('speed', 'Server response', `${seconds.toFixed(1)} s`, speed,
    speed === 'pass' ? '' : 'Ask your host about caching, or move to faster hosting.'));

  const kb = Math.round(res.body.length / 1024);
  const heavy = kb > 600 || a.scripts > 45;
  const light = kb <= 200 && a.scripts <= 20;
  rows.push(row('weight', 'Page code', `${kb} KB, ${a.scripts} ${a.scripts === 1 ? 'script' : 'scripts'}`, light ? 'pass' : heavy ? 'fail' : 'warn',
    light ? '' : 'Remove scripts and plugins you do not use.'));

  const titleLen = [...a.title].length;
  if (!titleLen) rows.push(row('title', 'Page title', 'Missing', 'fail', 'Give the page a title: what you do, where, and your name.'));
  else if (titleLen >= 20 && titleLen <= 65) rows.push(row('title', 'Page title', `${titleLen} letters`, 'pass'));
  else rows.push(row('title', 'Page title', `${titleLen} letters`, 'warn', titleLen < 20 ? 'Too short to say much. Aim for 50 to 60 letters.' : 'Google will cut it off. Aim for 50 to 60 letters.'));

  const descLen = a.description ? [...a.description].length : 0;
  if (!descLen) rows.push(row('description', 'Description for Google', 'Missing', 'fail', 'Write two lines that make someone want to click.'));
  else if (descLen >= 70 && descLen <= 170) rows.push(row('description', 'Description for Google', `${descLen} letters`, 'pass'));
  else rows.push(row('description', 'Description for Google', `${descLen} letters`, 'warn', descLen < 70 ? 'Too short. Use the space: about 150 letters.' : 'Google will cut it off at about 160 letters.'));

  if (a.h1Count === 1) rows.push(row('heading', 'Main heading', 'One', 'pass'));
  else if (a.h1Count === 0) rows.push(row('heading', 'Main heading', 'None', 'fail', 'Add one main heading that says what the page offers.'));
  else rows.push(row('heading', 'Main heading', `${a.h1Count} found`, 'warn', 'Keep one main heading and make the rest subheadings.'));

  const mobile = /width\s*=\s*device-width/i.test(a.viewport || '');
  rows.push(row('mobile', 'Fits a phone', mobile ? 'Yes' : 'No', mobile ? 'pass' : 'fail',
    mobile ? '' : 'The page is not set up for phone screens. It needs rebuilding for mobile.'));

  if (!a.images) rows.push(row('images', 'Image descriptions', 'No images', 'pass'));
  else {
    const described = a.images - a.imagesNoAlt;
    const ratio = described / a.images;
    rows.push(row('images', 'Image descriptions', `${described} of ${a.images}`, ratio >= 0.9 ? 'pass' : ratio >= 0.5 ? 'warn' : 'fail',
      ratio >= 0.9 ? '' : 'Describe each meaningful picture in a few words.'));
  }

  const found = [...a.trackers];
  const analytics = found.filter((name) => TRACKERS.find((t) => t.name === name).kind === 'analytics');
  if (analytics.length) rows.push(row('tracking', 'Visitor tracking', found.slice(0, 2).join(', '), 'pass'));
  else if (found.length) rows.push(row('tracking', 'Visitor tracking', `${found[0]} only`, 'warn', 'You have an ad tag but nothing counting all your visitors.'));
  else rows.push(row('tracking', 'Visitor tracking', 'None found', 'fail', 'Install analytics and count every call, form and WhatsApp click.'));

  const ways = [a.tel && 'Phone', a.whatsapp && 'WhatsApp', a.forms > 0 && 'Form', a.mailto && 'Email'].filter(Boolean);
  const contact = !ways.length ? 'fail' : (a.tel || a.whatsapp) && ways.length >= 2 ? 'pass' : 'warn';
  rows.push(row('contact', 'Ways to reach you', ways.length ? ways.join(', ') : 'None found', contact,
    contact === 'pass' ? '' : 'Add a tap-to-call number and a WhatsApp button.'));

  const share = a.ogTitle && a.ogImage ? 'pass' : a.ogTitle || a.ogImage ? 'warn' : 'fail';
  rows.push(row('share', 'Share preview', share === 'pass' ? 'Set' : share === 'warn' ? 'Partly set' : 'Missing', share,
    share === 'pass' ? '' : 'Add a share image and title so your link looks right on WhatsApp.'));

  const hasSitemap = sitemap.found || /^\s*sitemap\s*:/im.test(robots.text);
  const basics = robots.found && hasSitemap ? 'pass' : robots.found || hasSitemap ? 'warn' : 'fail';
  rows.push(row('search', 'Search basics', basics === 'pass' ? 'Both found' : robots.found ? 'No sitemap' : hasSitemap ? 'No robots file' : 'Neither found', basics,
    basics === 'pass' ? '' : 'Add a sitemap and submit it in Google Search Console.'));

  return rows;
}

const NOTE_ORDER = ['tracking', 'https', 'mobile', 'speed', 'contact', 'description', 'title', 'heading', 'share', 'weight', 'images', 'search'];
const NOTES = {
  tracking: 'Nothing is counting your visitors. Fix this first.',
  https: 'No padlock. Browsers are warning people away.',
  mobile: 'Not built for phones, where your customers are.',
  speed: 'Slow to answer. People leave before it loads.',
  contact: 'Hard to reach you from this page.',
  description: 'Google is writing your description for you.',
  title: 'The title is not selling the click.',
  heading: 'The page never says plainly what it offers.',
  share: 'Your link looks bare when shared on WhatsApp.',
  weight: 'Carrying more code than it needs.',
  images: 'Pictures Google cannot read.',
  search: 'Google has no map of your pages.',
};

function blocksEverything(robotsText) {
  const groups = robotsText.split(/\n\s*\n|(?=^\s*user-agent\s*:)/im);
  return groups.some((group) => /^\s*user-agent\s*:\s*\*\s*$/im.test(group) && /^\s*disallow\s*:\s*\/\s*$/im.test(group) && !/^\s*allow\s*:/im.test(group));
}

async function sideFile(origin, pathname, looksRight) {
  try {
    const { res } = await fetchFollowing(new URL(pathname, origin), { timeout: SIDE_TIMEOUT_MS, maxBytes: 200 * 1024 });
    const text = res.body.toString('utf8');
    const type = String(res.headers['content-type'] || '');
    return { found: res.status === 200 && looksRight(text, type), text: res.status === 200 ? text : '' };
  } catch {
    return { found: false, text: '' };
  }
}

async function checkWebsite(input) {
  const started = Date.now();
  const { url, assumedScheme } = normaliseInput(input);
  let page;
  try {
    page = await fetchFollowing(url);
  } catch (err) {
    const retryOnHttp = assumedScheme && url.protocol === 'https:' && (TLS_CODES.has(err.code) || ['ECONNREFUSED', 'ECONNRESET', 'ETIMEDOUT'].includes(err.code));
    if (!retryOnHttp) throw friendlyError(err);
    const plain = new URL(url.href);
    plain.protocol = 'http:';
    try { page = await fetchFollowing(plain); } catch (second) { throw friendlyError(second); }
  }

  const { res, url: final } = page;
  if (res.status === 401 || res.status === 403 || res.status === 429 || res.status === 503) {
    throw new CheckError('blocked', `The site turned our checker away (error ${res.status}). A person can still audit it for you.`);
  }
  if (res.status >= 400) throw new CheckError('status', `The page answered with error ${res.status}. Visitors are seeing an error too.`);
  const type = String(res.headers['content-type'] || '').toLowerCase();
  if (type && !type.includes('html')) throw new CheckError('nothtml', 'That address does not return a web page.');

  const a = analyse(res.body.toString('utf8'), await loadParser());
  const [robots, sitemap] = await Promise.all([
    sideFile(final.origin, '/robots.txt', (text, ctype) => !/html/i.test(ctype) && /user-agent|sitemap|disallow/i.test(text)),
    sideFile(final.origin, '/sitemap.xml', (text) => /<(urlset|sitemapindex)[\s>]/i.test(text.slice(0, 2000))),
  ]);

  const rows = buildRows({ final, res, a, robots, sitemap });
  const passed = rows.filter((r) => r.status === 'pass').length;

  const alerts = [];
  const robotsHeader = String(res.headers['x-robots-tag'] || '').toLowerCase();
  if (/noindex/.test(a.robotsMeta) || /noindex/.test(robotsHeader)) alerts.push('This page tells Google not to list it (a "noindex" tag). Unless that is on purpose, it is costing you every search visitor.');
  if (robots.found && blocksEverything(robots.text)) alerts.push('Your robots file blocks search engines from the whole site.');
  if (a.textLength < 250 && a.scripts >= 3) alerts.push('This page builds itself with JavaScript after it loads, so we could only read part of it. Google can have the same trouble.');

  // What to fix, most valuable first: failures in order of importance, then warnings.
  const byImportance = NOTE_ORDER.map((id) => rows.find((r) => r.id === id)).filter(Boolean);
  const fixOrder = [...byImportance.filter((r) => r.status === 'fail'), ...byImportance.filter((r) => r.status === 'warn')].map((r) => r.id);
  const note = fixOrder.length ? NOTES[fixOrder[0]] : 'Solid basics. The rest needs a person to look.';

  return {
    ok: true,
    site: final.hostname.replace(/^www\./, ''),
    url: final.href,
    title: a.title.slice(0, 140),
    rows,
    passed,
    total: rows.length,
    note,
    fixOrder,
    alerts,
    tookMs: Date.now() - started,
    checkedAt: new Date().toISOString(),
  };
}

module.exports = { checkWebsite, CheckError, normaliseInput, isBlockedAddress, safeLookup, enableTestMode };
