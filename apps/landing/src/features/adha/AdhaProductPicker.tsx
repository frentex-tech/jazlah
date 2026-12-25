"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button, RadioCard, RadioGroup, Skeleton } from "@jazlah/ui";
import { catalog, text } from "@/catalog";
import { BUTTON_QUIET } from "@/components/catalog/StatePanel";
import { adhaCopy } from "@/content/adha";
import { dayReason, formatDay, formatWindow } from "@/features/checkout/helpers";
import { loadErrorText } from "@/features/shared/display";
import type { Locale } from "@/site";
import {
  loadAdhaChoice,
  saveAdhaChoice,
  slotHasRoom,
  type AdhaChoice,
  type PublicAdhaVendorDays,
} from "./helpers";

function dayButtonClass(active: boolean) {
  return active
    ? "min-h-touch w-full rounded-control bg-primary px-s12 py-s8 text-web-sm font-semibold text-white"
    : "min-h-touch w-full rounded-control border border-border bg-white px-s12 py-s8 text-web-sm font-medium text-ink hover:border-primary";
}

export function AdhaProductPicker({
  lang,
  vendorId,
  productId,
  selectedCutId,
  quantity,
  hasCookOption,
  onBlockedChange,
}: {
  lang: Locale;
  vendorId: string;
  productId: string;
  selectedCutId: string | null;
  quantity: number;
  hasCookOption: boolean;
  onBlockedChange?: (reason: string | null) => void;
}) {
  const t = adhaCopy[lang];
  const [selectedDate, setSelectedDate] = useState<string | null>(() => {
    const stored = loadAdhaChoice();
    return stored && stored.vendorId === vendorId && stored.productId === productId
      ? stored.date
      : null;
  });
  const [choice, setChoice] = useState<AdhaChoice | null>(() => {
    const stored = loadAdhaChoice();
    return stored && stored.vendorId === vendorId && stored.productId === productId
      ? stored
      : null;
  });

  const query = useQuery({
    queryKey: ["public", "adha", "days", vendorId, productId],
    queryFn: ({ signal }) => {
      const qs = new URLSearchParams({ vendorId, productId });
      return catalog<PublicAdhaVendorDays>(`/adha-season/days/?${qs.toString()}`, signal);
    },
    retry: false,
    staleTime: 0,
  });

  const days = query.data?.days ?? [];
  const activeDay =
    days.find((d) => d.date === (selectedDate ?? choice?.date)) ??
    days.find((d) => d.isAvailable) ??
    days[0] ??
    null;

  const unavailableCuts = activeDay ? activeDay.cuts.filter((c) => !c.available) : [];
  const selectedCutBlocked = selectedCutId
    ? unavailableCuts.find((c) => c.cutId === selectedCutId)
    : undefined;
  const cookingBlocked = !!activeDay && hasCookOption && !activeDay.cookingAllowed;

  const blockedReason =
    !query.isPending && !query.isError && days.length === 0
      ? t.noDaysOpen
      : selectedCutBlocked
        ? text(selectedCutBlocked.unavailableReason, lang) || t.dayReasons.CUT_NOT_ALLOWED
        : cookingBlocked
          ? t.noCookingOnDay
          : null;

  useEffect(() => {
    onBlockedChange?.(blockedReason);
  }, [blockedReason, onBlockedChange]);

  // Clear stored choice if the chosen slot no longer has room for the current quantity or day is unavailable.
  useEffect(() => {
    if (!choice || days.length === 0) return;
    const day = days.find((d) => d.date === choice.date);
    const slot = day?.isAvailable ? day.slots.find((s) => s.id === choice.slotId) : undefined;
    if (!slot || !slotHasRoom(slot, quantity)) {
      setChoice(null);
      saveAdhaChoice(null);
    }
  }, [choice, days, quantity]);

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

  if (days.length === 0 || !activeDay) {
    return (
      <section aria-labelledby="adha-picker-heading" className="space-y-s8 border-t border-border pt-s24">
        <h2 id="adha-picker-heading" className="display text-web-xl text-ink">
          {t.slotsHeading}
        </h2>
        <p className="text-web-sm text-ink-2">{t.noDaysOpen}</p>
      </section>
    );
  }

  const pickSlot = (date: string, slotId: string) => {
    const next: AdhaChoice = { vendorId, productId, date, slotId };
    setSelectedDate(date);
    setChoice(next);
    saveAdhaChoice(next);
  };

  return (
    <section aria-labelledby="adha-picker-heading" className="space-y-s16 border-t border-border pt-s24">
      <h2 id="adha-picker-heading" className="display text-web-xl text-ink">
        {t.slotsHeading}
      </h2>

      <div
        className="grid grid-cols-2 gap-s8 sm:grid-cols-4"
        role="group"
        aria-label={t.daysHeading}
      >
        {days.map((day) => {
          const active = day.date === activeDay.date;
          return (
            <Button
              key={day.date}
              type="button"
              aria-pressed={active}
              onClick={() => {
                setSelectedDate(day.date);
                const firstFit = day.isAvailable
                  ? day.slots.find((s) => slotHasRoom(s, quantity))
                  : undefined;
                if (firstFit) {
                  pickSlot(day.date, firstFit.id);
                } else {
                  setChoice(null);
                  saveAdhaChoice(null);
                }
              }}
              className={dayButtonClass(active)}
            >
              <span className="block truncate">{text(day.label, lang)}</span>
              <span className="block text-web-xs opacity-85">{formatDay(lang, day.date)}</span>
            </Button>
          );
        })}
      </div>

      {!activeDay.isAvailable && (
        <p role="status" className="text-web-sm text-danger">
          {dayReason(lang, "PAST_CUTOFF", true)}
        </p>
      )}

      <RadioGroup
        label={t.slotsHeading}
        labelHidden
        hiddenReason="Visible section heading above"
      >
        <div className="option-grid">
          {activeDay.slots.map((slot) => {
            const fits = activeDay.isAvailable && slotHasRoom(slot, quantity);
            const detail =
              !slot.isAvailable || slot.remaining <= 0
                ? t.full
                : slot.remaining < quantity
                  ? t.notEnoughRoom(quantity)
                  : t.remaining(slot.remaining);
            return (
              <RadioCard
                key={slot.id}
                name="product-adha-slot"
                value={slot.id}
                checked={choice?.date === activeDay.date && choice?.slotId === slot.id}
                disabled={!fits}
                onChange={() => pickSlot(activeDay.date, slot.id)}
                label={formatWindow(lang, slot)}
                detail={detail}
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

      {cookingBlocked && (
        <p role="alert" className="text-web-sm text-danger">
          {t.noCookingOnDay}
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
