
// netlify/functions/_utils/logger.js
export const log = (level, msg, context = {}) => {
  const ts = new Date().toISOString();
  try {
    // Avoid circular
    const safe = JSON.parse(JSON.stringify(context, (_, v) => (typeof v === 'bigint' ? v.toString() : v)));
    // Netlify capture: stdout
    console.log(JSON.stringify({ ts, level, msg, ...safe }));
  } catch {
    console.log(JSON.stringify({ ts, level, msg }));
  }
};

export const info = (msg, ctx) => log('info', msg, ctx);
export const warn = (msg, ctx) => log('warn', msg, ctx);
export const error = (msg, ctx) => log('error', msg, ctx);
