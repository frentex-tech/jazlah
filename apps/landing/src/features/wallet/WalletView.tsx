"use client";

import type { ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  Link,
  ListRow,
  LoadMore,
  PriceTag,
  Skeleton,
  StatCard,
} from "@jazlah/ui";
import { sar as formatMoney } from "@jazlah/ui/format";
import {
  ArrowUpIcon,
  CheckCircleIcon,
  HandHeartIcon,
  MinusIcon,
  PlusIcon,
  ReceiptIcon,
  WalletIcon,
  WarningCircleIcon,
} from "@jazlah/icons";
import { BffError, useBff } from "@/client";
import { BUTTON, BUTTON_QUIET } from "@/components/catalog/StatePanel";
import { walletCopy, type WalletTxKind } from "@/content/wallet";
import { Guard } from "@/features/customer/session";
import { useBffPages } from "@/features/shared/useBffPages";
import { url, type Locale } from "@/site";

function kindIcon(kind: WalletTxKind): ReactNode {
  switch (kind) {
    case "admin_credit":
      return <PlusIcon size={20} />;
    case "admin_debit":
      return <MinusIcon size={20} />;
    case "order_payment":
      return <ReceiptIcon size={20} />;
    case "payment_restored":
      return <ArrowUpIcon size={20} />;
    case "order_refund":
      return <CheckCircleIcon size={20} />;
    case "charity_payment":
      return <HandHeartIcon size={20} />;
  }
}

function formatRiyadhDateTime(lang: Locale, iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const locale = lang === "ar" ? "ar-SA-u-ca-gregory-nu-latn" : "en-GB";
  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Riyadh",
  }).format(date);
}

function errorDescription(lang: Locale, error: unknown): string {
  const t = walletCopy[lang];
  if (error instanceof BffError && (error.status === 429 || error.code === "RATE_LIMITED")) {
    return t.error.rateLimited(error.retryAfter || "60");
  }
  return t.error.description;
}

export function WalletView({ lang }: { lang: Locale }) {
  return <Guard lang={lang}>{() => <WalletContent lang={lang} />}</Guard>;
}

function WalletContent({ lang }: { lang: Locale }) {
  const t = walletCopy[lang];
  const request = useBff();

  const walletQuery = useQuery({
    queryKey: ["wallet"],
    queryFn: ({ signal }) => request("/v1/customer/wallet", "get", { signal }),
    retry: false,
  });

  const txQuery = useBffPages({
    path: "/v1/customer/wallet/transactions",
    queryKey: ["wallet", "transactions"],
  });

  if (walletQuery.isPending) {
    return (
      <div className="grid gap-s16" aria-busy="true">
        <Skeleton />
        <Skeleton />
        <Skeleton />
      </div>
    );
  }

  if (walletQuery.isError) {
    return (
      <Card>
        <ErrorState
          heading="h2"
          icon={<WarningCircleIcon size={40} />}
          title={t.error.title}
          description={errorDescription(lang, walletQuery.error)}
          action={
            <Button
              className={BUTTON_QUIET}
              onClick={() => void walletQuery.refetch()}
            >
              {t.retry}
            </Button>
          }
        />
      </Card>
    );
  }

  const balanceHalalas = walletQuery.data.balanceHalalas;

  return (
    <div className="grid gap-s24">
      <StatCard
        icon={<WalletIcon size={24} />}
        label={t.balanceLabel}
        value={<PriceTag lang={lang} halalas={balanceHalalas} />}
        hint={t.balanceSource}
      />

      <section aria-labelledby="wallet-history-heading" className="grid gap-s12">
        <h2
          id="wallet-history-heading"
          className="display text-web-2xl text-ink"
        >
          {t.historyTitle}
        </h2>

        {txQuery.isPending ? (
          <div className="grid gap-s12" aria-busy="true">
            <Skeleton />
            <Skeleton />
            <Skeleton />
          </div>
        ) : txQuery.isError && txQuery.items.length === 0 ? (
          <Card>
            <ErrorState
              heading="h3"
              icon={<WarningCircleIcon size={40} />}
              title={t.error.title}
              description={errorDescription(lang, txQuery.error)}
              action={
                <Button
                  className={BUTTON_QUIET}
                  onClick={() => void txQuery.refetch()}
                >
                  {t.retry}
                </Button>
              }
            />
          </Card>
        ) : txQuery.items.length === 0 ? (
          <Card>
            <EmptyState
              heading="h3"
              icon={<WalletIcon size={40} />}
              title={t.empty.title}
              description={t.empty.description}
              action={
                <Link className={BUTTON} href={url(lang, "products/")}>
                  {t.empty.cta}
                </Link>
              }
            />
          </Card>
        ) : (
          <Card>
            <div className="divide-y divide-border">
              {txQuery.items.map((tx) => {
                const positive = tx.amountHalalas > 0;
                const negative = tx.amountHalalas < 0;
                const amountClass = positive
                  ? "text-success"
                  : negative
                    ? "text-danger"
                    : "text-ink";
                const prefix = positive ? "+" : negative ? "−" : "";
                const subtitleParts = [
                  tx.note,
                  t.balanceAfter(formatMoney(tx.balanceAfterHalalas, lang)),
                  formatRiyadhDateTime(lang, tx.createdAt),
                ].filter((part): part is string => !!part);

                return (
                  <div key={tx.id} className="py-s4 first:pt-0 last:pb-0">
                    <ListRow
                      icon={kindIcon(tx.kind)}
                      title={t.kinds[tx.kind]}
                      subtitle={
                        <span className="grid gap-s4">
                          {subtitleParts.map((line, index) => (
                            <span key={index} className="block break-words">
                              {line}
                            </span>
                          ))}
                        </span>
                      }
                      end={
                        <span className={amountClass}>
                          {prefix}
                          <PriceTag
                            lang={lang}
                            halalas={Math.abs(tx.amountHalalas)}
                          />
                        </span>
                      }
                      href={
                        tx.orderId
                          ? url(lang, `orders/${tx.orderId}/`)
                          : undefined
                      }
                    />
                  </div>
                );
              })}
            </div>
          </Card>
        )}

        <LoadMore
          hasMore={txQuery.hasNextPage}
          loading={txQuery.isFetchingNextPage}
          error={
            txQuery.isError && txQuery.items.length > 0
              ? errorDescription(lang, txQuery.error)
              : null
          }
          label={t.loadMore}
          loadingLabel={t.loadingMore}
          retryLabel={t.retry}
          onLoadMore={() => void txQuery.fetchNextPage()}
        />
      </section>
    </div>
  );
}
