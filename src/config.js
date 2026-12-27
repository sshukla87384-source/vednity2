'use strict';
/**
 * Business facts and runtime settings in one place. The owner can change the contact details, hours,
 * social links, enquiry email and visit counting at /admin; those are laid over what is written here.
 * Anything that differs between machines comes from environment variables
 * (set them in hPanel > Websites > Manage > Node.js > Environment variables).
 */
const os = require('os');
const path = require('path');

const env = process.env;
const production = env.NODE_ENV === 'production' || Boolean(env.LSNODE_SOCKET);

const site = {
  name: 'Vednity',
  domain: env.SITE_DOMAIN || 'vednity.in',
  origin: (env.SITE_ORIGIN || 'https://vednity.in').replace(/\/$/, ''),
  // Clients of both websites have one account, at vednity.com.
  accounts: `${(env.ACCOUNT_ORIGIN || 'https://vednity.com').replace(/\/$/, '')}/account`,
  phoneDisplay: '+91 95699 99205',
  phoneLink: '+919569999205',
  whatsapp: '919569999205',
  email: 'satyamshuklaofficial@gmail.com',
  // The name on emails the hosting server sends by itself. Answers to them go to `email`.
  mailFrom: env.MAIL_FROM || `hello@${env.SITE_DOMAIN || 'vednity.in'}`,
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
  dataDir: env.DATA_DIR || path.join(os.homedir(), 'vednity-data'),
  // Where vednity.com keeps the accounts. Both websites are on the same server.
  accountsDir: env.ACCOUNTS_DIR || path.join(env.DATA_DIR || path.join(os.homedir(), 'vednity-data'), '..', '..', 'vednity.com', 'vednity-com-data'),
  smtp: {
    host: env.SMTP_HOST || 'smtp.hostinger.com',
    port: Number(env.SMTP_PORT) || 465,
    secure: env.SMTP_SECURE ? env.SMTP_SECURE !== 'false' : true,
    user: env.SMTP_USER || '',
    pass: env.SMTP_PASS || '',
    from: env.SMTP_FROM || env.SMTP_USER || '',
    to: env.LEADS_TO || env.CONTACT_TO || env.SMTP_USER || env.ADMIN_EMAIL || 'satyamshuklaofficial@gmail.com',
  },
  analytics: {
    ga4: /^G-[A-Z0-9]{6,14}$/.test(env.GA4_ID || '') ? env.GA4_ID : '',
    metaPixel: /^\d{8,20}$/.test(env.META_PIXEL_ID || '') ? env.META_PIXEL_ID : '',
  },
  formSecret: env.FORM_SECRET || '',
  // Who signs in to /admin, until the owner changes it there.
  adminEmail: (env.ADMIN_EMAIL || 'satyamshuklaofficial@gmail.com').toLowerCase(),
  // A one-time key that lets the owner choose the admin password. See features/auth.js.
  adminSetup: { key: env.ADMIN_SETUP_KEY || '', expires: env.ADMIN_SETUP_EXPIRES || '' },
};

function whatsappLink(text) {
  const base = `https://wa.me/${site.whatsapp}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

module.exports = { site, settings, whatsappLink };
