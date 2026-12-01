import type { LatLng } from "../map/types";
import { createRecentCache } from "./place-cache";

const AUTOCOMPLETE_URL =
  "https://places.googleapis.com/v1/places:autocomplete";
const AUTOCOMPLETE_FIELDS = [
  "suggestions.placePrediction.placeId",
  "suggestions.placePrediction.text",
  "suggestions.placePrediction.structuredFormat",
].join(",");

export interface PlaceSuggestion {
  placeId: string;
  label: string;
  detail: string;
}

export interface PlacesClient {
  suggest: (
    query: string,
    sessionToken: string,
    signal?: AbortSignal,
  ) => Promise<PlaceSuggestion[]>;
  resolve: (
    placeId: string,
    sessionToken: string,
    signal?: AbortSignal,
  ) => Promise<LatLng>;
}

interface AutocompleteResponse {
  suggestions?: Array<{
    placePrediction?: {
      placeId?: string;
      text?: { text?: string };
      structuredFormat?: {
        mainText?: { text?: string };
        secondaryText?: { text?: string };
      };
    };
  }>;
}

interface PlaceResponse {
  location?: { latitude?: number; longitude?: number };
}

function placeUrl(placeId: string, sessionToken: string): string {
  return `https://places.googleapis.com/v1/places/${encodeURIComponent(
    placeId,
  )}?sessionToken=${encodeURIComponent(sessionToken)}`;
}

async function readJson<T>(response: Response): Promise<T> {
  if (!response.ok) {
    throw new Error(`Places request failed with ${response.status}`);
  }
  return (await response.json()) as T;
}

function toSuggestion(
  prediction: NonNullable<
    NonNullable<AutocompleteResponse["suggestions"]>[number]["placePrediction"]
  >,
): PlaceSuggestion | null {
  const placeId = prediction.placeId;
  const label =
    prediction.structuredFormat?.mainText?.text ?? prediction.text?.text;
  if (!placeId || !label) {
    return null;
  }
  return {
    placeId,
    label,
    detail: prediction.structuredFormat?.secondaryText?.text ?? "",
  };
}

export function createPlacesClient(
  apiKey: string,
  fetchImpl: typeof fetch = fetch,
  onRequest: (surface: "suggest" | "resolve") => void = () => undefined,
): PlacesClient {
  const cache = createRecentCache<PlaceSuggestion[]>(5);

  return {
    suggest: async (query, sessionToken, signal) => {
      const input = query.trim();
      const key = input.toLowerCase();
      const cached = cache.get(key);
      if (cached !== undefined) {
        return cached;
      }
      onRequest("suggest");
      const response = await fetchImpl(AUTOCOMPLETE_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Goog-Api-Key": apiKey,
          "X-Goog-FieldMask": AUTOCOMPLETE_FIELDS,
        },
        body: JSON.stringify({
          input,
          sessionToken,
          languageCode: "en",
        }),
        signal,
      });
      const data = await readJson<AutocompleteResponse>(response);
      const suggestions = (data.suggestions ?? [])
        .map((suggestion) =>
          suggestion.placePrediction
            ? toSuggestion(suggestion.placePrediction)
            : null,
        )
        .filter((suggestion): suggestion is PlaceSuggestion =>
          suggestion !== null,
        );
      cache.set(key, suggestions);
      return suggestions;
    },
    resolve: async (placeId, sessionToken, signal) => {
      onRequest("resolve");
      const response = await fetchImpl(placeUrl(placeId, sessionToken), {
        headers: {
          "X-Goog-Api-Key": apiKey,
          "X-Goog-FieldMask": "location",
        },
        signal,
      });
      const data = await readJson<PlaceResponse>(response);
      const latitude = data.location?.latitude;
      const longitude = data.location?.longitude;
      if (
        typeof latitude !== "number" ||
        typeof longitude !== "number" ||
        !Number.isFinite(latitude) ||
        !Number.isFinite(longitude)
      ) {
        throw new Error("Place has no location.");
      }
      return { lat: latitude, lng: longitude };
    },
  };
}
