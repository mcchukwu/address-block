import 'errors.dart';

(int, int) parseCellId(String cellId) {
  final match = RegExp(r'^(-?\d+):(-?\d+)$').firstMatch(cellId);
  if (match == null) {
    throw CellAddressException('invalid-cell-id', 'Invalid cell id: $cellId');
  }
  final row = int.tryParse(match[1]!);
  final column = int.tryParse(match[2]!);
  if (row == null ||
      column == null ||
      '$row' != match[1] ||
      '$column' != match[2]) {
    throw CellAddressException('invalid-cell-id', 'Invalid cell id: $cellId');
  }
  return (row, column);
}

String formatCellId(int row, int column) => '$row:$column';
