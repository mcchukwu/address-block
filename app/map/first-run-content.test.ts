import { describe, expect, it } from "vitest";
import { cellCenterFor } from "#spec/grid";
import { decodeCellAddressWords } from "../../spec/address-2";
import {
  EXAMPLE_CELL,
  FIRST_RUN_LINE,
  HOW_IT_WORKS,
} from "./first-run-content";

describe("first run content", () => {
  it("uses the idle line from the launch copy", () => {
    expect(FIRST_RUN_LINE).toBe(
      "Tap the map to get four words for that spot.",
    );
  });

  it("keeps the how it works sheet under sixty words", () => {
    const words = HOW_IT_WORKS.trim().split(/\s+/);

    expect(words.length).toBeGreaterThan(0);
    expect(words.length).toBeLessThan(60);
  });

  it("points the example at the landing sample cell", () => {
    const sample = decodeCellAddressWords("default jargon ninja patient");

    expect(EXAMPLE_CELL).toBe(sample);
    expect(cellCenterFor(EXAMPLE_CELL)).toEqual(cellCenterFor(sample));
  });
});
