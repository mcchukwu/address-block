package spec

import (
	"strings"
	"unicode"
)

// WordsForCanonical returns the four word address for a canonical value.
func WordsForCanonical(canonical uint64) ([4]string, error) {
	if canonical > maxCanonical {
		return [4]string{}, fail("invalid-base32-canonical", "Canonical value is outside 48 bits")
	}
	indices := [4]uint64{
		(canonical >> 36) & 0xfff,
		(canonical >> 24) & 0xfff,
		(canonical >> 12) & 0xfff,
		canonical & 0xfff,
	}
	var result [4]string
	for index, word := range indices {
		if word >= uint64(len(words)) {
			return [4]string{}, fail("unknown-word", "Word index is outside the list")
		}
		result[index] = words[word]
	}
	return result, nil
}

// CanonicalFromWords parses a four word address in any case or spacing.
func CanonicalFromWords(input string) (uint64, error) {
	fields := strings.FieldsFunc(strings.ToLower(input), func(value rune) bool {
		return unicode.IsSpace(value) || value == '-'
	})
	if len(fields) != 4 {
		return 0, fail("invalid-word-count", "A cell address has four words")
	}
	var canonical uint64
	for index, word := range fields {
		value, ok := wordIndex[word]
		if !ok {
			return 0, fail("unknown-word", "Unknown cell address word")
		}
		canonical |= value << uint(36-12*index)
	}
	return canonical, nil
}

// DecodeCellAddressWords resolves a four word address back to its cell id.
func DecodeCellAddressWords(input string) (string, error) {
	canonical, err := CanonicalFromWords(input)
	if err != nil {
		return "", err
	}
	return CellForCanonical(canonical)
}

// EncodeCellAddress returns every representation of a cell id.
func EncodeCellAddress(cellID string) (Address, error) {
	canonical, err := CanonicalForCell(cellID)
	if err != nil {
		return Address{}, err
	}
	wordAddress, err := WordsForCanonical(canonical)
	if err != nil {
		return Address{}, err
	}
	base32, err := Base32ForCanonical(canonical)
	if err != nil {
		return Address{}, err
	}
	return Address{
		CellID:    cellID,
		Canonical: canonical,
		Words:     wordAddress,
		Base32:    base32,
	}, nil
}
