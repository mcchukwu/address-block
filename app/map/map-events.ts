import type { MapEvents } from "./types";

type Handler = (payload: unknown) => void;

export class MapEventHub {
  private readonly handlers = new Map<keyof MapEvents, Set<Handler>>();

  public on<K extends keyof MapEvents>(
    event: K,
    callback: (payload: MapEvents[K]) => void,
  ): () => void {
    let set = this.handlers.get(event);
    if (!set) {
      set = new Set();
      this.handlers.set(event, set);
    }
    const handler = callback as Handler;
    set.add(handler);
    return () => set?.delete(handler);
  }

  public emit<K extends keyof MapEvents>(event: K, payload: MapEvents[K]): void {
    for (const handler of this.handlers.get(event) ?? []) {
      handler(payload);
    }
  }

  public clear(): void {
    this.handlers.clear();
  }
}
