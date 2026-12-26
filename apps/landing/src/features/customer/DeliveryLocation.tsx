"use client";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Badge, Button, Sheet, Skeleton } from "@jazlah/ui";
import { MapPinIcon, CaretDownIcon, CheckIcon, CrosshairIcon } from "@jazlah/icons";
import { store } from "@/content/store";
import { landing } from "@/content/landing";
import { toast } from "@/components/toast";
import { customer } from "@/content/customer";
import { cityName } from "@/cities";
import { useBff } from "@/client";
import type { Locale } from "@/site";
import { AddressForm, type Address } from "./Addresses";
import { deliverTo } from "./deliverTo";
import { useAddresses, useDeliveryChoice } from "./deliveryChoice";

export function DeliveryLocation({ lang }: { lang: Locale }) {
  const t = store[lang],
    c = customer[lang],
    request = useBff();
  const { me, value: chosen, city, choose: remember } = useDeliveryChoice();
  const [open, setOpen] = useState(false),
    [adding, setAdding] = useState(false),
    [locating, setLocating] = useState(false),
    [problem, setProblem] = useState("");
  const cities = useQuery({
    queryKey: ["public", "cities"],
    enabled: open && me.data === null,
    queryFn: ({ signal }) =>
      request("/v1/public/coverage/cities", "get", { signal }),
  });
  const addresses = useAddresses(!!me.data);
  const saved = me.data ? (addresses.data?.items ?? []) : [];
  // Checkout delivers to this same address.
  const address = deliverTo(saved, chosen);
  const place = (a: Address) =>
    [cityName(a.city ?? "", lang), a.district].filter(Boolean).join(lang === "ar" ? "، " : ", ");
  const selected = me.data ? address?.id : chosen;
  const label = me.data
    ? address
      ? address.label + (lang === "ar" ? "، " : ", ") + (address.district || cityName(address.city ?? "", lang))
      : cityName(city, lang)
    : me.data === null
      ? cityName(chosen, lang)
      : "";
  const options = me.data
    ? saved.map((a) => ({ value: a.id, label: a.label, detail: place(a), out: !a.isCovered }))
    : cities.data?.cities.map((value) => ({ value, label: cityName(value, lang), detail: "", out: false }));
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
    remember(value);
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
              city={city}
              inSheet
              close={(added) => {
                setAdding(false);
                if (!added) return;
                void addresses.refetch();
                if (added.isCovered) choose(added.id);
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
                    className="place-option"
                    key={o.value}
                    disabled={o.out}
                    aria-pressed={selected === o.value}
                    onClick={() => choose(o.value)}
                  >
                    <span className="flex items-center gap-s12">
                      <MapPinIcon aria-hidden size={22} className="shrink-0 text-primary" />
                      <span className="min-w-0 flex-1">
                        <span className="block font-bold">{o.label}</span>
                        {o.detail && <span className="block text-web-sm text-ink-2">{o.detail}</span>}
                      </span>
                      {o.out && <Badge>{c.outside}</Badge>}
                      {selected === o.value && <CheckIcon aria-hidden size={20} weight="bold" className="shrink-0 text-primary" />}
                    </span>
                  </Button>
                ))
              ) : (
                <p>{!me.data ? t.empty : city ? c.useCity : c.emptyHint}</p>
              )}
              {me.data && (
                <Button className={saved.length ? "action-outline w-full" : "action-primary w-full"} onClick={() => setAdding(true)}>
                  {c.add}
                </Button>
              )}
            </div>
          )}
        </Sheet>
      )}
    </>
  );
}
