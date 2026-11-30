import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  CELL_ADDRESS_GRID_VERSION,
  CELL_ADDRESS_VERSION,
  CellAddressError,
  WORD_LIST_SHA256,
  WORD_LIST_VERSION,
  cellBoundsFor,
  cellIdFor,
  decodeCellAddressBase32,
  decodeCellAddressWords,
  encodeCellAddress,
} from "address-block";

const spec = process.argv[2];
const fixture = (name) => JSON.parse(readFileSync(join(spec, name), "utf8"));

function expectBounds(actual, expected, label) {
  assert.equal(actual.south, expected.south, `${label} south`);
  assert.equal(actual.west, expected.west, `${label} west`);
  assert.equal(actual.north, expected.north, `${label} north`);
  assert.equal(actual.east, expected.east, `${label} east`);
}

function codeOf(action) {
  try {
    action();
  } catch (error) {
    assert.ok(error instanceof CellAddressError);
    return error.code;
  }
  return "";
}

let gridCount = 0;
for (const name of ["grid-vectors-3.json", "grid-vectors-4.json"]) {
  const file = fixture(name);
  assert.equal(file.gridVersion, "grid-2");
  for (const vector of file.vectors) {
    assert.equal(cellIdFor({ lat: vector.lat, lng: vector.lng }), vector.cellId);
    expectBounds(cellBoundsFor(vector.cellId), vector.bounds, vector.label);
    gridCount += 1;
  }
}

const address = fixture("vectors-2.json");
assert.equal(address.addressVersion, CELL_ADDRESS_VERSION);
assert.equal(address.gridVersion, CELL_ADDRESS_GRID_VERSION);
assert.equal(address.wordListVersion, WORD_LIST_VERSION);
assert.equal(address.wordListSha256, WORD_LIST_SHA256);

for (const vector of address.vectors) {
  const encoded = encodeCellAddress(vector.cellId);
  assert.equal(encoded.base32, vector.base32);
  assert.deepEqual(encoded.words, vector.words);
  assert.equal(decodeCellAddressWords(vector.words.join(" ")), vector.cellId);
  assert.equal(decodeCellAddressBase32(vector.base32), vector.cellId);
  expectBounds(cellBoundsFor(vector.cellId), vector.bounds, vector.label);
}

for (const item of address.normalisation) {
  const decoded =
    item.kind === "words"
      ? decodeCellAddressWords(item.value)
      : decodeCellAddressBase32(item.value);
  assert.equal(decoded, item.cellId);
}

for (const item of address.invalid) {
  const actual =
    item.kind === "words"
      ? codeOf(() => decodeCellAddressWords(item.value))
      : item.kind === "base32"
        ? codeOf(() => decodeCellAddressBase32(item.value))
        : codeOf(() => encodeCellAddress(item.value));
  assert.equal(actual, item.code, `${item.kind} ${item.value}`);
}

process.stdout.write(
  `npm smoke: ${gridCount} grid, ${address.vectors.length} address, ` +
    `${address.normalisation.length} normalisation, ` +
    `${address.invalid.length} invalid\n`,
);
