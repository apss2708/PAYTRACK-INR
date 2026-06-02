"use client";

import { useRef, useState, useCallback } from "react";
import { useReactToPrint } from "react-to-print";
import type { TxReceipt } from "@/lib/types";

/* ------------------------------------------------------------------ */
/*  Constants                                                         */
/* ------------------------------------------------------------------ */

const HASH_REGEX = /^[0-9a-f]{64}$/i;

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

/* ------------------------------------------------------------------ */
/*  Hook return type                                                  */
/* ------------------------------------------------------------------ */

export type TransactionReceiptState = {
  hash: string;
  setHash: (value: string) => void;
  receipt: TxReceipt | null;
  purpose: string;
  setPurpose: (value: string) => void;
  inputError: string | null;
  clearInputError: () => void;
  error: string | null;
  errorDetails: string[] | null;
  isLoading: boolean;
  printRef: React.RefObject<HTMLDivElement | null>;
  handleSubmit: (hashToSubmit?: string) => Promise<void>;
  handleSampleClick: (sampleHash: string) => void;
  handlePrint: () => void;
};

/* ------------------------------------------------------------------ */
/*  Hook implementation                                               */
/* ------------------------------------------------------------------ */

export function useTransactionReceipt(): TransactionReceiptState {
  const [hash, setHash] = useState("");
  const [receipt, setReceipt] = useState<TxReceipt | null>(null);
  const [purpose, setPurpose] = useState("");
  const [inputError, setInputError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [errorDetails, setErrorDetails] = useState<string[] | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const printRef = useRef<HTMLDivElement>(null);

  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: receipt
      ? `PayTrack-${receipt.hash.slice(0, 8)}`
      : "PayTrack-Receipt",
  });

  const handleSubmit = useCallback(
    async (hashToSubmit?: string) => {
      const targetHash = (hashToSubmit ?? hash).trim();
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
        const response = await fetch(`/api/tx/${targetHash}`);
        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
          setError(data.error ?? "Unable to fetch transaction. Try again.");
          setErrorDetails(buildErrorDetails(response.status, targetHash));
        } else {
          setReceipt(data.receipt as TxReceipt);
        }
      } catch {
        setError("Network error. Please try again.");
        setErrorDetails(buildErrorDetails(null, targetHash, "Network error"));
      } finally {
        setIsLoading(false);
      }
    },
    [hash]
  );

  const handleSampleClick = useCallback(
    (sampleHash: string) => {
      setHash(sampleHash);
      handleSubmit(sampleHash);
    },
    [handleSubmit]
  );

  const clearInputError = useCallback(() => {
    setInputError(null);
  }, []);

  return {
    hash,
    setHash,
    receipt,
    purpose,
    setPurpose,
    inputError,
    clearInputError,
    error,
    errorDetails,
    isLoading,
    printRef,
    handleSubmit,
    handleSampleClick,
    handlePrint,
  };
}
