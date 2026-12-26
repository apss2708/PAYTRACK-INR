# PayTrack INR 🇮🇳💳

PayTrack INR is a clean, responsive, and privacy-first Next.js web application built for Indian users to transform complex Stellar blockchain transactions into clear, professional, and shareable receipt summaries with dynamic INR conversion rates and Indian Standard Time (IST) context. Works on Stellar **testnet and mainnet** (network toggle in the lookup form, or `?network=mainnet` on the API).

---

## 🚀 Key Features

*   **Transaction Hash Parser**: Fetches and parses transaction records directly from Stellar Horizon (testnet by default, mainnet via the network toggle).
*   **Multi-Page Payment Finder**: Concurrently searches transaction payloads and paginated operations (up to 1,000 operations deep) to locate payment actions — direct payments, path payments, and account-creation funding.
*   **Live FX Conversions**: Real-time rates (USD ⇄ INR via ExchangeRate-API; XLM ⇄ USD via Coinbase spot with CoinGecko fallback), timeout controls, caching of live rates only (fallbacks are never cached), and provider names shown on the receipt. Rates are quoted **on the transaction date** (Frankfurter for USD→INR, Coinbase daily candles for XLM→USD) with live-rate fallback labelled on the receipt.
*   **Shareable receipts**: the URL carries `?tx=<hash>&network=<network>&purpose=<note>`, with copy-link / native share and an explorer verification QR on the receipt.
*   **Clean PDF/Receipt Export**: Add a purpose-of-payment note and print/save as PDF via `react-to-print`. Receipt shows INR estimate (with amount in words, Indian numbering), network fee, on-chain memo, and a link/QR to Stellar Expert.
*   **Account history**: paste a `G…` account ID to list recent payments/path-payments/funding and open any row as a full receipt (`GET /api/account/[account]`).
*   **Server-side PDF**: `POST /api/receipt/pdf` re-fetches the transaction from Horizon and renders a PDF from on-chain data (client-supplied receipt fields are never trusted, so PDFs can't be forged); **CSV export** shaped for a CA/Schedule VDA handover.
*   **Address book**: label accounts ("Client X") — stored only in your browser's localStorage, shown on receipts.
*   **Historical FX**: INR values use the rate on the transaction date (Frankfurter + Coinbase daily candles), falling back to live rates labelled as such.
*   **API hardening**: per-IP rate limiting and aggressive caching of immutable, settled transactions (`Cache-Control`).
*   **Modern Design & UX**: Premium typography, glassmorphism design tokens, focus rings, accessibility configurations, and a "Quick Demo" panel loaded with sample active testnet hashes.
*   **Structured Logging**: Emits clean JSON logs, making the app highly observable and ready for production aggregators like Datadog, Loki, or CloudWatch.

---

## 🛠️ Architecture & Tech Stack

PayTrack INR is built using clean software principles:
-   **Framework**: Next.js 16.2 (App Router) & React 19
-   **Styling**: Tailwind CSS & Modern HSL Vanilla CSS Variables
-   **Blockchain SDK**: `@stellar/stellar-sdk`
-   **Testing**: Vitest for Unit and Integration testing
-   **Design Patterns**:
    -   **Anti-Corruption Layer (ACL)**: Encapsulates raw Stellar response payloads inside a clean, front-end friendly `TxReceipt` schema.
    -   **MVVM Separation**: Keeps business state out of presentation elements through the custom `useTransactionReceipt` React Hook.
    -   **Dependency Injection (DI)**: Enables route controllers to accept optional mock interfaces for complete integration test isolation.

---

## 📋 Getting Started

### Prerequisites

Ensure you have the following installed:
-   **Node.js**: `v20.x` or later (recommended)
-   **npm**: `v10.x` or later

### Installation

1.  Clone the repository:
    ```bash
    git clone https://github.com/apss2708/PAYTRACK-INR.git
    cd PAYTRACK-INR
    ```
2.  Install dependencies:
    ```bash
    npm install
    ```

### Environment Variables

Configure these settings in a `.env.local` or environment config panel:

| Variable | Default Value | Description |
| :--- | :--- | :--- |
| `HORIZON_URL` | `https://horizon-testnet.stellar.org` | Testnet Horizon Node API endpoint. |
| `HORIZON_MAINNET_URL` | `https://horizon.stellar.org` | Mainnet Horizon Node API endpoint. |
| `FALLBACK_USD_TO_INR` | `83.2` | Fallback rate if the conversion provider API is unreachable (never cached; labelled `fallback` on the receipt). |
| `FALLBACK_XLM_TO_USD` | `0.12` | Fallback rate if the asset rate providers are unreachable (never cached; labelled `fallback`). |
| `FX_CACHE_TTL_MS` | `600000` (10 mins) | Duration (in ms) to cache live rates in memory. |

API: `GET /api/tx/[hash]?network=testnet|mainnet` (defaults to `testnet`). Settled-transaction responses are cacheable (`s-maxage=86400`); the route is rate-limited per IP (60/min).

**Known limits:** historical FX falls back to the live rate when a provider has no rate for the transaction date (labelled on the receipt); Soroban contract-call transactions without a payment/path-payment/create-account op return `422`; a receipt is a payment summary, not a GST tax invoice or FIRA/FIRC.

---

## 💻 Operations & Deployment

### Running Locally (Development Mode)
Start the hot-reloading Next.js dev server:
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

### Verification & Testing
Execute code verification before deploying or publishing changes:

*   **Run Automated Tests**:
    ```bash
    npm run test
    ```
*   **Run ESLint Checks**:
    ```bash
    npm run lint
    ```

### Production Build & Deploy
Compile and start the optimized application bundle:
```bash
npm run build
npm start
```

---

## 📜 Runbook & Reference Docs
Operational notes live in this README (env vars, API caching/rate limits, known limits above). CI (`.github/workflows/ci.yml`) runs lint + tests + production build on every push/PR.
