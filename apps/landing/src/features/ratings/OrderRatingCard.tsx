"use client";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Button,
  Card,
  Skeleton,
  StarInput,
  StarRating,
  Textarea,
} from "@jazlah/ui";
import type { components } from "@jazlah/api-client";
import { BffError, useBff } from "@/client";
import { BUTTON, BUTTON_QUIET } from "@/components/catalog/StatePanel";
import { toast } from "@/components/toast";
import type { Order } from "@/features/checkout/helpers";
import { formatRiyadhDate } from "@/features/shared/display";
import { useFeature } from "@/features/settings/useFeatures";
import { ratingsCopy } from "@/content/ratings";
import type { Locale } from "@/site";

type Rating = components["schemas"]["RatingResponseDto"];
type PointsResponse = components["schemas"]["PointsResponseDto"];

const MAX_COMMENT = 500;

export function OrderRatingCard({
  lang,
  order,
}: {
  lang: Locale;
  order: Order;
}) {
  const request = useBff();
  const queryClient = useQueryClient();
  const t = ratingsCopy[lang];
  const loyaltyOn = useFeature("loyalty") === true;

  const [formOpen, setFormOpen] = useState(false);
  const [orderStars, setOrderStars] = useState(0);
  const [vendorStars, setVendorStars] = useState(0);
  const [deliveryStars, setDeliveryStars] = useState(0);
  const [comment, setComment] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{
    orderStars?: string;
    vendorStars?: string;
    comment?: string;
  }>({});
  const [submitError, setSubmitError] = useState<string | null>(null);

  const ratingQuery = useQuery<Rating | null>({
    queryKey: ["order-rating", order.id],
    retry: false,
    refetchOnWindowFocus: false,
    queryFn: async ({ signal }) => {
      try {
        return await request("/v1/customer/orders/{id}/rating", "get", {
          id: order.id,
          signal,
        });
      } catch (err) {
        if (
          err instanceof BffError &&
          (err.code === "NOT_FOUND" ||
            (err.status === 404 && err.code !== "FEATURE_DISABLED"))
        ) {
          return null;
        }
        throw err;
      }
    },
  });

  const notRated = ratingQuery.isSuccess && ratingQuery.data === null;

  const pointsQuery = useQuery<PointsResponse>({
    queryKey: ["points"],
    enabled: loyaltyOn && notRated,
    staleTime: 60_000,
    retry: false,
    refetchOnWindowFocus: false,
    queryFn: ({ signal }) =>
      request("/v1/customer/points", "get", { signal }),
  });

  const ratingBonusPoints =
    loyaltyOn && pointsQuery.data
      ? (pointsQuery.data.bonusActions.find(
          (a) => a.action === "rating" && a.points > 0,
        )?.points ?? 0)
      : 0;

  const submitMutation = useMutation({
    mutationFn: () => {
      const trimmed = comment.trim();
      return request("/v1/customer/orders/{id}/rating", "post", {
        id: order.id,
        body: {
          orderStars,
          vendorStars,
          ...(order.fulfilment === "delivery" && deliveryStars > 0
            ? { deliveryStars }
            : {}),
          ...(trimmed ? { comment: trimmed } : {}),
        },
      });
    },
    onSuccess: (created) => {
      queryClient.setQueryData(["order-rating", order.id], created);
      void queryClient.invalidateQueries({ queryKey: ["points"] });
      setSubmitError(null);
      setFormOpen(false);
      toast({ text: t.success });
    },
    onError: (err) => {
      if (err instanceof BffError) {
        if (err.code === "RATING_ALREADY_EXISTS") {
          // The form goes away with the reload, so the reason is a toast.
          toast({ text: t.errors.alreadyExists });
          setFormOpen(false);
          void queryClient.invalidateQueries({
            queryKey: ["order-rating", order.id],
          });
          return;
        }
        if (err.code === "RATING_ORDER_NOT_RECEIVED") {
          toast({ text: t.errors.orderNotReceived });
          void queryClient.invalidateQueries({ queryKey: ["order", order.id] });
          return;
        }
        if (err.code === "FEATURE_DISABLED") {
          setSubmitError(t.errors.featureDisabled);
          return;
        }
        if (err.status === 429 || err.code === "RATE_LIMITED") {
          setSubmitError(t.errors.rateLimited(err.retryAfter || "60"));
          return;
        }
      }
      setSubmitError(t.errors.generic);
    },
  });

  function handleSubmit() {
    const trimmed = comment.trim();
    const nextErrors: {
      orderStars?: string;
      vendorStars?: string;
      comment?: string;
    } = {};
    if (orderStars < 1 || orderStars > 5) {
      nextErrors.orderStars = t.validation.orderStars;
    }
    if (vendorStars < 1 || vendorStars > 5) {
      nextErrors.vendorStars = t.validation.vendorStars;
    }
    if (trimmed.length > MAX_COMMENT) {
      nextErrors.comment = t.validation.commentTooLong;
    }
    setFieldErrors(nextErrors);
    setSubmitError(null);
    if (Object.keys(nextErrors).length > 0) return;
    submitMutation.mutate();
  }

  if (ratingQuery.isPending) {
    return (
      <Card>
        <div className="grid gap-s8" aria-busy="true">
          <Skeleton />
          <Skeleton />
        </div>
      </Card>
    );
  }

  if (ratingQuery.isError && ratingQuery.data === undefined) {
    const err = ratingQuery.error;
    if (err instanceof BffError && err.code === "FEATURE_DISABLED") {
      return null;
    }
    const errMsg =
      err instanceof BffError &&
      (err.status === 429 || err.code === "RATE_LIMITED")
        ? t.errors.rateLimited(err.retryAfter || "60")
        : t.errors.loadBody;
    return (
      <Card>
        <h2 className="display mb-s8 text-web-xl text-ink">
          {t.errors.loadTitle}
        </h2>
        <p role="alert" className="text-web-sm text-danger">
          {errMsg}
        </p>
        <div className="mt-s12">
          <Button
            className={BUTTON_QUIET}
            onClick={() => void ratingQuery.refetch()}
          >
            {t.errors.retry}
          </Button>
        </div>
      </Card>
    );
  }

  const existing = ratingQuery.data;
  if (existing) {
    return (
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-s8">
          <h2 className="display text-web-xl text-ink">{t.ratedTitle}</h2>
          <p className="text-web-xs text-ink-2">
            {t.ratedOn(formatRiyadhDate(lang, existing.createdAt))}
          </p>
        </div>
        <dl className="mt-s12 grid gap-s8 text-web-sm">
          <div className="flex flex-wrap items-center justify-between gap-s8">
            <dt className="text-ink-2">{t.orderStars}</dt>
            <dd>
              <StarRating
                value={existing.orderStars}
                label={t.ratingAriaLabel(existing.orderStars)}
              />
            </dd>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-s8">
            <dt className="text-ink-2">{t.vendorStars}</dt>
            <dd>
              <StarRating
                value={existing.vendorStars}
                label={t.ratingAriaLabel(existing.vendorStars)}
              />
            </dd>
          </div>
          {existing.deliveryStars !== null && (
            <div className="flex flex-wrap items-center justify-between gap-s8">
              <dt className="text-ink-2">{t.deliveryStarsDisplay}</dt>
              <dd>
                <StarRating
                  value={existing.deliveryStars}
                  label={t.ratingAriaLabel(existing.deliveryStars)}
                />
              </dd>
            </div>
          )}
        </dl>
        {existing.comment && (
          <p className="mt-s12 border-t border-border pt-s12 text-web-sm text-ink break-words">
            {existing.comment}
          </p>
        )}
      </Card>
    );
  }

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-s12">
        <div className="min-w-0">
          <h2 className="display text-web-xl text-ink">{t.title}</h2>
          {ratingBonusPoints > 0 && (
            <p className="mt-s4 text-web-sm text-ink-2">
              {t.loyaltyBonus(ratingBonusPoints)}
            </p>
          )}
        </div>
        {!formOpen && (
          <Button
            className={BUTTON}
            onClick={() => {
              setSubmitError(null);
              setFormOpen(true);
            }}
          >
            {t.cta}
          </Button>
        )}
      </div>

      {formOpen && (
        <div className="mt-s16 grid gap-s16 border-t border-border pt-s16">
          <StarInput
            label={t.orderStars}
            requiredText={t.required}
            value={orderStars}
            onChange={(v) => {
              setOrderStars(v);
              setFieldErrors((prev) => ({ ...prev, orderStars: undefined }));
            }}
            starLabel={t.starLabel}
            error={fieldErrors.orderStars}
            disabled={submitMutation.isPending}
          />

          <StarInput
            label={t.vendorStars}
            requiredText={t.required}
            value={vendorStars}
            onChange={(v) => {
              setVendorStars(v);
              setFieldErrors((prev) => ({ ...prev, vendorStars: undefined }));
            }}
            starLabel={t.starLabel}
            error={fieldErrors.vendorStars}
            disabled={submitMutation.isPending}
          />

          {order.fulfilment === "delivery" && (
            <StarInput
              label={t.deliveryStars}
              value={deliveryStars}
              onChange={setDeliveryStars}
              starLabel={t.starLabel}
              disabled={submitMutation.isPending}
            />
          )}

          <Textarea
            label={t.commentLabel}
            placeholder={t.commentPlaceholder}
            maxLength={MAX_COMMENT}
            value={comment}
            onChange={(e) => {
              setComment(e.target.value);
              setFieldErrors((prev) => ({ ...prev, comment: undefined }));
            }}
            hint={t.commentCounter(comment.trim().length, MAX_COMMENT)}
            error={fieldErrors.comment}
            disabled={submitMutation.isPending}
          />

          <p className="text-web-xs text-ink-2">{t.noEditNote}</p>

          {submitError && (
            <p role="alert" className="text-web-sm text-danger">
              {submitError}
            </p>
          )}

          <div className="flex flex-wrap gap-s12">
            <Button
              className={BUTTON}
              loading={submitMutation.isPending}
              onClick={handleSubmit}
            >
              {t.submit}
            </Button>
            <Button
              className={BUTTON_QUIET}
              disabled={submitMutation.isPending}
              onClick={() => {
                setFormOpen(false);
                setSubmitError(null);
              }}
            >
              {t.cancel}
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}
