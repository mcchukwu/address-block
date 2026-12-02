import { useParams, type MetaFunction } from "react-router";
import { brand } from "../brand";
import { decodeCellCode } from "../map/cell-url";
import { MapScreen } from "../map/screen";
import { NotFoundPage } from "../not-found/not-found-page";

export const meta: MetaFunction = ({ params }) => {
  const code = params.code;
  if (code === undefined || code === "map" || decodeCellCode(code) !== null) {
    return [
      { title: brand.name },
      { name: "description", content: brand.tagline },
    ];
  }
  return [
    { title: `${brand.name}: Page not found` },
    { name: "robots", content: "noindex" },
  ];
};

export default function MapRoute() {
  const { code } = useParams();
  const mapCode = code === "map" ? undefined : code;

  if (mapCode !== undefined && decodeCellCode(mapCode) === null) {
    return <NotFoundPage />;
  }

  return <MapScreen code={mapCode} />;
}
