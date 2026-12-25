"use client";

import {
  Button,
  RadioCard,
  RadioGroup,
  Skeleton,
} from "@jazlah/ui";
import { text } from "@/catalog";
import { BUTTON_QUIET } from "@/components/catalog/StatePanel";
import { adhaCopy } from "@/content/adha";
import { checkoutCopy } from "@/content/checkout";
import { slotHasRoom } from "@/features/adha/helpers";
import type { Locale } from "@/site";
import { CheckoutPart } from "./Steps";
import {
  dayReason,
  errorText,
  dayParts,
  formatWindow,
  type CheckoutDay,
} from "./helpers";
import { errorCode, type Fulfilment } from "./useCheckout";

export function DaySection({
  lang,
  method,
  selectedAddress,
  days,
  activeDate,
  activeSlotId,
  isAdhaCart = false,
  adhaCarcasses = 1,
  canPickDays,
  isPending,
  error,
  onRetry,
  patchBusy,
  patchError,
  placing,
  onChooseDay,
}: {
  lang: Locale;
  method: Fulfilment | null;
  selectedAddress: string | null;
  days: CheckoutDay[];
  activeDate: string | null;
  activeSlotId?: string | null;
  isAdhaCart?: boolean;
  adhaCarcasses?: number;
  canPickDays: boolean;
  isPending: boolean;
  error: unknown;
  onRetry: () => void;
  patchBusy: boolean;
  patchError: string | null;
  placing: boolean;
  onChooseDay: (date: string, slotId?: string) => void;
}) {
  const t = checkoutCopy[lang];
  const at = adhaCopy[lang];

  return (
    <div id="checkout-day-section">
      <CheckoutPart number={2} title={method === "pickup" ? t.day.pickupTitle : t.day.deliveryTitle} done={!!activeDate && !patchBusy}>
      {method === "delivery" && !selectedAddress && (
        <p className="mt-s8 text-web-sm text-ink-2">
          {t.day.chooseAddressFirst}
        </p>
      )}
      {isPending && !error ? (
        <div className="mt-s12 grid gap-s8" aria-busy="true">
          <Skeleton />
          <Skeleton />
          <Skeleton />
        </div>
      ) : error ? (
        <div
          role="alert"
          className="mt-s12 rounded-card border border-danger bg-danger-bg p-s12 text-danger"
        >
          {errorCode(error) === "ORDERING_PAUSED" ? (
            <p className="text-web-sm">{t.day.paused}</p>
          ) : errorCode(error) === "FULFILMENT_NOT_SUPPORTED" ? (
            <p className="text-web-sm">{t.errors.FULFILMENT_NOT_SUPPORTED}</p>
          ) : isAdhaCart ? (
        <div className="mt-s12 space-y-s16">
          <RadioGroup
            label={at.slotsHeading}
            labelHidden
            hiddenReason="The day heading names the group"
            disabled={placing || patchBusy || !canPickDays}
            loading={patchBusy}
          >
            <div className="space-y-s16">
              {days.map((d) => {
                const label = d.label ? text(d.label, lang) : dayParts(lang, d.date).weekday;
                return (
                  <div key={d.date} className="space-y-s8">
                    <div className="flex flex-wrap items-baseline justify-between gap-s8">
                      <p className="font-semibold text-ink">
                        {label} · {dayParts(lang, d.date).date}
                      </p>
                      {!d.isAvailable && (
                        <span className="text-web-xs font-medium text-danger">
                          {dayReason(lang, d.reason)}
                        </span>
                      )}
                    </div>
                    {d.slots && d.slots.length > 0 && (
                      <div className="option-grid">
                        {d.slots.map((slot) => {
                          const hasRoom = d.isAvailable && slotHasRoom(slot, adhaCarcasses);
                          const detail = !slot.isAvailable || slot.remaining <= 0
                            ? at.full
                            : slot.remaining < adhaCarcasses
                              ? at.notEnoughRoom(adhaCarcasses)
                              : at.remaining(slot.remaining);
                          return (
                            <RadioCard
                              key={slot.id}
                              name="checkout-adha-slot"
                              value={slot.id}
                              label={formatWindow(lang, slot)}
                              detail={detail}
                              checked={activeDate === d.date && activeSlotId === slot.id}
                              disabled={!hasRoom || patchBusy || !canPickDays}
                              onChange={() => onChooseDay(d.date, slot.id)}
                            />
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </RadioGroup>
          {patchBusy && (
            <p role="status" className="mt-s8 text-web-sm text-ink-2">
              {t.day.saving}
            </p>
          )}
          {patchError && (
            <p role="alert" className="mt-s8 text-web-sm text-danger">
              {patchError}
            </p>
          )}
        </div>
      ) : (
            <>
              <p className="font-medium">{t.day.errorTitle}</p>
              <p className="mt-s4 text-web-sm">{errorText(lang, error)}</p>
              <Button
                type="button"
                className={`${BUTTON_QUIET} mt-s8 px-s16 py-s8 text-web-sm`}
                onClick={onRetry}
              >
                {t.retry}
              </Button>
            </>
          )}
        </div>
      ) : days.length === 0 ? (
        <p className="mt-s12 text-web-sm text-ink-2">{t.day.empty}</p>
      ) : isAdhaCart ? (
        <div className="mt-s12 space-y-s16">
          <RadioGroup
            label={at.slotsHeading}
            labelHidden
            hiddenReason="The day heading names the group"
            disabled={placing || patchBusy || !canPickDays}
            loading={patchBusy}
          >
            <div className="space-y-s16">
              {days.map((d) => {
                const label = d.label ? text(d.label, lang) : dayParts(lang, d.date).weekday;
                return (
                  <div key={d.date} className="space-y-s8">
                    <div className="flex flex-wrap items-baseline justify-between gap-s8">
                      <p className="font-semibold text-ink">
                        {label} · {dayParts(lang, d.date).date}
                      </p>
                      {!d.isAvailable && (
                        <span className="text-web-xs font-medium text-danger">
                          {dayReason(lang, d.reason)}
                        </span>
                      )}
                    </div>
                    {d.slots && d.slots.length > 0 && (
                      <div className="option-grid">
                        {d.slots.map((slot) => {
                          const hasRoom = d.isAvailable && slotHasRoom(slot, adhaCarcasses);
                          const detail = !slot.isAvailable || slot.remaining <= 0
                            ? at.full
                            : slot.remaining < adhaCarcasses
                              ? at.notEnoughRoom(adhaCarcasses)
                              : at.remaining(slot.remaining);
                          return (
                            <RadioCard
                              key={slot.id}
                              name="checkout-adha-slot"
                              value={slot.id}
                              label={formatWindow(lang, slot)}
                              detail={detail}
                              checked={activeDate === d.date && activeSlotId === slot.id}
                              disabled={!hasRoom || patchBusy || !canPickDays}
                              onChange={() => onChooseDay(d.date, slot.id)}
                            />
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </RadioGroup>
          {patchBusy && (
            <p role="status" className="mt-s8 text-web-sm text-ink-2">
              {t.day.saving}
            </p>
          )}
          {patchError && (
            <p role="alert" className="mt-s8 text-web-sm text-danger">
              {patchError}
            </p>
          )}
        </div>
      ) : (
        <div className="mt-s12">
          <RadioGroup
            label={t.day.legend}
            labelHidden
            hiddenReason="The day heading names the group"
            disabled={placing || patchBusy || !canPickDays}
            loading={patchBusy}
          >
            <div className="day-grid">
              {days.map((d) => (
                <RadioCard
                  key={d.date}
                  name="checkout-day"
                  value={d.date}
                  label={dayParts(lang, d.date).weekday}
                  detail={dayParts(lang, d.date).date}
                  checked={activeDate === d.date}
                  disabled={!d.isAvailable || patchBusy || !canPickDays}
                  onChange={() => onChooseDay(d.date)}
                  tile
                  trailing={
                    !d.isAvailable ? (
                      <span className="text-web-sm font-medium text-ink-2">{dayReason(lang, d.reason)}</span>
                    ) : d.window ? (
                      <span className="whitespace-nowrap text-web-sm font-medium">{formatWindow(lang, d.window)}</span>
                    ) : undefined
                  }
                />
              ))}
            </div>
          </RadioGroup>
          {patchBusy && (
            <p role="status" className="mt-s8 text-web-sm text-ink-2">
              {t.day.saving}
            </p>
          )}
          {patchError && (
            <p role="alert" className="mt-s8 text-web-sm text-danger">
              {patchError}
            </p>
          )}
        </div>
      )}
    </CheckoutPart>
    </div>
  );
}
