/**
 * Mahdi Repair Telegram shop — Cloud Functions entry point (codebase "telegram").
 *
 * Built in phases. Phase 1 only has `tgPing` to check that the deploy works.
 * Coming next: api (phase 2), bot (phases 3-4), onOrderStatusChange + dailyPost (phase 5).
 */
import { onRequest } from "firebase-functions/v2/https";
import { REGION } from "./config";

/** GET → { ok: true }. Lets you check the deploy and the region. */
export const tgPing = onRequest({ region: REGION, maxInstances: 2 }, (_req, res) => {
  res.json({ ok: true, service: "mahdi-telegram", time: new Date().toISOString() });
});
