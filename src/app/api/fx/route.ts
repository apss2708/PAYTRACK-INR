import { NextResponse } from "next/server";
import { getAssetToUsd, getUsdToInr } from "@/lib/fxClient";
import { checkRateLimit, rateLimitKeyFromRequest } from "@/lib/rateLimit";

/**
 * GET /api/fx — current XLM→USD and USD→INR for the header ticker.
 * Display-only; receipts themselves use transaction-date rates.
 */
export async function GET(request: Request) {
  if (!checkRateLimit(rateLimitKeyFromRequest(request))) {
    return NextResponse.json(
      { error: "Too many requests. Please wait a moment and retry." },
      { status: 429 }
    );
  }

  const [xlmUsd, usdToInr] = await Promise.all([
    getAssetToUsd("XLM"),
    getUsdToInr(),
  ]);

  const xlmRate = xlmUsd?.rate ?? null;

  return NextResponse.json(
    {
      xlmUsd: xlmRate,
      usdToInr: usdToInr.rate,
      xlmInr: xlmRate !== null ? xlmRate * usdToInr.rate : null,
      asOf: usdToInr.asOf,
      sources: {
        xlmUsd: xlmUsd?.source ?? null,
        usdToInr: usdToInr.source,
      },
    },
    {
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
      },
    }
  );
}
