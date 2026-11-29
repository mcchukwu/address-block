import 'cell_id.dart';
import 'data.dart';
import 'errors.dart';

const String gridVersion = 'grid-2';
const int gridCellMeters = 3;
const double gridRowDegrees = 0.00002713115198871344;
const double gridMinLatitude = -89.98;
const double gridMaxLatitude = 89.98;
const String gridTableSha256 =
    '747b27e952656d4e631f20a1d5421303c48da2aa94b8bc3533390042ab7bf1c9';

final int gridMinRow = (gridMinLatitude / gridRowDegrees).floor();
final int gridMaxRow = (gridMaxLatitude / gridRowDegrees).floor();
final int gridBandCount = gridBandStarts.length * 2;
final int gridMinColumn = -(gridBandColumns.first ~/ 2);
final int gridMaxColumn = gridBandColumns.first ~/ 2 - 1;
final int districtRowCount = ((gridMaxRow - gridMinRow + 1) / 2048).ceil();
final int districtColCount = ((gridMaxColumn - gridMinColumn + 1) / 4096).ceil();

final int _northRowLimit = gridMaxRow + 1;

/// A latitude and longitude in degrees.
class GeoPoint {
  const GeoPoint(this.lat, this.lng);

  final double lat;
  final double lng;
}

/// A cell rectangle in degrees.
class CellBounds {
  const CellBounds({
    required this.south,
    required this.west,
    required this.north,
    required this.east,
  });

  final double south;
  final double west;
  final double north;
  final double east;
}

/// Maps a supported point to its global `row:column` cell id.
String cellIdFor({required double lat, required double lng}) {
  if (!lat.isFinite ||
      !lng.isFinite ||
      lat < gridMinLatitude ||
      lat > gridMaxLatitude ||
      lng < -180 ||
      lng > 180) {
    throw const CellAddressException(
      'invalid-cell-id',
      'Coordinates are outside the grid domain',
    );
  }
  final row = (lat / gridRowDegrees).floor();
  final columns = _columnsForRow(row);
  final normal = lng == 180 ? -180.0 : lng;
  var column = (normal * columns / 360).floor();
  final low = -(columns ~/ 2);
  final high = columns ~/ 2 - 1;
  if (column < low) {
    column = low;
  }
  if (column > high) {
    column = high;
  }
  return '$row:$column';
}

/// Reconstructs the exact geographic rectangle of a cell id.
CellBounds cellBoundsFor(String cellId) {
  final (row, column) = parseCellId(cellId);
  final columns = _columnsForRow(row);
  final south = row * gridRowDegrees;
  return CellBounds(
    south: south,
    west: column * 360 / columns,
    north: south + gridRowDegrees,
    east: (column + 1) * 360 / columns,
  );
}

/// Returns the centre point of a cell.
GeoPoint cellCenterFor(String cellId) {
  final bounds = cellBoundsFor(cellId);
  return GeoPoint(
    bounds.south + gridRowDegrees / 2,
    bounds.west + (bounds.east - bounds.west) / 2,
  );
}

/// The exact columns reachable at a row's latitude band.
(int, int) columnRangeForRow(int row) {
  final columns = _columnsForRow(row);
  return (-(columns ~/ 2), columns ~/ 2 - 1);
}

int _northIndexForBand(int index) {
  final north = index < 0 ? -index - 1 : index;
  if (north < 0 || north >= gridBandStarts.length) {
    throw const CellAddressException(
      'row-out-of-range',
      'Latitude is outside the band table',
    );
  }
  return north;
}

int _bandIndexForRow(int row) {
  if (row < gridMinRow || row > gridMaxRow) {
    throw const CellAddressException(
      'row-out-of-range',
      'Row is outside the grid',
    );
  }
  final offset = row < 0 ? -row - 1 : row;
  var low = 0;
  var high = gridBandStarts.length - 1;
  while (low < high) {
    final middle = (low + high + 1) >> 1;
    if (gridBandStarts[middle] <= offset) {
      low = middle;
    } else {
      high = middle - 1;
    }
  }
  final end = low + 1 < gridBandStarts.length
      ? gridBandStarts[low + 1]
      : _northRowLimit;
  if (offset < gridBandStarts[low] || offset >= end) {
    throw const CellAddressException(
      'row-out-of-range',
      'Row is outside the band table',
    );
  }
  return row >= 0 ? low : -low - 1;
}

int _columnsForRow(int row) {
  return gridBandColumns[_northIndexForBand(_bandIndexForRow(row))];
}
