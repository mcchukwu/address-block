import {
  canonicalForCell,
  cellForCanonical,
  fail,
  MAX_CANONICAL,
  wordIndicesForCanonical,
} from "./address-core-2.js";
import {
  WORDS,
  WORD_LIST_SHA256,
  WORD_LIST_VERSION,
} from "./words-3.js";

export { WORDS, WORD_LIST_SHA256, WORD_LIST_VERSION };

export interface CellAddress {
  readonly cellId: string;
  readonly canonical: bigint;
  readonly words: readonly [string, string, string, string];
  readonly base32: string;
}

const CROCKFORD = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
const CHECK_ALPHABET = `${CROCKFORD}*~$=U`;
const BASE32_PAYLOAD_LENGTH = 10;
const BASE32_LENGTH = BASE32_PAYLOAD_LENGTH + 1;

const WORD_INDEX = new Map<string, number>();
for (const [index, word] of WORDS.entries()) {
  if (WORD_INDEX.has(word)) {
    throw new Error(`Duplicate word in words-3: ${word}`);
  }
  WORD_INDEX.set(word, index);
}
if (WORDS.length !== 4_096) {
  throw new Error(`words-3 must contain 4096 words, found ${WORDS.length}`);
}

export function wordsForCanonical(
  canonical: bigint,
): readonly [string, string, string, string] {
  const indices = wordIndicesForCanonical(canonical);
  const words = indices.map((index): string => {
    const word = WORDS[index];
    if (word === undefined) {
      fail("unknown-word", `Word index ${index} is outside words-3.`);
    }
    return word;
  });
  return [words[0], words[1], words[2], words[3]];
}

export function canonicalFromWords(input: string): bigint {
  const words = input
    .trim()
    .toLowerCase()
    .split(/[\s-]+/)
    .filter((word) => word.length > 0);
  if (words.length !== 4) {
    fail(
      "invalid-word-count",
      `A cell address has four words; found ${words.length}.`,
    );
  }
  const indices = words.map((word): number => {
    const index = WORD_INDEX.get(word);
    if (index === undefined) {
      fail("unknown-word", `Unknown cell address word: ${word}`);
    }
    return index;
  });
  return (
    (BigInt(indices[0]) << 36n) |
    (BigInt(indices[1]) << 24n) |
    (BigInt(indices[2]) << 12n) |
    BigInt(indices[3])
  );
}

export function cellAddressWords(
  cellId: string,
): readonly [string, string, string, string] {
  return wordsForCanonical(canonicalForCell(cellId));
}

export function decodeCellAddressWords(input: string): string {
  return cellForCanonical(canonicalFromWords(input));
}

function checkCharacter(data: string): string {
  let sum = 0;
  for (let index = 0; index < data.length; index++) {
    const value = CROCKFORD.indexOf(data[index]);
    if (value < 0) {
      fail("invalid-base32-symbol", `Invalid base32 symbol: ${data[index]}`);
    }
    sum += (index + 1) * value;
  }
  return CHECK_ALPHABET[sum % 37];
}

function normaliseBase32(input: string): string {
  return input
    .toUpperCase()
    .replace(/[\s-]+/g, "")
    .replace(/[IL]/g, "1")
    .replace(/O/g, "0");
}

export function base32ForCanonical(canonical: bigint): string {
  if (canonical < 0n || canonical > MAX_CANONICAL) {
    fail("invalid-base32-canonical", "Canonical value is outside 48 bits.");
  }
  let data = "";
  for (let index = BASE32_PAYLOAD_LENGTH - 1; index >= 0; index--) {
    const symbol = Number((canonical >> BigInt(5 * index)) & 31n);
    data += CROCKFORD[symbol];
  }
  return `${data}${checkCharacter(data)}`;
}

export function formatBase32(code: string): string {
  return `${code.slice(0, 5)}-${code.slice(5, 10)}-${code.slice(10)}`;
}

export function canonicalFromBase32(input: string): bigint {
  const text = normaliseBase32(input);
  if (text.length !== BASE32_LENGTH) {
    fail(
      "invalid-base32-length",
      `A cell address short code has ${BASE32_LENGTH} characters; found ${text.length}.`,
    );
  }
  const data = text.slice(0, BASE32_PAYLOAD_LENGTH);
  for (const symbol of data) {
    if (!CROCKFORD.includes(symbol)) {
      fail("invalid-base32-symbol", `Invalid base32 symbol: ${symbol}`);
    }
  }
  const first = CROCKFORD.indexOf(data[0]);
  if (first > 7) {
    fail(
      "invalid-base32-canonical",
      "The first base32 symbol is outside the 48-bit canonical range.",
    );
  }
  let canonical = 0n;
  for (const symbol of data) {
    canonical = (canonical << 5n) | BigInt(CROCKFORD.indexOf(symbol));
  }
  const expected = checkCharacter(data);
  if (text[BASE32_PAYLOAD_LENGTH] !== expected) {
    fail("invalid-check-character", "The cell address check character is wrong.");
  }
  if (canonical > MAX_CANONICAL) {
    fail("invalid-base32-canonical", "Canonical value is outside 48 bits.");
  }
  return canonical;
}

export function cellAddressBase32(cellId: string): string {
  return base32ForCanonical(canonicalForCell(cellId));
}

export function decodeCellAddressBase32(input: string): string {
  return cellForCanonical(canonicalFromBase32(input));
}

export function encodeCellAddress(cellId: string): CellAddress {
  const canonical = canonicalForCell(cellId);
  return {
    cellId,
    canonical,
    words: wordsForCanonical(canonical),
    base32: base32ForCanonical(canonical),
  };
}
