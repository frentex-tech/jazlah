import { useEffect, useRef, useState } from "react";
import { importLibrary, setOptions } from "@googlemaps/js-api-loader";
import type { Copy } from "@/content/customer";

const key = process.env.NEXT_PUBLIC_GOOGLE_MAPS_WEB_KEY;
let configured = false;
export function MapPin({
  t,
  lat,
  lng,
  move,
}: {
  t: Copy;
  lat: number;
  lng: number;
  move: (lat: number, lng: number) => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(!key);
  const [view, setView] = useState<{
    map: google.maps.Map;
    marker: google.maps.Marker;
  }>();
  useEffect(() => {
    if (!key || !host.current) return;
    const node = host.current;
    let live = true;
    const listeners: google.maps.MapsEventListener[] = [];
    if (!configured) {
      setOptions({ key });
      configured = true;
    }
    async function init() {
      const [{ Map }, { Marker }] = await Promise.all([
        importLibrary("maps"),
        importLibrary("marker"),
      ]);
      if (!live) return;
      const map = new Map(node, {
        center: { lat: 24.7136, lng: 46.6753 },
        zoom: 12,
        streetViewControl: false,
        mapTypeControl: false,
      });
      const marker = new Marker({ map, draggable: true });
      const select = (event: google.maps.MapMouseEvent) => {
        if (event.latLng) move(event.latLng.lat(), event.latLng.lng());
      };
      listeners.push(
        map.addListener("click", select),
        marker.addListener("dragend", select),
      );
      setView({ map, marker });
    }
    init().catch(() => {
      if (live) setFailed(true);
    });
    return () => {
      live = false;
      listeners.forEach((l) => l.remove());
      node.replaceChildren();
    };
  }, [move]);
  useEffect(() => {
    if (view && Number.isFinite(lat) && Number.isFinite(lng)) {
      view.map.panTo({ lat, lng });
      view.marker.setPosition({ lat, lng });
    }
  }, [lat, lng, view]);
  return failed ? (
    <p className="rounded-md bg-sand p-s12">{t.fallback}</p>
  ) : (
    <>
      <p>{t.pin}</p>
      <div ref={host} className="h-s256 rounded-md bg-sand" />
    </>
  );
}
