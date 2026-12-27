'use strict';
/** The files in public/assets. Used by the website, and by the account area inside vednity.com. */
const fs = require('fs');
const path = require('path');
const express = require('express');
const { ASSETS, stylesheet, scripts } = require('./assets');

const YEAR = 'public, max-age=31536000, immutable';
const statics = express.Router();

statics.get('/css/site.css', (req, res) => res.type('text/css').set('Cache-Control', YEAR).send(stylesheet));
statics.get('/js/:file', (req, res, next) => {
  if (!scripts.has(req.params.file)) return next();
  return res.type('text/javascript').set('Cache-Control', YEAR).send(scripts.get(req.params.file));
});
statics.get('/3d/shapes.bin', (req, res, next) => {
  // Sent as plain text so the compression step, which skips unknown binary types, shrinks it by half.
  res.set({ 'Content-Type': 'text/plain; charset=x-user-defined', 'Cache-Control': YEAR });
  fs.readFile(path.join(ASSETS, '3d', 'shapes.bin'), (err, data) => (err ? next(err) : res.end(data)));
});
statics.use(express.static(ASSETS, {
  index: false,
  fallthrough: false,
  // Pages always ask for ?v=<stamp>, so a year is safe; anything asked for without it gets a week.
  setHeaders: (res) => res.setHeader('Cache-Control', res.req.query.v ? YEAR : 'public, max-age=604800'),
}));

module.exports = { statics, YEAR };
