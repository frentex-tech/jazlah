"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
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
  Sheet,
  Skeleton,
  Textarea,
  TextField,
} from "@jazlah/ui";
import { PlusIcon, TrashIcon, WarningCircleIcon } from "@jazlah/icons";
import { text } from "@/catalog";
import { BffError, useBff } from "@/client";
import { BUTTON, BUTTON_QUIET } from "@/components/catalog/StatePanel";
import { customer } from "@/content/customer";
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
import { AddressForm } from "@/features/customer/Addresses";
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
  packagingLabel,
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

function pickAvailableSizeId(product?: OccasionProduct): string {
  if (!product) return "";
  const def = product.sizes.find(
    (s) => s.id === product.defaultSizeId && s.isAvailable,
  );
  if (def) return def.id;
  const first = product.sizes.find((s) => s.isAvailable);
  return first?.id ?? "";
}

function createDraftLine(product?: OccasionProduct): FormLineDraft {
  return {
    key: crypto.randomUUID(),
    productId: product?.id ?? "",
    sizeId: pickAvailableSizeId(product),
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
    ...(line.packaging
      ? { packaging: line.packaging as OccasionLineInput["packaging"] }
      : {}),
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
  const ct = customer[lang];
  const request = useBff();
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();
  const initialTypeParam = searchParams.get("type") ?? "";

  const typesQuery = useOccasionTypes(true);
  const productsQuery = useOccasionProducts(true);
  const addressesQuery = useQuery({
    queryKey: ["addresses"],
    retry: false,
    refetchOnWindowFocus: false,
    queryFn: ({ signal }) => request("/v1/customer/addresses", "get", { signal }),
  });

  const [step, setStep] = useState<FormStepIndex>(0);
  const stepHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const formRootRef = useRef<HTMLDivElement | null>(null);
  const topErrorRef = useRef<HTMLDivElement | null>(null);
  const prevStepRef = useRef<FormStepIndex>(0);

  // Step 1
  const [typeId, setTypeId] = useState(initialTypeParam);
  const [hostName, setHostName] = useState("");
  const [guestCountRaw, setGuestCountRaw] = useState("");

  // Step 2
  const [lines, setLines] = useState<FormLineDraft[]>([]);

  // Step 3
  const [fulfilment, setFulfilment] = useState<OccasionFulfilment>("delivery");
  const [addressId, setAddressId] = useState<string | null>(null);
  const [addingAddress, setAddingAddress] = useState(false);
  const [eventDate, setEventDate] = useState("");
  const [windowKey, setWindowKey] = useState("");
  const [locationNote, setLocationNote] = useState("");
  const [dayClearedNotice, setDayClearedNotice] = useState(false);

  // Step 4
  const [notes, setNotes] = useState("");

  // Errors & submission
  const [stepError, setStepError] = useState("");
  const [errorField, setErrorField] = useState<string | null>(null);
  const [errorLineIndex, setErrorLineIndex] = useState<number | null>(null);
  const [errorTick, setErrorTick] = useState(0);
  const [submitting, setSubmitting] = useState(false);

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

  // Single post-render effect for focus & scroll: error target takes priority over step heading
  useEffect(() => {
    const stepChanged = prevStepRef.current !== step;
    prevStepRef.current = step;
    if (stepError) {
      const normalizedField =
        errorField?.startsWith("window.") ? "window" : errorField;
      const root = formRootRef.current;
      if (normalizedField && root) {
        const container = root.querySelector<HTMLElement>(
          `[data-error-field="${normalizedField}"]`,
        );
        if (container) {
          container.scrollIntoView({ block: "start" });
          const focusable = container.querySelector<HTMLElement>(
            "input:not([disabled]), textarea:not([disabled]), select:not([disabled]), button:not([disabled])",
          );
          (focusable ?? container).focus();
          return;
        }
      }
      if (topErrorRef.current) {
        topErrorRef.current.scrollIntoView({ block: "start" });
        topErrorRef.current.focus();
      }
      return;
    }
    if (!stepChanged) return;
    const heading = stepHeadingRef.current;
    if (heading) {
      heading.focus();
      heading.scrollIntoView({ block: "start" });
    }
  }, [step, stepError, errorField, errorTick]);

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

  const allLinesPricable = useMemo(() => {
    if (lines.length === 0 || mixedCooked) return false;
    return lines.every((l) => {
      if (!l.productId || !l.sizeId || l.quantity < 1 || l.quantity > 100) {
        return false;
      }
      const prod = productMap.get(l.productId);
      if (!prod) return false;
      const size = prod.sizes.find((s) => s.id === l.sizeId);
      return Boolean(size?.isAvailable);
    });
  }, [lines, mixedCooked, productMap]);

  // Estimate body: ONLY lines, fulfilment, notes (never hostName/guests/type/addressId/day/window)
  const liveEstimateBody = useMemo<EstimateOccasionBody | null>(() => {
    if (!allLinesPricable) return null;
    const trimmedNotes = notes.trim();
    return {
      lines: lines.map(toLineInput),
      fulfilment,
      ...(trimmedNotes ? { notes: trimmedNotes } : {}),
    };
  }, [allLinesPricable, lines, fulfilment, notes]);

  const liveEstimateKey = useMemo(
    () => (liveEstimateBody ? JSON.stringify(liveEstimateBody) : null),
    [liveEstimateBody],
  );

  const [debouncedEstimate, setDebouncedEstimate] = useState<{
    key: string | null;
    body: EstimateOccasionBody | null;
  }>({ key: null, body: null });

  useEffect(() => {
    if (!liveEstimateKey || !liveEstimateBody) {
      setDebouncedEstimate({ key: null, body: null });
      return;
    }
    const timer = setTimeout(() => {
      setDebouncedEstimate({ key: liveEstimateKey, body: liveEstimateBody });
    }, 300);
    return () => clearTimeout(timer);
  }, [liveEstimateKey, liveEstimateBody]);

  const estimateQuery = useQuery<OccasionEstimate>({
    queryKey: ["customer", "occasions", "estimate", debouncedEstimate.key],
    enabled: Boolean(debouncedEstimate.body),
    retry: false,
    refetchOnWindowFocus: false,
    queryFn: ({ signal }) =>
      request("/v1/customer/occasions/estimate", "post", {
        body: debouncedEstimate.body!,
        signal,
      }),
  });

  const isEstimateStale =
    Boolean(liveEstimateKey) &&
    (liveEstimateKey !== debouncedEstimate.key || estimateQuery.isFetching);
  const estimate = isEstimateStale ? null : (estimateQuery.data ?? null);

  function updateLine(index: number, patch: Partial<FormLineDraft>) {
    setErrorLineIndex(null);
    setErrorField(null);
    setStepError("");
    setLines((prev) =>
      prev.map((line, i) => (i === index ? { ...line, ...patch } : line)),
    );
  }

  function reportFormError(
    message: string,
    field?: string | null,
    lineIndex?: number | null,
  ) {
    setStepError(message);
    setErrorField(field ?? null);
    setErrorLineIndex(lineIndex ?? null);
    setErrorTick((n) => n + 1);
  }

  function validateStep(targetStep: FormStepIndex): {
    message: string;
    field?: string;
    lineIndex?: number;
  } | null {
    if (targetStep === 0) {
      const loadedTypes = typesQuery.data?.items ?? [];
      const typeValid = Boolean(
        typeId && loadedTypes.some((item) => item.id === typeId),
      );
      if (!typeValid) return { message: f.validation.typeRequired, field: "typeId" };
      const trimmed = hostName.trim();
      if (trimmed.length < 2 || trimmed.length > 80) {
        return { message: f.validation.hostNameLength, field: "hostName" };
      }
      if (guestCountRaw.trim()) {
        const g = Number(guestCountRaw);
        if (!Number.isInteger(g) || g < 1 || g > 5000) {
          return { message: f.validation.guestCountRange, field: "guestCount" };
        }
      }
    } else if (targetStep === 1) {
      if (lines.length === 0) return { message: f.validation.linesRequired };
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        if (!line.productId) {
          return { message: f.validation.lineProductRequired, lineIndex: i };
        }
        const prod = productMap.get(line.productId);
        const chosenSize = prod?.sizes.find((s) => s.id === line.sizeId);
        if (!line.sizeId || !chosenSize?.isAvailable) {
          return { message: f.validation.lineSizeRequired, lineIndex: i };
        }
        if (line.quantity < 1 || line.quantity > 100) {
          return { message: f.validation.lineQtyRange, lineIndex: i };
        }
      }
      if (mixedCooked) return { message: f.validation.cookingMixed };
    } else if (targetStep === 2) {
      if (fulfilment === "delivery") {
        if (!addressId) {
          return { message: f.validation.addressRequired, field: "addressId" };
        }
        if (availability && !availability.covered) {
          return { message: f.validation.addressNotCovered, field: "addressId" };
        }
      }
      if (!eventDate) {
        return { message: f.validation.dayRequired, field: "eventDate" };
      }
      if (!selectedWindow) {
        return { message: f.validation.windowRequired, field: "window" };
      }
      if (locationNote.trim().length > 300) {
        return { message: f.validation.locationNoteLength, field: "locationNote" };
      }
    } else if (targetStep === 3) {
      if (notes.trim().length > 500) {
        return { message: f.validation.notesLength, field: "notes" };
      }
    }
    return null;
  }

  function handleNext() {
    const err = validateStep(step);
    if (err) {
      reportFormError(err.message, err.field, err.lineIndex);
      return;
    }
    setStepError("");
    setErrorField(null);
    setErrorLineIndex(null);
    setStep((prev) => (prev < 3 ? ((prev + 1) as FormStepIndex) : prev));
  }

  function handleBack() {
    setStepError("");
    setErrorField(null);
    setErrorLineIndex(null);
    setStep((prev) => (prev > 0 ? ((prev - 1) as FormStepIndex) : prev));
  }

  function handleAddressSaved(saved: Address) {
    setAddressId(saved.id);
    setDayClearedNotice(false);
    setStepError("");
    setErrorField(null);
    void queryClient.invalidateQueries({ queryKey: ["addresses"] });
  }

  async function handleSubmit() {
    if (submitting) return;
    for (const s of [0, 1, 2, 3] as const) {
      const err = validateStep(s);
      if (err) {
        setStep(s);
        reportFormError(err.message, err.field, err.lineIndex);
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
    setErrorField(null);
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
      if (
        err instanceof BffError &&
        (err.code === "DAY_FULL" || err.code === "DAY_NOT_AVAILABLE")
      ) {
        setEventDate("");
        void availabilityQuery.refetch();
      }
      setStep(mapped.step);
      setSubmitting(false);
      reportFormError(
        occasionErrorMessage(lang, err, "form"),
        mapped.field,
        mapped.lineIndex,
      );
    }
  }

  const selectedType = typesQuery.data?.items.find((x) => x.id === typeId);
  const selectedAddress = addresses.find((a) => a.id === addressId);

  // Single source of truth for whether each field's group is actually rendered
  const showTypeGroup =
    !typesQuery.isPending &&
    !(typesQuery.isError && !typesQuery.data) &&
    Boolean(typesQuery.data?.items.length);
  const showAddressGroup =
    fulfilment === "delivery" &&
    !addressesQuery.isPending &&
    !(addressesQuery.isError && !addressesQuery.data) &&
    addresses.length > 0;
  const showAvailabilityContent =
    !availabilityQuery.isLoading &&
    !(availabilityQuery.isError && !availability) &&
    Boolean(availability?.covered);
  const showDaysGroup =
    showAvailabilityContent && Boolean(availability?.days.length);
  const showWindowsGroup =
    showAvailabilityContent && Boolean(availability?.arrivalWindows.length);

  const normalizedErrorField = errorField?.startsWith("window.")
    ? "window"
    : errorField;

  const fieldErrorVisible = Boolean(
    normalizedErrorField &&
      ((step === 0 &&
        ((normalizedErrorField === "typeId" && showTypeGroup) ||
          normalizedErrorField === "hostName" ||
          normalizedErrorField === "guestCount")) ||
        (step === 2 &&
          (normalizedErrorField === "fulfilment" ||
            (normalizedErrorField === "addressId" && showAddressGroup) ||
            (normalizedErrorField === "eventDate" && showDaysGroup) ||
            (normalizedErrorField === "window" && showWindowsGroup) ||
            normalizedErrorField === "locationNote")) ||
        (step === 3 && normalizedErrorField === "notes")),
  );

  return (
    <div ref={formRootRef} className="grid gap-s24">
      <div className="flex flex-wrap items-center justify-between gap-s12">
        <h1 className="display text-web-3xl text-ink">{f.title}</h1>
        <Link href={url(lang, "occasions/")} className={BUTTON_QUIET}>
          {f.backToHub}
        </Link>
      </div>

      <nav
        aria-label={f.stepsNavLabel}
        className="grid grid-cols-2 gap-s8 sm:grid-cols-4"
      >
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

      {stepError && !fieldErrorVisible && (
        <div
          ref={topErrorRef}
          tabIndex={-1}
          role="alert"
          className="scroll-mt-s160 rounded-control border border-danger bg-danger/5 p-s12 text-web-sm text-danger outline-none"
        >
          {stepError}
        </div>
      )}

      <div className="grid gap-s24 lg:grid-cols-12 lg:items-start">
        <div className="grid gap-s20 lg:col-span-8">
          {step === 0 && (
            <Card>
              <div className="grid gap-s20">
                <h2
                  ref={stepHeadingRef}
                  tabIndex={-1}
                  className="scroll-mt-s160 display text-web-2xl text-ink outline-none"
                >
                  {f.step1.title}
                </h2>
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
                  <div data-error-field="typeId" tabIndex={-1} className="scroll-mt-s160 outline-none">
                  <RadioGroup
                    label={f.step1.typeLabel}
                    error={errorField === "typeId" ? stepError : undefined}
                  >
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
                            setErrorField(null);
                          }}
                          label={text(item.name, lang)}
                          detail={
                            item.description
                              ? text(item.description, lang)
                              : undefined
                          }
                        />
                      ))}
                    </div>
                  </RadioGroup>
                  </div>
                )}

                <div data-error-field="hostName" tabIndex={-1} className="scroll-mt-s160 outline-none">
                <TextField
                  label={f.step1.hostNameLabel}
                  placeholder={f.step1.hostNamePlaceholder}
                  hint={f.step1.hostNameHint}
                  error={errorField === "hostName" ? stepError : undefined}
                  value={hostName}
                  maxLength={80}
                  onChange={(e) => {
                    setHostName(e.target.value);
                    setStepError("");
                    setErrorField(null);
                  }}
                />
                </div>

                <div data-error-field="guestCount" tabIndex={-1} className="scroll-mt-s160 outline-none">
                <TextField
                  label={f.step1.guestCountLabel}
                  placeholder={f.step1.guestCountPlaceholder}
                  hint={f.step1.guestCountHint}
                  error={errorField === "guestCount" ? stepError : undefined}
                  type="number"
                  min={1}
                  max={5000}
                  value={guestCountRaw}
                  onChange={(e) => {
                    setGuestCountRaw(e.target.value);
                    setStepError("");
                    setErrorField(null);
                  }}
                />
                </div>
              </div>
            </Card>
          )}

          {step === 1 && (
            <Card>
              <div className="grid gap-s20">
                <h2
                  ref={stepHeadingRef}
                  tabIndex={-1}
                  className="scroll-mt-s160 display text-web-2xl text-ink outline-none"
                >
                  {f.step2.title}
                </h2>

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
                      const availableSizes = (product?.sizes ?? []).filter(
                        (s) => s.isAvailable,
                      );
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
                                  setLines((prev) =>
                                    prev.filter((_, i) => i !== idx),
                                  )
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
                                updateLine(idx, {
                                  productId: e.target.value,
                                  sizeId: pickAvailableSizeId(nextProd),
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

                            {availableSizes.length === 0 ? (
                              <p
                                role="alert"
                                className="self-end text-web-sm text-danger"
                              >
                                {f.step2.noAvailableSize}
                              </p>
                            ) : (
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
                            )}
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
                                      {packagingLabel(lang, pk.packaging)}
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
                                  const checked = line.exclusionItemIds.includes(
                                    ex.id,
                                  );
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
                                        updateLine(idx, {
                                          exclusionItemIds: next,
                                        });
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
                <h2
                  ref={stepHeadingRef}
                  tabIndex={-1}
                  className="scroll-mt-s160 display text-web-2xl text-ink outline-none"
                >
                  {f.step3.title}
                </h2>

                <div data-error-field="fulfilment" tabIndex={-1} className="scroll-mt-s160 outline-none">
                <RadioGroup
                  label={f.step3.fulfilmentLabel}
                  error={errorField === "fulfilment" ? stepError : undefined}
                >
                  <div className="grid gap-s8 sm:grid-cols-2">
                    <RadioCard
                      name="occasion-fulfilment"
                      value="delivery"
                      checked={fulfilment === "delivery"}
                      onChange={() => {
                        setFulfilment("delivery");
                        setDayClearedNotice(false);
                        setStepError("");
                        setErrorField(null);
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
                        setErrorField(null);
                      }}
                      label={f.step3.pickup}
                      detail={
                        anyCooked ? f.step3.pickupDisabledByCook : undefined
                      }
                    />
                  </div>
                </RadioGroup>
                </div>

                {fulfilment === "delivery" && (
                  <div className="grid gap-s12">
                    <div className="flex flex-wrap items-center justify-between gap-s8">
                      <span className="font-medium text-ink">
                        {f.step3.addressLabel}
                      </span>
                      <Button
                        className={BUTTON_QUIET}
                        onClick={() => setAddingAddress(true)}
                      >
                        {f.step3.addAddress}
                      </Button>
                    </div>
                    {addressesQuery.isPending ? (
                      <Skeleton />
                    ) : addressesQuery.isError && !addressesQuery.data ? (
                      <ErrorState
                        icon={<WarningCircleIcon size={32} />}
                        title={t.errors.title}
                        description={loadErrorText(t.errors, addressesQuery.error)}
                        action={
                          <Button
                            className={BUTTON_QUIET}
                            onClick={() => void addressesQuery.refetch()}
                          >
                            {t.errors.retry}
                          </Button>
                        }
                      />
                    ) : addresses.length === 0 ? (
                      <EmptyState
                        icon={<WarningCircleIcon size={32} />}
                        title={f.step3.noAddresses}
                        description={f.step3.noAddresses}
                        action={
                          <Button
                            className={BUTTON_QUIET}
                            onClick={() => setAddingAddress(true)}
                          >
                            {f.step3.addAddress}
                          </Button>
                        }
                      />
                    ) : (
                      <div data-error-field="addressId" tabIndex={-1} className="scroll-mt-s160 outline-none">
                      <RadioGroup
                        label={f.step3.addressLabel}
                        labelHidden
                        hiddenReason="Section label shown above"
                        error={
                          errorField === "addressId" ? stepError : undefined
                        }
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
                                setErrorField(null);
                              }}
                              label={addr.label}
                              detail={addressLine(addr, lang)}
                            />
                          ))}
                        </div>
                      </RadioGroup>
                      </div>
                    )}
                  </div>
                )}

                {fulfilment === "pickup" && availability?.pickupPoint && (
                  <div className="rounded-control border border-border bg-surface p-s12 text-web-sm">
                    <p className="font-semibold text-ink">
                      {f.step3.pickupPointTitle}
                    </p>
                    <p className="mt-s4 text-ink">
                      {text(availability.pickupPoint.name, lang)}
                    </p>
                    <p className="text-ink-2">
                      {text(availability.pickupPoint.address, lang)}
                    </p>
                  </div>
                )}

                {availabilityQuery.isLoading ? (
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
                      <Button
                        className={BUTTON_QUIET}
                        onClick={() => setAddingAddress(true)}
                      >
                        {f.step3.addAddress}
                      </Button>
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
                      <div data-error-field="eventDate" tabIndex={-1} className="scroll-mt-s160 outline-none">
                      <RadioGroup
                        label={f.step3.dayLabel}
                        error={
                          errorField === "eventDate" ? stepError : undefined
                        }
                      >
                        <div className="grid gap-s8 sm:grid-cols-2">
                          {availability.days.map((day) => {
                            const selectable = isDaySelectable(
                              day,
                              neededCarcasses,
                            );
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
                                  setErrorField(null);
                                }}
                                label={formatDay(lang, day.date)}
                                detail={detail}
                              />
                            );
                          })}
                        </div>
                      </RadioGroup>
                      </div>
                    )}

                    {availability.arrivalWindows.length > 0 && (
                      <div data-error-field="window" tabIndex={-1} className="scroll-mt-s160 outline-none">
                      <RadioGroup
                        label={f.step3.windowLabel}
                        error={
                          errorField === "window" ||
                          errorField?.startsWith("window.")
                            ? stepError
                            : undefined
                        }
                      >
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
                                  setErrorField(null);
                                }}
                                label={formatWindow(lang, w)}
                              />
                            );
                          })}
                        </div>
                      </RadioGroup>
                      </div>
                    )}
                  </div>
                ) : null}

                <div data-error-field="locationNote" tabIndex={-1} className="scroll-mt-s160 outline-none">
                <TextField
                  label={f.step3.locationNoteLabel}
                  placeholder={f.step3.locationNotePlaceholder}
                  error={errorField === "locationNote" ? stepError : undefined}
                  value={locationNote}
                  maxLength={300}
                  onChange={(e) => {
                    setLocationNote(e.target.value);
                    setErrorField(null);
                  }}
                />
                </div>
              </div>
            </Card>
          )}

          {step === 3 && (
            <Card>
              <div className="grid gap-s20">
                <h2
                  ref={stepHeadingRef}
                  tabIndex={-1}
                  className="scroll-mt-s160 display text-web-2xl text-ink outline-none"
                >
                  {f.step4.title}
                </h2>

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
                    {selectedType ? text(selectedType.name, lang) : ""} ·{" "}
                    {hostName.trim()}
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
                    {fulfilment === "delivery"
                      ? f.step3.delivery
                      : f.step3.pickup}
                    {fulfilment === "delivery" && selectedAddress
                      ? ` · ${addressLine(selectedAddress, lang)}`
                      : ""}
                  </p>
                  {eventDate && (
                    <p>
                      {formatDay(lang, eventDate)}
                      {selectedWindow
                        ? ` · ${formatWindow(lang, selectedWindow)}`
                        : ""}
                    </p>
                  )}
                  {locationNote.trim() && (
                    <p className="text-ink-2">{locationNote.trim()}</p>
                  )}
                </div>

                <div className="grid gap-s8 border-b border-border pb-s16 text-web-sm">
                  <h3 className="display text-web-lg text-ink">
                    {f.step4.linesSummary} (
                    {formatCarcassesCount(lang, neededCarcasses)})
                  </h3>
                  {estimate?.lines.map((el, i) => (
                    <div
                      key={`${el.productId}-${i}`}
                      className="flex flex-wrap items-center justify-between gap-s8"
                    >
                      <span>
                        {el.quantity} × {text(el.name, lang)} (
                        {text(el.size.tag, lang)})
                        {el.cookDish ? ` · ${text(el.cookDish.name, lang)}` : ""}
                      </span>
                      <PriceTag lang={lang} halalas={el.totalHalalas} />
                    </div>
                  ))}
                </div>

                <div data-error-field="notes" tabIndex={-1} className="scroll-mt-s160 outline-none">
                <Textarea
                  label={f.step4.notesLabel}
                  placeholder={f.step4.notesPlaceholder}
                  hint={f.step4.notesHint}
                  error={errorField === "notes" ? stepError : undefined}
                  value={notes}
                  maxLength={500}
                  rows={3}
                  onChange={(e) => {
                    setNotes(e.target.value);
                    setErrorField(null);
                  }}
                />
                </div>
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
                <h2 className="display text-web-xl text-ink">
                  {f.estimate.title}
                </h2>
                {estimate?.needsQuote && (
                  <Badge tone="warning">{t.statuses.needs_quote}</Badge>
                )}
              </div>

              {isEstimateStale ? (
                <div className="grid gap-s8" aria-busy="true">
                  <p className="text-web-sm text-ink-2">{f.estimate.loading}</p>
                  <Skeleton />
                </div>
              ) : estimateQuery.isError && !estimate ? (
                <p role="alert" className="text-web-sm text-danger">
                  {occasionErrorMessage(lang, estimateQuery.error, "form")}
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
                    {estimate.depositPct < 100 &&
                      estimate.balanceHalalas > 0 && (
                        <div className="flex items-center justify-between gap-s8 text-ink-2">
                          <span>{f.estimate.balance}</span>
                          <PriceTag
                            lang={lang}
                            halalas={estimate.balanceHalalas}
                          />
                        </div>
                      )}
                  </div>
                </div>
              )}
            </div>
          </Card>
        </aside>
      </div>

      {addingAddress && (
        <Sheet
          label={f.step3.addAddress}
          close={ct.cancel}
          onDismiss={() => setAddingAddress(false)}
        >
          <AddressForm
            address={null}
            t={ct}
            inSheet
            close={(saved) => {
              setAddingAddress(false);
              if (saved) handleAddressSaved(saved);
            }}
          />
        </Sheet>
      )}
    </div>
  );
}
