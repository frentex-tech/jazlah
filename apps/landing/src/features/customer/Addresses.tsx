import { useState, useEffect, useCallback, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import type { components } from "@jazlah/api-client";
import { BffError, useBff } from "@/client";
import { customer, type Copy } from "@/content/customer";
import type { Locale } from "@/site";
import {
  Button,
  Card,
  EmptyState,
  Dialog,
  Skeleton,
  Badge,
  Select,
  TextField,
  Textarea,
} from "@jazlah/ui";
import { MapPinIcon, PlusIcon } from "@jazlah/icons";
import { cityCentre } from "@/cities";
import { MapPicker, type Point } from "./MapPicker";
import { useAddresses } from "./deliveryChoice";
import { message } from "./session";

export type Address = components["schemas"]["CustomerAddressResponseDto"];
const path = "/v1/customer/addresses";

export function Addresses({ lang }: { lang: Locale }) {
  const t = customer[lang],
    request = useBff();
  const list = useAddresses();
  const [editor, edit] = useState<Address | null>(),
    [remove, confirm] = useState<Address>();
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function update(id: string, deleting = false) {
    setBusy(true);
    setError("");
    try {
      if (deleting)
        await request("/v1/customer/addresses/{id}", "delete", { id });
      else await request("/v1/customer/addresses/{id}/default", "post", { id });
      await list.refetch();
    } catch (e) {
      if (e instanceof BffError && e.status === 404) await list.refetch();
      else setError(message(e, t));
    } finally {
      setBusy(false);
      confirm(undefined);
    }
  }
  if (editor !== undefined)
    return (
      <Card>
        <AddressForm
          address={editor}
          t={t}
          close={(saved) => {
            edit(undefined);
            if (saved) void list.refetch();
          }}
        />
      </Card>
    );
  if (list.isPending) return <Skeleton />;
  if (list.error)
    return (
      <>
        <p role="alert">{message(list.error, t)}</p>
        <Button onClick={() => list.refetch()}>{t.retry}</Button>
      </>
    );
  const none = !list.data.items.length;
  const add = (
    <Button
      className={none ? "action-primary" : "add-tile"}
      onClick={() => {
        setError("");
        edit(null);
      }}
    >
      <span className="flex items-center gap-s8">
        {!none && <PlusIcon aria-hidden size={20} weight="bold" />}
        {t.add}
      </span>
    </Button>
  );
  return (
    <div className="grid gap-s20">
      {error && <p role="alert">{error}</p>}
      {none ? (
        <Card>
          <EmptyState
            icon={<MapPinIcon size={40} />}
            heading="h2"
            title={t.empty}
            description={t.emptyHint}
            action={add}
          />
        </Card>
      ) : (
        <div className="grid gap-s16 md:grid-cols-2">
          {list.data.items.map((a) => (
            <section
              key={a.id}
              className="flex flex-col gap-s8 rounded-card border border-border bg-surface p-s16 md:p-s20"
            >
              <div className="flex flex-wrap justify-between gap-s8">
                <h2 className="display flex min-w-0 items-center gap-s8 break-words text-web-xl text-ink">
                  <MapPinIcon aria-hidden size={24} className="shrink-0 text-primary" />
                  {a.label}
                </h2>
                {a.isDefault && <Badge>{t.default}</Badge>}
              </div>
              <p className="break-words">
                {[a.city, a.district, a.street, a.building]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
              <p className={`text-web-sm font-medium ${a.isCovered ? "text-success" : "text-danger"}`}>
                {a.isCovered ? t.inside : t.outside}
              </p>
              {a.isLocked && <p>{t.locked}</p>}
              <div className="mt-auto flex flex-wrap items-center gap-x-s16 border-t border-border pt-s8 text-web-sm">
                {!a.isDefault && (
                  <Button className="font-semibold text-primary hover:underline" disabled={busy} onClick={() => update(a.id)}>
                    {t.set}
                  </Button>
                )}
                <Button
                  className="text-ink hover:underline"
                  disabled={busy || a.isLocked}
                  onClick={() => edit(a)}
                >
                  {t.edit}
                </Button>
                <Button
                  className="text-ink-2 hover:text-danger hover:underline"
                  disabled={busy || a.isLocked}
                  onClick={() => confirm(a)}
                >
                  {t.remove}
                </Button>
              </div>
            </section>
          ))}
          {add}
        </div>
      )}
      {remove && (
        <Dialog
          label={t.remove}
          close={t.cancel}
          onDismiss={() => confirm(undefined)}
          action={
            <Button variant="danger" loading={busy} onClick={() => update(remove.id, true)}>
              {t.remove}
            </Button>
          }
        >
          <p>{remove.label}</p>
        </Dialog>
      )}
    </div>
  );
}
export function AddressForm({
  address: a,
  t,
  close,
  city: startCity = "",
  inSheet = false,
}: {
  address: Address | null;
  t: Copy;
  close: (saved?: Address) => void;
  /** A city already chosen elsewhere: the map opens there. */
  city?: string;
  inSheet?: boolean;
}) {
  const request = useBff();
  const cities = useQuery({
    queryKey: ["public", "cities"],
    queryFn: ({ signal }) =>
      request("/v1/public/coverage/cities", "get", { signal }),
  });
  const text = z.string().trim().max(100, t.invalid);
  const schema = z.object({
    label: z.string().trim().min(1, t.required).max(30, t.invalid),
    district: text.min(1, t.required),
    street: text,
    city: text,
    building: text,
    driverInstructions: z.string().trim().max(300, t.invalid),
  });
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    setError,
    formState: { errors, isSubmitting, isDirty },
  } = useForm({
    mode: "onTouched",
    resolver: zodResolver(schema),
    defaultValues: {
      label: a?.label ?? "",
      city: a?.city ?? startCity,
      district: a?.district ?? "",
      street: a?.street ?? "",
      building: a?.building ?? "",
      driverInstructions: a?.driverInstructions ?? "",
    },
  });
  const [selected, setSelected] = useState<Point | undefined>(a?.location);
  const [denied, setDenied] = useState(false);
  const revision = useRef(0);
  const move = useCallback((value: Point) => {
    revision.current++;
    setDenied(false);
    setSelected(value);
  }, []);
  function locate() {
    const id = ++revision.current;
    if (!navigator.geolocation) return setDenied(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (id === revision.current)
          move({ latitude: coords.latitude, longitude: coords.longitude });
      },
      () => {
        if (id === revision.current) setDenied(true);
      },
      { timeout: 10000 },
    );
  }
  const point = selected ? selected.latitude + "," + selected.longitude : "";
  const [stable, setStable] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setStable(point), 350);
    return () => clearTimeout(timer);
  }, [point]);
  const coverage = useQuery({
    queryKey: ["coverage", point],
    enabled: !!point && stable === point,
    queryFn: ({ signal }) =>
      request("/v1/public/coverage/check", "get", {
        signal,
        query: new URLSearchParams({
          lat: String(selected?.latitude),
          lng: String(selected?.longitude),
        }),
      }),
  });
  // The pin decides the city; choosing another city asks for a new pin there.
  const pinCity = coverage.data?.covered ? coverage.data.zone?.city : undefined;
  useEffect(() => {
    if (pinCity) setValue("city", pinCity);
  }, [pinCity, setValue]);
  const cityField = register("city", {
    onChange: (e: { target: { value: string } }) => {
      if (pinCity && e.target.value !== pinCity) {
        revision.current++;
        setSelected(undefined);
      }
    },
  });
  const submit = handleSubmit(async (fields) => {
    if (
      !selected ||
      !coverage.data ||
      coverage.error ||
      point !== stable ||
      coverage.isFetching
    )
      return;
    const body = {
      ...fields,
      location: selected,
    };
    try {
      close(
        a
          ? await request("/v1/customer/addresses/{id}", "patch", { id: a.id, body })
          : await request(path, "post", { body: { ...body, isDefault: false } }),
      );
    } catch (e) {
      const field = e instanceof BffError ? e.fields[0] : "";
      const key = Object.keys(schema.shape).find((k) => k === field) as
        keyof typeof schema.shape | undefined;
      setError(key ?? "root", { message: message(e, t) });
    }
  });
  const field = (
    name: keyof typeof schema.shape,
    placeholder: string,
    requiredText?: string,
  ) => ({
    ...register(name),
    label: t[name],
    placeholder,
    requiredText,
    error: errors[name]?.message,
  });
  return (
    <form className="grid gap-s16" onSubmit={submit} noValidate>
      {!inSheet && (
        <h2 className="display text-web-2xl text-ink">{a ? t.edit : t.add}</h2>
      )}
      <MapPicker t={t} point={selected} near={cityCentre(watch("city"))} move={move} />
      <Button
        className="rounded-card border border-primary text-ink"
        onClick={locate}
      >
        {t.gps}
      </Button>
      {denied && <p role="alert">{t.denied}</p>}
      {point && (
        <div role="status">
          {coverage.error ? (
            <Button onClick={() => coverage.refetch()}>{t.retry}</Button>
          ) : stable !== point || coverage.isFetching || !coverage.data ? (
            t.loading
          ) : (
            <>
              <Badge>{coverage.data.covered ? t.inside : t.outside}</Badge>
              {!coverage.data.covered && <p>{t.outsideHint}</p>}
            </>
          )}
        </div>
      )}
      <div className="grid gap-s8">
        <TextField {...field("label", t.home, t.required)} />
        <div className="flex flex-wrap gap-s8">
          {t.labels.map((name) => (
            <Button
              key={name}
              className="rounded-control border border-border-strong px-s16 text-web-sm font-medium text-ink hover:border-primary aria-pressed:border-primary aria-pressed:bg-primary-soft aria-pressed:text-primary"
              aria-pressed={watch("label") === name}
              onClick={() => setValue("label", name, { shouldValidate: true })}
            >
              {name}
            </Button>
          ))}
        </div>
      </div>
      {cities.data ? (
        <Select {...field("city", t.choose)} {...cityField} defaultValue={a?.city ?? startCity}>
          {Array.from(new Set([...cities.data.cities, a?.city])).map(
            (city) => city && <option key={city}>{city}</option>,
          )}
        </Select>
      ) : (
        <TextField {...field("city", t.city)} />
      )}
      <TextField {...field("district", t.districtExample, t.required)} />
      <TextField {...field("street", t.streetExample)} />
      <TextField {...field("building", t.buildingExample)} />
      <Textarea hint={t.optional} {...field("driverInstructions", t.notes)} />
      {errors.root && <p role="alert">{errors.root.message}</p>}
      {!point && isDirty && (
        <p role="status" className="text-web-sm font-medium text-primary">
          {t.pinNeeded}
        </p>
      )}
      <Button
        loading={isSubmitting}
        disabled={
          !point ||
          point !== stable ||
          coverage.isFetching ||
          !coverage.data ||
          !!coverage.error
        }
        type="submit"
      >
        {t.save}
      </Button>
      {!inSheet && (
        <Button
          disabled={isSubmitting}
          className="text-ink underline"
          onClick={() => close()}
        >
          {t.cancel}
        </Button>
      )}
    </form>
  );
}
