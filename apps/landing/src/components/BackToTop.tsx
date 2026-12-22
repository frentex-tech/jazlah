"use client";
import { useEffect, useState } from "react";
import { IconButton } from "@jazlah/ui";
import { ArrowUpIcon } from "@jazlah/icons";

/** Stays in the corner of every page and shows once the visitor has scrolled a screen down. */
export function BackToTop({ label }: { label: string }) {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const check = () => setShown(window.scrollY > window.innerHeight);
    check();
    window.addEventListener("scroll", check, { passive: true });
    return () => window.removeEventListener("scroll", check);
  }, []);
  if (!shown) return null;
  return (
    <div className="to-top">
      <IconButton
        label={label}
        className="grid size-s48 place-items-center rounded-full border border-white/40 bg-gold-bright text-primary-deep shadow-pop hover:bg-white"
        onClick={() => window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })}
      >
        <ArrowUpIcon aria-hidden size={22} weight="bold" />
      </IconButton>
    </div>
  );
}
