/** Shared input validators (client- and server-safe). */

/** Stellar transaction hash: 64 hex characters. */
export const HASH_REGEX = /^[0-9a-f]{64}$/i;

/** Stellar public key: 'G' + 55 base32 (A-Z, 2-7) characters. */
export const ACCOUNT_REGEX = /^G[A-Z2-7]{55}$/;
