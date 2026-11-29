# Grid specification (grid-2)

A global 3 m latitude/longitude grid. The cell ID is `row:column`. The row
definition is unchanged from `grid-1`; the longitude step now comes from a
fixed integer column count per latitude band. Version changes need new vector
files.

## Constants

| Name | Value |
| --- | ---: |
| Cell side | 3 m |
| Row height | `0.00002713115198871344°` |
| Supported latitude | `-89.98° … 89.98°` |
| Minimum row | `-3,316,483` |
| Maximum row | `3,316,482` |
| Bands per hemisphere | `1,632` |
| Bands in total | `3,264` |
| Columns at the equator | `13,325,028` |
| Minimum column (global) | `-6,662,514` |
| Maximum column (global) | `6,662,513` |

`row = floor(lat / ROW_DEGREES)`. The band table is `bands-2.json`, SHA-256
`747b27e952656d4e631f20a1d5421303c48da2aa94b8bc3533390042ab7bf1c9`.
It stores `startRows` and `columns` for the northern hemisphere. Southern
bands mirror it exactly: northern offset `k` maps to row `-k - 1`.

## Band table

Each band has an even integer column count `N`, so 360 degrees divides exactly
into `N` cells of width `360 / N`. The table was built greedily:

1. At a band start latitude, choose the smallest even `N` whose cell width is
   at most `3.0075 m`.
2. Extend the band poleward while the width at the next row edge is at least
   `2.9925 m`.
3. Put the next band edge at the last row that still meets the tolerance.

This places an edge only where the 0.25 percent width tolerance requires one.
The tables are fixed integers; runtime code does not use trigonometry.

The runtime derives the band with a binary search over `startRows` and reads
`columns`. The southern hemisphere reuses the same entries.

## Cell bounds

For a row in a band with `N` columns:

```text
minColumn = -N / 2
maxColumn =  N / 2 - 1
column    = floor((normalize(lng) * N) / 360)
west      = (column * 360) / N
east      = ((column + 1) * 360) / N
south     = row * ROW_DEGREES
north     = south + ROW_DEGREES
```

The column is clamped to `minColumn … maxColumn` after the floor, so a point
one ulp below `+180` cannot fall outside the band.

The centre is `(south + north) / 2, (west + east) / 2`. A cell's bounds are
exact IEEE 754 values; rendering must not recompute them from screen pixels.

## The ±180° seam

The domain is `[-180, 180)`. Both exact `+180°` and `-180°` normalize to
`-180°` and belong to the westernmost cell, column `minColumn`. Because the
bounds are computed from integer numerators, the westernmost cell has
`west = -180` and the easternmost cell has `east = 180` exactly. Adjacent
cells share the same edge value, so every band closes the seam with no gap and
no overlap. The measured overlap is `0°` in all 3,264 bands.

## Measurements

Grid pitch in metres at sample latitudes, using WGS84 longitude metres per
degree:

| Latitude | Band | Columns | Pitch (m) |
| ---: | ---: | ---: | ---: |
| 5° | 0 | 13,325,028 | 2.99613 |
| 10° | 3 | 13,126,648 | 3.00687 |
| 40° | 53 | 10,223,150 | 3.00708 |
| 60° | 138 | 6,683,820 | 3.00547 |

Width is measured at both edges of every band, the extreme points of the
tolerance. The minimum is `2.992500004 m` (0.24999987 percent below 3 m) and
the maximum is `3.007499999 m` (0.24999998 percent above 3 m). Every cell
centre lies between those bounds.

The row height is constant in degrees, so height error grows toward the poles.
The worst value is `3.030386332 m` at latitude `-89.979990775°`, which is
1.01287773 percent above 3 m. At the product latitudes the error stays below
0.07 percent.

## Former Abuja seam

`grid-1` placed a band edge at row `333,824`, which is 30 rows south of the old
Abuja default cell at row `333,854`. The longitude steps on either side
differ, so vertical lines shifted by `0.2754907656 m` at that latitude. The
shift was visible as a break between the top and bottom of a zoomed screen.

`grid-2` band 2 covers rows `299,144 … 366,060`, latitudes
`8.116121331° … 9.931656628°`. Both the former edge and the Abuja default
point lie inside that band, 0.94° and 0.87° from its edges. There is no band
edge near the former seam.

## Address layout

The address bit layout still fits. The equator band defines the global column
span of `13,325,028`, so districts need `3,239` row indices and `3,254` column
indices, each within 12 bits. Local blocks use 32 x 64 cells and each cell
uses 5 row bits and 6 column bits. The canonical value remains 48 bits. The
address version uses bit 11 as a version marker.

## Conformance

- `grid-vectors-3.json`: primary points, row limits and boundaries between
  the first bands.
- `grid-vectors-4.json`: exact ±180 membership, seam centres, the former
  Abuja seam, high latitudes and band edges.

For every vector, `cellIdFor(lat, lng)` must equal `cellId` exactly and
`cellBoundsFor(cellId)` must equal `bounds` as binary64 values. The TypeScript
verifier and `cmd/verify-2` must agree on every file. A change to the row
constant, the table, the normalization rule or the formulas requires a new
grid version and new vectors.
