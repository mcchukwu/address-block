package spec

const (
	districtRowBits = 12
	blockBits       = 6
	canonicalBits   = 48
	cellVersionBit  = uint64(1) << 11
	maxCanonical    = (uint64(1) << canonicalBits) - 1
)

// Address is every representation of one cell address.
type Address struct {
	CellID    string
	Canonical uint64
	Words     [4]string
	Base32    string
}

type cellParts struct {
	districtRow int64
	districtCol int64
	blockRow    int64
	blockCol    int64
	cellRow     int64
	cellCol     int64
}

func partsForCell(cellID string) (cellParts, error) {
	row, column, err := parseCellID(cellID)
	if err != nil {
		return cellParts{}, err
	}
	if err := assertCell(row, column); err != nil {
		return cellParts{}, err
	}
	rowIndex := row - GridMinRow
	columnIndex := column - GridMinColumn
	districtRow := rowIndex / districtRows
	districtCol := columnIndex / districtCols
	if districtRow >= DistrictRowCount || districtCol >= DistrictColCount {
		return cellParts{}, fail("district-out-of-range", "Cell is outside the district grid")
	}
	localRow := rowIndex - districtRow*districtRows
	localCol := columnIndex - districtCol*districtCols
	blockRow := localRow / blockRows
	blockCol := localCol / blockCols
	return cellParts{
		districtRow: districtRow,
		districtCol: districtCol,
		blockRow:    blockRow,
		blockCol:    blockCol,
		cellRow:     localRow - blockRow*blockRows,
		cellCol:     localCol - blockCol*blockCols,
	}, nil
}

// CanonicalForCell packs a cell id into its 48 bit canonical value.
func CanonicalForCell(cellID string) (uint64, error) {
	parts, err := partsForCell(cellID)
	if err != nil {
		return 0, err
	}
	districtIndex := interleave(
		uint64(parts.districtRow), uint64(parts.districtCol), districtRowBits,
	)
	blockIndex := interleave(
		uint64(parts.blockRow), uint64(parts.blockCol), blockBits,
	)
	cellIndex := packCell(uint64(parts.cellRow), uint64(parts.cellCol))
	return (districtIndex << 24) | (blockIndex << 12) | cellIndex | cellVersionBit, nil
}

// CellForCanonical validates a canonical value and returns its cell id.
func CellForCanonical(canonical uint64) (string, error) {
	if canonical > maxCanonical {
		return "", fail("invalid-base32-canonical", "Canonical value is outside 48 bits")
	}
	if (canonical>>11)&1 != 1 {
		return "", fail("unsupported-version", "Unsupported cell address version")
	}
	cellIndex := canonical & 0x7ff
	blockIndex := (canonical >> 12) & 0xfff
	districtIndex := (canonical >> 24) & 0xffffff
	districtRow, districtCol := deinterleave(districtIndex, districtRowBits)
	blockRow, blockCol := deinterleave(blockIndex, blockBits)
	cellRow, cellCol := unpackCell(cellIndex)
	if districtRow >= uint64(DistrictRowCount) || districtCol >= uint64(DistrictColCount) {
		return "", fail("district-out-of-range", "District is outside the grid")
	}
	row := GridMinRow + int64(districtRow)*districtRows +
		int64(blockRow)*blockRows + int64(cellRow)
	column := GridMinColumn + int64(districtCol)*districtCols +
		int64(blockCol)*blockCols + int64(cellCol)
	if err := assertCell(row, column); err != nil {
		return "", err
	}
	return formatCellID(row, column), nil
}

func interleave(row, column uint64, bits int) uint64 {
	var value uint64
	for bit := 0; bit < bits; bit++ {
		value |= ((row >> bit) & 1) << (2 * bit)
		value |= ((column >> bit) & 1) << (2*bit + 1)
	}
	return value
}

func deinterleave(value uint64, bits int) (uint64, uint64) {
	var row, column uint64
	for bit := 0; bit < bits; bit++ {
		row |= ((value >> (2 * bit)) & 1) << bit
		column |= ((value >> (2*bit + 1)) & 1) << bit
	}
	return row, column
}

func packCell(row, column uint64) uint64 {
	var value uint64
	for bit := 0; bit < 5; bit++ {
		value |= ((row >> bit) & 1) << (2 * bit)
		value |= ((column >> bit) & 1) << (2*bit + 1)
	}
	value |= ((column >> 5) & 1) << 10
	return value
}

func unpackCell(value uint64) (uint64, uint64) {
	var row, column uint64
	for bit := 0; bit < 5; bit++ {
		row |= ((value >> (2 * bit)) & 1) << bit
		column |= ((value >> (2*bit + 1)) & 1) << bit
	}
	column |= ((value >> 10) & 1) << 5
	return row, column
}
