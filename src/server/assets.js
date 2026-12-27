'use strict';
/**
 * Front-end files. The stylesheet is kept as small layers in public/assets/css and joined here once,
 * in order. Every address carries a stamp made from the contents, so browsers can keep files for a
 * year and still pick up a change at once. There is no build step.
 */
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const { settings } = require('../config');

const ASSETS = path.join(__dirname, '..', '..', 'public', 'assets');
const LAYERS = ['tokens', 'base', 'layout', 'parts', 'home', 'pages', 'print'];

const files = [];
(function walk(dir) {
  for (const entry of fs.readdirSync(path.join(ASSETS, dir), { withFileTypes: true })) {
    const name = dir ? `${dir}/${entry.name}` : entry.name;
    if (entry.isDirectory()) walk(name); else files.push(name);
  }
}(''));
files.sort();

const hash = crypto.createHash('sha256');
for (const file of files) hash.update(file).update(fs.readFileSync(path.join(ASSETS, file)));
const version = hash.digest('hex').slice(0, 10);

const asset = (file) => `${settings.assets}/${file}?v=${version}`;
const exists = (file) => files.includes(file);

const stylesheet = LAYERS
  .map((layer) => fs.readFileSync(path.join(ASSETS, 'css', `${layer}.css`), 'utf8'))
  .join('\n')
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/url\("\.\.\/([a-z0-9/_-]+\.[a-z0-9]+)"\)/g, (m, file) => `url("../${file}?v=${version}")`)
  .replace(/\n\s*\n+/g, '\n');

/** Scripts import each other by file name; the stamp is added here so those files are cached safely too. */
const scripts = new Map(files.filter((file) => file.startsWith('js/')).map((file) => [
  file.slice(3),
  fs.readFileSync(path.join(ASSETS, file), 'utf8').replace(/from '\.\/([a-z]+)\.js'/g, `from './$1.js?v=${version}'`),
]));

module.exports = { ASSETS, asset, exists, version, stylesheet, scripts };
