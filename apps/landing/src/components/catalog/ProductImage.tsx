'use client';
import { LightMark } from '@jazlah/icons';

import { useState } from 'react';

// A product photo in a box of fixed proportions (the page never jumps when it loads); the logo mark on surface-muted stands
// in for a missing or broken one.
export function ProductImage({ src, alt, className = '', eager = false, category = false }: { src: string | null; alt: string; className?: string; eager?: boolean; category?: boolean }) {
  const [broken, setBroken] = useState<string | null>(null);
  return src && broken !== src ? (
    <img src={src} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" onError={() => setBroken(src)} className={`h-full w-full object-cover ${className}`} />
  ) : (
    <span role={alt ? "img" : undefined} aria-label={alt || undefined} aria-hidden={!alt} className={`flex h-full w-full items-center justify-center ${category ? "bg-primary-deep" : "bg-surface-muted"}`}>
      <LightMark aria-hidden="true" width={120} height={56} className="h-auto w-2/5 opacity-25" />
    </span>
  );
}
