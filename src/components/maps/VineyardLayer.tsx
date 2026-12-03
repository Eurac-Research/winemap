"use client";

import { useEffect } from "react";
import { BOUNDARY_OVERLAYS, boundaryCasingId } from "@/content/maps/boundaries";
import {
  cogProtocol,
  setColorFunction,
} from "@geomatico/maplibre-cog-protocol";
import maplibregl from "maplibre-gl";
import { useMap } from "react-map-gl/maplibre";

const SOURCE_ID = "vineyards-source";
const LAYER_ID = "vineyards-layer";
export const VINEYARDS_MIN_ZOOM = 7;
const URL =
  "https://pub-7fe518f63b9f4e28b80569979cc136fc.r2.dev/europe_vineyards_100m.tiff";

maplibregl.addProtocol("cog", cogProtocol);

export function vineyardOverlay(zoom: number, visibleIds: readonly string[]) {
  const disabled =
    zoom < VINEYARDS_MIN_ZOOM && !visibleIds.includes("vineyards");
  return {
    id: "vineyards",
    label: "Vineyards",
    disabled,
    disabledHint: disabled
      ? "Zoom further in to activate vineyards."
      : undefined,
  };
}

export function VineyardLayer({ visible }: { visible: boolean }) {
  const { current } = useMap();
  useEffect(() => {
    const map = current?.getMap();
    if (!map || !visible) return;

    setColorFunction(URL, (pixel, color) => {
      // The mask contains 1 for vineyards and -9999 for NoData.
      color.set(pixel[0] === 1 ? [103, 128, 79, 255] : [0, 0, 0, 0]);
    });
    const syncLayer = () => {
      if (!map.isStyleLoaded() || map.getLayer(LAYER_ID)) return;
      if (!map.getSource(SOURCE_ID)) {
        map.addSource(SOURCE_ID, {
          type: "raster",
          url: `cog://${URL}`,
          tileSize: 256,
        });
      }
      // Keep the vineyard mask below indicators and reference boundaries.
      const foregroundIds = new Set([
        "environment-raster-layer",
        "pdo-area",
        "pdo-outline",
        "pdo-selected",
        ...BOUNDARY_OVERLAYS.map((overlay) => boundaryCasingId(overlay.id)),
      ]);
      const beforeId = map
        .getStyle()
        .layers.find((layer) => foregroundIds.has(layer.id))?.id;
      map.addLayer(
        {
          id: LAYER_ID,
          type: "raster",
          source: SOURCE_ID,
          minzoom: VINEYARDS_MIN_ZOOM,
          paint: {
            "raster-opacity": 0.9,
            "raster-resampling": "nearest",
            "raster-fade-duration": 0,
          },
        },
        beforeId,
      );
    };
    map.on("load", syncLayer);
    map.on("style.load", syncLayer);
    syncLayer();
    return () => {
      map.off("load", syncLayer);
      map.off("style.load", syncLayer);
      try {
        if (map.getLayer(LAYER_ID)) map.removeLayer(LAYER_ID);
        if (map.getSource(SOURCE_ID)) map.removeSource(SOURCE_ID);
      } catch {
        // The map may already have been disposed during a basemap remount.
      }
    };
  }, [current, visible]);
  return null;
}
