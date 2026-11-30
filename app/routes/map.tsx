import { useParams } from "react-router";
import { MapScreen } from "../map/screen";
import { MapsScript } from "../map/maps-script";

export default function MapRoute() {
  const { code } = useParams();
  return (
    <>
      <MapsScript />
      <MapScreen code={code === "map" ? undefined : code} />
    </>
  );
}
