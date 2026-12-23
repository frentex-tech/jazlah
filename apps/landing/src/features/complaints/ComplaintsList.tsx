"use client";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Link,
  LoadMore,
  Skeleton,
} from "@jazlah/ui";
import { ChatCircleTextIcon, WarningCircleIcon } from "@jazlah/icons";
import { BffError } from "@/client";
import { BUTTON, BUTTON_QUIET } from "@/components/catalog/StatePanel";
import { Guard } from "@/features/customer/session";
import { formatRiyadhTimestamp } from "@/features/orders/status";
import { useBffPages } from "@/features/shared/useBffPages";
import { complaintsCopy } from "@/content/complaints";
import { url, type Locale } from "@/site";
import {
  complaintStatusBadgeTone,
  complaintStatusLabel,
  complaintTypeLabel,
} from "./status";

export function ComplaintsList({ lang }: { lang: Locale }) {
  return (
    <Guard lang={lang}>{() => <ComplaintsListContent lang={lang} />}</Guard>
  );
}

function ComplaintsListContent({ lang }: { lang: Locale }) {
  const t = complaintsCopy[lang];
  const query = useBffPages({
    path: "/v1/customer/complaints",
    queryKey: ["complaints"],
  });

  if (query.isPending) {
    return (
      <div className="grid gap-s12" aria-busy="true">
        <Skeleton />
        <Skeleton />
        <Skeleton />
      </div>
    );
  }

  if (query.isError) {
    const errDesc =
      query.error instanceof BffError &&
      (query.error.status === 429 || query.error.code === "RATE_LIMITED")
        ? t.error.rateLimited(query.error.retryAfter || "60")
        : t.error.description;
    return (
      <Card>
        <ErrorState
          heading="h2"
          icon={<WarningCircleIcon size={40} />}
          title={t.error.title}
          description={errDesc}
          action={
            <Button
              className={BUTTON_QUIET}
              onClick={() => void query.refetch()}
            >
              {t.error.retry}
            </Button>
          }
        />
      </Card>
    );
  }

  if (query.items.length === 0) {
    return (
      <Card>
        <EmptyState
          heading="h2"
          icon={<ChatCircleTextIcon size={40} />}
          title={t.empty.title}
          description={t.empty.description}
          action={
            <Link className={BUTTON} href={url(lang, "orders/")}>
              {t.empty.cta}
            </Link>
          }
        />
      </Card>
    );
  }

  return (
    <div className="grid gap-s16">
      {query.items.map((complaint) => (
        <Card key={complaint.id}>
          <div className="flex flex-wrap items-start justify-between gap-s12 border-b border-border pb-s12">
            <div className="min-w-0">
              <p className="font-bold text-ink">{complaint.number}</p>
              <p className="mt-s4 text-web-sm text-ink-2">
                {t.orderLabel}: {complaint.orderNumber}
              </p>
            </div>
            <Badge tone={complaintStatusBadgeTone(complaint.status)}>
              {complaintStatusLabel(lang, complaint.status)}
            </Badge>
          </div>
          <div className="mt-s12 flex flex-wrap items-center justify-between gap-s12">
            <div className="min-w-0">
              <p className="text-web-sm font-semibold text-ink">
                {complaintTypeLabel(lang, complaint.type)}
              </p>
              <p className="mt-s4 text-web-xs text-ink-2">
                {formatRiyadhTimestamp(lang, complaint.createdAt)}
              </p>
            </div>
            <Link
              className={BUTTON_QUIET}
              href={url(lang, `complaints/${complaint.id}/`)}
            >
              {t.details}
            </Link>
          </div>
        </Card>
      ))}
      <LoadMore
        hasMore={query.hasNextPage}
        loading={query.isFetchingNextPage}
        error={query.isFetchNextPageError ? t.error.description : null}
        label={t.loadMore}
        loadingLabel={t.loadingMore}
        retryLabel={t.error.retry}
        onLoadMore={() => void query.fetchNextPage()}
      />
    </div>
  );
}
