import { useCallback, useEffect, useRef, useState } from "react";
import type { CellId } from "#spec/grid";
import type { LatLng } from "../map/types";
import { classifySearch } from "./classify-search";
import type { PlacesClient } from "./places-client";
import {
  IDLE,
  cellResult,
  placeResult,
  type SearchState,
} from "./search-state";
import { newSessionToken } from "./session-token";
import { useOnline } from "./use-online";
import { useResultChoice } from "./use-result-choice";

const DEBOUNCE_MS = 250;

interface UseSearchInput {
  client: PlacesClient;
  onSelectCell: (cell: CellId) => void;
  onSelectPlace: (point: LatLng) => void;
}

export function useSearch({
  client,
  onSelectCell,
  onSelectPlace,
}: UseSearchInput) {
  const online = useOnline();
  const onlineRef = useRef(online);
  onlineRef.current = online;
  const [query, setQueryValue] = useState("");
  const [state, setState] = useState<SearchState>(IDLE);
  const [active, setActive] = useState(0);
  const [dismissed, setDismissed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const tokenRef = useRef<string | null>(null);
  const requestRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);
  const timerRef = useRef<number | null>(null);

  const setQuery = useCallback((value: string) => {
    setQueryValue(value);
    setDismissed(false);
  }, []);

  useEffect(() => {
    const intent = classifySearch(query);
    const id = ++requestRef.current;
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    abortRef.current?.abort();
    abortRef.current = null;

    if (intent.kind === "cell") {
      tokenRef.current = null;
      setState({ status: "results", results: [cellResult(intent)] });
      setActive(0);
      return;
    }
    if (intent.kind !== "place") {
      tokenRef.current = null;
      setState(IDLE);
      return;
    }
    if (!onlineRef.current) {
      setState({ status: "offline", results: [] });
      return;
    }

    const token = tokenRef.current ?? newSessionToken();
    tokenRef.current = token;
    const controller = new AbortController();
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      abortRef.current = controller;
      setState({ status: "loading", results: [] });
      void client.suggest(intent.query, token, controller.signal).then(
        (suggestions) => {
          if (requestRef.current !== id) return;
          abortRef.current = null;
          if (suggestions.length === 0) {
            setState({ status: "empty", results: [] });
            return;
          }
          setState({
            status: "results",
            results: suggestions.map(placeResult),
          });
          setActive(0);
        },
        (error: unknown) => {
          if (requestRef.current !== id) return;
          abortRef.current = null;
          if (error instanceof DOMException && error.name === "AbortError") {
            return;
          }
          setState({
            status: onlineRef.current ? "error" : "offline",
            results: [],
          });
        },
      );
    }, DEBOUNCE_MS);

    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      controller.abort();
    };
  }, [query, attempt, client]);

  const dismiss = useCallback(() => {
    requestRef.current += 1;
    abortRef.current?.abort();
    abortRef.current = null;
    setDismissed(true);
  }, []);

  const reopen = useCallback(() => {
    setDismissed(false);
    if (state.status !== "results") {
      setAttempt((count) => count + 1);
    }
  }, [state.status]);

  const retry = useCallback(() => {
    setDismissed(false);
    setAttempt((count) => count + 1);
  }, []);

  const choose = useResultChoice({
    client,
    results: state.results,
    onlineRef,
    tokenRef,
    requestRef,
    abortRef,
    onState: setState,
    onSelectCell,
    onSelectPlace,
    dismiss,
  });

  const isOpen = !dismissed && state.status !== "idle";

  return {
    query,
    setQuery,
    state,
    active,
    setActive,
    isOpen,
    dismiss,
    reopen,
    retry,
    choose,
  };
}
