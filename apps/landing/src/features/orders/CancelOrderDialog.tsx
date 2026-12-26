"use client";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Button,
  Dialog,
  PriceTag,
  Select,
  Skeleton,
  Textarea,
} from "@jazlah/ui";
import type { components } from "@jazlah/api-client";
import { BffError, useBff } from "@/client";
import { BUTTON, BUTTON_QUIET } from "@/components/catalog/StatePanel";
import { toast } from "@/components/toast";
import { attempt, type Order } from "@/features/checkout/helpers";
import { loadErrorText } from "@/features/shared/display";
import { ordersCopy, type CancelReasonKey } from "@/content/orders";
import type { Locale } from "@/site";

type CancellationQuote =
  components["schemas"]["CancellationQuoteResponseDto"];

export function CancelOrderDialog({
  lang,
  order,
  onDismiss,
  onCancelNotAllowed,
}: {
  lang: Locale;
  order: Order;
  onDismiss: () => void;
  onCancelNotAllowed: (adhaClosed?: boolean) => void;
}) {
  const request = useBff();
  const queryClient = useQueryClient();
  const t = ordersCopy[lang];
  const [reason, setReason] = useState<CancelReasonKey>("changed_mind");
  const [note, setNote] = useState("");
  const [refundTo, setRefundTo] = useState<"wallet" | "card">("wallet");
  const [cancelError, setCancelError] = useState<string | null>(null);

  const quoteQuery = useQuery<CancellationQuote>({
    queryKey: ["order-cancel-quote", order.id],
    staleTime: 0,
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
    queryFn: ({ signal }) =>
      request("/v1/customer/orders/{id}/cancellation-quote", "get", {
        id: order.id,
        signal,
      }),
  });

  useEffect(() => {
    if (
      quoteQuery.error instanceof BffError &&
      (quoteQuery.error.code === "CANCEL_NOT_ALLOWED" ||
        quoteQuery.error.code === "ADHA_CANCEL_WINDOW_CLOSED")
    ) {
      onCancelNotAllowed(quoteQuery.error.code === "ADHA_CANCEL_WINDOW_CLOSED");
      onDismiss();
    }
  }, [quoteQuery.error, onCancelNotAllowed, onDismiss]);

  const quote = quoteQuery.data;
  const hasRefund = (quote?.refundHalalas ?? 0) > 0;
  const effectiveRefundTo: "wallet" | "card" =
    hasRefund && quote?.originalAllowed ? refundTo : "wallet";

  const cancelMutation = useMutation({
    mutationFn: async () => {
      const trimmed = note.trim();
      const body = {
        reason,
        refundTo: effectiveRefundTo,
        ...(trimmed ? { note: trimmed } : {}),
      };
      const op = await attempt("order-cancel", {
        orderId: order.id,
        ...body,
      });
      try {
        const updated = await request("/v1/customer/orders/{id}/cancel", "post", {
          id: order.id,
          idempotencyKey: op.key,
          body,
        });
        op.complete();
        return updated;
      } catch (err) {
        if (
          err instanceof BffError &&
          (err.code === "CANCEL_NOT_ALLOWED" ||
            err.code === "ADHA_CANCEL_WINDOW_CLOSED" ||
            err.code === "IDEMPOTENCY_KEY_REUSED" ||
            err.code === "FEATURE_DISABLED")
        ) {
          op.complete();
        }
        throw err;
      }
    },
    onSuccess: (updated) => {
      queryClient.setQueryData(["order", order.id], updated);
      void queryClient.invalidateQueries({ queryKey: ["orders"] });
      void queryClient.invalidateQueries({ queryKey: ["wallet"] });
      void queryClient.invalidateQueries({ queryKey: ["points"] });
      setCancelError(null);
      toast({ text: t.cancel.success });
      onDismiss();
    },
    onError: (err) => {
      if (err instanceof BffError) {
        if (
          err.code === "CANCEL_NOT_ALLOWED" ||
          err.code === "ADHA_CANCEL_WINDOW_CLOSED"
        ) {
          onCancelNotAllowed(err.code === "ADHA_CANCEL_WINDOW_CLOSED");
          onDismiss();
          return;
        }
        if (err.code === "IDEMPOTENCY_KEY_REUSED") {
          setCancelError(t.cancel.idempotencyChanged);
          return;
        }
        if (err.code === "FEATURE_DISABLED") {
          setCancelError(t.cancel.featureDisabled);
          return;
        }
        if (err.status === 429 || err.code === "RATE_LIMITED") {
          setCancelError(t.error.rateLimited(err.retryAfter || "60"));
          return;
        }
      }
      setCancelError(t.cancel.failed);
    },
  });

  const quoteErrorText =
    quoteQuery.error instanceof BffError &&
    quoteQuery.error.code === "FEATURE_DISABLED"
      ? t.cancel.featureDisabled
      : loadErrorText(
          { ...t.error, description: t.cancel.quoteError },
          quoteQuery.error,
        );

  const canRetryQuote =
    !(quoteQuery.error instanceof BffError) ||
    quoteQuery.error.code !== "FEATURE_DISABLED";

  const showQuoteBreakdown =
    !!quote && (hasRefund || quote.cancellationFeeHalalas > 0);

  return (
    <Dialog
      label={t.cancel.dialogTitle}
      close={t.cancel.close}
      onDismiss={onDismiss}
    >
      <div className="grid gap-s12">
        <p className="text-web-sm text-ink-2">{t.cancel.dialogBody}</p>

        {quoteQuery.isPending && (
          <div className="grid gap-s8" aria-busy="true">
            <Skeleton />
            <Skeleton />
          </div>
        )}

        {quoteQuery.isError && (
          <div className="grid gap-s8 rounded-control border border-danger/30 bg-primary-soft p-s12">
            <p role="alert" className="text-web-sm text-danger">
              {quoteErrorText}
            </p>
            {canRetryQuote && (
              <div>
                <Button
                  className={BUTTON_QUIET}
                  onClick={() => void quoteQuery.refetch()}
                >
                  {t.cancel.quoteRetry}
                </Button>
              </div>
            )}
          </div>
        )}

        {quote && (
          <>
            {showQuoteBreakdown && (
              <dl className="grid gap-s6 rounded-control border border-border bg-surface-muted p-s12 text-web-sm">
                <div className="flex justify-between gap-s8">
                  <dt className="text-ink-2">{t.cancel.quoteItems}</dt>
                  <dd className="font-semibold text-ink">
                    <PriceTag lang={lang} halalas={quote.itemsHalalas} />
                  </dd>
                </div>
                <div className="flex justify-between gap-s8">
                  <dt className="text-ink-2">{t.cancel.quoteDelivery}</dt>
                  <dd className="font-semibold text-ink">
                    {quote.deliveryFeeHalalas > 0 ? (
                      <PriceTag
                        lang={lang}
                        halalas={quote.deliveryFeeHalalas}
                      />
                    ) : (
                      t.summary.free
                    )}
                  </dd>
                </div>
                <div className="flex justify-between gap-s8">
                  <dt className="text-ink-2">{t.cancel.quoteFee}</dt>
                  <dd className="font-semibold text-ink">
                    <PriceTag
                      lang={lang}
                      halalas={quote.cancellationFeeHalalas}
                    />
                  </dd>
                </div>
                {hasRefund && (
                  <div className="flex justify-between gap-s8 border-t border-border pt-s6 font-bold text-ink">
                    <dt>{t.cancel.quoteRefund}</dt>
                    <dd>
                      <PriceTag lang={lang} halalas={quote.refundHalalas} />
                    </dd>
                  </div>
                )}
              </dl>
            )}

            <Select
              label={t.cancel.reasonLabel}
              value={reason}
              onChange={(e) => setReason(e.target.value as CancelReasonKey)}
            >
              {(Object.keys(t.cancel.reasons) as CancelReasonKey[]).map((k) => (
                <option key={k} value={k}>
                  {t.cancel.reasons[k]}
                </option>
              ))}
            </Select>

            {hasRefund &&
              (quote.originalAllowed ? (
                <Select
                  label={t.cancel.refundLabel}
                  value={refundTo}
                  onChange={(e) =>
                    setRefundTo(e.target.value as "wallet" | "card")
                  }
                >
                  <option value="wallet">{t.cancel.refundWallet}</option>
                  <option value="card">
                    {quote.cardLast4
                      ? t.cancel.refundCardLast4(quote.cardLast4)
                      : t.cancel.refundCard}
                  </option>
                </Select>
              ) : (
                <p className="rounded-control bg-surface-muted p-s10 text-web-sm text-ink">
                  {t.cancel.walletOnlyNote}
                </p>
              ))}

            {effectiveRefundTo === "card" &&
              order.payment.walletPaidHalalas > 0 && (
                <p className="text-web-sm text-ink-2">{t.cancel.splitNote}</p>
              )}

            <Textarea
              label={t.cancel.noteLabel}
              placeholder={t.cancel.notePlaceholder}
              maxLength={500}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />

            {cancelError && (
              <p role="alert" className="text-web-sm text-danger">
                {cancelError}
              </p>
            )}

            <Button
              className={BUTTON}
              loading={cancelMutation.isPending}
              onClick={() => cancelMutation.mutate()}
            >
              {t.cancel.confirm}
            </Button>
          </>
        )}
      </div>
    </Dialog>
  );
}
