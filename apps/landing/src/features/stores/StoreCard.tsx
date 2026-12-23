'use client';
import { useState } from 'react';
import { Link, StarRating } from '@jazlah/ui';
import { formatNumber } from '@jazlah/ui/format';
import { LightMark, MapPinIcon, StorefrontIcon } from '@jazlah/icons';
import { text, type Vendor } from '@/catalog';
import { storesCopy } from '@/content/stores';
import { Forward } from '@/components/SectionHeader';
import { url, type Locale } from '@/site';

export function StoreCard({ vendor, lang }: { vendor: Vendor; lang: Locale }) {
  const [failed, setFailed] = useState<string[]>([]);
  const ok = (src?: string | null) => (src && !failed.includes(src) ? src : null);
  const cover = ok(vendor.coverUrl);
  const logo = ok(vendor.logoUrl);
  const fail = (src: string) => () => setFailed((prev) => (prev.includes(src) ? prev : [...prev, src]));
  const name = text(vendor.name, lang);
  const hasRating = Boolean(vendor.ratingCount && vendor.ratingCount > 0 && vendor.ratingAvg != null);
  const t = storesCopy[lang];

  return (
    <Link
      className="profile lift group block min-w-0 overflow-hidden rounded-card border border-border bg-surface"
      href={url(lang, `stores/${vendor.id}/`)}
    >
      <span className="zoom-media relative block aspect-cover bg-primary-deep">
        {cover ? (
          <img src={cover} loading="lazy" alt="" className="size-full object-cover" onError={fail(cover)} />
        ) : (
          <LightMark aria-hidden width={746} height={345} className="absolute inset-0 m-auto h-auto w-1/2 opacity-60" />
        )}
      </span>
      <span className="block px-s16">
        <span className="relative -mt-s40 grid size-s72 shrink-0 place-items-center overflow-hidden rounded-image border-4 border-surface bg-gold-soft text-primary">
          {logo ? (
            <img src={logo} loading="lazy" alt="" className="size-full object-contain" onError={fail(logo)} />
          ) : (
            <StorefrontIcon aria-hidden size={30} />
          )}
        </span>
      </span>
      <span className="flex items-center justify-between gap-s12 p-s16 pt-s12">
        <span className="grid min-w-0 gap-s4">
          <bdi className="truncate text-web-xl font-bold leading-heading">{name}</bdi>
          {vendor.city && (
            <span className="inline-flex items-center gap-s4 text-web-sm text-ink-2">
              <MapPinIcon aria-hidden size={16} className="shrink-0" />
              <bdi className="truncate">{vendor.city}</bdi>
            </span>
          )}
          {hasRating && vendor.ratingAvg != null && vendor.ratingCount != null && (
            <span className="mt-s4 inline-flex items-center gap-s6 text-web-sm">
              <StarRating
                value={vendor.ratingAvg}
                size="sm"
                label={t.ratingLabel(vendor.ratingAvg.toFixed(1), formatNumber(vendor.ratingCount))}
              />
              <span className="font-semibold text-ink">{vendor.ratingAvg.toFixed(1)}</span>
              <span className="text-ink-2">({formatNumber(vendor.ratingCount)})</span>
            </span>
          )}
        </span>
        <span className="grid size-touch shrink-0 place-items-center rounded-control bg-primary-soft text-primary motion-safe:transition-colors group-hover:bg-primary group-hover:text-white">
          <Forward />
        </span>
      </span>
    </Link>
  );
}
