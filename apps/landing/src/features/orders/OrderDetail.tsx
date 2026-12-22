"use client";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Badge,
  Button,
  Card,
  Dialog,
  ErrorState,
  Link,
  PriceTag,
  Select,
  Skeleton,
  StatusTimeline,
  Textarea,
} from "@jazlah/ui";
import { WarningCircleIcon } from "@jazlah/icons";
import { useBff } from "@/client";
import { text } from "@/catalog";
import { Guard } from "@/features/customer/session";
import { ProductImage } from "@/components/catalog/ProductImage";
import { BUTTON, BUTTON_QUIET } from "@/components/catalog/StatePanel";
import {
  formatDay,
  formatWindow,
  isNotFound,
  isUuid,
  orderAddressLine,
  paymentMethodLabel,
  type Order,
} from "@/features/checkout/helpers";
import { ordersCopy, type CancelReasonKey } from "@/content/orders";
import { SupportContacts } from "@/features/settings/SupportContacts";
import { CONTACT_EMAIL, url, type Locale } from "@/site";
import {
  buildOrderTimeline,
  orderPollInterval,
  statusBadgeTone,
  statusLabel,
} from "./status";

export function OrderDetail({ lang, id }: { lang: Locale; id: string }) {
  return (
    <Guard lang={lang}>
      {() => <OrderDetailContent lang={lang} id={id} />}
    </Guard>
  );
}

function useTabVisible() {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const sync = () => setVisible(document.visibilityState === "visible");
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => document.removeEventListener("visibilitychange", sync);
  }, []);
  return visible;
}

function OrderDetailContent({ lang, id }: { lang: Locale; id: string }) {
  const request = useBff();
  const queryClient = useQueryClient();
  const visible = useTabVisible();
  const t = ordersCopy[lang];
  const [cancelOpen, setCancelOpen] = useState(false);
  const [reason, setReason] = useState<CancelReasonKey>("changed_mind");
  const [note, setNote] = useState("");
  const [refundTo, setRefundTo] = useState<"wallet" | "card">("wallet");
  const [cancelError, setCancelError] = useState<string | null>(null);

  const query = useQuery<Order>({
    queryKey: ["order", id],
    enabled: isUuid(id),
    retry: false,
    refetchOnWindowFocus: false,
    refetchInterval: (q) => orderPollInterval(q.state.data?.status, visible),
    queryFn: ({ signal }) =>
      request("/v1/customer/orders/{id}", "get", { id, signal }),
  });

  const cancelMutation = useMutation({
    mutationFn: () =>
      request("/v1/customer/orders/{id}/cancel", "post", {
        id,
        idempotencyKey: crypto.randomUUID(),
        body: {
          reason,
          ...(note.trim() ? { note: note.trim() } : {}),
          refundTo,
        },
      }),
    onSuccess: (updated) => {
      queryClient.setQueryData(["order", id], updated);
      void queryClient.invalidateQueries({ queryKey: ["orders"] });
      setCancelError(null);
      setCancelOpen(false);
    },
    onError: () => {
      setCancelError(t.cancel.failed);
    },
  });

  if (!isUuid(id) || isNotFound(query.error)) {
    return (
      <Card>
        <ErrorState
          heading="h2"
          icon={<WarningCircleIcon size={40} />}
          title={t.notFound.title}
          description={t.notFound.description}
          action={
            <Link className={BUTTON_QUIET} href={url(lang, "orders/")}>
              {t.notFound.back}
            </Link>
          }
        />
      </Card>
    );
  }

  if (query.isError) {
    return (
      <Card>
        <ErrorState
          heading="h2"
          icon={<WarningCircleIcon size={40} />}
          title={t.error.title}
          description={t.error.description}
          action={
            <Button className={BUTTON_QUIET} onClick={() => void query.refetch()}>
              {t.error.retry}
            </Button>
          }
        />
      </Card>
    );
  }

  if (query.isPending || !query.data) {
    return (
      <div className="grid gap-s16">
        <Skeleton />
        <Skeleton />
        <Skeleton />
      </div>
    );
  }

  const order = query.data;
  const timeline = buildOrderTimeline(lang, {
    status: order.status,
    fulfilment: order.fulfilment,
    history: order.history,
  });
  const slot = order.window ?? order.pickupPoint?.hours ?? null;
  const isCardOrder =
    order.paymentMethod === "mada" ||
    order.paymentMethod === "card" ||
    order.paymentMethod === "applepay";
  const canRetryPayment =
    isCardOrder &&
    order.status === "pending_payment" &&
    (order.payment.status === null ||
      order.payment.status === "initiated" ||
      order.payment.status === "failed" ||
      order.payment.status === "cancelled");
  const paymentStatusText =
    order.payment.status !== null
      ? (t.paymentStatuses[order.payment.status] ?? order.payment.status)
      : t.paymentStatuses.cod;

  return (
    <div className="grid gap-s16">
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-s12">
          <div>
            <h2 className="display text-web-2xl text-ink">
              {t.orderNumber(order.number)}
            </h2>
            <p className="mt-s4 text-web-sm text-ink-2">
              {text(order.vendor.name, lang)}
            </p>
          </div>
          <Badge tone={statusBadgeTone(order.status)}>
            {statusLabel(lang, order.status)}
          </Badge>
        </div>
        {order.cancelReason && (
          <p className="mt-s12 rounded-control bg-primary-soft p-s12 text-web-sm text-danger">
            {t.cancelReasonLabel}: {order.cancelReason}
          </p>
        )}
      </Card>

      {canRetryPayment && (
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-s12">
            <p className="text-web-sm text-ink">{t.retryPaymentHint}</p>
            <Link
              className={BUTTON}
              href={
                url(lang, "checkout/result/") +
                "?orderId=" +
                encodeURIComponent(order.id)
              }
            >
              {t.retryPayment}
            </Link>
          </div>
        </Card>
      )}

      <Card>
        <h2 className="display mb-s16 text-web-xl text-ink">
          {t.sections.timeline}
        </h2>
        <StatusTimeline steps={timeline.steps} current={timeline.current} />
      </Card>

      <Card>
        <h2 className="display mb-s16 text-web-xl text-ink">
          {t.sections.delivery}
        </h2>
        <div className="grid gap-s12 sm:grid-cols-2">
          <div>
            <p className="text-web-xs text-ink-2">
              {order.fulfilment === "pickup" ? t.pickupLabel : t.deliveryLabel}
            </p>
            <p className="mt-s4 font-semibold text-ink">
              {formatDay(lang, order.fulfilmentDate)}
            </p>
            {slot && (
              <p className="mt-s4 text-web-sm text-ink-2">
                {formatWindow(lang, slot)}
              </p>
            )}
          </div>
          <div>
            <p className="text-web-xs text-ink-2">
              {order.address ? t.addressLabel : t.pickupPointLabel}
            </p>
            {order.address ? (
              <p className="mt-s4 text-web-sm text-ink">
                {orderAddressLine(order.address, lang)}
              </p>
            ) : (
              order.pickupPoint && (
                <div className="mt-s4 text-web-sm text-ink">
                  <p className="font-semibold">
                    {text(order.pickupPoint.name, lang)}
                  </p>
                  <p className="text-ink-2">
                    {text(order.pickupPoint.address, lang)}
                  </p>
                </div>
              )
            )}
          </div>
        </div>
        {order.notes && (
          <p className="mt-s12 border-t border-border pt-s12 text-web-sm text-ink-2">
            {t.notesLabel}: {order.notes}
          </p>
        )}
      </Card>

      <Card>
        <h2 className="display mb-s16 text-web-xl text-ink">
          {t.sections.items}
        </h2>
        <div className="grid gap-s12">
          {order.items.map((item) => (
            <div
              key={item.id}
              className="flex items-start gap-s12 border-b border-border pb-s12 last:border-b-0 last:pb-0"
            >
              <div className="size-s56 shrink-0 overflow-hidden rounded-control border border-border bg-surface-muted">
                <ProductImage
                  src={item.imageUrl ?? null}
                  alt={text(item.name, lang)}
                  className="size-full object-cover"
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-start justify-between gap-s8">
                  <p className="font-semibold text-ink">
                    {text(item.name, lang)}
                  </p>
                  <span className="font-semibold text-ink">
                    <PriceTag lang={lang} halalas={item.totalHalalas} />
                  </span>
                </div>
                <p className="mt-s4 text-web-xs text-ink-2">
                  {t.itemOptions.qty(item.quantity)}
                </p>
                <div className="mt-s4 flex flex-wrap gap-x-s12 gap-y-s4 text-web-xs text-ink-2">
                  {item.size.tag && (
                    <span>
                      {t.itemOptions.size}: {text(item.size.tag, lang)}
                    </span>
                  )}
                  {item.cutting && (
                    <span>
                      {t.itemOptions.cutting}: {text(item.cutting.name, lang)}
                    </span>
                  )}
                  {item.packaging && (
                    <span>
                      {t.itemOptions.packaging}:{" "}
                      {t.packaging[item.packaging] ?? item.packaging}
                    </span>
                  )}
                  {item.exclusions.length > 0 && (
                    <span>
                      {t.itemOptions.without}:{" "}
                      {item.exclusions
                        .map((e) => text(e.name, lang))
                        .join(lang === "ar" ? "، " : ", ")}
                    </span>
                  )}
                </div>
                {item.notes && (
                  <p className="mt-s4 text-web-xs text-ink-2">
                    {t.itemOptions.note}: {item.notes}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      </Card>

      <div className="grid gap-s16 sm:grid-cols-2">
        <Card>
          <h2 className="display mb-s12 text-web-xl text-ink">
            {t.sections.summary}
          </h2>
          <dl className="grid gap-s8 text-web-sm">
            <div className="flex justify-between gap-s8">
              <dt className="text-ink-2">{t.summary.subtotal}</dt>
              <dd className="font-semibold text-ink">
                <PriceTag lang={lang} halalas={order.subtotalHalalas} />
              </dd>
            </div>
            {order.discountHalalas > 0 && (
              <div className="flex justify-between gap-s8">
                <dt className="text-ink-2">{t.summary.discount}</dt>
                <dd className="font-semibold text-success">
                  -<PriceTag lang={lang} halalas={order.discountHalalas} />
                </dd>
              </div>
            )}
            {order.pointsDiscountHalalas > 0 && (
              <div className="flex justify-between gap-s8">
                <dt className="text-ink-2">{t.summary.points}</dt>
                <dd className="font-semibold text-success">
                  -<PriceTag lang={lang} halalas={order.pointsDiscountHalalas} />
                </dd>
              </div>
            )}
            <div className="flex justify-between gap-s8">
              <dt className="text-ink-2">{t.summary.delivery}</dt>
              <dd className="font-semibold text-ink">
                {order.deliveryFeeHalalas > 0 ? (
                  <PriceTag lang={lang} halalas={order.deliveryFeeHalalas} />
                ) : (
                  t.summary.free
                )}
              </dd>
            </div>
            <div className="flex justify-between gap-s8 border-t border-border pt-s8 font-bold text-ink">
              <dt>{t.summary.total}</dt>
              <dd>
                <PriceTag lang={lang} halalas={order.totalHalalas} />
              </dd>
            </div>
          </dl>
          <p className="mt-s8 text-web-xs text-ink-2">
            {t.summary.vat} (<PriceTag lang={lang} halalas={order.vatHalalas} />)
          </p>
        </Card>

        <Card>
          <h2 className="display mb-s12 text-web-xl text-ink">
            {t.sections.payment}
          </h2>
          <dl className="grid gap-s8 text-web-sm">
            <div className="flex justify-between gap-s8">
              <dt className="text-ink-2">{t.paymentMethodLabel}</dt>
              <dd className="font-semibold text-ink">
                {paymentMethodLabel(lang, order.paymentMethod)}
              </dd>
            </div>
            <div className="flex justify-between gap-s8">
              <dt className="text-ink-2">{t.paymentStatusLabel}</dt>
              <dd className="font-semibold text-ink">{paymentStatusText}</dd>
            </div>
          </dl>
          {order.canCancel && (
            <div className="mt-s16 border-t border-border pt-s12">
              <Button
                className={BUTTON_QUIET}
                onClick={() => {
                  setCancelError(null);
                  setCancelOpen(true);
                }}
              >
                {t.cancel.button}
              </Button>
            </div>
          )}
        </Card>
      </div>

      <p className="text-web-sm text-ink-2">
        {t.sections.support}{" "}
        <Link className="text-ink underline" href={"mailto:" + CONTACT_EMAIL}>
          {CONTACT_EMAIL}
        </Link>
        <SupportContacts lang={lang} variant="inline" />
      </p>

      {cancelOpen && (
        <Dialog
          label={t.cancel.dialogTitle}
          close={t.cancel.close}
          onDismiss={() => setCancelOpen(false)}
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
                onChange={(e) =>
                  setRefundTo(e.target.value as "wallet" | "card")
                }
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
      )}
    </div>
  );
}
