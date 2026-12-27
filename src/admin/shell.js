'use strict';
/** The admin's tabs and notices. The frame itself is shared with client accounts: src/ui/tool.js. */
const tool = require('../ui/tool');

const { draw } = tool;
const TABS = [
  { id: 'enquiries', href: '/admin', label: 'Enquiries', icon: draw('<path d="M4 5.5h16v11H10l-4.5 3.8v-3.8H4z"/><path d="M8 9.5h8M8 12.7h5"/>') },
  { id: 'clients', href: '/admin/clients', label: 'Clients', icon: draw('<circle cx="9" cy="8.6" r="3.3"/><path d="M3.2 19c.5-3.4 2.900-5.200 5.800-5.200s5.300 1.800 5.800 5.200"/><path d="M15.600 5.700a3.200 3.200 0 0 1 0 5.900M17.600 14.300c1.800.700 2.900 2.300 3.200 4.700"/>') },
  { id: 'work', href: '/admin/work', label: 'Work', icon: draw('<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><path d="M4 16l4.5-4.3 3.4 3.1 3-2.6 5 4.4"/><circle cx="15.8" cy="9" r="1.2"/>') },
  { id: 'site', href: '/admin/site', label: 'Site', icon: draw('<path d="M4 7.5h9M18 7.5h2M4 16.5h2M11 16.5h9"/><circle cx="15.5" cy="7.5" r="2.3"/><circle cx="8.5" cy="16.5" r="2.3"/>') },
  { id: 'account', href: '/admin/account', label: 'Account', icon: draw('<circle cx="12" cy="8.3" r="3.8"/><path d="M4.8 20c.7-3.900 3.600-6 7.200-6s6.500 2.100 7.200 6"/>') },
];
const NOTICES = {
  saved: 'Saved. The website shows it now.',
  noted: 'Saved.',
  sent: 'Sent. They see it in their account.',
  erased: 'Erased.',
  restored: 'Moved to your enquiries.',
  published: 'Saved. It is on your Work page now.',
  hidden: 'Saved. Visitors cannot see it yet.',
  front: 'It is first on your Work page now.',
  email: 'Saved. Use the new email the next time you sign in.',
  password: 'Password changed. Other devices are signed out.',
  others: 'Other devices are signed out.',
  priced: 'Sent. They see the price in their account and by email.',
  noprice: 'Not sent. Write an amount and what it covers.',
  google: 'Saved.',
  ungoogle: 'Off. The Google button is gone from the sign-in page.',
  mail: 'Mailbox saved. Send yourself a test to be sure.',
  unmailed: 'Mailbox removed. Emails leave through the server again.',
  blocked: 'Closed. They are signed out and cannot sign in.',
  unblocked: 'Opened again. They can sign in.',
};
/** `fresh`: how many new things wait under Enquiries. */
const shell = ({ title, tab, body, notice, fresh = 0 }) => tool.desk({ home: '/admin', label: 'Vednity admin', tabs: TABS, tab, counts: { enquiries: fresh }, notices: NOTICES, notice, title, body, manifest: '/admin/app.webmanifest' });

module.exports = { ...tool, shell };
