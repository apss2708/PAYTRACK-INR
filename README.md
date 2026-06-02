# PayTrack INR 🇮🇳💳

PayTrack INR is a clean, responsive, and privacy-first Next.js web application built for Indian users to transform complex Stellar blockchain transactions into clear, professional, and shareable receipt summaries with dynamic INR conversion rates and Indian Standard Time (IST) context.

---

## 🚀 Key Features

*   **Transaction Hash Parser**: Fetches and parses transaction records directly from the Stellar Horizon Testnet.
*   **Multi-Page Payment Finder**: Concurrently searches transaction payloads and paginated operations (up to 1,000 operations deep) to locate payment actions.
*   **Live FX Conversions**: Fetches real-time exchange rates (USD ⇄ INR via ExchangeRate-API, and XLM ⇄ USD via CryptoCompare) with timeout controls, caching, and environment-configurable fallback rates.
*   **Clean PDF/Receipt Export**: Built-in support to add receipts notes (purpose of payment) and export beautiful, standard-compliant print/PDF documents via `react-to-print`.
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

1.  Clone the repository and navigate to the project directory:
    ```bash
    cd paytrack-inr
    ```
2.  Install dependencies:
    ```bash
    npm install
    ```

### Environment Variables

Configure these settings in a `.env.local` or environment config panel:

| Variable | Default Value | Description |
| :--- | :--- | :--- |
| `HORIZON_URL` | `https://horizon-testnet.stellar.org` | Horizon Node API Endpoint. |
| `FALLBACK_USD_TO_INR` | `83.2` | Fallback rate if the conversion provider API is unreachable. |
| `FALLBACK_XLM_TO_USD` | `0.12` | Fallback rate if the asset rate provider API is unreachable. |
| `FX_CACHE_TTL_MS` | `600000` (10 mins) | Duration (in ms) to cache rates in memory. |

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
For operational details, log formats, error troubleshooting instructions, and system boundaries, check out the operational [Runbook](file:///Users/ayush/.gemini/antigravity-ide/brain/e9ac8303-1a33-4be9-86e0-23bfcb05ddf6/runbook.md).
