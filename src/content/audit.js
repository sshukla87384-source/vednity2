'use strict';
/** Everything around the free website check. */

const explainers = [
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

/** The filled-in example a visitor sees before running a real check. */
const example = {
  site: 'Example clinic',
  passed: 6,
  total: 12,
  note: 'Nothing is counting its visitors. Fix this first.',
  rows: [
    { label: 'Secure connection', value: 'Yes', status: 'pass' },
    { label: 'Server response', value: '2.9 s', status: 'fail' },
    { label: 'Description for Google', value: 'Missing', status: 'fail' },
    { label: 'Fits a phone', value: 'Yes', status: 'pass' },
    { label: 'Visitor tracking', value: 'None found', status: 'fail' },
    { label: 'Ways to reach you', value: 'Phone only', status: 'warn' },
  ],
};

module.exports = { explainers, auditAdds, example };
