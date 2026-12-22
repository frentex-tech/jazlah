export default function ProductDetailLoading() {
  return (
    <div
      className="wrap grid min-h-page gap-s28 py-s40 motion-safe:animate-pulse md:grid-cols-detail md:gap-s40 md:py-s64 lg:gap-s64"
      aria-busy="true"
    >
      <div className="aspect-landscape w-full overflow-hidden rounded-image bg-surface-muted" />
      <div aria-hidden="true">
        <div className="h-s16 w-1/4 rounded-control bg-surface-muted" />
        <div className="mt-s20 h-s40 w-3/4 rounded-control bg-surface-muted" />
        <div className="mt-s32 h-s160 rounded-control bg-surface-muted" />
      </div>
    </div>
  );
}
