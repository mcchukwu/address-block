# Grid specification — grid-1

A global 3 m latitude/longitude grid. The cell ID is `row:column`; every cell is
3 m on the ground and one row tall. Version changes need new vector files.

## Constants

| Name | Value |
| --- | ---: |
| Cell side | 3 m |
| Row height | `0.00002713115198871344°` |
| Rows per band | `1024` |
| Supported latitude | `-89.98° … 89.98°` |
| Minimum row | `-3,316,483` |
| Maximum row | `3,316,482` |
| Minimum column (global) | `-6,679,170` |
| Maximum column (global) | `6,679,169` |

`row = floor(lat / ROW_DEGREES)`. Longitude is normalized to `[-180, 180)`
before the column is computed. The longitude step is selected by the row band:

```text
band  = floor_div(row, 1024)
index = band >= 0 ? band : -band - 1
step  = band_table[index]
column = floor(lng / step)
```

`band_table` is `bands-1.json`, SHA-256
`87496574700c7c693f06b2f379b7239b4af7b8bdde8460ff217a7147e4b2cee2`.
The table is frozen; do not regenerate or normalize it in place.

## Bounds and centre

For a valid cell ID:

```text
south = row * ROW_DEGREES
west  = column * step
north = south + ROW_DEGREES
east  = west + step
```

The centre is `(south + north) / 2, (west + east) / 2`. A cell's bounds are
exact IEEE 754 values; rendering must not recompute them from screen pixels.

## The ±180° seam

The domain is `[-180, 180)`. Both exact `+180°` and `-180°` normalize to
`-180°` and belong to the **westernmost** cell, column `MIN_COL`. The
easternmost cell, column `MAX_COL`, is the neighbouring cell on the other side
of the seam. Both edge cells extend slightly past the meridian.

For a row, unwrap the westernmost cell by `+360°`. The seam overlap is:

```text
overlap = min(east_of_EAST, east_of_WEST + 360)
        - max(west_of_EAST, west_of_WEST + 360)
```

Every band has two edge cells that cross the seam. Measured over the supported
domain:

| Measure | Value |
| --- | ---: |
| Smallest overlap | `4.074e-8°` at row `392,192` (about `4.5 mm`) |
| Largest overlap | `0.0319623506123321°` at row `3,315,712` (about `89.96°`, about `2.55 m`) |
| Equator overlap | `0.0000136153543°` (about `1.52 m`) |

The exact membership and the two edge cells are asserted by
`grid-vectors-2.json` and the spec verifier.

## Viewports crossing the seam

`splitBoundsAtAntimeridian` turns a wrapped or over-range viewport into one or
two rectangles inside `[-180, 180]`. A rectangle such as `west=179.99,
east=180.01` becomes `179.99..180` and `-180..-179.99`. Grid lines are computed
for each rectangle; longitude arithmetic never wraps inside the renderer.

## Grid lines

Horizontal lines are global row boundaries. Vertical lines are grouped by band,
because one band has one longitude step; each group spans the visible part of
that band. Lines are geographic coordinates, not screen-space offsets.

## Conformance

- `grid-vectors-1.json`: the 51 original product, negative-coordinate, band and
  edge vectors.
- `grid-vectors-2.json`: exact ±180 membership, both seam-edge cells, southern
  hemisphere and near ±85° vectors.

For every vector, `cellIdFor(lat, lng)` must equal `cellId` exactly and
`cellBoundsFor(cellId)` must equal `bounds` as binary64 values. A change to a
constant, the table, the band size, the normalization rule or the formulas
requires a new grid version and new vector files.
