# address-block for Dart

Cells and speakable addresses for any 3 m place on Earth. The `address_block`
package ships the frozen `grid-2` and `cell-address-2` spec, including the 4096
word list.

```dart
import 'package:address_block/address_block.dart';

final cell = cellIdFor(lat: 9.05785, lng: 7.49508);
final address = encodeCellAddress(cell);
print('${address.words.join(' ')} ${address.base32}');
```

The address is four words and an eleven character base32 code. Both decode back
to the same `row:column` cell id.
