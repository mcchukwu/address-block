import { describe, expect, it } from "vitest";
import { classifySearch } from "./classify-search";
import { cellResult, placeResult } from "./search-state";

describe("search results", () => {
  it("maps a local cell to a selectable result", () => {
    const intent = classifySearch("default.jargon.ninja.patient");
    if (intent.kind !== "cell") throw new Error("expected a cell");
    expect(cellResult(intent)).toEqual({
      id: "cell-333854:274662",
      kind: "cell",
      label: "default.jargon.ninja.patient",
      detail: "1WTYV-9REM1-T",
      cell: intent,
    });
  });

  it("maps a place suggestion to a selectable result", () => {
    expect(
      placeResult({ placeId: "place-1", label: "Lagos", detail: "Nigeria" }),
    ).toEqual({
      id: "place-place-1",
      kind: "place",
      label: "Lagos",
      detail: "Nigeria",
      placeId: "place-1",
    });
  });
});
