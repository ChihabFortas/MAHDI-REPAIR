# Mahdi Repair

Repair shop, sales counter, stock and online shop in one web app (GitHub Pages + Firebase).

## Project structure

```
index.html            login
app.html              the app shell (menu, tabs) everyone lands on after login
track.html            public repair tracking (QR on the customer receipt)
shop.html             public online shop
404.html              sends old page addresses to their new folder
pages/
  repairs/            dashboard, reception, quotes, technician, hand over, parts requests, tasks, live board
  sales/              counter sale (pos), sales dashboard, delivery notes, invoices, orders, customers, CRM, wholesale, marketing
  purchases/          receiving notes, suppliers, supplier orders
  stock/              parts catalog, storage map, stock counts, daily check, import, catalog builder
  finance/            treasury, statistics, analytics, manager overview, bonus report
  staff/              attendance, staff HR, clock-in kiosk
  admin/              admin panel, settings, alerts, demo data
js/                   shared code (common.js: sign-in, roles, page addresses · ui.js: language, themes)
css/                  styles
img/                  logo and icons
data/                 catalog CSV files
scripts/              build.mjs (deploy build), layout.json (which page lives where), checklinks.mjs
functions/            Firebase Cloud Functions (AI advisor)
alerts/               daily alerts job and phone pushes
telegram/             Telegram shop: bot, Mini App, API, admin panel (Firebase; see telegram/README.md)
mobile/               Android app (loads the live site)
tests/                automated tests (node tests/<name>.test.cjs)
docs/                 SETUP.md (install and deploy), claude-project/ (assistant context)
.github/workflows/    deploy website, build Android app, alerts
firestore.rules       database security rules (publish them in the Firebase console)
SECURITY.md           security checklist
CHANGELOG.md          what changed in each version
```

**Adding a page:** put it in the right `pages/<group>/` folder, add it to `scripts/layout.json` and to `PAGE_DIR` in
`js/common.js`, link its CSS and scripts with `../../`, and add it to the menu (`GROUPS` in `app.html`).
In code, refer to pages by file name (`goPage('reception.html')`); `pageUrl()` finds the folder.
Run `node scripts/checklinks.mjs` to check every path.

**Run locally:** `python -m http.server 8765` in the project folder, then open http://localhost:8765/app.html.

## More

- [docs/SETUP.md](docs/SETUP.md): Firebase, configuration, Android / iPhone app, AI advisor, printing.
- [CHANGELOG.md](CHANGELOG.md): every version, newest first.
- [SECURITY.md](SECURITY.md): security checklist.
