"use client";
import { MapPicker, type Point } from "@/features/customer/MapPicker";
import { customer } from "@/content/customer";
import { cityCentre } from "@/cities";
import { useState, useCallback } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Button,
  CheckboxField,
  Select,
  TextField,
  Textarea,
  type FileUploadItem,
} from "@jazlah/ui";
import { BffError, useBff } from "@/client";
import { feed } from "@/content/feed";
import { attempt } from "@/features/checkout/helpers";
import { Busy, Failure, useTypes, type Schema, type Lang } from "./shared";
import { Photos } from "./Photos";
import type { Own } from "./Owner";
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
  const [map, showMap] = useState(false);
  const [lat, setLat] = useState(String(item?.location?.latitude ?? ""));
  const [lng, setLng] = useState(String(item?.location?.longitude ?? ""));
  const move = useCallback((point: Point) => {
    setLat(String(point.latitude));
    setLng(String(point.longitude));
  }, []);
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
      const location = { latitude: +get("lat"), longitude: +get("lng") };
      if (!!get("lat") !== !!get("lng"))
        throw new BffError("VALIDATION_FAILED", 400, null);
      const money = Math.round(+get("price") * 100);
      if (wanted) {
        const body: Schema["CreateFeedBuyRequestDto"] = {
          ...common,
          notes,
          budgetHalalasPerUnit: money || null,
          neededBy: get("needed") || null,
          location: get("lat") ? location : null,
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
        const body: Schema["CreateMyFeedListingDto"] = {
          ...common,
          location,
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
      <div>
        <p>{t.noTypes}</p>
        <Button className="action-outline" onClick={() => void types.refetch()}>
          {t.retry}
        </Button>
        {!seller && (
          <Button className="action-outline" onClick={done}>
            {t.cancel}
          </Button>
        )}
      </div>
    );
  return (
    <form
      className="grid gap-s16"
      onSubmit={(e) => {
        e.preventDefault();
        if (!save.isPending && !save.isSuccess && !busy)
          save.mutate(new FormData(e.currentTarget));
      }}
    >
      <fieldset
        disabled={save.isPending}
        className="grid min-w-0 gap-s16 md:grid-cols-2"
      >
        <TextField
          name="city"
          label={t.city}
          minLength={2}
          maxLength={50}
          value={city}
          onChange={(e) => setCity(e.target.value)}
          required
        />
        {seller ? (
          <>
            <TextField
              label={t.business}
              name="business"
              required
              minLength={2}
              maxLength={100}
            />
            <TextField
              label={t.cr}
              name="cr"
              pattern="[0-9]{10}"
              inputMode="numeric"
            />
            <fieldset>
              <legend>{t.type}</legend>
              <p>{t.chooseType}</p>
              {types.data.items.map((x) => (
                <CheckboxField
                  key={x.id}
                  name="types"
                  label={x.name[lang]}
                  value={x.id}
                />
              ))}
            </fieldset>
          </>
        ) : (
          <>
            <Select
              label={t.type}
              name="type"
              defaultValue={item?.type.id ?? types.data.items[0]?.id}
              required
            >
              {item && !types.data.items.some((x) => x.id === item.type.id) && (
                <option value={item.type.id}>{item.type.name[lang]}</option>
              )}
              {types.data.items.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name[lang]}
                </option>
              ))}
            </Select>
            {!wanted && (
              <TextField
                label={t.headline}
                name="title"
                required
                minLength={3}
                maxLength={80}
                defaultValue={listing?.title}
              />
            )}
            <TextField
              label={t.quantity}
              name="quantity"
              type="number"
              required
              min={1}
              max={1000000}
              defaultValue={item?.quantity}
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
                min={1}
                max={2000}
                defaultValue={item?.unitWeightKg ?? ""}
              />
            )}
            <TextField
              name="price"
              label={wanted ? t.budgetPrice : t.unitPrice}
              type="number"
              step="0.01"
              min="0.01"
              max={1000000}
              required={!wanted}
              defaultValue={price == null ? "" : price / 100}
            />
            <div className="grid min-w-0 gap-s8 md:col-span-2">
              <Button
                type="button"
                className="action-outline justify-self-start"
                aria-expanded={map}
                onClick={() => showMap(!map)}
              >
                {wanted ? t.optionalPin : t.pin}
              </Button>
              <p className="text-web-sm text-ink-2">{t.locationHint}</p>
              {map && (
                <MapPicker
                  t={customer[lang]}
                  move={move}
                  near={cityCentre(city)}
                  point={
                    lat && lng ? { latitude: +lat, longitude: +lng } : undefined
                  }
                />
              )}
            </div>
            <TextField
              name="lat"
              label={t.lat}
              type="number"
              step="any"
              min={16}
              max={33}
              required={!wanted}
              value={lat}
              onChange={(e) => setLat(e.target.value)}
            />
            <TextField
              name="lng"
              label={t.lng}
              type="number"
              step="any"
              min={34}
              max={56}
              required={!wanted}
              value={lng}
              onChange={(e) => setLng(e.target.value)}
            />
            {wanted ? (
              <TextField
                name="needed"
                type="date"
                label={t.needed}
                defaultValue={buy?.neededBy ?? ""}
              />
            ) : (
              <>
                <TextField
                  name="min"
                  type="number"
                  min={1}
                  label={t.minimum}
                  defaultValue={listing?.minOrderQuantity ?? ""}
                />
                <CheckboxField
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
          </>
        )}
        <Textarea
          label={t.notes}
          name="notes"
          maxLength={seller || wanted ? 500 : 1000}
          defaultValue={buy?.notes ?? listing?.description ?? ""}
        />
        {!wanted && (
          <Photos
            lang={lang}
            purpose={seller ? "feed.seller-document" : "feed.listing-image"}
            items={files}
            change={change}
            busy={setBusy}
          />
        )}
      </fieldset>
      {save.error && <Failure error={save.error} lang={lang} />}
      <div className="flex flex-wrap gap-s12">
        <Button
          type="submit"
          className="action-primary"
          disabled={
            busy ||
            save.isPending ||
            save.isSuccess ||
            (!seller && !wanted && !files.length)
          }
        >
          {seller ? t.applySeller : t.save}
        </Button>
        {!seller && (
          <Button
            type="button"
            className="action-outline"
            disabled={save.isPending}
            onClick={done}
          >
            {t.cancel}
          </Button>
        )}
      </div>
    </form>
  );
}
