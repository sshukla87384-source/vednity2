'use strict';
/** Client projects added from the admin. Published ones lead the Work page, and the home page from the third on. */
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const store = require('./store');
const { link, text } = require('./details');
const { services } = require('../content');

const FILE = 'projects.json';
const MAX_IMAGE = 3 * 1024 * 1024;
let saved = [];
let version = -1;

function refresh() {
  const now = store.changedAt(FILE);
  if (now === version) return false;
  version = now;
  const list = store.readJson(FILE, []);
  saved = Array.isArray(list) ? list : [];
  return true;
}
function write(list) { store.writeJson(FILE, list); version = -1; refresh(); }

/* ---------- Pictures ---------- */

/** What kind of picture the bytes really are, and how large. The name and the claimed type are ignored. */
function inspect(bytes) {
  if (bytes.length > 30 && bytes.readUInt32BE(0) === 0x89504e47 && bytes.readUInt32BE(12) === 0x49484452) return { type: 'png', width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
  if (bytes.length > 30 && bytes.toString('latin1', 0, 4) === 'RIFF' && bytes.toString('latin1', 8, 12) === 'WEBP') {
    const kind = bytes.toString('latin1', 12, 16);
    if (kind === 'VP8 ') return { type: 'webp', width: bytes.readUInt16LE(26) & 0x3fff, height: bytes.readUInt16LE(28) & 0x3fff };
    if (kind === 'VP8L') { const n = bytes.readUInt32LE(21); return { type: 'webp', width: (n & 0x3fff) + 1, height: ((n >>> 14) & 0x3fff) + 1 }; }
    if (kind === 'VP8X') return { type: 'webp', width: bytes.readUIntLE(24, 3) + 1, height: bytes.readUIntLE(27, 3) + 1 };
    return null;
  }
  if (bytes.length > 30 && bytes[0] === 0xff && bytes[1] === 0xd8) {
    let at = 2;
    while (at + 9 < bytes.length) {
      if (bytes[at] !== 0xff) return null;
      const marker = bytes[at + 1];
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) return { type: 'jpg', width: bytes.readUInt16BE(at + 7), height: bytes.readUInt16BE(at + 5) };
      at += 2 + bytes.readUInt16BE(at + 2);
    }
  }
  return null;
}

/** The browser shrinks the photo first and sends it as text inside the form. */
function savePicture(dataUrl) {
  const found = /^data:image\/(?:webp|jpeg|png);base64,([A-Za-z0-9+/=]+)$/.exec(String(dataUrl || ''));
  if (!found) return null;
  const bytes = Buffer.from(found[1], 'base64');
  const info = bytes.length <= MAX_IMAGE ? inspect(bytes) : null;
  if (!info || info.width < 200 || info.height < 150 || info.width > 6000 || info.height > 6000) return null;
  const name = `${crypto.randomBytes(10).toString('hex')}.${info.type}`;
  store.write(path.join('media', name), bytes);
  return { file: name, width: info.width, height: info.height };
}
const removePicture = (image) => { if (image) fs.rmSync(store.file(path.join('media', image.file)), { force: true }); };

/* ---------- Projects ---------- */

function validate(body, before) {
  const errors = {};
  const project = {
    client: text(body.client, 80),
    title: text(body.title, 120),
    text: text(body.text, 600),
    services: services.map((s) => s.slug).filter((slug) => [].concat(body.services || []).includes(slug)),
    published: Boolean(body.published),
    agreed: Boolean(body.agreed),
  };
  const { url, bad } = link(body.url);
  if (bad) errors.url = 'Paste the full link, for example https://www.youtube.com/watch?v=...';
  project.url = url || '';
  if (!project.client) errors.client = 'Whose project is it?';
  if (!project.title) errors.title = 'Say in a few words what you made.';
  if (!project.services.length) errors.services = 'Tick at least one.';
  if (project.published && !project.agreed) errors.agreed = 'Ask the client first, then tick this. Or save it as hidden.';
  const picture = body.image_data ? savePicture(body.image_data) : null;
  if (body.image_data && !picture) errors.image = 'That picture could not be used. Try a JPG or PNG photo.';
  project.image = picture || (before && before.image) || null;
  if (project.published && !project.image && !errors.image) errors.image = 'Add a picture so visitors can see the work.';
  return { project, errors, picture, ok: Object.keys(errors).length === 0 };
}

function save(id, body) {
  refresh();
  const before = id ? saved.find((p) => p.id === id) : null;
  if (id && !before) return { ok: false, missing: true };
  const { project, errors, picture, ok } = validate(body, before);
  if (!ok) { removePicture(picture); return { ok: false, errors }; }
  if (picture && before) removePicture(before.image);
  const record = { id: id || crypto.randomBytes(5).toString('hex'), at: before ? before.at : new Date().toISOString(), ...project };
  write(before ? saved.map((p) => (p.id === id ? record : p)) : [record, ...saved]);
  return { ok: true, id: record.id };
}
function remove(id) {
  refresh();
  const found = saved.find((p) => p.id === id);
  if (found) { write(saved.filter((p) => p.id !== id)); removePicture(found.image); }
  return Boolean(found);
}
function toFront(id) {
  refresh();
  const found = saved.find((p) => p.id === id);
  if (found) write([found, ...saved.filter((p) => p.id !== id)]);
}

refresh();
module.exports = { savePicture, removePicture, refresh, version: () => version, save, remove, toFront, all: () => saved, get: (id) => saved.find((p) => p.id === id), published: () => saved.filter((p) => p.published && p.image), inspect };
