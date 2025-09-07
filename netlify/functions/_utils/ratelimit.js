
// netlify/functions/_utils/ratelimit.js
const buckets = new Map();

export const tokenBucket = (ip, opts = {}) => {
  const limit = Number(process.env.RATE_LIMIT_PER_MINUTE || opts.limit || 60);
  const refill = 60000; // 1 minute
  const now = Date.now();
  let b = buckets.get(ip);
  if (!b) {
    b = { tokens: limit, last: now };
    buckets.set(ip, b);
  }
  // Refill
  const elapsed = now - b.last;
  if (elapsed > 0) {
    const add = Math.floor((elapsed / refill) * limit);
    if (add > 0) {
      b.tokens = Math.min(limit, b.tokens + add);
      b.last = now;
    }
  }
  if (b.tokens <= 0) return false;
  b.tokens -= 1;
  return true;
};
