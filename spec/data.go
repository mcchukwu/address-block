package spec

import (
	"crypto/sha256"
	"embed"
	"encoding/hex"
	"encoding/json"
	"math"
	"strings"
)

//go:embed bands-2.json words-4.txt
var frozen embed.FS

const (
	// GridVersion names the frozen latitude band table.
	GridVersion = "grid-2"
	// GridCellMeters is the nominal north-south cell size.
	GridCellMeters = 3
	// GridRowDegrees is the exact latitude height of every row.
	GridRowDegrees = 0.00002713115198871344
	// GridMinLatitude is the southern edge of the grid.
	GridMinLatitude = -89.98
	// GridMaxLatitude is the northern edge of the grid.
	GridMaxLatitude = 89.98
	// GridTableSHA256 pins the band table bytes.
	GridTableSHA256 = "747b27e952656d4e631f20a1d5421303c48da2aa94b8bc3533390042ab7bf1c9"

	// AddressVersion names the frozen address bit layout.
	AddressVersion = "cell-address-2"
	// AddressGridVersion names the grid that addresses point into.
	AddressGridVersion = "grid-2"
	// WordListVersion names the frozen word list.
	WordListVersion = "words-4"
	// WordListSHA256 pins the word list bytes.
	WordListSHA256 = "e3da4fd6ff4498a0fdd48eb0bc0e0b588602d0e039dc9d71233e537ed5991ffa"

	districtRows = int64(2048)
	districtCols = int64(4096)
	blockRows    = int64(32)
	blockCols    = int64(64)
)

var (
	// GridMinRow is the southernmost row.
	GridMinRow int64
	// GridMaxRow is the northernmost row.
	GridMaxRow int64
	// GridMinColumn is the westernmost reachable column.
	GridMinColumn int64
	// GridMaxColumn is the easternmost reachable column.
	GridMaxColumn int64
	// GridBandCount counts northern and southern bands together.
	GridBandCount int64
	// DistrictRowCount is the number of row districts in the bit layout.
	DistrictRowCount int64
	// DistrictColCount is the number of column districts in the bit layout.
	DistrictColCount int64
)

var (
	bandStarts    []int64
	bandColumns   []int64
	northRowLimit int64
	words         []string
	wordIndex     map[string]uint64
)

func init() {
	bandRaw, err := frozen.ReadFile("bands-2.json")
	if err != nil {
		panic("address-block: missing frozen band table")
	}
	sum := sha256.Sum256(bandRaw)
	if hex.EncodeToString(sum[:]) != GridTableSHA256 {
		panic("address-block: frozen band table hash mismatch")
	}
	var table struct {
		GridVersion string    `json:"gridVersion"`
		RowDegrees  float64   `json:"rowDegrees"`
		StartRows   []int64   `json:"startRows"`
		Columns     []int64   `json:"columns"`
	}
	if err := json.Unmarshal(bandRaw, &table); err != nil {
		panic("address-block: invalid frozen band table")
	}
	if table.GridVersion != GridVersion || table.RowDegrees != GridRowDegrees ||
		len(table.StartRows) == 0 || len(table.StartRows) != len(table.Columns) ||
		table.StartRows[0] != 0 {
		panic("address-block: unexpected frozen band metadata")
	}
	for index := range table.StartRows {
		if table.Columns[index] <= 0 || table.Columns[index]%2 != 0 {
			panic("address-block: invalid frozen band column count")
		}
		if index > 0 && table.StartRows[index-1] >= table.StartRows[index] {
			panic("address-block: frozen bands are not ascending")
		}
	}
	bandStarts = table.StartRows
	bandColumns = table.Columns

	wordRaw, err := frozen.ReadFile("words-4.txt")
	if err != nil || len(wordRaw) == 0 || wordRaw[len(wordRaw)-1] != '\n' {
		panic("address-block: missing frozen word list")
	}
	sum = sha256.Sum256(wordRaw)
	if hex.EncodeToString(sum[:]) != WordListSHA256 {
		panic("address-block: frozen word list hash mismatch")
	}
	words = strings.Split(string(wordRaw[:len(wordRaw)-1]), "\n")
	if len(words) != 4096 {
		panic("address-block: frozen word list must contain 4096 words")
	}
	wordIndex = make(map[string]uint64, len(words))
	for index, word := range words {
		if _, exists := wordIndex[word]; exists {
			panic("address-block: duplicate word in frozen list")
		}
		wordIndex[word] = uint64(index)
	}

	GridMinRow = int64(math.Floor(GridMinLatitude / GridRowDegrees))
	GridMaxRow = int64(math.Floor(GridMaxLatitude / GridRowDegrees))
	northRowLimit = GridMaxRow + 1
	GridBandCount = int64(len(bandStarts) * 2)
	GridMinColumn = -bandColumns[0] / 2
	GridMaxColumn = bandColumns[0]/2 - 1
	DistrictRowCount = int64(math.Ceil(
		float64(GridMaxRow-GridMinRow+1) / float64(districtRows),
	))
	DistrictColCount = int64(math.Ceil(
		float64(GridMaxColumn-GridMinColumn+1) / float64(districtCols),
	))
}
