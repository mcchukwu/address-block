# address-block spec

Frozen cell grid and address spec. This directory is the Go module
`github.com/mcchukwu/address-block/spec`; the npm and Dart packages mirror the
same `grid-2` and `cell-address-2` data.

```go
import (
	"fmt"
	spec "github.com/mcchukwu/address-block/spec"
)

cell, _ := spec.CellIDFor(9.05785, 7.49508)
address, _ := spec.EncodeCellAddress(cell)
fmt.Println(address.Words, address.Base32)
```

Run `go test ./...` in this directory to check every shared vector.

## Release pins

`spec/pins.json` pins the grid-2 and cell-address-2 files that a release ships.
`npm run release:dry` fails when a pinned file changes or the package versions
drift.

## Freezing the word list

`spec/word-lists.json` records every published word list version and its
SHA-256. `npm run words:freeze` fails when the canonical list changes without a
new registry entry, or when the TypeScript, Go and Dart constants disagree with
the registry.
