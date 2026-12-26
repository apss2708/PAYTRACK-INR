/**
 * Local address book: labels ("Client X", "Tuition") for Stellar accounts.
 * Stored only in this browser's localStorage — never sent to any server.
 */
export const ADDRESS_BOOK_KEY = "paytrack.addressBook.v1";

export type AddressBook = Record<string, string>;

export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export function parseAddressBook(raw: string | null): AddressBook {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      return {};
    }
    const book: AddressBook = {};
    for (const [account, label] of Object.entries(parsed)) {
      if (typeof label === "string" && label.trim()) {
        book[account] = label.trim().slice(0, 60);
      }
    }
    return book;
  } catch {
    return {};
  }
}

export function loadAddressBook(
  storage: Pick<KeyValueStorage, "getItem"> | null | undefined
): AddressBook {
  if (!storage) return {};
  try {
    return parseAddressBook(storage.getItem(ADDRESS_BOOK_KEY));
  } catch {
    return {};
  }
}

export function saveLabel(
  storage: KeyValueStorage,
  book: AddressBook,
  account: string,
  label: string
): AddressBook {
  const next = { ...book };
  const trimmed = label.trim().slice(0, 60);
  if (trimmed) {
    next[account] = trimmed;
  } else {
    delete next[account];
  }
  storage.setItem(ADDRESS_BOOK_KEY, JSON.stringify(next));
  return next;
}

export function labelFor(book: AddressBook, account: string): string {
  return book[account] ?? "";
}
