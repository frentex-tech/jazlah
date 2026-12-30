"use client";
import { useEffect, useRef, useState } from "react";
import type { components } from "@jazlah/api-client";
import type { Copy } from "@/content/customer";
import { Link, RequiredMark } from "@jazlah/ui";

export type Point = components["schemas"]["GeoPointDto"];
export type PickerView = {
  /** Puts the pin on a chosen place. */
  show: (point: Point) => void;
  /** Moves the map only: nothing is chosen yet, so no pin. */
  look: (point: Point) => void;
  destroy: () => void;
};
export type Move = (point: Point) => void;
const key = process.env.NEXT_PUBLIC_GOOGLE_MAPS_WEB_KEY;
// Where the map opens when nothing says which city: Makkah.
const center = { lat: 21.4225, lng: 39.8262 };
let configured = false;
async function googleView(
  node: HTMLElement,
  move: Move,
  apiKey: string,
  signal: AbortSignal,
): Promise<PickerView | undefined> {
  const { importLibrary, setOptions } =
    await import("@googlemaps/js-api-loader");
  if (!configured) {
    setOptions({ key: apiKey });
    configured = true;
  }
  const [{ Map }, { Marker }] = await Promise.all([
    importLibrary("maps"),
    importLibrary("marker"),
  ]);
  if (signal.aborted) return;
  const map = new Map(node, {
    center,
    zoom: 12,
    streetViewControl: false,
    mapTypeControl: false,
  });
  const marker = new Marker({ map, draggable: true });
  const select = (e: google.maps.MapMouseEvent) => {
    if (e.latLng) move({ latitude: e.latLng.lat(), longitude: e.latLng.lng() });
  };
  const events = [
    map.addListener("click", select),
    marker.addListener("dragend", select),
  ];
  return {
    show: ({ latitude: lat, longitude: lng }) => {
      map.panTo({ lat, lng });
      marker.setPosition({ lat, lng });
    },
    look: ({ latitude: lat, longitude: lng }) => {
      marker.setPosition(null);
      map.panTo({ lat, lng });
    },
    destroy: () => {
      events.forEach((e) => e.remove());
      marker.setMap(null);
    },
  };
}

export function MapPicker({
  t,
  point,
  near,
  move,
  preview = false,
  optional = false,
}: {
  t: Copy;
  point?: Point;
  /** What to show before a place is picked: the chosen city. */
  near?: Point;
  move: Move;
  preview?: boolean;
  optional?: boolean;
}) {
  const host = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<PickerView>();
  const [provider, setProvider] = useState<
    "google" | "osm" | "preview" | "failed"
  >();
  useEffect(() => {
    const node = host.current;
    if (!node) return;
    const controller = new AbortController();
    let active: PickerView | undefined;
    async function init(node: HTMLDivElement) {
      if (key && !preview) {
        try {
          active = await googleView(node, move, key, controller.signal);
          if (active) {
            setProvider("google");
            setView(active);
            return;
          }
        } catch {
          if (!controller.signal.aborted) node.replaceChildren();
        }
      }
      if (controller.signal.aborted) return;
      const { leafletView } = await import("./leafletView");
      if (controller.signal.aborted) return;
      active = leafletView(node, center, move, t, preview);
      setProvider(preview ? "preview" : "osm");
      setView(active);
    }
    init(node).catch(() => {
      if (!controller.signal.aborted) setProvider("failed");
    });
    return () => {
      controller.abort();
      active?.destroy();
      node.replaceChildren();
    };
  }, [move, preview, t]);
  useEffect(() => {
    if (point) view?.show(point);
    else if (near) view?.look(near);
  }, [point, near, view]);
  return (
    <div className="grid gap-s8">
      <p className="font-medium">
        {t.location}
        {!optional && <RequiredMark text={t.required} />}
      </p>
      <p className="text-web-sm">
        {provider === "failed" ? t.unavailable : t.pin}
      </p>
      <div
        ref={host}
        data-provider={provider}
        role="group"
        aria-label={t.location}
        className={
          provider === "failed"
            ? "hidden"
            : "relative isolate h-s256 overflow-hidden rounded-card bg-surface-muted"
        }
      />
      {provider === "osm" && (
        <Link
          className="text-web-sm text-ink underline"
          href="https://www.openstreetmap.org/copyright"
          target="_blank"
          rel="noopener noreferrer"
        >
          {t.attribution}
        </Link>
      )}
    </div>
  );
}
