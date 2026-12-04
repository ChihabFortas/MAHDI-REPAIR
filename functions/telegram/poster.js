// Daily posts in the private wholesale channel. At each posting hour it publishes the next products (2 by default):
// first every product in stock that was never posted, then – as they happen – restocked products and new prices.
// tgPosts/{itemId} remembers the price posted and whether the product was seen out of stock.
const C = require('./catalog');
const {tx} = require('./texts');
const {sendPhoto, enc} = require('./bot');

const DEFAULT_TEMPLATE = `{tag}
☀️ {shop} ☀️

🔻 {TITLE} 🔻
📱 {COMPAT} يمشي
💰 PRIX {price}
{stock}

🔷 الواتساب:
{whatsapp}
🚚 التوصيل متوفر لجميع الولايات`;
const DEFAULTS = {hours: [9, 11, 13, 15, 17], perPost: 2, low: 3, lang: 'fr', enabled: true, template: DEFAULT_TEMPLATE,
  tags: {new: '🏃 NOUVELLE ARRIVAGE', back: '🔁 DE RETOUR EN STOCK', price: '💲 NOUVEAU PRIX'}};
const settings = tg => ({...DEFAULTS, ...(tg || {}), tags: {...DEFAULTS.tags, ...((tg && tg.tags) || {})}});
const NEW_DAYS = 7;

/* fills {placeholders}; a line whose placeholders are all empty is left out */
function render(tpl, v) {
  return String(tpl || DEFAULT_TEMPLATE).split('\n').map(line => {
    const keys = [...line.matchAll(/\{(\w+)\}/g)].map(m => m[1]);
    if (keys.length && keys.every(k => !String(v[k] ?? '').trim())) return null;
    return line.replace(/\{(\w+)\}/g, (m, k) => (k in v ? String(v[k] ?? '') : m));
  }).filter(l => l !== null).join('\n').replace(/\n{3,}/g, '\n\n').trim();
}
function values(c, s, i, reason) {
  const t = tx(s.lang), compat = i.compat.length ? i.compat : (i.model ? [i.model] : []);
  return {tag: reason ? s.tags[reason] || '' : '', title: i.title, TITLE: String(i.title || '').toUpperCase(), brand: i.brand || '', grade: i.grade || '',
    compat: compat.join(' '), COMPAT: compat.join(' ').toUpperCase(), price: C.money(C.wholesalePrice(c, i), c.cfg.currency),
    stock: t[{in: 'inStock', few: 'few', out: 'out'}[C.stockLevel(c, i)]], shop: s.shopName || c.cfg.name || 'MAHDI REPAIR',
    whatsapp: s.whatsapp || [c.cfg.whatsapp, c.cfg.phone].filter(Boolean).join('\n'), phone: c.cfg.phone || ''};
}

/* the products waiting to be posted, in posting order */
async function queue(db, c) {
  const posts = new Map((await db.collection('tgPosts').get()).docs.map(d => [d.id, d.data()]));
  const fresh = i => { const t = Number(i.ts) || 0; return t > 0 && Date.now() - (t < 1e12 ? t * 1000 : t) < NEW_DAYS * 864e5; };
  const out = [], seenOut = [];
  for (const i of c.items) {
    const st = posts.get(i.id), wp = C.wholesalePrice(c, i);
    if ((Number(i.qty) || 0) <= 0) { if (st && !st.out) seenOut.push(i.id); continue; }
    if (!(wp > 0)) continue;
    const reason = !st ? (fresh(i) ? 'new' : '') : st.out ? 'back' : Number(st.price) !== wp ? 'price' : null;
    if (reason !== null) out.push({i, reason, wp, rank: reason === 'back' || reason === 'price' || reason === 'new' ? 0 : 1});
  }
  out.sort((a, b) => a.rank - b.rank || (Number(b.i.ts) || 0) - (Number(a.i.ts) || 0) || String(a.i.title).localeCompare(String(b.i.title)));
  return {list: out, seenOut};
}

/* post the next products now (or only show them with dry:true) */
async function postNext(db, api, FV, {count, dry} = {}) {
  const c = await C.load(db, true), s = settings(c.tg);
  if (!dry && !s.channelId) throw new Error('No channel set: add the channel in Telegram settings.');
  const {list, seenOut} = await queue(db, c), take = list.slice(0, Math.max(1, Number(count || s.perPost) || 2));
  if (!dry) for (const id of seenOut) await db.doc('tgPosts/' + id).set({out: true, outAt: FV.serverTimestamp()}, {merge: true});
  const t = tx(s.lang), done = [];
  for (const {i, reason, wp} of take) {
    const caption = render(s.template, values(c, s, i, reason)).slice(0, 1024);
    const url = s.botUsername ? `https://t.me/${s.botUsername}?start=i_${enc(i.id)}` : '';
    if (!dry) {
      const markup = url ? {inline_keyboard: [[{text: t.orderUrl, url}]]} : undefined;
      const photo = await photoOf(db, i);
      let r;
      if (photo) { try { r = await sendPhoto(api, s.channelId, photo, caption, markup, true); } catch (e) { r = null; } }
      if (!r) r = await api('sendMessage', {chat_id: s.channelId, text: caption, reply_markup: markup, disable_web_page_preview: true});
      await db.doc('tgPosts/' + i.id).set({price: wp, out: false, reason, msgId: r && r.message_id || null, at: FV.serverTimestamp()}, {merge: true});
    }
    done.push({id: i.id, title: i.title, reason, caption});
  }
  return {posted: dry ? 0 : done.length, left: list.length - done.length, items: done};
}
async function photoOf(db, i) {
  if (i.thumb && /^https?:/.test(i.thumb)) return i.thumb;
  const s = await db.doc('shopDetails/' + i.id).get(), p = s.exists && s.data().photos;
  return (Array.isArray(p) && p[0]) || i.thumb || '';
}
/* hourly check: post only at the chosen hours (shop time) */
async function hourly(db, api, FV, hour) {
  const tg = await db.doc('settings/telegram').get(), s = settings(tg.exists ? tg.data() : {});
  if (!s.enabled || !s.channelId || !s.hours.map(Number).includes(hour)) return {skipped: true};
  return postNext(db, api, FV, {});
}
module.exports = {postNext, hourly, render, values, queue, settings, DEFAULT_TEMPLATE, DEFAULTS};
