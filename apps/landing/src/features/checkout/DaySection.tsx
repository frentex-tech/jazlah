"use client";

import {
  Badge,
  Button,
  Card,
  RadioCard,
  RadioGroup,
  Skeleton,
} from "@jazlah/ui";
import { BUTTON_QUIET } from "@/components/catalog/StatePanel";
import { checkoutCopy } from "@/content/checkout";
import type { Locale } from "@/site";
import {
  dayReason,
  errorText,
  formatDay,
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
  canPickDays: boolean;
  isPending: boolean;
  error: unknown;
  onRetry: () => void;
  patchBusy: boolean;
  patchError: string | null;
  placing: boolean;
  onChooseDay: (date: string) => void;
}) {
  const t = checkoutCopy[lang];

  return (
    <Card>
      <h2 className="display text-web-2xl text-ink">
        <span aria-hidden="true" className="me-s8 text-primary">
          2.
        </span>
        {method === "pickup" ? t.day.pickupTitle : t.day.deliveryTitle}
      </h2>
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
      ) : (
        <div className="mt-s12">
          <RadioGroup
            label={t.day.legend}
            labelHidden
            hiddenReason="The day heading names the group"
            disabled={placing || patchBusy || !canPickDays}
            loading={patchBusy}
          >
            <div className="grid gap-s8">
              {days.map((d) => (
                <RadioCard
                  key={d.date}
                  name="checkout-day"
                  value={d.date}
                  label={formatDay(lang, d.date)}
                  detail={
                    d.window ? formatWindow(lang, d.window) : undefined
                  }
                  hint={!d.isAvailable ? dayReason(lang, d.reason) : undefined}
                  checked={activeDate === d.date}
                  disabled={!d.isAvailable || patchBusy || !canPickDays}
                  onChange={() => onChooseDay(d.date)}
                  trailing={
                    !d.isAvailable ? (
                      <Badge>{t.payment.unavailableBadge}</Badge>
                    ) : activeDate === d.date ? (
                      <Badge>{t.day.selected}</Badge>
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
    </Card>
  );
}
