'use strict';
/**
 * Client accounts inside the vednity.com app. Clients of both websites sign in there, with one account.
 *
 * `scripts/portal.js` copies the files this needs into the folder `portal` of the vednity.com app, together
 * with `portal.json`, which says where the shared data folder is. That app then puts this in front of its own
 * pages; everything outside /account passes straight through.
 */
const express = require('express');
const compression = require('compression');
const guards = require('./server/guards');
const { statics } = require('./server/statics');
const { router: account } = require('./server/account');
const { site } = require('./config');
const google = require('./features/google');
const mail = require('./features/mail');
const store = require('./features/store');

const router = express.Router();
router.use('/account', ...guards);
router.use('/account/assets', compression(), statics);
router.use('/account', (req, res, next) => {
  // Without the shared folder there are no accounts. Better to say so than to start an empty second set.
  try { store.dir(); next(); } catch (err) {
    console.error('[portal] the shared data folder cannot be reached:', err && err.code);
    res.status(503).type('text/plain').send(`Accounts are resting for a moment. Try again soon, or message us: https://wa.me/${site.whatsapp}`);
  }
}, account);

/** Once the website is up: which DNS record our emails need, and whether Google knows our address. */
const announce = async () => { await mail.announce(); try { store.dir(); console.log(`[portal] accounts ready; Continue with Google is ${await google.watch() ? 'on' : 'waiting for the redirect address'}`); } catch (err) { console.error('[portal]', err && err.code); } };

module.exports = { router, announce };
