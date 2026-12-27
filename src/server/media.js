'use strict';
/** Pictures of client projects, uploaded in the admin and kept in the data folder. */
const express = require('express');
const path = require('path');
const store = require('../features/store');

const TYPES = { webp: 'image/webp', jpg: 'image/jpeg', png: 'image/png' };
const router = express.Router();
router.get('/:file', (req, res) => {
  const [, type] = /^[a-f0-9]{20}\.(webp|jpg|png)$/.exec(req.params.file) || [];
  if (!type) return res.status(404).type('text/plain').send('Not found');
  // Every upload gets a new name, so a picture at one address never changes.
  return res.sendFile(path.basename(req.params.file), {
    root: path.join(store.dir(), 'media'),
    dotfiles: 'allow',
    headers: { 'Content-Type': TYPES[type], 'Cache-Control': 'public, max-age=31536000, immutable' },
    cacheControl: false,
  }, (err) => { if (err && !res.headersSent) res.status(404).type('text/plain').send('Not found'); });
});
router.use((req, res) => res.status(404).type('text/plain').send('Not found'));
module.exports = router;
