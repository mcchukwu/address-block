import { useParams } from "react-router";
import { MapScreen } from "../map/screen";

export default function MapRoute() {
  const { code } = useParams();
  return <MapScreen code={code === "map" ? undefined : code} />;
}
