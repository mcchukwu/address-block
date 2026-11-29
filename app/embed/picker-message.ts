import type { CellId } from "#spec/grid";
import { addressFor } from "../map/cell-address";

const PICKER_MESSAGE_TYPE = "address-block:selected";

interface PickerMessage {
  type: typeof PICKER_MESSAGE_TYPE;
  address: string;
  cell: CellId;
}

const ADDRESS_WORDS = /^[a-z]+(?:\.[a-z]+){3}$/;
const CELL_ID = /^\d+:\d+$/;

export function pickerMessageFor(cell: CellId): PickerMessage {
  const address = addressFor(cell);
  if (address === null) {
    throw new Error("Cannot encode an invalid cell");
  }
  return {
    type: PICKER_MESSAGE_TYPE,
    address: address.words.join("."),
    cell,
  };
}

export function isPickerMessage(value: unknown): value is PickerMessage {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const message = value as Record<string, unknown>;
  return (
    message.type === PICKER_MESSAGE_TYPE &&
    typeof message.address === "string" &&
    ADDRESS_WORDS.test(message.address) &&
    typeof message.cell === "string" &&
    CELL_ID.test(message.cell)
  );
}

/** Accepts an exact http or https origin, never a URL with a path. */
export function parseEmbedOrigin(value: string | null): string | null {
  if (value === null || value === "") {
    return null;
  }
  try {
    const url = new URL(value);
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return null;
    }
    return url.origin === value ? url.origin : null;
  } catch {
    return null;
  }
}
