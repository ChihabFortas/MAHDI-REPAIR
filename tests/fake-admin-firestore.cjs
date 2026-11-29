// In-memory stand-in for the firebase-admin Firestore API used by functions/telegram (tests only).
function fakeDb(seed = {}) {
  const D = JSON.parse(JSON.stringify(seed));
  const col = n => D[n] || (D[n] = {});
  const TS = {__ts: 1}, now = () => ({seconds: Math.floor(Date.now() / 1000), nanoseconds: 0});
  const fix = v => v === TS ? now() : v;
  const snap = (c, id) => ({id, exists: col(c)[id] !== undefined, data: () => col(c)[id] === undefined ? undefined : JSON.parse(JSON.stringify(col(c)[id]))});
  const docRef = (c, id) => ({id, get: async () => snap(c, id),
    set: async (d, o) => { const base = o && o.merge ? {...(col(c)[id] || {})} : {}; for (const [k, v] of Object.entries(d)) base[k] = fix(v); col(c)[id] = base; },
    update: async d => { if (col(c)[id] === undefined) throw new Error('not found ' + c + '/' + id); for (const [k, v] of Object.entries(d)) col(c)[id][k] = fix(v); }});
  const query = (c, ws = []) => ({where: (f, op, v) => query(c, [...ws, [f, op, v]]), select: () => query(c, ws),
    get: async () => ({docs: Object.keys(col(c)).filter(id => ws.every(([f, op, v]) => op === '==' ? col(c)[id][f] === v : true)).map(id => snap(c, id))})});
  return {D, collection: c => ({...query(c), doc: id => docRef(c, id)}), doc: p => { const i = p.lastIndexOf('/'); return docRef(p.slice(0, i), p.slice(i + 1)); },
    FV: {serverTimestamp: () => TS}};
}
module.exports = {fakeDb};
