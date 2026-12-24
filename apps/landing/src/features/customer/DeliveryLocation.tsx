"use client";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button, Sheet, Skeleton } from "@jazlah/ui";
import { MapPinIcon, CaretDownIcon, CrosshairIcon } from "@jazlah/icons";
import { store } from "@/content/store";
import { landing } from "@/content/landing";
import { toast } from "@/components/toast";
import { customer } from "@/content/customer";
import { cityName } from "@/cities";
import { useBff } from "@/client";
import type { Locale } from "@/site";
import { useMe } from "./session";
import { AddressForm } from "./Addresses";

export function DeliveryLocation({ lang }: { lang: Locale }) {
  const t = store[lang],
    c = customer[lang],
    me = useMe(),
    request = useBff();
  const [open, setOpen] = useState(false),
    [adding, setAdding] = useState(false),
    [locating, setLocating] = useState(false),
    [problem, setProblem] = useState("");
  const key = "jazla.delivery.v1." + (me.data?.userId ?? "guest");
  const [choice, setChoice] = useState({ key: "", value: "" });
  useEffect(() => {
    function sync() {
      try {
        setChoice({ key, value: localStorage.getItem(key) ?? "" });
      } catch {
        /* Private browsing */
      }
    }
    sync();
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [key]);
  const selected = choice.key === key ? choice.value : "";
  const cities = useQuery({
    queryKey: ["cities"],
    enabled: open && me.data === null,
    queryFn: ({ signal }) =>
      request("/v1/public/coverage/cities", "get", { signal }),
  });
  const addresses = useQuery({
    queryKey: ["delivery-addresses", me.data?.userId],
    enabled: !!me.data && (open || !!selected),
    queryFn: ({ signal }) =>
      request("/v1/customer/addresses", "get", { signal }),
  });
  const options = me.data
    ? addresses.data?.items.map((a) => ({
        value: a.id,
        label: [a.city, a.district].filter(Boolean).join(lang === "ar" ? "، " : ", ") || a.label,
      }))
    : cities.data?.cities.map((value) => ({ value, label: cityName(value, lang) }));
  const label = me.data
    ? options?.find((o) => o.value === selected)?.label
    : me.data === null
      ? cityName(selected, lang)
      : "";
  const list = me.data ? addresses : cities;
  const failed = !!(me.error || list.error);
  function close() {
    setOpen(false);
    setAdding(false);
    setProblem("");
  }
  // The browser asks for permission only after this button is pressed.
  function locate() {
    if (!navigator.geolocation) return setProblem(c.noAccess);
    setProblem("");
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        try {
          const found = await request("/v1/public/coverage/check", "get", {
            query: new URLSearchParams({
              lat: String(coords.latitude),
              lng: String(coords.longitude),
            }),
          });
          const city = found.covered ? found.zone?.city : "";
          if (city) {
            choose(city);
            toast({ text: c.located + " " + cityName(city, lang) });
          } else setProblem(c.notCovered);
        } catch {
          setProblem(c.error);
        } finally {
          setLocating(false);
        }
      },
      () => {
        setLocating(false);
        setProblem(c.noAccess);
      },
      { timeout: 10000 },
    );
  }
  function choose(value: string) {
    setChoice({ key, value });
    try {
      localStorage.setItem(key, value);
      window.dispatchEvent(new StorageEvent("storage", { key, newValue: value }));
    } catch {
      /* Retain in memory */
    }
    close();
  }
  return (
    <>
      <Button
        data-testid="delivery-location"
        className="max-w-anchor shrink-0 rounded-control bg-transparent px-s8 text-start text-web-sm font-semibold hover:bg-primary-soft lg:max-w-none"
        onClick={() => setOpen(true)}
      >
        <span className="flex items-center gap-s6">
          <MapPinIcon aria-hidden weight="fill" className="shrink-0 text-primary" size={20} />
          <span className="min-w-0 truncate">
            <span className="sr-only">{label ? t.to : t.choose} </span>
            {label || landing[lang].setPlace}
          </span>
          <CaretDownIcon aria-hidden className="shrink-0" size={14} />
        </span>
      </Button>
      {open && (
        <Sheet
          label={adding ? c.add : t.choose}
          close={t.close}
          onDismiss={close}
        >
          {adding ? (
            <AddressForm
              t={c}
              address={null}
              inSheet
              close={(saved) => {
                setAdding(false);
                if (saved) void addresses.refetch();
              }}
            />
          ) : (
            <div className="grid gap-s12">
              {me.data === null && (
                <div>
                  <Button className="action-primary w-full" loading={locating} onClick={locate}>
                    <span className="flex items-center justify-center gap-s8">
                      <CrosshairIcon aria-hidden size={22} />
                      {c.gps}
                    </span>
                  </Button>
                  <p className="mt-s8 text-center text-web-sm text-ink-2">{c.gpsHint}</p>
                </div>
              )}
              {problem && !(failed && problem === c.error) && (
                <p role="alert" className="rounded-control bg-primary-soft p-s12 text-web-sm font-medium text-danger">
                  {problem}
                </p>
              )}
              {failed ? (
                <>
                  <p role="alert" className="rounded-control bg-primary-soft p-s12 text-web-sm font-medium text-danger">{t.placesFailed}</p>
                  <Button
                    variant="secondary"
                    onClick={() => (me.error ? me.refetch() : list.refetch())}
                  >
                    {c.retry}
                  </Button>
                </>
              ) : list.isPending ? (
                <Skeleton />
              ) : options?.length ? (
                options.map((o) => (
                  <Button
                    variant="secondary"
                    key={o.value}
                    aria-pressed={selected === o.value}
                    onClick={() => choose(o.value)}
                  >
                    {o.label}
                  </Button>
                ))
              ) : (
                <p>{t.empty}</p>
              )}
              {me.data && (
                <Button onClick={() => setAdding(true)}>{c.add}</Button>
              )}
            </div>
          )}
        </Sheet>
      )}
    </>
  );
}
