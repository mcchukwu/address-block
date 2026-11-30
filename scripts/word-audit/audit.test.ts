import { readFileSync } from "node:fs";
import { auditWords, type Sources } from "./audit.ts";
import {
  hardFindings,
  softFindings,
  type Finding,
  type HardRule,
} from "./finding.ts";

const fixture = (name: string): string =>
  readFileSync(new URL(`./test/fixtures/${name}`, import.meta.url), "utf8");

const cleanWords = fixture("clean.txt").trim().split("\n");

function pronunciationTable(text: string): Map<string, string[][]> {
  const table = new Map<string, string[][]>();
  for (const line of text.trim().split("\n")) {
    const [word, ...phones] = line.trim().split(/\s+/);
    table.set(word, [phones]);
  }
  return table;
}

const basePronunciations = pronunciationTable(fixture("clean.dict"));

const baseSources: Sources = {
  offensive: new Map(),
  pronunciations: basePronunciations,
  names: new Set(),
  usUkPairs: [],
  ambiguous: new Set(),
};

interface Extra {
  pronunciations?: Record<string, string>;
  offensive?: Record<string, string[]>;
  names?: string[];
  usUkPairs?: [string, string][];
}

function sourcesFor(extra: Extra = {}): Sources {
  const pronunciations = new Map(basePronunciations);
  for (const [word, line] of Object.entries(extra.pronunciations ?? {})) {
    pronunciations.set(word, [line.split(" ")]);
  }
  return {
    ...baseSources,
    pronunciations,
    offensive: new Map(Object.entries(extra.offensive ?? {})),
    names: new Set(extra.names ?? []),
    usUkPairs: extra.usUkPairs ?? [],
  };
}

function findingsFor(words: string[], extra: Extra = {}): Finding[] {
  return auditWords(words, sourcesFor(extra));
}

function rulesFor(words: string[], extra: Extra = {}): HardRule[] {
  return hardFindings(findingsFor(words, extra)).map((finding) => finding.rule);
}

describe("word audit", () => {
  it("passes the clean fixture", () => {
    expect(hardFindings(findingsFor(cleanWords))).toEqual([]);
  });

  it("flags words outside three to seven lowercase letters", () => {
    expect(rulesFor([...cleanWords, "ab"])).toContain("length");
    expect(rulesFor([...cleanWords, "abcdefgh"])).toContain("length");
    expect(rulesFor([...cleanWords, "Mixed"])).toContain("length");
  });

  it("flags words that appear in any offensive list", () => {
    const findings = findingsFor([...cleanWords, "damn"], {
      pronunciations: { damn: "D AE M" },
      offensive: { damn: ["English", "German"] },
    });
    const offensive = findings.find((finding) => finding.rule === "offensive");

    expect(offensive?.detail).toContain("English");
    expect(offensive?.detail).toContain("German");
    expect(offensive?.words).toEqual(["damn"]);
  });

  it("flags exact homophones", () => {
    const rules = rulesFor([...cleanWords, "bare", "bear"], {
      pronunciations: { bare: "B EH R", bear: "B EH R" },
    });

    expect(rules).toContain("homophone");
  });

  it("flags pairs one phoneme apart", () => {
    const rules = rulesFor([...cleanWords, "aboard", "adored"], {
      pronunciations: {
        aboard: "AH B AO R D",
        adored: "AH D AO R D",
      },
    });

    expect(rules).toContain("phoneme");
  });

  it("flags pairs one phoneme apart when a phoneme is inserted", () => {
    const rules = rulesFor([...cleanWords, "fjords"], {
      pronunciations: { fjords: "F Y AO R D Z" },
    });

    expect(rules).toContain("phoneme");
  });

  it("flags pairs one letter apart", () => {
    const rules = rulesFor([...cleanWords, "umber"], {
      pronunciations: { umber: "AH M B ER" },
    });

    expect(rules).toContain("letter");
  });

  it("flags words that share the first four letters", () => {
    const rules = rulesFor([...cleanWords, "fjords"], {
      pronunciations: { fjords: "F Y AO R D Z" },
    });

    expect(rules).toContain("prefix");
  });

  it("flags plurals of other list words", () => {
    const findings = findingsFor([...cleanWords, "bluffs"], {
      pronunciations: { bluffs: "B L AH F S" },
    });
    const plural = findings.find((finding) => finding.rule === "plural");

    expect(plural?.detail).toContain('"bluff"');
  });

  it("flags US and UK spelling pairs", () => {
    const rules = rulesFor([...cleanWords, "color", "colour"], {
      pronunciations: { color: "K AH L ER", colour: "K AH L ER" },
      usUkPairs: [["color", "colour"]],
    });

    expect(rules).toContain("spelling");
  });

  it("flags number words, number homophones and digits", () => {
    expect(
      rulesFor([...cleanWords, "seven"], {
        pronunciations: { seven: "S EH V AH N" },
      }),
    ).toContain("number");
    expect(
      rulesFor([...cleanWords, "for"], {
        pronunciations: { for: "F AO R" },
      }),
    ).toContain("number");
    expect(rulesFor([...cleanWords, "ab1"])).toContain("number");
  });

  it("flags names and brands from the given list", () => {
    const rules = rulesFor([...cleanWords, "tesla"], {
      pronunciations: { tesla: "T EH S L AH" },
      names: ["tesla"],
    });

    expect(rules).toContain("name");
  });

  it("flags words with no CMU pronunciation", () => {
    expect(rulesFor([...cleanWords, "qwerty"])).toContain("pronunciation");
  });

  it("flags soft checks without failing the hard checks", () => {
    const findings = auditWords(cleanWords, {
      ...sourcesFor(),
      ambiguous: new Set(["amber"]),
      hardSpellings: new Set(["bluff"]),
    });

    const softRules = softFindings(findings).map((finding) => finding.rule);
    expect(softRules).toContain("ambiguous");
    expect(softRules).toContain("hard-spelling");
    expect(hardFindings(findings)).toEqual([]);
  });

  it("reports a homophone pair once when a word has several pronunciations", () => {
    const findings = findingsFor([...cleanWords, "bare", "bear"], {
      pronunciations: { bare: "B EH R", bear: "B EH R" },
    });

    expect(findings.filter((finding) => finding.rule === "homophone")).toHaveLength(
      1,
    );
  });
});
