"use client";
import { useRef, useState } from "react";
import { Button, IconButton } from "@jazlah/ui";
import { formatNumber } from "@jazlah/ui/format";
import { products } from "@/content/products";
import type { Locale } from "@/site";
import { Forward } from "../SectionHeader";
import { ProductImage } from "./ProductImage";

/** A product's photos: one large that slides (a swipe on phones, arrows elsewhere), and the small ones to jump to. */
export function ProductGallery({ lang, name, images, available }: { lang: Locale; name: string; images: { mediaId: string; url: string | null }[]; available: boolean }) {
  const t = products[lang];
  const track = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(0);
  const count = images.length;
  const dim = available ? "" : "opacity-60 grayscale";

  if (count < 2)
    return (
      <div className="product-photo">
        <div className="photo-frame">
          <ProductImage src={images[0]?.url ?? null} alt={name} eager sizes={LARGE} className={dim} />
        </div>
      </div>
    );

  const go = (to: number) => {
    const box = track.current;
    if (!box) return;
    // Arabic scrolls towards the negative side.
    const side = getComputedStyle(box).direction === "rtl" ? -1 : 1;
    box.scrollTo({
      left: side * ((to + count) % count) * box.clientWidth,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
  };

  return (
    <div className="product-photo" data-many>
      <div className="photo-frame">
        <div
          ref={track}
          className="photo-track"
          role="group"
          aria-label={t.gallery}
          tabIndex={0}
          onScroll={(e) => setShown(Math.round(Math.abs(e.currentTarget.scrollLeft) / e.currentTarget.clientWidth))}
        >
          {images.map((image, i) => (
            <ProductImage key={image.mediaId} src={image.url} alt={i ? `${name}، ${t.image(formatNumber(i + 1))}` : name} eager={!i} sizes={LARGE} className={dim} />
          ))}
        </div>
        <div className="photo-arrows">
          <IconButton label={t.previousImage} onClick={() => go(shown - 1)}>
            <span className="block rotate-180">
              <Forward />
            </span>
          </IconButton>
          <IconButton label={t.nextImage} onClick={() => go(shown + 1)}>
            <Forward />
          </IconButton>
        </div>
      </div>
      <ul aria-label={t.gallery} className="photo-thumbs">
        {images.map((image, i) => (
          <li key={image.mediaId}>
            <Button type="button" aria-label={t.image(formatNumber(i + 1))} aria-current={i === shown} onClick={() => go(i)} className="photo-thumb">
              <ProductImage src={image.url} alt="" sizes="96px" />
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}

const LARGE = "(min-width: 768px) 45vw, 100vw";
