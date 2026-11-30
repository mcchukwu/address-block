import { offensiveFindings } from "./blocked.ts";
import { nameFindings, numberFindings, pluralFindings } from "./forms.ts";
import { lengthFindings, letterFindings, prefixFindings } from "./letters.ts";
import { spellingFindings } from "./spelling.ts";
import { softWordFindings } from "./soft.ts";
import { soundFindings } from "./sound.ts";
import { sortFindings, type Finding } from "./finding.ts";

export interface Sources {
  offensive: ReadonlyMap<string, readonly string[]>;
  pronunciations: ReadonlyMap<string, readonly (readonly string[])[]>;
  names: ReadonlySet<string>;
  usUkPairs: readonly (readonly [string, string])[];
  ambiguous: ReadonlySet<string>;
  hardSpellings?: ReadonlySet<string>;
}

export function auditWords(
  words: readonly string[],
  sources: Sources,
): Finding[] {
  return sortFindings([
    ...lengthFindings(words),
    ...offensiveFindings(words, sources.offensive),
    ...soundFindings(words, sources.pronunciations),
    ...letterFindings(words),
    ...prefixFindings(words),
    ...pluralFindings(words),
    ...spellingFindings(words, sources.usUkPairs),
    ...numberFindings(words),
    ...nameFindings(words, sources.names),
    ...softWordFindings(words, sources.ambiguous, sources.hardSpellings),
  ]);
}
