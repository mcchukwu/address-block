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
