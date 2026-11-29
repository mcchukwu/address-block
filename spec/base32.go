package spec

import (
	"strings"
	"unicode"
)

const (
	crockford          = "0123456789ABCDEFGHJKMNPQRSTVWXYZ"
	checkAlphabet      = crockford + "*~$=U"
	base32PayloadSize  = 10
	base32EncodedSize  = base32PayloadSize + 1
	base32FirstMaximum = 7
)

func checkCharacter(data string) (byte, error) {
	sum := 0
	for index := 0; index < len(data); index++ {
		value := strings.IndexByte(crockford, data[index])
		if value < 0 {
			return 0, fail("invalid-base32-symbol", "Invalid base32 symbol")
		}
		sum += (index + 1) * value
	}
	return checkAlphabet[sum%len(checkAlphabet)], nil
}

func normaliseBase32(input string) string {
	value := strings.Map(func(character rune) rune {
		if unicode.IsSpace(character) {
			return -1
		}
		return character
	}, strings.ToUpper(input))
	value = strings.ReplaceAll(value, "-", "")
	value = strings.ReplaceAll(value, "I", "1")
	value = strings.ReplaceAll(value, "L", "1")
	value = strings.ReplaceAll(value, "O", "0")
	return value
}

// Base32ForCanonical renders the eleven character short code.
func Base32ForCanonical(canonical uint64) (string, error) {
	if canonical > maxCanonical {
		return "", fail("invalid-base32-canonical", "Canonical value is outside 48 bits")
	}
	var data strings.Builder
	for index := base32PayloadSize - 1; index >= 0; index-- {
		symbol := (canonical >> uint(5*index)) & 31
		data.WriteByte(crockford[symbol])
	}
	check, err := checkCharacter(data.String())
	if err != nil {
		return "", err
	}
	return data.String() + string(check), nil
}

// CanonicalFromBase32 parses a short code in any accepted spelling.
func CanonicalFromBase32(input string) (uint64, error) {
	text := normaliseBase32(input)
	if len(text) != base32EncodedSize {
		return 0, fail("invalid-base32-length", "A short code has eleven characters")
	}
	data := text[:base32PayloadSize]
	for index := 0; index < len(data); index++ {
		if strings.IndexByte(crockford, data[index]) < 0 {
			return 0, fail("invalid-base32-symbol", "Invalid base32 symbol")
		}
	}
	if strings.IndexByte(crockford, data[0]) > base32FirstMaximum {
		return 0, fail("invalid-base32-canonical", "First symbol is outside the 48 bit range")
	}
	var canonical uint64
	for index := 0; index < len(data); index++ {
		canonical = (canonical << 5) | uint64(strings.IndexByte(crockford, data[index]))
	}
	expected, err := checkCharacter(data)
	if err != nil {
		return 0, err
	}
	if text[base32PayloadSize] != expected {
		return 0, fail("invalid-check-character", "The check character is wrong")
	}
	if canonical > maxCanonical {
		return 0, fail("invalid-base32-canonical", "Canonical value is outside 48 bits")
	}
	return canonical, nil
}

// DecodeCellAddressBase32 resolves a short code back to its cell id.
func DecodeCellAddressBase32(input string) (string, error) {
	canonical, err := CanonicalFromBase32(input)
	if err != nil {
		return "", err
	}
	return CellForCanonical(canonical)
}

// FormatBase32 adds the display hyphens to an eleven character short code.
func FormatBase32(code string) string {
	if len(code) != base32EncodedSize {
		return code
	}
	return code[:5] + "-" + code[5:10] + "-" + code[10:]
}
