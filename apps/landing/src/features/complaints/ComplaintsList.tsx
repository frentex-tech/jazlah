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
import { BUTTON, BUTTON_QUIET } from "@/components/catalog/StatePanel";
import { Guard } from "@/features/customer/session";
import { formatRiyadhDateTime, loadErrorText } from "@/features/shared/display";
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

  // With complaints on screen, a failed next page shows its own retry under them.
  if (query.isError && !query.data) {
    return (
      <Card>
        <ErrorState
          heading="h2"
          icon={<WarningCircleIcon size={40} />}
          title={t.error.title}
          description={loadErrorText(t.error, query.error)}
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
        <article key={complaint.id} className="order-card items-center">
          <div className="min-w-0 flex-1 basis-s256">
            <div className="flex flex-wrap items-center gap-x-s12 gap-y-s8">
              <h2 className="display text-web-xl text-ink">
                {complaintTypeLabel(lang, complaint.type)}
              </h2>
              <Badge tone={complaintStatusBadgeTone(complaint.status)}>
                {complaintStatusLabel(lang, complaint.status)}
              </Badge>
            </div>
            <p className="mt-s8 flex flex-wrap gap-x-s12 text-web-sm text-ink-2">
              <span className="font-semibold text-ink">{complaint.number}</span>
              <span>
                {t.orderLabel}: {complaint.orderNumber}
              </span>
            </p>
            <p className="mt-s4 text-web-sm text-ink-2">
              {formatRiyadhDateTime(lang, complaint.createdAt)}
            </p>
          </div>
          <Link
            className={BUTTON_QUIET}
            href={url(lang, `complaints/${complaint.number}/`)}
          >
            {t.details}
          </Link>
        </article>
      ))}
      <LoadMore
        hasMore={query.hasNextPage}
        loading={query.isFetchingNextPage}
        error={query.isFetchNextPageError
            ? loadErrorText(t.error, query.error)
            : null}
        label={t.loadMore}
        loadingLabel={t.loadingMore}
        retryLabel={t.error.retry}
        onLoadMore={() => void query.fetchNextPage()}
      />
    </div>
  );
}
