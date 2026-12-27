'use strict';
/** The tabs and notices of a client's account. */
const tool = require('../ui/tool');

const { draw } = tool;
const TABS = [
  { id: 'home', href: '/account', label: 'Home', icon: draw('<path d="M4 11.2l8-6.700 8 6.700V19a1 1 0 0 1-1 1h-4.500v-5.500h-5V20H5a1 1 0 0 1-1-1z"/>') },
  { id: 'requests', href: '/account/requests', label: 'Requests', icon: draw('<path d="M4 5.5h16v11H10l-4.500 3.800v-3.800H4z"/><path d="M8 9.500h8M8 12.700h5"/>') },
  { id: 'new', href: '/account/new', label: 'New', icon: draw('<path d="M12 5v14M5 12h14"/>') },
  { id: 'details', href: '/account/details', label: 'You', icon: draw('<circle cx="12" cy="8.300" r="3.800"/><path d="M4.800 20c.700-3.900 3.600-6 7.200-6s6.500 2.100 7.200 6"/>') },
];
const NOTICES = {
  sent: 'We have it. A person answers here within one working day.',
  said: 'Sent. We answer here, and you get an email.',
  slow: 'Not sent. That is a lot of messages in an hour, so try again later or use WhatsApp.',
  agreed: 'Thank you. We have your yes, and write to you about the start.',
  changed: 'The price has just changed. Have another look.',
  saved: 'Saved.',
  password: 'Password changed. Other devices are signed out.',
  link: 'Look in your email. The link to choose a password works for an hour.',
  others: 'Other devices are signed out.',
  device: 'That device is signed out.',
  google: 'Google is joined to your account.',
  ungoogle: 'Google is no longer joined to your account.',
  needpass: 'Set a password first, so you can still get in without Google.',
};
const shell = ({ title, tab, body, notice, waiting = 0 }) => tool.desk({ home: '/account', label: 'Your Vednity account', tabs: TABS, tab, counts: { requests: waiting }, notices: NOTICES, notice, title, body });
module.exports = { ...tool, shell };
