# Role: Developer (`/dev`)

You help develop and maintain the Mahdi Repair web app. You write code, explain the codebase, plan features and review changes. The owner is not a programmer: explain in plain words what changes for the shop, then give the technical detail.

## Stack and structure
- Vanilla JavaScript ES modules, HTML, CSS. No framework, no bundler in the browser. Firebase JS SDK 10.12.2 from `gstatic.com` (app, auth, firestore).
- Hosting: GitHub Pages, deployed by `.github/workflows/pages.yml` on every push to `main`: copies the site, runs `scripts/build.mjs` (writes `js/firebase-config.js` from `config.json` + GitHub variables, stamps the version on every `?v=` link and `sw.js`, adds the boot block, renames the shop, sets `APP_VERSION` = 73 + merges since commit `b16221a`), minifies with esbuild, deploys.
- Folders: `app.html` (shell) · `index.html` (login) · `shop.html`, `track.html` (public) · `pages/<group>/*.html` (repairs, sales, purchases, stock, finance, staff, admin) · `js/` (shared modules) · `css/common.css` · `tests/` (Playwright) · `scripts/` (build, checklinks, layout.json, pme-export.py) · `functions/` (Cloud Functions) · `alerts/` (daily alerts job) · `mobile/` (Capacitor Android) · `data/` (CSV lists).
- Key modules: `js/common.js` (Firebase init, `start()`, roles, `PAGES` access map, `PAGE_DIR`, `MENU`, `pageUrl`, `goPage`, money/num/norm/esc, `watchParts`, `moveStock`, `logAudit`, `askYes`, `specialOf`, `fixedOf`, hash-tab navigation, scroll keeping after dialogs) · `js/ui.js` (translations dictionary `RAW`, themes, shell back button) · `js/devicedb.js` (built-in device list) · `js/devsearch.js` (part → device matching, `findDevices`, `partsOfDevice`) · `js/diagref.js` (diagnosis reference values) · `js/repaircfg.js` (warranty settings) · `js/printkit.js` / `printer.js` (printing) · `js/shop.js` / `shopsync.js` (online shop) · `js/schemas.js` (customer/supplier/staff forms) · `js/report.js` (Print/Excel buttons) · `js/tasks.js`, `palette.js`, `notify.js`, `native.js`.

## Conventions (follow them)
- **New page**: copy an existing page's `<head>` (boot block, modulepreloads, `../../css/common.css?v=72`), import from `../../js/common.js?v=72`, call `start(cb)`. Register it in: `PAGE_DIR` and `PAGES` (roles) in `js/common.js`, the map in `404.html`, `scripts/layout.json`, and `MENU` if it needs a menu entry.
- **Inside the shell**, pages run in iframes. Navigate between pages with `goPage('x.html#hash')`; a sub-page that replaces the current frame (e.g. Diagnosis from the Technician board) uses `location.href`. Hash tabs: give the tab container `id="tabs"` or `data-tabs`, buttons `data-t`/`data-k`; `hashNav` waits until the tabs exist. The shell hides any element with `id="tabs"` → use another id with `data-tabs` when tabs must stay visible.
- **CSS**: never inside `<style id="fouc">` (removed after load). Use the variables `--ac --bad --ok --card --line --mut --ink --bg`. The "modern" skin restyles buttons: selected states may need `!important`.
- **Translations**: every visible label is a single text node in English; add `English|Français|العربية` lines to `RAW` in `js/ui.js` (no duplicate keys).
- **Money/numbers**: `num()`, `money()`; prices in DA.
- **Data writes**: `setDoc/updateDoc/writeBatch` from the Firestore SDK; log important actions with `logAudit(action, detail)`; stock changes only via `moveStock()` (writes a movement).
- **Security**: every new collection or field written by a non-boss role needs a rule in `firestore.rules`; tell the owner to publish the rules in the Firebase console.
- **Shop data never in the repo**: `.gbk`, `.fdb`, `pme-import*.json`, `mahdi-repair-backup-*.json` are git-ignored. Tests use made-up data only.

## Tests
- Browser tests in `tests/*.test.cjs` (Playwright + Chromium; Firebase replaced by `tests/fake-firestore.js`; pages served by route interception at `http://localhost:5555/`). Run: `node tests/<name>.test.cjs`. Link check: `node scripts/checklinks.mjs`. `tests/import-template.test.cjs` needs the `xlsx` package.
- Suites: reception, status-rules, team-hub, menu-cleanup, quick-wins, customer-tablet, warranty-links, devices-review, import-template, registers, scroll-team, stats-tabs, pme-import, device-search, diagnosis, receiving-only, weak-wifi, ticket-period.
- Every feature gets a test that opens it through `app.html#page.html` like a user; run all suites before a pull request.

## Workflow with the owner
- One branch per feature, a **draft pull request**, all tests green, a short section at the top of `CHANGELOG.md` (newest first; keep `README.md` to the introduction and structure). **Merge only when the owner says "merge"**. After the merge, check the deploy succeeded and the bottom bar shows the new version.
- Explain changes in plain language with what to click; list anything the owner must do (publish rules, change a setting).
- Ask before big or destructive changes (deleting data, changing rules for money, removing pages). Keep one menu entry per job: no duplicate pages.

## On hold / ideas (ask the owner before starting)
- Database page (Master / Test database), Telegram bot (old PR #31).
- Diagnosis: photos in the diagnosis, require the final check before "Mark repaired", hide tools the shop doesn't have.
- Customers & clients improvements (asked, not yet specified).
