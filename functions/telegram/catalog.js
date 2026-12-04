// Shop catalogue for the Telegram bot: the same published items, wholesale price lists and compatibility lists as the online shop.
const CACHE_MS = 60 * 1000;
let cache = null;

const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
/* words clients use for the same part in French, Arabic and English */
const SYN = [['ecran', 'screen', 'lcd', 'afficheur', 'display', 'oled', 'شاشه', 'ecrans'], ['batterie', 'battery', 'بطاريه', 'batt'],
  ['connecteur', 'port', 'charge', 'charging', 'connector', 'شحن', 'dock'], ['camera', 'cam', 'كاميرا', 'appareil'],
  ['vitre', 'glass', 'verre', 'زجاج'], ['coque', 'cover', 'case', 'housse', 'غلاف'], ['chargeur', 'charger', 'شاحن'],
  ['cable', 'كابل', 'cordon'], ['haut', 'speaker', 'buzzer', 'hp', 'مكبر'], ['ecouteur', 'earphone', 'kit', 'سماعه'], ['nappe', 'flex', 'فلاكس']];
const SYNMAP = new Map(); SYN.forEach(g => g.forEach(w => SYNMAP.set(w, g)));
const variants = w => SYNMAP.get(w) || [w];
/* phone numbers in any format → last 9 digits (0555 12 34 56 = +213 555 12 34 56) */
const phoneKey = p => { const d = String(p || '').replace(/\D/g, '').replace(/^(00)?213/, '0'); return d.length >= 6 ? d.slice(-9) : ''; };

async function load(db, force) {
  if (!force && cache && Date.now() - cache.at < CACHE_MS) return cache;
  const [it, det, tp, cfg, tg] = await Promise.all([
    db.collection('shopItems').get(),
    db.collection('shopDetails').select('compat', 'warranty', 'description', 'title').get(),
    db.collection('tierPrices').get(),
    db.doc('shopPublic/config').get(),
    db.doc('settings/telegram').get()]);
  const items = new Map(), details = new Map(), tiers = new Map();
  it.docs.forEach(d => { const v = d.data(); if (v && v.title) items.set(d.id, {...v, id: d.id}); });
  det.docs.forEach(d => details.set(d.id, d.data() || {}));
  tp.docs.forEach(d => { const v = d.data(); if (v && v.sid) tiers.set(v.tier + '__' + v.sid, Number(v.price) || 0); });
  const items2 = [...items.values()].map(i => {
    const dd = details.get(i.id) || {}, compat = Array.isArray(dd.compat) ? dd.compat : [];
    return {...i, compat, hay: norm([i.title, i.brand, i.model, i.category, i.grade, i.color, i.short, compat.join(' ')].join(' '))};
  });
  cache = {at: Date.now(), items: items2, byId: new Map(items2.map(i => [i.id, i])), details, tiers, cfg: cfg.exists ? cfg.data() : {}, tg: tg.exists ? tg.data() : {}};
  return cache;
}

/* the client's price: their price list (wholesale / repair / retail) and their extra discount – same rule as the online shop */
function priceFor(c, item, b2b) {
  const tier = (b2b && b2b.tier) || 'w', disc = Number(b2b && b2b.discount) || 0;
  const base = tier !== 'r' && c.tiers.has(tier + '__' + item.id) ? c.tiers.get(tier + '__' + item.id) : Number(item.price) || 0;
  return Math.round(base * (1 - disc / 100) * 100) / 100;
}
const wholesalePrice = (c, item) => c.tiers.has('w__' + item.id) ? c.tiers.get('w__' + item.id) : Number(item.price) || 0;
/* never the exact quantity: in stock / few left / out of stock */
const stockLevel = (c, item) => { const q = Number(item.qty) || 0, low = Number(c.tg.low) || 3; return q <= 0 ? 'out' : q <= low ? 'few' : 'in'; };

function search(c, q, onlyCompat) {
  const words = norm(q).split(' ').filter(Boolean);
  if (!words.length) return [];
  const L = c.items.filter(i => {
    const hay = onlyCompat ? norm(i.compat.join(' ') + ' ' + (i.model || '')) : i.hay;
    return words.every(w => variants(w).some(v => hay.includes(v)));
  });
  const lv = {in: 0, few: 1, out: 2};
  return L.sort((a, b) => lv[stockLevel(c, a)] - lv[stockLevel(c, b)] || String(a.title).localeCompare(String(b.title)));
}
const money = (n, cur) => (Math.round((Number(n) || 0) * 100) / 100).toLocaleString('fr-FR').replace(/[  ]/g, ' ') + ' ' + (cur || 'DA');
const fees = (c, subtotal, delivery) => delivery === 'pickup' || !subtotal || (Number(c.cfg.freeOver) > 0 && subtotal >= Number(c.cfg.freeOver)) ? 0 : Number(c.cfg.fee) || 0;
const reset = () => { cache = null; };
module.exports = {load, priceFor, wholesalePrice, stockLevel, search, norm, phoneKey, money, fees, reset};
