"use client";

import { useEffect, useState } from "react";
import {
  loadAddressBook,
  saveLabel,
  labelFor,
  type AddressBook,
} from "@/lib/addressBook";

const CHANGE_EVENT = "paytrack:addressbook-changed";

type AddressLabelProps = {
  account: string;
};

/**
 * Shows/saves a local nickname for an account ("Client X", "Tuition").
 * Labels live only in this browser's localStorage (see lib/addressBook).
 */
export default function AddressLabel({ account }: AddressLabelProps) {
  const [book, setBook] = useState<AddressBook>({});
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");

  useEffect(() => {
    const reload = () => {
      try {
        setBook(loadAddressBook(window.localStorage));
      } catch {
        setBook({});
      }
    };
    reload();
    window.addEventListener(CHANGE_EVENT, reload);
    window.addEventListener("storage", reload);
    return () => {
      window.removeEventListener(CHANGE_EVENT, reload);
      window.removeEventListener("storage", reload);
    };
  }, []);

  const label = labelFor(book, account);

  const startEdit = () => {
    setDraft(label);
    setEditing(true);
  };

  const commit = () => {
    try {
      const next = saveLabel(window.localStorage, book, account, draft);
      setBook(next);
      window.dispatchEvent(new Event(CHANGE_EVENT));
    } catch {
      // Storage unavailable (private mode): keep UI state only.
      setBook((prev) => {
        const next = { ...prev };
        if (draft.trim()) next[account] = draft.trim();
        else delete next[account];
        return next;
      });
    }
    setEditing(false);
  };

  if (editing) {
    return (
      <span className="mt-1 flex items-center gap-1 print-hidden">
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") commit();
            if (e.key === "Escape") setEditing(false);
          }}
          placeholder="Label for this account…"
          aria-label={`Label for ${account}`}
          autoFocus
          className="w-44 rounded-lg border border-[var(--stroke)] bg-[var(--surface)] px-2 py-1 text-xs text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
        />
        <button
          type="button"
          onClick={commit}
          className="rounded-lg bg-[var(--accent)] px-2 py-1 text-xs font-semibold text-white cursor-pointer"
        >
          Save
        </button>
        <button
          type="button"
          onClick={() => setEditing(false)}
          className="rounded-lg border border-[var(--stroke)] px-2 py-1 text-xs cursor-pointer"
        >
          Cancel
        </button>
      </span>
    );
  }

  return (
    <span className="mt-1 flex items-center gap-2">
      {label ? (
        <span className="rounded-full border border-orange-200 bg-orange-50 px-2 py-0.5 text-[11px] font-semibold text-orange-800">
          {label}
        </span>
      ) : null}
      <button
        type="button"
        onClick={startEdit}
        className="text-[11px] font-medium text-[var(--muted)] underline-offset-2 hover:text-[var(--accent)] hover:underline cursor-pointer print-hidden"
      >
        {label ? "Edit label" : "Add label"}
      </button>
    </span>
  );
}
