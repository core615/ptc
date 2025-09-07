
// netlify/functions/sendEmail.js
import { ok, fail, getClientIP } from './_utils/http.js';
import { info, warn } from './_utils/logger.js';
import { tokenBucket } from './_utils/ratelimit.js';

export const handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return ok({});
  if (event.httpMethod !== 'POST') return fail(405, 'Method Not Allowed');

  const ip = getClientIP(event);
  if (!tokenBucket(ip, { limit: process.env.EMAIL_RATE_LIMIT_PER_MINUTE || 20 })) {
    return fail(429, 'Rate limit exceeded');
  }

  let body;
  try {
    body = JSON.parse(event.body || '{}');
  } catch {
    return fail(400, 'Invalid JSON');
  }

  const { service_id, template_id, template_params } = body;
  const SERVICE_ID = service_id || process.env.EMAILJS_SERVICE_ID;
  const TEMPLATE_ID = template_id || process.env.EMAILJS_TEMPLATE_ID;
  const PRIVATE_KEY = process.env.EMAILJS_PRIVATE_KEY;

  if (!PRIVATE_KEY || !SERVICE_ID || !TEMPLATE_ID) {
    return fail(500, 'Missing EmailJS configuration');
  }

  const res = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${PRIVATE_KEY}`,
    },
    body: JSON.stringify({
      service_id: SERVICE_ID,
      template_id: TEMPLATE_ID,
      template_params: template_params || {},
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    warn('emailjs error', { status: res.status, text });
    return fail(res.status, 'EmailJS error', text);
  }

  info('email sent', { template_id: TEMPLATE_ID });
  return ok({ ok: true });
};
