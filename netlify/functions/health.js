
// netlify/functions/health.js
import { ok, fail } from './_utils/http.js';
import { info, error } from './_utils/logger.js';

export const handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return ok({});
  if (event.httpMethod !== 'GET') return fail(405, 'Method Not Allowed');

  const checks = {
    env: {
      EMAILJS_PRIVATE_KEY: !!process.env.EMAILJS_PRIVATE_KEY,
      EMAILJS_SERVICE_ID: !!process.env.EMAILJS_SERVICE_ID,
      EMAILJS_TEMPLATE_ID: !!process.env.EMAILJS_TEMPLATE_ID,
      MARKETSTACK_API_KEY: !!process.env.MARKETSTACK_API_KEY,
    },
    uptime_ms: Math.round(process.uptime() * 1000),
    now: new Date().toISOString(),
    version: process.env.COMMIT_SHA || process.env.BUILD_ID || 'dev',
  };

  // optional: lightweight marketstack probe (disabled by default)
  if (process.env.HEALTH_PROBE_MARKETSTACK === '1' && process.env.MARKETSTACK_API_KEY) {
    const url = `https://api.marketstack.com/v1/eod?access_key=${process.env.MARKETSTACK_API_KEY}&symbols=AAPL&limit=1`;
    try {
      const res = await fetch(url, { method: 'GET' });
      checks.marketstack_status = res.status;
    } catch (e) {
      checks.marketstack_status = 'error';
      checks.marketstack_error = e.message;
      error('marketstack probe failed', { err: e.message });
    }
  }

  info('health ok', { checks });
  return ok({ ok: true, checks });
};
