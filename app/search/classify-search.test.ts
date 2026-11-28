import { cellCenterFor, cellIdFor } from "#spec/grid";
import { classifySearch } from "./classify-search";

const DEFAULT = "333854:274662";
const DEFAULT_WORDS = "default.jargon.ninja.patient";
const DEFAULT_BASE32 = "1WTYV-9REM1-T";
const DEFAULT_CENTRE = cellCenterFor(DEFAULT);

function cellIntent(input: string) {
  const intent = classifySearch(input);
  expect(intent.kind).toBe("cell");
  if (intent.kind !== "cell") {
    throw new Error(`Expected a cell for ${input}`);
  }
  return intent;
}

describe("search classifier", () => {
  it("treats an empty query as empty", () => {
    expect(classifySearch("")).toEqual({ kind: "empty" });
    expect(classifySearch("   ")).toEqual({ kind: "empty" });
  });

  it("keeps one and two character queries short", () => {
    expect(classifySearch("a")).toEqual({ kind: "too-short", query: "a" });
    expect(classifySearch("ab")).toEqual({ kind: "too-short", query: "ab" });
  });

  it.each([
    DEFAULT_WORDS,
    "Default.Jargon.Ninja.Patient",
    "default jargon ninja patient",
    "  default-jargon-ninja-patient  ",
  ])("resolves the four words in %s", (input) => {
    expect(cellIntent(input)).toMatchObject({
      cellId: DEFAULT,
      label: DEFAULT_WORDS,
      format: "words",
    });
  });

  it.each([
    DEFAULT_BASE32,
    DEFAULT_BASE32.toLowerCase(),
    DEFAULT_BASE32.replaceAll("-", ""),
    "1wtyv9rem1t",
  ])("resolves the base32 short code in %s", (input) => {
    expect(cellIntent(input)).toMatchObject({
      cellId: DEFAULT,
      format: "base32",
    });
  });

  it.each([
    `${DEFAULT_CENTRE.lat}, ${DEFAULT_CENTRE.lng}`,
    `${DEFAULT_CENTRE.lat},${DEFAULT_CENTRE.lng}`,
    `${DEFAULT_CENTRE.lat} ${DEFAULT_CENTRE.lng}`,
    `(${DEFAULT_CENTRE.lat}, ${DEFAULT_CENTRE.lng})`,
  ])("resolves the coordinates in %s", (input) => {
    expect(cellIntent(input)).toMatchObject({
      cellId: DEFAULT,
      format: "coordinates",
    });
  });

  it("understands hemisphere suffixes", () => {
    const latitude = Math.abs(DEFAULT_CENTRE.lat);
    const north = cellIntent(`${latitude}N ${DEFAULT_CENTRE.lng}E`);
    expect(north.cellId).toBe(DEFAULT);
    const south = cellIntent(`${latitude}S ${DEFAULT_CENTRE.lng}E`);
    expect(south.cellId).toBe(
      cellIdFor({ lat: -latitude, lng: DEFAULT_CENTRE.lng }),
    );
    const west = cellIntent(`${latitude}N ${DEFAULT_CENTRE.lng}W`);
    expect(west.cellId).toBe(
      cellIdFor({ lat: latitude, lng: -DEFAULT_CENTRE.lng }),
    );
  });

  it("passes place text to Places", () => {
    expect(classifySearch("Eiffel Tower")).toEqual({
      kind: "place",
      query: "Eiffel Tower",
    });
    expect(classifySearch("default jargon ninja notaword")).toEqual({
      kind: "place",
      query: "default jargon ninja notaword",
    });
  });

  it("passes invalid and out of range coordinates to Places", () => {
    expect(classifySearch("91, 0")).toEqual({ kind: "place", query: "91, 0" });
    expect(classifySearch("0, 181")).toEqual({ kind: "place", query: "0, 181" });
    expect(classifySearch("6.5, not-a-number")).toEqual({
      kind: "place",
      query: "6.5, not-a-number",
    });
  });
});
