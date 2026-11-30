# Cell address specification (cell-address-2)

A cell address derives from one `grid-2` cell ID. It has two renderings: four
words and a Crockford base32 short code. The canonical integer layout and the
check character are frozen by this version.

## Grid dependency

The codec depends on the grid exactly as defined in [grid-2.md](./grid-2.md).
It uses:

| Name | Value |
| --- | ---: |
| `MIN_ROW` | `-3,316,483` |
| `MAX_ROW` | `3,316,482` |
| `MIN_COL` | `-6,662,514` |
| `MAX_COL` | `6,662,513` |
| District rows / columns | `2,048` / `4,096` |
| Block rows / columns | `32` / `64` |
| District row / column bits | `12` / `12` |
| Block bits | `6` |
| Cell row / column bits | `5` / `6` |

The row and column ranges are asymmetric. A row band has a narrower longitude
range than the global bounding box; the decoder checks the actual band.

## Canonical integer

A valid cell is split into district, block and cell indices. Row and column
bits are interleaved; the cell payload packs five row bits and six column bits.
The canonical value is 48 bits:

```text
districtIndex << 24 | blockIndex << 12 | cellIndex | (1 << 11)
```

Bit 11 is the version bit and is one for `cell-address-2`. Decoding rejects a
zero version, which is a `cell-address-1` address, as well as an out-of-range
district, a row or column outside the band, and a canonical value above
`2^48 - 1`.

The layout still fits: `grid-2` needs 3,239 district rows and 3,254 district
columns, both within 12 bits. The local block and cell fields are unchanged.

## Words

The word list is `words-4`, a frozen list of 4,096 lowercase words. The
canonical integer is split into four 12-bit indices, most significant first:

```text
index[0] = (canonical >> 36) & 0xfff
index[1] = (canonical >> 24) & 0xfff
index[2] = (canonical >> 12) & 0xfff
index[3] =  canonical        & 0xfff
```

Decoding accepts spaces or hyphens between words, trims, lowercases, and
requires exactly four known words. The four-word form has no check character;
use the base32 form for checked machine entry.

The word list SHA-256 is
`e3da4fd6ff4498a0fdd48eb0bc0e0b588602d0e039dc9d71233e537ed5991ffa`.
The canonical byte source is `words-4.txt`; `words-4.ts` must contain exactly
those lines in order.

## Base32

Use Crockford base32 `0123456789ABCDEFGHJKMNPQRSTVWXYZ`. Encode the canonical
integer as 10 payload symbols followed by one check symbol from
`0123456789ABCDEFGHJKMNPQRSTVWXYZ*~$=U`. The check is the weighted sum of
symbol values with weights `1..10`, modulo 37. The display form is
`XXXXX-XXXXX-X`.

Decoding uppercases, removes spaces and hyphens, maps `I`/`L` to `1` and `O` to
`0`, checks the length, first-symbol range, alphabet and check character, and
rejects every invalid code. The first payload symbol must be `0..7` so the
value fits 48 bits.

## Worked example

The old Abuja point `9.05785, 7.49508` maps to cell `333854:274662` on
`grid-2`. Its address is `default jargon ninja patient` and the short code is
`1WTYV-9REM1-T`.

## Conformance

`vectors-2.json` contains 13 valid vectors, 4 normalisation cases and 12
invalid vectors. For every valid vector, the canonical integer, four words and
base32 code must match; decoding either rendering must return the cell ID.
Every invalid vector must throw the recorded error code.

The independent Go verifier checks the same file, the word hash and the version
labels. A change to the layout, word list or check algorithm requires a new
version and new vectors. The integer and base32 forms are stable across word
list changes; a new list produces a new word version.
