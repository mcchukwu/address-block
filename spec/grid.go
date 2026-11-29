package spec

import (
	"math"
	"regexp"
	"strconv"
)

// Point is a latitude and longitude in degrees.
type Point struct {
	Lat float64
	Lng float64
}

// Bounds is a cell rectangle in degrees.
type Bounds struct {
	South float64
	West  float64
	North float64
	East  float64
}

var cellIDPattern = regexp.MustCompile(`^(-?\d+):(-?\d+)$`)

func parseCellID(value string) (int64, int64, error) {
	match := cellIDPattern.FindStringSubmatch(value)
	if match == nil {
		return 0, 0, fail("invalid-cell-id", "Cell id must be row:column")
	}
	row, rowErr := strconv.ParseInt(match[1], 10, 64)
	column, columnErr := strconv.ParseInt(match[2], 10, 64)
	if rowErr != nil || columnErr != nil ||
		strconv.FormatInt(row, 10) != match[1] ||
		strconv.FormatInt(column, 10) != match[2] {
		return 0, 0, fail("invalid-cell-id", "Cell id must be canonical row:column")
	}
	return row, column, nil
}

func formatCellID(row, column int64) string {
	return strconv.FormatInt(row, 10) + ":" + strconv.FormatInt(column, 10)
}

func northIndexForBand(index int64) (int64, error) {
	north := index
	if index < 0 {
		north = -index - 1
	}
	if north < 0 || north >= int64(len(bandStarts)) {
		return 0, fail("row-out-of-range", "Latitude is outside the band table")
	}
	return north, nil
}

func bandIndexForRow(row int64) (int64, error) {
	if row < GridMinRow || row > GridMaxRow {
		return 0, fail("row-out-of-range", "Row is outside the grid")
	}
	offset := row
	if row < 0 {
		offset = -row - 1
	}
	low, high := int64(0), int64(len(bandStarts)-1)
	for low < high {
		middle := (low + high + 1) / 2
		if bandStarts[middle] <= offset {
			low = middle
		} else {
			high = middle - 1
		}
	}
	end := northRowLimit
	if low+1 < int64(len(bandStarts)) {
		end = bandStarts[low+1]
	}
	if offset < bandStarts[low] || offset >= end {
		return 0, fail("row-out-of-range", "Row is outside the band table")
	}
	if row >= 0 {
		return low, nil
	}
	return -low - 1, nil
}

// ColumnsForRow returns the exact column count of the band containing row.
func ColumnsForRow(row int64) (int64, error) {
	index, err := bandIndexForRow(row)
	if err != nil {
		return 0, err
	}
	north, err := northIndexForBand(index)
	if err != nil {
		return 0, err
	}
	return bandColumns[north], nil
}

// ColumnRangeForRow returns the reachable column interval at row.
func ColumnRangeForRow(row int64) (int64, int64, error) {
	columns, err := ColumnsForRow(row)
	if err != nil {
		return 0, 0, err
	}
	return -columns / 2, columns/2 - 1, nil
}

func assertCell(row, column int64) error {
	if row < GridMinRow || row > GridMaxRow {
		return fail("row-out-of-range", "Row is outside the grid")
	}
	low, high, err := ColumnRangeForRow(row)
	if err != nil {
		return err
	}
	if column < low || column > high {
		return fail("column-out-of-range", "Column is outside the row")
	}
	return nil
}

// CellIDFor maps a supported point to its global row:column cell id.
func CellIDFor(lat, lng float64) (string, error) {
	if math.IsNaN(lat) || math.IsNaN(lng) || math.IsInf(lat, 0) ||
		math.IsInf(lng, 0) || lat < GridMinLatitude || lat > GridMaxLatitude ||
		lng < -180 || lng > 180 {
		return "", fail("invalid-cell-id", "Coordinates are outside the grid domain")
	}
	row := int64(math.Floor(lat / GridRowDegrees))
	columns, err := ColumnsForRow(row)
	if err != nil {
		return "", err
	}
	normal := lng
	if normal == 180 {
		normal = -180
	}
	column := int64(math.Floor((normal * float64(columns)) / 360.0))
	low := -columns / 2
	high := columns/2 - 1
	if column < low {
		column = low
	}
	if column > high {
		column = high
	}
	return formatCellID(row, column), nil
}

// CellBoundsFor reconstructs the exact geographic rectangle of a cell id.
func CellBoundsFor(cellID string) (Bounds, error) {
	row, column, err := parseCellID(cellID)
	if err != nil {
		return Bounds{}, err
	}
	columns, err := ColumnsForRow(row)
	if err != nil {
		return Bounds{}, err
	}
	south := float64(row) * GridRowDegrees
	return Bounds{
		South: south,
		West:  float64(column) * 360.0 / float64(columns),
		North: south + GridRowDegrees,
		East:  float64(column+1) * 360.0 / float64(columns),
	}, nil
}

// CellCenterFor returns the centre point of a cell.
func CellCenterFor(cellID string) (Point, error) {
	bounds, err := CellBoundsFor(cellID)
	if err != nil {
		return Point{}, err
	}
	return Point{
		Lat: bounds.South + GridRowDegrees/2,
		Lng: bounds.West + (bounds.East-bounds.West)/2,
	}, nil
}
