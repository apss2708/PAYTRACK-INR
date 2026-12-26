import { NextResponse } from "next/server";
import { renderToBuffer } from "@react-pdf/renderer";
import { createStellarClient } from "@/lib/stellarClient";
import { logger } from "@/lib/logger";
import { parseNetwork, isStellarNetwork } from "@/lib/networks";
import { checkRateLimit, rateLimitKeyFromRequest } from "@/lib/rateLimit";
import {
  getTxReceipt,
  validateHash,
  type StellarClient,
} from "@/app/api/tx/[hash]/route";
import { ReceiptPdf } from "@/lib/pdf/ReceiptPdf";

/**
 * POST { hash, network?, purpose? } -> PDF buffer.
 *
 * The receipt is re-fetched server-side from Horizon by hash+network;
 * client-supplied receipt fields are never trusted, so a generated PDF
 * cannot be forged by editing the request body.
 */
export async function POST(request: Request) {
  if (!checkRateLimit(rateLimitKeyFromRequest(request))) {
    return NextResponse.json(
      { error: "Too many requests. Please wait a moment and retry." },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const input = (body ?? {}) as Record<string, unknown>;
  const hash = typeof input.hash === "string" ? input.hash.trim() : "";
  const purpose =
    typeof input.purpose === "string" ? input.purpose.slice(0, 200) : "";

  if (!validateHash(hash)) {
    return NextResponse.json(
      { error: "Invalid transaction hash format." },
      { status: 400 }
    );
  }
  if (input.network !== undefined && !isStellarNetwork(String(input.network))) {
    return NextResponse.json(
      { error: "Invalid network. Use testnet or mainnet." },
      { status: 400 }
    );
  }
  const resolvedNetwork = parseNetwork(
    input.network === undefined ? null : String(input.network)
  );

  const { status, body: resultBody } = await getTxReceipt(
    hash,
    resolvedNetwork,
    createStellarClient(resolvedNetwork) as unknown as StellarClient
  );

  if (status !== 200 || !("receipt" in resultBody)) {
    return NextResponse.json(resultBody, { status });
  }

  try {
    const pdf = await renderToBuffer(
      ReceiptPdf({ receipt: resultBody.receipt, purpose })
    );
    return new NextResponse(Buffer.from(pdf), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="PayTrack-${hash.slice(0, 8)}.pdf"`,
        "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800",
      },
    });
  } catch (error) {
    logger.error("Failed to render receipt PDF", {
      hash,
      error: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json(
      { error: "Unexpected error, please try again later." },
      { status: 500 }
    );
  }
}
