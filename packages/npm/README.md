# Wherehood cells

Cells and speakable addresses for any 3 m place on Earth. The `address-block`
package ships the frozen `grid-2` and `cell-address-2` spec, including the 4096
word list.

```ts
import { cellIdFor, encodeCellAddress } from "address-block";

const cell = cellIdFor({ lat: 9.05785, lng: 7.49508 });
const { words, base32 } = encodeCellAddress(cell);
console.log(words.join(" "), base32);
```

The address is four words and an eleven character base32 code. Both decode back
to the same `row:column` cell id. Import `address-block/grid` for cells and
bounds only, or `address-block/address` for encoding and decoding.
