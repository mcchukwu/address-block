import { decodeCellCode, encodeCellCode } from "./cell-url";

const CELLS = [
  {
    cell: "333854:274662",
    url: "default.jargon.ninja.patient",
    base32: "1WTYV-9REM1-T",
  },
  {
    cell: "240476:124453",
    url: "decks.piccolo.window.railway",
    base32: "1WFB0-FNJVZ-7",
  },
  {
    cell: "442377:311726",
    url: "demand.harness.novel.sauteed",
    base32: "1XHHP-SW32G-P",
  },
  {
    cell: "0:0",
    url: "debts.curb.moped.through",
    base32: "1W6E6-SCBGD-H",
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
    expect(decodeCellCode("Default.Jargon.NINJA.patient")).toBe(
      "333854:274662",
    );
  });

  it("rejects empty and malformed input", () => {
    expect(decodeCellCode("")).toBeNull();
    expect(decodeCellCode("not-a-code")).toBeNull();
    expect(decodeCellCode("default.jargon.ninja")).toBeNull();
    expect(decodeCellCode("default.jargon.ninja.notaword")).toBeNull();
  });
});
