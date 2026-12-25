'use client';
import {
  Badge,
  Button,
  Dialog,
  Link,
  PriceTag,
  QuantityStepper,
  RadioCard,
  RadioGroup,
  RequiredMark,
  Switch,
  Textarea,
} from '@jazlah/ui';
import { formatNumber, sar, weight } from '@jazlah/ui/format';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from '@/components/toast';
import { url, type Locale } from '@/site';
import { products } from '@/content/products';
import { cartCopy } from '@/content/cart';
import { cookingCopy } from '@/content/cooking';
import { adhaCopy } from '@/content/adha';
import { AdhaProductPicker } from '@/features/adha/AdhaProductPicker';
import { NotFoundError, catalog, text, type Product } from '@/catalog';
import { categoryPath, storePath } from '@/links';
import {
  initialSelection,
  isCompatible,
  MAX_QUANTITY,
  PriceError,
  priceLine,
  toggleExclusion,
  withCook,
  withCut,
  withPackaging,
  withQuantity,
  withSize,
  type ProductSelection,
} from '@/features/catalog/pricing';
import { CartError } from '@/features/cart/guestCart';
import { formatDay, formatWindow } from '@/features/checkout/helpers';
import { useClientSettings } from '@/features/settings/useFeatures';
import { useCart } from '@/features/cart/useCart';
import { CalendarCheckIcon, ProhibitIcon, StorefrontIcon, TruckIcon, WarningCircleIcon } from '@jazlah/icons';
import { ReviewsSection } from '@/features/reviews/ReviewsSection';
import { Rating } from '@/features/reviews/Rating';
import { landing } from '@/content/landing';
import { Forward } from '@/components/SectionHeader';
import { ProductGallery } from './ProductGallery';
import { ProductImage } from './ProductImage';
import { useVendors } from './usePublicList';
import { BUTTON, BUTTON_QUIET, StatePanel } from './StatePanel';

export function ProductView({
  lang,
  productId,
  initialProduct,
}: {
  lang: Locale;
  productId?: string;
  initialProduct?: Product | null;
}) {
  const t = products[lang];
  const ct = cartCopy[lang];
  const kt = cookingCopy[lang];
  const at = adhaCopy[lang];
  const { addItem } = useCart();
  const stores = useVendors().items;
  const settings = useClientSettings().data;
  const [asked, setAsked] = useState(false);

  const [product, setProduct] = useState<Product | 'loading' | 'gone' | 'error'>(
    initialProduct ?? 'loading',
  );
  const [selection, setSelection] = useState<ProductSelection | null>(() =>
    initialProduct ? initialSelection(initialProduct) : null,
  );
  const [notes, setNotes] = useState('');
  const [adding, setAdding] = useState(false);
  const [replacePrompt, setReplacePrompt] = useState<
    null | 'vendor' | 'cooking' | 'adha'
  >(null);
  const [adhaBlockedReason, setAdhaBlockedReason] = useState<string | null>(null);
  const [addError, setAddError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const id = productId ?? new URLSearchParams(window.location.search).get('id');
    if (!id) return setProduct('gone');
    setProduct('loading');
    try {
      const p = await catalog<Product>(`/products/${encodeURIComponent(id)}/`);
      setProduct(p);
      setSelection(initialSelection(p));
      setNotes('');
      setAddError(null);
    } catch (e) {
      setProduct(e instanceof NotFoundError ? 'gone' : 'error');
    }
  }, [productId]);

  useEffect(() => {
    if (initialProduct) return;
    void load();
  }, [initialProduct, load]);

  const name = typeof product === 'object' ? text(product.name, lang) : '';
  useEffect(() => {
    if (name) document.title = `${name} | ${lang === 'ar' ? 'جزلة' : 'Jazla'}`;
  }, [name, lang]);

  const priced = useMemo(() => {
    if (typeof product !== 'object' || !selection) return null;
    return priceLine(product, selection);
  }, [product, selection]);

  const allLink = (
    <Link href={url(lang, 'products/')} className={BUTTON_QUIET}>
      {t.gone.back}
    </Link>
  );

  if (product === 'gone') {
    return (
      <div className="wrap py-s40">
        <StatePanel page title={t.gone.title} body={t.gone.body}>
          {allLink}
        </StatePanel>
      </div>
    );
  }
  if (product === 'error') {
    return (
      <div className="wrap py-s40">
        <StatePanel page alert title={t.itemError.title} body={t.error.body}>
          <Button type="button" className={BUTTON} onClick={() => void load()}>
            {t.error.retry}
          </Button>
        </StatePanel>
      </div>
    );
  }
  if (product === 'loading' || !selection || !priced) {
    return (
      <div className="wrap grid gap-s28 py-s40 motion-safe:animate-pulse md:gap-s40 product-columns md:py-s64 lg:gap-s64" aria-busy="true">
        <p className="sr-only" role="status">
          {t.loading}
        </p>
        <div className="overflow-hidden rounded-image aspect-square w-full bg-surface-muted" />
        <div aria-hidden="true">
          <div className="h-s16 w-1/4 rounded-control bg-surface-muted" />
          <div className="mt-s20 h-s40 w-3/4 rounded-control bg-surface-muted" />
          <div className="mt-s32 h-s160 rounded-control bg-surface-muted" />
        </div>
      </div>
    );
  }

  const description = text(product.description, lang);
  const vendor = text(product.vendor?.name, lang);
  const logo = stores?.find((v) => v.id === product.vendor?.id)?.logoUrl;
  const available = product.isAvailable;
  const missingSize = !selection.sizeId;
  const missingCut = priced.onlyMissingChoice || (product.cuttings.length > 0 && !selection.cutId);
  const canAdd = available && priced.ok && !adhaBlockedReason;

  const missingReason = !available
    ? t.unavailable
    : missingSize
      ? t.chooseSize
      : missingCut
        ? t.chooseCut
        : adhaBlockedReason
          ? adhaBlockedReason
          : null;

  // Never show 0: show configured total when valid (or only cut missing with a size chosen),
  // otherwise show "from X" using minPriceHalalas.
  const showFromPrice = !priced.ok && (!priced.onlyMissingChoice || priced.lineTotal <= 0);
  const displayPriceHalalas = showFromPrice
    ? product.minPriceHalalas
    : priced.lineTotal;

  const selectedCut = product.cuttings.find((c) => c.cuttingStyleId === selection.cutId);
  const extraLabel = (halalas: number) => (halalas > 0 ? `+ ${sar(halalas, lang)}` : t.free);

  const submitAdd = async (replaceCart = false) => {
    if (!canAdd || !selection.sizeId) {
      // Take the customer to the choice that is still open, instead of a button that does nothing.
      const open = document.querySelector<HTMLInputElement>(`input[name="product-${missingSize ? 'size' : 'cut'}"]:not(:disabled)`);
      setAsked(true);
      open?.focus({ preventScroll: true });
      document.getElementById(missingSize ? 'size-heading' : 'cut-heading')?.scrollIntoView({
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      });
      return;
    }
    setAdding(true);
    setAddError(null);
    try {
      const res = await addItem({
        product,
        unitPriceSnapshot: priced.unitPrice,
        replaceCart,
        input: {
          productId: product.id,
          sizeId: selection.sizeId,
          cuttingStyleId: selection.cutId,
          packaging: selection.packaging,
          exclusionItemIds: selection.exclusionIds,
          cookDishId: selection.cookDishId ?? null,
          notes: notes.trim(),
          quantity: selection.quantity,
        },
      });
      if (res.ok) {
        setReplacePrompt(null);
        toast({ text: t.added, link: { label: t.viewCart, href: url(lang, 'cart/') } });
      } else if (res.code === CartError.vendorMismatch) {
        setReplacePrompt('vendor');
      } else if (res.code === CartError.cookingIsolated) {
        setReplacePrompt('cooking');
      } else if (res.code === CartError.adhaIsolated) {
        setReplacePrompt('adha');
      } else {
        setAddError(t.error.body);
      }
    } finally {
      setAdding(false);
    }
  };

  return (
    <>
      <div className="wrap pb-s160 pt-s20 md:pb-s64 md:pt-s32">
        <nav aria-label={t.title} className="text-caption-web text-ink-2">
          <Link href={url(lang, 'products/')} className="inline-flex items-center hover:text-primary hover:underline">
            {t.title}
          </Link>
          <span aria-hidden="true" className="mx-s8">/</span>
          <Link href={url(lang, categoryPath(product.category))} className="inline-flex items-center hover:text-primary hover:underline">
            {text(product.category.name, lang)}
          </Link>
        </nav>

        {!available && (
          <div role="status" className="mt-s20 flex items-center gap-s12 rounded-card border border-border bg-surface-muted p-s16 text-ink">
            <WarningCircleIcon aria-hidden className="shrink-0 text-danger" />
            <p className="font-medium">{t.unavailableNotice}</p>
          </div>
        )}

        <div className="mt-s16 grid items-start gap-s28 md:mt-s24 md:gap-s40 product-columns lg:gap-s64">
          <ProductGallery key={product.id} lang={lang} name={name} images={product.images} available={available} />

          <div className="space-y-s24">
            <div>
              <h1 className="display text-web-4xl text-ink md:text-web-5xl">{name}</h1>
              <div className="mt-s12 flex flex-wrap items-center gap-s12 text-ink-2">
                <Rating lang={lang} avg={product.ratingAvg} count={product.ratingCount} />
                {!available && <Badge>{t.unavailable}</Badge>}
              </div>
              {description && <p className="mt-s16 max-w-s62ch whitespace-pre-line text-web-lg text-ink-2">{description}</p>}
              {product.orderType === 'cooked' && (product.servesPeople != null || product.cookReadyDate != null) && (
                <div className="mt-s12 flex flex-wrap gap-x-s16 gap-y-s6 text-web-sm text-ink-2">
                  {product.servesPeople != null && (
                    <span className="font-medium text-ink">{kt.serves(product.servesPeople)}</span>
                  )}
                  {product.cookReadyDate != null && (
                    <span>{kt.earliestDelivery(formatDay(lang, product.cookReadyDate))}</span>
                  )}
                </div>
              )}
              {t.fulfilment[product.fulfilment] && (
                <p className="mt-s12 inline-flex items-center gap-s8 text-caption-web text-ink-2">
                  <TruckIcon aria-hidden size={22} className="shrink-0" />
                  <span>{t.fulfilment[product.fulfilment]}</span>
                </p>
              )}
              {settings?.deliveryWindow && settings.bookingHorizonDays > 0 && (
                <div className="mt-s16 flex items-start gap-s12 rounded-card border border-border p-s12">
                  <CalendarCheckIcon aria-hidden size={24} className="shrink-0 text-primary" />
                  <div>
                    <p className="font-bold text-ink">{product.fulfilment === 'pickup' ? t.arrives.pickup : t.arrives.title}</p>
                    <p className="text-web-sm text-ink-2">{t.arrives.body(formatNumber(settings.bookingHorizonDays))}</p>
                    {product.fulfilment !== 'pickup' && (
                      <p className="text-web-sm text-ink-2">{t.arrives.window(formatWindow(lang, settings.deliveryWindow))}</p>
                    )}
                  </div>
                </div>
              )}
              {vendor && (
                <Link href={url(lang, storePath(product.vendor))} className="seller group mt-s20">
                  <span className="grid size-s56 shrink-0 place-items-center overflow-hidden rounded-control bg-primary-deep text-gold-bright">
                    {logo ? <ProductImage src={logo} alt="" category /> : <StorefrontIcon aria-hidden size={24} />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-web-sm text-ink-2">{t.seller}</span>
                    <bdi className="block truncate font-bold text-ink">{vendor}</bdi>
                  </span>
                  <span className="inline-flex shrink-0 items-center gap-s8 font-semibold text-primary">
                    <span className="max-sm:sr-only">{landing[lang].storyStore}</span>
                    <span className="step-arrow">
                      <Forward />
                    </span>
                  </span>
                </Link>
              )}
            </div>

            {/* 1. Size / Weight band */}
            {product.sizes.length > 0 && (
              <section aria-labelledby="size-heading" className="space-y-s12 border-t border-border pt-s24">
                <h2 id="size-heading" className="display text-web-xl text-ink">
                  {t.sizes}
                  <RequiredMark text={t.required} />
                </h2>
                <RadioGroup
                  label={t.sizes}
                  labelHidden
                  hiddenReason="Visible section heading above"
                  disabled={!available}
                >
                  <div className="option-grid">
                    {product.sizes.map((s) => {
                      const title = text(s.tag, lang) || name;
                      const weightHint = s.approxWeightGrams
                        ? `${weight(s.approxWeightGrams, t)} ${t.approx}`
                        : undefined;
                      return (
                        <RadioCard
                          tile
                          key={s.id}
                          name="product-size"
                          value={s.id}
                          checked={selection.sizeId === s.id}
                          disabled={!available || !s.isAvailable}
                          label={title}
                          detail={weightHint}
                          trailing={
                            <span className="flex flex-wrap items-center gap-s8">
                              {!s.isAvailable && <Badge>{t.unavailable}</Badge>}
                              <PriceTag halalas={s.priceHalalas} lang={lang} />
                            </span>
                          }
                          onChange={() => setSelection(withSize(selection, s.id))}
                        />
                      );
                    })}
                  </div>
                </RadioGroup>
              </section>
            )}

            {/* 2. Cutting style */}
            {product.cuttings.length > 0 && (
              <section aria-labelledby="cut-heading" className="space-y-s12">
                <h2 id="cut-heading" className="display text-web-xl text-ink">
                  {t.cuttings}
                  <RequiredMark text={t.required} />
                </h2>
                <RadioGroup
                  label={t.cuttings}
                  labelHidden
                  hiddenReason="Visible section heading above"
                  disabled={!available}
                  hint={missingCut && available && !asked ? t.chooseCut : undefined}
                  error={missingCut && asked ? t.chooseCut : undefined}
                >
                  <div className="option-grid">
                    {product.cuttings.map((c) => {
                      const cName = text(c.name, lang);
                      return (
                        <RadioCard
                          tile
                          key={c.cuttingStyleId}
                          name="product-cut"
                          value={c.cuttingStyleId}
                          checked={selection.cutId === c.cuttingStyleId}
                          disabled={!available}
                          label={cName}
                          trailing={extraLabel(c.extraPriceHalalas)}
                          onChange={() => setSelection(withCut(product, selection, c.cuttingStyleId))}
                        />
                      );
                    })}
                  </div>
                </RadioGroup>
              </section>
            )}

            {/* 3. Packaging (with conflict handling) */}
            {product.packagings.length > 0 && (
              <section aria-labelledby="packaging-heading" className="space-y-s12">
                <h2 id="packaging-heading" className="display text-web-xl text-ink">
                  {t.packagings} <span className="font-body text-web-sm font-normal text-ink-2">({t.packagingHint})</span>
                </h2>
                <RadioGroup
                  label={t.packagings}
                  labelHidden
                  hiddenReason="Visible section heading above"
                  disabled={!available}
                >
                  <div className="option-grid">
                    {product.packagings.map((p) => {
                      const pName = t.packaging[p.packaging] ?? p.packaging;
                      const compat = isCompatible(product, selection.cutId, p.packaging);
                      const compatCuts = !compat
                        ? product.cuttings
                            .filter((c) => isCompatible(product, c.cuttingStyleId, p.packaging))
                            .map((c) => text(c.name, lang))
                            .join(' / ')
                        : '';
                      return (
                        <div key={p.packaging} className="space-y-s4">
                          <RadioCard
                          tile
                            name="product-packaging"
                            value={p.packaging}
                            checked={selection.packaging === p.packaging}
                            disabled={!available || !compat}
                            label={pName}
                            trailing={extraLabel(p.extraPriceHalalas)}
                            onChange={() => setSelection(withPackaging(product, selection, p.packaging))}
                          />
                          {!compat && selectedCut && (
                            <p className="flex items-center gap-s6 px-s8 text-web-xs text-ink-2">
                              <ProhibitIcon aria-hidden className="shrink-0 text-danger" />
                              <span>
                                {t.incompatible(text(selectedCut.name, lang))}
                                {compatCuts ? ` · ${t.incompatibleHelp(compatCuts)}` : ''}
                              </span>
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </RadioGroup>
              </section>
            )}

            {/* 4. Exclusions: explicit Included / Removed choices */}
            {product.exclusions.length > 0 && (
              <section aria-labelledby="exclusions-heading" className="space-y-s12">
                <h2 id="exclusions-heading" className="display text-web-xl text-ink">
                  {t.exclusions}
                </h2>
                <p className="text-caption-web text-ink-2">{t.exclusionsHint}</p>
                <div className="grid gap-s8 sm:grid-cols-2 sm:gap-s12">
                  {product.exclusions.map((ex) => {
                    const excluded = selection.exclusionIds.includes(ex.id);
                    const exName = text(ex.name, lang);
                    return (
                      <div key={ex.id} className="rounded-control border border-border bg-surface px-s12 sm:py-s4">
                        <Switch
                          checked={!excluded}
                          disabled={!available}
                          label={`${exName} — ${excluded ? t.removed : t.included}`}
                          onChange={() => setSelection(toggleExclusion(selection, ex.id))}
                        />
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* 5. Butcher notes */}
            <Textarea
              label={t.notes}
              placeholder={t.notesPlaceholder}
              hint={t.notesHint}
              value={notes}
              maxLength={200}
              disabled={!available}
              onChange={(e) => setNotes(e.target.value)}
            />

            {/* 4b. Cook it for me (optional, raw products with cookOptions) */}
            {(product.cookOptions ?? []).length > 0 && (
              <section aria-labelledby="cook-heading" className="space-y-s12 border-t border-border pt-s24">
                <div className="flex flex-wrap items-baseline justify-between gap-s8">
                  <h2 id="cook-heading" className="display text-web-xl text-ink">
                    {kt.cookForMe.heading}
                  </h2>
                  <span className="text-web-xs text-ink-2">{kt.cookForMe.optional}</span>
                </div>
                <p className="text-web-sm text-ink-2">{kt.cookForMe.hint}</p>
                <RadioGroup
                  label={kt.cookForMe.heading}
                  labelHidden
                  hiddenReason="Visible section heading above"
                  disabled={!available}
                >
                  <div className="option-grid">
                    <RadioCard
                      name="product-cook"
                      value=""
                      checked={!selection.cookDishId}
                      disabled={!available}
                      onChange={() => setSelection(withCook(selection, null))}
                      label={kt.cookForMe.none}
                      detail={kt.cookForMe.noneDetail}
                      trailing={t.free}
                    />
                    {(product.cookOptions ?? []).map((opt) => (
                      <RadioCard
                        key={opt.dishId}
                        name="product-cook"
                        value={opt.dishId}
                        checked={selection.cookDishId === opt.dishId}
                        disabled={!available}
                        onChange={() => setSelection(withCook(selection, opt.dishId))}
                        label={text(opt.name, lang)}
                        detail={kt.serves(opt.servesPeople)}
                        trailing={extraLabel(opt.extraPriceHalalas)}
                      />
                    ))}
                  </div>
                </RadioGroup>
                {selection.cookDishId && (
                  <p className="text-web-xs text-ink-2">{kt.cookForMe.deliveryOnlyNote}</p>
                )}
              </section>
            )}

            {/* 4c. Adha day & slot picker (Adha products) */}
            {product.orderType === 'adha' && (
              <AdhaProductPicker
                lang={lang}
                vendorId={product.vendor.id}
                productId={product.id}
                selectedCutId={selection.cutId}
                quantity={selection.quantity}
                hasCookOption={!!selection.cookDishId}
                onBlockedChange={setAdhaBlockedReason}
              />
            )}

            {/* 6. Price breakdown */}
            <section className="border-t border-border pt-s24">
              <h2 className="display text-web-xl text-ink">{t.breakdown}</h2>
              <dl className="mt-s12 space-y-s8 text-web-sm">
                {priced.breakdown.map((comp) => {
                  const rowLabel =
                    comp.kind === 'size'
                      ? t.basePrice
                      : comp.kind === 'cut'
                        ? t.cutExtra
                        : comp.kind === 'cook'
                          ? kt.lineLabel
                          : t.packagingExtra;
                  return (
                    <div key={`${comp.kind}-${comp.optionId}`} className="flex items-center justify-between gap-s12">
                      <dt className="text-ink-2">{rowLabel}</dt>
                      <dd className="font-medium text-ink">
                        {comp.halalas === 0 && comp.kind !== 'size' ? t.free : <PriceTag halalas={comp.halalas} lang={lang} />}
                      </dd>
                    </div>
                  );
                })}
                {selection.quantity > 1 && priced.breakdown.length > 0 && (
                  <div className="flex items-center justify-between gap-s12">
                    <dt className="text-ink-2">{t.quantity}</dt>
                    <dd className="font-medium text-ink">× {formatNumber(selection.quantity)}</dd>
                  </div>
                )}
              </dl>
              <p className="mt-s8 text-web-xs text-ink-2">{t.vatIncluded}</p>

            </section>

            {/* 7. The total and the way to buy: at the bottom of the screen while the choices scroll */}
            <div data-sticky-bar className="buy-bar">
              <div className="flex min-w-0 flex-wrap items-end justify-between gap-x-s12 md:block">
                <div>
                  <p className="text-web-xs text-ink-2">{showFromPrice ? t.from : t.total}</p>
                  <p className="display text-web-xl text-ink md:text-web-3xl" data-testid="product-display-price">
                    {displayPriceHalalas > 0 ? <PriceTag halalas={displayPriceHalalas} lang={lang} /> : t.unavailable}
                  </p>
                </div>
                {missingReason && (
                  <p role="status" className="text-web-xs text-ink-2 md:text-web-sm">
                    {missingReason}
                  </p>
                )}
                {addError && (
                  <p role="alert" className="text-web-sm text-danger">
                    {addError}
                  </p>
                )}
              </div>
              {available && (
                <div className="flex items-center justify-between gap-s8 md:gap-s16">
                  <QuantityStepper
                    labelHidden
                    hiddenReason="The stepper sits beside the total"
                    label={t.quantity}
                    value={selection.quantity}
                    min={1}
                    max={MAX_QUANTITY}
                    minus={t.decrease}
                    plus={t.increase}
                    onChange={(q) => setSelection(withQuantity(selection, q))}
                  />
                  <Button
                    type="button"
                    loading={adding}
                    disabled={!available || !!adhaBlockedReason}
                    onClick={() => void submitAdd(false)}
                    className={`${BUTTON} flex-1 whitespace-nowrap px-s20 py-s10 lg:px-s40 lg:text-web-lg`}
                  >
                    {t.addToCart}
                  </Button>
                </div>
              )}
            </div>

          </div>
        </div>

        <ReviewsSection lang={lang} target="product" targetId={product.id} className="mt-s48" />
      </div>

      {/* Different-store or cart-isolation replace confirmation dialog */}
      {replacePrompt && (
        <Dialog
          label={
            replacePrompt === 'vendor'
              ? ct.vendorSwitch.title
              : replacePrompt === 'adha'
                ? at.isolation.title
                : kt.isolation.title
          }
          close={
            replacePrompt === 'vendor'
              ? ct.vendorSwitch.cancel
              : replacePrompt === 'adha'
                ? at.isolation.cancel
                : kt.isolation.cancel
          }
          onDismiss={() => setReplacePrompt(null)}
          action={
            <Button type="button" loading={adding} onClick={() => void submitAdd(true)} className={BUTTON}>
              {replacePrompt === 'vendor'
                ? ct.vendorSwitch.confirm
                : replacePrompt === 'adha'
                  ? at.isolation.confirm
                  : kt.isolation.confirm}
            </Button>
          }
        >
          <p className="text-ink-2">
            {replacePrompt === 'vendor'
              ? ct.vendorSwitch.body
              : replacePrompt === 'adha'
                ? at.isolation.message
                : kt.isolation.message}
          </p>
        </Dialog>
      )}
    </>
  );
}
