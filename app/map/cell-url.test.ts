import { decodeCellCode, encodeCellCode } from "./cell-url";

describe("cell URL code", () => {
  it("encodes and decodes the canonical base32 code", () => {
    const code = encodeCellCode("333854:274660");
    expect(code).toBe("1WVMB-9WD19-Q");
    expect(decodeCellCode(code)).toBe("333854:274660");
  });

  it("accepts lowercase and unformatted base32", () => {
    expect(decodeCellCode("1wvm-b9wd-19q")).toBe("333854:274660");
    expect(decodeCellCode("1WVMB9WD19Q")).toBe("333854:274660");
  });

  it("accepts the dotted four-word form", () => {
    expect(decodeCellCode("default.snuck.nozzle.ditto")).toBe(
      "333854:274660",
    );
  });

  it("rejects empty and malformed input", () => {
    expect(decodeCellCode("")).toBeNull();
    expect(decodeCellCode("not-a-code")).toBeNull();
    expect(decodeCellCode("default.snuck.nozzle")).toBeNull();
    expect(decodeCellCode("default.snuck.nozzle.notaword")).toBeNull();
  });
});
