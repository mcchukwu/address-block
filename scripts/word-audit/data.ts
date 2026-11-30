import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import type { Sources } from "./audit.ts";

function lines(file: string): string[] {
  return readFileSync(file, "utf8").split(/\r?\n/);
}

function meaningful(file: string): string[] {
  return lines(file)
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith("#"));
}

export function loadWordSet(file: string): Set<string> {
  return new Set(
    meaningful(file)
      .map((word) => word.toLowerCase())
      .sort(),
  );
}

export function loadUsUkPairs(
  file: string,
): [string, string][] {
  return meaningful(file).flatMap((line) => {
    const words = line.toLowerCase().split(/\s+/);
    return words.length === 2 ? [[words[0], words[1]] as [string, string]] : [];
  });
}

export function loadOffensiveWords(
  directory: string,
  wanted: ReadonlySet<string>,
): Map<string, string[]> {
  const found = new Map<string, Set<string>>();
  for (const name of readdirSync(directory).sort()) {
    if (name.startsWith(".") || name === "LICENSE" || name === "README.md" || name === "USERS.md") {
      continue;
    }
    for (const entry of meaningful(join(directory, name))) {
      const word = entry.toLowerCase();
      if (!wanted.has(word)) {
        continue;
      }
      const languages = found.get(word);
      if (languages === undefined) {
        found.set(word, new Set([name]));
      } else {
        languages.add(name);
      }
    }
  }

  return new Map(
    [...found.entries()].map(([word, languages]) => [
      word,
      [...languages].sort(),
    ]),
  );
}

export function loadPronunciations(
  file: string,
  wanted: ReadonlySet<string>,
): Map<string, string[][]> {
  const found = new Map<string, string[][]>();
  for (const line of lines(file)) {
    const trimmed = line.trim();
    if (trimmed.length === 0 || trimmed.startsWith(";;;")) {
      continue;
    }
    const comment = trimmed.indexOf("#");
    const content = (comment === -1 ? trimmed : trimmed.slice(0, comment)).trim();
    if (content.length === 0) {
      continue;
    }
    const [head, ...phones] = content.split(/\s+/);
    const word = head.replace(/\(\d+\)$/, "").toLowerCase();
    if (!wanted.has(word) || phones.length === 0) {
      continue;
    }
    const normalized = phones.map((phone) => phone.replace(/\d/g, ""));
    const table = found.get(word);
    if (table === undefined) {
      found.set(word, [normalized]);
    } else {
      table.push(normalized);
    }
  }
  return found;
}

export function loadSources(dataRoot: string, words: readonly string[]): Sources {
  const wanted = new Set(words.map((word) => word.toLowerCase()));
  const optionalSet = (name: string): Set<string> =>
    existsSync(join(dataRoot, name))
      ? loadWordSet(join(dataRoot, name))
      : new Set();

  return {
    offensive: loadOffensiveWords(join(dataRoot, "ldnoobw"), wanted),
    pronunciations: loadPronunciations(join(dataRoot, "cmudict.dict"), wanted),
    names: loadWordSet(join(dataRoot, "names.txt")),
    usUkPairs: loadUsUkPairs(join(dataRoot, "us-uk.txt")),
    ambiguous: loadWordSet(join(dataRoot, "ambiguous.txt")),
    hardSpellings: optionalSet("hard-spellings.txt"),
  };
}
