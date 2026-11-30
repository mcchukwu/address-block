import type { Sources } from "./audit.ts";
import { selectReplacements } from "./replace.ts";

function sourcesFor(
  pronunciations: Record<string, string>,
  extra: Partial<Sources> = {},
): Sources {
  return {
    offensive: new Map(),
    pronunciations: new Map(
      Object.entries(pronunciations).map(([word, phones]) => [
        word,
        [phones.split(" ")],
      ]),
    ),
    names: new Set(),
    usUkPairs: [],
    ambiguous: new Set(),
    ...extra,
  };
}

describe("replacement selection", () => {
  it("rejects a fix word that is not in the list", () => {
    expect(() =>
      selectReplacements({
        words: ["amber", "bluff"],
        fixes: ["mauve"],
        candidates: ["tulip"],
        sources: sourcesFor({
          amber: "AE M B ER",
          bluff: "B L AH F",
          tulip: "T UW L IH P",
        }),
      }),
    ).toThrow(/mauve/);
  });

  it("dedupes repeated fix words", () => {
    const result = selectReplacements({
      words: ["amber", "bluff"],
      fixes: ["amber", "amber"],
      candidates: ["tulip"],
      sources: sourcesFor({
        amber: "AE M B ER",
        bluff: "B L AH F",
        tulip: "T UW L IH P",
      }),
    });

    expect(result.fixes).toEqual(["amber"]);
    expect(result.words).toEqual(["tulip", "bluff"]);
  });

  it("skips a candidate that is one phoneme from a kept word", () => {
    const result = selectReplacements({
      words: ["amber", "bluff"],
      fixes: ["bluff"],
      candidates: ["umber", "tulip"],
      sources: sourcesFor({
        amber: "AE M B ER",
        bluff: "B L AH F",
        umber: "AH M B ER",
        tulip: "T UW L IH P",
      }),
    });

    expect(result.picks).toEqual(["tulip"]);
    expect(result.words).toEqual(["amber", "tulip"]);
  });

  it("skips a candidate that differs by one letter from a kept word", () => {
    const result = selectReplacements({
      words: ["plumb", "tulip"],
      fixes: ["tulip"],
      candidates: ["plum", "jumbo"],
      sources: sourcesFor({
        plumb: "P L AH M",
        plum: "P L AH M",
        tulip: "T UW L IH P",
        jumbo: "JH AH M B OW",
      }),
    });

    expect(result.picks).toEqual(["jumbo"]);
  });

  it("skips a candidate that is pronounced the same as a kept word", () => {
    const result = selectReplacements({
      words: ["bare", "bluff"],
      fixes: ["bluff"],
      candidates: ["bear", "tulip"],
      sources: sourcesFor({
        bare: "B EH R",
        bluff: "B L AH F",
        bear: "B EH R",
        tulip: "T UW L IH P",
      }),
    });

    expect(result.picks).toEqual(["tulip"]);
  });

  it("does not pick a word that is already in the list", () => {
    const result = selectReplacements({
      words: ["amber", "bluff"],
      fixes: ["amber"],
      candidates: ["bluff", "tulip"],
      sources: sourcesFor({
        amber: "AE M B ER",
        bluff: "B L AH F",
        tulip: "T UW L IH P",
      }),
    });

    expect(result.picks).toEqual(["tulip"]);
  });

  it("skips a softly flagged candidate", () => {
    const result = selectReplacements({
      words: ["amber", "bluff"],
      fixes: ["amber"],
      candidates: ["people", "tulip"],
      sources: sourcesFor(
        {
          amber: "AE M B ER",
          bluff: "B L AH F",
          people: "P IY P AH L",
          tulip: "T UW L IH P",
        },
        { hardSpellings: new Set(["people"]) },
      ),
    });

    expect(result.picks).toEqual(["tulip"]);
  });

  it("stops when there are not enough candidates", () => {
    expect(() =>
      selectReplacements({
        words: ["amber", "bluff"],
        fixes: ["amber", "bluff"],
        candidates: ["tulip"],
        sources: sourcesFor({
          amber: "AE M B ER",
          bluff: "B L AH F",
          tulip: "T UW L IH P",
        }),
      }),
    ).toThrow(/not enough/i);
  });

  it("keeps the list length and replaces only the fix words", () => {
    const words = ["amber", "bluff", "chunk"];
    const result = selectReplacements({
      words,
      fixes: ["bluff"],
      candidates: ["tulip"],
      sources: sourcesFor({
        amber: "AE M B ER",
        bluff: "B L AH F",
        chunk: "CH AH NG K",
        tulip: "T UW L IH P",
      }),
    });

    expect(result.words).toHaveLength(words.length);
    expect(result.words).toEqual(["amber", "tulip", "chunk"]);
  });
});
