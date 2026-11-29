import {
  gridStyleFor,
  hoverStyleFor,
  selectedStyleFor,
  type MapPalette,
} from "./grid-styles";

const PALETTE: MapPalette = {
  grid: "rgba(1, 2, 3, 0.2)",
  hoverFill: "rgba(4, 5, 6, 0.3)",
  hoverStroke: "rgba(7, 8, 9, 0.6)",
  selected: "rgba(10, 11, 12, 1)",
};

describe("grid styles", () => {
  it("uses the palette colours for the grid, hover and selection", () => {
    const grid = gridStyleFor("roadmap", 1, PALETTE);
    const hover = hoverStyleFor("roadmap", PALETTE);
    const selected = selectedStyleFor("roadmap", PALETTE);

    expect(grid.strokeColor).toBe(PALETTE.grid);
    expect(hover.strokeColor).toBe(PALETTE.hoverStroke);
    expect(hover.fillColor).toBe(PALETTE.hoverFill);
    expect(selected.strokeColor).toBe(PALETTE.selected);
  });

  it("keeps the selected and hover strokes readable", () => {
    for (const type of ["roadmap", "terrain", "satellite", "hybrid"] as const) {
      expect(gridStyleFor(type, 1, PALETTE).strokeWeight).toBe(1);
      expect(selectedStyleFor(type, PALETTE).strokeWeight).toBe(2.3);
      expect(hoverStyleFor(type, PALETTE).fillOpacity).toBe(1);
      expect(hoverStyleFor(type, PALETTE).strokeWeight).toBe(1);
    }
  });
});
