'use client';
import Image from 'next/image';
import { LightMark } from '@jazlah/icons';
import { useState } from 'react';

// A product photo in a box of fixed proportions (the page never jumps when it loads); the logo mark on surface-muted stands
// in for a missing or broken one.
export function ProductImage({
  src,
  alt,
  className = '',
  eager = false,
  category = false,
  sizes = '(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw',
}: {
  src: string | null;
  alt: string;
  className?: string;
  eager?: boolean;
  category?: boolean;
  sizes?: string;
}) {
  const [broken, setBroken] = useState<string | null>(null);
  return src && broken !== src ? (
    <Image
      src={src}
      alt={alt}
      width={640}
      height={480}
      sizes={sizes}
      priority={eager}
      onError={() => setBroken(src)}
      className={`h-full w-full object-cover ${className}`}
    />
  ) : (
    <span
      role={alt ? 'img' : undefined}
      aria-label={alt || undefined}
      aria-hidden={!alt}
      className={`photo-missing flex h-full w-full items-center justify-center ${category ? 'bg-primary-deep' : 'bg-surface-muted'}`}
    >
      <LightMark aria-hidden="true" width={120} height={56} className="h-auto w-2/5 opacity-25" />
    </span>
  );
}
