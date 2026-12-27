'use strict';
/** Structured data for search engines. */
const { site } = require('../config');
const { services } = require('../content');

const business = () => ({
  '@context': 'https://schema.org',
  '@type': 'ProfessionalService',
  '@id': `${site.origin}/#business`,
  name: site.name,
  url: `${site.origin}/`,
  description: 'Digital marketing, video and web agency working with businesses across India and worldwide: SEO, Google and Meta ads, video production, YouTube growth, social media, websites, web apps and branding.',
  image: `${site.origin}/assets/img/og.png`,
  logo: `${site.origin}/assets/img/icon-512.png`,
  telephone: site.phoneLink,
  email: site.email,
  address: { '@type': 'PostalAddress', addressLocality: site.city, addressRegion: site.region, postalCode: site.postalCode, addressCountry: 'IN' },
  areaServed: [{ '@type': 'Country', name: 'India' }, 'Worldwide'],
  openingHoursSpecification: [{ '@type': 'OpeningHoursSpecification', dayOfWeek: site.openDays, opens: site.opens, closes: site.closes }],
  founder: { '@type': 'Person', name: site.founder },
  knowsAbout: services.map((s) => s.longName),
  ...(site.social.length ? { sameAs: site.social.map((s) => s.url) } : {}),
});

const website = () => ({ '@context': 'https://schema.org', '@type': 'WebSite', name: site.name, url: `${site.origin}/`, inLanguage: 'en-IN' });

const faq = (items) => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: items.map((item) => ({ '@type': 'Question', name: item.q, acceptedAnswer: { '@type': 'Answer', text: item.a } })),
});

const trail = (items) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map((item, i) => ({ '@type': 'ListItem', position: i + 1, name: item.name, item: `${site.origin}${item.path}` })),
});

const service = (s) => ({
  '@context': 'https://schema.org',
  '@type': 'Service',
  name: s.longName,
  description: s.metaDescription,
  url: `${site.origin}/services/${s.slug}`,
  provider: { '@id': `${site.origin}/#business` },
  areaServed: [{ '@type': 'Country', name: 'India' }, 'Worldwide'],
});

module.exports = { business, website, faq, trail, service };
