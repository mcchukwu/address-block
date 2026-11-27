// Independent Go verifier for grid-2 and cell-address-2.
//
// It is not shipped with the web app. Run from the repository root:
//
//	go run spec/verify-2.go -grid spec/bands-2.json \
//	  -grid-vectors spec/grid-vectors-3.json,spec/grid-vectors-4.json \
//	  -vectors spec/vectors-2.json -words spec/words-3.txt
package main

import (
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"flag"
	"fmt"
	"math"
	"os"
	"reflect"
	"regexp"
	"strconv"
	"strings"
	"unicode"
)

const (
	gridVersion     = "grid-2"
	addressVersion  = "cell-address-2"
	wordListVersion = "words-3"
	gridTableSHA    = "747b27e952656d4e631f20a1d5421303c48da2aa94b8bc3533390042ab7bf1c9"
	wordListSHA     = "9267b6a72917716ad8636424203045f29fedc5a9e7e5be898bdfa9ebdb0e5380"

	gridRowDegrees = 0.00002713115198871344
	gridMinLat     = -89.98
	gridMaxLat     = 89.98
	districtRows   = int64(2048)
	districtCols   = int64(4096)
	blockRows      = int64(32)
	blockCols      = int64(64)
	cellVersionBit = uint64(1) << 11

	crockford     = "0123456789ABCDEFGHJKMNPQRSTVWXYZ"
	checkAlphabet = crockford + "*~$=U"
)

var failures int

type addrError string

func (e addrError) Error() string { return string(e) }

func fail(code string) error { return addrError(code) }

type bandFile struct {
	GridVersion string    `json:"gridVersion"`
	RowDegrees  float64   `json:"rowDegrees"`
	StartRows   []int64   `json:"startRows"`
	Columns     []int64   `json:"columns"`
}

type gridVector struct {
	Label  string  `json:"label"`
	Lat    float64 `json:"lat"`
	Lng    float64 `json:"lng"`
	CellID string  `json:"cellId"`
	Bounds struct {
		South float64 `json:"south"`
		West  float64 `json:"west"`
		North float64 `json:"north"`
		East  float64 `json:"east"`
	} `json:"bounds"`
}

type gridFile struct {
	GridVersion    string       `json:"gridVersion"`
	CellIDFormat   string       `json:"cellIdFormat"`
	CellSizeMetres float64      `json:"cellSizeMetres"`
	RowDegrees     float64      `json:"rowDegrees"`
	BandCount      int64        `json:"bandCount"`
	Vectors        []gridVector `json:"vectors"`
}

type vector struct {
	Label        string   `json:"label"`
	CellID       string   `json:"cellId"`
	CanonicalHex string   `json:"canonicalHex"`
	Base32       string   `json:"base32"`
	Words        []string `json:"words"`
	Bounds       struct {
		South float64 `json:"south"`
		West  float64 `json:"west"`
		North float64 `json:"north"`
		East  float64 `json:"east"`
	} `json:"bounds"`
}

type invalidVector struct {
	Kind  string `json:"kind"`
	Value string `json:"value"`
	Code  string `json:"code"`
}

type normalisationCase struct {
	Kind   string `json:"kind"`
	Value  string `json:"value"`
	CellID string `json:"cellId"`
}

type vectorFile struct {
	AddressVersion  string              `json:"addressVersion"`
	GridVersion     string              `json:"gridVersion"`
	WordListVersion string              `json:"wordListVersion"`
	WordListSha256  string              `json:"wordListSha256"`
	Vectors         []vector            `json:"vectors"`
	Normalisation   []normalisationCase `json:"normalisation"`
	Invalid         []invalidVector     `json:"invalid"`
}

var bandStarts []int64
var bandColumns []int64
var bandCount int64
var northRowLimit int64

var minRow int64
var maxRow int64
var minCol int64
var maxCol int64
var districtRowCount int64
var districtColCount int64

var words []string
var wordIndex map[string]uint64

var cellIDPattern = regexp.MustCompile(`^(-?\d+):(-?\d+)$`)

func floorDiv(a, b int64) int64 {
	q := a / b
	if a%b != 0 && (a < 0) != (b < 0) {
		q--
	}
	return q
}

func loadBands(path string) error {
	raw, err := os.ReadFile(path)
	if err != nil {
		return err
	}
	sum := sha256.Sum256(raw)
	if hex.EncodeToString(sum[:]) != gridTableSHA {
		return fmt.Errorf("grid table hash mismatch")
	}
	var file bandFile
	if err := json.Unmarshal(raw, &file); err != nil {
		return err
	}
	if file.GridVersion != gridVersion || file.RowDegrees != gridRowDegrees {
		return fmt.Errorf("unexpected grid metadata")
	}
	if len(file.StartRows) == 0 || len(file.StartRows) != len(file.Columns) {
		return fmt.Errorf("invalid band table shape")
	}
	for i := range file.StartRows {
		if file.Columns[i] <= 0 || file.Columns[i]%2 != 0 {
			return fmt.Errorf("invalid column count at band %d", i)
		}
		if i > 0 && file.StartRows[i-1] >= file.StartRows[i] {
			return fmt.Errorf("band starts are not ascending")
		}
	}
	bandStarts = file.StartRows
	bandColumns = file.Columns
	bandCount = int64(len(bandStarts))
	northRowLimit = maxRow + 1
	if bandStarts[0] != 0 || bandStarts[bandCount-1] > maxRow {
		return fmt.Errorf("band table does not cover the domain")
	}
	return nil
}

func northIndexForBand(index int64) (int64, error) {
	north := index
	if index < 0 {
		north = -index - 1
	}
	if north < 0 || north >= bandCount {
		return 0, fail("row-out-of-range")
	}
	return north, nil
}

func bandColumnsForIndex(index int64) (int64, error) {
	north, err := northIndexForBand(index)
	if err != nil {
		return 0, err
	}
	return bandColumns[north], nil
}

func bandStartRow(index int64) (int64, error) {
	north, err := northIndexForBand(index)
	if err != nil {
		return 0, err
	}
	if index >= 0 {
		return bandStarts[north], nil
	}
	limit := northRowLimit
	if north+1 < bandCount {
		limit = bandStarts[north+1]
	}
	return -limit, nil
}

func bandEndRow(index int64) (int64, error) {
	north, err := northIndexForBand(index)
	if err != nil {
		return 0, err
	}
	limit := northRowLimit
	if north+1 < bandCount {
		limit = bandStarts[north+1]
	}
	if index >= 0 {
		return limit, nil
	}
	return -bandStarts[north], nil
}

func bandIndexForRow(row int64) (int64, error) {
	if row < minRow || row > maxRow {
		return 0, fail("row-out-of-range")
	}
	offset := row
	if row < 0 {
		offset = -row - 1
	}
	low, high := int64(0), bandCount-1
	for low < high {
		middle := (low + high + 1) / 2
		if bandStarts[middle] <= offset {
			low = middle
		} else {
			high = middle - 1
		}
	}
	end := northRowLimit
	if low+1 < bandCount {
		end = bandStarts[low+1]
	}
	if offset < bandStarts[low] || offset >= end {
		return 0, fail("row-out-of-range")
	}
	if row >= 0 {
		return low, nil
	}
	return -low - 1, nil
}

func columnsForRow(row int64) (int64, error) {
	index, err := bandIndexForRow(row)
	if err != nil {
		return 0, err
	}
	return bandColumnsForIndex(index)
}

func columnRange(row int64) (int64, int64, error) {
	columns, err := columnsForRow(row)
	if err != nil {
		return 0, 0, err
	}
	return -columns / 2, columns/2 - 1, nil
}

func cellIDFor(lat, lng float64) (int64, int64, error) {
	if math.IsNaN(lat) || math.IsNaN(lng) || math.IsInf(lat, 0) || math.IsInf(lng, 0) {
		return 0, 0, fail("invalid-cell-id")
	}
	if lat < gridMinLat || lat > gridMaxLat || lng < -180 || lng > 180 {
		return 0, 0, fail("invalid-cell-id")
	}
	row := int64(math.Floor(lat / gridRowDegrees))
	columns, err := columnsForRow(row)
	if err != nil {
		return 0, 0, err
	}
	norm := lng
	if norm == 180 {
		norm = -180
	}
	column := int64(math.Floor((norm * float64(columns)) / 360.0))
	low := -columns / 2
	high := columns/2 - 1
	if column < low {
		column = low
	}
	if column > high {
		column = high
	}
	return row, column, nil
}

func cellBounds(row, column int64) (float64, float64, float64, float64, error) {
	columns, err := columnsForRow(row)
	if err != nil {
		return 0, 0, 0, 0, err
	}
	south := float64(row) * gridRowDegrees
	west := float64(column) * 360.0 / float64(columns)
	north := south + gridRowDegrees
	east := float64(column+1) * 360.0 / float64(columns)
	return south, west, north, east, nil
}

func parseCellID(value string) (int64, int64, error) {
	match := cellIDPattern.FindStringSubmatch(value)
	if match == nil {
		return 0, 0, fail("invalid-cell-id")
	}
	row, rowErr := strconv.ParseInt(match[1], 10, 64)
	column, columnErr := strconv.ParseInt(match[2], 10, 64)
	if rowErr != nil || columnErr != nil ||
		strconv.FormatInt(row, 10) != match[1] ||
		strconv.FormatInt(column, 10) != match[2] {
		return 0, 0, fail("invalid-cell-id")
	}
	return row, column, nil
}

func assertCell(row, column int64) error {
	if row < minRow || row > maxRow {
		return fail("row-out-of-range")
	}
	low, high, err := columnRange(row)
	if err != nil {
		return err
	}
	if column < low || column > high {
		return fail("column-out-of-range")
	}
	return nil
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
	}
	for bit := 0; bit < 5; bit++ {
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

type parts struct {
	row, column                          int64
	districtRow, districtCol             int64
	blockRow, blockCol                   int64
	cellRow, cellCol                     int64
	districtIndex, blockIndex, cellIndex uint64
}

func partsForCell(cellID string) (parts, error) {
	row, column, err := parseCellID(cellID)
	if err != nil {
		return parts{}, err
	}
	if err := assertCell(row, column); err != nil {
		return parts{}, err
	}

	rowIndex := row - minRow
	columnIndex := column - minCol
	districtRow := rowIndex / districtRows
	districtCol := columnIndex / districtCols
	if districtRow >= districtRowCount || districtCol >= districtColCount {
		return parts{}, fail("district-out-of-range")
	}

	localRow := rowIndex - districtRow*districtRows
	localCol := columnIndex - districtCol*districtCols
	blockRow := localRow / blockRows
	blockCol := localCol / blockCols
	cellRow := localRow - blockRow*blockRows
	cellCol := localCol - blockCol*blockCols

	return parts{
		row:           row,
		column:        column,
		districtRow:   districtRow,
		districtCol:   districtCol,
		blockRow:      blockRow,
		blockCol:      blockCol,
		cellRow:       cellRow,
		cellCol:       cellCol,
		districtIndex: interleave(uint64(districtRow), uint64(districtCol), 12),
		blockIndex:    interleave(uint64(blockRow), uint64(blockCol), 6),
		cellIndex:     packCell(uint64(cellRow), uint64(cellCol)),
	}, nil
}

func canonicalForCell(cellID string) (uint64, error) {
	p, err := partsForCell(cellID)
	if err != nil {
		return 0, err
	}
	return (p.districtIndex << 24) | (p.blockIndex << 12) | p.cellIndex | cellVersionBit, nil
}

func cellForCanonical(canonical uint64) (string, error) {
	if canonical > (1<<48)-1 {
		return "", fail("invalid-base32-canonical")
	}
	if (canonical>>11)&1 != 1 {
		return "", fail("unsupported-version")
	}
	cellIndex := canonical & 0x7ff
	blockIndex := (canonical >> 12) & 0xfff
	districtIndex := (canonical >> 24) & 0xffffff

	districtRow, districtCol := deinterleave(districtIndex, 12)
	blockRow, blockCol := deinterleave(blockIndex, 6)
	cellRow, cellCol := unpackCell(cellIndex)

	if districtRow >= uint64(districtRowCount) ||
		districtCol >= uint64(districtColCount) {
		return "", fail("district-out-of-range")
	}
	row := minRow + int64(districtRow)*districtRows +
		int64(blockRow)*blockRows + int64(cellRow)
	column := minCol + int64(districtCol)*districtCols +
		int64(blockCol)*blockCols + int64(cellCol)
	if err := assertCell(row, column); err != nil {
		return "", err
	}
	return fmt.Sprintf("%d:%d", row, column), nil
}

func wordsForCanonical(canonical uint64) ([]string, error) {
	if canonical > (1<<48)-1 {
		return nil, fail("invalid-base32-canonical")
	}
	indices := []uint64{
		(canonical >> 36) & 0xfff,
		(canonical >> 24) & 0xfff,
		(canonical >> 12) & 0xfff,
		canonical & 0xfff,
	}
	result := make([]string, 4)
	for i, index := range indices {
		if index >= uint64(len(words)) {
			return nil, fail("unknown-word")
		}
		result[i] = words[index]
	}
	return result, nil
}

func canonicalFromWords(value string) (uint64, error) {
	fields := strings.FieldsFunc(strings.ToLower(value), func(r rune) bool {
		return unicode.IsSpace(r) || r == '-'
	})
	if len(fields) != 4 {
		return 0, fail("invalid-word-count")
	}
	var result uint64
	for i, word := range fields {
		index, ok := wordIndex[word]
		if !ok {
			return 0, fail("unknown-word")
		}
		result |= index << uint(36-12*i)
	}
	return result, nil
}

func decodeWords(value string) (string, error) {
	canonical, err := canonicalFromWords(value)
	if err != nil {
		return "", err
	}
	return cellForCanonical(canonical)
}

func checkCharacter(data string) (byte, error) {
	sum := 0
	for i := 0; i < len(data); i++ {
		index := strings.IndexByte(crockford, data[i])
		if index < 0 {
			return 0, fail("invalid-base32-symbol")
		}
		sum += (i + 1) * index
	}
	return checkAlphabet[sum%37], nil
}

func base32ForCanonical(canonical uint64) (string, error) {
	if canonical > (1<<48)-1 {
		return "", fail("invalid-base32-canonical")
	}
	var data strings.Builder
	for i := 9; i >= 0; i-- {
		symbol := (canonical >> uint(5*i)) & 31
		data.WriteByte(crockford[symbol])
	}
	check, err := checkCharacter(data.String())
	if err != nil {
		return "", err
	}
	return data.String() + string(check), nil
}

func normaliseBase32(value string) string {
	value = strings.Map(func(r rune) rune {
		if unicode.IsSpace(r) {
			return -1
		}
		return r
	}, strings.ToUpper(value))
	value = strings.ReplaceAll(value, "-", "")
	value = strings.ReplaceAll(value, "I", "1")
	value = strings.ReplaceAll(value, "L", "1")
	value = strings.ReplaceAll(value, "O", "0")
	return value
}

func canonicalFromBase32(value string) (uint64, error) {
	text := normaliseBase32(value)
	if len(text) != 11 {
		return 0, fail("invalid-base32-length")
	}
	data := text[:10]
	for i := 0; i < len(data); i++ {
		if strings.IndexByte(crockford, data[i]) < 0 {
			return 0, fail("invalid-base32-symbol")
		}
	}
	if strings.IndexByte(crockford, data[0]) > 7 {
		return 0, fail("invalid-base32-canonical")
	}
	var canonical uint64
	for i := 0; i < len(data); i++ {
		canonical = (canonical << 5) | uint64(strings.IndexByte(crockford, data[i]))
	}
	expected, err := checkCharacter(data)
	if err != nil {
		return 0, err
	}
	if text[10] != expected {
		return 0, fail("invalid-check-character")
	}
	if canonical > (1<<48)-1 {
		return 0, fail("invalid-base32-canonical")
	}
	return canonical, nil
}

func decodeBase32(value string) (string, error) {
	canonical, err := canonicalFromBase32(value)
	if err != nil {
		return "", err
	}
	return cellForCanonical(canonical)
}

func codeOf(err error) string {
	var addressError addrError
	if errors.As(err, &addressError) {
		return string(addressError)
	}
	return ""
}

func loadWords(path string) error {
	raw, err := os.ReadFile(path)
	if err != nil {
		return err
	}
	if len(raw) == 0 || raw[len(raw)-1] != '\n' {
		return fmt.Errorf("word list must end with one newline")
	}
	body := string(raw[:len(raw)-1])
	words = strings.Split(body, "\n")
	if len(words) != 4096 {
		return fmt.Errorf("expected 4096 words, found %d", len(words))
	}
	wordIndex = make(map[string]uint64, len(words))
	for i, word := range words {
		if _, exists := wordIndex[word]; exists {
			return fmt.Errorf("duplicate word %q", word)
		}
		wordIndex[word] = uint64(i)
	}
	sum := sha256.Sum256([]byte(strings.Join(words, "\n") + "\n"))
	if hex.EncodeToString(sum[:]) != wordListSHA {
		return fmt.Errorf("word list hash mismatch")
	}
	return nil
}

func checkGridFile(path string) int {
	raw, err := os.ReadFile(path)
	if err != nil {
		fmt.Fprintf(os.Stderr, "read grid vectors %s: %v\n", path, err)
		failures++
		return 0
	}
	var file gridFile
	if err := json.Unmarshal(raw, &file); err != nil {
		fmt.Fprintf(os.Stderr, "parse grid vectors %s: %v\n", path, err)
		failures++
		return 0
	}
	if file.GridVersion != gridVersion ||
		file.CellIDFormat != "row:column" ||
		file.CellSizeMetres != 3 ||
		file.RowDegrees != gridRowDegrees ||
		file.BandCount != bandCount*2 {
		fmt.Fprintf(os.Stderr, "%s: unexpected metadata\n", path)
		failures++
	}
	for _, item := range file.Vectors {
		row, column, err := cellIDFor(item.Lat, item.Lng)
		if err != nil {
			fmt.Fprintf(os.Stderr, "%s: id got %d:%d (%v), want %s\n",
				item.Label, row, column, err, item.CellID)
			failures++
			continue
		}
		gotID := fmt.Sprintf("%d:%d", row, column)
		if gotID != item.CellID {
			fmt.Fprintf(os.Stderr, "%s: id got %s, want %s\n",
				item.Label, gotID, item.CellID)
			failures++
		}
		parsedRow, parsedColumn, err := parseCellID(item.CellID)
		if err != nil {
			fmt.Fprintf(os.Stderr, "%s: bad cell id: %v\n", item.Label, err)
			failures++
			continue
		}
		south, west, north, east, err := cellBounds(parsedRow, parsedColumn)
		if err != nil {
			fmt.Fprintf(os.Stderr, "%s: bounds: %v\n", item.Label, err)
			failures++
			continue
		}
		if south != item.Bounds.South || west != item.Bounds.West ||
			north != item.Bounds.North || east != item.Bounds.East {
			fmt.Fprintf(os.Stderr,
				"%s: bounds got {%v %v %v %v}, want {%v %v %v %v}\n",
				item.Label, south, west, north, east,
				item.Bounds.South, item.Bounds.West,
				item.Bounds.North, item.Bounds.East)
			failures++
		}
	}
	return len(file.Vectors)
}

func main() {
	gridPath := flag.String("grid", "spec/bands-2.json", "path to bands-2.json")
	gridVectorsPath := flag.String(
		"grid-vectors",
		"spec/grid-vectors-3.json,spec/grid-vectors-4.json",
		"comma separated grid vector files",
	)
	vectorsPath := flag.String("vectors", "spec/vectors-2.json", "path to vectors-2.json")
	wordsPath := flag.String("words", "spec/words-3.txt", "path to words-3.txt")
	flag.Parse()

	minRow = int64(math.Floor(gridMinLat / gridRowDegrees))
	maxRow = int64(math.Floor(gridMaxLat / gridRowDegrees))

	if err := loadWords(*wordsPath); err != nil {
		fmt.Fprintf(os.Stderr, "load words: %v\n", err)
		os.Exit(1)
	}
	if err := loadBands(*gridPath); err != nil {
		fmt.Fprintf(os.Stderr, "load bands: %v\n", err)
		os.Exit(1)
	}

	minCol = -bandColumns[0] / 2
	maxCol = bandColumns[0]/2 - 1
	districtRowCount = int64(math.Ceil(float64(maxRow-minRow+1) / float64(districtRows)))
	districtColCount = int64(math.Ceil(float64(maxCol-minCol+1) / float64(districtCols)))

	gridVectorCount := 0
	for _, path := range strings.Split(*gridVectorsPath, ",") {
		gridVectorCount += checkGridFile(path)
	}

	vectorsRaw, err := os.ReadFile(*vectorsPath)
	if err != nil {
		fmt.Fprintf(os.Stderr, "read vectors: %v\n", err)
		os.Exit(1)
	}
	var file vectorFile
	if err := json.Unmarshal(vectorsRaw, &file); err != nil {
		fmt.Fprintf(os.Stderr, "parse vectors: %v\n", err)
		os.Exit(1)
	}
	if file.AddressVersion != addressVersion ||
		file.GridVersion != gridVersion ||
		file.WordListVersion != wordListVersion ||
		file.WordListSha256 != wordListSHA {
		fmt.Fprintln(os.Stderr, "unexpected address version metadata")
		os.Exit(1)
	}

	for _, item := range file.Vectors {
		want, err := strconv.ParseUint(strings.TrimPrefix(item.CanonicalHex, "0x"), 16, 64)
		if err != nil {
			fmt.Fprintf(os.Stderr, "%s: bad canonical hex: %v\n", item.Label, err)
			failures++
			continue
		}
		gotCanonical, err := canonicalForCell(item.CellID)
		if err != nil || gotCanonical != want {
			fmt.Fprintf(os.Stderr, "%s: canonical got %x (%v), want %x\n",
				item.Label, gotCanonical, err, want)
			failures++
		}
		gotBase32, err := base32ForCanonical(want)
		if err != nil || gotBase32 != item.Base32 {
			fmt.Fprintf(os.Stderr, "%s: base32 got %q (%v), want %q\n",
				item.Label, gotBase32, err, item.Base32)
			failures++
		}
		gotWords, err := wordsForCanonical(want)
		if err != nil || !reflect.DeepEqual(gotWords, item.Words) {
			fmt.Fprintf(os.Stderr, "%s: words got %v (%v), want %v\n",
				item.Label, gotWords, err, item.Words)
			failures++
		}
		decodedWords, err := decodeWords(strings.Join(item.Words, " "))
		if err != nil || decodedWords != item.CellID {
			fmt.Fprintf(os.Stderr, "%s: word decode got %q (%v), want %q\n",
				item.Label, decodedWords, err, item.CellID)
			failures++
		}
		decodedBase32, err := decodeBase32(item.Base32)
		if err != nil || decodedBase32 != item.CellID {
			fmt.Fprintf(os.Stderr, "%s: base32 decode got %q (%v), want %q\n",
				item.Label, decodedBase32, err, item.CellID)
			failures++
		}
		row, column, err := parseCellID(item.CellID)
		if err != nil {
			failures++
			continue
		}
		south, west, north, east, err := cellBounds(row, column)
		if err == nil && (south != item.Bounds.South || west != item.Bounds.West ||
			north != item.Bounds.North || east != item.Bounds.East) {
			fmt.Fprintf(os.Stderr, "%s: bounds disagree\n", item.Label)
			failures++
		}
	}

	for _, item := range file.Normalisation {
		var got string
		var err error
		switch item.Kind {
		case "words":
			got, err = decodeWords(item.Value)
		case "base32":
			got, err = decodeBase32(item.Value)
		default:
			err = fmt.Errorf("unknown normalisation kind %q", item.Kind)
		}
		if err != nil || got != item.CellID {
			fmt.Fprintf(os.Stderr, "normalisation %s %q: got %q (%v), want %q\n",
				item.Kind, item.Value, got, err, item.CellID)
			failures++
		}
	}

	for _, item := range file.Invalid {
		var err error
		switch item.Kind {
		case "words":
			_, err = decodeWords(item.Value)
		case "base32":
			_, err = decodeBase32(item.Value)
		case "cell":
			_, err = canonicalForCell(item.Value)
		default:
			err = fmt.Errorf("unknown invalid kind %q", item.Kind)
		}
		if got := codeOf(err); got != item.Code {
			fmt.Fprintf(os.Stderr, "invalid %s %q: got code %q (%v), want %q\n",
				item.Kind, item.Value, got, err, item.Code)
			failures++
		}
	}

	if failures > 0 {
		fmt.Fprintf(os.Stderr, "FAIL: %d checks failed\n", failures)
		os.Exit(1)
	}
	fmt.Printf("OK: %d grid vectors, %d address vectors, %d normalisation cases, %d invalid vectors, words %s\n",
		gridVectorCount, len(file.Vectors), len(file.Normalisation), len(file.Invalid), file.WordListSha256)
}
