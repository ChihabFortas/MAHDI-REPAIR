# Mahdi Repair — Telegram shop

Telegram channel `@mahdirepair` + bot `@MahdiRepairBot` + Mini App + admin panel, for retail customers.
It runs in the **same Firebase project** as the Mahdi Repair app, with its own collections (all starting with `tg`),
so it never changes the app's products, orders, customers or counters. Staff log in to the Telegram admin panel
with their **existing app account**; their app role decides what they can do there.

Built in 7 phases. Each phase ends with a short test. **Done so far: phase 1.**

| Phase | What | Status |
|---|---|---|
| 1 | Project setup + seed data | ✅ |
| 2 | API + Mini App connected | next |
| 3 | Bot menus + repair quote | |
| 4 | Bot cart + checkout + staff alerts | |
| 5 | Customer notifications + daily posts | |
| 6 | Admin panel | |
| 7 | Security rules + final README | |

## Folder

```
telegram/
  functions/                Cloud Functions (TypeScript, Node 20, region europe-west1), codebase "telegram"
    src/index.ts            exports the functions (phase 1: tgPing only)
    src/config.ts           secrets and settings (BOT_TOKEN, WEBHOOK_SECRET, STAFF_CHAT_ID, …)
    src/lib/firestore.ts    collection names (COL) and data shapes
    src/lib/format.ts       money "6 500 DA", Algerian phone check, search, repair estimate, Algiers date
    src/lib/orderNumber.ts  MR-YYMMDD-001, one counter per day, inside a transaction
    src/seed/               sample data (from the Mini App) + seed script
    src/test/               unit tests (npm test)
  hosting/
    app/index.html          the Mini App (your file, unchanged in phase 1)
```

The repository's root `firebase.json` declares this codebase and the Hosting site, so every `firebase` command
below is run **from the repository root** (the `MAHDI-REPAIR` folder), except the `npm` ones.

## Collections

| Collection | What |
|---|---|
| `tgCategories` | shop categories (ar, fr, icon, order, active) |
| `tgProducts` | products (ar, fr, cat, price, oldPrice, stock, photoUrl, icon, active, featured) |
| `tgBrands` | brands / device types for the repair estimate (label, factor, official) |
| `tgRepairIssues` | repair issues (ar, fr, base price) — estimate = base × brand factor, range ×0.9…×1.15 |
| `tgRepairPrices` | optional exact prices (brand, model, issue, price, durationMin) |
| `tgCustomers`, `tgCarts`, `tgOrders`, `tgQuotes`, `tgPosts`, `tgCounters` | filled by the bot and the API (phases 2–5) |
| `users` | **shared with the app**: staff accounts and roles (admin, manager → admin; sales, reception → sales; inventory; technician) |

## Phase 1 — setup and seed (do once)

You need a PC with internet. Commands are the same on Windows (PowerShell) and Mac, except where noted.

1. **Install Node 20** from <https://nodejs.org> (LTS), then the Firebase tools:
   ```
   npm i -g firebase-tools
   firebase login
   ```
2. **Firebase console** (<https://console.firebase.google.com>, your existing Mahdi Repair project):
   - Check the plan is **Blaze** (bottom left). Functions and the scheduler need it.
   - Build → **Storage** → Get started (for product photos, used in phase 6).
   - Build → **Hosting** → Get started (just click through; we deploy from the PC).
   - Firestore and Authentication (email/password) are already on for the app.
3. **Get the code** (if not done yet) and pick the project:
   ```
   git clone https://github.com/ChihabFortas/MAHDI-REPAIR.git
   cd MAHDI-REPAIR
   git checkout claude/project-thread-s1fr6d
   firebase use --add
   ```
   Choose your project and type `default` as the alias. This writes `.firebaserc`.
4. **Install and test the functions code:**
   ```
   cd telegram/functions
   npm install
   npm test
   ```
   You should see `# pass 6` and `# fail 0`.
5. **Give the seed script access to the database.** Firebase console → ⚙ Project settings → Service accounts →
   **Generate new private key**. Save the file **outside** the MAHDI-REPAIR folder, e.g. `C:\keys\mahdi-sa.json`.
   Never put it in the repository or send it to anyone.
   - Windows PowerShell: `$env:GOOGLE_APPLICATION_CREDENTIALS="C:\keys\mahdi-sa.json"`
   - Mac: `export GOOGLE_APPLICATION_CREDENTIALS=~/keys/mahdi-sa.json`
6. **Load the sample data** (still in `telegram/functions`), with the email you use to log in to the app:
   ```
   npm run seed -- your-email@example.com
   ```
   Expected: `tgCategories 6 written`, `tgProducts 12 written`, `tgBrands 11 written`, `tgRepairIssues 8 written`,
   then your login: "exists" and your role in `users` (left as it is). Running it again writes nothing new.
   `--force` at the end overwrites the sample documents (resets their prices and stock).
   When finished, you can delete the key file and close the window.
7. **Check the deploy works** (from the repository root):
   ```
   cd ../..
   firebase deploy --only functions:telegram,hosting
   ```
   Then open `https://europe-west1-<your-project>.cloudfunctions.net/tgPing` → `{"ok":true,…}`
   and `https://<your-project>.web.app/app/` → the Mini App (demo data for now).

**Important:** always deploy with `--only functions:telegram,hosting` (later also `storage`). A plain `firebase deploy`
would also publish `firestore.rules` and the app's AI functions.

### Phase 1 test

- [ ] `npm test` passes.
- [ ] Firebase console → Firestore: the collections `tgCategories` (6), `tgProducts` (12), `tgBrands` (11), `tgRepairIssues` (8) exist.
- [ ] Nothing changed in the app: Stock → Products and Online orders look the same as before.
- [ ] `tgPing` answers and `/app/` opens.

## For developers

- Build: `npm run build` (TypeScript → `lib/`). Tests: `npm test`.
- Local emulators (no real data touched), from the repository root:
  `firebase emulators:start --only firestore,auth --project demo-mahdi`, then in `telegram/functions`
  set `FIRESTORE_EMULATOR_HOST=127.0.0.1:8080`, `FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099`, `GCLOUD_PROJECT=demo-mahdi` and run the seed.
- Collection names are only in `src/lib/firestore.ts` (`COL`).
