import { Link } from '@jazlah/ui';
import { MapPinIcon } from '@jazlah/icons';
import { text, type Vendor } from '@/catalog';
import { Rating } from '@/features/reviews/Rating';
import { Forward } from '@/components/SectionHeader';
import { StoreCover, StoreLogo } from './StorePhoto';
import { url, type Locale } from '@/site';

export function StoreCard({ vendor, lang }: { vendor: Vendor; lang: Locale }) {
  const name = text(vendor.name, lang);

  return (
    <Link
      className="profile lift group block min-w-0 overflow-hidden rounded-card border border-border bg-surface"
      href={url(lang, `stores/${vendor.id}/`)}
    >
      <span className="zoom-media relative block aspect-cover bg-primary-deep">
        <StoreCover src={vendor.coverUrl} lazy />
      </span>
      <span className="block px-s16">
        <StoreLogo src={vendor.logoUrl} lazy />
      </span>
      <span className="flex items-center justify-between gap-s12 p-s16 pt-s12">
        <span className="grid min-w-0 gap-s4">
          <bdi className="text-web-xl font-bold leading-heading">{name}</bdi>
          {vendor.city && (
            <span className="inline-flex items-center gap-s4 text-web-sm text-ink-2">
              <MapPinIcon aria-hidden size={16} className="shrink-0" />
              <bdi className="truncate">{vendor.city}</bdi>
            </span>
          )}
          <Rating lang={lang} avg={vendor.ratingAvg} count={vendor.ratingCount} />
        </span>
        <span className="grid size-touch shrink-0 place-items-center rounded-control bg-primary-soft text-primary motion-safe:transition-colors group-hover:bg-primary group-hover:text-white">
          <Forward />
        </span>
      </span>
    </Link>
  );
}
