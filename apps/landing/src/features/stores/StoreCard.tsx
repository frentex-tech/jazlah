import { Link } from '@jazlah/ui';
import { MapPinIcon } from '@jazlah/icons';
import { text, type Vendor } from '@/catalog';
import { storePath } from '@/links';
import { Rating } from '@/features/reviews/Rating';
import { landing } from '@/content/landing';
import { Forward } from '@/components/SectionHeader';
import { StoreCover, StoreLogo } from './StorePhoto';
import { url, type Locale } from '@/site';

export function StoreCard({ vendor, lang }: { vendor: Vendor; lang: Locale }) {
  const name = text(vendor.name, lang);

  return (
    <Link
      className="profile lift group flex h-full min-w-0 flex-col overflow-hidden rounded-card border border-border bg-white"
      href={url(lang, storePath(vendor))}
    >
      <span className="zoom-media relative block aspect-tile bg-primary-deep">
        <StoreCover src={vendor.coverUrl} lazy />
      </span>
      <span className="flex flex-1 items-start gap-s12 px-s16">
        <span className="relative shrink-0">
          <StoreLogo src={vendor.logoUrl} lazy />
        </span>
        <span className="grid min-w-0 flex-1 gap-s4 pb-s16 pt-s12">
          <bdi className="line-clamp-2 pb-s8 font-display text-web-xl font-bold leading-heading">{name}</bdi>
          {vendor.city && (
            <span className="inline-flex items-center gap-s4 text-web-sm text-ink-2">
              <MapPinIcon aria-hidden size={16} className="shrink-0" />
              <bdi className="truncate">{vendor.city}</bdi>
            </span>
          )}
          <Rating lang={lang} avg={vendor.ratingAvg} count={vendor.ratingCount} />
          {vendor.ratingCount === 0 && <span className="text-web-sm text-ink-2">{landing[lang].noRating}</span>}
        </span>
      </span>
      <span className="mx-s16 flex items-center justify-between border-t border-border py-s12 font-semibold text-primary">
        {landing[lang].storyStore}
        <span className="step-arrow">
          <Forward />
        </span>
      </span>
    </Link>
  );
}
