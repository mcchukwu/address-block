import 'cell_id.dart';
import 'data.dart';
import 'errors.dart';
import 'grid.dart';

const String addressVersion = 'cell-address-2';
const String addressGridVersion = 'grid-2';
const String wordListVersion = 'words-4';
const String wordListSha256 =
    'e3da4fd6ff4498a0fdd48eb0bc0e0b588602d0e039dc9d71233e537ed5991ffa';

const int _maxCanonical = (1 << 48) - 1;
const int _cellVersionBit = 1 << 11;
const int _districtRowBits = 12;
const int _blockBits = 6;
const int _districtRows = 2048;
const int _districtCols = 4096;
const int _blockRows = 32;
const int _blockCols = 64;
const String _crockford = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const String _checkAlphabet = '0123456789ABCDEFGHJKMNPQRSTVWXYZ*~\$=U';
const int _base32PayloadSize = 10;
const int _base32EncodedSize = 11;
const int _base32FirstMaximum = 7;

final RegExp _spacing = RegExp(
  r'[\s\u00A0\u1680\u2000-\u200A\u202F\u205F\u3000\uFEFF-]+',
);

final Map<String, int> _wordIndex = _buildWordIndex();

/// Every representation of one cell address.
class CellAddress {
  const CellAddress({
    required this.cellId,
    required this.canonical,
    required this.words,
    required this.base32,
  });

  final String cellId;
  final int canonical;
  final List<String> words;
  final String base32;
}

Map<String, int> _buildWordIndex() {
  if (wordList.length != 4096) {
    throw StateError('The frozen word list must contain 4096 words');
  }
  final index = <String, int>{};
  for (var position = 0; position < wordList.length; position++) {
    if (index.containsKey(wordList[position])) {
      throw StateError('The frozen word list contains a duplicate');
    }
    index[wordList[position]] = position;
  }
  return index;
}

class _CellParts {
  const _CellParts({
    required this.districtRow,
    required this.districtCol,
    required this.blockRow,
    required this.blockCol,
    required this.cellRow,
    required this.cellCol,
  });

  final int districtRow;
  final int districtCol;
  final int blockRow;
  final int blockCol;
  final int cellRow;
  final int cellCol;
}

_CellParts _partsForCell(String cellId) {
  final (row, column) = parseCellId(cellId);
  _assertCell(row, column);
  final rowIndex = row - gridMinRow;
  final columnIndex = column - gridMinColumn;
  final districtRow = rowIndex ~/ _districtRows;
  final districtCol = columnIndex ~/ _districtCols;
  if (districtRow >= districtRowCount || districtCol >= districtColCount) {
    throw const CellAddressException(
      'district-out-of-range',
      'Cell is outside the district grid',
    );
  }
  final localRow = rowIndex - districtRow * _districtRows;
  final localCol = columnIndex - districtCol * _districtCols;
  final blockRow = localRow ~/ _blockRows;
  final blockCol = localCol ~/ _blockCols;
  return _CellParts(
    districtRow: districtRow,
    districtCol: districtCol,
    blockRow: blockRow,
    blockCol: blockCol,
    cellRow: localRow - blockRow * _blockRows,
    cellCol: localCol - blockCol * _blockCols,
  );
}

/// Packs a cell id into its 48 bit canonical value.
int canonicalForCell(String cellId) {
  final parts = _partsForCell(cellId);
  final districtIndex = _interleave(
    parts.districtRow,
    parts.districtCol,
    _districtRowBits,
  );
  final blockIndex = _interleave(
    parts.blockRow,
    parts.blockCol,
    _blockBits,
  );
  final cellIndex = _packCell(parts.cellRow, parts.cellCol);
  return (districtIndex << 24) |
      (blockIndex << 12) |
      cellIndex |
      _cellVersionBit;
}

/// Validates a canonical value and returns its cell id.
String cellForCanonical(int canonical) {
  if (canonical < 0 || canonical > _maxCanonical) {
    throw const CellAddressException(
      'invalid-base32-canonical',
      'Canonical value is outside 48 bits',
    );
  }
  if ((canonical >> 11) & 1 != 1) {
    throw const CellAddressException(
      'unsupported-version',
      'Unsupported cell address version',
    );
  }
  final cellIndex = canonical & 0x7ff;
  final blockIndex = (canonical >> 12) & 0xfff;
  final districtIndex = (canonical >> 24) & 0xffffff;
  final (districtRow, districtCol) = _deinterleave(
    districtIndex,
    _districtRowBits,
  );
  final (blockRow, blockCol) = _deinterleave(blockIndex, _blockBits);
  final (cellRow, cellCol) = _unpackCell(cellIndex);
  if (districtRow >= districtRowCount || districtCol >= districtColCount) {
    throw const CellAddressException(
      'district-out-of-range',
      'District is outside the grid',
    );
  }
  final row =
      gridMinRow + districtRow * _districtRows + blockRow * _blockRows + cellRow;
  final column =
      gridMinColumn +
      districtCol * _districtCols +
      blockCol * _blockCols +
      cellCol;
  _assertCell(row, column);
  return formatCellId(row, column);
}

/// Returns the four word address for a canonical value.
List<String> wordsForCanonical(int canonical) {
  _assertCanonical(canonical);
  final indices = <int>[
    (canonical >> 36) & 0xfff,
    (canonical >> 24) & 0xfff,
    (canonical >> 12) & 0xfff,
    canonical & 0xfff,
  ];
  return indices.map((index) {
    if (index >= wordList.length) {
      throw const CellAddressException(
        'unknown-word',
        'Word index is outside the list',
      );
    }
    return wordList[index];
  }).toList(growable: false);
}

/// Parses a four word address in any case or spacing.
int canonicalFromWords(String input) {
  final fields = input
      .toLowerCase()
      .split(_spacing)
      .where((word) => word.isNotEmpty)
      .toList(growable: false);
  if (fields.length != 4) {
    throw const CellAddressException(
      'invalid-word-count',
      'A cell address has four words',
    );
  }
  var canonical = 0;
  for (var index = 0; index < fields.length; index++) {
    final word = _wordIndex[fields[index]];
    if (word == null) {
      throw const CellAddressException(
        'unknown-word',
        'Unknown cell address word',
      );
    }
    canonical |= word << (36 - 12 * index);
  }
  return canonical;
}

/// Resolves a four word address back to its cell id.
String decodeCellAddressWords(String input) {
  return cellForCanonical(canonicalFromWords(input));
}

/// Renders the eleven character short code.
String base32ForCanonical(int canonical) {
  _assertCanonical(canonical);
  final data = StringBuffer();
  for (var index = _base32PayloadSize - 1; index >= 0; index--) {
    data.write(_crockford[(canonical >> (5 * index)) & 31]);
  }
  final text = data.toString();
  return '$text${_checkCharacter(text)}';
}

/// Parses a short code in any accepted spelling.
int canonicalFromBase32(String input) {
  final text = _normaliseBase32(input);
  if (text.length != _base32EncodedSize) {
    throw const CellAddressException(
      'invalid-base32-length',
      'A short code has eleven characters',
    );
  }
  final data = text.substring(0, _base32PayloadSize);
  for (var index = 0; index < data.length; index++) {
    if (!_crockford.contains(data[index])) {
      throw const CellAddressException(
        'invalid-base32-symbol',
        'Invalid base32 symbol',
      );
    }
  }
  if (_crockford.indexOf(data[0]) > _base32FirstMaximum) {
    throw const CellAddressException(
      'invalid-base32-canonical',
      'First symbol is outside the 48 bit range',
    );
  }
  var canonical = 0;
  for (var index = 0; index < data.length; index++) {
    canonical = (canonical << 5) | _crockford.indexOf(data[index]);
  }
  final expected = _checkCharacter(data);
  if (text[_base32PayloadSize] != expected) {
    throw const CellAddressException(
      'invalid-check-character',
      'The check character is wrong',
    );
  }
  _assertCanonical(canonical);
  return canonical;
}

/// Resolves a short code back to its cell id.
String decodeCellAddressBase32(String input) {
  return cellForCanonical(canonicalFromBase32(input));
}

/// Returns every representation of a cell id.
CellAddress encodeCellAddress(String cellId) {
  final canonical = canonicalForCell(cellId);
  return CellAddress(
    cellId: cellId,
    canonical: canonical,
    words: wordsForCanonical(canonical),
    base32: base32ForCanonical(canonical),
  );
}

/// Adds the display hyphens to an eleven character short code.
String formatBase32(String code) {
  if (code.length != _base32EncodedSize) {
    return code;
  }
  return '${code.substring(0, 5)}-${code.substring(5, 10)}-'
      '${code.substring(10)}';
}

void _assertCanonical(int canonical) {
  if (canonical < 0 || canonical > _maxCanonical) {
    throw const CellAddressException(
      'invalid-base32-canonical',
      'Canonical value is outside 48 bits',
    );
  }
}

void _assertCell(int row, int column) {
  if (row < gridMinRow || row > gridMaxRow) {
    throw const CellAddressException(
      'row-out-of-range',
      'Row is outside the grid',
    );
  }
  final (low, high) = columnRangeForRow(row);
  if (column < low || column > high) {
    throw const CellAddressException(
      'column-out-of-range',
      'Column is outside the row',
    );
  }
}

String _checkCharacter(String data) {
  var sum = 0;
  for (var index = 0; index < data.length; index++) {
    final value = _crockford.indexOf(data[index]);
    if (value < 0) {
      throw const CellAddressException(
        'invalid-base32-symbol',
        'Invalid base32 symbol',
      );
    }
    sum += (index + 1) * value;
  }
  return _checkAlphabet[sum % _checkAlphabet.length];
}

String _normaliseBase32(String input) {
  return input
      .toUpperCase()
      .replaceAll(_spacing, '')
      .replaceAll('I', '1')
      .replaceAll('L', '1')
      .replaceAll('O', '0');
}

int _interleave(int row, int column, int bits) {
  var value = 0;
  for (var bit = 0; bit < bits; bit++) {
    value |= ((row >> bit) & 1) << (2 * bit);
    value |= ((column >> bit) & 1) << (2 * bit + 1);
  }
  return value;
}

(int, int) _deinterleave(int value, int bits) {
  var row = 0;
  var column = 0;
  for (var bit = 0; bit < bits; bit++) {
    row |= ((value >> (2 * bit)) & 1) << bit;
    column |= ((value >> (2 * bit + 1)) & 1) << bit;
  }
  return (row, column);
}

int _packCell(int row, int column) {
  var value = 0;
  for (var bit = 0; bit < 5; bit++) {
    value |= ((row >> bit) & 1) << (2 * bit);
    value |= ((column >> bit) & 1) << (2 * bit + 1);
  }
  value |= ((column >> 5) & 1) << 10;
  return value;
}

(int, int) _unpackCell(int value) {
  var row = 0;
  var column = 0;
  for (var bit = 0; bit < 5; bit++) {
    row |= ((value >> (2 * bit)) & 1) << bit;
    column |= ((value >> (2 * bit + 1)) & 1) << bit;
  }
  column |= ((value >> 10) & 1) << 5;
  return (row, column);
}
