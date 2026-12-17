"use client";

import { PDO_MAP_STYLE as style } from "@/content/maps/pdo";
import type {
  DataDrivenPropertyValueSpecification,
  FilterSpecification,
} from "maplibre-gl";
import { Layer, Source } from "react-map-gl/maplibre";

import type { PdoAreas } from "./usePdoAreas";

type Props = {
  areas: PdoAreas | null;
  visibleIds: string[] | null;
  selectedId: string | null;
  secondarySelectedId?: string | null;
  secondarySelectedColor?: string;
  color?: DataDrivenPropertyValueSpecification<string>;
};

export function PdoLayers({
  areas,
  visibleIds,
  selectedId,
  color,
  secondarySelectedId = null,
  secondarySelectedColor = "#2563eb",
}: Props) {
  const filter: FilterSpecification =
    visibleIds === null
      ? ["has", "pdoid"]
      : ["in", ["get", "pdoid"], ["literal", visibleIds]];
  const selected: FilterSpecification = [
    "==",
    ["get", "pdoid"],
    selectedId ?? "",
  ];
  return (
    <>
      {areas && (
        <Source id="pdo-areas-source" type="geojson" data={areas}>
          <Layer
            id="pdo-area"
            type="fill"
            filter={filter}
            paint={{
              "fill-color": color ?? style.polygonColor,
              "fill-opacity": style.polygonOpacity,
            }}
          />
          <Layer
            id="pdo-outline"
            type="line"
            filter={filter}
            paint={{
              "line-color": style.outlineColor,
              "line-width": style.outlineWidth,
            }}
          />
          <Layer
            id="pdo-selected"
            type="line"
            filter={selected}
            paint={{
              "line-color": style.selectedColor,
              "line-width": style.selectedOutlineWidth,
            }}
          />
          <Layer
            id="pdo-secondary-selected"
            type="line"
            filter={["==", ["get", "pdoid"], secondarySelectedId ?? ""]}
            paint={{
              "line-color": secondarySelectedColor,
              "line-width": style.selectedOutlineWidth,
            }}
          />
        </Source>
      )}
    </>
  );
}
