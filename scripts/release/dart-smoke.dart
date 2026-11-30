import 'dart:convert';
import 'dart:io';

import 'package:address_block/address_block.dart';

void check(Object? actual, Object? expected, String label) {
  if (actual != expected) {
    throw StateError('$label: $actual != $expected');
  }
}

void checkBounds(CellBounds actual, Map<String, dynamic> expected, String label) {
  check(actual.south, (expected['south'] as num).toDouble(), '$label south');
  check(actual.west, (expected['west'] as num).toDouble(), '$label west');
  check(actual.north, (expected['north'] as num).toDouble(), '$label north');
  check(actual.east, (expected['east'] as num).toDouble(), '$label east');
}

String codeOf(void Function() action) {
  try {
    action();
  } catch (error) {
    if (error is CellAddressException) {
      return error.code;
    }
    rethrow;
  }
  return '';
}

void main(List<String> args) {
  final spec = args.single;

  Map<String, dynamic> fixture(String name) {
    final file = File('$spec/$name');
    return jsonDecode(file.readAsStringSync()) as Map<String, dynamic>;
  }

  var gridCount = 0;
  for (final name in ['grid-vectors-3.json', 'grid-vectors-4.json']) {
    final file = fixture(name);
    check(file['gridVersion'], 'grid-2', '$name version');
    for (final raw in file['vectors'] as List<dynamic>) {
      final vector = raw as Map<String, dynamic>;
      final label = vector['label'] as String;
      final cellId = vector['cellId'] as String;
      check(
        cellIdFor(
          lat: (vector['lat'] as num).toDouble(),
          lng: (vector['lng'] as num).toDouble(),
        ),
        cellId,
        label,
      );
      checkBounds(
        cellBoundsFor(cellId),
        vector['bounds'] as Map<String, dynamic>,
        label,
      );
      gridCount += 1;
    }
  }

  final address = fixture('vectors-2.json');
  check(address['addressVersion'], addressVersion, 'address version');
  check(address['gridVersion'], addressGridVersion, 'grid version');
  check(address['wordListVersion'], wordListVersion, 'word list version');
  check(address['wordListSha256'], wordListSha256, 'word list hash');

  for (final raw in address['vectors'] as List<dynamic>) {
    final vector = raw as Map<String, dynamic>;
    final label = vector['label'] as String;
    final cellId = vector['cellId'] as String;
    final encoded = encodeCellAddress(cellId);
    check(encoded.base32, vector['base32'], '$label base32');
    check(
      encoded.words.join(' '),
      (vector['words'] as List<dynamic>).join(' '),
      '$label words',
    );
    check(
      decodeCellAddressWords((vector['words'] as List<dynamic>).join(' ')),
      cellId,
      '$label words decode',
    );
    check(
      decodeCellAddressBase32(vector['base32'] as String),
      cellId,
      '$label base32 decode',
    );
    checkBounds(cellBoundsFor(cellId), vector['bounds'] as Map<String, dynamic>, label);
  }

  for (final raw in address['normalisation'] as List<dynamic>) {
    final item = raw as Map<String, dynamic>;
    final value = item['value'] as String;
    final decoded = item['kind'] == 'words'
        ? decodeCellAddressWords(value)
        : decodeCellAddressBase32(value);
    check(decoded, item['cellId'], 'normalisation $value');
  }

  for (final raw in address['invalid'] as List<dynamic>) {
    final item = raw as Map<String, dynamic>;
    final value = item['value'] as String;
    final actual = switch (item['kind']) {
      'words' => codeOf(() => decodeCellAddressWords(value)),
      'base32' => codeOf(() => decodeCellAddressBase32(value)),
      'cell' => codeOf(() => encodeCellAddress(value)),
      _ => throw StateError('unknown invalid kind'),
    };
    check(actual, item['code'], 'invalid $value');
  }

  stdout.writeln(
    'dart smoke: $gridCount grid, '
    '${(address['vectors'] as List<dynamic>).length} address, '
    '${(address['normalisation'] as List<dynamic>).length} normalisation, '
    '${(address['invalid'] as List<dynamic>).length} invalid',
  );
}
