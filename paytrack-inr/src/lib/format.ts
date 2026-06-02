export function formatInr(amountInInr?: number): string {
  if (typeof amountInInr !== "number" || Number.isNaN(amountInInr)) {
    return "INR estimate unavailable";
  }

  const formatted = new Intl.NumberFormat("en-IN", {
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
