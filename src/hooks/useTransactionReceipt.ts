"use client";

import { useRef, useState, useCallback, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { useReactToPrint } from "react-to-print";
import { parseNetwork } from "@/lib/networks";
import { HASH_REGEX } from "@/lib/validation";
import {
  addRecentLookup,
  clearRecentLookups,
  loadRecentLookups,
  type RecentLookup,
} from "@/lib/recent";
import type { StellarNetwork, TxReceipt } from "@/lib/types";

/* ------------------------------------------------------------------ */
/*  Constants                                                         */
/* ------------------------------------------------------------------ */

/* ------------------------------------------------------------------ */
/*  Utility helpers                                                   */
/* ------------------------------------------------------------------ */

const truncateHash = (value: string, lead = 6, tail = 4) => {
  if (value.length <= lead + tail) {
    return value;
  }
  return `${value.slice(0, lead)}...${value.slice(-tail)}`;
};

const buildErrorDetails = (
  status: number | null,
  requestedHash: string,
  reason?: string
) => {
  const details: string[] = [];

  if (typeof status === "number") {
    details.push(`Status: ${status}`);
  }

  if (reason) {
    details.push(`Reason: ${reason}`);
  }

  details.push("Endpoint: /api/tx/:hash");

  if (requestedHash) {
    details.push(`Hash: ${truncateHash(requestedHash)}`);
  }

  return details;
};

function safeLocalStorage(): Storage | null {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------------ */
/*  Hook return type                                                  */
/* ------------------------------------------------------------------ */

export type TransactionReceiptState = {
  hash: string;
  setHash: (value: string) => void;
  network: StellarNetwork;
  setNetwork: (value: StellarNetwork) => void;
  receipt: TxReceipt | null;
  purpose: string;
  setPurpose: (value: string) => void;
  inputError: string | null;
  clearInputError: () => void;
  error: string | null;
  errorDetails: string[] | null;
  isLoading: boolean;
  recents: RecentLookup[];
  clearRecents: () => void;
  printRef: React.RefObject<HTMLDivElement | null>;
  handleSubmit: (
    hashToSubmit?: string,
    networkToSubmit?: StellarNetwork
  ) => Promise<void>;
  handleSampleClick: (sampleHash: string) => void;
  handlePrint: () => void;
};

/* ------------------------------------------------------------------ */
/*  Hook implementation                                               */
/* ------------------------------------------------------------------ */

export function useTransactionReceipt(): TransactionReceiptState {
  const searchParams = useSearchParams();
  const initialPurposeFromUrl = searchParams.get("purpose") ?? "";

  // Lazy initializers read the shared-link params once, avoiding
  // setState-in-effect and hydration mismatch (server renders defaults,
  // Suspense boundary in page.tsx covers the CSR bailout).
  const [hash, setHash] = useState(() => searchParams.get("tx")?.trim() ?? "");
  const [receipt, setReceipt] = useState<TxReceipt | null>(null);
  const [purpose, setPurpose] = useState(initialPurposeFromUrl);
  const [inputError, setInputError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [errorDetails, setErrorDetails] = useState<string[] | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [network, setNetwork] = useState<StellarNetwork>(() =>
    parseNetwork(searchParams.get("network"))
  );
  const [recents, setRecents] = useState<RecentLookup[]>(() =>
    loadRecentLookups(safeLocalStorage())
  );
  const printRef = useRef<HTMLDivElement>(null);
  const networkRef = useRef<StellarNetwork>(
    parseNetwork(searchParams.get("network"))
  );
  const hydratedFromUrl = useRef(false);

  const changeNetwork = useCallback((value: StellarNetwork) => {
    networkRef.current = value;
    setNetwork(value);
    setReceipt(null);
    setError(null);
    setErrorDetails(null);
  }, []);

  /** Keeps the address bar shareable: ?tx=…&network=…&purpose=… */
  const syncUrl = useCallback(
    (targetHash: string, purposeValue: string, net: StellarNetwork) => {
      const params = new URLSearchParams();
      if (targetHash) params.set("tx", targetHash);
      if (net !== "testnet") params.set("network", net);
      const trimmedPurpose = purposeValue.trim();
      if (trimmedPurpose) params.set("purpose", trimmedPurpose);
      const query = params.toString();
      window.history.replaceState(
        null,
        "",
        query ? `${window.location.pathname}?${query}` : window.location.pathname
      );
    },
    []
  );

  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: receipt
      ? `PayTrack-${receipt.hash.slice(0, 8)}`
      : "PayTrack-Receipt",
  });

  const handleSubmit = useCallback(
    async (hashToSubmit?: string, networkToSubmit?: StellarNetwork) => {
      const targetHash = (hashToSubmit ?? hash).trim();
      const targetNetwork = networkToSubmit ?? networkRef.current;
      setInputError(null);
      setError(null);
      setErrorDetails(null);

      if (!HASH_REGEX.test(targetHash)) {
        setInputError("Hash must be 64 hex characters.");
        return;
      }

      setIsLoading(true);
      setReceipt(null);
      setPurpose("");

      try {
        let fetched: TxReceipt;

        if (process.env.NEXT_PUBLIC_STATIC_EXPORT === "1") {
          // Static export: no API routes — talk to Horizon from the browser.
          const { fetchReceiptClient } = await import("@/lib/clientData");
          fetched = await fetchReceiptClient(targetHash, targetNetwork);
        } else {
          const response = await fetch(
            `/api/tx/${targetHash}?network=${targetNetwork}`
          );
          const data = await response.json().catch(() => ({}));

          if (!response.ok) {
            setError(data.error ?? "Unable to fetch transaction. Try again.");
            setErrorDetails(buildErrorDetails(response.status, targetHash));
            return;
          }
          fetched = data.receipt as TxReceipt;
        }

        setReceipt(fetched);
        syncUrl(targetHash, "", targetNetwork);
        const storage = safeLocalStorage();
        if (storage) {
          const entry: RecentLookup = {
            hash: fetched.hash,
            network: fetched.network,
            amount: fetched.amount,
            assetCode: fetched.asset.code,
            at: new Date().toISOString(),
          };
          setRecents((prev) => addRecentLookup(storage, prev, entry));
        }
      } catch (caught) {
        const status =
          caught instanceof Error &&
          "status" in caught &&
          typeof (caught as { status?: unknown }).status === "number"
            ? ((caught as { status: number }).status as number)
            : null;
        setError(
          caught instanceof Error && status !== null
            ? caught.message
            : "Network error. Please try again."
        );
        setErrorDetails(
          buildErrorDetails(status, targetHash, status === null ? "Network error" : undefined)
        );
      } finally {
        setIsLoading(false);
      }
    },
    [hash, syncUrl]
  );

  const handleSampleClick = useCallback(
    (sampleHash: string) => {
      // Sample hashes are testnet fixtures, regardless of current toggle.
      networkRef.current = "testnet";
      setNetwork("testnet");
      setHash(sampleHash);
      handleSubmit(sampleHash, "testnet");
    },
    [handleSubmit]
  );

  // Auto-fetch once when arriving from a shared link (?tx=&network=&purpose=).
  // Initial field values already came from lazy initializers above; purpose
  // is re-applied in the .then callback because handleSubmit clears it.
  useEffect(() => {
    if (hydratedFromUrl.current) return;
    hydratedFromUrl.current = true;

    const tx = hash.trim();
    if (tx && HASH_REGEX.test(tx)) {
      const net = networkRef.current;
      void handleSubmit(tx, net).then(() => {
        if (initialPurposeFromUrl) setPurpose(initialPurposeFromUrl);
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (receipt) {
      syncUrl(receipt.hash, purpose, networkRef.current);
    }
  }, [purpose, receipt, syncUrl]);

  const clearInputError = useCallback(() => {
    setInputError(null);
  }, []);

  const clearRecents = useCallback(() => {
    const storage = safeLocalStorage();
    if (storage) {
      try {
        setRecents(clearRecentLookups(storage));
      } catch {
        setRecents([]);
      }
    } else {
      setRecents([]);
    }
  }, []);

  return {
    hash,
    setHash,
    network,
    setNetwork: changeNetwork,
    receipt,
    purpose,
    setPurpose,
    inputError,
    clearInputError,
    error,
    errorDetails,
    isLoading,
    recents,
    clearRecents,
    printRef,
    handleSubmit,
    handleSampleClick,
    handlePrint,
  };
}
