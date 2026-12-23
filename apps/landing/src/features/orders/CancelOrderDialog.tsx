"use client";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button, Dialog, Select, Textarea } from "@jazlah/ui";
import { useBff } from "@/client";
import { BUTTON } from "@/components/catalog/StatePanel";
import type { Order } from "@/features/checkout/helpers";
import { ordersCopy, type CancelReasonKey } from "@/content/orders";
import type { Locale } from "@/site";

export function CancelOrderDialog({
  lang,
  order,
  onDismiss,
}: {
  lang: Locale;
  order: Order;
  onDismiss: () => void;
}) {
  const request = useBff();
  const queryClient = useQueryClient();
  const t = ordersCopy[lang];
  const [reason, setReason] = useState<CancelReasonKey>("changed_mind");
  const [note, setNote] = useState("");
  const [refundTo, setRefundTo] = useState<"wallet" | "card">("wallet");
  const [cancelError, setCancelError] = useState<string | null>(null);

  const isCardOrder =
    order.paymentMethod === "mada" ||
    order.paymentMethod === "card" ||
    order.paymentMethod === "applepay";

  const cancelMutation = useMutation({
    mutationFn: () =>
      request("/v1/customer/orders/{id}/cancel", "post", {
        id: order.id,
        idempotencyKey: crypto.randomUUID(),
        body: {
          reason,
          ...(note.trim() ? { note: note.trim() } : {}),
          refundTo,
        },
      }),
    onSuccess: (updated) => {
      queryClient.setQueryData(["order", order.id], updated);
      void queryClient.invalidateQueries({ queryKey: ["orders"] });
      setCancelError(null);
      onDismiss();
    },
    onError: () => {
      setCancelError(t.cancel.failed);
    },
  });

  return (
    <Dialog
      label={t.cancel.dialogTitle}
      close={t.cancel.close}
      onDismiss={onDismiss}
    >
      <div className="grid gap-s12">
        <p className="text-web-sm text-ink-2">{t.cancel.dialogBody}</p>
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
        {isCardOrder && order.payment.status === "captured" && (
          <Select
            label={t.cancel.refundLabel}
            value={refundTo}
            onChange={(e) => setRefundTo(e.target.value as "wallet" | "card")}
          >
            <option value="wallet">{t.cancel.refundWallet}</option>
            <option value="card">{t.cancel.refundCard}</option>
          </Select>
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
      </div>
    </Dialog>
  );
}
