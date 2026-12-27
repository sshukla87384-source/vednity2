'use strict';
/**
 * The nine services, in three groups. Each group has one colour, used everywhere that group appears.
 * To add a service: add it here, put its slug in a group, and add an image at assets/img/services/<slug>.webp.
 */

const groups = [
  { id: 'found', name: 'Get found', line: 'People search, scroll and compare. We put you where they are looking, and count what it brings.', slugs: ['seo', 'google-ads', 'meta-ads'] },
  { id: 'watched', name: 'Get watched', line: 'Ad films, reels and channels that people watch to the end. Shot anywhere in India, edited for clients anywhere.', slugs: ['video-production', 'youtube-growth', 'social-media'] },
  { id: 'chosen', name: 'Get chosen', line: 'Websites, web apps and a brand people trust enough to buy from. Built remotely for clients anywhere.', slugs: ['websites', 'web-apps', 'branding'] },
];

const services = [
  {
    slug: 'seo',
    mention: 'SEO',
    need_label: 'SEO',
    name: 'SEO',
    longName: 'Search engine optimisation',
    promise: 'Be the business people find when they search.',
    purpose: 'Showing up on Google and Maps when someone searches for what you sell.',
    reports: 'Where you rank, and the calls and enquiries that came from search.',
    intro: 'For businesses whose customers search before they buy: clinics, colleges, property, restaurants, software, and shops with or without a counter.',
    blocks: [
      {
        title: 'In the first month',
        items: [
          'Fix what stops Google reading your site: slow pages, broken links, missing titles.',
          'Complete your Google Business Profile: categories, photos, timings, services, the lot.',
          'Pick the 20 to 30 searches worth winning, in the languages your customers use, and give each one a page.',
          'Connect Search Console and call tracking so we can see what works.',
        ],
      },
      {
        title: 'Every month after',
        items: [
          'Write or rewrite pages for the searches on the list.',
          'Get you listed and linked in the places that matter to your customers.',
          'Help you ask happy customers for Google reviews, with a short link and a script.',
          'Check every ranking, and repair what slipped.',
        ],
      },
    ],
    report: [
      'Your position for each search on the list',
      'Clicks and calls from Google Search and Maps',
      'Enquiries that started with a search',
    ],
    need: [
      'Access to your website and your Google Business Profile',
      'Twenty minutes a month to answer questions about your business',
    ],
    timeline: 'Maps results often move within weeks. Website rankings usually take three to six months of steady work. Anyone promising faster is selling something else.',
    faqs: [
      { q: 'Can you guarantee the first position on Google?', a: 'No, and nobody honestly can. Google decides the order. What we can promise is the work, and a report that shows whether it is moving you up.' },
      { q: 'Do I need a blog?', a: 'Only if people search for questions you can answer. A few useful pages beat fifty thin ones.' },
    ],
    metaTitle: 'SEO services, India and worldwide | Vednity',
    metaDescription: 'SEO for businesses in India and abroad: technical fixes, Google Business Profile, content and reviews, with a monthly report on rankings and enquiries.',
  },
  {
    slug: 'google-ads',
    mention: 'Google Ads',
    need_label: 'Google Ads',
    name: 'Google Ads',
    longName: 'Google Ads management',
    promise: 'Be first when someone is ready to buy.',
    purpose: 'Enquiries this month from people already searching for what you do.',
    reports: 'Spend, enquiries, and what each enquiry cost.',
    intro: 'For businesses that need enquiries this month, not in six. Search ads put you in front of people at the moment they are looking.',
    blocks: [
      {
        title: 'In the first month',
        items: [
          'Open the ad account in your name, on your card, so it is always yours.',
          'Set up tracking for calls, forms and WhatsApp clicks before any money is spent.',
          'Write ads for searches that show buying intent, and block the ones that waste money.',
          'Build or repair the page the ad leads to. A good ad on a bad page is a donation to Google.',
        ],
      },
      {
        title: 'Every month after',
        items: [
          'Read the actual search terms every week and block the useless ones.',
          'Test new ads against the current best.',
          'Move budget towards the campaigns with the cheapest enquiries.',
          'Switch off what does not pay, even if it was our idea.',
        ],
      },
    ],
    report: ['Amount spent', 'Enquiries received', 'Cost per enquiry', 'Search terms we blocked, and why'],
    need: [
      'A daily budget you are comfortable testing with',
      'Someone who answers the phone. Missed calls are the most expensive part of any campaign.',
    ],
    timeline: 'Enquiries can start in the first week. Expect the cost per enquiry to keep falling for the first two months as we learn what works in your market.',
    faqs: [
      { q: 'How much should I spend on ads?', a: 'Start with an amount you can afford to learn with for two months. After the audit we will tell you plainly if it is too small for your market, rather than take it and hope.' },
      { q: 'Who pays Google?', a: 'You do, directly from your own account. Our fee is separate and never hidden inside the ad spend.' },
    ],
    metaTitle: 'Google Ads management, India and worldwide | Vednity',
    metaDescription: 'Search, Maps and YouTube campaigns set up in your own account, tracked properly, and reported as spend, enquiries and cost per enquiry.',
  },
  {
    slug: 'meta-ads',
    mention: 'Meta Ads',
    need_label: 'Facebook and Instagram ads',
    name: 'Meta Ads',
    longName: 'Facebook and Instagram ads',
    promise: 'Reach people before they start searching.',
    purpose: 'Demand for things people want the moment they see them.',
    reports: 'Spend, leads, cost per lead, and which creative won.',
    intro: 'For things people do not search for but want when they see them: fashion, food, events, courses, new property projects, anything visual.',
    blocks: [
      {
        title: 'In the first month',
        items: [
          'Install the Pixel and Conversions API so results are measured, not guessed.',
          'Build audiences from your existing customers and people like them.',
          'Produce four to six ad creatives: reels, carousels and stills.',
          'Send leads where you answer fastest: a form, a call, or straight into WhatsApp.',
        ],
      },
      {
        title: 'Every month after',
        items: [
          'Fresh creatives, because ads tire quickly.',
          'New audiences and offers tested against the best performers.',
          'A check on lead quality with you, not just lead count.',
        ],
      },
    ],
    report: [
      'Amount spent',
      'Leads and cost per lead',
      'The creative and audience that performed best',
      'How many leads turned into real conversations',
    ],
    need: [
      'Photos or videos of your product or place. Phone footage is fine to start.',
      'Someone to reply to leads within the hour. Speed matters more than polish.',
    ],
    timeline: 'Leads usually start within days. Getting the quality right takes three to four weeks of tuning.',
    faqs: [
      { q: 'Facebook or Instagram: which one?', a: 'Usually both, from one campaign, and the numbers decide where the budget goes. We do not pick a favourite before the data does.' },
      { q: 'I boosted posts and got nothing. Is this different?', a: 'Yes. A boost buys views. A proper campaign is built around a result you choose, such as a lead or a WhatsApp chat, and is judged on that.' },
    ],
    metaTitle: 'Facebook and Instagram ads management | Vednity',
    metaDescription: 'Meta ad campaigns with proper tracking, fresh creatives every month, and a monthly report on spend, leads, cost per lead and what worked.',
  },
  {
    slug: 'social-media',
    mention: 'social media',
    need_label: 'Social media',
    name: 'Social media',
    longName: 'Social media management',
    promise: 'Look alive, look trustworthy, get messages.',
    purpose: 'Looking cared-for when people check you out before they call.',
    reports: 'What went out, who saw it, and the messages it brought.',
    intro: 'For businesses whose customers look at Instagram before they pick up the phone. An empty or abandoned page costs you enquiries you never hear about.',
    blocks: [
      {
        title: 'In the first month',
        items: [
          'Tidy your profiles: bio, highlights, contact buttons and links.',
          'Agree a content plan built on what you sell and what customers ask you.',
          'Shoot or design the first month of posts and reels.',
        ],
      },
      {
        title: 'Every month after',
        items: [
          'A fixed number of posts and reels, agreed before the month begins.',
          'Festival and offer creatives planned ahead, not at nine the night before.',
          'Comments and messages handled, if you want us to.',
        ],
      },
    ],
    report: [
      'What was published',
      'Reach and profile visits',
      'Messages and enquiries received',
      'Followers gained, which is the least important number here',
    ],
    need: ['Access to your pages', 'One person we can ask for photos, prices and approvals'],
    timeline: 'A profile looks cared-for within a month. A following that buys from you takes three to six months of steady posting.',
    faqs: [
      { q: 'How many posts a month?', a: 'We agree a number before the month starts and stick to it. More posts are not better when there is nothing to say.' },
      { q: 'Can you get me followers quickly?', a: 'We can, and we will not. Bought followers do not buy anything, and they make your real numbers impossible to read.' },
    ],
    metaTitle: 'Social media marketing and management | Vednity',
    metaDescription: 'Planned posts and reels, tidy profiles and handled messages, with a monthly report on reach, visits and enquiries.',
  },
  {
    slug: 'video-production',
    mention: 'video',
    need_label: 'Video production',
    name: 'Video',
    longName: 'Video production and ad films',
    promise: 'Ads and films people watch to the end.',
    purpose: 'Ad films, reels and edits that hold attention and say one thing clearly.',
    reports: 'Files delivered on the agreed dates, and how the film did where it ran.',
    intro: 'For brands that need to be seen moving: a product launch, a festival offer, a founder telling the story, a twenty-second ad for TV or YouTube.',
    blocks: [
      {
        title: 'What we make',
        items: [
          'Brand and product ad films, for digital and for television.',
          'YouTube ads in every length, from six-second bumpers to longer stories.',
          'Short films and brand stories.',
          'Reels and Shorts cut for the phone, with captions people can follow without sound.',
          'Editing of footage you already have, wherever you are: cuts, colour, sound, titles and subtitles.',
          'Animation and motion graphics that need no shoot at all.',
        ],
      },
      {
        title: 'How a shoot goes',
        items: [
          'A one-page script and shot list that you approve before anything is booked.',
          'A shoot at your place of business or on location anywhere in India, with the crew the script needs and no more.',
          'A first cut, then rounds of changes agreed before we start.',
          'Final files in every size you need: TV, YouTube, Instagram and WhatsApp.',
        ],
      },
    ],
    report: [
      'Files delivered, on the dates we agreed',
      'If we also run it as an ad: views, watch time and cost per view',
      'Enquiries or sales the film brought',
    ],
    need: [
      'A clear idea of who the film is for and what they should do after watching',
      'Access to the product, the place and the people we are filming',
      'One person who can approve the script and the cuts',
    ],
    timeline: 'A simple edit takes days. A scripted ad film usually takes two to four weeks from script to final file, depending on the shoot.',
    faqs: [
      { q: 'Can you just edit footage we already shot?', a: 'Yes. Send what you have and tell us where it will run. We will tell you honestly whether the footage can carry it or something needs to be shot again.' },
      { q: 'Where do you shoot?', a: 'Anywhere in India. Travel and location costs are written into the quote before you agree to it. Editing, animation and motion graphics need no shoot, so we do those for clients in any country.' },
      { q: 'Do you make ads for TV as well as online?', a: 'Yes. The same film is delivered in broadcast format for television and in the sizes YouTube and Instagram need.' },
    ],
    metaTitle: 'Video production, ad films and editing | Vednity',
    metaDescription: 'Ad films, TV and YouTube ads, short films, reels and editing. We shoot anywhere in India and edit for clients worldwide, on dates you can hold us to.',
  },
  {
    slug: 'youtube-growth',
    mention: 'YouTube growth',
    need_label: 'YouTube growth',
    name: 'YouTube growth',
    longName: 'YouTube channel growth',
    promise: 'A channel that grows on purpose.',
    purpose: 'Turning a channel into steady views, subscribers and enquiries.',
    reports: 'Views, watch time, subscribers, and what each video brought.',
    intro: 'For businesses, creators and teachers who post on YouTube and want it to lead somewhere: more viewers, more subscribers, more enquiries.',
    blocks: [
      {
        title: 'In the first month',
        items: [
          'Audit the channel: what people click, where they stop watching, what they search for.',
          'Fix the foundations: channel page, playlists, descriptions, end screens and links.',
          'Plan the next videos around topics your audience is already looking for.',
          'Set a publishing rhythm you can actually keep.',
        ],
      },
      {
        title: 'Every month after',
        items: [
          'Titles and thumbnails tested, because that is where most views are won or lost.',
          'Editing, captions, and Shorts cut from each long video.',
          'Descriptions, chapters and tags written for search.',
          'A review of what worked, and a plan that follows it.',
        ],
      },
    ],
    report: [
      'Views and watch time',
      'How often a thumbnail gets clicked',
      'Subscribers gained',
      'Enquiries or sales that came from the channel',
    ],
    need: [
      'Manager access to the channel',
      'Raw footage, or your time on camera. We can also record with you.',
    ],
    timeline: 'Better titles and thumbnails can lift views within weeks. A channel that keeps growing usually takes three to six months of steady publishing.',
    faqs: [
      { q: 'Can you get me subscribers fast?', a: 'Not the kind worth having. Bought subscribers do not watch, and YouTube notices. We grow the channel with videos people choose to click.' },
      { q: 'Do I have to be on camera?', a: 'No. Screen recordings, voice-overs, product footage and animation all work. We will suggest the format that suits your subject and your comfort.' },
    ],
    metaTitle: 'YouTube channel growth services | Vednity',
    metaDescription: 'Channel audits, video planning, editing, thumbnails and Shorts for businesses and creators, reported as views, watch time, subscribers and enquiries.',
  },
  {
    slug: 'websites',
    mention: 'websites',
    need_label: 'Website',
    name: 'Websites',
    longName: 'Website design and development',
    promise: 'A website that loads fast and brings enquiries.',
    purpose: 'Fast websites that bring enquiries, and edits to the one you already have.',
    reports: 'Visitors, enquiries per 100 visitors, and load time.',
    intro: 'For businesses with no website, a slow one, or one that looks fine and brings nothing. And for teams anywhere who need an existing site changed, sped up or repaired.',
    blocks: [
      {
        title: 'How a build goes',
        items: [
          'Words first: what you sell, who it is for, what it costs and how to reach you.',
          'Designed for the phone first, because that is where your customers are.',
          'Built to load in under two seconds on a mobile connection. That is the target we test against.',
          'Calls, WhatsApp, short forms and maps placed where a thumb can reach them.',
          'Analytics installed so the site reports for itself from day one.',
        ],
      },
      {
        title: 'Edits to a site you already have',
        items: [
          'New pages, redesigns, speed fixes and bug fixes, even if someone else built it.',
          'All of it done remotely, wherever you are. You see each change on a test link before it goes live.',
        ],
      },
      {
        title: 'After launch',
        items: [
          'Hosting, backups and security updates looked after.',
          'Small changes handled quickly.',
          'A monthly look at where visitors leave, and a fix for the worst page.',
        ],
      },
    ],
    report: ['Visitors', 'Enquiries per 100 visitors', 'Load time on mobile', 'The pages people leave from'],
    need: ['Your logo, photos and price list, in whatever state they are in', 'One person who can approve things'],
    timeline: 'A small business website takes two to four weeks from content to launch. Larger sites take longer, and get a written schedule before work starts. A small change to an existing site is usually done in days.',
    faqs: [
      { q: 'Will I be able to edit it myself?', a: 'Yes, if you want to. We set up simple editing for the parts that change, such as prices, photos and offers, and show you how.' },
      { q: 'Who owns the website?', a: 'You do: the domain, the hosting account, the design and the code.' },
      { q: 'Can you work on a website someone else built?', a: 'Yes. Send us the address and what you want changed. We look at how it is built first, then tell you what the change involves before any work starts.' },
    ],
    metaTitle: 'Website design, development and edits | Vednity',
    metaDescription: 'Fast, phone-first websites, and edits to the site you already have. Built remotely for businesses across India and worldwide.',
  },
  {
    slug: 'web-apps',
    mention: 'web apps',
    need_label: 'Web app',
    name: 'Web apps',
    longName: 'Web apps and online tools',
    promise: 'Software your team and customers will use.',
    purpose: 'Booking systems, dashboards, portals and online stores, built to a written brief.',
    reports: 'Who uses it, what they finish, and where they give up.',
    intro: 'For businesses that have outgrown spreadsheets and WhatsApp messages. And for teams anywhere with an idea that needs building.',
    blocks: [
      {
        title: 'What we build',
        items: [
          'Booking and appointment systems.',
          'Customer portals and dashboards.',
          'Online stores and order management.',
          'Internal tools that replace a spreadsheet.',
          'New features and fixes for an app you already have.',
        ],
      },
      {
        title: 'How a build goes',
        items: [
          'A written brief first: who uses it, what they do in it, and what it must connect to.',
          'Clickable screens you can try before any code is written.',
          'Built in short stages. You use each stage on a test link before we start the next.',
          'Sign-in, payments and notifications set up through services in your name.',
        ],
      },
      {
        title: 'After launch',
        items: [
          'Hosting, backups and security updates looked after.',
          'Changes and new features, quoted before work starts.',
          'A monthly look at where people get stuck, and a fix for the worst screen.',
        ],
      },
    ],
    report: ['People using it', 'What they finish, and where they stop', 'Speed and errors'],
    need: [
      'A plain description of the job the app has to do',
      'Someone who will use it every day and can tell us when it gets in the way',
    ],
    timeline: 'It depends on the brief. You get a written schedule, with a date for each stage, before work starts.',
    faqs: [
      { q: 'Who owns the code?', a: 'You do, along with the hosting account, the domain and the data.' },
      { q: 'Can you take over an app someone else built?', a: 'Usually, yes. We read the code first and tell you in writing what we found and what we would change, before you commit to anything.' },
      { q: 'Do we have to be in India?', a: 'No. Web apps are built remotely. We agree fixed times to talk that suit your time zone, and everything else is written down.' },
    ],
    metaTitle: 'Web app development, India and worldwide | Vednity',
    metaDescription: 'Booking systems, dashboards, customer portals and online stores, built remotely in short stages you can try on a test link. India and worldwide.',
  },
  {
    slug: 'branding',
    mention: 'branding',
    need_label: 'Branding',
    name: 'Branding',
    longName: 'Branding and creative',
    promise: 'A name, a logo and a look people remember.',
    purpose: 'An identity customers recognise on a board, a box or a phone.',
    reports: 'The files, on the dates we agreed.',
    intro: 'For new businesses, and for old ones whose logo was made in a hurry.',
    blocks: [
      {
        title: 'What you get',
        items: [
          'Positioning: who you are for and why you, in one sentence you can say out loud.',
          'Name and tagline options, if you need them.',
          'Logo, colours and typefaces, with simple rules for using them.',
          'The things you will actually print and post: visiting cards, signboard, packaging, social templates.',
        ],
      },
      {
        title: 'Ongoing creative, if you need it',
        items: [
          'Campaign and festival creatives in your brand style.',
          'Menus, brochures, catalogues and WhatsApp catalogue covers.',
        ],
      },
    ],
    report: ['This is project work, so there is no monthly report', 'You get the files on the dates we agreed', 'Everything we hand over is yours'],
    need: [
      'An honest conversation about what you want to be known for',
      'Examples of brands you like, and ones you do not',
    ],
    timeline: 'Two to four weeks for an identity. Longer when packaging is involved.',
    faqs: [
      { q: 'Do I get the original files?', a: 'Yes. Editable source files, plus ready-to-use versions for print and screen.' },
      { q: 'Can you redesign just my logo?', a: 'Yes, though we will ask what the logo needs to do first. Sometimes the fix is the signboard, not the symbol.' },
    ],
    metaTitle: 'Branding and logo design | Vednity',
    metaDescription: 'Positioning, naming, logo and the things you actually print and post, delivered as files you own, on agreed dates.',
  },
];

const bySlug = (slug) => services.find((service) => service.slug === slug);
const groupOf = (slug) => groups.find((group) => group.slugs.includes(slug));

module.exports = { services, groups, bySlug, groupOf };
