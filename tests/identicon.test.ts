import { describe, it, expect } from "vitest";
import { identiconFor } from "../src/lib/identicon";

const ACCOUNT_A =
  "GBTORQK3ZR3RPJF4WTTSH5KVDOAZ4BJI7PD2ECLSBDNHRG4ICNC4JJZV";
const ACCOUNT_B =
  "GB5FCYPSK4ET44OVBXLJHWFW5LNG3ZLPUFSJTJBCGIM43JIU4RGYRLCH";

describe("identiconFor", () => {
  it("is deterministic for the same account", () => {
    expect(identiconFor(ACCOUNT_A)).toEqual(identiconFor(ACCOUNT_A));
  });

  it("produces different specs for different accounts", () => {
    expect(identiconFor(ACCOUNT_A)).not.toEqual(identiconFor(ACCOUNT_B));
  });

  it("is left-right symmetric across all rows", () => {
    const { cells } = identiconFor(ACCOUNT_A);
    expect(cells).toHaveLength(25);
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 5; col++) {
        expect(cells[row * 5 + col]).toBe(cells[row * 5 + (4 - col)]);
      }
    }
  });

  it("has some filled cells and valid hsl colours", () => {
    const spec = identiconFor(ACCOUNT_B);
    expect(spec.cells.some(Boolean)).toBe(true);
    expect(spec.foreground).toMatch(/^hsl\(\d+ /);
    expect(spec.background).toMatch(/^hsl\(\d+ /);
  });

  it("tolerates empty input", () => {
    const spec = identiconFor("");
    expect(spec.cells).toHaveLength(25);
  });
});
