'use strict';
/** The tabs and notices of a client's account. */
const tool = require('../ui/tool');

const { draw } = tool;
const TABS = [
  { id: 'requests', href: '/account', label: 'Home', icon: draw('<path d="M4 11.2 12 4.500l8 6.700V19.500h-5.600v-5.200H9.600v5.200H4z"/>') },
  { id: 'new', href: '/account/new', label: 'New request', icon: draw('<path d="M12 5v14M5 12h14"/>') },
  { id: 'details', href: '/account/details', label: 'Details', icon: draw('<circle cx="12" cy="8.300" r="3.800"/><path d="M4.800 20c.700-3.900 3.600-6 7.200-6s6.500 2.100 7.200 6"/>') },
];
const NOTICES = {
  sent: 'We have it. A person replies within one working day.',
  said: 'Sent. We answer here and by email.',
  saved: 'Saved.',
  password: 'Your new password is saved. Other devices are signed out.',
  others: 'Other devices are signed out.',
};
/** Who is signed in, at the end of the bar. It leads to their details. */
const badge = (person) => tool.html`<a class="me" href="/account/details" ><i aria-hidden="true">${person.name.trim().charAt(0).toUpperCase()}</i><span>${person.name.trim().split(/\s+/)[0]}</span><span class="only-read">, your details</span></a>`;
const shell = ({ title, tab, body, notice, waiting = 0, person }) => tool.desk({ badge: person ? badge(person) : '', home: '/account', label: 'Your Vednity account', tabs: TABS, tab, counts: { requests: waiting }, notices: NOTICES, notice, title, body });
module.exports = { ...tool, shell };
