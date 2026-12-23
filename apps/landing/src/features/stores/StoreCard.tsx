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
      className="profile group block min-w-0"
      href={url(lang, `stores/${vendor.id}/`)}
    >
      <span className="zoom-media relative block aspect-landscape rounded-card bg-primary-deep">
        <StoreCover src={vendor.coverUrl} lazy />
      </span>
      <span className="flex items-start gap-s12">
        <span className="relative ms-s12 shrink-0">
          <StoreLogo src={vendor.logoUrl} lazy />
        </span>
        <span className="grid min-w-0 flex-1 gap-s4 pt-s10">
          <bdi className="font-display text-web-xl font-bold leading-heading group-hover:text-primary">{name}</bdi>
          {vendor.city && (
            <span className="inline-flex items-center gap-s4 text-web-sm text-ink-2">
              <MapPinIcon aria-hidden size={16} className="shrink-0" />
              <bdi className="truncate">{vendor.city}</bdi>
            </span>
          )}
          <Rating lang={lang} avg={vendor.ratingAvg} count={vendor.ratingCount} />
        </span>
        <span className="step-arrow pt-s12 text-primary">
          <Forward />
        </span>
      </span>
    </Link>
  );
}
