import type { MapEventHub } from "./map-events";
import type { MapFailureKind } from "./types";

const MESSAGES: Record<MapFailureKind, string> = {
  "missing-key": "The Maps key is missing.",
  blocked: "The Maps script was blocked.",
  timeout: "The Maps SDK did not become ready.",
  mount: "The map could not be mounted.",
  auth: "The Maps key is not authorised.",
};

export function reportFailure(
  events: MapEventHub,
  kind: MapFailureKind,
): void {
  events.emit("error", { kind, message: MESSAGES[kind] });
}

export class AuthFailureGuard {
  private handler: (() => void) | null = null;

  constructor(private readonly onFailure: () => void) {}

  public install(): void {
    this.handler = this.onFailure;
    window.gm_authFailure = this.handler;
  }

  public remove(): void {
    if (this.handler !== null && window.gm_authFailure === this.handler) {
      delete window.gm_authFailure;
    }
    this.handler = null;
  }
}
