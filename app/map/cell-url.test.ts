import { decodeCellCode, encodeCellCode } from "./cell-url";

const CELLS = [
  {
    cell: "333854:274660",
    url: "default.snuck.nozzle.ditto",
    base32: "1WVMB-9WD19-Q",
  },
  {
    cell: "240476:124585",
    url: "decks.plates.excited.frills",
    base32: "1WFBH-54HEZ-A",
  },
  {
    cell: "442377:311878",
    url: "demand.sigma.pungent.anymore",
    base32: "1XHK6-V986G-G",
  },
  {
    cell: "0:0",
    url: "debts.damsel.nodding.above",
    base32: "1W6EP-SS00D-Y",
  },
] as const;

describe("cell URL code", () => {
  it.each(CELLS)("writes $cell as $url", ({ cell, url }) => {
    expect(encodeCellCode(cell)).toBe(url);
  });

  it.each(CELLS)("reads $url as $cell", ({ cell, url }) => {
    expect(decodeCellCode(url)).toBe(cell);
  });

  it.each(CELLS)("round trips $cell through its canonical URL", ({ cell, url }) => {
    expect(decodeCellCode(encodeCellCode(cell))).toBe(cell);
    expect(encodeCellCode(decodeCellCode(url) ?? "")).toBe(url);
  });

  it.each(CELLS)("reads the base32 forms of $cell", ({ cell, base32 }) => {
    expect(decodeCellCode(base32)).toBe(cell);
    expect(decodeCellCode(base32.toLowerCase())).toBe(cell);
    expect(decodeCellCode(base32.replaceAll("-", ""))).toBe(cell);
    expect(decodeCellCode(base32.replaceAll("-", "").toLowerCase())).toBe(cell);
  });

  it("reads mixed case dotted words", () => {
    expect(decodeCellCode("Default.Snuck.NOZZLE.ditto")).toBe("333854:274660");
  });

  it("rejects empty and malformed input", () => {
    expect(decodeCellCode("")).toBeNull();
    expect(decodeCellCode("not-a-code")).toBeNull();
    expect(decodeCellCode("default.snuck.nozzle")).toBeNull();
    expect(decodeCellCode("default.snuck.nozzle.notaword")).toBeNull();
  });
});
