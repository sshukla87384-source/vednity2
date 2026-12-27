'use strict';
/**
 * The Work page. Kairi Pop is an invented brand and every page that shows it says so.
 * Client work is added in the admin (/admin/work). It leads this page, and from the third project on
 * it takes the sample's place on the home page.
 */
module.exports = {
  brand: 'Kairi Pop',
  title: 'One brand, on every screen.',
  short: 'Kairi Pop does not exist. We invented a raw-mango soda to show what one team can make, from the can to the checkout.',
  lead: 'Kairi Pop is a raw-mango soda that does not exist. We made it up, then made everything a launch would need: the name, the can, the film, the website, the posts and the ads. One idea, carried across every screen.',
  clients: { title: 'Made for clients.', lead: 'What we did, who it was for, and where you can see it.' },
  parts: [
    { id: 'film', service: 'video-production', title: 'The film', text: 'Seven seconds, no voice-over, one craving. The can, the set and the mangoes are modelled in 3D, so there was no shoot and nothing to reshoot.' },
    { id: 'website', service: 'websites', title: 'The website', text: 'The can is the page. One idea per screen, and the order button never leaves your thumb.' },
    { id: 'app', service: 'web-apps', title: 'The order app', text: 'Screens for the shops that sell it: reorder in three taps, then watch the crate come down the road.' },
    { id: 'posts', service: 'social-media', title: 'The posts', text: 'Three posts from the same set as the film, so the feed, the ad and the can all look like one brand.' },
    { id: 'search', service: 'google-ads', title: 'The search ad', text: 'Someone types what they want at four in the afternoon. The ad answers in their words.' },
    { id: 'can', service: 'branding', title: 'The can', text: 'A name you can shout across a counter, fat letters you can read from the back of the fridge, and three colours that belong to nobody else on the shelf.' },
  ],
};
