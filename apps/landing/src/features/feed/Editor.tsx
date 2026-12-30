"use client";
import { MapPicker, type Point } from "@/features/customer/MapPicker";
import { customer } from "@/content/customer";
import { cityCentre } from "@/cities";
import {
  useState,
  useCallback,
  useEffect,
  useRef,
  type ReactNode,
} from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Badge,
  Button,
  CheckboxField,
  Dialog,
  EmptyState,
  Select,
  Switch,
  TextField,
  Textarea,
  type FileUploadItem,
} from "@jazlah/ui";
import { BffError, useBff } from "@/client";
import { feed, feedChecks } from "@/content/feed";
import { attempt } from "@/features/checkout/helpers";
import { formatRiyadhDate } from "@/features/shared/display";
import { MapPinIcon, WarningCircleIcon } from "@jazlah/icons";
import { Busy, Failure, useTypes, type Schema, type Lang } from "./shared";
import { Photos } from "./Photos";
import type { Own } from "./Owner";
// The address form's map asks for a delivery entrance; a post needs the place of the feed.
const pinCopy = {
  ar: { ...customer.ar, location: feed.ar.mapLabel, pin: feed.ar.mapPin },
  en: { ...customer.en, location: feed.en.mapLabel, pin: feed.en.mapPin },
};
/** The next thirty days, plus a date chosen earlier. */
function dates(chosen?: string | null) {
  const days = Array.from({ length: 30 }, (_, i) =>
    // Riyadh keeps UTC+3 all year.
    new Date(Date.now() + 3 * 36e5 + (i + 1) * 864e5).toISOString().slice(0, 10),
  );
  return chosen && !days.includes(chosen) ? [chosen, ...days] : days;
}
function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="feed-section">
      <h2>{title}</h2>
      {children}
    </section>
  );
}
const units = ["bale", "ton", "kg", "bag"] as const;
export function Editor({
  lang,
  user,
  seller,
  wanted,
  item,
  done,
}: Lang & {
  user: string;
  seller?: boolean;
  wanted?: boolean;
  item?: Own;
  done: () => void;
}) {
  const t = feed[lang],
    types = useTypes(),
    cache = useQueryClient(),
    request = useBff();
  const listing = item && "title" in item ? item : undefined,
    buy = item && "notes" in item ? item : undefined;
  const [files, change] = useState<FileUploadItem[]>(
    listing?.images.map((x, i) => ({
      id: x.mediaId,
      name: t.photos + " " + (i + 1),
      previewUrl: x.url,
    })) ?? [],
  );
  const [busy, setBusy] = useState(false);
  const [unit, setUnit] = useState<Schema["FeedUnit"]>(item?.unit ?? "bale");
  const [delivery, setDelivery] = useState(listing?.deliveryAvailable ?? false);
  const [city, setCity] = useState(item?.city ?? "");
  const [map, showMap] = useState(!wanted || !!item?.location);
  const [point, setPoint] = useState<Point | null>(item?.location ?? null);
  const [missingLocation, setMissingLocation] = useState(false);
  const [missingPhotos, setMissingPhotos] = useState(false);
  const [denied, setDenied] = useState(false);
  const [needed] = useState(() => dates(buy?.neededBy));
  // What is wrong with each field, under the field itself.
  const [errors, setErrors] = useState<Record<string, string>>({});
  // Where the visitor was going when unsaved work stopped them; "" is the cancel button.
  const [leaving, setLeaving] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const saved = useRef(false);
  const place = useRef<HTMLDivElement>(null),
    photos = useRef<HTMLButtonElement>(null);
  const markDirty = useCallback(() => {
    if (!saved.current) setDirty(true);
  }, []);
  const move = useCallback(
    (next: Point) => {
      setPoint(next);
      setMissingLocation(false);
      markDirty();
    },
    [markDirty],
  );
  useEffect(() => {
    if (!dirty || saved.current) return;
    const onUnload = (e: BeforeUnloadEvent) => {
      if (saved.current) return;
      e.preventDefault();
      e.returnValue = "";
    };
    const onClick = (e: MouseEvent) => {
      const anchor = (e.target as Element | null)?.closest<HTMLAnchorElement>(
        "a[href]",
      );
      if (!anchor || anchor.target === "_blank" || saved.current) return;
      if (e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      e.stopPropagation();
      setLeaving(anchor.href);
    };
    window.addEventListener("beforeunload", onUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [dirty]);
  const handleCancel = () => {
    if (dirty && !saved.current) setLeaving("");
    else done();
  };
  function locate() {
    if (!navigator.geolocation) return setDenied(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setDenied(false);
        move({ latitude: coords.latitude, longitude: coords.longitude });
      },
      () => setDenied(true),
      { timeout: 10000 },
    );
  }
  /** Marks every wrong field and goes to the first; true when all is well. */
  function check(form: HTMLFormElement) {
    const wrong: Record<string, string> = {};
    let first: HTMLElement | null = null;
    for (const el of form.elements)
      if (
        (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) &&
        el.name &&
        !el.validity.valid
      ) {
        wrong[el.name] = el.validity.valueMissing
          ? t.fillThis
          : new Map(Object.entries(feedChecks[lang])).get(el.name) ?? t.checkThis;
        first ??= el;
      }
    if (seller) {
      const boxes = form.querySelectorAll<HTMLInputElement>('[name="types"]');
      const count = Array.from(boxes).filter((x) => x.checked).length;
      if (!count || count > 10) {
        wrong.types = t.chooseType;
        first ??= boxes[0] ?? null;
      }
    }
    const listingForm = !seller && !wanted;
    const noPhotos = listingForm && !files.length,
      noPlace = listingForm && !point;
    setErrors(wrong);
    setMissingPhotos(noPhotos);
    setMissingLocation(noPlace);
    // The photos come first on the page, the map after the other fields.
    const target = noPhotos ? photos.current : (first ?? (noPlace ? place.current : null));
    target?.scrollIntoView({ block: "center" });
    target?.focus({ preventScroll: true });
    return !target;
  }
  const price = listing?.priceHalalasPerUnit ?? buy?.budgetHalalasPerUnit;
  const save = useMutation({
    networkMode: "always",
    mutationFn: async (data: FormData) => {
      const get = (key: string) => String(data.get(key) ?? "").trim();
      const city = get("city"),
        notes = get("notes") || null;
      if (seller) {
        const typeIds = data.getAll("types").map(String);
        if (!typeIds.length || typeIds.length > 10)
          throw new BffError("VALIDATION_FAILED", 400, null);
        await request("/v1/customer/feed/seller-applications", "post", {
          body: {
            city,
            notes,
            typeIds,
            businessName: get("business"),
            crNumber: get("cr") || null,
            documentMediaId: files[0]?.id ?? null,
          },
        });
        return;
      }
      const common = {
        city,
        typeId: get("type"),
        quantity: +get("quantity"),
        unit,
        unitWeightKg: +get("weight") || null,
      };
      const money = Math.round(+get("price") * 100);
      if (wanted) {
        const body: Schema["CreateFeedBuyRequestDto"] = {
          ...common,
          notes,
          budgetHalalasPerUnit: money || null,
          neededBy: get("needed") || null,
          location: point,
        };
        if (item)
          await request("/v1/customer/feed/my/buy-requests/{id}", "patch", {
            id: item.id,
            body,
          });
        else {
          const a = await attempt("feed-request", [user, body]);
          await request("/v1/customer/feed/my/buy-requests", "post", {
            body,
            idempotencyKey: a.key,
          });
          a.complete();
        }
      } else {
        if (!point) throw new BffError("VALIDATION_FAILED", 400, null);
        const body: Schema["CreateMyFeedListingDto"] = {
          ...common,
          location: point,
          title: get("title"),
          description: notes,
          minOrderQuantity: +get("min") || null,
          priceHalalasPerUnit: money,
          imageMediaIds: files.map((x) => x.id),
          deliveryAvailable: delivery,
          deliveryNotes: get("deliveryNotes") || null,
        };
        if (item)
          await request("/v1/customer/feed/my/listings/{id}", "patch", {
            id: item.id,
            body,
          });
        else {
          const a = await attempt("feed-listing", [user, body]);
          await request("/v1/customer/feed/my/listings", "post", {
            body,
            idempotencyKey: a.key,
          });
          a.complete();
        }
      }
    },
    onSuccess: async () => {
      saved.current = true;
      setDirty(false);
      await cache.invalidateQueries({ queryKey: ["feed"] });
      done();
    },
    onError: (e) => {
      if (e instanceof BffError && e.code === "FEED_TYPE_HIDDEN")
        void types.refetch();
      if (
        e instanceof BffError &&
        ["FEED_ALREADY_SELLER", "FEED_BANNED"].includes(e.code)
      )
        void cache.invalidateQueries({ queryKey: ["feed"] });
    },
  });
  if (!types.data)
    return types.error ? (
      <Failure lang={lang} error={types.error} retry={types.refetch} />
    ) : (
      <Busy />
    );
  if (!types.data.items.length && !item)
    return (
      <EmptyState
        heading="h2"
        icon={<WarningCircleIcon size={40} />}
        title={t.noTypes}
        description=""
        action={
          <Button
            className="action-outline"
            onClick={() => void types.refetch()}
          >
            {t.retry}
          </Button>
        }
      />
    );
  const cityField = (
    <TextField
      name="city"
      label={t.city}
      minLength={2}
      maxLength={50}
      value={city}
      onChange={(e) => setCity(e.target.value)}
      requiredText={t.required}
      error={errors.city}
    />
  );
  const notesField = (
    <Textarea
      label={seller || wanted ? t.notes : t.about}
      name="notes"
      maxLength={seller || wanted ? 500 : 1000}
      defaultValue={buy?.notes ?? listing?.description ?? ""}
    />
  );
  const photosField = (
    <Photos
      lang={lang}
      purpose={seller ? "feed.seller-document" : "feed.listing-image"}
      items={files}
      change={(next) => {
        change(next);
        if (next.length) setMissingPhotos(false);
        markDirty();
      }}
      busy={setBusy}
      error={missingPhotos ? t.photosMissing : undefined}
      focus={photos}
    />
  );
  return (
    <form
      noValidate
      className="mx-auto grid w-full min-w-0 max-w-faq gap-s16"
      onChange={markDirty}
      onInput={(e) => {
        markDirty();
        const name = (e.target as HTMLInputElement).name;
        if (name && errors[name])
          setErrors((old) =>
            Object.fromEntries(Object.entries(old).filter(([k]) => k !== name)),
          );
      }}
      onSubmit={(e) => {
        e.preventDefault();
        if (save.isPending || save.isSuccess || busy) return;
        if (check(e.currentTarget)) save.mutate(new FormData(e.currentTarget));
      }}
    >
      <fieldset disabled={save.isPending} className="grid min-w-0 gap-s16">
        {seller ? (
          <>
            <Section title={t.sectionBusiness}>
              <div className="feed-fields">
                <TextField
                  label={t.business}
                  name="business"
                  requiredText={t.required}
                  minLength={2}
                  maxLength={100}
                  error={errors.business}
                />
                {cityField}
                <TextField
                  label={t.cr}
                  name="cr"
                  pattern="[0-9]{10}"
                  inputMode="numeric"
                  maxLength={10}
                  dir="ltr"
                  error={errors.cr}
                />
              </div>
              {photosField}
            </Section>
            <Section title={t.sectionTypes}>
              <fieldset className="min-w-0">
                <legend className="text-web-sm text-ink-2">
                  {t.chooseType}
                </legend>
                <div className="mt-s12 grid gap-s8 sm:grid-cols-2 lg:grid-cols-3">
                  {types.data.items.map((x) => (
                    <div
                      key={x.id}
                      className="type-option"
                    >
                      <CheckboxField
                        name="types"
                        label={x.name[lang]}
                        value={x.id}
                      />
                    </div>
                  ))}
                </div>
                {errors.types && (
                  <p role="alert" className="field-error">
                    {errors.types}
                  </p>
                )}
              </fieldset>
              {notesField}
            </Section>
          </>
        ) : (
          <>
            <Section title={t.sectionFeed}>
              {!wanted && photosField}
              <div className="feed-fields">
                {!wanted && (
                  <TextField
                    label={t.headline}
                    name="title"
                    requiredText={t.required}
                    minLength={3}
                    maxLength={80}
                    defaultValue={listing?.title}
                    error={errors.title}
                  />
                )}
                <Select
                  label={t.type}
                  name="type"
                  defaultValue={item?.type.id ?? types.data.items[0]?.id}
                  requiredText={t.required}
                >
                  {item &&
                    !types.data.items.some((x) => x.id === item.type.id) && (
                      <option value={item.type.id}>
                        {item.type.name[lang]}
                      </option>
                    )}
                  {types.data.items.map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.name[lang]}
                    </option>
                  ))}
                </Select>
              </div>
            </Section>
            <Section title={t.sectionAmount}>
              <div className="feed-fields">
                <TextField
                  label={t.quantity}
                  name="quantity"
                  type="number"
                  inputMode="numeric"
                  requiredText={t.required}
                  min={1}
                  max={1000000}
                  defaultValue={item?.quantity}
                  error={errors.quantity}
                />
                <Select
                  label={t.unit}
                  value={unit}
                  onChange={(e) => setUnit(e.target.value as Schema["FeedUnit"])}
                >
                  {units.map((k) => (
                    <option value={k} key={k}>
                      {t[k]}
                    </option>
                  ))}
                </Select>
                {(unit === "bag" || unit === "bale") && (
                  <TextField
                    name="weight"
                    label={t.weight}
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={2000}
                    defaultValue={item?.unitWeightKg ?? ""}
                    error={errors.weight}
                  />
                )}
                <TextField
                  name="price"
                  label={wanted ? t.budgetPrice : t.unitPrice}
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  min="0.01"
                  max={1000000}
                  requiredText={wanted ? undefined : t.required}
                  defaultValue={price == null ? "" : price / 100}
                  error={errors.price}
                />
                {wanted ? (
                  <Select
                    name="needed"
                    label={t.needed}
                    defaultValue={buy?.neededBy ?? ""}
                  >
                    <option value="">{t.anyDate}</option>
                    {needed.map((day) => (
                      <option key={day} value={day}>
                        {formatRiyadhDate(lang, day)}
                      </option>
                    ))}
                  </Select>
                ) : (
                  <TextField
                    name="min"
                    type="number"
                    inputMode="numeric"
                    min={1}
                    label={t.minimum}
                    defaultValue={listing?.minOrderQuantity ?? ""}
                    error={errors.min}
                  />
                )}
              </div>
            </Section>
            <Section title={t.sectionPlace}>
              <div className="feed-fields">{cityField}</div>
              <div
                ref={place}
                tabIndex={-1}
                className="grid min-w-0 gap-s12 outline-none"
              >
                <div className="flex flex-wrap items-center gap-s8">
                  {wanted && !map && (
                    <Button
                      className="action-outline"
                      aria-expanded={map}
                      onClick={() => showMap(true)}
                    >
                      <span className="inline-flex items-center gap-s8">
                        <MapPinIcon aria-hidden size={18} />
                        {t.optionalPin}
                      </span>
                    </Button>
                  )}
                  {map && (
                    <Button className="action-outline" onClick={locate}>
                      <span className="inline-flex items-center gap-s8">
                        <MapPinIcon aria-hidden size={18} />
                        {t.useMyLocation}
                      </span>
                    </Button>
                  )}
                  {wanted && map && (
                    <Button
                      className="action-link px-s8"
                      onClick={() => {
                        if (point) markDirty();
                        setPoint(null);
                        showMap(false);
                      }}
                    >
                      {t.removeLocation}
                    </Button>
                  )}
                  {point && (
                    <span role="status">
                      <Badge tone="success">{t.locationSelected}</Badge>
                    </span>
                  )}
                </div>
                {denied && (
                  <p role="alert" className="text-web-sm text-danger">
                    {customer[lang].denied}
                  </p>
                )}
                {missingLocation && (
                  <p role="alert" className="field-error">
                    {t.locationMissing}
                  </p>
                )}
                {map && (
                  <MapPicker
                    t={pinCopy[lang]}
                    optional={wanted}
                    move={move}
                    near={cityCentre(city)}
                    point={point ?? undefined}
                  />
                )}
                <p className="text-web-sm text-ink-2">{t.locationHint}</p>
              </div>
            </Section>
            <Section title={wanted ? t.notes : t.sectionMore}>
              {!wanted && (
                <>
                  <Switch
                    label={t.delivery}
                    checked={delivery}
                    onChange={(e) => setDelivery(e.target.checked)}
                  />
                  {delivery && (
                    <TextField
                      label={t.deliveryNotes}
                      name="deliveryNotes"
                      maxLength={200}
                      defaultValue={listing?.deliveryNotes ?? ""}
                    />
                  )}
                </>
              )}
              {notesField}
            </Section>
          </>
        )}
      </fieldset>
      {save.error && <Failure error={save.error} lang={lang} />}
      <div className="flex flex-wrap gap-s12">
        <Button
          type="submit"
          className="action-primary flex-1 sm:flex-none"
          loading={save.isPending}
          disabled={busy || save.isSuccess}
        >
          {seller ? t.applySeller : t.save}
        </Button>
        {!seller && (
          <Button
            className="action-outline flex-1 sm:flex-none"
            disabled={save.isPending}
            onClick={handleCancel}
          >
            {t.cancel}
          </Button>
        )}
      </div>
      {leaving !== null && (
        <Dialog
          label={t.discardTitle}
          close={t.keepEditing}
          onDismiss={() => setLeaving(null)}
          action={
            <Button
              variant="danger"
              onClick={() => {
                saved.current = true;
                if (leaving) location.assign(leaving);
                else done();
              }}
            >
              {t.discard}
            </Button>
          }
        >
          <p className="text-ink-2">{t.discardConfirm}</p>
        </Dialog>
      )}
    </form>
  );
}
