import {
  base32ForCanonical,
  canonicalFromBase32,
  cellAddressBase32,
  cellAddressWords,
  decodeCellAddressBase32,
  decodeCellAddressWords,
  encodeCellAddress,
  formatBase32,
  wordsForCanonical,
  WORDS,
  WORD_LIST_SHA256,
  WORD_LIST_VERSION,
} from "./address";
import {
  canonicalForCell,
  cellForCanonical,
  CellAddressError,
  type CellAddressErrorCode,
  columnRangeForRow,
  DISTRICT_COL_COUNT,
  DISTRICT_ROW_COUNT,
  MAX_COL,
  MAX_ROW,
  MIN_COL,
  MIN_ROW,
  wordIndicesForCanonical,
} from "./address-core";

function expectCode(action: () => unknown, code: CellAddressErrorCode): void {
  try {
    action();
  } catch (error: unknown) {
    expect(error).toBeInstanceOf(CellAddressError);
    expect((error as CellAddressError).code).toBe(code);
    return;
  }
  throw new Error(`Expected ${code}, but the call succeeded.`);
}

describe("cell-address-1 constants", () => {
  it("matches the real grid-1 bounds", () => {
    expect(MIN_ROW).toBe(-3_316_483);
    expect(MAX_ROW).toBe(3_316_482);
    expect(MIN_COL).toBe(-6_679_170);
    expect(MAX_COL).toBe(6_679_169);
    expect(DISTRICT_ROW_COUNT).toBe(3_239);
    expect(DISTRICT_COL_COUNT).toBe(3_262);
  });

  it("matches the per-band column ranges at the three cities", () => {
    expect(columnRangeForRow(333_854)).toEqual([-6_596_189, 6_596_188]);
    expect(columnRangeForRow(240_476)).toEqual([-6_636_324, 6_636_323]);
    expect(columnRangeForRow(442_377)).toEqual([-6_533_778, 6_533_777]);
  });

  it("freezes the word list identity", () => {
    expect(WORD_LIST_VERSION).toBe("words-4");
    expect(WORD_LIST_SHA256).toBe(
      "e3da4fd6ff4498a0fdd48eb0bc0e0b588602d0e039dc9d71233e537ed5991ffa",
    );
    expect(WORDS).toHaveLength(4_096);
  });
});

describe("cell-address-1 worked examples", () => {
  it("encodes Abuja", () => {
    const address = encodeCellAddress("333854:274660");
    expect(canonicalForCell("333854:274660")).toBe(0x3cdd169e3429n);
    expect(wordIndicesForCanonical(address.canonical)).toEqual([
      973, 3350, 2531, 1065,
    ]);
    expect(address.words).toEqual(["default", "snuck", "nozzle", "ditto"]);
    expect(address.base32).toBe("1WVMB9WD19Q");
  });

  it("encodes Lagos", () => {
    const address = encodeCellAddress("240476:124585");
    expect(canonicalForCell("240476:124585")).toBe(0x3c7ae25245dfn);
    expect(address.words).toEqual(["decks", "plates", "excited", "frills"]);
    expect(address.base32).toBe("1WFBH54HEZA");
  });

  it("encodes Kano", () => {
    const address = encodeCellAddress("442377:311878");
    expect(canonicalForCell("442377:311878")).toBe(0x3d8ccdb4a0d0n);
    expect(address.words).toEqual(["demand", "sigma", "pungent", "anymore"]);
    expect(address.base32).toBe("1XHK6V986GG");
  });

  it("encodes the origin and a negative cell", () => {
    const origin = encodeCellAddress("0:0");
    expect(origin.words).toEqual(["debts", "damsel", "nodding", "above"]);
    expect(origin.base32).toBe("1W6EPSS00DY");

    const negative = encodeCellAddress("-2:-2");
    expect(negative.words).toEqual(["debts", "damsel", "nodding", "abalone"]);
    expect(negative.base32).toBe("1W6EPSS001N");
  });
});

describe("cell-address-1 conformance", () => {
  it("normalises Crockford case, hyphens and ambiguous characters", () => {
    expect(decodeCellAddressBase32("1wvm-b9wd-19q")).toBe("333854:274660");
    expect(decodeCellAddressBase32("IWVMB9WD19Q")).toBe("333854:274660");
    expect(decodeCellAddressBase32("1W6EPSSOODY")).toBe("0:0");
  });

  it("formats the short code for display as XXXXX-XXXXX-X", () => {
    expect(formatBase32("1WVMB9WD19Q")).toBe("1WVMB-9WD19-Q");
    expect(formatBase32(encodeCellAddress("333854:274660").base32)).toBe(
      "1WVMB-9WD19-Q",
    );
  });

  it("normalises whitespace and hyphens in words", () => {
    expect(decodeCellAddressWords("  Default-snuck  NOZZLE ditto ")).toBe(
      "333854:274660",
    );
  });

  it("round trips the 48-bit integer through base32", () => {
    for (const cellId of ["333854:274660", "240476:124585", "0:0", "-2:-2"]) {
      const canonical = canonicalForCell(cellId);
      expect(canonicalFromBase32(base32ForCanonical(canonical))).toBe(
        canonical,
      );
      expect(cellForCanonical(canonical)).toBe(cellId);
      expect(cellAddressWords(cellId)).toEqual(wordsForCanonical(canonical));
      expect(cellAddressBase32(cellId)).toBe(base32ForCanonical(canonical));
    }
  });
});

describe("cell-address-1 rejection", () => {
  it("rejects malformed cell IDs", () => {
    for (const cellId of [
      "333854",
      "333854:274660:1",
      "333854:abc",
      "03:1",
      "333854:274660 ",
    ]) {
      expectCode(() => canonicalForCell(cellId), "invalid-cell-id");
    }
  });

  it("rejects rows and columns outside the grid", () => {
    expectCode(() => canonicalForCell("3316483:0"), "row-out-of-range");
    expectCode(() => canonicalForCell("-3316484:0"), "row-out-of-range");
    expectCode(
      () => canonicalForCell("3316482:6679169"),
      "column-out-of-range",
    );
  });

  it("rejects malformed word codes", () => {
    expectCode(
      () => decodeCellAddressWords("default snuck nozzle"),
      "invalid-word-count",
    );
    expectCode(
      () => decodeCellAddressWords("default snuck nozzle notaword"),
      "unknown-word",
    );
  });

  it("rejects an unsupported version bit", () => {
    const canonical = canonicalForCell("333854:274660") | (1n << 11n);
    expectCode(() => cellForCanonical(canonical), "unsupported-version");
    expectCode(
      () => decodeCellAddressWords(wordsForCanonical(canonical).join(" ")),
      "unsupported-version",
    );
  });

  it("rejects an out-of-range district", () => {
    expectCode(() => cellForCanonical(0xffffff000000n), "district-out-of-range");
  });

  it("rejects malformed base32 codes", () => {
    expectCode(
      () => decodeCellAddressBase32("1WVMB9WD19"),
      "invalid-base32-length",
    );
    expectCode(
      () => decodeCellAddressBase32("1WVMB9WD1U0"),
      "invalid-base32-symbol",
    );
    expectCode(
      () => decodeCellAddressBase32("8WVMB9WD19Q"),
      "invalid-base32-canonical",
    );
    expectCode(
      () => decodeCellAddressBase32("1WVMB9WD19A"),
      "invalid-check-character",
    );
  });
});
