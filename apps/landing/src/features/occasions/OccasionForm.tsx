"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Badge,
  Button,
  Card,
  CheckboxField,
  EmptyState,
  ErrorState,
  Link,
  PriceTag,
  QuantityStepper,
  RadioCard,
  RadioGroup,
  Select,
  Skeleton,
  Textarea,
  TextField,
} from "@jazlah/ui";
import { PlusIcon, TrashIcon, WarningCircleIcon } from "@jazlah/icons";
import { text } from "@/catalog";
import { useBff } from "@/client";
import { BUTTON, BUTTON_QUIET } from "@/components/catalog/StatePanel";
import {
  formatCarcassesCount,
  formatGuestsCount,
  occasionsCopy,
} from "@/content/occasions";
import {
  addressLine,
  attempt,
  formatDay,
  formatWindow,
  type Address,
} from "@/features/checkout/helpers";
import { Guard } from "@/features/customer/session";
import { FeatureGate } from "@/features/settings/FeatureGate";
import { loadErrorText } from "@/features/shared/display";
import { url, type Locale } from "@/site";
import {
  useOccasionAvailability,
  useOccasionProducts,
  useOccasionTypes,
} from "./api";
import {
  hasAnyCooking,
  hasMixedCooking,
  isDaySelectable,
  isIncompatiblePair,
  mapSubmitErrorToStep,
  occasionErrorMessage,
  totalCarcasses,
  type CreateOccasionBody,
  type EstimateOccasionBody,
  type FormLineDraft,
  type FormStepIndex,
  type OccasionEstimate,
  type OccasionFulfilment,
  type OccasionLineInput,
  type OccasionProduct,
} from "./helpers";

function createDraftLine(product?: OccasionProduct): FormLineDraft {
  const defaultSize =
    product?.sizes.find((s) => s.id === product.defaultSizeId && s.isAvailable) ??
    product?.sizes.find((s) => s.isAvailable) ??
    product?.sizes[0];
  return {
    key: crypto.randomUUID(),
    productId: product?.id ?? "",
    sizeId: defaultSize?.id ?? "",
    quantity: 1,
    cuttingStyleId: null,
    packaging: null,
    exclusionItemIds: [],
    cookDishId: null,
  };
}

function toLineInput(line: FormLineDraft): OccasionLineInput {
  return {
    productId: line.productId,
    sizeId: line.sizeId,
    quantity: line.quantity,
    ...(line.cuttingStyleId ? { cuttingStyleId: line.cuttingStyleId } : {}),
    ...(line.packaging ? { packaging: line.packaging as OccasionLineInput["packaging"] } : {}),
    ...(line.exclusionItemIds.length > 0
      ? { exclusionItemIds: line.exclusionItemIds }
      : {}),
    ...(line.cookDishId ? { cookDishId: line.cookDishId } : {}),
  };
}

export function OccasionForm({ lang }: { lang: Locale }) {
  return (
    <FeatureGate name="occasions" lang={lang}>
      <Guard lang={lang}>{() => <OccasionFormInner lang={lang} />}</Guard>
    </FeatureGate>
  );
}

function OccasionFormInner({ lang }: { lang: Locale }) {
  const t = occasionsCopy[lang];
  const f = t.form;
  const request = useBff();

  const typesQuery = useOccasionTypes(true);
  const productsQuery = useOccasionProducts(true);
  const addressesQuery = useQuery({
    queryKey: ["addresses"],
    retry: false,
    refetchOnWindowFocus: false,
    queryFn: ({ signal }) => request("/v1/customer/addresses", "get", { signal }),
  });

  const [step, setStep] = useState<FormStepIndex>(0);

  // Step 1
  const [typeId, setTypeId] = useState("");
  const [hostName, setHostName] = useState("");
  const [guestCountRaw, setGuestCountRaw] = useState("");

  // Step 2
  const [lines, setLines] = useState<FormLineDraft[]>([]);

  // Step 3
  const [fulfilment, setFulfilment] = useState<OccasionFulfilment>("delivery");
  const [addressId, setAddressId] = useState<string | null>(null);
  const [eventDate, setEventDate] = useState("");
  const [windowKey, setWindowKey] = useState("");
  const [locationNote, setLocationNote] = useState("");
  const [dayClearedNotice, setDayClearedNotice] = useState(false);

  // Step 4
  const [notes, setNotes] = useState("");

  // Errors & submission
  const [stepError, setStepError] = useState("");
  const [errorLineIndex, setErrorLineIndex] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Estimate state
  const [estimate, setEstimate] = useState<OccasionEstimate | null>(null);
  const [estimateLoading, setEstimateLoading] = useState(false);
  const [estimateError, setEstimateError] = useState("");
  const estimateAbortRef = useRef<AbortController | null>(null);

  const products = useMemo(
    () => productsQuery.data?.items ?? [],
    [productsQuery.data],
  );
  const productMap = useMemo(() => {
    const map = new Map<string, OccasionProduct>();
    for (const p of products) map.set(p.id, p);
    return map;
  }, [products]);

  const addresses = useMemo(
    () => (addressesQuery.data?.items ?? []) as Address[],
    [addressesQuery.data],
  );

  // Initialize first line once products load
  useEffect(() => {
    if (products.length > 0 && lines.length === 0) {
      setLines([createDraftLine(products[0])]);
    }
  }, [products, lines.length]);

  // Initialize default address once addresses load
  useEffect(() => {
    if (addresses.length > 0 && !addressId) {
      const def = addresses.find((a) => a.isDefault) ?? addresses[0];
      if (def) setAddressId(def.id);
    }
  }, [addresses, addressId]);

  const anyCooked = hasAnyCooking(lines);
  const mixedCooked = hasMixedCooking(lines);
  const neededCarcasses = totalCarcasses(lines);

  // Cooking forces delivery
  useEffect(() => {
    if (anyCooked && fulfilment === "pickup") {
      setFulfilment("delivery");
    }
  }, [anyCooked, fulfilment]);

  const availabilityQuery = useOccasionAvailability(fulfilment, addressId, true);
  const availability = availabilityQuery.data;

  // Clear invalid eventDate when availability changes
  useEffect(() => {
    if (!availability || !eventDate) return;
    const match = availability.days.find((d) => d.date === eventDate);
    if (!availability.covered || !match || !isDaySelectable(match, neededCarcasses)) {
      setEventDate("");
      setDayClearedNotice(true);
    }
  }, [availability, eventDate, neededCarcasses]);

  // Clear invalid window when availability changes
  useEffect(() => {
    if (!availability || !windowKey) return;
    const valid = availability.arrivalWindows.some(
      (w) => `${w.start}-${w.end}` === windowKey,
    );
    if (!valid) setWindowKey("");
  }, [availability, windowKey]);

  const selectedWindow = useMemo(() => {
    if (!availability || !windowKey) return undefined;
    return availability.arrivalWindows.find(
      (w) => `${w.start}-${w.end}` === windowKey,
    );
  }, [availability, windowKey]);

  const validLines = useMemo(
    () =>
      lines.filter(
        (l) => l.productId && l.sizeId && l.quantity >= 1 && l.quantity <= 100,
      ),
    [lines],
  );

  // Debounced live estimate from POST /v1/customer/occasions/estimate with AbortController
  useEffect(() => {
    if (validLines.length === 0 || mixedCooked) {
      estimateAbortRef.current?.abort();
      setEstimate(null);
      setEstimateLoading(false);
      setEstimateError("");
      return;
    }

    const body: EstimateOccasionBody = {
      lines: validLines.map(toLineInput),
      fulfilment,
      ...(fulfilment === "delivery" && addressId ? { addressId } : {}),
      ...(eventDate ? { eventDate } : {}),
      ...(selectedWindow ? { window: selectedWindow } : {}),
      ...(typeId ? { typeId } : {}),
      ...(hostName.trim().length >= 2 ? { hostName: hostName.trim() } : {}),
      ...(guestCountRaw.trim() && Number.isInteger(Number(guestCountRaw))
        ? { guestCount: Number(guestCountRaw) }
        : {}),
      ...(locationNote.trim() ? { locationNote: locationNote.trim() } : {}),
      ...(notes.trim() ? { notes: notes.trim() } : {}),
    };

    const timer = setTimeout(() => {
      estimateAbortRef.current?.abort();
      const controller = new AbortController();
      estimateAbortRef.current = controller;
      setEstimateLoading(true);
      setEstimateError("");

      void request("/v1/customer/occasions/estimate", "post", {
        body,
        signal: controller.signal,
      })
        .then((res) => {
          if (controller.signal.aborted) return;
          setEstimate(res);
          setEstimateLoading(false);
        })
        .catch((err: unknown) => {
          if (controller.signal.aborted) return;
          if (err instanceof Error && err.name === "AbortError") return;
          setEstimateLoading(false);
          setEstimateError(occasionErrorMessage(lang, err, "form"));
        });
    }, 300);

    return () => {
      clearTimeout(timer);
      estimateAbortRef.current?.abort();
    };
  }, [
    validLines,
    mixedCooked,
    fulfilment,
    addressId,
    eventDate,
    selectedWindow,
    typeId,
    hostName,
    guestCountRaw,
    locationNote,
    notes,
    request,
    lang,
  ]);

  function updateLine(index: number, patch: Partial<FormLineDraft>) {
    setErrorLineIndex(null);
    setStepError("");
    setLines((prev) =>
      prev.map((line, i) => (i === index ? { ...line, ...patch } : line)),
    );
  }

  function validateStep(targetStep: FormStepIndex): string {
    if (targetStep === 0) {
      if (!typeId) return f.validation.typeRequired;
      const trimmed = hostName.trim();
      if (trimmed.length < 2 || trimmed.length > 80) {
        return f.validation.hostNameLength;
      }
      if (guestCountRaw.trim()) {
        const g = Number(guestCountRaw);
        if (!Number.isInteger(g) || g < 1 || g > 5000) {
          return f.validation.guestCountRange;
        }
      }
    } else if (targetStep === 1) {
      if (lines.length === 0) return f.validation.linesRequired;
      for (const line of lines) {
        if (!line.productId) return f.validation.lineProductRequired;
        if (!line.sizeId) return f.validation.lineSizeRequired;
        if (line.quantity < 1 || line.quantity > 100) {
          return f.validation.lineQtyRange;
        }
      }
      if (mixedCooked) return f.validation.cookingMixed;
    } else if (targetStep === 2) {
      if (fulfilment === "delivery") {
        if (!addressId) return f.validation.addressRequired;
        if (availability && !availability.covered) {
          return f.validation.addressNotCovered;
        }
      }
      if (!eventDate) return f.validation.dayRequired;
      if (!selectedWindow) return f.validation.windowRequired;
      if (locationNote.trim().length > 300) {
        return f.validation.locationNoteLength;
      }
    } else if (targetStep === 3) {
      if (notes.trim().length > 500) return f.validation.notesLength;
    }
    return "";
  }

  function handleNext() {
    const err = validateStep(step);
    if (err) {
      setStepError(err);
      return;
    }
    setStepError("");
    setStep((prev) => (prev < 3 ? ((prev + 1) as FormStepIndex) : prev));
  }

  function handleBack() {
    setStepError("");
    setStep((prev) => (prev > 0 ? ((prev - 1) as FormStepIndex) : prev));
  }

  async function handleSubmit() {
    if (submitting) return;
    for (const s of [0, 1, 2, 3] as const) {
      const err = validateStep(s);
      if (err) {
        setStep(s);
        setStepError(err);
        return;
      }
    }
    if (!selectedWindow) return;

    const body: CreateOccasionBody = {
      typeId,
      hostName: hostName.trim(),
      ...(guestCountRaw.trim() ? { guestCount: Number(guestCountRaw) } : {}),
      eventDate,
      window: selectedWindow,
      fulfilment,
      ...(fulfilment === "delivery" && addressId ? { addressId } : {}),
      ...(locationNote.trim() ? { locationNote: locationNote.trim() } : {}),
      lines: lines.map(toLineInput),
      ...(notes.trim() ? { notes: notes.trim() } : {}),
    };

    setSubmitting(true);
    setStepError("");
    setErrorLineIndex(null);

    try {
      const idemp = await attempt("occasion-create", body);
      const created = await request("/v1/customer/occasions", "post", {
        body,
        idempotencyKey: idemp.key,
      });
      idemp.complete();
      location.assign(url(lang, `occasions/${created.id}/`));
    } catch (err) {
      const mapped = mapSubmitErrorToStep(err);
      setStep(mapped.step);
      setErrorLineIndex(mapped.lineIndex ?? null);
      setStepError(occasionErrorMessage(lang, err, "form"));
      setSubmitting(false);
    }
  }

  const selectedType = typesQuery.data?.items.find((x) => x.id === typeId);
  const selectedAddress = addresses.find((a) => a.id === addressId);

  return (
    <div className="grid gap-s24">
      <div className="flex flex-wrap items-center justify-between gap-s12">
        <h1 className="display text-web-3xl text-ink">{f.title}</h1>
        <Link href={url(lang, "occasions/")} className={BUTTON_QUIET}>
          {f.backToHub}
        </Link>
      </div>

      <nav aria-label={f.stepsNavLabel} className="grid grid-cols-2 gap-s8 sm:grid-cols-4">
        {f.steps.map((s, idx) => {
          const current = idx === step;
          const done = idx < step;
          return (
            <div
              key={s.id}
              aria-current={current ? "step" : undefined}
              className={
                current
                  ? "rounded-control border border-primary bg-primary/5 px-s12 py-s8 text-web-sm font-semibold text-primary"
                  : done
                    ? "rounded-control border border-border bg-surface px-s12 py-s8 text-web-sm font-medium text-ink"
                    : "rounded-control border border-border bg-surface px-s12 py-s8 text-web-sm text-ink-2"
              }
            >
              <span className="me-s8">{idx + 1}.</span>
              {s.label}
            </div>
          );
        })}
      </nav>

      {stepError && (
        <div
          role="alert"
          className="rounded-control border border-danger bg-danger/5 p-s12 text-web-sm text-danger"
        >
          {stepError}
        </div>
      )}

      <div className="grid gap-s24 lg:grid-cols-12 lg:items-start">
        <div className="grid gap-s20 lg:col-span-8">
          {step === 0 && (
            <Card>
              <div className="grid gap-s20">
                <h2 className="display text-web-2xl text-ink">{f.step1.title}</h2>
                {typesQuery.isPending ? (
                  <Skeleton />
                ) : typesQuery.isError && !typesQuery.data ? (
                  <ErrorState
                    icon={<WarningCircleIcon size={32} />}
                    title={t.errors.title}
                    description={loadErrorText(t.errors, typesQuery.error)}
                    action={
                      <Button
                        className={BUTTON_QUIET}
                        onClick={() => void typesQuery.refetch()}
                      >
                        {t.errors.retry}
                      </Button>
                    }
                  />
                ) : !typesQuery.data?.items.length ? (
                  <EmptyState
                    icon={<WarningCircleIcon size={32} />}
                    title={f.step1.typeEmpty}
                    description={f.step1.typeEmpty}
                  />
                ) : (
                  <RadioGroup label={f.step1.typeLabel}>
                    <div className="grid gap-s8 sm:grid-cols-2">
                      {typesQuery.data.items.map((item) => (
                        <RadioCard
                          key={item.id}
                          name="occasion-type"
                          value={item.id}
                          checked={typeId === item.id}
                          onChange={() => {
                            setTypeId(item.id);
                            setStepError("");
                          }}
                          label={text(item.name, lang)}
                          detail={
                            item.description ? text(item.description, lang) : undefined
                          }
                        />
                      ))}
                    </div>
                  </RadioGroup>
                )}

                <TextField
                  label={f.step1.hostNameLabel}
                  placeholder={f.step1.hostNamePlaceholder}
                  hint={f.step1.hostNameHint}
                  value={hostName}
                  maxLength={80}
                  onChange={(e) => {
                    setHostName(e.target.value);
                    setStepError("");
                  }}
                />

                <TextField
                  label={f.step1.guestCountLabel}
                  placeholder={f.step1.guestCountPlaceholder}
                  hint={f.step1.guestCountHint}
                  type="number"
                  min={1}
                  max={5000}
                  value={guestCountRaw}
                  onChange={(e) => {
                    setGuestCountRaw(e.target.value);
                    setStepError("");
                  }}
                />
              </div>
            </Card>
          )}

          {step === 1 && (
            <Card>
              <div className="grid gap-s20">
                <div className="flex flex-wrap items-center justify-between gap-s8">
                  <h2 className="display text-web-2xl text-ink">{f.step2.title}</h2>
                  <span className="text-web-xs text-ink-2">{f.step2.maxLinesHint}</span>
                </div>

                {mixedCooked && (
                  <p
                    role="alert"
                    className="rounded-control border border-danger bg-danger/5 p-s12 text-web-sm text-danger"
                  >
                    {f.step2.cookingMixedNotice}
                  </p>
                )}

                {anyCooked && (
                  <p className="rounded-control border border-border bg-surface p-s12 text-web-sm text-ink-2">
                    {f.step2.cookingDeliveryNotice}
                  </p>
                )}

                {productsQuery.isPending ? (
                  <Skeleton />
                ) : productsQuery.isError && !productsQuery.data ? (
                  <ErrorState
                    icon={<WarningCircleIcon size={32} />}
                    title={t.errors.title}
                    description={loadErrorText(t.errors, productsQuery.error)}
                    action={
                      <Button
                        className={BUTTON_QUIET}
                        onClick={() => void productsQuery.refetch()}
                      >
                        {t.errors.retry}
                      </Button>
                    }
                  />
                ) : products.length === 0 ? (
                  <EmptyState
                    icon={<WarningCircleIcon size={32} />}
                    title={f.step2.emptyProducts}
                    description={f.step2.emptyProducts}
                  />
                ) : (
                  <div className="grid gap-s16">
                    {lines.map((line, idx) => {
                      const product = productMap.get(line.productId);
                      const cookOptions = product?.cookOptions ?? [];
                      const isLineError = errorLineIndex === idx;
                      return (
                        <div
                          key={line.key}
                          className={
                            isLineError
                              ? "grid gap-s12 rounded-control border border-danger p-s16"
                              : "grid gap-s12 rounded-control border border-border p-s16"
                          }
                        >
                          <div className="flex items-center justify-between gap-s8">
                            <h3 className="display text-web-lg text-ink">
                              {f.step2.lineHeading(idx + 1)}
                            </h3>
                            {lines.length > 1 && (
                              <Button
                                className={BUTTON_QUIET}
                                onClick={() =>
                                  setLines((prev) => prev.filter((_, i) => i !== idx))
                                }
                              >
                                <span className="flex items-center gap-s4">
                                  <TrashIcon aria-hidden size={16} />
                                  {f.step2.removeLine}
                                </span>
                              </Button>
                            )}
                          </div>

                          <div className="grid gap-s12 sm:grid-cols-2">
                            <Select
                              label={f.step2.productLabel}
                              value={line.productId}
                              onChange={(e) => {
                                const nextProd = productMap.get(e.target.value);
                                const nextSize =
                                  nextProd?.sizes.find(
                                    (s) => s.id === nextProd.defaultSizeId && s.isAvailable,
                                  ) ??
                                  nextProd?.sizes.find((s) => s.isAvailable) ??
                                  nextProd?.sizes[0];
                                updateLine(idx, {
                                  productId: e.target.value,
                                  sizeId: nextSize?.id ?? "",
                                  cuttingStyleId: null,
                                  packaging: null,
                                  exclusionItemIds: [],
                                  cookDishId: null,
                                });
                              }}
                            >
                              {products.map((p) => (
                                <option key={p.id} value={p.id}>
                                  {text(p.name, lang)}
                                </option>
                              ))}
                            </Select>

                            <Select
                              label={f.step2.sizeLabel}
                              value={line.sizeId}
                              onChange={(e) =>
                                updateLine(idx, { sizeId: e.target.value })
                              }
                            >
                              {(product?.sizes ?? []).map((s) => (
                                <option
                                  key={s.id}
                                  value={s.id}
                                  disabled={!s.isAvailable}
                                >
                                  {text(s.tag, lang)}
                                </option>
                              ))}
                            </Select>
                          </div>

                          <QuantityStepper
                            label={f.step2.quantityLabel}
                            value={line.quantity}
                            min={1}
                            max={100}
                            minus="-"
                            plus="+"
                            onChange={(v) => updateLine(idx, { quantity: v })}
                          />

                          <div className="grid gap-s12 sm:grid-cols-2">
                            {(product?.cuttings.length ?? 0) > 0 && (
                              <Select
                                label={f.step2.cuttingLabel}
                                value={line.cuttingStyleId ?? ""}
                                onChange={(e) => {
                                  const nextCut = e.target.value || null;
                                  const nextPack = isIncompatiblePair(
                                    product,
                                    nextCut,
                                    line.packaging,
                                  )
                                    ? null
                                    : line.packaging;
                                  updateLine(idx, {
                                    cuttingStyleId: nextCut,
                                    packaging: nextPack,
                                  });
                                }}
                              >
                                <option value="">{f.step2.defaultOption}</option>
                                {(product?.cuttings ?? []).map((c) => (
                                  <option
                                    key={c.cuttingStyleId}
                                    value={c.cuttingStyleId}
                                  >
                                    {text(c.name, lang)}
                                  </option>
                                ))}
                              </Select>
                            )}

                            {(product?.packagings.length ?? 0) > 0 && (
                              <Select
                                label={f.step2.packagingLabel}
                                value={line.packaging ?? ""}
                                onChange={(e) =>
                                  updateLine(idx, {
                                    packaging: e.target.value || null,
                                  })
                                }
                              >
                                <option value="">{f.step2.defaultOption}</option>
                                {(product?.packagings ?? []).map((pk) => {
                                  const blocked = isIncompatiblePair(
                                    product,
                                    line.cuttingStyleId,
                                    pk.packaging,
                                  );
                                  return (
                                    <option
                                      key={pk.packaging}
                                      value={pk.packaging}
                                      disabled={blocked}
                                    >
                                      {pk.packaging}
                                    </option>
                                  );
                                })}
                              </Select>
                            )}
                          </div>

                          {cookOptions.length > 0 && (
                            <Select
                              label={f.step2.cookLabel}
                              value={line.cookDishId ?? ""}
                              onChange={(e) =>
                                updateLine(idx, {
                                  cookDishId: e.target.value || null,
                                })
                              }
                            >
                              <option value="">{f.step2.noCookOption}</option>
                              {cookOptions.map((dish) => (
                                <option key={dish.dishId} value={dish.dishId}>
                                  {text(dish.name, lang)}
                                </option>
                              ))}
                            </Select>
                          )}

                          {(product?.exclusions.length ?? 0) > 0 && (
                            <div className="grid gap-s8">
                              <span className="text-web-sm font-medium text-ink">
                                {f.step2.exclusionsLabel}
                              </span>
                              <div className="flex flex-wrap gap-s12">
                                {(product?.exclusions ?? []).map((ex) => {
                                  const checked = line.exclusionItemIds.includes(ex.id);
                                  return (
                                    <CheckboxField
                                      key={ex.id}
                                      label={text(ex.name, lang)}
                                      checked={checked}
                                      onChange={(e) => {
                                        const next = e.target.checked
                                          ? [...line.exclusionItemIds, ex.id]
                                          : line.exclusionItemIds.filter(
                                              (id) => id !== ex.id,
                                            );
                                        updateLine(idx, { exclusionItemIds: next });
                                      }}
                                    />
                                  );
                                })}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}

                    {lines.length < 10 && (
                      <div>
                        <Button
                          className={BUTTON_QUIET}
                          onClick={() =>
                            setLines((prev) => [
                              ...prev,
                              createDraftLine(products[0]),
                            ])
                          }
                        >
                          <span className="flex items-center gap-s8">
                            <PlusIcon aria-hidden size={18} />
                            {f.step2.addLine}
                          </span>
                        </Button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </Card>
          )}

          {step === 2 && (
            <Card>
              <div className="grid gap-s20">
                <h2 className="display text-web-2xl text-ink">{f.step3.title}</h2>

                <RadioGroup label={f.step3.fulfilmentLabel}>
                  <div className="grid gap-s8 sm:grid-cols-2">
                    <RadioCard
                      name="occasion-fulfilment"
                      value="delivery"
                      checked={fulfilment === "delivery"}
                      onChange={() => {
                        setFulfilment("delivery");
                        setDayClearedNotice(false);
                        setStepError("");
                      }}
                      label={f.step3.delivery}
                    />
                    <RadioCard
                      name="occasion-fulfilment"
                      value="pickup"
                      checked={fulfilment === "pickup"}
                      disabled={anyCooked}
                      onChange={() => {
                        setFulfilment("pickup");
                        setDayClearedNotice(false);
                        setStepError("");
                      }}
                      label={f.step3.pickup}
                      detail={anyCooked ? f.step3.pickupDisabledByCook : undefined}
                    />
                  </div>
                </RadioGroup>

                {fulfilment === "delivery" && (
                  <div className="grid gap-s12">
                    <div className="flex flex-wrap items-center justify-between gap-s8">
                      <span className="font-medium text-ink">{f.step3.addressLabel}</span>
                      <Link
                        href={url(lang, "account/addresses/")}
                        className="text-web-sm font-medium text-primary underline"
                      >
                        {f.step3.manageAddresses}
                      </Link>
                    </div>
                    {addressesQuery.isPending ? (
                      <Skeleton />
                    ) : addresses.length === 0 ? (
                      <EmptyState
                        icon={<WarningCircleIcon size={32} />}
                        title={f.step3.noAddresses}
                        description={f.step3.noAddresses}
                        action={
                          <Link
                            href={url(lang, "account/addresses/")}
                            className={BUTTON_QUIET}
                          >
                            {f.step3.addAddress}
                          </Link>
                        }
                      />
                    ) : (
                      <RadioGroup
                        label={f.step3.addressLabel}
                        labelHidden
                        hiddenReason="Section label shown above"
                      >
                        <div className="grid gap-s8">
                          {addresses.map((addr) => (
                            <RadioCard
                              key={addr.id}
                              name="occasion-address"
                              value={addr.id}
                              checked={addressId === addr.id}
                              onChange={() => {
                                setAddressId(addr.id);
                                setDayClearedNotice(false);
                                setStepError("");
                              }}
                              label={addr.label}
                              detail={addressLine(addr, lang)}
                            />
                          ))}
                        </div>
                      </RadioGroup>
                    )}
                  </div>
                )}

                {fulfilment === "pickup" && availability?.pickupPoint && (
                  <div className="rounded-control border border-border bg-surface p-s12 text-web-sm">
                    <p className="font-semibold text-ink">{f.step3.pickupPointTitle}</p>
                    <p className="mt-s4 text-ink">
                      {text(availability.pickupPoint.name, lang)}
                    </p>
                    <p className="text-ink-2">
                      {text(availability.pickupPoint.address, lang)}
                    </p>
                  </div>
                )}

                {availabilityQuery.isPending ? (
                  <Skeleton />
                ) : availabilityQuery.isError && !availability ? (
                  <ErrorState
                    icon={<WarningCircleIcon size={32} />}
                    title={t.errors.title}
                    description={loadErrorText(t.errors, availabilityQuery.error)}
                    action={
                      <Button
                        className={BUTTON_QUIET}
                        onClick={() => void availabilityQuery.refetch()}
                      >
                        {t.errors.retry}
                      </Button>
                    }
                  />
                ) : availability && !availability.covered ? (
                  <div
                    role="alert"
                    className="grid gap-s8 rounded-control border border-danger bg-danger/5 p-s16 text-web-sm"
                  >
                    <p className="font-semibold text-danger">
                      {f.step3.notCoveredTitle}
                    </p>
                    <p className="text-ink-2">{f.step3.notCoveredBody}</p>
                    <div className="flex flex-wrap gap-s8">
                      <Link
                        href={url(lang, "account/addresses/")}
                        className={BUTTON_QUIET}
                      >
                        {f.step3.addAddress}
                      </Link>
                      {!anyCooked && (
                        <Button
                          className={BUTTON_QUIET}
                          onClick={() => setFulfilment("pickup")}
                        >
                          {f.step3.pickup}
                        </Button>
                      )}
                    </div>
                  </div>
                ) : availability ? (
                  <div className="grid gap-s16">
                    {dayClearedNotice && (
                      <p
                        role="status"
                        className="rounded-control border border-border bg-surface p-s12 text-web-sm text-ink"
                      >
                        {f.step3.dayClearedNotice}
                      </p>
                    )}

                    {availability.days.length === 0 ? (
                      <p className="text-web-sm text-ink-2">{f.step3.noDays}</p>
                    ) : (
                      <RadioGroup label={f.step3.dayLabel}>
                        <div className="grid gap-s8 sm:grid-cols-2">
                          {availability.days.map((day) => {
                            const selectable = isDaySelectable(day, neededCarcasses);
                            const detail =
                              day.status === "closed"
                                ? f.step3.dayClosed
                                : day.status === "full"
                                  ? f.step3.dayFull
                                  : day.remaining < neededCarcasses
                                    ? f.step3.dayInsufficient(
                                        neededCarcasses,
                                        day.remaining,
                                      )
                                    : f.step3.dayRemaining(day.remaining);
                            return (
                              <RadioCard
                                key={day.date}
                                name="occasion-day"
                                value={day.date}
                                checked={eventDate === day.date}
                                disabled={!selectable}
                                onChange={() => {
                                  setEventDate(day.date);
                                  setDayClearedNotice(false);
                                  setStepError("");
                                }}
                                label={formatDay(lang, day.date)}
                                detail={detail}
                              />
                            );
                          })}
                        </div>
                      </RadioGroup>
                    )}

                    {availability.arrivalWindows.length > 0 && (
                      <RadioGroup label={f.step3.windowLabel}>
                        <div className="grid gap-s8 sm:grid-cols-3">
                          {availability.arrivalWindows.map((w) => {
                            const key = `${w.start}-${w.end}`;
                            return (
                              <RadioCard
                                key={key}
                                name="occasion-window"
                                value={key}
                                checked={windowKey === key}
                                onChange={() => {
                                  setWindowKey(key);
                                  setStepError("");
                                }}
                                label={formatWindow(lang, w)}
                              />
                            );
                          })}
                        </div>
                      </RadioGroup>
                    )}
                  </div>
                ) : null}

                <TextField
                  label={f.step3.locationNoteLabel}
                  placeholder={f.step3.locationNotePlaceholder}
                  value={locationNote}
                  maxLength={300}
                  onChange={(e) => setLocationNote(e.target.value)}
                />
              </div>
            </Card>
          )}

          {step === 3 && (
            <Card>
              <div className="grid gap-s20">
                <h2 className="display text-web-2xl text-ink">{f.step4.title}</h2>

                {estimate && (
                  <div
                    className={
                      estimate.needsQuote
                        ? "grid gap-s4 rounded-control border border-border bg-surface p-s16"
                        : "grid gap-s4 rounded-control border border-primary/30 bg-primary/5 p-s16"
                    }
                  >
                    <p className="font-semibold text-ink">
                      {estimate.needsQuote
                        ? f.step4.needsQuoteTitle
                        : f.step4.autoQuoteTitle}
                    </p>
                    {estimate.needsQuote && estimate.reviewReason && (
                      <p className="text-web-sm text-ink-2">
                        {f.step4.reviewReasons[estimate.reviewReason]}
                      </p>
                    )}
                  </div>
                )}

                <div className="grid gap-s12 border-b border-border pb-s16 text-web-sm">
                  <h3 className="display text-web-lg text-ink">
                    {f.step4.occasionSummary}
                  </h3>
                  <p>
                    {selectedType ? text(selectedType.name, lang) : ""} · {hostName.trim()}
                    {guestCountRaw.trim()
                      ? ` · ${formatGuestsCount(lang, Number(guestCountRaw))}`
                      : ""}
                  </p>
                </div>

                <div className="grid gap-s12 border-b border-border pb-s16 text-web-sm">
                  <h3 className="display text-web-lg text-ink">
                    {f.step4.placeSummary}
                  </h3>
                  <p>
                    {fulfilment === "delivery" ? f.step3.delivery : f.step3.pickup}
                    {fulfilment === "delivery" && selectedAddress
                      ? ` · ${addressLine(selectedAddress, lang)}`
                      : ""}
                  </p>
                  {eventDate && (
                    <p>
                      {formatDay(lang, eventDate)}
                      {selectedWindow ? ` · ${formatWindow(lang, selectedWindow)}` : ""}
                    </p>
                  )}
                  {locationNote.trim() && (
                    <p className="text-ink-2">{locationNote.trim()}</p>
                  )}
                </div>

                <div className="grid gap-s8 border-b border-border pb-s16 text-web-sm">
                  <h3 className="display text-web-lg text-ink">
                    {f.step4.linesSummary} ({formatCarcassesCount(lang, neededCarcasses)})
                  </h3>
                  {estimate?.lines.map((el, i) => (
                    <div
                      key={`${el.productId}-${i}`}
                      className="flex flex-wrap items-center justify-between gap-s8"
                    >
                      <span>
                        {el.quantity} × {text(el.name, lang)} ({text(el.size.tag, lang)})
                        {el.cookDish ? ` · ${text(el.cookDish.name, lang)}` : ""}
                      </span>
                      <PriceTag lang={lang} halalas={el.totalHalalas} />
                    </div>
                  ))}
                </div>

                <Textarea
                  label={f.step4.notesLabel}
                  placeholder={f.step4.notesPlaceholder}
                  hint={f.step4.notesHint}
                  value={notes}
                  maxLength={500}
                  rows={3}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>
            </Card>
          )}

          <div className="flex flex-wrap items-center justify-between gap-s12">
            {step > 0 ? (
              <Button
                className={BUTTON_QUIET}
                disabled={submitting}
                onClick={handleBack}
              >
                {f.back}
              </Button>
            ) : (
              <span />
            )}
            {step < 3 ? (
              <Button className={BUTTON} onClick={handleNext}>
                {f.next}
              </Button>
            ) : (
              <Button
                className={BUTTON}
                disabled={submitting}
                loading={submitting}
                onClick={() => void handleSubmit()}
              >
                {submitting ? f.submitting : f.submit}
              </Button>
            )}
          </div>
        </div>

        <aside className="lg:sticky lg:top-anchor-lg lg:col-span-4">
          <Card>
            <div className="grid gap-s12">
              <div className="flex items-center justify-between gap-s8">
                <h2 className="display text-web-xl text-ink">{f.estimate.title}</h2>
                {estimate?.needsQuote && (
                  <Badge tone="warning">{t.statuses.needs_quote}</Badge>
                )}
              </div>

              {estimateLoading ? (
                <div className="grid gap-s8" aria-busy="true">
                  <p className="text-web-sm text-ink-2">{f.estimate.loading}</p>
                  <Skeleton />
                </div>
              ) : estimateError ? (
                <p role="alert" className="text-web-sm text-danger">
                  {estimateError}
                </p>
              ) : !estimate ? (
                <p className="text-web-sm text-ink-2">{f.estimate.empty}</p>
              ) : (
                <div className="grid gap-s12 text-web-sm">
                  <div className="grid gap-s8">
                    {estimate.breakdown.map((row, idx) => (
                      <div
                        key={`${row.kind}-${idx}`}
                        className={
                          row.kind === "vat"
                            ? "flex items-center justify-between gap-s8 text-web-xs text-ink-2"
                            : "flex items-center justify-between gap-s8 text-ink"
                        }
                      >
                        <span>{text(row.label, lang)}</span>
                        <PriceTag lang={lang} halalas={row.amountHalalas} />
                      </div>
                    ))}
                  </div>

                  <div className="grid gap-s8 border-t border-border pt-s12">
                    <div className="flex items-center justify-between gap-s8 font-bold text-ink">
                      <span>{f.estimate.total}</span>
                      <PriceTag lang={lang} halalas={estimate.totalHalalas} />
                    </div>
                    <div className="flex items-center justify-between gap-s8 text-ink-2">
                      <span>{f.estimate.deposit(estimate.depositPct)}</span>
                      <PriceTag lang={lang} halalas={estimate.depositHalalas} />
                    </div>
                    <div className="flex items-center justify-between gap-s8 text-ink-2">
                      <span>{f.estimate.balance}</span>
                      <PriceTag lang={lang} halalas={estimate.balanceHalalas} />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </Card>
        </aside>
      </div>
    </div>
  );
}
