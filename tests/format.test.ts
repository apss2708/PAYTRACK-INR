import { describe, it, expect } from "vitest";
import { amountInRupeesWords, formatInr } from "../src/lib/format";

describe("formatInr", () => {
  it("pads to two fraction digits with Indian grouping", () => {
    expect(formatInr(22.3)).toBe("INR 22.30");
    expect(formatInr(123456.5)).toBe("INR 1,23,456.50");
  });

  it("falls back gracefully for unavailable amounts", () => {
    expect(formatInr(undefined)).toBe("INR estimate unavailable");
    expect(formatInr(Number.NaN)).toBe("INR estimate unavailable");
  });
});

describe("amountInRupeesWords", () => {
  it("handles rupees and paise", () => {
    expect(amountInRupeesWords(22.31)).toBe(
      "Rupees Twenty-Two and Paise Thirty-One Only"
    );
  });

  it("uses Indian numbering (lakh/crore)", () => {
    expect(amountInRupeesWords(100000)).toBe("Rupees One Lakh Only");
    expect(amountInRupeesWords(1234567)).toBe(
      "Rupees Twelve Lakh Thirty-Four Thousand Five Hundred Sixty-Seven Only"
    );
    expect(amountInRupeesWords(10000000)).toBe("Rupees One Crore Only");
    expect(amountInRupeesWords(20000000)).toBe("Rupees Two Crore Only");
  });

  it("handles zero and paise-only amounts", () => {
    expect(amountInRupeesWords(0)).toBe("Rupees Zero Only");
    expect(amountInRupeesWords(0.5)).toBe(
      "Rupees Zero and Paise Fifty Only"
    );
  });

  it("returns empty string for unavailable amounts", () => {
    expect(amountInRupeesWords(undefined)).toBe("");
    expect(amountInRupeesWords(Number.NaN)).toBe("");
  });
});
