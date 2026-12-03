/* Device-first search: which device(s) each part fits, and a device search box.
   A part belongs to every built-in device whose name appears in it as whole words ("LCD IPHONE 11 ORG" → iPhone 11,
   "LCD REALME C55/OPPO A58 4G" → Realme C55 and Oppo A58, "LCD SAMSUNG A12/M12/F12" → Samsung A12, M12, F12).
   The longest name wins ("iPhone 11 Pro Max" is not also "iPhone 11"). Parts that match no built-in device keep their
   own model as their device, so nothing is lost. */
import {DEVDB} from "./devicedb.js?v=72";
const N = s => ' ' + String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\+/g, ' plus ').replace(/[^a-z0-9]+/g, ' ').trim() + ' ';
const BUILTIN = (() => {const L = []; for (const ty of Object.keys(DEVDB)) for (const [brand, ms] of Object.entries(DEVDB[ty] || {})) for (const m of ms) L.push({name: m, brand, kind: ty === 'tablet' ? 'Tablet' : ty === 'laptop' ? 'Laptop' : 'Phone', k: N(m)});
  return L.sort((a, b) => b.k.length - a.k.length)})();
const BRANDS = [...new Set(BUILTIN.map(d => d.brand))].map(b => ({b, k: N(b)})).filter(x => x.k.trim());
/* "SAMSUNG A12/M12/F12" → "SAMSUNG A12 / SAMSUNG M12 / SAMSUNG F12": the brand of the first name carries over */
function expand(text) {
  const parts = String(text || '').split('/'); if (parts.length < 2) return text;
  const br = BRANDS.find(x => N(parts[0]).includes(x.k)); if (!br) return text;
  return parts.map((p, i) => i && !BRANDS.some(x => N(p).startsWith(x.k)) ? br.b + ' ' + p : p).join(' / ')}
const devicesOf = (p, extra) => {
  const t = N(expand((p.name || '') + ' / ' + (p.model || '')) + ' ' + (p.compat || []).join(' ') + ' ' + (extra || '')), out = []; let rest = t;
  for (const d of BUILTIN) if (rest.includes(d.k)) {out.push(d.name); while (rest.includes(d.k)) rest = rest.replace(d.k, ' # ')}
  return out};
/* a part's own model, without quality / colour / side words, so "POCO X3 GT ORG" and "POCO X3 GT" are one device */
const JUNK = /\b(org|orig|original|new|old|oled|incell|tft|amoled|lcd|copy|copie|big|small|front|back|arriere|noir|black|blanc|white|bleu|blue|gold|golden|silver|vert|green|rouge|red|service ?pack|blinde|mecanico|avec|sans|frame|chassis|cadre)\b/gi;
const clean = m => {const c = String(m).replace(/\(.*?\)/g, ' ').replace(JUNK, ' ').replace(/\s+/g, ' ').trim(); return (c || String(m).trim()).toUpperCase()};
let _src = null, _idx = null;
/* index: device name → {name, brand, kind, parts:[...], qty} for every device that has at least one part */
export function deviceIndex(parts) {
  if (_src === parts && _idx) return _idx;
  const m = new Map(), add = (name, meta, p) => {let x = m.get(name); if (!x) {x = {name, brand: meta.brand || '', kind: meta.kind || 'Phone', k: N(name), parts: [], qty: 0}; m.set(name, x)} x.parts.push(p); x.qty += Math.max(0, Number(p.qty) || 0)};
  const meta = new Map(BUILTIN.map(d => [d.name, d]));
  for (const p of parts || []) {
    const ds = devicesOf(p); p._devs = ds;
    if (ds.length) ds.forEach(d => add(d, meta.get(d), p));
    else if (p.model && String(p.model).trim() && !/^accessor/i.test(p.model)) {const nm = clean(p.model); p._devs = [nm]; add(nm, {brand: '', kind: /ipad|tab|pad/i.test(nm) ? 'Tablet' : 'Phone'}, p)}}
  _src = parts; _idx = m; return m}
/* devices matching what the person typed: every word must appear ("ip 11" finds iPhone 11…); best matches first */
export function findDevices(parts, q, limit = 24) {
  const qq = N(q).trim(); if (!qq) return [];
  const words = qq.split(' '), idx = deviceIndex(parts), L = [];
  for (const d of idx.values()) {
    const k = d.k, kc = k.replace(/ /g, '');
    if (!words.every(w => k.includes(' ' + w) || kc.includes(w))) continue;
    const exact = k.trim() === qq, starts = k.includes(' ' + qq + ' ') || k.trim().startsWith(qq);
    L.push({...d, score: (exact ? 1000 : 0) + (starts ? 100 : 0) - k.length / 10 + Math.min(d.parts.length, 50) / 100})}
  return L.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, undefined, {numeric: true})).slice(0, limit)}
export const partsOfDevice = (parts, name) => {const d = deviceIndex(parts).get(name); return d ? d.parts : []};
export const devicesOfPart = p => p._devs || devicesOf(p);
