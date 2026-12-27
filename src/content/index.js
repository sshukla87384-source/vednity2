'use strict';
/** All the words on the site. Copy changes happen in this folder; templates live in src/pages. */
module.exports = {
  ...require('./services'),
  ...require('./home'),
  ...require('./audit'),
  work: require('./work'),
  legal: require('./legal'),
};
