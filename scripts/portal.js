'use strict';
/**
 * Puts the client accounts into the vednity.com app:  node scripts/portal.js <folder of that app>
 *
 * Starting at src/portal.js it follows every `require` and copies just the files it finds, with the pictures,
 * styles and scripts those pages use, to <folder>/portal. Change the originals here, never the copies.
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const target = path.resolve(process.argv[2] || '.');
if (!fs.existsSync(path.join(target, 'package.json')) || target === ROOT) throw new Error('Name the folder of the vednity.com app.');
const out = path.join(target, 'portal');

const wanted = new Set();
(function follow(file) {
  if (wanted.has(file)) return;
  wanted.add(file);
  for (const [, name] of fs.readFileSync(path.join(ROOT, file), 'utf8').matchAll(/require\('(\.[^']+)'\)/g)) {
    const base = path.join(path.dirname(file), name);
    follow([`${base}.js`, path.join(base, 'index.js')].find((one) => fs.existsSync(path.join(ROOT, one))));
  }
}(path.join('src', 'portal.js')));

const list = (dir, keep = () => true) => fs.readdirSync(path.join(ROOT, 'public/assets', dir)).filter(keep).forEach((name) => wanted.add(path.join('public/assets', dir, name)));
list('css'); list('fonts'); list('img/lock'); list('img/services');
list('js', (name) => ['door.js', 'code.js', 'lock.js', 'light.js', 'tools.js', 'desk.js', 'hours.js'].includes(name));
['3d/lock.bin', 'img/favicon.svg', 'img/apple-touch-icon.png', 'img/google.svg'].forEach((name) => wanted.add(path.join('public/assets', name)));

fs.rmSync(out, { recursive: true, force: true });
for (const file of wanted) { fs.mkdirSync(path.dirname(path.join(out, file)), { recursive: true }); fs.copyFileSync(path.join(ROOT, file), path.join(out, file)); }
fs.writeFileSync(path.join(out, 'portal.json'), `${JSON.stringify({
  from: `vednity.in ${require('../package.json').version}`,
  env: { SITE_DOMAIN: 'vednity.com', SITE_ORIGIN: 'https://vednity.com', ACCOUNT_ORIGIN: 'https://vednity.com', ADMIN_ORIGIN: 'https://vednity.in' },
  data: '../vednity.in/vednity-data',
  key: 'vednity-com-data/dkim.json',
  links: { terms: '/terms', privacy: '/privacy-policy', refunds: '/refund-policy', check: 'https://vednity.in/check', report: 'https://vednity.in/#report' },
}, null, 2)}\n`);
fs.writeFileSync(path.join(out, 'README.md'), 'Client accounts for vednity.com and vednity.in. This folder is a copy, made by `node scripts/portal.js` in the vednity.in project. Change it there.\n');
console.log(`${wanted.size} files in ${out}`);
