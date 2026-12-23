"use client";
import { useState } from "react";
import { Link } from "@jazlah/ui";

/** Private photo links die within minutes. One that fails after this long is renewed; a newer one is broken. */
const LINK_LIFE = 60_000;

/**
 * A private photo behind a short-lived link. When it fails, an old link is renewed through `reload`.
 * One that fails while fresh cannot be drawn here (HEIC in most browsers): it becomes a link to the file.
 */
export function PrivatePhoto({
  src,
  alt,
  loadedAt,
  reload,
  className,
}: {
  src: string;
  alt: string;
  loadedAt: number;
  reload: () => void;
  className: string;
}) {
  const [failed, setFailed] = useState("");
  if (failed === src)
    return (
      <Link
        className="flex size-full min-h-touch items-center justify-center p-s12 text-center text-web-sm text-ink underline"
        href={src}
        target="_blank"
        rel="noopener noreferrer"
      >
        {alt}
      </Link>
    );
  return (
    <img
      src={src}
      alt={alt}
      className={className}
      onError={() => {
        if (Date.now() - loadedAt > LINK_LIFE) reload();
        else setFailed(src);
      }}
    />
  );
}
