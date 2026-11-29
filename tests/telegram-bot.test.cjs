// Telegram bot logic test: a wholesale client links by phone, searches, checks compatibility, fills a cart and orders.
// Run: node tests/telegram-bot.test.cjs   (no Telegram, no Firebase: both are faked)
const assert = require('node:assert/strict');
const {fakeDb} = require('./fake-admin-firestore.cjs');
const {createBot} = require('../functions/telegram/bot');
const poster = require('../functions/telegram/poster');
const C = require('../functions/telegram/catalog');
const item = (id, title, price, qty, extra = {}) => [id, {title, brand: 'Samsung', category: 'LCD', grade: 'Original', price, qty, src: 'parts', sid: id.replace('parts_', ''), thumb: '', ts: 0, ...extra}];
const db = fakeDb({
  shopItems: Object.fromEntries([item('parts_A12', 'Écran Samsung A12', 2200, 10, {model: 'A12'}), item('parts_A52', 'Ecran Samsung A52 OLED', 5200, 2), item('parts_BAT11', 'Batterie iPhone 11', 2500, 0, {brand: 'Apple', category: 'Battery'})]),
  shopDetails: {parts_A12: {compat: ['A12', 'M12', 'F12', 'A13 5G', 'A04S']}, parts_A52: {compat: ['A52', 'A52s']}},
  tierPrices: {'w__parts_A12': {tier: 'w', sid: 'parts_A12', price: 1650}, 'w__parts_A52': {tier: 'w', sid: 'parts_A52', price: 4300}},
  shopPublic: {config: {fee: 600, freeOver: 0, pickup: true, currency: 'DA', name: 'NOVA TELECOM', whatsapp: '0778080141'}},
  b2b: {u1: {name: 'Bitam Télécom', phone: '0555 12 34 56', status: 'approved', tier: 'w', discount: 0}, u2: {name: 'Pending shop', phone: '0666000000', status: 'pending', tier: 'w'}},
  settings: {telegram: {channelId: '@wholesale', botUsername: 'MahdiGrosBot', low: 3}}
});
const sent = []; let mid = 100;
const api = async (method, p) => { sent.push({method, ...p}); return {message_id: ++mid}; };
const bot = createBot({db, api, FV: db.FV});
const last = () => sent[sent.length - 1], texts = () => sent.filter(x => x.text || x.caption).map(x => x.text || x.caption);
const from = {id: 777, first_name: 'Ali', language_code: 'fr', username: 'ali'};
const msg = text => bot.handle({message: {chat: {id: 777, type: 'private'}, from, text}});
const tap = (data, message_id = 1) => bot.handle({callback_query: {id: 'cq' + Math.random(), from, data, message: {message_id, chat: {id: 777}}}});
let n = 0; const ok = async (name, f) => { C.reset(); sent.length = 0; await f(); n++; console.log('✓', name); };
(async () => {
  await ok('not linked yet: search asks to verify first', async () => { await msg('écran'); assert.match(last().text, /\/start/); });
  await ok('/start asks for the phone with a share button', async () => { await msg('/start'); assert.equal(last().reply_markup.keyboard[0][0].request_contact, true); });
  await ok('sharing someone else\'s contact is refused', async () => { await bot.handle({message: {chat: {id: 777, type: 'private'}, from, contact: {phone_number: '+213555123456', user_id: 999}}}); assert.match(last().text, /propre numéro/); });
  await ok('own phone in another format links the approved wholesale client', async () => {
    await bot.handle({message: {chat: {id: 777, type: 'private'}, from, contact: {phone_number: '+213555123456', user_id: 777, first_name: 'Ali'}}});
    assert.equal(db.D.tgUsers['777'].b2bId, 'u1'); assert.equal(db.D.b2b.u1.tgChatId, 777); assert.match(texts().join(), /Bienvenue Bitam/); });
  await ok('search in French, accents and synonyms (lcd = écran), wholesale price, no exact quantity', async () => {
    await msg('lcd a12'); const t = last().text; assert.match(t, /Écran Samsung A12/); assert.match(t, /1 650 DA/); assert.match(t, /En stock/); assert.doesNotMatch(t, /10/); });
  await ok('few left / out of stock labels', async () => { await msg('samsung'); assert.match(last().text, /A52 OLED[\s\S]*Presque épuisé/); await msg('batterie'); assert.match(last().text, /Rupture/); });
  await ok('compatibility: /compat A04S finds the A12 screen', async () => { await msg('/compat a04s'); assert.match(last().text, /Compatible avec[\s\S]*Écran Samsung A12/); assert.doesNotMatch(last().text, /A52/); });
  await ok('add to cart; out of stock and over-stock are refused', async () => {
    await tap('a:parts_A12'); await tap('a:parts_A12'); assert.equal(db.D.tgUsers['777'].cart.parts_A12, 2); assert.match(last().text, /2 article/);
    await tap('a:parts_BAT11'); assert.match(last().text, /rupture/); await tap('a:parts_A52'); await tap('a:parts_A52'); await tap('a:parts_A52'); assert.match(last().text, /insuffisant/); assert.equal(db.D.tgUsers['777'].cart.parts_A52, 2); });
  await ok('cart shows lines and total; ➖ removes one', async () => {
    await msg('/panier'); assert.match(last().text, /2 × Écran Samsung A12 — 3 300 DA[\s\S]*Total: 11 900 DA/); await tap('m:parts_A52', 55); assert.equal(last().method, 'editMessageText'); assert.equal(db.D.tgUsers['777'].cart.parts_A52, 1); });
  await ok('order with delivery: address, summary with fee, confirm → order in the shop', async () => {
    await tap('o'); assert.match(last().text, /recevoir/); await tap('dh'); assert.match(last().text, /adresse/); await msg('Alger, Bab Ezzouar, Cité 5 Juillet');
    assert.match(last().text, /Livraison: 600 DA[\s\S]*Total: 8 200 DA[\s\S]*Bab Ezzouar/); await tap('ok');
    const code = Object.keys(db.D.orders)[0], o = db.D.orders[code];
    assert.match(code, /^TG-/); assert.equal(o.channel, 'telegram'); assert.equal(o.status, 'new'); assert.equal(o.total, 8200); assert.equal(o.customer.name, 'Bitam Télécom'); assert.equal(o.items[0].price, 1650); assert.equal(o.items[0].sid, 'A12');
    assert.ok(db.D.orderTrack[code]); assert.deepEqual(db.D.tgUsers['777'].cart, {}); assert.match(last().text, new RegExp(code)); });
  await ok('the shop moves the order on → the client gets a message with tracking', async () => {
    const code = Object.keys(db.D.orders)[0], o = db.D.orders[code];
    await bot.notifyOrder({...o, status: 'shipped', carrier: 'Yalidine', trackingNumber: 'YAL123'}, o); assert.match(last().text, /expédiée[\s\S]*YAL123/); assert.equal(last().chat_id, 777); });
  await ok('blocked by the shop → the bot stops answering prices', async () => { db.D.b2b.u1.status = 'blocked'; await msg('a12'); assert.match(last().text, /pas actif/); db.D.b2b.u1.status = 'approved'; });
  await ok('unknown phone → access request appears in Wholesale clients, approval is announced', async () => {
    const f2 = {id: 888, first_name: 'Sami', language_code: 'ar'};
    await bot.handle({message: {chat: {id: 888, type: 'private'}, from: f2, contact: {phone_number: '0799887766', user_id: 888, first_name: 'Sami'}}});
    assert.equal(db.D.b2b.tg_888.status, 'pending'); assert.equal(db.D.b2b.tg_888.source, 'telegram'); assert.match(last().text, /تم إرسال الطلب/);
    await bot.notifyAccess({...db.D.b2b.tg_888, status: 'approved'}, db.D.b2b.tg_888); assert.match(texts().join(), /تم تفعيل/); });
  await ok('channel post follows the template: name in capitals, compatible models, wholesale price, order button', async () => {
    const r = await poster.postNext(db, api, db.FV, {}); assert.equal(r.posted, 2);
    const p = sent.find(x => x.method === 'sendMessage' && x.chat_id === '@wholesale');
    assert.match(p.text, /☀️ NOVA TELECOM ☀️/); assert.match(p.text, /🔻 ÉCRAN SAMSUNG A12 🔻/); assert.match(p.text, /PRIX/); assert.match(p.text, /0778080141/);
    assert.equal(p.reply_markup.inline_keyboard[0][0].url.startsWith('https://t.me/MahdiGrosBot?start=i_parts_'), true); });
  await ok('next post: nothing new until a price changes or a product comes back', async () => {
    let r = await poster.postNext(db, api, db.FV, {dry: true}); assert.equal(r.items.length + r.left, 0);
    db.D.tierPrices['w__parts_A12'].price = 1500; db.D.shopItems.parts_BAT11.qty = 5; C.reset();
    r = await poster.postNext(db, api, db.FV, {count: 5, dry: true}); assert.deepEqual(r.items.map(x => x.reason).sort(), ['', 'price']);
    db.D.shopItems.parts_A52.qty = 0; await poster.postNext(db, api, db.FV, {count: 5}); assert.equal(db.D.tgPosts.parts_A52.out, true);
    db.D.shopItems.parts_A52.qty = 4; r = await poster.postNext(db, api, db.FV, {dry: true}); assert.equal(r.items[0].reason, 'back'); assert.match(r.items[0].caption, /DE RETOUR EN STOCK/); });
  await ok('deep link from a channel post opens that product for a linked client', async () => { await msg('/start i_parts_A12'); assert.match(texts().join(), /Écran Samsung A12[\s\S]*Compatible: A12, M12/); });
  await ok('making the bot admin of the private channel saves the channel for the app', async () => {
    await bot.handle({my_chat_member: {chat: {id: -1001234567890, type: 'channel', title: 'Mahdi Gros'}, new_chat_member: {status: 'administrator'}}});
    assert.equal(db.D.settings.telegram.detected.id, '-1001234567890'); assert.equal(db.D.settings.telegram.detected.title, 'Mahdi Gros'); });
  console.log(`\n${n} checks passed`);
})().catch(e => { console.error('✗', e.message); process.exit(1); });
