/**
 * Load the sample data into Firestore and make sure an admin can log in to the panel.
 *
 *   npm run seed -- admin@email.com            add what is missing (never overwrites)
 *   npm run seed -- admin@email.com --force    overwrite the sample documents (resets prices and stock!)
 *
 * Credentials: run `gcloud auth application-default login` once, or set
 * GOOGLE_APPLICATION_CREDENTIALS to a service-account key kept OUTSIDE the repository.
 * The project is read from GCLOUD_PROJECT or the repository's .firebaserc.
 * With FIRESTORE_EMULATOR_HOST / FIREBASE_AUTH_EMULATOR_HOST set, it writes to the emulators instead.
 */
import * as fs from "fs";
import * as path from "path";

// Pick the project before firebase-admin starts.
if (!process.env.GCLOUD_PROJECT) {
  try {
    const rc = JSON.parse(fs.readFileSync(path.join(__dirname, "../../../../.firebaserc"), "utf8"));
    if (rc.projects?.default) process.env.GCLOUD_PROJECT = rc.projects.default;
  } catch { /* no .firebaserc: firebase-admin will try its own defaults */ }
}

import { getAuth } from "firebase-admin/auth";
import { db, COL, FieldValue } from "../lib/firestore";
import { CATEGORIES, PRODUCTS, BRANDS, REPAIR_ISSUES } from "./data";

const args = process.argv.slice(2);
const force = args.includes("--force");
const email = args.find((a) => a.includes("@"));

/** Write each document unless it exists (or always with --force). Returns [written, skipped]. */
async function load(col: string, docs: Record<string, object>, withDates = false): Promise<[number, number]> {
  let written = 0, skipped = 0;
  const batch = db.batch();
  for (const [id, data] of Object.entries(docs)) {
    const ref = db.collection(col).doc(id);
    if (!force && (await ref.get()).exists) { skipped++; continue; }
    const extra = withDates ? { createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() } : {};
    batch.set(ref, { ...data, ...extra });
    written++;
  }
  if (written) await batch.commit();
  console.log(`  ${col.padEnd(16)} ${written} written, ${skipped} already there`);
  return [written, skipped];
}

async function ensureAdmin(mail: string) {
  const auth = getAuth();
  let user;
  try {
    user = await auth.getUserByEmail(mail);
    console.log(`  login ${mail} exists`);
  } catch (e: any) {
    if (e.code !== "auth/user-not-found") throw e;
    user = await auth.createUser({ email: mail });
    const link = await auth.generatePasswordResetLink(mail);
    console.log(`  login ${mail} created. Open this link once to choose its password:\n  ${link}`);
  }
  // Staff are the shop app's users/{uid}. Never change the role of an existing user.
  const ref = db.collection(COL.staff).doc(user.uid);
  const snap = await ref.get();
  if (snap.exists) {
    const d = snap.data()!;
    console.log(`  ${COL.staff}/${user.uid}: role "${d.role}", active ${d.active} (left as it is)`);
    if (!["admin", "manager"].includes(d.role)) console.log("  ⚠ this account is not admin or manager: give it the role in the app (Team → People) to use the Telegram admin panel.");
  } else {
    await ref.set({ email: mail, name: "Admin", role: "admin", active: true, createdAt: FieldValue.serverTimestamp(), createdBy: "telegram-seed" });
    console.log(`  ${COL.staff}/${user.uid} created with role admin`);
  }
}

async function main() {
  console.log(`Project: ${process.env.GCLOUD_PROJECT || "(default credentials)"}${process.env.FIRESTORE_EMULATOR_HOST ? " — EMULATOR" : ""}${force ? " — FORCE (overwrite)" : ""}`);
  await load(COL.categories, CATEGORIES);
  await load(COL.products, Object.fromEntries(Object.entries(PRODUCTS).map(([id, p]) => [id, { ...p, featured: !!p.featured, active: true }])), true);
  await load(COL.brands, BRANDS);
  await load(COL.repairIssues, REPAIR_ISSUES);
  if (email) await ensureAdmin(email);
  else console.log("  (no admin email given: skipped the admin login)");
  console.log("Done.");
}

main().then(() => process.exit(0)).catch((e) => {
  console.error("Seed failed:", e.message || e);
  if (/credential|ADC|default credentials/i.test(String(e.message))) {
    console.error("→ Run `gcloud auth application-default login`, or set GOOGLE_APPLICATION_CREDENTIALS (see README).");
  }
  process.exit(1);
});
