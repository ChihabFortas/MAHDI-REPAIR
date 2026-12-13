/**
 * Settings and secrets.
 * Secrets are set once with:  firebase functions:secrets:set NAME
 * Plain settings are asked by `firebase deploy` the first time and saved in
 * functions/.env.<projectId> (not secret: phone, fee, URLs).
 * Never put the bot token in code, in git or in the Mini App.
 */
import { defineSecret, defineString, defineInt } from "firebase-functions/params";

export const REGION = "europe-west1";

// --- secrets (Secret Manager) ---
export const BOT_TOKEN = defineSecret("BOT_TOKEN");
export const WEBHOOK_SECRET = defineSecret("WEBHOOK_SECRET"); // checked on X-Telegram-Bot-Api-Secret-Token

// --- settings ---
export const STAFF_CHAT_ID = defineString("STAFF_CHAT_ID", { description: "Private staff group id (e.g. -1001234567890)" });
export const CHANNEL_ID = defineString("CHANNEL_ID", { default: "@mahdirepair", description: "Channel @username or numeric id" });
export const MINIAPP_URL = defineString("MINIAPP_URL", { description: "https://<project>.web.app/app/" });
export const ADMIN_TELEGRAM_IDS = defineString("ADMIN_TELEGRAM_IDS", { default: "", description: "Telegram user ids of admins, comma-separated" });
export const SHOP_PHONE = defineString("SHOP_PHONE", { description: "Shop phone shown to customers" });
export const DELIVERY_FEE = defineInt("DELIVERY_FEE", { default: 300, description: "Delivery fee in DA" });

/** Admin Telegram ids as numbers. */
export function adminTelegramIds(): number[] {
  return ADMIN_TELEGRAM_IDS.value()
    .split(",")
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isFinite(n) && n > 0);
}
