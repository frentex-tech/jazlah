"use client";

import {
  Badge,
  Button,
  Card,
  RadioCard,
  RadioGroup,
  Skeleton,
  Switch,
} from "@jazlah/ui";
import { sar as formatMoney } from "@jazlah/ui/format";
import { BUTTON_QUIET } from "@/components/catalog/StatePanel";
import { checkoutCopy } from "@/content/checkout";
import type { Locale } from "@/site";
import { errorText } from "./helpers";
import type { MethodRow, PaymentMethod } from "./useCheckout";

export function PaymentSection({
  lang,
  isPending,
  error,
  onRetry,
  rows,
  chosen,
  onSelectPayment,
  tender,
  useWallet,
  methodsTotal,
  onToggleWallet,
  disabled,
}: {
  lang: Locale;
  isPending: boolean;
  error: unknown;
  onRetry: () => void;
  rows: MethodRow[];
  chosen: MethodRow | null;
  onSelectPayment: (method: PaymentMethod) => void;
  tender: number | null;
  useWallet: boolean;
  methodsTotal: number;
  onToggleWallet: (on: boolean) => void;
  disabled: boolean;
}) {
  const t = checkoutCopy[lang];

  return (
    <Card>
      <h2 className="display text-web-2xl text-ink">
        <span aria-hidden="true" className="me-s8 text-primary">
          3.
        </span>
        {t.payment.title}
      </h2>
      {isPending && !error ? (
        <div className="mt-s12 grid gap-s8" aria-busy="true">
          <Skeleton />
          <Skeleton />
        </div>
      ) : error ? (
        <div
          role="alert"
          className="mt-s12 rounded-card border border-danger bg-danger-bg p-s12 text-danger"
        >
          <p className="font-medium">{t.payment.errorTitle}</p>
          <p className="mt-s4 text-web-sm">{errorText(lang, error)}</p>
          <Button
            type="button"
            className={`${BUTTON_QUIET} mt-s8 px-s16 py-s8 text-web-sm`}
            onClick={onRetry}
          >
            {t.retry}
          </Button>
        </div>
      ) : rows.length === 0 ? (
        <p className="mt-s12 text-web-sm text-ink-2">{t.payment.empty}</p>
      ) : (
        <div className="mt-s12">
          <RadioGroup
            label={t.payment.legend}
            labelHidden
            hiddenReason="The payment heading names the group"
            disabled={disabled}
          >
            <div className="grid gap-s8">
              {rows.map((r) => (
                <RadioCard
                  key={r.method}
                  name="checkout-payment"
                  value={r.method}
                  label={r.label}
                  detail={r.detail}
                  hint={r.reason}
                  checked={chosen?.method === r.method}
                  disabled={!r.available || disabled}
                  onChange={() => onSelectPayment(r.method)}
                  trailing={r.badge ? <Badge>{r.badge}</Badge> : undefined}
                />
              ))}
            </div>
          </RadioGroup>
          {tender !== null && (
            <div className="mt-s12 rounded-card bg-surface-muted p-s12">
              <Switch
                label={t.payment.useWallet(formatMoney(tender, lang))}
                hint={t.payment.walletHint}
                checked={useWallet}
                disabled={disabled}
                onChange={(e) => onToggleWallet(e.target.checked)}
              />
              {useWallet && (
                <p
                  role="status"
                  className="mt-s8 text-web-sm font-medium text-ink"
                >
                  {t.payment.walletRemaining(
                    formatMoney(methodsTotal - tender, lang),
                  )}
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
