'use strict';
/** The tabs and notices of a client's account. */
const tool = require('../ui/tool');

const { draw } = tool;
const TABS = [
  { id: 'requests', href: '/account', label: 'Requests', icon: draw('<path d="M4 5.5h16v11H10l-4.500 3.800v-3.800H4z"/><path d="M8 9.500h8M8 12.700h5"/>') },
  { id: 'new', href: '/account/new', label: 'New request', icon: draw('<path d="M12 5v14M5 12h14"/>') },
  { id: 'details', href: '/account/details', label: 'Details', icon: draw('<circle cx="12" cy="8.300" r="3.800"/><path d="M4.800 20c.700-3.900 3.600-6 7.200-6s6.500 2.100 7.200 6"/>') },
];
const NOTICES = {
  sent: 'We have it. A person replies within one working day.',
  said: 'Sent. We answer here, and by email if yours is confirmed.',
  saved: 'Saved.',
  password: 'Password changed. Other devices are signed out.',
  others: 'Other devices are signed out.',
  confirmed: 'Your email is confirmed. Thank you.',
  asked: 'Sent. Look in your email, and in spam too.',
};
const shell = ({ title, tab, body, notice, waiting = 0 }) => tool.desk({ home: '/account', label: 'Your Vednity account', tabs: TABS, tab, counts: { requests: waiting }, notices: NOTICES, notice, title, body });
module.exports = { ...tool, shell };
