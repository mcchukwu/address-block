import { SAMPLE_WORDS } from "../sample-address";
import { HERO_CELLS, HERO_CENTER_INDEX } from "./hero-cells";

describe("hero cells", () => {
  it("builds a nine cell patch around the sample address", () => {
    expect(HERO_CELLS).toHaveLength(9);
    expect(new Set(HERO_CELLS.map((cell) => cell.id)).size).toBe(9);
    expect(HERO_CELLS[HERO_CENTER_INDEX].words).toEqual(SAMPLE_WORDS);
  });
});
