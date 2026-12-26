'use strict';
/**
 * Business facts and runtime settings in one place.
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
  phoneDisplay: '+91 95699 99205',
  phoneLink: '+919569999205',
  whatsapp: '919569999205',
  email: 'hello@vednity.com',
  city: 'Lucknow',
  region: 'Uttar Pradesh',
  postalCode: '226001',
  hours: 'Monday to Saturday, 9 am to 7 pm IST',
  // Lucknow is the office address. The work is done for clients anywhere.
  serves: 'Businesses across India and abroad',
  openDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  opens: '09:00',
  closes: '19:00',
  founder: 'Satyam Shukla',
  replyTime: 'one working day',
  // Add real profile links here and they appear in the footer and in search data.
  social: [],
};

const settings = {
  production,
  port: Number(env.PORT) || 3000,
  // Set FORCE_HTTPS=false if the hosting layer already redirects http to https.
  forceHttps: env.FORCE_HTTPS !== 'false',
  // Enquiries are kept outside the app folder so a new deploy never wipes them.
  dataDir: env.DATA_DIR || path.join(os.homedir(), 'vednity-data'),
  smtp: {
    host: env.SMTP_HOST || 'smtp.hostinger.com',
    port: Number(env.SMTP_PORT) || 465,
    secure: env.SMTP_SECURE ? env.SMTP_SECURE !== 'false' : true,
    user: env.SMTP_USER || '',
    pass: env.SMTP_PASS || '',
    from: env.SMTP_FROM || env.SMTP_USER || '',
    to: env.LEADS_TO || env.CONTACT_TO || env.SMTP_USER || '',
  },
  analytics: {
    ga4: /^G-[A-Z0-9]{6,14}$/.test(env.GA4_ID || '') ? env.GA4_ID : '',
    metaPixel: /^\d{8,20}$/.test(env.META_PIXEL_ID || '') ? env.META_PIXEL_ID : '',
  },
  formSecret: env.FORM_SECRET || '',
};

function whatsappLink(text) {
  const base = `https://wa.me/${site.whatsapp}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

module.exports = { site, settings, whatsappLink };
