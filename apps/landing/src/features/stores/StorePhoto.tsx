'use client';
import { useState, type ReactNode } from 'react';
import { LightMark, StorefrontIcon } from '@jazlah/icons';

/** A photo that may fail before React is listening, so the finished image is checked as well. */
function Photo({ src, className, lazy, fallback }: { src?: string | null; className: string; lazy: boolean; fallback: ReactNode }) {
  const [broken, setBroken] = useState<string | null>(null);
  if (!src || broken === src) return fallback;
  return (
    <img
      ref={(img) => {
        if (img?.complete && img.naturalWidth === 0) setBroken(src);
      }}
      src={src}
      loading={lazy ? 'lazy' : undefined}
      alt=""
      className={className}
      onError={() => setBroken(src)}
    />
  );
}

/** Fills a positioned box; our mark stands in for a missing or broken cover. */
export function StoreCover({ src, lazy = false }: { src?: string | null; lazy?: boolean }) {
  return (
    <Photo
      src={src}
      lazy={lazy}
      className="size-full object-cover"
      fallback={<LightMark aria-hidden width={746} height={345} className="absolute inset-0 m-auto h-1/2 w-auto opacity-60" />}
    />
  );
}

/** The store's logo in its frame: overlapping the cover above it, or `large` beside the store's name. */
export function StoreLogo({ src, lazy = false, large = false }: { src?: string | null; lazy?: boolean; large?: boolean }) {
  return (
    <span className={`relative grid shrink-0 place-items-center overflow-hidden rounded-image border-4 border-surface bg-primary-deep text-gold-bright ${large ? "size-s88 md:size-s128" : "-mt-s40 size-s72"}`}>
      <Photo src={src} lazy={lazy} className="size-full object-contain" fallback={<StorefrontIcon aria-hidden size={30} />} />
    </span>
  );
}
