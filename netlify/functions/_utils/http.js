
// netlify/functions/_utils/http.js
export const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

export const ok = (data, status = 200, headers = {}) => ({
  statusCode: status,
  headers: { 'Content-Type': 'application/json', ...CORS_HEADERS, ...headers },
  body: JSON.stringify(data),
});

export const fail = (status, error, details) => ({
  statusCode: status,
  headers: { 'Content-Type': 'application/json', ...CORS_HEADERS },
  body: JSON.stringify({ error, ...(details ? { details } : {}) }),
});

export const parseQuery = (event) => {
  const params = new URLSearchParams(event.rawQuery || '');
  const out = {};
  for (const [k, v] of params.entries()) out[k] = v;
  return out;
};

export const getClientIP = (event) => {
  const h = event.headers || {};
  return (
    h['x-nf-client-connection-ip'] ||
    h['x-forwarded-for']?.split(',')[0]?.trim() ||
    h['client-ip'] ||
    h['x-real-ip'] ||
    '0.0.0.0'
  );
};

export const withTimeout = async (p, ms = 10000, signal) => {
  const ac = new AbortController();
  const id = setTimeout(() => ac.abort(new Error('timeout')), ms);
  try {
    return await p(ac.signal);
  } finally {
    clearTimeout(id);
  }
};

export const fetchJSON = async (url, opts = {}, retries = 2, backoffMs = 300) => {
  let lastErr;
  for (let i = 0; i <= retries; i++) {
    try {
      const res = await fetch(url, { ...opts });
      const text = await res.text();
      let data;
      try { data = text ? JSON.parse(text) : null; } catch { data = { raw: text }; }
      if (!res.ok) {
        const e = new Error(`HTTP ${res.status}`);
        e.status = res.status;
        e.response = data;
        throw e;
      }
      return data;
    } catch (err) {
      lastErr = err;
      if (i === retries) break;
      await new Promise((r) => setTimeout(r, backoffMs * Math.pow(2, i)));
    }
  }
  throw lastErr;
};
