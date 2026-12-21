"use client";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button, Sheet, Skeleton } from "@jazlah/ui";
import { MapPinIcon, CaretDownIcon } from "@jazlah/icons";
import { store } from "@/content/store";
import { customer } from "@/content/customer";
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
    [adding, setAdding] = useState(false);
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
    : cities.data?.cities.map((value) => ({ value, label: value }));
  const label = me.data
    ? options?.find((o) => o.value === selected)?.label
    : me.data === null
      ? selected
      : "";
  const list = me.data ? addresses : cities;
  function close() {
    setOpen(false);
    setAdding(false);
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
        className="w-full max-w-full border border-current bg-transparent px-s12 py-s6 text-start text-web-sm hover:underline"
        onClick={() => setOpen(true)}
      >
        <span className="flex items-center gap-s8">
          <MapPinIcon aria-hidden className="shrink-0" size={22} />
          <span className="line-clamp-2 flex-1 break-words">
            {label ? t.to + ": " + label : t.choose}
          </span>
          <CaretDownIcon aria-hidden className="shrink-0" size={22} />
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
              {me.error || list.error ? (
                <>
                  <p role="alert">{c.error}</p>
                  <Button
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
