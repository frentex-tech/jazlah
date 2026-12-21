import type { ReactNode } from "react";
import { ArrowRightIcon } from "@jazlah/icons";
export function Forward() {
  return (
    <ArrowRightIcon aria-hidden size={20} className="shrink-0 rtl:rotate-180" />
  );
}
export function SectionHeader({
  title,
  children,
  id,
}: {
  title: string;
  children?: ReactNode;
  id?: string;
}) {
  return (
    <div className="mb-s16 flex flex-wrap items-center justify-between gap-s8 md:mb-s24">
      <h2 id={id} className="section-title">
        {title}
      </h2>
      {children}
    </div>
  );
}
