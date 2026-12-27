'use strict';
/**
 * Vednity website. Start with `npm start`; see README.md for how the project is laid out.
 *
 *   src/content   the words
 *   src/pages     one template per page
 *   src/ui        pieces the pages share
 *   src/features  the website check and enquiries
 *   src/server    routes, headers and files
 */
const { settings } = require('./src/config');
const app = require('./src/server/app');

// Tests start their own listener; everywhere else the app listens straight away.
// (No `require.main` guard: Hostinger loads this file through its own launcher.)
if (process.env.NODE_ENV !== 'test') {
  const server = app.listen(settings.port, () => console.log(`Vednity site ready on port ${settings.port} (${settings.production ? 'production' : 'development'})`));
  // The record that lets Gmail check our signature belongs in the DNS. The key itself never leaves the data folder.
  setTimeout(() => require('./src/features/mail').ready() && require('./src/features/mail').atStart().catch((err) => console.error('[mail]', err && err.message)), 1500).unref();
  // Client accounts live with vednity.com. This says whether its data folder can be reached from here.
  setTimeout(() => { const fs = require('fs'); const path = require('path'); const other = path.join(settings.dataDir, '..', '..', 'vednity.com', 'vednity-com-data'); let state = 'cannot be reached'; try { fs.accessSync(other, fs.constants.R_OK | fs.constants.W_OK); state = `can be read and written (${fs.readdirSync(other).length} files)`; } catch (err) { state += ` (${err.code})`; } console.log(`[accounts] the data folder of vednity.com ${state}; own folder ${settings.dataDir}`); }, 800).unref();
  server.keepAliveTimeout = 65000;
  server.headersTimeout = 66000;
  for (const signal of ['SIGTERM', 'SIGINT']) {
    process.on(signal, () => {
      server.close(() => process.exit(0));
      setTimeout(() => process.exit(0), 5000).unref();
    });
  }
}
process.on('unhandledRejection', (err) => console.error('[unhandledRejection]', err));

module.exports = app;
