import { hardFinding, wordsKey, type Finding } from "./finding.ts";
import { homophoneFindings } from "./homophones.ts";
import { phonemeFindings } from "./phonemes.ts";
import { variantKey, type Variant } from "./phones.ts";

export function soundFindings(
  words: readonly string[],
  pronunciations: ReadonlyMap<string, readonly (readonly string[])[]>,
): Finding[] {
  const missing: Finding[] = [];
  const variants: Variant[] = [];
  const seen = new Set<string>();

  for (const word of words) {
    const table = pronunciations.get(word.toLowerCase());
    if (table === undefined || table.length === 0) {
      missing.push(
        hardFinding(
          "pronunciation",
          [word],
          `"${word}" has no CMU pronunciation`,
        ),
      );
      continue;
    }
    for (const phones of table) {
      const variant = { word, phones };
      const key = variantKey(variant);
      if (!seen.has(key)) {
        seen.add(key);
        variants.push(variant);
      }
    }
  }

  const homophones = homophoneFindings(variants);
  const homophonePairs = new Set(
    homophones.map((finding) => wordsKey(finding.words)),
  );
  return [
    ...missing,
    ...homophones,
    ...phonemeFindings(variants, homophonePairs),
  ];
}
