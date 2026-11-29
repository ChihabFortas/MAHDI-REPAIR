// Calls the Telegram Bot API. Files (photos stored in the database) are sent as multipart form data.
function telegramApi(token, fetchImpl = fetch) {
  return async function api(method, params = {}, files) {
    let body, headers = {};
    if (files) {
      body = new FormData();
      for (const [k, v] of Object.entries(params)) if (v !== undefined) body.append(k, typeof v === 'object' ? JSON.stringify(v) : String(v));
      for (const [k, f] of Object.entries(files)) body.append(k, new Blob([f.data], {type: f.type}), f.name);
    } else { body = JSON.stringify(params); headers = {'content-type': 'application/json'}; }
    const r = await fetchImpl(`https://api.telegram.org/bot${token}/${method}`, {method: 'POST', headers, body});
    const j = await r.json().catch(() => ({ok: false, description: 'HTTP ' + r.status}));
    if (!j.ok) { const e = new Error(`Telegram ${method}: ${j.description || 'error'}`); e.code = j.error_code; throw e; }
    return j.result;
  };
}
module.exports = {telegramApi};
