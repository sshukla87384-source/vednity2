'use strict';
/**
 * All the words on the site live here, so copy can change without touching
 * templates. Keep sentences plain and specific; this file is the brand voice.
 */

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
    intro: 'For businesses whose customers search before they buy: clinics, coaching institutes, property dealers, restaurants, and shops with or without a counter.',
    blocks: [
      {
        title: 'In the first month',
        items: [
          'Fix what stops Google reading your site: slow pages, broken links, missing titles.',
          'Complete your Google Business Profile: categories, photos, timings, services, the lot.',
          'Pick the 20 to 30 searches worth winning, in English and in Hindi, and give each one a page.',
          'Connect Search Console and call tracking so we can see what works.',
        ],
      },
      {
        title: 'Every month after',
        items: [
          'Write or rewrite pages for the searches on the list.',
          'Get you listed and linked in the places that matter locally.',
          'Help you ask happy customers for Google reviews, with a short link and a script.',
          'Check every ranking, and repair what slipped.',
        ],
      },
    ],
    statement: [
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
      { q: 'Can you guarantee the first position on Google?', a: 'No, and nobody honestly can. Google decides the order. What we can promise is the work, and a statement that shows whether it is moving you up.' },
      { q: 'Do I need a blog?', a: 'Only if people search for questions you can answer. A few useful pages beat fifty thin ones.' },
    ],
    metaTitle: 'SEO services, India and worldwide | Vednity',
    metaDescription: 'SEO for businesses in India and abroad: technical fixes, Google Business Profile, content and reviews, with a monthly statement of rankings and enquiries.',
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
          'Set up tracking for calls, forms and WhatsApp clicks before a rupee is spent.',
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
    statement: ['Amount spent', 'Enquiries received', 'Cost per enquiry', 'Search terms we blocked, and why'],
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
    statement: [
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
    metaDescription: 'Meta ad campaigns with proper tracking, fresh creatives every month, and a statement that shows spend, leads, cost per lead and what worked.',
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
    statement: [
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
    metaDescription: 'Planned posts and reels, tidy profiles and handled messages, with a monthly statement of reach, visits and enquiries.',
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
    statement: [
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
    statement: [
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
    longName: 'Websites and web apps',
    promise: 'A website that loads fast and brings enquiries.',
    purpose: 'Fast websites and web apps, and changes to the one you already have.',
    reports: 'Visitors, enquiries per 100 visitors, and load time.',
    intro: 'For businesses with no website, a slow one, or one that looks fine and brings nothing. And for teams anywhere who need a web app built or an existing site changed.',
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
        title: 'Web apps, and work on a site you already have',
        items: [
          'Web apps built to a written brief: booking systems, dashboards, customer portals and online stores.',
          'Changes to an existing website: new pages, redesigns, speed fixes and bug fixes, even if someone else built it.',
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
    statement: ['Visitors', 'Enquiries per 100 visitors', 'Load time on mobile', 'The pages people leave from'],
    need: ['Your logo, photos and price list, in whatever state they are in', 'One person who can approve things'],
    timeline: 'A small business website takes two to four weeks from content to launch. Online stores and web apps take longer, and get a written schedule before work starts. A small change to an existing site is usually done in days.',
    faqs: [
      { q: 'Will I be able to edit it myself?', a: 'Yes, if you want to. We set up simple editing for the parts that change, such as prices, photos and offers, and show you how.' },
      { q: 'Who owns the website?', a: 'You do: the domain, the hosting account, the design and the code.' },
      { q: 'Can you work on a website someone else built?', a: 'Yes. Send us the address and what you want changed. We look at how it is built first, then tell you what the change involves before any work starts.' },
    ],
    metaTitle: 'Website and web app development | Vednity',
    metaDescription: 'Fast, phone-first websites and web apps, and changes to the site you already have. Built remotely for businesses across India and abroad.',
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
    statement: ['This is project work, so there is no monthly statement. You get the files on the dates we agreed, and they are yours.'],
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

const steps = [
  {
    when: 'Week 1',
    title: 'We look before we touch anything.',
    text: 'A person audits your website, your Google listing, any ad accounts and three competitors. You get the findings in writing, and they are yours whether or not you hire us.',
  },
  {
    when: 'Weeks 2 and 3',
    title: 'We fix the leaks.',
    text: 'Tracking goes in so every call, form and WhatsApp click is counted. The worst problems on your site and listing get repaired first.',
  },
  {
    when: 'Month 2',
    title: 'We start small.',
    text: 'Campaigns go live on a budget you set. While they are new, a short update reaches you every week so nothing is a surprise.',
  },
  {
    when: 'Month 3',
    title: 'We keep what works.',
    text: 'What earns gets more budget. What does not gets switched off. You decide, with the numbers in front of you.',
  },
];

const wonts = [
  { title: 'Lock you in.', text: 'Work runs month to month. If we are not earning our fee, you should be free to leave.' },
  { title: 'Mark up your ad spend.', text: 'You pay Google and Meta directly from your own account. Our fee is a separate line you can see.' },
  { title: 'Buy followers, likes or reviews.', text: 'They do not buy anything from you, and they make the real numbers unreadable.' },
  { title: 'Promise position one on Google.', text: 'Nobody controls that. Anyone who guarantees it is guessing with your money.' },
  { title: 'Send reports nobody reads.', text: 'One page, plain words, the numbers that matter. Ask us anything it does not answer.' },
  { title: 'Hold your accounts hostage.', text: 'Your ad accounts, website, domain and data stay in your name from the first day.' },
];

const founderNote = [
  'Most business owners I meet have paid for marketing at least once and cannot say what it brought them. Not because they are careless. Because nobody showed them.',
  'Vednity exists to fix that. We check before we spend, we count while we spend, and at the end of the month we write it down. If the numbers are bad, you will hear it from us first.',
];

const costLines = [
  { label: 'Website check', value: 'Free' },
  { label: 'Full audit, done by a person', value: 'Free' },
  { label: 'Monthly work', value: 'Quoted after the audit' },
  { label: 'Your ad budget', value: 'Paid by you, direct' },
];

const faqs = [
  {
    q: 'How soon will I see results?',
    a: 'Ads can bring enquiries in the first week or two. SEO is slower: Maps results often move within weeks, website rankings usually take three to six months. Your statement shows the movement every month either way.',
  },
  {
    q: 'How much ad budget do I need?',
    a: 'Enough to learn from. For most small businesses in India that means a few hundred rupees a day to begin with. After the audit we will tell you plainly if your budget is too small for what you want.',
  },
  {
    q: 'I do not have a website. Can you still help?',
    a: 'Yes. A complete Google Business Profile and an active Instagram page can bring enquiries on their own. If a website would pay for itself we will say so and build it. If it would not yet, we will say that too.',
  },
  {
    q: 'Where do you work?',
    a: 'Wherever you are. Websites, web apps, SEO, ads and video editing are done remotely for businesses across India and abroad, by WhatsApp, phone and video call. Shoots happen on location anywhere in India. Our office is in Lucknow.',
  },
  {
    q: 'Is the audit really free?',
    a: 'Yes. The website check on this site is instant. The full audit is done by a person and covers your website, Google listing, ads and competitors. You keep the report whether or not you hire us.',
  },
  {
    q: 'Who owns the ad accounts and the website?',
    a: 'You do. Accounts are opened in your name with your billing details. If we stop working together, everything stays with you.',
  },
];

const checkExplainers = [
  { id: 'https', label: 'Secure connection', why: 'The padlock. Without it browsers warn visitors away and Google trusts you less.' },
  { id: 'speed', label: 'Server response', why: 'How long your server takes to answer. Slow answers lose visitors before the page appears.' },
  { id: 'weight', label: 'Page code', why: 'How much code the page carries. Heavy pages crawl on mobile data.' },
  { id: 'title', label: 'Page title', why: 'The blue line people click on Google. Too short says little, too long gets cut off.' },
  { id: 'description', label: 'Description for Google', why: 'The two lines under your title in search results. If it is missing, Google writes its own.' },
  { id: 'heading', label: 'Main heading', why: 'One clear heading tells people and Google what the page is about.' },
  { id: 'mobile', label: 'Fits a phone', why: 'Whether the page is set up to fit a phone screen. Most of your visitors are on one.' },
  { id: 'images', label: 'Image descriptions', why: 'Text that describes each picture, for Google and for people who cannot see it.' },
  { id: 'tracking', label: 'Visitor tracking', why: 'Whether anything is counting visitors and enquiries. Without it you are spending blind.' },
  { id: 'contact', label: 'Ways to reach you', why: 'Phone, WhatsApp and forms that work with one tap.' },
  { id: 'share', label: 'Share preview', why: 'The picture and title that appear when your link is sent on WhatsApp.' },
  { id: 'search', label: 'Search basics', why: 'The sitemap and robots file that help Google find every page.' },
];

const auditAdds = [
  'Your Google Business Profile: categories, reviews, photos, and how you compare with the businesses listed above you.',
  'Your ad accounts, if you have any: where the money went and what it bought.',
  'Three competitors: what they rank for and advertise that you do not.',
  'A one-page list of fixes, in order of what each is worth.',
];

/** The filled-in example shown in the hero before a visitor runs a real check. */
const exampleCheck = {
  site: 'A dental clinic',
  rows: [
    { label: 'Secure connection', value: 'Yes', status: 'pass' },
    { label: 'Server response', value: '2.9 s', status: 'fail' },
    { label: 'Page title', value: '58 letters', status: 'pass' },
    { label: 'Description for Google', value: 'Missing', status: 'fail' },
    { label: 'Fits a phone', value: 'Yes', status: 'pass' },
    { label: 'Visitor tracking', value: 'None found', status: 'fail' },
    { label: 'Ways to reach you', value: 'Phone only', status: 'warn' },
  ],
  total: '3 of 7',
  note: 'No tracking means spending blind. Fix this first.',
};

/** Home page: the office is in one city, the work is not. */
const whereLines = [
  { label: 'Websites and web apps', value: 'Remote, worldwide' },
  { label: 'SEO, ads and social media', value: 'Remote, worldwide' },
  { label: 'Editing and animation', value: 'Remote, worldwide' },
  { label: 'Shoots', value: 'On location, across India' },
  { label: 'Calls and updates', value: 'WhatsApp, phone, video' },
  { label: 'Office', value: 'Lucknow, India' },
];

/** Services index: start from what the owner says, not from our menu. */
const problems = [
  { said: 'The phone does not ring.', start: 'Start with Google Ads', href: '/services/google-ads', why: 'People are already searching for what you sell. Ads put you in front of them this week, and every call is counted.' },
  { said: 'Competitors show up above me on Google.', start: 'Start with SEO', href: '/services/seo', why: 'Your listing and your pages need work. It is slower than ads, and it keeps paying after the work is done.' },
  { said: 'People visit my website but nobody enquires.', start: 'Start with the website', href: '/services/websites', why: 'More visitors will not fix a page that loses them. Fix the page first, then pay for traffic.' },
  { said: 'Nobody has heard of us.', start: 'Start with Meta Ads and video', href: '/services/meta-ads', why: 'When people are not searching yet, they have to see you first. Short videos shown to the right people do that.' },
  { said: 'I post every day and nothing happens.', start: 'Start with a social media plan', href: '/services/social-media', why: 'Posting is not a plan. We work out what your customers want to see, and count the enquiries it brings.' },
  { said: 'I spend on ads and cannot tell what comes back.', start: 'Start with the free audit', href: '/check#audit', why: 'Tracking comes before everything else. Until calls, forms and WhatsApp clicks are counted, every decision is a guess.' },
];

const needs = [
  'Not sure yet',
  'SEO',
  'Google Ads',
  'Facebook and Instagram ads',
  'Social media',
  'Video production',
  'YouTube growth',
  'Website',
  'Web app',
  'Branding',
  'Full audit',
];

const hindi = {
  hero: 'हर रुपये का हिसाब।',
  statement: 'महीने का हिसाब',
  steps: 'पहले जाँच, फिर खर्च',
  wonts: 'ये हम नहीं करते',
  services: 'काम, और उसका हिसाब',
  check: 'अपनी वेबसाइट जाँचिए',
  about: 'हिसाब रखने वाली एजेंसी',
  contact: 'बात कीजिए',
  footer: 'भारत से, दुनिया भर के लिए',
};

const legal = {
  updated: '27 December 2026',
  pages: [
    {
      slug: 'privacy',
      nav: 'Privacy',
      heading: 'Privacy notice.',
      intro: 'What personal details this website collects, why, and what you can do about it. It is written to be read on its own.',
      metaTitle: 'Privacy notice | Vednity',
      metaDescription: 'What the Vednity website collects, why, who handles it, how long it is kept, and how to see, correct or erase your details.',
      sections: [
        {
          title: 'Who we are',
          body: ['Vednity is a digital marketing agency that works with clients across India and abroad. Our office is in Lucknow, Uttar Pradesh, India. We decide how the details described here are used, and we are the people to write to about them.'],
        },
        {
          title: 'What we collect, item by item',
          list: [
            'Enquiry form: your name, your phone or WhatsApp number, your email address if you give one, your business name or website if you give one, the service you chose, and your message.',
            'Website check: the website address you type and the results of the check. If you then ask for a full audit, that address and score are attached to your enquiry.',
            'WhatsApp, phone and email: if you contact us there, we receive whatever you send through those services.',
            'Server logs: your IP address, browser type, the page requested and the time. Our hosting provider keeps these for security.',
          ],
          after: ['We do not ask for payment details, identity documents or passwords on this website.'],
        },
        {
          title: 'Why we use it',
          list: [
            'To reply to your enquiry and prepare the audit or quote you asked for.',
            'To do the work, if you become a client.',
            'To keep the website secure and to stop spam and abuse.',
          ],
          after: ['We do not sell or rent your details, and we do not add you to a mailing list because you sent an enquiry.'],
        },
        {
          title: 'Your consent, and how to withdraw it',
          body: ['We hold the details in an enquiry because you chose to send them. You can withdraw that consent at any time by email or WhatsApp. We will then stop using your details and delete them, unless the law requires us to keep a record.'],
        },
        {
          title: 'Cookies and tracking',
          body: ['This website works without cookies. If we use analytics or advertising tools, a notice asks you first and nothing loads until you agree. The cookie policy on this site has the detail.'],
        },
        {
          title: 'Who else handles your details',
          body: [
            'Hostinger hosts this website and its files. Email reaches us through our email provider, and WhatsApp messages pass through WhatsApp. If you allow visit counting, Google or Meta process usage data under their own terms.',
            'We do not pass your details to anyone else unless the law requires it.',
          ],
        },
        {
          title: 'Where it is kept, and for how long',
          body: ['Enquiries are stored on servers run by our hosting provider, which may be outside India. We keep them while we are in conversation with you, and afterwards only for as long as business and tax records require. Then we delete them.'],
        },
        {
          title: 'How we protect it',
          body: ['The website is served over an encrypted connection. Enquiry files are kept outside the public part of the server, and only the people who need them can open them.'],
        },
        {
          title: 'Children',
          body: ['This website is meant for businesses. We do not knowingly collect details from anyone under 18. If you believe a child has sent us details, write to us and we will delete them.'],
        },
        {
          title: 'Your rights',
          body: [
            'You can ask us what details we hold about you, ask us to correct or erase them, and name another person to act for you. Write to us using the contact details at the end of this page.',
            'Privacy questions and complaints go to Satyam Shukla, Founder. We reply within one working day and aim to settle a complaint within 30 days.',
            'If you are not satisfied with our answer, you may complain to the Data Protection Board of India as Indian data protection law provides.',
          ],
        },
        {
          title: 'Changes to this notice',
          body: ['If this notice changes, the new version and its date appear on this page.'],
        },
      ],
    },
    {
      slug: 'terms',
      nav: 'Terms',
      heading: 'Terms of use.',
      intro: 'The short version: this website informs, the check is automated, and real work starts only with a written agreement.',
      metaTitle: 'Terms of use | Vednity',
      metaDescription: 'Terms for using the Vednity website and its free website check. Client work is covered by a separate written agreement.',
      sections: [
        {
          title: 'What these terms cover',
          body: ['These terms cover your use of this website. Work we do for clients is covered by a separate written agreement. Where the two differ, that agreement decides.'],
        },
        {
          title: 'Using the website',
          body: ['You are welcome to read, share and link to this website. Please do not misuse it: no attempts to break in, overload it or copy it in bulk, and no using the website check to overload or attack another website.'],
        },
        {
          title: 'The website check',
          body: ['The check reads the public page at the address you enter, the way a visitor\'s browser would, and reports what it finds. You can run it on your own website or compare it with another public website. It is automated, it can be wrong, and it is provided as it is, without any warranty. It is not a full audit.'],
        },
        {
          title: 'Enquiries and quotes',
          body: ['Sending an enquiry does not create a contract, and nothing on this website is a binding offer. A quote counts only when it is in writing, and only for the period stated in it.'],
        },
        {
          title: 'Fees and refunds',
          body: ['Fees, advances and refunds for client work are set out in your written quote and in the refund and cancellation policy on this site.'],
        },
        {
          title: 'Estimates and examples',
          body: ['The statement on the home page and any figures marked as examples are illustrations. They are not results from a client and they are not a promise of what your business will get.'],
        },
        {
          title: 'Our content',
          body: ['The words, design and code of this website belong to Vednity. You may quote short passages with a link back. Please do not copy the site.'],
        },
        {
          title: 'Other websites and trademarks',
          body: ['Links to other websites are there for your convenience and we do not control them. Google, YouTube, Meta, Facebook, Instagram and WhatsApp are trademarks of their owners. Vednity is an independent agency and is not owned or endorsed by them.'],
        },
        {
          title: 'Liability',
          body: ['We take care to keep this website accurate and available, but it is provided as it is. To the extent the law allows, Vednity is not liable for loss that comes from relying on the website alone. Nothing here limits liability that the law does not allow to be limited.'],
        },
        {
          title: 'Law and disputes',
          body: ['These terms are governed by the laws of India, and the courts at Lucknow, Uttar Pradesh have jurisdiction.'],
        },
        {
          title: 'Changes to these terms',
          body: ['If these terms change, the new version and its date appear on this page.'],
        },
      ],
    },
    {
      slug: 'refunds',
      nav: 'Refunds and cancellation',
      heading: 'Refunds and cancellation.',
      intro: 'What happens to your money if work stops. The website check and the first audit are free, so this page is about paid work. Please read it before you pay an advance. Where your written quote says something different, the quote decides.',
      metaTitle: 'Refund and cancellation policy | Vednity',
      metaDescription: 'When Vednity fees can and cannot be refunded: advances, cancelled projects, delivered work, monthly work and advertising budgets.',
      sections: [
        {
          title: 'The short version',
          list: [
            'Delivered work is not refundable.',
            'The advance is not refundable once work has started.',
            'You can cancel at any time. What you have already paid is kept, and nothing further is billed.',
            'Advertising money goes straight from you to Google or Meta. We never hold it.',
            'If we fail to deliver something we agreed to in writing, we fix it or refund that part.',
          ],
        },
        {
          title: 'The advance',
          body: [
            'Project work begins when the advance in your quote is paid. The advance books our time and pays for the first stage of the work.',
            'Once work has started, the advance is not refundable. Work has started when we have begun planning, writing, design, shooting or account set-up for you.',
            'If you cancel before we have started, we return the advance, less anything we have already paid to others for you.',
          ],
        },
        {
          title: 'Cancelling a project part-way',
          body: [
            'You can stop a project at any stage by email or WhatsApp. The advance and the payments for stages already delivered or under way are not refunded. Stages we have not started are not billed.',
            'The work done up to that day is yours once it is paid for, and we hand it over.',
          ],
        },
        {
          title: 'After delivery',
          body: [
            'Once a project is delivered, its fee is not refundable. Delivered means the website is live or handed over, the final video files are sent, or the brand files are handed over.',
            'Corrections included in your quote are still done after delivery.',
          ],
        },
        {
          title: 'Monthly work',
          body: ['Monthly work is paid for in advance and runs month to month, with no lock-in period. You can cancel at any time by email or WhatsApp. Work continues to the end of the month you have paid for, and nothing is billed after that. Fees for a month that has begun are not refundable.'],
        },
        {
          title: 'Advertising budgets',
          body: ['Money spent on advertising is paid by you directly to Google, Meta or another platform. We never hold it, so we cannot refund it. Any unused balance stays in your own ad account and follows that platform\'s rules.'],
        },
        {
          title: 'Results',
          body: ['We do not refund fees because a campaign brought fewer enquiries or sales than hoped. Nobody can guarantee results, as the disclaimer on this site explains. What we owe you is the agreed work and an honest statement of what it produced.'],
        },
        {
          title: 'If a project stalls',
          body: ['If a project waits on you for content, approvals or access for more than 30 days, we may pause it, and we tell you in writing before we do. Payments for work already done are kept. The project restarts when you are ready, on a new date.'],
        },
        {
          title: 'If we get it wrong',
          body: ['If we do not deliver something we agreed to in writing, tell us as soon as you notice. We put it right at our own cost. If we cannot, we refund the fee for that part of the work.'],
        },
        {
          title: 'Costs paid to others',
          body: ['Things we buy for you with your approval, such as domains, hosting, stock footage or software licences, can be refunded only if the supplier refunds them.'],
        },
        {
          title: 'How refunds are paid',
          body: ['An approved refund goes back to the payment method you used. Banks usually take five to ten working days to show the credit.'],
        },
        {
          title: 'How to ask',
          body: ['Write to us using the contact details at the end of this page, with your business name and invoice number. We reply within one working day.'],
        },
      ],
    },
    {
      slug: 'cookies',
      nav: 'Cookies',
      heading: 'Cookie policy.',
      intro: 'The short version: this website works without cookies, and nothing is stored on your device to track you unless you say yes.',
      metaTitle: 'Cookie policy | Vednity',
      metaDescription: 'The Vednity website works without cookies. Visit counting is switched on only if you allow it, and you can change your mind at any time.',
      sections: [
        {
          title: 'What is stored by default',
          body: ['Nothing. The pages, the website check and the enquiry form all work without cookies.'],
        },
        {
          title: 'What changes if you allow visit counting',
          body: ['If we use tools to count visits or measure advertising, we ask you first. Your answer is saved on your own device so that we do not ask on every page.'],
          list: [
            'Your choice, yes or no, is kept in your browser on this device.',
            'If you say yes, the tools we use, such as Google Analytics or the Meta Pixel, may set their own cookies to count visits and measure ads.',
            'If you say no, none of those tools load.',
          ],
        },
        {
          title: 'Changing your mind',
          body: ['Use the button below to clear your choice on this device. You will be asked again the next time a page loads, if visit counting is in use.'],
          reset: true,
        },
        {
          title: 'Other websites',
          body: ['WhatsApp, Google and the other websites we link to have their own cookies and their own policies once you go there.'],
        },
      ],
    },
    {
      slug: 'disclaimer',
      nav: 'Disclaimer',
      heading: 'Disclaimer.',
      intro: 'What this website does and does not promise, in plain words.',
      metaTitle: 'Disclaimer | Vednity',
      metaDescription: 'Marketing results are not guaranteed. Figures marked as examples are illustrations, and the website check is automated, not a full audit.',
      sections: [
        {
          title: 'Results',
          body: ['Marketing results depend on your market, your offer, your budget and many things outside anyone\'s control. We do not guarantee rankings, leads, sales or revenue. What we commit to is the work in your agreement and an honest statement of what it produced.'],
        },
        {
          title: 'Examples and estimates',
          body: ['Figures marked "Example", the monthly statement on the home page and anything you calculate with it are illustrations. They are not results achieved for a client and they are not a forecast for your business.'],
        },
        {
          title: 'The website check',
          body: ['The check is automated and looks at one page. It can miss things and it can be wrong. It is not a full audit and it is not professional advice.'],
        },
        {
          title: 'Timelines',
          body: ['The timelines on the service pages are typical ranges, not promises. The dates that apply to you are the ones in your written quote.'],
        },
        {
          title: 'Platforms',
          body: ['Google, YouTube, Meta, Instagram and other platforms change their rules and can restrict accounts for reasons outside our control. Their names and logos belong to them, and Vednity is not owned or endorsed by any of them.'],
        },
        {
          title: 'Not legal or financial advice',
          body: ['Nothing on this website is legal, tax or financial advice.'],
        },
      ],
    },
  ],
};

module.exports = {
  services, steps, wonts, founderNote, costLines, faqs, checkExplainers, auditAdds, exampleCheck, problems, whereLines, needs, hindi, legal,
};
