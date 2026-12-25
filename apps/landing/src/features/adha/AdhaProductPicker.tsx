"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button, RadioCard, RadioGroup, Skeleton } from "@jazlah/ui";
import { catalog, text } from "@/catalog";
import { BUTTON_QUIET } from "@/components/catalog/StatePanel";
import { adhaCopy } from "@/content/adha";
import { formatDay, formatWindow } from "@/features/checkout/helpers";
import { loadErrorText } from "@/features/shared/display";
import type { Locale } from "@/site";
import {
  loadAdhaChoice,
  saveAdhaChoice,
  type PublicAdhaVendorDays,
} from "./helpers";

export function AdhaProductPicker({
  lang,
  vendorId,
  productId,
  selectedCutId,
}: {
  lang: Locale;
  vendorId: string;
  productId: string;
  selectedCutId: string | null;
}) {
  const t = adhaCopy[lang];
  const [choice, setChoice] = useState(() => loadAdhaChoice());

  const query = useQuery({
    queryKey: ["public-adha-days", vendorId, productId],
    queryFn: ({ signal }) => {
      const qs = new URLSearchParams({ vendorId, productId });
      return catalog<PublicAdhaVendorDays>(`/adha-season/days/?${qs.toString()}`, signal);
    },
    staleTime: 0,
  });

  if (query.isPending) {
    return (
      <section aria-labelledby="adha-picker-heading" className="space-y-s12 border-t border-border pt-s24" aria-busy="true">
        <h2 id="adha-picker-heading" className="display text-web-xl text-ink">
          {t.slotsHeading}
        </h2>
        <Skeleton />
      </section>
    );
  }

  if (query.isError && !query.data) {
    return (
      <section aria-labelledby="adha-picker-heading" className="space-y-s12 border-t border-border pt-s24">
        <h2 id="adha-picker-heading" className="display text-web-xl text-ink">
          {t.slotsHeading}
        </h2>
        <p role="alert" className="text-web-sm text-danger">
          {loadErrorText(t.error, query.error)}
        </p>
        <Button type="button" className={BUTTON_QUIET} onClick={() => void query.refetch()}>
          {t.error.retry}
        </Button>
      </section>
    );
  }

  const days = query.data?.days ?? [];
  if (days.length === 0) return null;

  const activeDay =
    days.find((d) => d.date === choice?.date) ??
    days.find((d) => d.isAvailable) ??
    days[0];
  const unavailableCuts = activeDay.cuts.filter((c) => !c.available);
  const selectedCutBlocked = selectedCutId
    ? unavailableCuts.find((c) => c.cutId === selectedCutId)
    : undefined;

  const pickSlot = (date: string, slotId: string) => {
    const next = { date, slotId };
    setChoice(next);
    saveAdhaChoice(next);
  };

  return (
    <section aria-labelledby="adha-picker-heading" className="space-y-s16 border-t border-border pt-s24">
      <h2 id="adha-picker-heading" className="display text-web-xl text-ink">
        {t.slotsHeading}
      </h2>

      <div className="flex flex-wrap gap-s8" role="group" aria-label={t.daysHeading}>
        {days.map((day) => {
          const active = day.date === activeDay.date;
          return (
            <Button
              key={day.date}
              type="button"
              aria-pressed={active}
              onClick={() => {
                const firstAvailable = day.slots.find((s) => s.isAvailable);
                const next = { date: day.date, slotId: firstAvailable?.id ?? "" };
                setChoice(next);
                if (firstAvailable) saveAdhaChoice(next);
              }}
              className={
                active
                  ? "min-h-touch rounded-control bg-primary px-s14 text-web-sm font-semibold text-white"
                  : "min-h-touch rounded-control border border-border bg-white px-s14 text-web-sm font-medium text-ink hover:border-primary"
              }
            >
              {text(day.label, lang)} · {formatDay(lang, day.date)}
            </Button>
          );
        })}
      </div>

      <RadioGroup
        label={t.slotsHeading}
        labelHidden
        hiddenReason="Visible section heading above"
      >
        <div className="option-grid">
          {activeDay.slots.map((slot) => {
            const full = !slot.isAvailable || slot.remaining <= 0;
            return (
              <RadioCard
                key={slot.id}
                name="product-adha-slot"
                value={slot.id}
                checked={choice?.date === activeDay.date && choice?.slotId === slot.id}
                disabled={full}
                onChange={() => pickSlot(activeDay.date, slot.id)}
                label={formatWindow(lang, slot)}
                detail={full ? t.full : t.remaining(slot.remaining)}
              />
            );
          })}
        </div>
      </RadioGroup>

      {selectedCutBlocked && (
        <p role="alert" className="text-web-sm text-danger">
          {text(selectedCutBlocked.unavailableReason, lang) || t.dayReasons.CUT_NOT_ALLOWED}
        </p>
      )}

      {unavailableCuts.length > 0 && (
        <div className="rounded-control border border-border bg-surface-muted p-s12 text-web-xs text-ink-2">
          <p className="font-semibold text-ink">{t.cutUnavailableHeading}</p>
          <ul className="mt-s6 space-y-s4">
            {unavailableCuts.map((c) => (
              <li key={c.cutId}>
                <span className="font-medium text-ink">{text(c.name, lang)}:</span>{" "}
                {text(c.unavailableReason, lang) || t.dayReasons.CUT_NOT_ALLOWED}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
