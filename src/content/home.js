'use strict';
/** Words for the home and About pages, and the questions people ask before they call. */

const hero = {
  title: 'Everything your customer sees, made by one team.',
  lead: 'Vednity runs the ads, shoots the films and builds the website or web app, so every piece says the same thing. We work with businesses across India and worldwide.',
};

/** Start from what the owner says, not from our menu. */
const problems = [
  { said: 'The phone does not ring.', start: 'Google Ads', href: '/services/google-ads', why: 'People are already searching for what you sell. Ads put you in front of them this week, and every call is counted.' },
  { said: 'Competitors show up above us.', start: 'SEO', href: '/services/seo', why: 'Your listing and your pages need work. It is slower than ads, and it keeps paying after the work is done.' },
  { said: 'People visit the site and leave.', start: 'Websites', href: '/services/websites', why: 'More visitors will not fix a page that loses them. Fix the page first, then pay for traffic.' },
  { said: 'Nobody has heard of us.', start: 'Video', href: '/services/video-production', why: 'When people are not searching yet, they have to see you first. A short film shown to the right people does that.' },
  { said: 'We run on spreadsheets.', start: 'Web apps', href: '/services/web-apps', why: 'When the sheet has six tabs and three owners, it is ready to become an app your team and customers can use.' },
  { said: 'We post daily and nothing happens.', start: 'Social media', href: '/services/social-media', why: 'Posting is not a plan. We work out what your customers want to see, and count the enquiries it brings.' },
];

const steps = [
  { when: 'Week 1', title: 'We look first.', text: 'A person audits your website, listing, ads and three competitors. You get the findings in writing and they are yours to keep, whether or not you hire us.' },
  { when: 'Weeks 2 and 3', title: 'We fix what leaks.', text: 'Tracking goes in, so every call, form and WhatsApp click is counted. The worst problems get repaired before anything new starts.' },
  { when: 'Month 2', title: 'We start small.', text: 'Campaigns go live on a budget you set. A short update reaches you every week while they are new.' },
  { when: 'Month 3', title: 'We keep what works.', text: 'What earns gets more budget. What does not gets switched off. You decide, with the numbers in front of you.' },
];

const wonts = [
  { title: 'Lock-in contracts', text: 'Work runs month to month. If we are not earning our fee, you should be free to leave.' },
  { title: 'Mark-up on ad spend', text: 'You pay Google and Meta directly from your own account. Our fee is a separate line you can see.' },
  { title: 'Bought followers', text: 'They do not buy anything from you, and they make the real numbers unreadable.' },
  { title: 'Guaranteed rankings', text: 'Nobody controls Google’s order. Anyone who guarantees it is guessing with your money.' },
  { title: 'Forty-page reports', text: 'You get one page a month, in plain words, with the numbers that matter.' },
  { title: 'Your accounts held back', text: 'Ad accounts, website, domain and data stay in your name from the first day.' },
];

const founder = [
  'Most business owners I meet have paid for marketing at least once and cannot say what it brought them. Not because they are careless. Because nobody showed them.',
  'Vednity exists to fix that. We check before we spend, we count while we spend, and at the end of the month we show you both. If the numbers are bad, you will hear it from us first.',
];

const faqs = [
  { q: 'What does it cost?', a: 'The website check and the full audit are free. After the audit you get a written quote for exactly the work you need. Monthly work runs month to month, and projects are billed in stages. Your ad budget is separate: it goes straight from you to Google or Meta.' },
  { q: 'How soon will I see results?', a: 'Ads can bring enquiries in the first week or two. SEO is slower: Maps results often move within weeks, website rankings usually take three to six months. Your monthly report shows the movement either way.' },
  { q: 'Can you work with us if we are not in India?', a: 'Yes. Websites, web apps, SEO, ads, editing and animation are all done remotely. We agree fixed times to talk that suit your time zone and put everything else in writing.' },
  { q: 'Where can you shoot?', a: 'Anywhere in India. Travel and location costs are written into the quote before you agree to it. If you are abroad, send us your footage or your product and we take it from there.' },
  { q: 'Can you fix a website or app someone else built?', a: 'Yes. Send us the address and what you want changed. We look at how it is built first, then tell you what the change involves before any work starts.' },
  { q: 'How much ad budget do I need?', a: 'Enough to learn from. For most small businesses in India that means a few hundred rupees a day to begin with. After the audit we will tell you plainly if your budget is too small for what you want.' },
  { q: 'Who owns the accounts, files and code?', a: 'You do. Accounts are opened in your name, and finished files and code are handed over. If we stop working together, everything stays with you.' },
];

const needs = ['Not sure yet', 'SEO', 'Google Ads', 'Facebook and Instagram ads', 'Video production', 'YouTube growth', 'Social media', 'Website', 'Web app', 'Branding', 'Full audit'];

module.exports = { hero, problems, steps, wonts, founder, faqs, needs };
