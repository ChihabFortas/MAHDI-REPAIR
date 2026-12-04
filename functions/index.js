/* AI business advisor for Mahdi Repair.
   The browser sends a compact summary of the shop's numbers (no customer names/phones); this function checks that the
   caller is an active manager/admin, adds the Anthropic API key (kept as a secret, never in the web page) and returns the answer. */
const {onCall, HttpsError} = require('firebase-functions/v2/https');
const {defineSecret} = require('firebase-functions/params');
const admin = require('firebase-admin');
admin.initializeApp();
const KEY = defineSecret('ANTHROPIC_API_KEY');
const MODEL = process.env.CLAUDE_MODEL || 'claude-sonnet-5-5';
const LANG = {en: 'English', fr: 'French', ar: 'Arabic'};
const SYSTEM = (lang) => `You are the business advisor of "Mahdi Repair", a small phone/tablet/laptop repair and electronics sales shop in Algeria (it also has an online shop and sells to wholesale clients).
You receive a JSON summary of the shop's current numbers (current month vs previous month, open repair tickets by stage, alerts).
Rules:
- Answer ONLY in ${LANG[lang] || 'English'}. Be practical, concrete and short (max ~250 words unless asked for more). Plain text, short paragraphs or a few bullet lines; no tables, no markdown headings.
- Base every statement on the numbers given. Never invent figures. If data is missing say so and say what to record to know it.
- Prioritise: first what is going wrong and what to do today (delays in reception, diagnosis, repair, waiting for approval or parts, uncollected devices, unpaid money), then ideas to increase sales and margin, then how to manage the team and stock.
- Give actions the owner can do this week (call customers, change an offer, reorder a part, rebalance technicians, adjust prices), with the reason.
- Currency amounts are in the shop's currency; do not convert.`;

exports.advisor = onCall({secrets: [KEY], region: 'europe-west1', timeoutSeconds: 90, memory: '256MiB', cors: true, maxInstances: 5}, async (req) => {
  if (!req.auth) throw new HttpsError('unauthenticated', 'Sign in first.');
  const u = await admin.firestore().doc('users/' + req.auth.uid).get();
  const p = u.exists ? u.data() : null;
  if (!p || p.active !== true || !['manager', 'admin'].includes(p.role)) throw new HttpsError('permission-denied', 'Managers and admins only.');
  const d = req.data || {};
  const lang = LANG[d.lang] ? d.lang : 'en';
  const facts = JSON.stringify(d.facts || {});
  if (facts.length > 30000) throw new HttpsError('invalid-argument', 'Data too large.');
  const q = String(d.question || '').slice(0, 1500).trim() ||
    'Write the monthly executive summary: what is going well, what is going wrong, and the 5 most important actions for the next 7 days.';
  const hist = Array.isArray(d.history) ? d.history.slice(-6).map(m => ({role: m.role === 'assistant' ? 'assistant' : 'user', content: String(m.content || '').slice(0, 2000)})) : [];
  while (hist.length && hist[0].role !== 'user') hist.shift();
  const messages = [...hist, {role: 'user', content: 'SHOP DATA (JSON):\n' + facts + '\n\nQUESTION:\n' + q}];
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {'content-type': 'application/json', 'x-api-key': KEY.value(), 'anthropic-version': '2023-06-01'},
    body: JSON.stringify({model: MODEL, max_tokens: 1200, system: SYSTEM(lang), messages})
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    console.error('anthropic', r.status, JSON.stringify(j).slice(0, 400));
    throw new HttpsError('internal', 'AI service error (' + r.status + '). Check the API key and model name.');
  }
  const text = (j.content || []).filter(b => b.type === 'text').map(b => b.text).join('\n').trim();
  return {text};
});

/* Staff logins (v74): a manager can set a new password for the staff they manage (reception, sales, technician,
   inventory); an admin for anyone. Roles can never be changed here. Deploy: firebase deploy --only functions */
const STAFF_ROLES = ['reception', 'sales', 'technician', 'inventory'];
exports.staffLogin = onCall({region: 'europe-west1', cors: true, maxInstances: 5}, async (req) => {
  if (!req.auth) throw new HttpsError('unauthenticated', 'Sign in first.');
  const db = admin.firestore();
  const me = (await db.doc('users/' + req.auth.uid).get()).data();
  if (!me || me.active !== true || !['manager', 'admin'].includes(me.role)) throw new HttpsError('permission-denied', 'Managers and admins only.');
  const d = req.data || {};
  const uid = String(d.uid || '');
  const target = (await db.doc('users/' + uid).get()).data();
  if (!target) throw new HttpsError('not-found', 'Unknown staff member.');
  if (me.role !== 'admin' && !STAFF_ROLES.includes(target.role)) throw new HttpsError('permission-denied', 'Only an admin can change the login of a manager or admin.');
  const pw = String(d.password || '');
  if (pw.length < 6) throw new HttpsError('invalid-argument', 'The password needs at least 6 characters.');
  await admin.auth().updateUser(uid, {password: pw});
  await db.collection('audit').add({action: 'user.password', detail: target.email || uid, by: me.email || req.auth.uid, role: me.role, at: admin.firestore.FieldValue.serverTimestamp()});
  return {ok: true};
});

/* ---------------- Telegram: wholesale bot + private channel posts (see functions/telegram/) ----------------
   Secret: firebase functions:secrets:set TELEGRAM_BOT_TOKEN   (the token from @BotFather)
   Then press "Connect the bot" in Online orders → ✈️ Telegram (calls telegramSetup). */
const {onRequest} = require('firebase-functions/v2/https');
const {onSchedule} = require('firebase-functions/v2/scheduler');
const {onDocumentUpdated} = require('firebase-functions/v2/firestore');
const crypto = require('crypto');
const {createBot} = require('./telegram/bot');
const {telegramApi} = require('./telegram/api');
const poster = require('./telegram/poster');
const TG = defineSecret('TELEGRAM_BOT_TOKEN');
const REGION = 'europe-west1', TZ = 'Africa/Algiers';
const FV = () => admin.firestore.FieldValue;
const tgBot = () => createBot({db: admin.firestore(), api: telegramApi(TG.value()), FV: FV()});
const hookSecret = () => crypto.createHash('sha256').update('mr-tg:' + TG.value()).digest('hex').slice(0, 48);
async function boss(req, roles = ['manager', 'admin']) {
  if (!req.auth) throw new HttpsError('unauthenticated', 'Sign in first.');
  const p = (await admin.firestore().doc('users/' + req.auth.uid).get()).data();
  if (!p || p.active !== true || !roles.includes(p.role)) throw new HttpsError('permission-denied', 'Managers and admins only.');
  return p;
}

/* Telegram sends every client message here */
exports.telegram = onRequest({secrets: [TG], region: REGION, maxInstances: 10, timeoutSeconds: 60, memory: '256MiB'}, async (req, res) => {
  if (req.method !== 'POST' || req.get('X-Telegram-Bot-Api-Secret-Token') !== hookSecret()) { res.status(403).send('forbidden'); return; }
  try { await tgBot().handle(req.body || {}); } catch (e) { console.error('telegram update', e.message); }
  res.status(200).send('ok'); // always 200: Telegram would otherwise resend the same message again and again
});

/* "Connect the bot": registers the webhook and the command menu, saves the bot's name */
exports.telegramSetup = onCall({secrets: [TG], region: REGION, cors: true, maxInstances: 2}, async (req) => {
  await boss(req, ['admin']);
  const api = telegramApi(TG.value()), me = await api('getMe');
  const url = (req.data && req.data.url) || `https://${REGION}-${process.env.GCLOUD_PROJECT}.cloudfunctions.net/telegram`;
  await api('setWebhook', {url, secret_token: hookSecret(), allowed_updates: ['message', 'callback_query', 'my_chat_member'], drop_pending_updates: true});
  const cmds = {fr: [['chercher', 'Chercher un produit'], ['compat', 'Produits compatibles avec un modèle'], ['panier', 'Mon panier'], ['commandes', 'Mes commandes'], ['langue', 'Langue']],
    ar: [['chercher', 'البحث عن منتج'], ['compat', 'منتجات متوافقة مع موديل'], ['panier', 'سلتي'], ['commandes', 'طلباتي'], ['langue', 'اللغة']],
    en: [['search', 'Search a product'], ['compat', 'Products that fit a model'], ['cart', 'My cart'], ['orders', 'My orders'], ['language', 'Language']]};
  for (const [lang, L] of Object.entries(cmds)) await api('setMyCommands', {commands: L.map(([command, description]) => ({command, description})), ...(lang === 'fr' ? {} : {language_code: lang})});
  let channel = null; const s = (await admin.firestore().doc('settings/telegram').get()).data() || {};
  if (s.channelId) { try { const ch = await api('getChat', {chat_id: s.channelId}); const m = await api('getChatMember', {chat_id: s.channelId, user_id: me.id}); channel = {title: ch.title, admin: m.status === 'administrator' && m.can_post_messages !== false}; } catch (e) { channel = {error: e.message}; } }
  await admin.firestore().doc('settings/telegram').set({botUsername: me.username, botName: me.first_name, webhook: url, connectedAt: FV().serverTimestamp()}, {merge: true});
  return {bot: me.username, channel};
});

/* "Preview" / "Post now" in the app */
exports.telegramPostNow = onCall({secrets: [TG], region: REGION, cors: true, maxInstances: 2, timeoutSeconds: 120}, async (req) => {
  await boss(req);
  const d = req.data || {};
  try { return await poster.postNext(admin.firestore(), telegramApi(TG.value()), FV(), {count: Math.min(10, Number(d.count) || 0), dry: !!d.dry}); }
  catch (e) { throw new HttpsError('failed-precondition', e.message); }
});

/* every hour: posts the next products at the posting hours chosen in the app */
exports.telegramHourly = onSchedule({schedule: '0 7-22 * * *', timeZone: TZ, secrets: [TG], region: REGION, timeoutSeconds: 120}, async () => {
  const hour = Number(new Intl.DateTimeFormat('en-GB', {hour: 'numeric', hourCycle: 'h23', timeZone: TZ}).format(new Date()));
  const r = await poster.hourly(admin.firestore(), telegramApi(TG.value()), FV(), hour);
  console.log('telegram hourly', hour, JSON.stringify({posted: r.posted, left: r.left, skipped: r.skipped}));
});

/* the client is told in Telegram when the shop moves their order on, and when their access is approved */
exports.telegramOrderStatus = onDocumentUpdated({document: 'orders/{id}', secrets: [TG], region: REGION}, async (e) => {
  const a = e.data.after.data(), b = e.data.before.data() || {};
  if (a && a.channel === 'telegram') await tgBot().notifyOrder(a, b);
});
exports.telegramAccess = onDocumentUpdated({document: 'b2b/{id}', secrets: [TG], region: REGION}, async (e) => {
  const a = e.data.after.data(), b = e.data.before.data() || {};
  if (a && a.tgChatId) await tgBot().notifyAccess(a, b);
});
