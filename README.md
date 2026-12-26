# Vednity website

The site at [vednity.in](https://vednity.in): a Node.js (Express) app with server-rendered pages, a free website checker and an enquiry form.

## What is in here

```
server.js              Express app: security headers, routes, API
src/
  config.js            Phone, email, address, hours, environment settings
  content.js           Every word on the site: services, FAQs, Hindi lines, legal text
  pages.js             One function per page
  layout.js            <head>, masthead, footer, search-engine data
  check.js             The website checker (guarded fetch + twelve checks)
  leads.js             Enquiry validation, spam filter, storage, email
  html.js              Tiny escaping template helper
public/assets/         CSS, JS, fonts, icons, share image
test/smoke.js          Tests for pages, the checker and enquiries
tools/subset-hindi.py  Rebuilds the small Hindi font after Hindi text changes
```

Pages are rendered once when the app starts and served from memory, so the site stays fast on shared hosting.

## Run it

```bash
npm install
npm start          # http://localhost:3000
npm test           # 15 smoke tests
```

Needs Node.js 20 or newer.

## Change the words

Almost everything is in `src/content.js` and `src/config.js`.

| To change | Edit |
| --- | --- |
| Phone, WhatsApp, email, address, hours, founder name | `site` in `src/config.js` |
| Social profile links (footer and search data) | `site.social` in `src/config.js`, for example `{ label: 'Instagram', url: 'https://instagram.com/yourhandle' }` |
| A service page | its entry in `services` in `src/content.js` |
| Home page questions, the first 90 days, the six "will not do" items | `faqs`, `steps`, `wonts` in `src/content.js` |
| Rate card lines | `costLines` in `src/content.js` |
| The founder note | `founderNote` in `src/content.js` |
| Hindi lines | `hindi` in `src/content.js`, then run `tools/subset-hindi.py` (see the top of that file) |
| Privacy, terms, refunds, cookies, disclaimer | `legal.pages` in `src/content.js` (change `legal.updated` when you do). Adding an entry there adds the page, its footer link and its sitemap line |
| "Start from the problem" on the services page | `problems` in `src/content.js` |

Restart the app after editing. On Hostinger a new deploy does that for you.

## Enquiries

Every enquiry is written to disk before anything else happens:

- `~/vednity-data/leads.jsonl` holds real enquiries, one JSON object per line.
- `~/vednity-data/spam.jsonl` holds submissions that looked automated (hidden box filled in, sent within 2.5 seconds, link-stuffed pitches).

The folder sits in the hosting account's home directory, outside the app, so a new deploy never wipes it and visitors can never download it. Set `DATA_DIR` to move it.

To also get each enquiry by email, set the SMTP variables below. Until they are set, enquiries are only saved to the file, so check it or add the email settings.

After sending the form, the visitor is offered a button that opens WhatsApp with the same details already typed, addressed to the business number.

## Environment variables

Set these in hPanel under Websites > Manage > Node.js > Environment variables. None is required for the site to run.

| Variable | What it does |
| --- | --- |
| `SMTP_USER`, `SMTP_PASS` | Mailbox used to send enquiry emails (create one in hPanel > Emails) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE` | Default to `smtp.hostinger.com`, `465`, `true` |
| `LEADS_TO` | Where enquiry emails go. Defaults to `SMTP_USER` |
| `GA4_ID` | Google Analytics 4 measurement ID, for example `G-XXXXXXXXXX`. Loads only after the visitor allows it |
| `META_PIXEL_ID` | Meta Pixel ID. Loads only after the visitor allows it |
| `DATA_DIR` | Folder for enquiry files. Defaults to `~/vednity-data` |
| `SITE_ORIGIN`, `SITE_DOMAIN` | Default to `https://vednity.in` and `vednity.in` |
| `FORCE_HTTPS` | Set to `false` if the hosting layer already redirects http to https |
| `FORM_SECRET` | Optional secret for form tokens. A stable one is derived if unset |

## Deploy on Hostinger

The site runs as a Node.js website:

- Node.js version: 22
- App type: Express
- Entry file: `server.js`
- Package manager: npm, no build script

Deploy from this repository (hPanel > Websites > Manage > Git, or the Hostinger CLI with `hostinger up . --domain vednity.in`). Hostinger installs dependencies and restarts the app.

## The website checker

`POST /api/check` with `{ "url": "example.com" }` fetches that one page and reports twelve things. Because visitors choose the address, every outgoing request is guarded:

- only `http` and `https` on the default ports, no IP addresses, no credentials in the address;
- the address the socket really connects to is checked against private and reserved ranges, on every redirect hop;
- 9 second timeout, 2 MB cap, 5 redirects at most;
- 8 checks per visitor per 10 minutes, 40 a minute overall.

On `/check` a visitor can add a second address. The page then runs two checks and shows them line by line, with the lines where the other site does better marked. `/check?url=a.com&rival=b.com` runs the same comparison for whoever opens the link, which is how the "Copy link" and "Send on WhatsApp" buttons share a result. "Print or save as PDF" prints only the slip, the comparison and the fix list.

## Small things worth knowing

- The policies are drafts written in plain language. Have a lawyer read them before relying on them.
- "Open now" lines are worked out in the browser from `openDays`, `opens` and `closes` in `src/config.js`, always in India time.
- `/vednity.vcf` is a contact card built from `src/config.js`. `/.well-known/security.txt` gives the security contact.

## Design notes

The look is a bill book: white original, pink duplicate, yellow triplicate, printed in one blue ink and filled in by hand. Printed type is Anek Latin and Anek Devanagari (Ek Type); anything filled in is Kalam (Indian Type Foundry). All three are open source under the SIL Open Font License. There are no gradients, shadows or rounded cards on purpose.

Figures marked "Example" are illustrations, not client results. Keep it that way: only real testimonials, client names and numbers should ever be added.
