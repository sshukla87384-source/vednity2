'use strict';
/**
 * Small files that outlive a deploy: enquiries, the admin password, site details, client projects.
 * They live in the data folder (see config), outside the app folder and outside anything the web
 * server can reach. Whole files are written beside the old one and swapped in, so a crash halfway
 * can never leave half a file behind.
 */
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { settings } = require('../config');

let folder = null;
let durable = false;

function dir() {
  if (folder) return folder;
  // The second and third choices keep the site working, but a deploy or a restart may clear them.
  const choices = [settings.dataDir, path.join(__dirname, '..', '..', 'data'), os.tmpdir()];
  for (const choice of choices) {
    try {
      fs.mkdirSync(choice, { recursive: true, mode: 0o700 });
      fs.accessSync(choice, fs.constants.W_OK);
      folder = choice;
      durable = choice === settings.dataDir;
      return folder;
    } catch { /* try the next one */ }
  }
  folder = os.tmpdir();
  return folder;
}
const file = (name) => path.join(dir(), name);

const append = (name, record) => fs.promises.appendFile(file(name), `${JSON.stringify(record)}\n`, { mode: 0o600 });

function write(name, content) {
  const target = file(name);
  const draft = `${target}.${crypto.randomBytes(4).toString('hex')}.tmp`;
  fs.mkdirSync(path.dirname(target), { recursive: true, mode: 0o700 });
  fs.writeFileSync(draft, content, { mode: 0o600 });
  fs.renameSync(draft, target);
}
const writeJson = (name, value) => write(name, JSON.stringify(value, null, 1));

function readJson(name, fallback) {
  let text;
  try { text = fs.readFileSync(file(name), 'utf8'); } catch (err) { if (err.code === 'ENOENT') return fallback; throw err; }
  try { return JSON.parse(text); } catch {
    // Keep the damaged file for a person to look at, and carry on without it.
    console.error(`[store] ${name} could not be read; set aside as ${name}.damaged`);
    try { fs.renameSync(file(name), file(`${name}.damaged`)); } catch { /* it is gone already */ }
    return fallback;
  }
}

/** Reads a file with one JSON object per line. Lines that are not JSON are skipped, never dropped from disk. */
function readLines(name) {
  let text;
  try { text = fs.readFileSync(file(name), 'utf8'); } catch (err) { if (err.code === 'ENOENT') return []; throw err; }
  return text.split('\n').filter(Boolean).map((line) => { try { return JSON.parse(line); } catch { return null; } }).filter(Boolean);
}

/** Takes the lines with these ids out of a file and hands them back. */
function takeLines(name, ids) {
  let text;
  try { text = fs.readFileSync(file(name), 'utf8'); } catch { return []; }
  const taken = [];
  const kept = text.split('\n').filter(Boolean).filter((line) => {
    let record = null;
    try { record = JSON.parse(line); } catch { return true; }
    if (!record || !ids.includes(record.id)) return true;
    taken.push(record);
    return false;
  });
  if (taken.length) write(name, kept.length ? `${kept.join('\n')}\n` : '');
  return taken;
}

const changedAt = (name) => { try { return fs.statSync(file(name)).mtimeMs; } catch { return 0; } };

module.exports = { dir, file, append, write, writeJson, readJson, readLines, takeLines, changedAt, isDurable: () => { dir(); return durable; } };
