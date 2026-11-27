// Independent Go verifier for cell-address-1.
//
// It is not shipped with the web app. Its job is to prove that the frozen
// vectors can be implemented from the specification without TypeScript or
// JavaScript semantics. Run from the repository root:
//
//	go run spec/verify.go -grid spec/bands-1.json \
//	  -vectors spec/vectors-1.json -words spec/words-3.txt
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
	gridRowDegrees = 0.00002713115198871344
	gridBandRows   = int64(1024)
	gridMinLat     = -89.98
	gridMaxLat     = 89.98
	districtRows   = int64(2048)
	districtCols   = int64(4096)
	blockRows      = int64(32)
	blockCols      = int64(64)

	crockford     = "0123456789ABCDEFGHJKMNPQRSTVWXYZ"
	checkAlphabet = crockford + "*~$=U"
)

type addrError string

func (e addrError) Error() string { return string(e) }

func fail(code string) error { return addrError(code) }

type vector struct {
	Label        string   `json:"label"`
	CellID       string   `json:"cellId"`
	CanonicalHex string   `json:"canonicalHex"`
	Base32       string   `json:"base32"`
	Words        []string `json:"words"`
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

type parts struct {
	row, column                          int64
	districtRow, districtCol             int64
	blockRow, blockCol                   int64
	cellRow, cellCol                     int64
	districtIndex, blockIndex, cellIndex uint64
}

var cellIDPattern = regexp.MustCompile(`^(-?\d+):(-?\d+)$`)

var bandSteps []float64
var words []string
var wordIndex map[string]uint64

var minRow int64
var maxRow int64
var minCol int64
var maxCol int64
var districtRowCount int64
var districtColCount int64

func floorDiv(a, b int64) int64 {
	q := a / b
	if a%b != 0 && (a < 0) != (b < 0) {
		q--
	}
	return q
}

func columnRange(row int64) (int64, int64, error) {
	band := floorDiv(row, gridBandRows)
	index := band
	if band < 0 {
		index = -band - 1
	}
	if index < 0 || index >= int64(len(bandSteps)) {
		return 0, 0, fail("row-out-of-range")
	}
	step := bandSteps[index]
	if step <= 0 || math.IsNaN(step) || math.IsInf(step, 0) {
		return 0, 0, fail("row-out-of-range")
	}
	return int64(math.Floor(-180.0 / step)), int64(math.Floor(180.0 / step)), nil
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
	return (p.districtIndex << 24) | (p.blockIndex << 12) | p.cellIndex, nil
}

func cellForCanonical(canonical uint64) (string, error) {
	if canonical > (1<<48)-1 {
		return "", fail("invalid-base32-canonical")
	}
	if (canonical>>11)&1 != 0 {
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
	return nil
}

func main() {
	gridPath := flag.String("grid", "spec/bands-1.json", "path to bands-1.json")
	vectorsPath := flag.String("vectors", "spec/vectors-1.json", "path to vectors-1.json")
	wordsPath := flag.String("words", "spec/words-3.txt", "path to words-3.txt")
	flag.Parse()

	gridRaw, err := os.ReadFile(*gridPath)
	if err != nil {
		fmt.Fprintf(os.Stderr, "read grid: %v\n", err)
		os.Exit(1)
	}
	if err := json.Unmarshal(gridRaw, &bandSteps); err != nil {
		fmt.Fprintf(os.Stderr, "parse grid: %v\n", err)
		os.Exit(1)
	}
	if len(bandSteps) == 0 {
		fmt.Fprintln(os.Stderr, "grid table is empty")
		os.Exit(1)
	}

	minRow = int64(math.Floor(gridMinLat / gridRowDegrees))
	maxRow = int64(math.Floor(gridMaxLat / gridRowDegrees))
	minCol = int64(math.Floor(-180.0 / bandSteps[0]))
	maxCol = int64(math.Floor(180.0 / bandSteps[0]))
	districtRowCount = int64(math.Ceil(float64(maxRow-minRow+1) / float64(districtRows)))
	districtColCount = int64(math.Ceil(float64(maxCol-minCol+1) / float64(districtCols)))

	if err := loadWords(*wordsPath); err != nil {
		fmt.Fprintf(os.Stderr, "load words: %v\n", err)
		os.Exit(1)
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

	sum := sha256.Sum256([]byte(strings.Join(words, "\n") + "\n"))
	if hex.EncodeToString(sum[:]) != file.WordListSha256 {
		fmt.Fprintf(os.Stderr, "word list hash mismatch: got %s want %s\n",
			hex.EncodeToString(sum[:]), file.WordListSha256)
		os.Exit(1)
	}
	if file.AddressVersion != "cell-address-1" ||
		file.GridVersion != "grid-1" ||
		file.WordListVersion != "words-3" {
		fmt.Fprintln(os.Stderr, "unexpected version metadata")
		os.Exit(1)
	}

	failures := 0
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
	fmt.Printf("OK: %d vectors, %d normalisation cases, %d invalid vectors, words %s\n",
		len(file.Vectors), len(file.Normalisation), len(file.Invalid), file.WordListSha256)
}
