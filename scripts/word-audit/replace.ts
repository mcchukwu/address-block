import { auditWords, type Sources } from "./audit.ts";
import { hardFindings, softFindings } from "./finding.ts";
import { addWord, conflicts, createPairIndex } from "./pair-index.ts";

export interface ReplacementInput {
  words: readonly string[];
  fixes: readonly string[];
  candidates: readonly string[];
  sources: Sources;
}

export interface ReplacementResult {
  fixes: string[];
  picks: string[];
  words: string[];
}

function singleWordRejected(word: string, sources: Sources): boolean {
  const findings = auditWords([word], sources);
  return hardFindings(findings).length > 0 || softFindings(findings).length > 0;
}

export function selectReplacements(input: ReplacementInput): ReplacementResult {
  const fixes = [...new Set(input.fixes)];
  if (fixes.length === 0) {
    return { fixes: [], picks: [], words: [...input.words] };
  }
  const known = new Set(input.words);
  const unknown = fixes.filter((word) => !known.has(word));
  if (unknown.length > 0) {
    throw new Error(
      `word-fixes.txt contains words that are not in the list: ${unknown.join(", ")}`,
    );
  }

  const fixed = new Set(fixes);
  const index = createPairIndex();
  for (const word of input.words) {
    if (!fixed.has(word)) {
      addWord(index, word, input.sources);
    }
  }

  const picks: string[] = [];
  const seen = new Set<string>();
  for (const candidate of input.candidates) {
    if (picks.length === fixes.length) {
      break;
    }
    if (seen.has(candidate)) {
      continue;
    }
    seen.add(candidate);
    if (fixed.has(candidate) || index.words.has(candidate)) {
      continue;
    }
    if (singleWordRejected(candidate, input.sources)) {
      continue;
    }
    if (conflicts(index, candidate, input.sources)) {
      continue;
    }
    picks.push(candidate);
    addWord(index, candidate, input.sources);
  }

  if (picks.length < fixes.length) {
    throw new Error(
      `not enough replacement candidates: needed ${fixes.length}, found ${picks.length}`,
    );
  }

  let pick = 0;
  const words = input.words.map((word) => {
    if (!fixed.has(word)) {
      return word;
    }
    const replacement = picks[pick];
    pick += 1;
    return replacement;
  });
  return { fixes, picks, words };
}
