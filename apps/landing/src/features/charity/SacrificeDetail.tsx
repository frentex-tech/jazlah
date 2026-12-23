"use client";
import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Button,
  Card,
  ErrorState,
  Link,
  PriceTag,
  QuantityStepper,
  RadioCard,
  RadioGroup,
  Skeleton,
  TextField,
} from "@jazlah/ui";
import { sar as formatMoney } from "@jazlah/ui/format";
import { WarningCircleIcon } from "@jazlah/icons";
import { BffError, useBff } from "@/client";
import { BUTTON, BUTTON_QUIET } from "@/components/catalog/StatePanel";
import { charityCopy } from "@/content/charity";
import {
  attempt,
  isNotFound,
  isUuid,
  paymentMethodLabel,
} from "@/features/checkout/helpers";
import { requireLogin, useMe } from "@/features/customer/session";
import { FeatureGate } from "@/features/settings/FeatureGate";
import { useFeature } from "@/features/settings/useFeatures";
import { loadErrorText } from "@/features/shared/display";
import { url, type Locale } from "@/site";
import { RecordId, useNumberInAddress } from "@/features/shared/RecordId";
import { charitySacrificeKey, useCharityPages, useCharitySacrifice } from "./api";
import {
  buildContributionBody,
  charityBatchTitle,
  charityErrorMessage,
  clearCharityDraft,
  isSafeHttpsUrl,
  isValidOnBehalfName,
  loadCharityDraft,
  maxBuyableShares,
  saveCharityDraft,
  type CharityIntention,
  type CharityPaymentMethod,
  type CharitySacrifice,
} from "./helpers";
import { ProofMedia } from "./ProofMedia";

export function SacrificeDetail({
  lang,
  id,
}: {
  lang: Locale;
  id: string;
}) {
  return (
    <FeatureGate name="charity" lang={lang}>
      <SacrificeById lang={lang} value={id} />
    </FeatureGate>
  );
}

const STATUSES = ["open", "full", "executed"] as const;

function SacrificeById({ lang, value }: { lang: Locale; value: string }) {
  const read = useCharityPages();
  const { errors } = charityCopy[lang];
  return (
    <RecordId
      kind="sacrifice"
      value={value}
      lists={STATUSES.map(read)}
      copy={{ ...errors, title: errors.loadTitle }}
    >
      {(id) => <SacrificeDetailContent lang={lang} id={id} />}
    </RecordId>
  );
}

function SacrificeDetailContent({
  lang,
  id,
}: {
  lang: Locale;
  id: string;
}) {
  const t = charityCopy[lang];
  const query = useCharitySacrifice(id);
  useNumberInAddress(id, query.data?.number);

  if (!isUuid(id) || isNotFound(query.error)) {
    return (
      <Card>
        <div className="grid grid-cols-1 gap-s16">
          <h1 className="display text-web-2xl text-ink">
            {t.detail.notFoundTitle}
          </h1>
          <p className="text-web-sm text-ink-2">{t.detail.notFoundBody}</p>
          <div>
            <Link href={url(lang, "charity/")} className={BUTTON_QUIET}>
              {t.backToCharity}
            </Link>
          </div>
        </div>
      </Card>
    );
  }

  if (query.isPending) {
    return (
      <div className="grid grid-cols-1 gap-s16" aria-busy="true">
        <Skeleton />
        <Skeleton />
        <Skeleton />
      </div>
    );
  }

  if (query.isError && !query.data) {
    return (
      <Card>
        <ErrorState
          heading="h1"
          icon={<WarningCircleIcon size={40} />}
          title={t.errors.loadTitle}
          description={loadErrorText(t.errors, query.error)}
          action={
            <Button
              className={BUTTON_QUIET}
              onClick={() => void query.refetch()}
            >
              {t.errors.retry}
            </Button>
          }
        />
      </Card>
    );
  }

  return (
    <SacrificeView lang={lang} sacrifice={query.data} />
  );
}

function SacrificeView({
  lang,
  sacrifice,
}: {
  lang: Locale;
  sacrifice: CharitySacrifice;
}) {
  const t = charityCopy[lang];
  const request = useBff();
  const queryClient = useQueryClient();
  const me = useMe();
  const signedIn = !!me.data;
  const walletOn = useFeature("wallet") === true;

  const maxShares = maxBuyableShares(sacrifice);

  const [shares, setShares] = useState(1);
  const [intention, setIntention] = useState<CharityIntention>("self");
  const [onBehalfOf, setOnBehalfOf] = useState("");
  const [paymentMethod, setPaymentMethod] =
    useState<CharityPaymentMethod>("mada");
  const [nameError, setNameError] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [pendingContributionId, setPendingContributionId] = useState<
    string | null
  >(null);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const draftLoadedRef = useRef(false);

  // Paying leaves the page with the form still locked. Coming back with the browser's Back button unlocks it.
  useEffect(() => {
    const unlock = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      submittingRef.current = false;
      setSubmitting(false);
    };
    window.addEventListener("pageshow", unlock);
    return () => window.removeEventListener("pageshow", unlock);
  }, []);

  useEffect(() => {
    if (draftLoadedRef.current) return;
    draftLoadedRef.current = true;
    const draft = loadCharityDraft(sacrifice.id);
    if (!draft) return;
    setShares(maxShares > 0 ? Math.min(draft.shares, maxShares) : 1);
    setIntention(draft.intention);
    setOnBehalfOf(draft.onBehalfOf);
    setPaymentMethod(draft.paymentMethod);
  }, [sacrifice.id, maxShares]);

  useEffect(() => {
    if (maxShares > 0 && shares > maxShares) {
      setShares(maxShares);
    }
  }, [maxShares, shares]);

  useEffect(() => {
    if (!walletOn && paymentMethod === "wallet") {
      setPaymentMethod("mada");
    }
  }, [walletOn, paymentMethod]);

  const walletQuery = useQuery({
    queryKey: ["wallet"],
    enabled: signedIn && walletOn && sacrifice.status === "open",
    retry: false,
    refetchOnWindowFocus: false,
    queryFn: ({ signal }) => request("/v1/customer/wallet", "get", { signal }),
  });

  const title = charityBatchTitle(lang, sacrifice);
  const totalHalalas = shares * sacrifice.priceHalalasPerShare;
  const walletBalanceHalalas = walletQuery.data?.balanceHalalas;
  const walletShort =
    paymentMethod === "wallet" &&
    walletBalanceHalalas !== undefined &&
    walletBalanceHalalas < totalHalalas;

  async function handleSubmit() {
    if (submittingRef.current || maxShares <= 0) return;
    setSubmitError("");
    setPendingContributionId(null);

    if (intention === "on_behalf" && !isValidOnBehalfName(onBehalfOf)) {
      setNameError(t.detail.onBehalfRequired);
      return;
    }
    setNameError("");

    if (!signedIn) {
      saveCharityDraft(sacrifice.id, {
        shares,
        intention,
        onBehalfOf,
        paymentMethod,
      });
      requireLogin(lang);
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);

    const body = buildContributionBody({
      sacrificeId: sacrifice.id,
      shares,
      intention,
      onBehalfOf,
      paymentMethod,
      lang,
    });

    let version: Awaited<ReturnType<typeof attempt>> | null = null;
    try {
      version = await attempt("charity-contribution", body);
      const res = await request("/v1/customer/charity/contributions", "post", {
        idempotencyKey: version.key,
        body,
      });
      version.complete();
      clearCharityDraft(sacrifice.id);

      if (res.contribution.status !== "pending_payment") {
        location.replace(
          `${url(lang, "charity/result/")}?contributionId=${encodeURIComponent(res.contribution.id)}`,
        );
        return;
      }

      const redirectUrl = res.payment?.nextAction?.redirectUrl;
      if (redirectUrl && isSafeHttpsUrl(redirectUrl)) {
        location.assign(redirectUrl);
        return;
      }

      setPendingContributionId(res.contribution.id);
      setSubmitError(t.detail.paymentSessionMissing);
    } catch (error) {
      if (error instanceof BffError) {
        if (error.code === "CHARITY_SHARES_UNAVAILABLE") {
          version?.complete();
          const left =
            typeof error.details?.remainingShares === "number"
              ? Math.max(0, error.details.remainingShares)
              : 0;
          // The refusal is newer than the catalogue, which our server keeps for 30 seconds.
          queryClient.setQueryData<CharitySacrifice>(
            charitySacrificeKey(sacrifice.id),
            (current) => current && { ...current, remainingShares: left },
          );
        } else if (error.code === "WALLET_INSUFFICIENT") {
          version?.complete();
          void queryClient.invalidateQueries({ queryKey: ["wallet"] });
        } else if (
          error.code === "PAYMENT_METHOD_NOT_AVAILABLE" ||
          error.code === "VALIDATION_FAILED" ||
          error.code === "IDEMPOTENCY_KEY_REUSED"
        ) {
          version?.complete();
        }
      }
      setSubmitError(charityErrorMessage(lang, error));
    }
    submittingRef.current = false;
    setSubmitting(false);
  }

  return (
    <div className="grid grid-cols-1 gap-s24">
      <div>
        <Link
          href={url(lang, "charity/")}
          className="action-link text-web-sm"
        >
          {t.backToCharity}
        </Link>
      </div>

      <Card>
        <div className="grid grid-cols-1 gap-s16">
          <div className="flex flex-wrap items-start justify-between gap-s12">
            <div className="min-w-0">
              <h1 className="display text-web-3xl text-ink break-words">
                {title}
              </h1>
              <p className="mt-s4 text-web-sm text-ink-2">
                {t.sacrificeStatuses[sacrifice.status]}
              </p>
            </div>
            <div className="sm:text-end">
              <p className="text-web-xs text-ink-2">
                {t.detail.pricePerShareLabel}
              </p>
              <p className="text-web-xl font-bold text-ink">
                <PriceTag
                  lang={lang}
                  halalas={sacrifice.priceHalalasPerShare}
                />
              </p>
            </div>
          </div>

          {sacrifice.status === "open" && (
            <p className="border-t border-border pt-s16 text-web-md font-semibold text-ink">
              {t.hub.sharesLeftOf(
                sacrifice.remainingShares,
                sacrifice.totalShares,
              )}
            </p>
          )}
        </div>
      </Card>

      {sacrifice.status === "executed" && (
        <Card>
          <section
            aria-labelledby="charity-executed-detail-title"
            className="grid grid-cols-1 gap-s16"
          >
            <h2
              id="charity-executed-detail-title"
              className="display text-web-2xl text-ink"
            >
              {t.detail.executedTitle}
            </h2>
            <ProofMedia lang={lang} sacrifice={sacrifice} />
          </section>
        </Card>
      )}

      {(sacrifice.status === "full" ||
        (sacrifice.status === "open" && maxShares === 0)) && (
        <Card>
          <div className="grid grid-cols-1 gap-s12">
            <h2 className="display text-web-2xl text-ink">
              {sacrifice.status === "full"
                ? t.detail.fullNoticeTitle
                : t.detail.heldNoticeTitle}
            </h2>
            <p className="text-web-sm text-ink-2">
              {sacrifice.status === "full"
                ? t.detail.fullNoticeBody
                : t.detail.heldNoticeBody}
            </p>
            {submitError && (
              <p role="alert" className="text-web-sm text-danger">
                {submitError}
              </p>
            )}
            <div>
              <Link href={url(lang, "charity/")} className={BUTTON_QUIET}>
                {t.backToCharity}
              </Link>
            </div>
          </div>
        </Card>
      )}

      {sacrifice.status === "open" && maxShares > 0 && (
        <Card>
          <form
            className="grid grid-cols-1 gap-s24"
            onSubmit={(event) => {
              event.preventDefault();
              void handleSubmit();
            }}
          >
            <h2 className="display text-web-2xl text-ink">
              {t.detail.formTitle}
            </h2>

            <QuantityStepper
              id="charity-shares"
              label={t.detail.sharesFieldLabel}
              value={shares}
              onChange={(next) => {
                setShares(next);
                setSubmitError("");
              }}
              minus={t.detail.sharesFewer}
              plus={t.detail.sharesMore}
              min={1}
              max={maxShares}
              disabled={submitting}
              hint={t.detail.sharesHint(maxShares)}
            />

            <RadioGroup label={t.detail.intentionLegend} disabled={submitting}>
              <div className="grid grid-cols-1 gap-s12">
                <RadioCard
                  name="charity-intention"
                  value="self"
                  checked={intention === "self"}
                  onChange={() => {
                    setIntention("self");
                    setNameError("");
                    setSubmitError("");
                  }}
                  label={t.intentions.self}
                  detail={t.detail.intentionSelfDetail}
                />
                <RadioCard
                  name="charity-intention"
                  value="on_behalf"
                  checked={intention === "on_behalf"}
                  onChange={() => {
                    setIntention("on_behalf");
                    setSubmitError("");
                  }}
                  label={t.intentions.on_behalf}
                  detail={t.detail.intentionBehalfDetail}
                />
              </div>
            </RadioGroup>

            {intention === "on_behalf" && (
              <TextField
                id="charity-on-behalf"
                name="onBehalfOf"
                label={t.detail.onBehalfLabel}
                placeholder={t.detail.onBehalfPlaceholder}
                hint={t.detail.onBehalfHint}
                error={nameError || undefined}
                value={onBehalfOf}
                maxLength={100}
                disabled={submitting}
                onChange={(event) => {
                  setOnBehalfOf(event.target.value);
                  if (nameError && isValidOnBehalfName(event.target.value)) {
                    setNameError("");
                  }
                }}
              />
            )}

            <RadioGroup
              label={t.detail.paymentLegend}
              disabled={submitting}
              hint={
                paymentMethod === "wallet"
                  ? t.detail.walletHint
                  : t.detail.cardHoldHint
              }
            >
              <div className="grid grid-cols-1 gap-s12">
                <RadioCard
                  name="charity-payment-method"
                  value="mada"
                  checked={paymentMethod === "mada"}
                  onChange={() => {
                    setPaymentMethod("mada");
                    setSubmitError("");
                  }}
                  label={paymentMethodLabel(lang, "mada")}
                />
                <RadioCard
                  name="charity-payment-method"
                  value="card"
                  checked={paymentMethod === "card"}
                  onChange={() => {
                    setPaymentMethod("card");
                    setSubmitError("");
                  }}
                  label={paymentMethodLabel(lang, "card")}
                />
                {walletOn && (
                  <RadioCard
                    name="charity-payment-method"
                    value="wallet"
                    checked={paymentMethod === "wallet"}
                    onChange={() => {
                      setPaymentMethod("wallet");
                      setSubmitError("");
                    }}
                    label={t.detail.walletLabel}
                    detail={
                      signedIn
                        ? walletQuery.isPending
                          ? t.detail.walletBalanceLoading
                          : walletBalanceHalalas !== undefined
                            ? t.detail.walletBalance(
                                formatMoney(walletBalanceHalalas, lang),
                              )
                            : undefined
                        : t.detail.walletHint
                    }
                  />
                )}
              </div>
            </RadioGroup>

            {walletShort && (
              <p role="alert" className="text-web-sm text-danger">
                {t.detail.walletInsufficientInline}
              </p>
            )}

            <div className="flex flex-wrap items-baseline justify-between gap-s12 border-t border-border pt-s16">
              <span className="text-web-md font-semibold text-ink">
                {t.detail.totalLabel}
              </span>
              <span className="text-web-2xl font-bold text-ink">
                <PriceTag lang={lang} halalas={totalHalalas} />
              </span>
            </div>

            {!signedIn && !me.isPending && (
              <p className="text-web-sm text-ink-2">{t.detail.signInNotice}</p>
            )}

            {submitError && (
              <div className="grid grid-cols-1 gap-s8" role="alert">
                <p className="text-web-sm text-danger">{submitError}</p>
                {pendingContributionId && (
                  <div>
                    <Link
                      href={`${url(lang, "charity/result/")}?contributionId=${encodeURIComponent(pendingContributionId)}`}
                      className={BUTTON_QUIET}
                    >
                      {t.detail.checkContributionStatus}
                    </Link>
                  </div>
                )}
              </div>
            )}

            <div>
              <Button
                type="submit"
                className={BUTTON}
                disabled={submitting || me.isPending}
                loading={submitting}
              >
                {submitting
                  ? t.detail.submittingAction
                  : signedIn
                    ? t.detail.submitAction
                    : t.detail.signInAction}
              </Button>
            </div>
          </form>
        </Card>
      )}
    </div>
  );
}
