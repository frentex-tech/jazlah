import { CardSkeletons, GRID } from "@/components/catalog/ProductCard";

export default function ProductsLoading() {
  return (
    <div className="min-h-page" aria-busy="true">
      <div className="h-s160 bg-primary-deep md:h-s256" aria-hidden="true" />
      <div className="wrap pb-s40 pt-s24 md:pt-s32">
        <div className="flex gap-s8 overflow-hidden" aria-hidden="true">
          <div className="shimmer h-touch w-s96 rounded-control bg-surface-muted" />
          <div className="shimmer h-touch w-s112 rounded-control bg-surface-muted" />
          <div className="shimmer h-touch w-s112 rounded-control bg-surface-muted" />
        </div>
        <div className="catalog-frame mt-s32 md:mt-s48">
          <ul className={GRID} aria-busy="true">
            <CardSkeletons count={8} />
          </ul>
        </div>
      </div>
    </div>
  );
}
