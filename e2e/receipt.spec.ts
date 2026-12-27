import { test, expect } from "@playwright/test";

const HASH =
  "edb24a2188d3550ee21dbb918285b72027f1403a22dde745ea6cbcbb346b1478";
const ACCOUNT = "GB5FCYPSK4ET44OVBXLJHWFW5LNG3ZLPUFSJTJBCGIM43JIU4RGYRLCH";

const receiptFixture = {
  receipt: {
    hash: HASH,
    network: "testnet",
    ledger: 2882716,
    timestampUtc: "2026-06-02T18:27:46Z",
    timestampIst: "02 Jun 2026, 11:57:46 PM",
    from: "GBTORQK3ZR3RPJF4WTTSH5KVDOAZ4BJI7PD2ECLSBDNHRG4ICNC4JJZV",
    to: ACCOUNT,
    amount: "2.0000000",
    asset: { type: "native", code: "XLM" },
    amountInInr: 42.03,
    fxRateInfo: {
      baseAsset: "XLM",
      baseToUsd: 0.222172,
      baseToUsdSource: "Coinbase (historical daily close)",
      usdToInr: 95.27,
      usdToInrSource: "Frankfurter (historical)",
      rateMode: "historical",
      asOf: "2026-06-02T00:00:00Z",
    },
    status: "success",
    feeCharged: "100",
    memoType: "none",
    operationCount: 1,
  },
};

test.beforeEach(async ({ page }) => {
  await page.route("**/api/tx/**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(receiptFixture),
    })
  );
  await page.route("**/api/fx**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        xlmUsd: 0.222172,
        usdToInr: 95.27,
        xlmInr: 21.17,
        asOf: "2026-12-26T00:00:00Z",
      }),
    })
  );
  await page.route("**/api/account/**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        account: ACCOUNT,
        network: "testnet",
        payments: [
          {
            hash: HASH,
            type: "payment",
            timestampUtc: "2026-06-02T18:27:46Z",
            from: "GBTORQK3ZR3RPJF4WTTSH5KVDOAZ4BJI7PD2ECLSBDNHRG4ICNC4JJZV",
            to: ACCOUNT,
            amount: "2.0000000",
            asset: { type: "native", code: "XLM" },
          },
        ],
      }),
    })
  );
});

test("hash lookup renders receipt and updates shareable URL", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByLabel("Transaction hash").fill(HASH);
  await page.getByRole("button", { name: "Fetch details" }).click();

  await expect(page.getByText("Payment receipt")).toBeVisible();
  await expect(page.getByText("INR 42.03", { exact: true })).toBeVisible();
  await expect(
    page.getByText("Rupees Forty-Two and Paise Three Only")
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Download PDF" })).toBeVisible();
  await expect(page.getByRole("button", { name: "CSV for your CA" })).toBeVisible();
  expect(page.url()).toContain(`tx=${HASH}`);
});

test("shared link auto-loads the receipt", async ({ page }) => {
  await page.goto(`/?tx=${HASH}&purpose=invoice-42`);
  await expect(page.getByText("Payment receipt")).toBeVisible();
  await expect(page.getByLabel("Payment purpose")).toHaveValue("invoice-42");
});

test("account history lists payments and opens a receipt", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("tab", { name: "Accounts" }).click();
  await page.getByLabel("Stellar account ID").fill(ACCOUNT);
  await page.getByRole("button", { name: "Fetch recent payments" }).click();

  await expect(page.getByText("1 recent payment")).toBeVisible();
  await page.getByRole("button", { name: /2\.0000000 XLM/ }).click();

  await expect(page.getByText("Payment receipt")).toBeVisible();
  await expect(page.getByText("INR 42.03", { exact: true })).toBeVisible();
});

test("successful lookup appears in recent lookups and is clickable", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByLabel("Transaction hash").fill(HASH);
  await page.getByRole("button", { name: "Fetch details" }).click();
  await expect(page.getByText("Payment receipt")).toBeVisible();

  await page.getByRole("tab", { name: /Recent/ }).click();
  await expect(page.getByText("Recent lookups")).toBeVisible();
  await expect(page.getByRole("button", { name: /2\.0000000 XLM/ })).toBeVisible();

  // Clearing returns the tab to its empty state.
  await page.getByRole("button", { name: "Clear all" }).click();
  await expect(page.getByText("No recent lookups yet")).toBeVisible();
});

test("invalid hash shows inline validation error", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Transaction hash").fill("not-a-hash");
  await page.getByRole("button", { name: "Fetch details" }).click();
  await expect(
    page.getByText("Hash must be 64 hex characters.")
  ).toBeVisible();
});

test("dark mode toggle applies and persists across reload", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Switch to dark mode" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(
    page.getByRole("button", { name: "Switch to light mode" })
  ).toBeVisible();
});
