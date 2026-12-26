export function formatInr(amountInInr?: number): string {
  if (typeof amountInInr !== "number" || Number.isNaN(amountInInr)) {
    return "INR estimate unavailable";
  }

  const formatted = new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amountInInr);

  return `INR ${formatted}`;
}

export function formatAmount(amount: string, assetCode: string): string {
  return `${amount} ${assetCode}`;
}

export function truncateAccount(account: string, lead = 6, tail = 4): string {
  if (account.length <= lead + tail) {
    return account;
  }

  return `${account.slice(0, lead)}...${account.slice(-tail)}`;
}

/* ------------------------------------------------------------------ */
/*  Amount in words (Indian numbering: thousand / lakh / crore)       */
/* ------------------------------------------------------------------ */

const ONES = [
  "Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight",
  "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen",
  "Sixteen", "Seventeen", "Eighteen", "Nineteen",
];
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

function twoDigitWords(n: number): string {
  if (n < 20) return ONES[n];
  const tens = Math.floor(n / 10);
  const ones = n % 10;
  return ones === 0 ? TENS[tens] : `${TENS[tens]}-${ONES[ones]}`;
}

function threeDigitWords(n: number): string {
  const hundreds = Math.floor(n / 100);
  const rest = n % 100;
  if (hundreds === 0) return twoDigitWords(rest);
  return rest === 0
    ? `${ONES[hundreds]} Hundred`
    : `${ONES[hundreds]} Hundred ${twoDigitWords(rest)}`;
}

/** Integer part in Indian-system words, e.g. 1234567 -> "Twelve Lakh Thirty-Four Thousand Five Hundred Sixty-Seven". */
function integerToWords(n: number): string {
  if (n === 0) return "Zero";
  const crore = Math.floor(n / 1e7);
  const lakh = Math.floor((n % 1e7) / 1e5);
  const thousand = Math.floor((n % 1e5) / 1e3);
  const rest = n % 1e3;

  const parts: string[] = [];
  if (crore > 0) parts.push(`${integerToWords(crore)} Crore`);
  if (lakh > 0) parts.push(`${twoDigitWords(lakh)} Lakh`);
  if (thousand > 0) parts.push(`${twoDigitWords(thousand)} Thousand`);
  if (rest > 0) parts.push(threeDigitWords(rest));
  return parts.join(" ");
}

/**
 * e.g. 22.31 -> "Rupees Twenty-Two and Paise Thirty-One Only"
 * Returns "" for unavailable amounts so callers can omit the line.
 */
export function amountInRupeesWords(amountInInr?: number): string {
  if (typeof amountInInr !== "number" || !Number.isFinite(amountInInr)) {
    return "";
  }
  const rounded = Math.round(Math.abs(amountInInr) * 100) / 100;
  const rupees = Math.floor(rounded);
  const paise = Math.round((rounded - rupees) * 100);

  const rupeesWords = integerToWords(rupees);
  if (paise === 0) {
    return `Rupees ${rupeesWords} Only`;
  }
  return `Rupees ${rupeesWords} and Paise ${twoDigitWords(paise)} Only`;
}
