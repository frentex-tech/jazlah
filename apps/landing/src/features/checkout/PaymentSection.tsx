"use client";

import {
  Badge,
  Button,
  RadioCard,
  RadioGroup,
  Skeleton,
  Switch,
  TextField,
} from "@jazlah/ui";
import { CoinsIcon, CreditCardIcon, WalletIcon } from "@jazlah/icons";
import { formatNumber, sar as formatMoney } from "@jazlah/ui/format";
import { BUTTON_QUIET } from "@/components/catalog/StatePanel";
import { adhaCopy } from "@/content/adha";
import { checkoutCopy } from "@/content/checkout";
import type { Locale } from "@/site";
import { CheckoutPart } from "./Steps";
import { errorText } from "./helpers";
import type { CheckoutTotals } from "./totals";
import type { MethodRow, PaymentMethod, PointsSummary } from "./useCheckout";

function MethodIcon({ method }: { method: PaymentMethod }) {
  const Icon = method === "cod" ? CoinsIcon : method === "wallet" ? WalletIcon : CreditCardIcon;
  return <Icon aria-hidden size={24} className="text-ink-2" />;
}

export function PaymentSection({
  lang,
  isPending,
  error,
  onRetry,
  rows,
  chosen,
  onSelectPayment,
  walletEnabled,
  tender,
  useWallet,
  onToggleWallet,
  loyaltyEnabled,
  pointsPending,
  pointsError,
  onRetryPoints,
  pointsData,
  totals,
  usePoints,
  pointsInput,
  pointsInputError,
  onTogglePoints,
  onChangePoints,
  onBlurPoints,
  disabled,
  isAdhaCart = false,
}: {
  lang: Locale;
  isPending: boolean;
  error: unknown;
  onRetry: () => void;
  rows: MethodRow[];
  chosen: MethodRow | null;
  onSelectPayment: (method: PaymentMethod) => void;
  walletEnabled: boolean;
  tender: number | null;
  useWallet: boolean;
  onToggleWallet: (on: boolean) => void;
  loyaltyEnabled: boolean;
  pointsPending: boolean;
  pointsError: unknown;
  onRetryPoints: () => void;
  pointsData: PointsSummary | undefined;
  totals: CheckoutTotals;
  usePoints: boolean;
  pointsInput: string;
  pointsInputError: string | null;
  onTogglePoints: (on: boolean) => void;
  onChangePoints: (value: string) => void;
  onBlurPoints: () => void;
  disabled: boolean;
  isAdhaCart?: boolean;
}) {
  const t = checkoutCopy[lang];

  return (
    <CheckoutPart number={3} title={t.payment.title} done={!!chosen}>
      {isAdhaCart && (
        <p className="mt-s8 text-web-xs text-ink-2">
          {adhaCopy[lang].payment.noCodNote}
        </p>
      )}

      {loyaltyEnabled && (
        <div
          className="mt-s16 rounded-control border border-border p-s16"
          data-testid="checkout-points-box"
        >
          {pointsPending && !pointsError ? (
            <div className="grid gap-s8" aria-busy="true">
              <p className="text-web-sm text-ink-2">
                {t.payment.pointsLoading}
              </p>
              <Skeleton />
            </div>
          ) : pointsError ? (
            <div role="alert" className="grid gap-s8 text-danger">
              <p className="text-web-sm font-medium">{t.payment.pointsError}</p>
              <div>
                <Button
                  type="button"
                  className={`${BUTTON_QUIET} px-s16 py-s8 text-web-sm`}
                  onClick={onRetryPoints}
                >
                  {t.retry}
                </Button>
              </div>
            </div>
          ) : pointsData ? (
            totals.canUsePoints ? (
              <div className="grid gap-s12">
                <Switch
                  label={t.payment.usePoints(
                    formatNumber(totals.maxPoints),
                    formatMoney(
                      totals.maxPoints * pointsData.halalasPerPoint,
                      lang,
                    ),
                  )}
                  hint={t.payment.pointsHint(
                    formatNumber(totals.minPoints),
                    formatNumber(totals.maxPoints),
                    formatNumber(pointsData.maxRedeemPercent),
                  )}
                  checked={usePoints}
                  disabled={disabled}
                  onChange={(e) => onTogglePoints(e.target.checked)}
                />
                {usePoints && (
                  <div className="grid gap-s8">
                    <TextField
                      type="number"
                      inputMode="numeric"
                      dir="ltr"
                      min={totals.minPoints}
                      max={totals.maxPoints}
                      step={1}
                      label={t.payment.pointsInputLabel}
                      hint={t.payment.pointsInputHint(
                        formatNumber(totals.minPoints),
                        formatNumber(totals.maxPoints),
                      )}
                      error={pointsInputError ?? undefined}
                      value={pointsInput}
                      disabled={disabled}
                      onChange={(e) => onChangePoints(e.target.value)}
                      onBlur={onBlurPoints}
                    />
                    {!pointsInputError && totals.pointsDiscountHalalas > 0 && (
                      <p
                        role="status"
                        className="text-web-sm font-medium text-ink"
                      >
                        {t.payment.pointsDiscountPreview(
                          formatMoney(totals.pointsDiscountHalalas, lang),
                        )}
                      </p>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="grid gap-s4">
                <p className="font-semibold text-ink">
                  {t.payment.pointsTitle}
                </p>
                <p className="text-web-sm text-ink-2">
                  {totals.pointsIneligibleReason === "balance_below_minimum"
                    ? t.payment.pointsIneligibleBalance(
                        formatNumber(pointsData.balancePoints),
                        formatNumber(pointsData.minimumRedeemPoints),
                      )
                    : t.payment.pointsIneligibleOrder(
                        formatNumber(pointsData.minimumRedeemPoints),
                        formatNumber(pointsData.maxRedeemPercent),
                      )}
                </p>
              </div>
            )
          ) : null}
        </div>
      )}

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
                  trailing={r.badge ? <Badge>{r.badge}</Badge> : <MethodIcon method={r.method} />}
                />
              ))}
            </div>
          </RadioGroup>
          {walletEnabled && totals.walletCoversAll && (
            <p
              role="status"
              className="mt-s12 rounded-card bg-surface-muted p-s12 text-web-sm font-medium text-ink"
            >
              {t.payment.walletCoversAll}
            </p>
          )}
          {walletEnabled && tender !== null && (
            <div className="mt-s12 rounded-control border border-border p-s16">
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
                    formatMoney(totals.remainingHalalas, lang),
                  )}
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </CheckoutPart>
  );
}
