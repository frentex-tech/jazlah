"use client";
import { Card } from "@jazlah/ui";
import type { Order } from "@/features/checkout/helpers";
import { ordersCopy } from "@/content/orders";
import type { Locale } from "@/site";
import { PrivatePhoto } from "@/features/shared/PrivatePhoto";
import { formatRiyadhDateTime } from "@/features/shared/display";

type Freshness = NonNullable<Order["freshness"]>;

export function OrderFreshnessCard({
  lang,
  freshness,
  loadedAt,
  reload,
}: {
  lang: Locale;
  freshness: Freshness;
  loadedAt: number;
  reload: () => void;
}) {
  const t = ordersCopy[lang];

  return (
    <Card>
      <h2 className="display mb-s16 text-web-xl text-ink">
        {t.sections.freshness}
      </h2>
      <dl className="grid gap-s12 sm:grid-cols-2 text-web-sm">
        <div>
          <dt className="text-web-xs text-ink-2">{t.freshness.slaughteredAt}</dt>
          <dd className="mt-s4 font-semibold text-ink">
            {formatRiyadhDateTime(lang, freshness.slaughteredAt)}
          </dd>
        </div>
        {freshness.vetName && (
          <div>
            <dt className="text-web-xs text-ink-2">{t.freshness.vetName}</dt>
            <dd className="mt-s4 font-semibold text-ink">
              {freshness.vetName}
            </dd>
          </div>
        )}
      </dl>

      {freshness.vetStampUrl && (
        <div className="mt-s12 border-t border-border pt-s12">
          <p className="mb-s8 text-web-xs text-ink-2">{t.freshness.vetStamp}</p>
          <PrivatePhoto
            src={freshness.vetStampUrl}
            alt={t.freshness.vetStamp}
            loadedAt={loadedAt}
            reload={reload}
            className="h-s112 w-auto rounded-control border border-border bg-surface-muted object-contain"
          />
        </div>
      )}

      {freshness.media.length > 0 && (
        <div className="mt-s12 border-t border-border pt-s12">
          <p className="mb-s8 text-web-xs text-ink-2">{t.freshness.photos}</p>
          <div className="grid grid-cols-2 gap-s8 sm:grid-cols-3">
            {freshness.media.map((item, idx) => (
              <div
                key={item.id}
                className="overflow-hidden rounded-control border border-border bg-surface-muted"
              >
                <PrivatePhoto
                  src={item.url}
                  alt={t.freshness.photoAlt(idx + 1)}
                  loadedAt={loadedAt}
                  reload={reload}
                  className="aspect-square size-full object-cover"
                />
              </div>
            ))}
          </div>
        </div>
      )}
    </Card>
  );
}
