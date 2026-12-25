"use client";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  Button,
  Card,
  Link,
  RadioCard,
  RadioGroup,
  Skeleton,
} from "@jazlah/ui";
import { BffError, useBff } from "@/client";
import { WarningCircleIcon } from "@jazlah/icons";
import { Guard } from "@/features/customer/session";
import { BUTTON, BUTTON_QUIET } from "@/components/catalog/StatePanel";
import { url, type Locale } from "@/site";
import { checkoutCopy } from "@/content/checkout";
import {
  attempt,
  errorText,
  isNotFound,
  isUuid,
  paymentMethodLabel,
  type Order,
} from "./helpers";

type Props = { lang: Locale; id: string };
export function Result({ lang }: { lang: Locale }) {
  const id = useSearchParams().get("orderId") ?? "";
  return (
    <Guard lang={lang}>
      {() => <OrderStatus key={id} lang={lang} id={id} />}
    </Guard>
  );
}
export function accepted(o: Order) {
  return (
    o.status !== "cancelled" &&
    (o.status !== "pending_payment" || o.payment.status === "captured")
  );
}
export function useOrder(id: string) {
  const request = useBff();
  return useQuery({
    queryKey: ["order", id],
    enabled: isUuid(id),
    retry: false,
    refetchOnWindowFocus: false,
    queryFn: ({ signal }) =>
      request("/v1/customer/orders/{id}", "get", { id, signal }),
  });
}
export function Missing({ lang }: { lang: Locale }) {
  const t = checkoutCopy[lang].result.notFound;
  return (
    <Card>
      <h2 className="display text-web-xl">{t.title}</h2>
      <p className="my-s16">{t.body}</p>
      <Link className={BUTTON_QUIET} href={url(lang, "orders/")}>
        {t.action}
      </Link>
    </Card>
  );
}
function OrderStatus({ lang, id }: Props) {
  const t = checkoutCopy[lang].result;
  const { data: o, error, refetch, isFetching, dataUpdatedAt } = useOrder(id);
  const [start, setStart] = useState(() => Date.now());
  const [done, finish] = useState(false);
  const occasionId = o?.occasionRequestId ?? null;
  const paid = o && !occasionId && accepted(o);
  const failed =
    o?.payment.status === "failed" || o?.payment.status === "cancelled";
  useEffect(() => {
    if (occasionId) {
      location.replace(`${url(lang, `occasions/${occasionId}/`)}?fromPayment=1`);
      return;
    }
    if (paid) {
      location.replace(url(lang, `orders/${id}/placed/`));
      return;
    }
    if (
      !o ||
      failed ||
      error ||
      done ||
      isFetching ||
      o.status !== "pending_payment"
    )
      return;
    const elapsed = Date.now() - start;
    const delay =
      elapsed < 2000
        ? 2000
        : elapsed < 5000
          ? 3000
          : elapsed < 15000
            ? 5000
            : 10000;
    const timer = setTimeout(
      () => {
        if (Date.now() - start >= 60000) finish(true);
        else void refetch();
      },
      Math.min(delay, Math.max(0, 60000 - elapsed)),
    );
    return () => clearTimeout(timer);
  }, [
    occasionId,
    paid,
    o,
    failed,
    error,
    done,
    start,
    isFetching,
    refetch,
    dataUpdatedAt,
    id,
    lang,
  ]);
  if (!isUuid(id) || isNotFound(error)) return <Missing lang={lang} />;
  if (error)
    return (
      <Card>
        <p role="alert">{errorText(lang, error)}</p>
        <Button className={BUTTON_QUIET} onClick={() => void refetch()}>
          {checkoutCopy[lang].retry}
        </Button>
      </Card>
    );
  if (!o || paid || occasionId) return <Skeleton />;
  if (o.status === "cancelled")
    return (
      <Card>
        <p role="alert">
          {o.cancelReason === "payment_expired"
            ? t.failed.expired
            : t.notPayable}
        </p>
        <Link href={url(lang, "orders/")} className={BUTTON_QUIET}>
          {t.notFound.action}
        </Link>
      </Card>
    );
  if (failed)
    return (
      <Retry
        refresh={refetch}
        lang={lang}
        id={id}
        cancelled={o.payment.status === "cancelled"}
      />
    );
  const state = done ? t.stillProcessing : t.pending;
  return (
    <Card>
      <div role="status">
        <h2 className="display text-web-2xl text-ink">{state.title}</h2>
        <p className="my-s16">{state.body}</p>
      </div>
      {done ? (
        <Button
          className={BUTTON}
          onClick={() => {
            setStart(Date.now());
            finish(false);
            void refetch();
          }}
        >
          {t.stillProcessing.refresh}
        </Button>
      ) : (
        <Skeleton />
      )}
    </Card>
  );
}
function Retry({
  lang,
  id,
  cancelled,
  refresh,
}: Props & { cancelled: boolean; refresh: () => void }) {
  const t = checkoutCopy[lang].result;
  const request = useBff();
  const methods = useQuery({
    queryKey: ["payment-methods", "order", id],
    retry: false,
    queryFn: ({ signal }) =>
      request("/v1/customer/checkout/payment-methods", "get", {
        signal,
        query: new URLSearchParams({ orderId: id }),
      }),
  });
  useEffect(() => {
    if (
      methods.error instanceof BffError &&
      methods.error.code === "ORDER_NOT_PAYABLE"
    )
      void refresh();
  }, [methods.error, refresh]);
  const [choice, choose] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const items = methods.data?.items.filter((i) => i.isAvailable) ?? [];
  const method =
    items.find((i) => i.method === choice)?.method ?? items[0]?.method;
  async function retry() {
    if (!method || busy) return;
    setBusy(true);
    setMessage("");
    try {
      const version = await attempt("retry", [id, method, lang]);
      const res = await request("/v1/customer/orders/{id}/payments", "post", {
        id,
        idempotencyKey: version.key,
        body: { paymentMethod: method, channel: "web", locale: lang },
      });
      version.complete();
      const target = res.payment?.nextAction?.redirectUrl;
      if (target && /^https:\/\//i.test(target)) location.assign(target);
      else location.reload();
    } catch (e) {
      if (
        e instanceof BffError &&
        ["PAYMENT_IN_PROGRESS", "ORDER_NOT_PAYABLE"].includes(e.code)
      )
        void refresh();
      setMessage(errorText(lang, e));
      setBusy(false);
    }
  }
  return (
    <Card>
      <div className="grid gap-s16">
        <h2 className="display flex items-center gap-s12 text-web-2xl text-ink">
          <WarningCircleIcon aria-hidden size={36} className="shrink-0 text-danger" />
          {t.failed.title}
        </h2>
        <p>{cancelled ? t.failed.cancelled : t.failed.body}</p>
        {methods.isPending ? (
          <Skeleton />
        ) : methods.error ? (
          <>
            <p role="alert">{errorText(lang, methods.error)}</p>
            <Button onClick={() => void methods.refetch()}>
              {checkoutCopy[lang].retry}
            </Button>
          </>
        ) : !method ? (
          <p>{t.retry.noMethods}</p>
        ) : (
          <>
            <RadioGroup label={t.retry.legend} disabled={busy}>
              <div className="grid gap-s8">
              {items.map((i) => (
                <RadioCard
                  key={i.method}
                  name="retry"
                  value={i.method}
                  checked={i.method === method}
                  onChange={() => choose(i.method)}
                  label={paymentMethodLabel(lang, i.method)}
                />
              ))}
              </div>
            </RadioGroup>
            <p className="text-web-sm text-ink-2">{t.retry.hint}</p>
            {message && <p role="alert">{message}</p>}
            <Button
              className={BUTTON}
              disabled={busy}
              loading={busy}
              onClick={() => void retry()}
            >
              {t.retry.submit}
            </Button>
          </>
        )}
      </div>
    </Card>
  );
}
