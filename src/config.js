'use strict';
/**
 * Business facts and runtime settings in one place. The owner can change the contact details, hours,
 * social links, enquiry email and visit counting at /admin; those are laid over what is written here.
 * Anything that differs between machines comes from environment variables
 * (set them in hPanel > Websites > Manage > Node.js > Environment variables).
 */
const fs = require('fs');
const os = require('os');
const path = require('path');

/**
 * Client accounts are one system for vednity.in and vednity.com, and people sign in at vednity.com. The part of
 * this app they need also runs inside the vednity.com app (see src/portal.js). There a file `portal.json` lies
 * beside it, and what it says comes before that website's own environment.
 */
const portal = (() => { try { return JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'portal.json'), 'utf8')); } catch { return null; } })();
const fromHost = ['NODE_ENV', 'LSNODE_SOCKET', 'FORCE_HTTPS', 'ADMIN_EMAIL', 'SENDMAIL_PATH', 'GOOGLE_CLIENT_ID'];
const env = portal ? { ...Object.fromEntries(fromHost.map((name) => [name, process.env[name]])), ...portal.env, ...Object.fromEntries(Object.entries(process.env).filter(([name]) => name.startsWith('PORTAL_')).map(([name, value]) => [name.slice(7), value])) } : process.env;
const beside = (file) => path.join(os.homedir(), file);
const production = env.NODE_ENV === 'production' || Boolean(env.LSNODE_SOCKET);

const OWNER = 'satyamshuklaofficial@gmail.com';

const site = {
  name: 'Vednity',
  domain: env.SITE_DOMAIN || 'vednity.in',
  origin: (env.SITE_ORIGIN || 'https://vednity.in').replace(/\/$/, ''),
  // Where clients sign in, and where the owner looks after them.
  accounts: (env.ACCOUNT_ORIGIN || (production ? 'https://vednity.com' : env.SITE_ORIGIN || 'https://vednity.in')).replace(/\/$/, ''),
  desk: (env.ADMIN_ORIGIN || env.SITE_ORIGIN || 'https://vednity.in').replace(/\/$/, ''),
  // Pages the account area links to. vednity.com has its own policies.
  links: { terms: '/terms', privacy: '/privacy', refunds: '/refunds', check: '/check', report: '/#report', ...(portal && portal.links) },
  phoneDisplay: '+91 95699 99205',
  phoneLink: '+919569999205',
  whatsapp: '919569999205',
  email: OWNER,
  city: 'Lucknow',
  region: 'Uttar Pradesh',
  postalCode: '226001',
  // `hours` and `daysText` are written out from the three lines below by features/details.js.
  // Lucknow is the office address. The work is done for clients anywhere.
  serves: 'Businesses across India and abroad',
  openDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  opens: '09:00',
  closes: '19:00',
  hours: '',
  daysText: '',
  founder: 'Satyam Shukla',
  replyTime: 'one working day',
  // Profile links are added in the admin; they appear in the footer and in search data.
  social: [],
};

const settings = {
  production,
  port: Number(env.PORT) || 3000,
  // Set FORCE_HTTPS=false if the hosting layer already redirects http to https.
  forceHttps: env.FORCE_HTTPS !== 'false',
  // Enquiries are kept outside the app folder so a new deploy never wipes them.
  dataDir: env.DATA_DIR || beside(portal ? portal.data : 'vednity-data'),
  // Inside vednity.com the accounts of both websites are one folder. Never start a second one by mistake.
  onlyThatDir: Boolean(portal),
  keyFile: env.KEY_FILE || (portal ? beside(portal.key) : ''),
  assets: portal ? '/account/assets' : '/assets',
  smtp: {
    host: env.SMTP_HOST || 'smtp.hostinger.com',
    port: Number(env.SMTP_PORT) || 465,
    secure: env.SMTP_SECURE ? env.SMTP_SECURE !== 'false' : true,
    user: env.SMTP_USER || '',
    pass: env.SMTP_PASS || '',
    from: env.SMTP_FROM || env.SMTP_USER || '',
    to: env.LEADS_TO || env.CONTACT_TO || env.SMTP_USER || (env.ADMIN_EMAIL || OWNER).toLowerCase(),
  },
  // While no mailbox is saved, emails leave through the server's own mail program, from this address.
  // SENDMAIL_PATH names another program; "off" sends nothing.
  sender: env.MAIL_FROM || `hello@${env.SITE_DOMAIN || 'vednity.in'}`,
  sendmail: env.SENDMAIL_PATH === 'off' ? '' : env.SENDMAIL_PATH || (production ? 'auto' : ''),
  // "Continue with Google". The client ID is public: it stands in the address of Google's page. There is no secret.
  google: { id: env.GOOGLE_CLIENT_ID === undefined ? '593820440763-5091uatem97pgabr0d72gj9gu9lfqthm.apps.googleusercontent.com' : env.GOOGLE_CLIENT_ID },
  analytics: {
    ga4: /^G-[A-Z0-9]{6,14}$/.test(env.GA4_ID || '') ? env.GA4_ID : '',
    metaPixel: /^\d{8,20}$/.test(env.META_PIXEL_ID || '') ? env.META_PIXEL_ID : '',
  },
  formSecret: env.FORM_SECRET || '',
  // Who signs in to /admin, until the owner changes it there.
  adminEmail: (env.ADMIN_EMAIL || OWNER).toLowerCase(),
  // A one-time key that lets the owner choose the admin password. See features/auth.js.
  adminSetup: { key: env.ADMIN_SETUP_KEY || '', expires: env.ADMIN_SETUP_EXPIRES || '' },
};

function whatsappLink(text) {
  const base = `https://wa.me/${site.whatsapp}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

module.exports = { site, settings, whatsappLink };
