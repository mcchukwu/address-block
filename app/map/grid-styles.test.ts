import {
  gridStyleFor,
  hoverStyleFor,
  selectedStyleFor,
} from "./grid-styles";

describe("grid styles", () => {
  it("uses a distinct grid stroke for every map type", () => {
    const types = ["roadmap", "terrain", "satellite", "hybrid"] as const;
    const strokes = types.map((type) => gridStyleFor(type).strokeColor);
    expect(new Set(strokes).size).toBe(4);
    expect(strokes).toEqual([
      "rgba(15, 23, 42, 0.16)",
      "rgba(20, 83, 45, 0.22)",
      "rgba(255, 255, 255, 0.30)",
      "rgba(187, 247, 208, 0.35)",
    ]);
  });

  it("keeps the selected and hover strokes readable", () => {
    for (const type of ["roadmap", "terrain", "satellite", "hybrid"] as const) {
      expect(selectedStyleFor(type).strokeWeight).toBe(2.3);
      expect(hoverStyleFor(type).fillOpacity).toBe(1);
      expect(hoverStyleFor(type).strokeWeight).toBe(1);
    }
  });
});
