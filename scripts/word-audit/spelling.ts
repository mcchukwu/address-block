import { hardFinding, wordsKey, type Finding } from "./finding.ts";

export function spellingCandidates(word: string): string[] {
  const candidates: string[] = [];
  if (word.endsWith("our")) {
    candidates.push(`${word.slice(0, -3)}or`);
  }
  if (word.endsWith("ise")) {
    candidates.push(`${word.slice(0, -3)}ize`);
  }
  if (word.endsWith("yse")) {
    candidates.push(`${word.slice(0, -3)}yze`);
  }
  if (word.endsWith("ogue")) {
    candidates.push(`${word.slice(0, -4)}og`);
  }
  return candidates;
}

export function spellingFindings(
  words: readonly string[],
  pairs: readonly (readonly [string, string])[],
): Finding[] {
  const wordSet = new Set(words);
  const found = new Map<string, [string, string]>();

  for (const pair of pairs) {
    const [first, second] = pair;
    if (first !== second && wordSet.has(first) && wordSet.has(second)) {
      found.set(wordsKey([first, second]), [first, second]);
    }
  }

  for (const word of wordSet) {
    for (const candidate of spellingCandidates(word)) {
      if (candidate !== word && wordSet.has(candidate)) {
        found.set(wordsKey([word, candidate]), [word, candidate]);
      }
    }
  }

  return [...found.values()].map(([first, second]) =>
    hardFinding(
      "spelling",
      [first, second],
      `"${first}" and "${second}" are US and UK spellings of the same word`,
    ),
  );
}
