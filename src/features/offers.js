'use strict';
/**
 * Offer emails, written in the admin and sent to clients who asked for them and confirmed their address.
 *
 * Each person is claimed on disk before their email goes out, so nobody gets an offer twice, even when two
 * copies of the app are running or the host stops one halfway. A stopped offer carries on at the next visit.
 */
const crypto = require('crypto');
const store = require('./store');
const mail = require('./mail');
const mails = require('../mails');
const people = require('./people');
const { link, text } = require('./details');
const { savePicture, removePicture } = require('./projects');

const FILE = 'offers.json';
// Gmail stops a mailbox at 500 a day. Through the server we stay far lower: a new sender that suddenly mails
// many people is taken for spam, and then the sign-in codes suffer too.
const aDay = () => (mail.route() === 'mailbox' ? 350 : 30);
const DAY = 24 * 3600 * 1000;
const read = () => { const list = store.readJson(FILE, []); return Array.isArray(list) ? list : []; };
const write = (list) => store.writeJson(FILE, list);
const get = (id) => read().find((o) => o.id === id);
const change = (id, edit) => write(read().map((o) => (o.id === id ? { ...o, ...edit(o) } : o)));

function save(id, body) {
  const before = id ? get(id) : null;
  if (id && !before) return { ok: false, missing: true };
  if (before && before.state !== 'draft') return { ok: false, errors: { form: 'This offer has been sent, so it cannot be changed.' } };
  const errors = {};
  const offer = { subject: text(body.subject, 90), title: text(body.title, 70), text: text(body.text, 1800), code: text(body.code, 24).toUpperCase(), button: text(body.button, 30) };
  const { url, bad } = link(body.url);
  if (!offer.subject) errors.subject = 'What do they see in their inbox?';
  if (!offer.title) errors.title = 'Say the offer in a few words.';
  if (offer.text.length < 20) errors.text = 'Write a line or two: what they get, and until when.';
  if (bad) errors.url = 'Paste the full link.';
  const picture = body.image_data ? savePicture(body.image_data) : null;
  if (body.image_data && !picture) errors.image = 'That picture could not be used. Try a JPG or PNG photo.';
  if (Object.keys(errors).length) { removePicture(picture); return { ok: false, errors }; }
  if (picture && before) removePicture(before.image);
  const record = { id: id || crypto.randomBytes(5).toString('hex'), at: before ? before.at : new Date().toISOString(), state: 'draft', ...offer, url, image: picture || (before && before.image) || null };
  write(before ? read().map((o) => (o.id === id ? record : o)) : [record, ...read()]);
  return { ok: true, id: record.id };
}
function erase(id) {
  const found = get(id);
  if (!found || found.state === 'sending') return false;
  write(read().filter((o) => o.id !== id));
  // The picture stays when the offer has gone out, because the emails still show it.
  if (found.state === 'draft') removePicture(found.image);
  return true;
}

const messageFor = (offer, person) => ({ to: person.email, ...mails.offer(offer, person, people.stopUrl(person.id)), headers: { 'List-Unsubscribe': `<${people.stopUrl(person.id)}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } });
const sample = (offer, email, name) => mail.send({ ...messageFor(offer, { id: '000000000000', name, email }), subject: `Test: ${offer.subject}` });

const claims = (id) => store.names(`offers/${id}`);
const lately = () => read().flatMap((o) => o.stamps || []).filter((t) => Date.now() - t < DAY).length;

/** Starts sending to everyone who wants offers at this moment. */
function start(id) {
  const to = people.wantOffers().map((p) => p.id);
  if (!to.length || !mail.ready() || (get(id) || {}).state !== 'draft') return 0;
  change(id, () => ({ state: 'sending', to, started: new Date().toISOString(), done: 0, failed: 0, stamps: [] }));
  work();
  return to.length;
}

let busy = false;
async function work() {
  if (busy) return;
  busy = true;
  try {
    for (let offer = read().find((o) => o.state === 'sending'); offer; offer = read().find((o) => o.state === 'sending')) {
      const { id } = offer;
      const taken = new Set(claims(id));
      const next = offer.to.find((person) => !taken.has(`${person}.txt`));
      if (!next) { change(id, () => ({ state: 'sent', ended: new Date().toISOString() })); continue; }
      if (lately() >= aDay() || !mail.ready()) return;
      if (!store.claim(`offers/${id}/${next}.txt`, new Date().toISOString())) continue;
      const person = people.get(next);
      // Someone may have stopped offers, or closed the account, since the sending began.
      if (person && person.offers && person.verified && !person.blocked) {
        // eslint-disable-next-line no-await-in-loop
        const ok = await mail.send(messageFor(offer, person));
        change(id, (o) => ({ done: (o.done || 0) + (ok ? 1 : 0), failed: (o.failed || 0) + (ok ? 0 : 1), stamps: [...(o.stamps || []), Date.now()] }));
        // eslint-disable-next-line no-await-in-loop
        await new Promise((resolve) => setTimeout(resolve, process.env.NODE_ENV === 'test' ? 0 : 900));
      }
    }
  } catch (err) { console.error('[offers]', err && err.message); } finally { busy = false; }
}
/** Called at start-up and now and then, so an offer the host interrupted carries on. */
const resume = () => { if (read().some((o) => o.state === 'sending')) work(); };

module.exports = { all: read, get, save, erase, start, sample, resume, paused: () => lately() >= aDay(), preview: (offer) => mails.offer(offer, { id: '000000000000', name: 'Asha' }, '#').html };
