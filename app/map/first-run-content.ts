import { SAMPLE_ADDRESS } from "../sample-address";
import { decodeCellCode } from "./cell-url";

export const FIRST_RUN_LINE =
  "Tap the map to get four words for that spot.";

export const HOW_IT_WORKS =
  "Tap a spot. Get four words. Send them, and the link opens the exact place. The words work offline. The map needs a connection.";

const exampleCell = decodeCellCode(SAMPLE_ADDRESS);
if (exampleCell === null) {
  throw new Error("The sample address does not decode.");
}
export const EXAMPLE_CELL = exampleCell;
