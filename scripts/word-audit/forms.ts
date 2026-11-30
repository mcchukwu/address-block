import { hardFinding, type Finding } from "./finding.ts";

const DIGIT = /\d/;

const NUMBER_WORDS: ReadonlyMap<string, string> = new Map([
  ["zero", "zero"],
  ["one", "one"],
  ["won", "one"],
  ["two", "two"],
  ["to", "two"],
  ["too", "two"],
  ["three", "three"],
  ["four", "four"],
  ["for", "four"],
  ["fore", "four"],
  ["five", "five"],
  ["six", "six"],
  ["seven", "seven"],
  ["eight", "eight"],
  ["ate", "eight"],
  ["nine", "nine"],
  ["ten", "ten"],
]);

const IRREGULAR_PLURALS: Readonly<Record<string, string>> = {
  men: "man",
  women: "woman",
  feet: "foot",
  teeth: "tooth",
  geese: "goose",
  mice: "mouse",
  lice: "louse",
  oxen: "ox",
  dice: "die",
  pence: "penny",
};

const NOT_PLURALS = new Set([
  "alias",
  "atlas",
  "bias",
  "bonus",
  "bus",
  "campus",
  "canvas",
  "census",
  "chaos",
  "chorus",
  "circus",
  "clothes",
  "cosmos",
  "ethics",
  "focus",
  "gas",
  "genius",
  "jeans",
  "lens",
  "maths",
  "means",
  "news",
  "pants",
  "physics",
  "scissors",
  "series",
  "species",
  "status",
  "virus",
]);

export function pluralBase(word: string, wordSet: ReadonlySet<string>): string | undefined {
  if (NOT_PLURALS.has(word)) {
    return undefined;
  }

  const irregular = IRREGULAR_PLURALS[word];
  if (irregular !== undefined && wordSet.has(irregular)) {
    return irregular;
  }

  const candidates: string[] = [];
  if (word.endsWith("ies")) {
    candidates.push(`${word.slice(0, -3)}y`);
  }
  if (word.endsWith("ves")) {
    candidates.push(`${word.slice(0, -3)}f`, `${word.slice(0, -3)}fe`);
  }
  if (word.endsWith("es")) {
    candidates.push(word.slice(0, -2));
  }
  if (word.endsWith("s")) {
    candidates.push(word.slice(0, -1));
  }

  return candidates.find(
    (candidate) => candidate.length >= 3 && wordSet.has(candidate),
  );
}

export function pluralFindings(words: readonly string[]): Finding[] {
  const wordSet = new Set(words);
  return words.flatMap((word) => {
    const base = pluralBase(word, wordSet);
    return base === undefined
      ? []
      : [hardFinding("plural", [word, base], `"${word}" is the plural of "${base}"`)];
  });
}

export function numberFindings(words: readonly string[]): Finding[] {
  return words.flatMap((word) => {
    if (DIGIT.test(word)) {
      return [hardFinding("number", [word], `"${word}" contains a digit`)];
    }
    const number = NUMBER_WORDS.get(word.toLowerCase());
    if (number === undefined) {
      return [];
    }
    const detail =
      word.toLowerCase() === number
        ? `"${word}" is a number word`
        : `"${word}" sounds like the number ${number}`;
    return [hardFinding("number", [word], detail)];
  });
}

export function nameFindings(
  words: readonly string[],
  names: ReadonlySet<string>,
): Finding[] {
  return words
    .filter((word) => names.has(word.toLowerCase()))
    .map((word) => hardFinding("name", [word], `"${word}" is a listed name or brand`));
}
