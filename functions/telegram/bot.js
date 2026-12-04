// Telegram bot for wholesale clients: verify the client by phone, search products, compatibility, prices, stock level,
// cart and orders. Orders are written to `orders` like the online shop's, with channel:'telegram'.
// Everything it needs is passed in (db = firebase-admin Firestore, api = Telegram Bot API caller, FV = FieldValue) so it can be tested.
const C = require('./catalog');
const {tx, langOf} = require('./texts');
const PAGE = 6;
const esc = s => String(s == null ? '' : s).replace(/[&<>]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;'}[c]));
const cut = (s, n) => { s = String(s || ''); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
const kb = rows => ({inline_keyboard: rows.filter(r => r && r.length)});
const btn = (text, data) => ({text, callback_data: String(data).slice(0, 64)});
const rnd = n => { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = ''; for (let i = 0; i < n; i++) s += A[Math.floor(Math.random() * A.length)]; return s; };
/* item ids go into buttons and links: keep them short and safe */
const enc = id => /^[A-Za-z0-9_-]{1,50}$/.test(id) ? id : '~' + Buffer.from(id).toString('base64url').slice(0, 58);
const dec = s => s && s[0] === '~' ? Buffer.from(s.slice(1), 'base64url').toString() : s;

function createBot({db, api, FV}) {
  const users = db.collection('tgUsers');
  const level = (c, i, t) => t[{in: 'inStock', few: 'few', out: 'out'}[C.stockLevel(c, i)]];
  const cartCount = u => Object.values(u.cart || {}).reduce((a, q) => a + (Number(q) || 0), 0);
  const send = (chat, text, extra = {}) => api('sendMessage', {chat_id: chat, text, parse_mode: 'HTML', disable_web_page_preview: true, ...extra});
  const save = (u, data) => users.doc(String(u.id)).set({...data, updatedAt: FV.serverTimestamp()}, {merge: true});

  /* the wholesale access of this Telegram user (always read fresh: blocking takes effect at once) */
  async function access(u) {
    if (!u.b2bId) return null;
    const s = await db.doc('b2b/' + u.b2bId).get();
    return s.exists ? {...s.data(), id: s.id} : null;
  }
  async function gate(u, chat) {
    const b = await access(u), t = tx(u.lang);
    if (b && b.status === 'approved') return b;
    await send(chat, !u.b2bId ? t.needLink : b && b.status === 'pending' ? t.pending : t.blocked);
    return null;
  }

  async function askPhone(u, chat) {
    const t = tx(u.lang);
    await send(chat, t.shareAsk, {reply_markup: {keyboard: [[{text: t.shareBtn, request_contact: true}]], resize_keyboard: true, one_time_keyboard: true}});
  }

  /* contact shared → find the approved wholesale client with this phone, or send a request to the shop */
  async function onContact(u, chat, contact, from) {
    const t = tx(u.lang);
    if (!contact || contact.user_id !== from.id) return send(chat, t.ownContact);
    const key = C.phoneKey(contact.phone_number), name = [contact.first_name, contact.last_name].filter(Boolean).join(' ') || from.first_name || '';
    const all = (await db.collection('b2b').get()).docs.map(d => ({...d.data(), id: d.id}));
    const rank = {approved: 0, pending: 1, blocked: 2};
    const match = all.filter(b => key && C.phoneKey(b.phone) === key).sort((a, b) => (rank[a.status] ?? 3) - (rank[b.status] ?? 3))[0];
    const tg = {tgUserId: from.id, tgChatId: chat, tgUsername: from.username || ''};
    const off = {reply_markup: {remove_keyboard: true}};
    if (match) {
      await db.doc('b2b/' + match.id).set(tg, {merge: true});
      await save(u, {b2bId: match.id, phone: contact.phone_number, name});
      if (match.status === 'approved') { await send(chat, t.linked(esc(match.name || name)), off); await send(chat, t.help); if (u.after) await item({...u, b2bId: match.id}, chat, u.after); return; }
      return send(chat, match.status === 'pending' ? t.pending : t.blocked, off);
    }
    const id = 'tg_' + from.id;
    await db.doc('b2b/' + id).set({name, phone: contact.phone_number, email: '', company: '', status: 'pending', tier: 'w', discount: 0, source: 'telegram', ...tg, createdAt: FV.serverTimestamp()}, {merge: true});
    await save(u, {b2bId: id, phone: contact.phone_number, name});
    return send(chat, t.requestSent, off);
  }

  /* ---- search and product details ---- */
  async function results(u, chat, q, page, mode, msgId) {
    const b = await gate(u, chat); if (!b) return;
    const c = await C.load(db), t = tx(u.lang), cur = c.cfg.currency, L = C.search(c, q, mode === 'compat');
    if (!L.length) return send(chat, t.noResults(esc(q)));
    const pages = Math.ceil(L.length / PAGE); page = Math.max(0, Math.min(page, pages - 1));
    const P = L.slice(page * PAGE, page * PAGE + PAGE);
    const head = (mode === 'compat' ? t.compatResults : t.results)(esc(q), L.length) + (pages > 1 ? ` · ${page + 1}/${pages}` : '');
    const text = head + '\n\n' + P.map((i, k) => `${page * PAGE + k + 1}. <b>${esc(cut(i.title, 70))}</b>${i.grade ? ' · ' + esc(i.grade) : ''}\n    💰 ${C.money(C.priceFor(c, i, b), cur)} · ${level(c, i, t)}`).join('\n');
    const rows = P.map((i, k) => [btn(t.add(page * PAGE + k + 1), 'a:' + enc(i.id)), btn(t.info(page * PAGE + k + 1), 'i:' + enc(i.id))]);
    rows.push([page > 0 ? btn(t.prev, 'p:' + (page - 1)) : null, btn(t.cartBtn(cartCount(u)), 'c'), page < pages - 1 ? btn(t.next, 'p:' + (page + 1)) : null].filter(Boolean));
    await save(u, {q, mode: mode || 'search'});
    if (msgId) return api('editMessageText', {chat_id: chat, message_id: msgId, text, parse_mode: 'HTML', reply_markup: kb(rows)});
    return send(chat, text, {reply_markup: kb(rows)});
  }
  async function item(u, chat, id) {
    const b = await gate(u, chat); if (!b) return;
    const c = await C.load(db), t = tx(u.lang), i = c.byId.get(id);
    if (!i) return send(chat, t.unknown);
    const d = c.details.get(id) || {};
    const text = [`<b>${esc(i.title)}</b>`, [i.brand, i.grade, i.color].filter(Boolean).map(esc).join(' · '),
      i.compat.length ? `📱 ${t.compat}: ${esc(cut(i.compat.join(', '), 600))}` : '', d.warranty ? `🛡 ${t.warranty}: ${esc(d.warranty)}` : '',
      `💰 <b>${C.money(C.priceFor(c, i, b), c.cfg.currency)}</b> · ${level(c, i, t)}`].filter(Boolean).join('\n');
    const markup = kb([[btn(t.addBig, 'a:' + enc(i.id))], [btn(t.cartBtn(cartCount(u)), 'c')]]);
    const photo = await photoOf(i);
    if (photo) { try { return await sendPhoto(api, chat, photo, text, markup); } catch (e) { /* fall back to text */ } }
    return send(chat, text, {reply_markup: markup});
  }
  async function photoOf(i) {
    if (i.thumb && /^https?:/.test(i.thumb)) return i.thumb;
    const s = await db.doc('shopDetails/' + i.id).get(), p = s.exists && s.data().photos;
    return (Array.isArray(p) && p[0]) || i.thumb || '';
  }

  /* ---- cart ---- */
  async function add(u, chat, id, cq) {
    const b = await gate(u, chat); if (!b) return api('answerCallbackQuery', {callback_query_id: cq});
    const c = await C.load(db), t = tx(u.lang), i = c.byId.get(id);
    if (!i) return api('answerCallbackQuery', {callback_query_id: cq, text: t.unknown});
    if (C.stockLevel(c, i) === 'out') return api('answerCallbackQuery', {callback_query_id: cq, text: t.outNow, show_alert: true});
    const cart = {...(u.cart || {})}, q = (Number(cart[id]) || 0) + 1;
    if (q > (Number(i.qty) || 0)) return api('answerCallbackQuery', {callback_query_id: cq, text: t.notEnough, show_alert: true});
    cart[id] = q; await users.doc(String(u.id)).update({cart, updatedAt: FV.serverTimestamp()});
    return api('answerCallbackQuery', {callback_query_id: cq, text: t.added(cartCount({cart}))});
  }
  /* remove lines that no longer exist or no longer have enough stock */
  function fix(c, cart) {
    let changed = false; const out = {};
    for (const [id, q0] of Object.entries(cart || {})) {
      const i = c.byId.get(id), q = Math.min(Number(q0) || 0, i ? Number(i.qty) || 0 : 0);
      if (q !== Number(q0)) changed = true; if (q > 0) out[id] = q;
    }
    return {cart: out, changed};
  }
  function cartView(c, u, b, cart) {
    const t = tx(u.lang), cur = c.cfg.currency, L = Object.entries(cart).map(([id, q]) => ({i: c.byId.get(id), q})).filter(x => x.i);
    if (!L.length) return {text: t.cartEmpty, markup: kb([])};
    let tot = 0;
    const lines = L.map(({i, q}) => { const p = C.priceFor(c, i, b); tot += p * q; return `• ${q} × ${esc(cut(i.title, 60))} — ${C.money(p * q, cur)}`; });
    const rows = L.map(({i, q}) => [btn('➖', 'm:' + enc(i.id)), btn(`${cut(i.title, 22)} ×${q}`, 'i:' + enc(i.id)), btn('➕', 'P:' + enc(i.id))]);
    rows.push([btn(t.emptyBtn, 'x'), btn(t.orderBtn, 'o')]);
    return {text: `${t.cartTitle}\n\n${lines.join('\n')}\n\n<b>${t.total}: ${C.money(tot, cur)}</b>`, markup: kb(rows), total: tot, L};
  }
  async function showCart(u, chat, msgId) {
    const b = await gate(u, chat); if (!b) return;
    const c = await C.load(db), f = fix(c, u.cart);
    if (f.changed) await users.doc(String(u.id)).update({cart: f.cart});
    const v = cartView(c, u, b, f.cart);
    if (msgId) return api('editMessageText', {chat_id: chat, message_id: msgId, text: v.text, parse_mode: 'HTML', reply_markup: v.markup});
    return send(chat, v.text, {reply_markup: v.markup});
  }
  async function step(u, chat, id, d, msgId, cq) {
    const c = await C.load(db), i = c.byId.get(id), cart = {...(u.cart || {})}, q = (Number(cart[id]) || 0) + d;
    if (d > 0 && (!i || q > (Number(i.qty) || 0))) return api('answerCallbackQuery', {callback_query_id: cq, text: tx(u.lang).notEnough, show_alert: true});
    if (q > 0) cart[id] = q; else delete cart[id];
    await users.doc(String(u.id)).update({cart});
    await api('answerCallbackQuery', {callback_query_id: cq});
    return showCart({...u, cart}, chat, msgId);
  }

  /* ---- checkout: delivery or pickup → summary → confirm ---- */
  async function checkout(u, chat) {
    const b = await gate(u, chat); if (!b) return;
    const c = await C.load(db), t = tx(u.lang), f = fix(c, u.cart);
    if (f.changed) { await users.doc(String(u.id)).update({cart: f.cart}); await send(chat, t.changed); return showCart({...u, cart: f.cart}, chat); }
    if (!Object.keys(f.cart).length) return send(chat, t.cartEmpty);
    const rows = [[btn(t.home, 'dh')]]; if (c.cfg.pickup !== false) rows.unshift([btn(t.pickup, 'dp')]);
    return send(chat, t.delivery, {reply_markup: kb(rows)});
  }
  const addrText = a => [a.street, a.city, a.wilaya].filter(Boolean).join(', ');
  async function askAddress(u, chat) {
    const t = tx(u.lang);
    if (u.addr && addrText(u.addr)) return send(chat, t.askAddr, {reply_markup: kb([[btn(t.useAddr(cut(addrText(u.addr), 40)), 'da')], [btn(t.newAddr, 'dn')]])});
    await save(u, {step: 'addr'});
    return send(chat, t.askAddr);
  }
  async function summary(u, chat, delivery) {
    const b = await gate(u, chat); if (!b) return;
    const c = await C.load(db), t = tx(u.lang), f = fix(c, u.cart), v = cartView(c, u, b, f.cart);
    if (!v.L || !v.L.length) return send(chat, t.cartEmpty);
    const fee = C.fees(c, v.total, delivery), cur = c.cfg.currency;
    await save(u, {delivery, step: ''});
    const text = [t.summary, '', ...v.text.split('\n').filter(l => l.startsWith('•')), '', `${t.subtotal}: ${C.money(v.total, cur)}`,
      `${t.fee}: ${fee ? C.money(fee, cur) : t.free}`, `<b>${t.total}: ${C.money(v.total + fee, cur)}</b>`, '',
      delivery === 'pickup' ? `🏪 ${t.pickup.replace(/^🏪\s*/, '')}\n${t.payPickup}` : `📍 ${esc(addrText(u.addr || {}))}\n${t.payCod}`].join('\n');
    return send(chat, text, {reply_markup: kb([[btn(t.confirm, 'ok')], [btn(t.edit, 'c')]])});
  }
  async function confirm(u, chat, cq) {
    const b = await gate(u, chat); if (!b) return;
    const c = await C.load(db, true), t = tx(u.lang), f = fix(c, u.cart);
    if (f.changed || !Object.keys(f.cart).length) { await users.doc(String(u.id)).update({cart: f.cart}); await send(chat, f.changed ? t.changed : t.cartEmpty); return f.changed ? showCart({...u, cart: f.cart}, chat) : null; }
    const delivery = u.delivery === 'pickup' ? 'pickup' : 'home', items = Object.entries(f.cart).map(([id, q]) => { const i = c.byId.get(id); return {id, src: i.src, sid: i.sid, title: i.title, price: C.priceFor(c, i, b), qty: q}; });
    const subtotal = Math.round(items.reduce((a, x) => a + x.price * x.qty, 0) * 100) / 100, fee = C.fees(c, subtotal, delivery);
    let code = '';
    for (let k = 0; k < 5 && !code; k++) { const x = 'TG-' + rnd(6); if (!(await db.doc('orders/' + x).get()).exists) code = x; }
    const a = delivery === 'pickup' ? {wilaya: '', city: '', street: ''} : {wilaya: (u.addr || {}).wilaya || '', city: (u.addr || {}).city || '', street: (u.addr || {}).street || ''};
    const h = [{s: 'new', t: Date.now()}], name = b.name || u.name || '';
    await db.doc('orders/' + code).set({code, channel: 'telegram', customer: {name, phone: b.phone || u.phone || '', email: b.email || ''}, address: a, delivery, notes: '',
      items, subtotal, fee, total: subtotal + fee, status: 'new', payment: 'cod', b2bId: b.id, tier: b.tier || 'w', tgChatId: chat, tgUserId: u.id, tgUsername: u.username || '',
      createdAt: FV.serverTimestamp(), history: h, lang: u.lang});
    await db.doc('orderTrack/' + code).set({code, status: 'new', name: String(name).split(' ')[0], items: items.map(x => ({title: x.title, qty: x.qty, price: x.price})), total: subtotal + fee, delivery, createdAt: FV.serverTimestamp(), history: h});
    await users.doc(String(u.id)).update({cart: {}, step: '', lastOrder: code});
    if (cq) await api('answerCallbackQuery', {callback_query_id: cq});
    return send(chat, t.sent(code));
  }
  async function myOrders(u, chat) {
    const b = await gate(u, chat); if (!b) return;
    const t = tx(u.lang), s = await db.collection('orders').where('tgUserId', '==', u.id).get();
    const L = s.docs.map(d => d.data()).sort((a, b) => ((b.createdAt && b.createdAt.seconds) || 0) - ((a.createdAt && a.createdAt.seconds) || 0)).slice(0, 5);
    if (!L.length) return send(chat, t.noOrders);
    return send(chat, t.myOrders + '\n\n' + L.map(o => `• <b>${o.code}</b> — ${C.money(o.total)} — ${t.st[o.status] || (o.status === 'new' ? '🆕' : o.status)}`).join('\n'));
  }
  const langKb = () => kb([[btn('Français', 'l:fr'), btn('العربية', 'l:ar'), btn('English', 'l:en')]]);

  /* ---- entry point: one Telegram update ---- */
  async function handle(up) {
    /* the bot was made admin of a channel: remember it so the app can offer it (private channels have no @name) */
    const mc = up.my_chat_member;
    if (mc) {
      if (mc.chat && mc.chat.type === 'channel' && mc.new_chat_member && mc.new_chat_member.status === 'administrator')
        await db.doc('settings/telegram').set({detected: {id: String(mc.chat.id), title: mc.chat.title || '', at: Date.now()}}, {merge: true});
      return;
    }
    const m = up.message, q = up.callback_query, from = (m || q || {}).from;
    if (!from || from.is_bot) return;
    const chat = m ? m.chat.id : q.message && q.message.chat.id;
    if (m && m.chat.type !== 'private') return; // the bot talks to clients in private chats only
    const ref = users.doc(String(from.id)), s = await ref.get();
    let u = s.exists ? s.data() : null;
    if (!u) { u = {id: from.id, chatId: chat, lang: langOf(from.language_code), cart: {}, name: [from.first_name, from.last_name].filter(Boolean).join(' '), username: from.username || '', createdAt: FV.serverTimestamp()}; await ref.set(u); }
    u = {...u, id: from.id, username: from.username || u.username || ''};
    const t = tx(u.lang);
    if (q) {
      const d = String(q.data || ''), [k, v] = [d.split(':')[0], dec(d.slice(d.indexOf(':') + 1))], mid = q.message && q.message.message_id;
      if (k === 'a') return add(u, chat, v, q.id);
      if (k !== 'm' && k !== 'P') await api('answerCallbackQuery', {callback_query_id: q.id});
      if (k === 'i') return item(u, chat, v);
      if (k === 'p') return results(u, chat, u.q || '', Number(v) || 0, u.mode, mid);
      if (k === 'c') return showCart(u, chat);
      if (k === 'm') return step(u, chat, v, -1, mid, q.id);
      if (k === 'P') return step(u, chat, v, 1, mid, q.id);
      if (k === 'x') { await ref.update({cart: {}}); return send(chat, t.cleared); }
      if (k === 'o') return checkout(u, chat);
      if (k === 'dp') return summary(u, chat, 'pickup');
      if (k === 'dh') return askAddress(u, chat);
      if (k === 'da') return summary(u, chat, 'home');
      if (k === 'dn') { await save(u, {step: 'addr'}); return send(chat, t.askAddr); }
      if (k === 'ok') return confirm(u, chat);
      if (k === 'l' && ['fr', 'ar', 'en'].includes(v)) { await save(u, {lang: v}); return send(chat, tx(v).langSet + '\n\n' + tx(v).help); }
      return;
    }
    if (m.contact) return onContact(u, chat, m.contact, from);
    const text = String(m.text || '').trim(); if (!text) return;
    const [cmd, ...rest] = text.split(/\s+/), arg = rest.join(' ');
    const c0 = cmd.toLowerCase().replace(/@.*$/, '');
    if (c0 === '/start') {
      const after = arg.startsWith('i_') ? dec(arg.slice(2)) : '';
      const b = await access(u);
      if (b && b.status === 'approved') { await send(chat, t.linked(esc(b.name || u.name)), {reply_markup: {remove_keyboard: true}}); return after ? item(u, chat, after) : send(chat, t.help); }
      await save(u, {after});
      await send(chat, t.hello(esc(from.first_name || '')));
      return b ? send(chat, b.status === 'pending' ? t.pending : t.blocked) : askPhone(u, chat);
    }
    if (['/help', '/aide'].includes(c0)) return send(chat, t.help);
    if (['/cart', '/panier'].includes(c0)) return showCart(u, chat);
    if (['/orders', '/commandes'].includes(c0)) return myOrders(u, chat);
    if (['/language', '/langue', '/lang'].includes(c0)) return send(chat, t.langAsk, {reply_markup: langKb()});
    if (c0 === '/compat') return arg ? results(u, chat, arg, 0, 'compat') : send(chat, t.compatAsk);
    if (c0 === '/search' || c0 === '/chercher') return arg ? results(u, chat, arg, 0) : send(chat, t.help);
    if (text.startsWith('/')) return send(chat, t.help);
    if (u.step === 'addr') {
      const p = text.split(/[,،\n]+/).map(x => x.trim()).filter(Boolean);
      const addr = {wilaya: p[0] || '', city: p[1] || '', street: p.slice(2).join(', ') || (p.length < 3 ? text : '')};
      await save(u, {addr, step: ''});
      return summary({...u, addr}, chat, 'home');
    }
    return results(u, chat, text, 0);
  }

  /* messages the shop sends to clients */
  async function notifyOrder(o, before) {
    if (!o || o.channel !== 'telegram' || !o.tgChatId) return;
    const lang = o.lang || 'fr', t = tx(lang), out = [];
    if (o.status !== before.status && t.st[o.status]) out.push(t.status(o.code, t.st[o.status]) + (o.status === 'shipped' && o.trackingNumber ? '\n' + t.tracking(esc(o.carrier || ''), esc(o.trackingNumber)) : ''));
    if (o.modNote && o.modNote !== before.modNote) out.push(`${t.note}\n${esc(o.modNote)}`);
    for (const m of out) await send(o.tgChatId, m);
  }
  async function notifyAccess(a, before) {
    if (!a || !a.tgChatId || a.status === before.status) return;
    const s = await users.doc(String(a.tgUserId)).get(), t = tx(s.exists ? s.data().lang : 'fr');
    if (a.status === 'approved') { await send(a.tgChatId, t.approved); return send(a.tgChatId, t.help); }
    if (a.status === 'blocked' && before.status === 'approved') return send(a.tgChatId, t.suspended);
  }
  return {handle, notifyOrder, notifyAccess};
}

/* photos are web links or images stored in the database (data: URLs) – the latter are uploaded */
async function sendPhoto(api, chat, photo, caption, markup, plain) {
  const extra = {caption: caption.slice(0, 1024), reply_markup: markup};
  if (!plain) extra.parse_mode = 'HTML';
  if (/^https?:/.test(photo)) return api('sendPhoto', {chat_id: chat, photo, ...extra});
  const m = /^data:([^;]+);base64,(.*)$/.exec(photo); if (!m) throw new Error('bad photo');
  return api('sendPhoto', {chat_id: chat, ...extra}, {photo: {data: Buffer.from(m[2], 'base64'), type: m[1], name: 'photo.' + (m[1].split('/')[1] || 'jpg')}});
}
module.exports = {createBot, sendPhoto, enc, dec, esc};
