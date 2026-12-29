# PayTrack INR 🇮🇳💳

PayTrack INR turns a Stellar transaction hash into a clean, shareable INR
receipt for Indian users — sender, receiver, amount, network fee, on-chain
memo, explorer verification (link + QR), and an INR estimate using the FX
rate **on the transaction date**, all with Indian Standard Time (IST)
context.

- **Networks:** Stellar testnet (default) and mainnet — toggle in the UI or
  `?network=mainnet` on the API.
- **Privacy-first:** no login, no keys, no signing, no server storage.
  Address-book labels, recent lookups, and theme choice live only in your
  browser's localStorage.

**Live demo:** https://paytrack-inr.vercel.app (Vercel) ·
**Local:** `npm run dev` → http://localhost:3000

---

## 🚀 Key Features

- **Transaction lookup** — paste a 64-hex hash; Horizon tx + payment data is
  fetched concurrently and paginated (up to 1,000 operations deep) to find
  the value-moving op: direct `payment`, `path_payment*`, or
  `create_account` funding.
- **Historical INR conversion** — USD→INR on the tx date via Frankfurter
  (ECB reference rates); XLM→USD via Coinbase daily candles (CoinGecko
  range fallback); USD-pegged assets (USDC/USDT/…) at 1:1. Live providers
  (ExchangeRate-API, Coinbase spot) are fallbacks and are labelled as such
  on the receipt. Fallback (env/static) rates are never cached, so a
  transient outage can't poison the cache with a stale rate. Note:
  CryptoCompare's public endpoint now requires an API key and is no longer
  used.
- **Shareable receipts** — URL carries `?tx=…&network=…&purpose=…`; opening
  a shared link auto-loads the receipt. Copy-link, native share sheet, and
  an explorer QR code are built in.
- **Server-side PDF** — `POST /api/receipt/pdf` re-fetches the transaction
  from Horizon itself and renders the PDF from on-chain data, so a PDF
  cannot be forged by editing client-side JSON. Browser print is still
  available.
- **Account history** — paste a `G…` account ID to list recent
  payments/path-payments/funding; click any row to open its full receipt.
- **CSV export** — receipt CSV shaped for a CA / Schedule-VDA handover
  (amounts, INR estimate, FX snapshot with providers and rate mode, fee,
  memo, purpose, hash).
- **Recent lookups** — your last 8 fetched receipts are one click away (this browser only).
- **Light & dark themes** — warm paper by day, charcoal by night; toggle in the top bar, persisted on-device (`DESIGN.md` §6).
- **Pass-style receipt** — dark command rail (Lookup / Accounts / Recent tabs), receipt designed as a printable pass with identicons, perforated verification stub, and purpose edited inline on the pass. See [`DESIGN.md`](DESIGN.md) for the token/system source of truth.
- **Live rate ticker** — current XLM ₹/$ plus a 24h sparkline in the top bar for context; receipts themselves use transaction-date rates.
- **Address book** — nickname accounts ("Client X", "Tuition") on receipts;
  stored only on-device.
- **Indian receipt details** — `en-IN` grouping (`INR 1,23,456.50`), amount
  in words ("Rupees Twelve Lakh … Only"), IST timestamps, network fee in
  XLM.

---

## 🛠️ Tech Stack & Architecture

- **Framework:** Next.js 16.2 (App Router, Turbopack), React 19, TypeScript
- **Styling:** Tailwind CSS 4 + CSS variables (`src/app/globals.css`)
- **Blockchain:** `@stellar/stellar-sdk` (Horizon)
- **PDF:** `@react-pdf/renderer` (server-side, externalized in
  `next.config.ts`); QR via `qrcode.react`; print via `react-to-print`
- **Testing:** Vitest (unit/integration, 52 tests), Playwright (e2e, mocked Horizon)

Patterns: Anti-Corruption Layer (raw Horizon payloads → `TxReceipt`),
MVVM (`useTransactionReceipt` hook owns state; components render),
Dependency Injection (route cores accept mockable Stellar/FX clients, which
is what makes handler-level tests possible without network), structured
JSON logging (`src/lib/logger.ts`).

```
src/
  app/
    page.tsx                 # lookup UI (Suspense + useSearchParams for share links)
    api/tx/[hash]/route.ts   # GET receipt core + handler (?network=)
    api/account/[account]/route.ts  # GET account payment history
    api/receipt/pdf/route.ts # POST server-rendered PDF (re-fetches tx)
  components/                # TransactionInput, Receipt, AccountLookup,
                             # RecentLookups, FxTicker, CopyButton,
                             # ThemeToggle, Identicon, CountUp,
                             # AddressLabel, ErrorBanner, LoadingSkeleton
  hooks/useTransactionReceipt.ts
  lib/
    networks.ts              # testnet/mainnet config (single source of truth)
    stellarClient.ts         # cached Horizon clients per network
    fxClient.ts              # live + historical FX providers with caching
    types.ts  format.ts  csv.ts  addressBook.ts  validation.ts
    rateLimit.ts  logger.ts  recent.ts
    receiptCore.ts  accountCore.ts  clientData.ts  # shared server+browser cores
    identicon.ts              # deterministic account avatars
    pdf/ReceiptPdf.tsx
tests/                       # Vitest suites
e2e/                         # Playwright specs (mocked Horizon fixtures)
```

---

## 📋 Getting Started

Prerequisites: Node.js ≥ 20, npm ≥ 10.

```bash
git clone https://github.com/apss2708/PAYTRACK-INR.git
cd PAYTRACK-INR
npm install
npm run dev          # http://localhost:3000
```

### Environment variables

| Variable | Default | Description |
| :--- | :--- | :--- |
| `HORIZON_URL` | `https://horizon-testnet.stellar.org` | Testnet Horizon endpoint |
| `HORIZON_MAINNET_URL` | `https://horizon.stellar.org` | Mainnet Horizon endpoint |
| `FALLBACK_USD_TO_INR` | `83.2` | Last-resort USD→INR rate (never cached; receipt shows source `fallback`) |
| `FALLBACK_XLM_TO_USD` | `0.12` | Last-resort XLM→USD rate (never cached; labelled `fallback`) |
| `FX_CACHE_TTL_MS` | `600000` | Cache TTL for live FX rates (historical rates are date-keyed) |

No API keys are required for any provider used.

---

## 🔌 API Reference

All routes are rate-limited per IP (60 req/min → `429`) and return
`{ error: string }` on failure.

| Route | Description |
| :--- | :--- |
| `GET /api/tx/[hash]?network=testnet\|mainnet` | Receipt JSON for a transaction. `400` malformed hash/network, `404` not found on that network, `422` no supported payment op. Settled-tx responses: `Cache-Control: public, s-maxage=86400`. |
| `GET /api/account/[account]?network=…&limit=1..50` | Recent payment ops for a `G…` account (payment/path-payment/create_account), newest first. `400` invalid account, `404` unknown account. Cached 30 s. |
| `GET /api/fx` | Current XLM→USD / USD→INR for the header ticker (display context only; cached 60 s). |
| `POST /api/receipt/pdf` `{ hash, network?, purpose? }` | Renders a PDF from server-fetched on-chain data. Client-supplied receipt fields are ignored. Returns `application/pdf`. |

---

## 💻 Scripts

```bash
npm run dev          # development server (hot reload)
npm run build        # production build
npm start            # production server
npm run lint         # ESLint
npm run test         # Vitest unit/integration (52 tests)
npm run test:e2e     # Playwright e2e (builds + boots its own server on :3102)
npm run build:static # static export to out/ (see Deployment)
```

CI (`.github/workflows/ci.yml`) runs lint → unit tests → build → Playwright
e2e on every push/PR.

### Deployment

**Vercel (production)** — https://paytrack-inr.vercel.app/ runs the full
server build: API routes with rate limiting and cache headers, plus
server-rendered PDFs (the PDF route re-fetches from Horizon server-side,
so it cannot be forged by request edits). Deployed via Vercel CLI
(`vercel --prod`); connect the GitHub repo in the Vercel dashboard for
push-to-deploy.

**Static export (self-host alternative)** — `npm run build:static`
temporarily moves `src/app/api` aside (route handlers that read the
Request cannot be exported) and produces an `out/` bundle where the
browser calls Horizon and the FX providers directly using the same core
logic (`src/lib/clientData.ts`, all providers are CORS-enabled).
Trade-offs vs server mode: no rate limiting or response caching headers,
and the PDF is rendered in-browser from the receipt fetched on your
device. (Previously served via GitHub Pages; Pages hosting has been
removed — Vercel is the canonical deployment.)

---

## ⚠️ Known Limits

- Historical FX falls back to the live rate when a provider has no rate for
  the tx date — the receipt labels the rate mode (`historical` vs
  `current`) and provider per leg.
- Unknown (non-XLM, non-USD-pegged) assets show no INR estimate rather than
  a guessed one.
- Soroban contract-call transactions without a payment/path-payment/
  create-account op return `422` — there is no payment to receipt.
- A PayTrack receipt is a payment summary, **not** a GST tax invoice or a
  FIRA/FIRC. Keep it alongside your bank/anchor documents for tax filing.
- Public Horizon history is truncated (~1 year on SDF-hosted instances);
  very old transactions may 404 on testnet/mainnet Horizon.

## 📜 Operations Notes

- Logs are single-line JSON (`level`, `message`, `timestamp`, `context`) —
  ready for Loki/Datadog/CloudWatch aggregation.
- FX failures log at `warn` with provider errors; API 5xx paths log at
  `error` with hash/network context (never secrets — there are none).
- The per-IP rate limiter and FX cache are in-memory (single instance).
  For multi-instance deployments, swap `src/lib/rateLimit.ts` and the
  `FxCache` implementation for Redis/Upstash — interfaces already exist.
