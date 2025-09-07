
## Additions for Trading-Desk Grade Backend (no UI changes)

This overlay adds production-grade serverless functions and utilities while keeping the existing interface untouched.

### New Endpoints
- `GET /api/health` — environment & optional upstream probe (no secrets returned).
- `GET /api/quotes?symbol=TSLA` — normalized EOD quote from Marketstack with caching & rate limiting.
- `POST /api/sendEmail` — EmailJS transactional send (server-to-server, uses Private Key).

### Utilities
- Structured JSON logging (`_utils/logger.js`)
- HTTP helpers with CORS (`_utils/http.js`)
- Token-bucket rate limiting (`_utils/ratelimit.js`)
- In-memory TTL cache (`_utils/cache.js`)

### Env Vars
See `.env.example`. For production, configure these in **Netlify Dashboard** (do not commit secrets):
- `MARKETSTACK_API_KEY`
- `EMAILJS_PRIVATE_KEY`, `EMAILJS_SERVICE_ID`, `EMAILJS_TEMPLATE_ID`
- `RATE_LIMIT_PER_MINUTE`, `EMAIL_RATE_LIMIT_PER_MINUTE`, `CACHE_TTL_SECONDS`

### Notes
- No UI changes required. Existing `app.js` can continue calling `/api/hello` or be updated to call `/api/quotes`.
- All endpoints include CORS and consistent JSON error envelopes.
