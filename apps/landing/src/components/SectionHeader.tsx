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
  lead,
}: {
  title: string;
  lead?: string;
  children?: ReactNode;
  id?: string;
}) {
  return (
    <div className="mb-s20 flex flex-wrap items-end justify-between gap-s8 md:mb-s32">
      <div>
        <h2 id={id} className="section-title">
          {title}
        </h2>
        {lead && <p className="mt-s8 max-w-s62ch text-ink-2 md:text-web-lg">{lead}</p>}
      </div>
      {children}
    </div>
  );
}
