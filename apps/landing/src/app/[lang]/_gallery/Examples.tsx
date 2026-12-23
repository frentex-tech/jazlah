"use client";
import { useEffect, useState } from "react";
import * as UI from "@jazlah/ui";
import { weight } from "@jazlah/ui/format";
import {
  BasketIcon,
  WarningCircleIcon,
  MagnifyingGlassIcon,
} from "@jazlah/icons";
import { customer } from "@/content/customer";
import { MapPicker, type Point } from "@/features/customer/MapPicker";
import { gallery } from "@/content/gallery";
import { products } from "@/content/products";
import type { Locale } from "@/site";

function Summary({ lang }: { lang: Locale }) {
  const t = gallery[lang];
  const [retry, setRetry] = useState(false);
  const p = products[lang];
  const measure = weight(12500, p);
  return (
    <>
      <section data-example="feedback" className="my-s32">
        <h2 className="mb-s16 text-web-2xl">{t.results}</h2>
        <div className="grid gap-s20 md:grid-cols-2">
          <UI.Card>
            <UI.EmptyState
              title={p.empty.title}
              description={p.empty.body}
              icon={<BasketIcon size={40} />}
              action={
                <UI.Link
                  className="inline-flex items-center rounded-card bg-primary px-s16 text-white"
                  href={"/" + lang + "/products/"}
                >
                  {t.all}
                </UI.Link>
              }
            />
          </UI.Card>
          <UI.Card>
            {retry ? (
              <UI.Toast>{t.loading}</UI.Toast>
            ) : (
              <UI.ErrorState
                title={p.error.title}
                description={p.error.body}
                icon={<WarningCircleIcon size={40} />}
                action={
                  <UI.Button
                    onClick={() => {
                      setRetry(true);
                      setTimeout(() => setRetry(false), 1500);
                    }}
                  >
                    {p.error.retry}
                  </UI.Button>
                }
              />
            )}
          </UI.Card>
        </div>
      </section>
      <section data-example="summary" className="my-s32">
        <h2 className="mb-s16 text-web-2xl">{t.review}</h2>
        <UI.Card>
          <div className="grid gap-s24 md:grid-cols-2">
            <div className="space-y-s16">
              <h3 className="text-web-xl font-bold">
                {t.detail} <UI.Badge>{t.fresh}</UI.Badge>
              </h3>
              <UI.Tabs
                label={t.tabs}
                items={[
                  {
                    name: t.spec,
                    content: (
                      <p className="py-s12">
                        {t.weight} · {measure}
                      </p>
                    ),
                  },
                  { name: t.prep, content: t.large },
                ]}
              />
              <div className="flex flex-wrap justify-between gap-s8">
                <span>{t.fee}</span>
                <UI.PriceTag lang={lang} halalas={1250} />
              </div>
            </div>
            <div className="space-y-s12">
              <UI.Toast>{t.toast}</UI.Toast>
              <h3 className="font-bold">{t.status}</h3>
              <UI.StatusTimeline steps={t.steps} current={1} />
            </div>
          </div>
          <div className="mt-s24 overflow-auto border-t border-border">
            <UI.StickyActionBar>
              <div className="flex items-center justify-between gap-s12">
                <span>
                  {t.total}{" "}
                  <strong>
                    <UI.PriceTag lang={lang} halalas={125000} />
                  </strong>
                </span>
                <UI.Button>{t.next}</UI.Button>
              </div>
            </UI.StickyActionBar>
          </div>
        </UI.Card>
      </section>
    </>
  );
}

export function Examples({ lang }: { lang: Locale }) {
  const t = gallery[lang];
  const [boom, setBoom] = useState(false);
  const [point, move] = useState<Point>({
    latitude: 24.7136,
    longitude: 46.6753,
  });
  useEffect(() => {
    try {
      if (sessionStorage.getItem("jazla.test.crash") === "1") {
        sessionStorage.removeItem("jazla.test.crash");
        setBoom(true);
      }
    } catch {
      /* Private browsing */
    }
  }, []);
  if (boom) throw new Error("RAW_SECRET_ERROR_DO_NOT_EXPOSE");
  return (
    <main className="wrap on-light py-s32">
      <h1 className="display text-web-4xl">{t.title}</h1>
      <DeliveryLocation lang={lang}/>
      {t.states.map((title, i) => (
        <section key={title} data-state={i} className="my-s32">
          <h2 className="mb-s16 text-web-2xl">{title}</h2>
          <Sample lang={lang} i={i} />
        </section>
      ))}
      <Summary lang={lang} />
      <FoundationExamples lang={lang} />
      <section data-example="picker" className="max-w-lg">
        <MapPicker t={customer[lang]} point={point} move={move} preview />
      </section>
    </main>
  );
}

function Sample({ lang, i }: { lang: Locale; i: number }) {
  const t = gallery[lang];
  const invalid = i === 4,
    empty = i === 5,
    long = i === 6,
    loading = i === 3,
    disabled = i === 2;
  const [value, set] = useState(invalid ? 3 : empty ? 0 : 2);
  const busy = { disabled, loading };
  const [preview, setPreview] = useState(false);
  const modal = { ...busy, close: t.close };
  const filled = !empty && !invalid;
  return (
    <UI.Card>
      <div className="space-y-s24">
        <div className="flex flex-wrap items-center gap-s12" data-actions>
          <UI.Button {...busy} data-focus={i === 1 ? "yes" : undefined}>
            {t.next}
          </UI.Button>
          <UI.IconButton label={t.search} {...busy}>
            <MagnifyingGlassIcon size={22} aria-hidden />
          </UI.IconButton>
          <UI.Dialog {...modal} label={t.dialog}>
            <p>{t.detail}</p>
            <p>
              {t.weight} · {weight(12500, products[lang])}
            </p>
            <UI.PriceTag lang={lang} halalas={125000} />
          </UI.Dialog>
          <UI.Sheet {...modal} label={t.sheet}>
            <UI.Button onClick={() => setPreview(true)}>{t.dialog}</UI.Button>
            {preview && (
              <UI.Dialog
                label={t.dialog}
                close={modal.close}
                onDismiss={() => setPreview(false)}
              >
                {t.sheet}
              </UI.Dialog>
            )}
            <UI.RadioGroup label={t.pack}>
              <UI.RadioCard label={t.trays} name={"wrap" + i} defaultChecked />
              <UI.RadioCard name={"wrap" + i} label={t.bags} />
            </UI.RadioGroup>
          </UI.Sheet>
        </div>
        {disabled && <p>{t.unavailable}</p>}
        {loading && (
          <div role="status" className="space-y-s8">
            <p>{t.loading}</p>
            <UI.Skeleton />
          </div>
        )}
        <div className="grid grid-cols-1 items-start gap-s20 md:grid-cols-2 lg:grid-cols-3">
          <UI.TextField
            requiredText={customer[lang].required}
            disabled={disabled}
            label={t.name}
            hint={t.nameHint}
            placeholder={t.required}
            defaultValue={filled ? t.person : ""}
            error={invalid ? t.nameError : undefined}
          />
          <UI.PhoneField
            requiredText={customer[lang].required}
            disabled={disabled}
            label={t.phone}
            placeholder="05XXXXXXXX"
            defaultValue={invalid ? "0512" : filled ? "0500000000" : ""}
            error={invalid ? t.phoneError : undefined}
          />
          <UI.OtpField
            requiredText={customer[lang].required}
            disabled={disabled}
            label={t.code}
            placeholder="000000"
            defaultValue={invalid ? "13" : filled ? "174298" : ""}
            error={invalid ? t.codeError : undefined}
          />
          <UI.Select
            requiredText={customer[lang].required}
            {...busy}
            label={t.district}
            placeholder={loading ? t.fetch : t.pick}
            defaultValue={filled && !loading ? "1" : ""}
            error={invalid ? t.areaError : undefined}
          >
            {!loading && (
              <>
                <option value="1">{t.area}</option>
                <option value="2">{t.other}</option>
              </>
            )}
          </UI.Select>
          <UI.Textarea
            label={t.notes}
            disabled={disabled}
            rows={long ? 6 : 3}
            placeholder={t.suggest}
            defaultValue={long ? t.long : filled ? t.note : ""}
          />
          <UI.QuantityStepper
            disabled={disabled}
            label={t.quantity}
            error={invalid && value > 2 ? t.limit : undefined}
            value={value}
            onChange={set}
            minus={t.minus}
            plus={t.plus}
          />
          <UI.RadioGroup
            disabled={disabled}
            label={t.cut}
            error={invalid ? t.cutError : undefined}
          >
            <UI.RadioCard
              label={t.small}
              defaultChecked={filled}
              name={"cut" + i}
              value="small"
            />
            <UI.RadioCard label={t.large} name={"cut" + i} value="large" />
          </UI.RadioGroup>
          <div>
            <p className="font-medium">{t.pack}</p>
            <UI.CheckboxField
              disabled={disabled}
              label={long ? t.longOption : t.vacuum}
              defaultChecked={filled}
              error={invalid ? t.packError : undefined}
            />
          </div>
          <UI.Switch
            disabled={disabled}
            label={t.notify}
            defaultChecked={filled}
          />
        </div>
      </div>
    </UI.Card>
  );
}

import {DeliveryLocation} from "@/features/customer/DeliveryLocation";

function FoundationExamples({ lang }: { lang: Locale }) {
  const t = gallery[lang];
  const [stars, setStars] = useState(4);
  const [moreError, setMoreError] = useState<string | null>(t.loadMoreError);
  const [files, setFiles] = useState<UI.FileUploadItem[]>([
    {
      id: "1",
      name: "order-photo.jpg",
      previewUrl: "/images/lamb-raw.jpg",
      status: "done",
    },
    {
      id: "2",
      name: "receipt.png",
      status: "uploading",
      progress: 60,
    },
    {
      id: "3",
      name: "large-video.mp4",
      status: "error",
      error: t.uploadErrorSample,
    },
  ]);

  return (
    <section data-example="foundation" className="my-s32">
      <h2 className="mb-s16 text-web-2xl">{t.foundationTitle}</h2>
      <div className="grid gap-s20 md:grid-cols-2">
        <UI.Card>
          <div className="grid gap-s16">
            <UI.StarRating value={4.5} count={28} label={t.ratingReadLabel} />
            <UI.StarInput
              label={t.ratingInputLabel}
              value={stars}
              onChange={setStars}
              starLabel={t.starLabel}
            />
          </div>
        </UI.Card>
        <UI.StatCard
          label={t.statBalance}
          value={<UI.PriceTag lang={lang} halalas={25000} />}
          hint={t.statHint}
          icon={<BasketIcon size={22} />}
        />
        <UI.Card>
          <div className="grid gap-s4">
            <UI.ListRow
              icon={<BasketIcon size={20} />}
              title={t.rowOrders}
              subtitle={t.rowOrdersSub}
              href={`/${lang}/orders/`}
            />
            <UI.ListRow
              title={t.rowPoints}
              end={t.rowPointsValue}
            />
          </div>
          <div className="mt-s16 border-t border-border pt-s12">
            <UI.LoadMore
              hasMore
              error={moreError}
              label={t.loadMore}
              retryLabel={t.loadMoreRetry}
              onLoadMore={() => setMoreError(null)}
            />
          </div>
        </UI.Card>
        <UI.Card>
          <UI.FileUpload
            label={t.uploadLabel}
            hint={t.uploadHint}
            accept="image/jpeg,image/png"
            maxFiles={5}
            maxBytes={5 * 1024 * 1024}
            items={files}
            pickLabel={t.uploadPick}
            removeLabel={t.uploadRemove}
            uploadingLabel={t.uploadUploading}
            onPick={(picked) =>
              setFiles((prev) => [
                ...prev,
                ...picked.map((f, idx) => ({
                  id: `${Date.now()}-${idx}`,
                  name: f.name,
                  sizeBytes: f.size,
                  status: "done" as const,
                })),
              ])
            }
            onRemove={(id) =>
              setFiles((prev) => prev.filter((item) => item.id !== id))
            }
          />
        </UI.Card>
      </div>
    </section>
  );
}
