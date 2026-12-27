# Vednity website

The site at **https://vednity.in**: Node.js and Express, no build step, no database.

```
npm install
npm start        # http://localhost:3000
npm test         # checks every page, form and file
```

## How it is laid out

| Folder | What is in it |
| --- | --- |
| `src/content` | All the words. `services.js` (nine services in three groups), `home.js`, `work.js` (the sample campaign), `audit.js` (the website check), `legal.js` (five policies) |
| `src/pages` | One template per page. `index.js` lists every page and its address; the server, the sitemap and the tests read that list |
| `src/ui` | Pieces the pages share: header and footer (`layout.js`), buttons, cards and films (`parts.js`), forms (`forms.js`), search data (`schema.js`) |
| `src/features` | `check.js` reads and scores a website. `leads.js` checks, stores and emails enquiries. `auth.js` is the admin sign-in, `people.js` client accounts, `offers.js` offer emails, `details.js` the contact details and mailbox, `projects.js` client work, `store.js` the files they are kept in |
| `src/admin` | The admin's pages |
| `src/account` | The pages of a client's account |
| `src/mails` | Every email the site sends |
| `src/server` | Routes, security headers and files |
| `src/config.js` | Phone, email, address, hours, social links and settings |
| `public/assets/css` | Seven small layers, joined in order by `src/server/assets.js` |
| `public/assets/js` | Browser modules. `main.js` loads only what the page needs |
| `public/assets/3d` | `shapes.bin`, the solids used by the 3D sets |

## The look

White, one ink, and three shadow colours. Every object is lit by a red, a green and a blue lamp, so where a lamp is blocked the floor shows sky, pink or yellow. Each service group owns one of the three: **Get found** is sky, **Get watched** is pink, **Get chosen** is yellow. Use the colours for that and nothing else.

The sets are live 3D (`js/light.js`, about 200 lines of WebGL, no library). Compositions are in `js/sets.js`. If a phone cannot draw them, the still in `img/services` shows instead. Visitors who ask for less motion get a still frame.

## Common changes

| To change | Edit |
| --- | --- |
| Phone, email, hours, social links | the admin, under Site. `site` in `src/config.js` holds the starting values and the address |
| A service | its entry in `src/content/services.js` |
| A new service | add the entry, put its slug in a group, add `img/services/<slug>.webp` (720 by 720), add a set in `js/sets.js`, and add its `need_label` to `needs` in `home.js` |
| Client work | the admin, under Work. Published projects lead the Work page, and three of them replace the sample on the home page |
| The sample campaign | `src/content/work.js` and `src/ui/samples.js`. Kairi Pop is an invented brand and every page that shows it says so |
| A policy | `src/content/legal.js`, and change `updated` |

## Enquiries

Each one is saved first, to `leads.jsonl` in the data folder (`~/vednity-data`, outside the app, so a deploy never removes it), and then emailed if mail is set up. Suspected spam goes to `spam.jsonl`.

Emails go out from the hosting server until a mailbox is connected; see Emails below. To connect one, open the admin, Site, Emails to you. The same can be set in hPanel with `SMTP_USER`, `SMTP_PASS` and `LEADS_TO`; what is saved in the admin wins. `DATA_DIR` moves the data folder.

## The admin

`/admin`: enquiries (stage, private note, messages, reply on WhatsApp, download, spam), clients and offers, client projects, contact details, enquiry email, visit counting, the password and recent activity.

**Signing in.** With the owner's email and password. The email is `adminEmail` in `src/config.js` (or `ADMIN_EMAIL`) until it is changed in the admin, under Account.

**First password.** Set `ADMIN_SETUP_KEY` (16 or more letters and numbers) in hPanel, then open `/admin/setup`. The link `/admin/setup#key=...` fills the key in; browsers do not send the part after `#` to a server. `ADMIN_SETUP_EXPIRES`, a date such as `2027-01-05`, closes it after that day. A key works once.

**New device.** The password alone is not enough on a device the admin has not seen, or after several wrong tries: a code goes to the sign-in email.

**Forgotten password.** "Forgot the password?" emails a code, and then you choose a new password. If emails do not arrive, put a new `ADMIN_SETUP_KEY` in hPanel and open `/admin/setup` again. Every device is signed out.

## Client accounts

`/account`: a client signs up, sends requests, sees where each one stands and writes to the owner about it. The owner answers from the enquiry in the admin.

- Nobody gets an account without a code from the email they typed. The password, the phone number and the yes to the terms wait in `codes/` until then, for an hour at most. Six digits, ten minutes, five tries, a new one after 45 seconds, and only in the browser that asked (`features/codes.js`).
- The yes to the terms and the yes to offers are two boxes, neither ticked beforehand. When they said yes, and to which version of the terms, is kept with the account and shown in the admin.
- Signing in on a device we have not seen, or after several wrong tries, asks for a code too.
- **Continue with Google** appears once a Client ID is saved in the admin, under Site. Google's own button gives the page a signed note, and `features/google.js` checks it. If Google does not run the mailbox, the address is still checked with a code.
- **Clients** in the admin lists everyone. "They forgot their password" makes a link the owner can hand over on WhatsApp, for someone who cannot read their email.
- **Offers** go only to clients who ticked the box and confirmed their address. Each has a link that stops them, also the one-tap kind mail programs show. At most 350 go out in a day, so the mailbox stays under Gmail's limit; the rest follow by themselves. They need a connected mailbox.

## How sign-in is protected

Only scrypt hashes of passwords and hashes of session keys are stored. Cookies cannot be read by scripts. Five wrong passwords stop that visitor for 15 minutes; a device that has signed in before keeps its own count, so nobody can lock the owner or a client out. Forms are accepted only from this site and with a key tied to the session. These pages are never cached or indexed.

The sign-in and password pages are ordinary forms (`js/door.js`). Only the page for the code from an email has the padlock: `js/code.js`, with `js/lock.js` drawn by the same engine as the rest (`js/light.js`) from `3d/lock.bin`. Phones that cannot draw it get the pictures in `img/lock`.

## Emails

`src/mails/index.js` holds every email: words, plain text and design. The pictures are in `img/mail`. The owner gets each enquiry, new accounts, client messages, and sign-in alerts; clients get codes, a welcome, answers, and offers if they want them.

They leave in one of two ways. With a mailbox saved in the admin, through that mailbox. Without one, through the hosting server's own mail program, signed by the site (`features/dkim.js`): the key pair is made on the server, stays in the data folder, and its public half is a TXT record in the DNS, `site1._domainkey`. The admin, under Site, shows whether DKIM, SPF and DMARC are in place. Hostinger lets about 100 server emails a day through; the last ones are kept for codes. To test delivery, write addresses in `mail-check-to.txt` in the data folder, one a line, each with `code`, `welcome` or `enquiry` after it: samples go out at the next start. The server's emails go without pictures and without a separate answer address, because spam filters mistrust both.

On Hostinger the data folder is `domains/vednity.in/vednity-data`, beside `public_html`, where no web address reaches it. It holds `leads.jsonl`, `spam.jsonl`, `notes.json`, `threads/`, `people/`, `codes/`, `dkim.json`, `offers.json`, `offers/`, `site.json`, `projects.json`, `media/`, `admin.json`, `activity.jsonl`, `secret.txt` and two files that count wrong passwords. Back up this folder to back up everything people have entered.

## The website check

`POST /api/check` reads one public page and scores twelve things. It refuses private addresses, unusual ports and pages over 2 MB, gives up after nine seconds, and allows 12 checks per visitor per 10 minutes. `/check?url=a.com&rival=b.com` runs a comparison for whoever opens the link.

## Putting it live

The site runs on Hostinger as a Node.js app (Node 22, entry file `server.js`, npm). `.hostinger/site.json` records the domain. The `hostinger-deploy` branch holds `app.zip`, the package that is built there; `site-v3` holds the source.

`/healthz` answers with the uptime, the Node version, and whether the data folder is the lasting one (`kept`).
