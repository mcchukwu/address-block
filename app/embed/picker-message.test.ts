import { encodeCellAddress } from "#spec/address";
import { cellIdFor } from "#spec/grid";
import {
  isPickerMessage,
  parseEmbedOrigin,
  pickerMessageFor,
} from "./picker-message";

const CELL = cellIdFor({ lat: 6.5244, lng: 3.3792 });
const WORDS = encodeCellAddress(CELL).words.join(".");

describe("picker message", () => {
  it("returns the chosen cell and its address", () => {
    expect(pickerMessageFor(CELL)).toEqual({
      type: "address-block:selected",
      address: WORDS,
      cell: CELL,
    });
  });

  it("accepts only the exact message shape", () => {
    const valid = pickerMessageFor(CELL);

    expect(isPickerMessage(valid)).toBe(true);
    expect(isPickerMessage({ ...valid, type: "other" })).toBe(false);
    expect(isPickerMessage({ ...valid, address: "not words" })).toBe(false);
    expect(isPickerMessage({ ...valid, address: "one.two.three" })).toBe(false);
    expect(isPickerMessage({ ...valid, cell: 42 })).toBe(false);
    expect(
      isPickerMessage({
        type: "address-block:selected",
        address: "one.two.three.four",
      }),
    ).toBe(false);
    expect(isPickerMessage(null)).toBe(false);
  });

  it("accepts only exact http and https origins", () => {
    expect(parseEmbedOrigin("https://example.com")).toBe(
      "https://example.com",
    );
    expect(parseEmbedOrigin("http://127.0.0.1:5274")).toBe(
      "http://127.0.0.1:5274",
    );
    expect(parseEmbedOrigin("https://example.com/embed")).toBeNull();
    expect(parseEmbedOrigin("https://example.com?origin=x")).toBeNull();
    expect(parseEmbedOrigin("javascript:alert(1)")).toBeNull();
    expect(parseEmbedOrigin("null")).toBeNull();
    expect(parseEmbedOrigin("")).toBeNull();
    expect(parseEmbedOrigin(null)).toBeNull();
  });
});
