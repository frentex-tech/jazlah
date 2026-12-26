import * as L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { Copy } from "@/content/customer";
import type { Move, PickerView } from "./MapPicker";

export function leafletView(
  node: HTMLElement,
  center: L.LatLngLiteral,
  move: Move,
  t: Copy,
  preview: boolean,
): PickerView {
  const map = L.map(node, {
    attributionControl: false,
    zoomControl: false,
    zoomAnimation: false,
    markerZoomAnimation: false,
    fadeAnimation: false,
    maxZoom: 19,
    minZoom: 2,
  }).setView(center, 12);
  L.control.zoom({ zoomInTitle: t.zoomIn, zoomOutTitle: t.zoomOut }).addTo(map);
  if (preview) {
    // An offline grid keeps the gallery interactive without requesting map tiles.
    class OfflineGrid extends L.GridLayer {
      protected createTile() {
        return L.DomUtil.create("div", "border border-white bg-surface-muted");
      }
    }
    new OfflineGrid({ tileSize: 64 }).addTo(map);
  } else
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
    }).addTo(map);
  const icon = L.divIcon({
    className: "rounded-full border-4 border-white bg-primary",
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  });
  const pin = L.marker(center, { icon, draggable: true, title: t.location });
  const select = ({ lat, lng }: L.LatLng) =>
    move({ latitude: lat, longitude: lng });
  map.on("click", (e) => select(e.latlng));
  pin.on("dragend", () => select(pin.getLatLng()));
  return {
    show: ({ latitude, longitude }) => {
      const pos = L.latLng(latitude, longitude);
      map.panTo(pos, { animate: false });
      pin.setLatLng(pos);
      if (!map.hasLayer(pin)) pin.addTo(map);
    },
    look: ({ latitude, longitude }) => {
      pin.remove();
      map.panTo(L.latLng(latitude, longitude), { animate: false });
    },
    destroy: () => map.remove(),
  };
}
