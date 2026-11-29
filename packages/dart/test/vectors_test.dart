import 'dart:convert';
import 'dart:io';

import 'package:address_block/address_block.dart';
import 'package:test/test.dart';

Map<String, dynamic> fixture(String name) {
  final file = File('../../spec/$name');
  return jsonDecode(file.readAsStringSync()) as Map<String, dynamic>;
}

Matcher hasCode(String code) {
  return isA<CellAddressException>().having(
    (error) => error.code,
    'code',
    code,
  );
}

void main() {
  test('pins the published version labels', () {
    expect(gridVersion, 'grid-2');
    expect(addressVersion, 'cell-address-2');
    expect(wordListVersion, 'words-3');
    expect(gridTableSha256, startsWith('747b27e952656d4e'));
    expect(wordListSha256, startsWith('9267b6a72917716a'));
    expect(gridBandCount, 3264);
    expect(gridMinRow, -3316483);
    expect(gridMaxRow, 3316482);
    expect(gridMinColumn, -6662514);
    expect(gridMaxColumn, 6662513);
    expect(districtRowCount, 3239);
    expect(districtColCount, 3254);
  });

  test('passes every shared grid vector', () {
    for (final name in ['grid-vectors-3.json', 'grid-vectors-4.json']) {
      final file = fixture(name);
      expect(file['gridVersion'], gridVersion);
      expect(file['cellIdFormat'], 'row:column');
      expect(file['cellSizeMetres'], 3);
      expect(file['rowDegrees'], gridRowDegrees);
      expect(file['bandCount'], gridBandCount);

      for (final raw in file['vectors'] as List<dynamic>) {
        final vector = raw as Map<String, dynamic>;
        final lat = (vector['lat'] as num).toDouble();
        final lng = (vector['lng'] as num).toDouble();
        final cellId = vector['cellId'] as String;
        final expected = vector['bounds'] as Map<String, dynamic>;

        expect(cellIdFor(lat: lat, lng: lng), cellId);
        final bounds = cellBoundsFor(cellId);
        expect(bounds.south, (expected['south'] as num).toDouble());
        expect(bounds.west, (expected['west'] as num).toDouble());
        expect(bounds.north, (expected['north'] as num).toDouble());
        expect(bounds.east, (expected['east'] as num).toDouble());

        final center = cellCenterFor(cellId);
        expect(center.lat, greaterThanOrEqualTo(bounds.south));
        expect(center.lat, lessThanOrEqualTo(bounds.north));
        expect(center.lng, greaterThanOrEqualTo(bounds.west));
        expect(center.lng, lessThanOrEqualTo(bounds.east));
      }
    }
  });

  test('passes every shared address vector in both directions', () {
    final file = fixture('vectors-2.json');
    expect(file['addressVersion'], addressVersion);
    expect(file['gridVersion'], gridVersion);
    expect(file['wordListVersion'], wordListVersion);
    expect(file['wordListSha256'], wordListSha256);

    for (final raw in file['vectors'] as List<dynamic>) {
      final vector = raw as Map<String, dynamic>;
      final cellId = vector['cellId'] as String;
      final address = encodeCellAddress(cellId);

      expect(
        address.canonical,
        int.parse((vector['canonicalHex'] as String).substring(2), radix: 16),
      );
      expect(address.base32, vector['base32']);
      expect(address.words, vector['words']);
      expect(
        decodeCellAddressWords((vector['words'] as List<dynamic>).join(' ')),
        cellId,
      );
      expect(decodeCellAddressBase32(vector['base32'] as String), cellId);

      final expected = vector['bounds'] as Map<String, dynamic>;
      final bounds = cellBoundsFor(cellId);
      expect(bounds.south, (expected['south'] as num).toDouble());
      expect(bounds.west, (expected['west'] as num).toDouble());
      expect(bounds.north, (expected['north'] as num).toDouble());
      expect(bounds.east, (expected['east'] as num).toDouble());
    }

    expect(formatBase32('1WTYV9REM1T'), '1WTYV-9REM1-T');
  });

  test('normalises every shared accepted input', () {
    final file = fixture('vectors-2.json');
    for (final raw in file['normalisation'] as List<dynamic>) {
      final item = raw as Map<String, dynamic>;
      final value = item['value'] as String;
      final decoded = item['kind'] == 'words'
          ? decodeCellAddressWords(value)
          : decodeCellAddressBase32(value);
      expect(decoded, item['cellId']);
    }
  });

  test('rejects every shared invalid input with the same code', () {
    final file = fixture('vectors-2.json');
    for (final raw in file['invalid'] as List<dynamic>) {
      final item = raw as Map<String, dynamic>;
      final value = item['value'] as String;
      final code = item['code'] as String;
      final action = switch (item['kind']) {
        'words' => () => decodeCellAddressWords(value),
        'base32' => () => decodeCellAddressBase32(value),
        'cell' => () => encodeCellAddress(value),
        _ => throw StateError('unknown invalid kind'),
      };
      expect(action, throwsA(hasCode(code)));
    }
  });
}
