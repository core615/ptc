
// netlify/functions/_utils/cache.js
const STORE = new Map();

export const cacheGet = (key) => {
  const hit = STORE.get(key);
  if (!hit) return null;
  const { value, exp } = hit;
  if (exp && Date.now() > exp) {
    STORE.delete(key);
    return null;
  }
  return value;
};

export const cacheSet = (key, value, ttlSec = 30) => {
  const exp = ttlSec ? Date.now() + ttlSec * 1000 : 0;
  STORE.set(key, { value, exp });
};
