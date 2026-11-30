import { hardFinding, wordsKey, type Finding } from "./finding.ts";

const LENGTH = /^[a-z]{3,7}$/;

export function lengthFindings(words: readonly string[]): Finding[] {
  return words
    .filter((word) => !LENGTH.test(word))
    .map((word) =>
      hardFinding(
        "length",
        [word],
        `"${word}" is not 3 to 7 lowercase letters`,
      ),
    );
}

export function letterFindings(words: readonly string[]): Finding[] {
  const wordSet = new Set(words);
  const pairs = new Map<string, [string, string]>();
  const wildcards = new Map<string, string[]>();

  for (const word of wordSet) {
    for (let index = 0; index < word.length; index += 1) {
      const key = `${word.slice(0, index)}*${word.slice(index + 1)}`;
      const group = wildcards.get(key);
      if (group === undefined) {
        wildcards.set(key, [word]);
      } else {
        group.push(word);
      }
    }
  }

  for (const group of wildcards.values()) {
    for (let first = 0; first < group.length; first += 1) {
      for (let second = first + 1; second < group.length; second += 1) {
        if (group[first] !== group[second]) {
          pairs.set(wordsKey([group[first], group[second]]), [
            group[first],
            group[second],
          ]);
        }
      }
    }
  }

  for (const word of wordSet) {
    for (let index = 0; index < word.length; index += 1) {
      const shorter = word.slice(0, index) + word.slice(index + 1);
      if (shorter !== word && wordSet.has(shorter)) {
        pairs.set(wordsKey([word, shorter]), [word, shorter]);
      }
    }
  }

  return [...pairs.values()].map(([first, second]) =>
    hardFinding(
      "letter",
      [first, second],
      `"${first}" and "${second}" differ by one letter`,
    ),
  );
}

export function prefixFindings(words: readonly string[]): Finding[] {
  const groups = new Map<string, string[]>();
  for (const word of words) {
    const prefix = word.slice(0, 4);
    const group = groups.get(prefix);
    if (group === undefined) {
      groups.set(prefix, [word]);
    } else {
      group.push(word);
    }
  }

  return [...groups.entries()]
    .filter(([, group]) => group.length > 1)
    .map(([prefix, group]) =>
      hardFinding(
        "prefix",
        [...group].sort(),
        `"${[...group].sort().join('", "')}" share the first four letters "${prefix}"`,
      ),
    );
}
