
// netlify/functions/quotes.js
import { ok, fail, parseQuery, getClientIP } from './_utils/http.js';
import { info, warn } from './_utils/logger.js';
import { tokenBucket } from './_utils/ratelimit.js';
import { cacheGet, cacheSet } from './_utils/cache.js';

const SYMBOL_RE = /^[A-Z0-9.\-]{1,15}$/;

const normalize = (item) => {
  // marketstack EOD: https://api.marketstack.com/v1/eod?symbols=AAPL
  const {
    symbol,
    exchange,
    open,
    high,
    low,
    close,
    volume,
    date,
  } = item;

  return {
    symbol,
    exchange: exchange || null,
    currency: 'USD', // marketstack free plan is mostly USD; adjust if you add paid tiers
    open: Number(open ?? 0),
    high: Number(high ?? 0),
    low: Number(low ?? 0),
    close: Number(close ?? 0),
    volume: Number(volume ?? 0),
    asOfUTC: date || new Date().toISOString(),
    source: 'marketstack:eod',
  };
};

export const handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return ok({});
  if (event.httpMethod !== 'GET') return fail(405, 'Method Not Allowed');
  const q = parseQuery(event);
  const symbol = (q.symbol || 'AAPL').toUpperCase().trim();

  if (!SYMBOL_RE.test(symbol)) return fail(400, 'Invalid symbol');

  // Rate limit
  const ip = getClientIP(event);
  if (!tokenBucket(ip)) return fail(429, 'Rate limit exceeded');

  // Cache
  const cacheKey = `q:${symbol}`;
  const cached = cacheGet(cacheKey);
  if (cached) return ok({ cached: true, data: cached });

  const KEY = process.env.MARKETSTACK_API_KEY;
  if (!KEY) return fail(500, 'Server not configured: MARKETSTACK_API_KEY missing');

  const url = `https://api.marketstack.com/v1/eod?access_key=${KEY}&symbols=${encodeURIComponent(symbol)}&limit=1`;
  const res = await fetch(url);
  const data = await res.json();

  if (!res.ok) {
    warn('marketstack error', { status: res.status, data });
    return fail(res.status, 'Upstream error', data);
  }

  if (!data || !Array.isArray(data.data) || data.data.length === 0) {
    return fail(404, 'No data');
  }

  const row = normalize({ ...data.data[0], symbol });
  const ttl = Number(process.env.CACHE_TTL_SECONDS || 30);
  cacheSet(cacheKey, row, ttl);

  info('quote served', { symbol, cached: false });
  return ok({ cached: false, data: row });
};
