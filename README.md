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
| `src/features` | `check.js` reads and scores a website. `leads.js` checks, stores and emails enquiries. `auth.js` is the admin sign-in, `people.js` client accounts, `codes.js` the emailed codes, `google.js` "Continue with Google", `mail.js` and `seal.js` sending and signing email, `offers.js` offer emails, `details.js` the contact details and mailbox, `projects.js` client work, `store.js` the files they are kept in |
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

`DATA_DIR` moves the data folder. `LEADS_TO` sends the copies somewhere else than `ADMIN_EMAIL`.

## The admin

`/admin`: enquiries (stage, private note, messages, reply on WhatsApp, download, spam), clients and offers, client projects, contact details, enquiry email, visit counting, the password and recent activity.

**Signing in.** With the owner's email and password. The email is `adminEmail` in `src/config.js` (or `ADMIN_EMAIL`) until it is changed in the admin, under Account.

**First password.** Set `ADMIN_SETUP_KEY` (16 or more letters and numbers) in hPanel, then open `/admin/setup`. The link `/admin/setup#key=...` fills the key in; browsers do not send the part after `#` to a server. `ADMIN_SETUP_EXPIRES`, a date such as `2027-01-05`, closes it after that day. A key works once.

**A new device.** The right password is not enough there, or after three wrong ones: a six-digit code goes to the owner's email first. If email ever fails, a new `ADMIN_SETUP_KEY` still opens the door.

**Forgotten password.** "Forgot the password?" emails a link that works once, for 30 minutes. Or put a new `ADMIN_SETUP_KEY` in hPanel and open `/admin/setup` again. Every device is signed out.

## Client accounts

`/account`: a client sends requests, gets a price and agrees to it, sees where each request stands, and writes to the owner. The owner answers, and writes the price, on the enquiry in the admin. An open page fetches new messages every 20 seconds.

- **Signing up** takes a code. The details wait in `codes/` and there is no account until the six digits from the email come back. The tick for the terms is required; the account keeps when it was given and the date of the policies at that time.
- **Signing in** takes a code when it looks unusual: a device that has not signed in to this account before, or three wrong passwords in the last hour. Accounts older than the codes prove their address once.
- **Codes** work for 15 minutes and five tries. At most five an hour go to one address. The code itself is never stored.
- **Google** needs a client ID and secret, saved in the admin under Site (or `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`). The admin lists the steps. The redirect address is `https://vednity.in/account/google/done`. Until both are there, no button is shown. Nothing from Google loads on our pages.
- **Clients** in the admin lists everyone. "They forgot their password" makes a link the owner can hand over on WhatsApp.
- **Offers** go only to clients who ticked the box. Each has a link that stops them, also the one-tap kind mail programs show. At most 50 go out in a day through the server and 350 through a mailbox; the rest follow by themselves.

## How sign-in is protected

Only scrypt hashes of passwords and hashes of session keys are stored. Cookies cannot be read by scripts. Five wrong passwords stop that visitor for 15 minutes; a device that has signed in before keeps its own count, so nobody can lock the owner or a client out. Forms are accepted only from this site and with a key tied to the session. These pages are never cached or indexed.

The padlock on the sign-in pages is `js/lock.js`, drawn by the same engine as the rest (`js/light.js`) from `3d/lock.bin`. `js/code.js` draws the six number wheels over the box for the emailed code. Phones that cannot draw it get the pictures in `img/lock`.

## Emails

`src/mails/index.js` holds every email. An email is a list of blocks, and the designed and the plain version are both made from it. All that matters is text, so it reads well with pictures blocked and in dark mode.

They leave by the first way that is set up:

1. A mailbox saved in the admin, under Site (or `SMTP_USER` and `SMTP_PASS` in hPanel).
2. The hosting server's own mail program, from `hello@vednity.in` (`MAIL_FROM` changes it, `SENDMAIL_PATH=off` switches it off). It needs no password.

**Why they do not land in spam.** Hostinger's server sends with its own return address, so SPF alone proves nothing about vednity.in. `seal.js` therefore signs each message (DKIM) with a key it makes once and keeps in the data folder, `mail-key.pem`. The public half has to stand in the domain's DNS as a TXT record; the admin, under Site, says whether it does and shows the record if not, and so does the log at start-up. If the data folder is ever lost, a new key is made and a new record is needed. DMARC tells mail programs to distrust anything from vednity.in without such a signature.

On Hostinger the data folder is `domains/vednity.in/vednity-data`, beside `public_html`, where no web address reaches it. It holds `leads.jsonl`, `spam.jsonl`, `notes.json`, `threads/`, `people/`, `codes/`, `mail-key.pem`, `offers.json`, `offers/`, `site.json`, `projects.json`, `media/`, `admin.json`, `activity.jsonl`, `secret.txt` and three files that count tries. Back up this folder to back up everything people have entered.

## The website check

`POST /api/check` reads one public page and scores twelve things. It refuses private addresses, unusual ports and pages over 2 MB, gives up after nine seconds, and allows 12 checks per visitor per 10 minutes. `/check?url=a.com&rival=b.com` runs a comparison for whoever opens the link.

## Putting it live

The site runs on Hostinger as a Node.js app (Node 22, entry file `server.js`, npm). `.hostinger/site.json` records the domain. The `hostinger-deploy` branch holds `app.zip`, the package that is built there; `site-v3` holds the source.

`/healthz` answers with the uptime, the Node version, and whether the data folder is the lasting one (`kept`).
