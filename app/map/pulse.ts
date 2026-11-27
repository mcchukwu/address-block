import type { MotionPreference } from "../store-schema";

export function pulseEnabled(
  motion: MotionPreference,
  systemReduced: boolean,
): boolean {
  if (motion === "reduced") {
    return false;
  }
  if (motion === "full") {
    return true;
  }
  return !systemReduced;
}
