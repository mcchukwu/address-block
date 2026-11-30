package spec

import (
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"os"
	"reflect"
	"testing"
)

type gridVectorFile struct {
	GridVersion    string  `json:"gridVersion"`
	CellIDFormat   string  `json:"cellIdFormat"`
	CellSizeMetres float64 `json:"cellSizeMetres"`
	RowDegrees     float64 `json:"rowDegrees"`
	BandCount      int64   `json:"bandCount"`
	Vectors        []struct {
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
	} `json:"vectors"`
}

type addressVectorFile struct {
	AddressVersion  string `json:"addressVersion"`
	GridVersion     string `json:"gridVersion"`
	WordListVersion string `json:"wordListVersion"`
	WordListSha256  string `json:"wordListSha256"`
	Vectors         []struct {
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
	} `json:"vectors"`
	Normalisation []struct {
		Kind   string `json:"kind"`
		Value  string `json:"value"`
		CellID string `json:"cellId"`
	} `json:"normalisation"`
	Invalid []struct {
		Kind  string `json:"kind"`
		Value string `json:"value"`
		Code  string `json:"code"`
	} `json:"invalid"`
}

func readFixture[T any](t *testing.T, path string) T {
	t.Helper()
	raw, err := os.ReadFile(path)
	if err != nil {
		t.Fatalf("read %s: %v", path, err)
	}
	var value T
	if err := json.Unmarshal(raw, &value); err != nil {
		t.Fatalf("parse %s: %v", path, err)
	}
	return value
}

func errorCode(err error) string {
	var target *CellAddressError
	if errors.As(err, &target) {
		return target.Code
	}
	return ""
}

func TestPublishedConstants(t *testing.T) {
	if GridVersion != "grid-2" {
		t.Fatalf("grid version %q", GridVersion)
	}
	if AddressVersion != "cell-address-2" {
		t.Fatalf("address version %q", AddressVersion)
	}
	if WordListVersion != "words-4" {
		t.Fatalf("word list version %q", WordListVersion)
	}
	if GridBandCount != 3264 {
		t.Fatalf("band count %d", GridBandCount)
	}
	if GridMinRow != -3316483 || GridMaxRow != 3316482 {
		t.Fatalf("row range %d..%d", GridMinRow, GridMaxRow)
	}
	if GridMinColumn != -6662514 || GridMaxColumn != 6662513 {
		t.Fatalf("column range %d..%d", GridMinColumn, GridMaxColumn)
	}
	if DistrictRowCount != 3239 || DistrictColCount != 3254 {
		t.Fatalf("district count %d,%d", DistrictRowCount, DistrictColCount)
	}
}

func TestEmbeddedDataMatchesCanonicalFiles(t *testing.T) {
	bandsRaw, err := os.ReadFile("bands-2.json")
	if err != nil {
		t.Fatalf("read bands: %v", err)
	}
	sum := sha256.Sum256(bandsRaw)
	if got := hex.EncodeToString(sum[:]); got != GridTableSHA256 {
		t.Fatalf("grid hash %s, want %s", got, GridTableSHA256)
	}
	wordsRaw, err := os.ReadFile("words-4.txt")
	if err != nil {
		t.Fatalf("read words: %v", err)
	}
	sum = sha256.Sum256(wordsRaw)
	if got := hex.EncodeToString(sum[:]); got != WordListSHA256 {
		t.Fatalf("word hash %s, want %s", got, WordListSHA256)
	}
	if len(words) != 4096 {
		t.Fatalf("embedded words %d", len(words))
	}
}

func TestSharedGridVectors(t *testing.T) {
	for _, path := range []string{"grid-vectors-3.json", "grid-vectors-4.json"} {
		file := readFixture[gridVectorFile](t, path)
		if file.GridVersion != GridVersion || file.CellIDFormat != "row:column" ||
			file.CellSizeMetres != 3 || file.RowDegrees != GridRowDegrees ||
			file.BandCount != GridBandCount {
			t.Fatalf("%s metadata %+v", path, file)
		}
		for _, vector := range file.Vectors {
			gotID, err := CellIDFor(vector.Lat, vector.Lng)
			if err != nil || gotID != vector.CellID {
				t.Fatalf("%s id %q (%v), want %q", vector.Label, gotID, err, vector.CellID)
			}
			bounds, err := CellBoundsFor(vector.CellID)
			if err != nil {
				t.Fatalf("%s bounds: %v", vector.Label, err)
			}
			if bounds.South != vector.Bounds.South || bounds.West != vector.Bounds.West ||
				bounds.North != vector.Bounds.North || bounds.East != vector.Bounds.East {
				t.Fatalf("%s bounds %+v, want %+v", vector.Label, bounds, vector.Bounds)
			}
			center, err := CellCenterFor(vector.CellID)
			if err != nil {
				t.Fatalf("%s center: %v", vector.Label, err)
			}
			if center.Lat < bounds.South || center.Lat > bounds.North ||
				center.Lng < bounds.West || center.Lng > bounds.East {
				t.Fatalf("%s center outside bounds: %+v", vector.Label, center)
			}
		}
	}
}

func TestSharedAddressVectors(t *testing.T) {
	file := readFixture[addressVectorFile](t, "vectors-2.json")
	if file.AddressVersion != AddressVersion || file.GridVersion != GridVersion ||
		file.WordListVersion != WordListVersion ||
		file.WordListSha256 != WordListSHA256 {
		t.Fatalf("address metadata %+v", file)
	}
	for _, vector := range file.Vectors {
		address, err := EncodeCellAddress(vector.CellID)
		if err != nil {
			t.Fatalf("%s encode: %v", vector.Label, err)
		}
		if address.Base32 != vector.Base32 || !reflect.DeepEqual(address.Words[:], vector.Words) {
			t.Fatalf("%s address %+v, want %+v", vector.Label, address, vector)
		}
		if got := "0x" + hex.EncodeToString([]byte{
			byte(address.Canonical >> 40), byte(address.Canonical >> 32),
			byte(address.Canonical >> 24), byte(address.Canonical >> 16),
			byte(address.Canonical >> 8), byte(address.Canonical),
		}); got != vector.CanonicalHex {
			t.Fatalf("%s canonical %s, want %s", vector.Label, got, vector.CanonicalHex)
		}
		decodedWords, err := DecodeCellAddressWords(vector.Words[0] + " " +
			vector.Words[1] + " " + vector.Words[2] + " " + vector.Words[3])
		if err != nil || decodedWords != vector.CellID {
			t.Fatalf("%s words decode %q (%v)", vector.Label, decodedWords, err)
		}
		decodedBase32, err := DecodeCellAddressBase32(vector.Base32)
		if err != nil || decodedBase32 != vector.CellID {
			t.Fatalf("%s base32 decode %q (%v)", vector.Label, decodedBase32, err)
		}
		bounds, err := CellBoundsFor(vector.CellID)
		if err != nil || bounds.South != vector.Bounds.South ||
			bounds.West != vector.Bounds.West || bounds.North != vector.Bounds.North ||
			bounds.East != vector.Bounds.East {
			t.Fatalf("%s bounds %+v (%v)", vector.Label, bounds, err)
		}
	}
	if FormatBase32("1WTYV9REM1T") != "1WTYV-9REM1-T" {
		t.Fatal("unexpected display format")
	}
}

func TestSharedNormalisationAndInvalidVectors(t *testing.T) {
	file := readFixture[addressVectorFile](t, "vectors-2.json")
	for _, item := range file.Normalisation {
		var got string
		var err error
		if item.Kind == "words" {
			got, err = DecodeCellAddressWords(item.Value)
		} else {
			got, err = DecodeCellAddressBase32(item.Value)
		}
		if err != nil || got != item.CellID {
			t.Fatalf("normalisation %q: %q (%v), want %q", item.Value, got, err, item.CellID)
		}
	}
	for _, item := range file.Invalid {
		var err error
		switch item.Kind {
		case "words":
			_, err = DecodeCellAddressWords(item.Value)
		case "base32":
			_, err = DecodeCellAddressBase32(item.Value)
		case "cell":
			_, err = EncodeCellAddress(item.Value)
		default:
			t.Fatalf("unknown invalid kind %q", item.Kind)
		}
		if got := errorCode(err); got != item.Code {
			t.Fatalf("invalid %s %q: code %q (%v), want %q", item.Kind, item.Value, got, err, item.Code)
		}
	}
}
