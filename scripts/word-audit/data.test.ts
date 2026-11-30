import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  loadOffensiveWords,
  loadPronunciations,
  loadUsUkPairs,
  loadWordSet,
} from "./data.ts";

function temporaryDirectory(): string {
  return mkdtempSync(join(tmpdir(), "address-block-words-"));
}

describe("word audit data", () => {
  it("keeps every pronunciation and removes stress digits", () => {
    const directory = temporaryDirectory();
    try {
      const file = join(directory, "cmudict.dict");
      writeFileSync(
        file,
        [
          "bare B EH1 R",
          "bare(2) B EH2 R",
          "bear B EH1 R",
          "unwanted UW N W AA1 N T IH D",
          "",
        ].join("\n"),
      );

      const pronunciations = loadPronunciations(file, new Set(["bare", "bear"]));

      expect(pronunciations.get("bare")).toEqual([
        ["B", "EH", "R"],
        ["B", "EH", "R"],
      ]);
      expect(pronunciations.get("bear")).toEqual([["B", "EH", "R"]]);
      expect(pronunciations.has("unwanted")).toBe(false);
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });

  it("records which offensive lists contain a word", () => {
    const directory = temporaryDirectory();
    try {
      mkdirSync(join(directory, "ldnoobw"));
      writeFileSync(join(directory, "ldnoobw", "en"), "damn\ncrap\n");
      writeFileSync(join(directory, "ldnoobw", "es"), "trio\n");

      const offensive = loadOffensiveWords(
        join(directory, "ldnoobw"),
        new Set(["damn", "trio", "clean"]),
      );

      expect(offensive.get("damn")).toEqual(["en"]);
      expect(offensive.get("trio")).toEqual(["es"]);
      expect(offensive.has("clean")).toBe(false);
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });

  it("loads word sets and spelling pairs without comments", () => {
    const directory = temporaryDirectory();
    try {
      const names = join(directory, "names.txt");
      writeFileSync(names, "# comment\ntesla\n\noracle\n");
      const pairs = join(directory, "us-uk.txt");
      writeFileSync(pairs, "# comment\ncolor colour\ngray grey\n");

      expect([...loadWordSet(names)]).toEqual(["oracle", "tesla"]);
      expect(loadUsUkPairs(pairs)).toEqual([
        ["color", "colour"],
        ["gray", "grey"],
      ]);
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });
});
