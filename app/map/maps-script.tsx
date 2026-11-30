import { mapsApiKey } from "../config";

/** Loads the Maps SDK only on map surfaces, never on the landing page. */
export function MapsScript() {
  return (
    <script
      async
      src={`https://maps.googleapis.com/maps/api/js?key=${mapsApiKey}&v=weekly&loading=async`}
    />
  );
}
