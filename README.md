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
| `src/features` | `check.js` reads and scores a website. `leads.js` checks, stores and emails enquiries |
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
| Phone, email, hours, address | `site` in `src/config.js` |
| Social links in the footer | `social` in `src/config.js`, for example `[{ label: 'Instagram', url: 'https://...' }]` |
| A service | its entry in `src/content/services.js` |
| A new service | add the entry, put its slug in a group, add `img/services/<slug>.webp` (720 by 720), add a set in `js/sets.js`, and add its `need_label` to `needs` in `home.js` |
| Client work | `src/content/work.js` and `src/ui/samples.js`. Kairi Pop is an invented brand and every page that shows it says so |
| A policy | `src/content/legal.js`, and change `updated` |

## Enquiries

Each one is saved first, to `leads.jsonl` in the data folder (`~/vednity-data`, outside the app, so a deploy never removes it), and then emailed if mail is set up. Suspected spam goes to `spam.jsonl`.

To get emails, set these in hPanel, under the website's Node.js environment variables: `SMTP_USER`, `SMTP_PASS`, and `LEADS_TO` if they should go somewhere else.

Optional: `GA4_ID` and `META_PIXEL_ID` turn on visit counting, which then asks each visitor first. `DATA_DIR` moves the data folder.

## The website check

`POST /api/check` reads one public page and scores twelve things. It refuses private addresses, unusual ports and pages over 2 MB, gives up after nine seconds, and allows 12 checks per visitor per 10 minutes. `/check?url=a.com&rival=b.com` runs a comparison for whoever opens the link.

## Putting it live

The site runs on Hostinger as a Node.js app (Node 22, entry file `server.js`, npm). `.hostinger/site.json` records the domain. The `hostinger-deploy` branch holds `app.zip`, the package that is built there; `site-v3` holds the source.

`/healthz` answers with the uptime and Node version.
