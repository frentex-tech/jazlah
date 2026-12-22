"use client";
import { IconButton } from "@jazlah/ui";
import { ArrowUpIcon } from "@jazlah/icons";

export function BackToTop({ label }: { label: string }) {
  return (
    <IconButton
      label={label}
      className="grid size-s52 place-items-center rounded-control bg-gold-bright text-primary-deep hover:bg-white"
      onClick={() => window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })}
    >
      <ArrowUpIcon aria-hidden size={24} weight="bold" />
    </IconButton>
  );
}
