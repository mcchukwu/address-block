# Word list audit

The audit checks a word list against the spelling, sound and vocabulary rules
for a four word address. It writes a human report and a plain list of flagged
words, then exits non zero when a hard rule finds something new.

## Run

```sh
npm run words
npm run words:baseline
```

`npm run words` reads `spec/words-3.txt` and writes
`build/word-audit.txt` and `build/word-audit-words.txt`. The report is also
uploaded as a CI artifact.

Override the paths with `WORDS_LIST`, `WORDS_DATA`, `WORDS_REPORT`,
`WORDS_FLAGGED` and `WORDS_BASELINE`.

## Hard rules

- 3 to 7 lowercase letters.
- No entry in the vendored offensive word lists, in any language.
- No exact homophones in the CMU Pronouncing Dictionary.
- No pair one phoneme apart.
- Every word has a CMU pronunciation.
- No pair one letter apart.
- Unique first four letters.
- No plural of another list word.
- No US and UK spelling pair.
- No digit, number word, or number homophone.
- No name or brand from `data/names.txt`.

## Soft flags

- Words with several common meanings from `data/ambiguous.txt`.
- Words with a hard spelling, from `data/hard-spellings.txt` or the silent
  letter and vowel patterns in `soft.ts`.

Soft flags never fail the command. They are prompts for the human word review.

## The baseline

The frozen `words-3` list has known findings. `baseline.txt` records them so
the list can ship while the review is open. CI fails only on a finding that is
not in the baseline, so a new bad word cannot slip in. The report still lists
every finding, known or new.

This file is a ratchet: it may shrink, never grow. Replace words or remove a
finding from the baseline only after the list changes deliberately. A word list
change needs a new list version and new vectors.

## Data

`data/cmudict.dict` is the CMU Pronouncing Dictionary. `data/ldnoobw/` is the
LDNOOBW offensive word lists. Both are vendored with their licenses. See
`data/README.md` for the source commits.

The audit is pure Node. It reads the list and the data files, makes no network
requests and adds no runtime dependency.
