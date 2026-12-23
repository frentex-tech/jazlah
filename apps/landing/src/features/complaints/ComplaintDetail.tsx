"use client";
import { useQuery } from "@tanstack/react-query";
import {
  Badge,
  Button,
  Card,
  ErrorState,
  Link,
  PriceTag,
  Skeleton,
} from "@jazlah/ui";
import { WarningCircleIcon } from "@jazlah/icons";
import type { components } from "@jazlah/api-client";
import { useBff } from "@/client";
import { BUTTON_QUIET } from "@/components/catalog/StatePanel";
import { isNotFound, isUuid } from "@/features/checkout/helpers";
import { Guard } from "@/features/customer/session";
import { PrivatePhoto } from "@/features/shared/PrivatePhoto";
import { formatRiyadhDateTime, loadErrorText } from "@/features/shared/display";
import { RecordId, useNumberInAddress, type ReadPage } from "@/features/shared/RecordId";
import { complaintsCopy } from "@/content/complaints";
import { url, type Locale } from "@/site";
import {
  complaintRefundDestinationLabel,
  complaintStatusBadgeTone,
  complaintStatusLabel,
  complaintTypeLabel,
} from "./status";

type Complaint = components["schemas"]["ComplaintResponseDto"];

export function ComplaintDetail({ lang, id }: { lang: Locale; id: string }) {
  return (
    <Guard lang={lang}>
      {() => <ComplaintById lang={lang} value={id} />}
    </Guard>
  );
}

function ComplaintById({ lang, value }: { lang: Locale; value: string }) {
  const request = useBff();
  const list: ReadPage = (cursor, signal) =>
    request("/v1/customer/complaints", "get", {
      query: cursor ? new URLSearchParams({ cursor }) : undefined,
      signal,
    });
  return (
    <RecordId kind="complaint" value={value} lists={[list]} copy={complaintsCopy[lang].error}>
      {(id) => <ComplaintDetailContent lang={lang} id={id} />}
    </RecordId>
  );
}

function ComplaintDetailContent({ lang, id }: { lang: Locale; id: string }) {
  const request = useBff();
  const t = complaintsCopy[lang];

  const query = useQuery<Complaint>({
    queryKey: ["complaint", id],
    enabled: isUuid(id),
    retry: false,
    refetchOnWindowFocus: false,
    queryFn: ({ signal }) =>
      request("/v1/customer/complaints/{id}", "get", { id, signal }),
  });

  useNumberInAddress(id, query.data?.number);

  if (!isUuid(id) || isNotFound(query.error)) {
    return (
      <Card>
        <ErrorState
          heading="h2"
          icon={<WarningCircleIcon size={40} />}
          title={t.notFound.title}
          description={t.notFound.description}
          action={
            <Link className={BUTTON_QUIET} href={url(lang, "complaints/")}>
              {t.notFound.back}
            </Link>
          }
        />
      </Card>
    );
  }

  if (query.isError && !query.data) {
    return (
      <Card>
        <ErrorState
          heading="h2"
          icon={<WarningCircleIcon size={40} />}
          title={t.error.detailTitle}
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

  if (query.isPending || !query.data) {
    return (
      <div className="grid gap-s16" aria-busy="true">
        <Skeleton />
        <Skeleton />
      </div>
    );
  }

  const complaint = query.data;

  return (
    <div className="grid gap-s16">
      <Card>
        <div className="flex flex-wrap items-start justify-between gap-s12">
          <div className="min-w-0">
            <h2 className="display text-web-2xl text-ink">
              {complaint.number}
            </h2>
            <p className="mt-s4 text-web-sm text-ink-2">
              {t.typeLabel}: {complaintTypeLabel(lang, complaint.type)}
            </p>
          </div>
          <Badge tone={complaintStatusBadgeTone(complaint.status)}>
            {complaintStatusLabel(lang, complaint.status)}
          </Badge>
        </div>

        <dl className="mt-s16 grid gap-s8 border-t border-border pt-s12 text-web-sm sm:grid-cols-2">
          <div>
            <dt className="text-web-xs text-ink-2">{t.orderLabel}</dt>
            <dd className="mt-s4 font-semibold text-ink">
              <Link
                className="text-ink underline"
                href={url(lang, `orders/${complaint.orderNumber}/`)}
              >
                {complaint.orderNumber}
              </Link>
            </dd>
          </div>
          <div>
            <dt className="text-web-xs text-ink-2">{t.createdAtLabel}</dt>
            <dd className="mt-s4 font-semibold text-ink">
              {formatRiyadhDateTime(lang, complaint.createdAt)}
            </dd>
          </div>
          {complaint.resolvedAt && (
            <div>
              <dt className="text-web-xs text-ink-2">{t.resolvedAtLabel}</dt>
              <dd className="mt-s4 font-semibold text-ink">
                {formatRiyadhDateTime(lang, complaint.resolvedAt)}
              </dd>
            </div>
          )}
        </dl>
      </Card>

      <Card>
        <h2 className="display mb-s12 text-web-xl text-ink">
          {t.descriptionLabel}
        </h2>
        <p className="whitespace-pre-wrap break-words text-web-sm text-ink">
          {complaint.description}
        </p>

        {complaint.photoUrls.length > 0 && (
          <div className="mt-s16 border-t border-border pt-s12">
            <h3 className="mb-s8 text-web-sm font-bold text-ink">
              {t.photosLabel}
            </h3>
            <div className="grid grid-cols-2 gap-s8 sm:grid-cols-3">
              {complaint.photoUrls.map((photoUrl, idx) => (
                <div
                  key={idx}
                  className="overflow-hidden rounded-control border border-border bg-surface-muted"
                >
                  <PrivatePhoto
                    src={photoUrl}
                    alt={t.photoAlt(idx + 1)}
                    loadedAt={query.dataUpdatedAt}
                    reload={() => void query.refetch()}
                    className="aspect-square size-full object-cover"
                  />
                </div>
              ))}
            </div>
          </div>
        )}
      </Card>

      {complaint.adminReply && (
        <Card>
          <h2 className="display mb-s12 text-web-xl text-ink">
            {t.replyTitle}
          </h2>
          <p className="whitespace-pre-wrap break-words text-web-sm text-ink">
            {complaint.adminReply}
          </p>
        </Card>
      )}

      {complaint.refundHalalas > 0 && (
        <Card>
          <h2 className="display mb-s12 text-web-xl text-ink">
            {t.refundTitle}
          </h2>
          <dl className="grid gap-s8 text-web-sm">
            <div className="flex justify-between gap-s8">
              <dt className="text-ink-2">{t.refundAmountLabel}</dt>
              <dd className="font-semibold text-success">
                <PriceTag lang={lang} halalas={complaint.refundHalalas} />
              </dd>
            </div>
            {complaint.refundDestination && (
              <div className="flex justify-between gap-s8">
                <dt className="text-ink-2">{t.refundDestinationLabel}</dt>
                <dd className="font-semibold text-ink">
                  {complaintRefundDestinationLabel(
                    lang,
                    complaint.refundDestination,
                  )}
                </dd>
              </div>
            )}
          </dl>
        </Card>
      )}

      <div>
        <Link className={BUTTON_QUIET} href={url(lang, "complaints/")}>
          {t.backToList}
        </Link>
      </div>
    </div>
  );
}
