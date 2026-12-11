# Setup

How to put Mahdi Repair online and keep it running. For what changed in each version, see [CHANGELOG.md](../CHANGELOG.md).

## Firebase

1. Firebase console: create a project and add a Web app (its settings go in *Configuration* below).
2. Build → Authentication → enable Email/Password and create the owner's user.
3. Build → Firestore Database → create it; paste `firestore.rules` in the Rules tab and Publish. Put the owner's e-mail in `isOwner()` at the top of `firestore.rules` first. Publish the rules again whenever a change says so.
4. Firebase → Authentication → Settings → Authorized domains: add your GitHub Pages domain.
5. Open the site and sign in with the owner's account: it becomes **admin** automatically. Add the other staff from **Team → People**.

## Configuration

`config.json` holds the Firebase settings and shop details. On every push the *Deploy website* workflow overrides them with GitHub variables (Settings → Secrets and variables → Actions → **Variables**; a **Secret** of the same name also works, Variables win when both exist):
`FIREBASE_API_KEY, FIREBASE_AUTH_DOMAIN, FIREBASE_PROJECT_ID, FIREBASE_APP_ID` (optional `FIREBASE_STORAGE_BUCKET, FIREBASE_MESSAGING_SENDER_ID`), `SHOP_NAME, SHOP_PHONE, SHOP_ADDRESS, SHOP_LOGO, TRACK_URL` (auto = your Pages address), `ADMIN_EMAILS` (comma separated), `IDLE_MINUTES`, `SITE_URL` (Android app).
`SHOP_NAME` also renames the site in page titles, menus and the manifest. One-time: Settings → Pages → Source = **GitHub Actions**. To build locally: `node scripts/build.mjs`.
Note: the same admin e-mail(s) must still be in `isOwner()` of `firestore.rules`.

## Website and Android app

Everything lives in this single repository:
- the website / web app (root files) → published by GitHub Pages
- `mobile/` → the Android/iPhone app shell (Capacitor). It opens your website, so web changes reach phones instantly.
- `.github/workflows/` → `android.yml` builds the Android app on every push; `daily-alerts.yml` and `push.yml` send alerts; `shop-reports.yml` sends the daily / weekly / monthly reports at 21:00.

1. GitHub: Settings → Pages → Source = **GitHub Actions** (the *Deploy website* workflow publishes the site).
2. Push this folder to the repository (branch `main`). The **Build Android app** workflow runs automatically (~5–8 min) and creates the release **"Android app (latest)"**.
3. Staff download `mahdi-repair.apk` from: Releases → *Android app (latest)* (link: `https://github.com/OWNER/REPO/releases/download/android-latest/mahdi-repair.apk`). If the repository is private, staff need a GitHub login that can view it — otherwise send them the file once, e.g. on WhatsApp.
4. Updating: just push changes. The web part updates by itself; a new APK is published at the same link (installs over the old one because the signing key is fixed in `mobile/debug.keystore`).
5. Push notifications when the app is closed: create the secret `GOOGLE_SERVICES_JSON` (Android app in Firebase, package `com.mahdirepair.app`) and `FIREBASE_SERVICE_ACCOUNT`; publish `firestore.rules`.
6. The app address is set automatically to `https://OWNER.github.io/REPO/app.html`. If you use another domain, add a repository variable `SITE_URL` with the full address of `app.html`.

The single iPhone user can also install the web app from Safari (Share → Add to Home Screen).

### iPhone app (needs a Mac + Apple Developer account)
```
cd mobile && npm install && npx cap add ios && npx capacitor-assets generate --ios && npx cap sync ios && npx cap open ios
```
In Xcode: choose your team, enable Push Notifications + Background Modes (Remote notifications), add GoogleService-Info.plist, add `NSCameraUsageDescription`, then Archive → TestFlight.

## AI advisor

The AI advisor (Analytics page and Team insights) runs as the Firebase Cloud Function `advisor` in `functions/`. Deploy it once:

1. Firebase console → upgrade the project to **Blaze** (pay-as-you-go).
2. Install tools: `npm i -g firebase-tools` then `firebase login`.
3. In this folder: `firebase use --add` (choose your project), then `cd functions && npm install && cd ..`.
4. `firebase functions:secrets:set ANTHROPIC_API_KEY` (paste your key from console.anthropic.com).
5. `firebase deploy --only functions`.
Optional: set another model with the `CLAUDE_MODEL` environment variable (default `claude-sonnet-5-5`). No Firestore rules change is needed.

## Printing

In the print dialog choose the Citizen CT-S300II, margins None, scale 100%; set paper size to match (80x50 / 45x35 mm) in the printer preferences once.
