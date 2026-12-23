'use client';
import {
  Badge,
  Button,
  Card,
  Dialog,
  Link,
  PriceTag,
  QuantityStepper,
  RadioCard,
  RadioGroup,
  RequiredMark,
  StarRating,
  StickyActionBar,
  Switch,
  Textarea,
} from '@jazlah/ui';
import { formatNumber, sar, weight } from '@jazlah/ui/format';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from '@/components/toast';
import { url, type Locale } from '@/site';
import { products } from '@/content/products';
import { cartCopy } from '@/content/cart';
import { NotFoundError, catalog, text, type Product } from '@/catalog';
import {
  initialSelection,
  isCompatible,
  MAX_QUANTITY,
  PriceError,
  priceLine,
  toggleExclusion,
  withCut,
  withPackaging,
  withQuantity,
  withSize,
  type ProductSelection,
} from '@/features/catalog/pricing';
import { CartError } from '@/features/cart/guestCart';
import { useCart } from '@/features/cart/useCart';
import { ProhibitIcon, StorefrontIcon, TruckIcon, WarningCircleIcon } from '@jazlah/icons';
import { ReviewsSection } from '@/features/reviews/ReviewsSection';
import { storesCopy } from '@/content/stores';
import { ProductImage } from './ProductImage';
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
  const { addItem } = useCart();

  const [product, setProduct] = useState<Product | 'loading' | 'gone' | 'error'>(
    initialProduct ?? 'loading',
  );
  const [shown, setShown] = useState(0);
  const [selection, setSelection] = useState<ProductSelection | null>(() =>
    initialProduct ? initialSelection(initialProduct) : null,
  );
  const [notes, setNotes] = useState('');
  const [adding, setAdding] = useState(false);
  const [replacePrompt, setReplacePrompt] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const id = productId ?? new URLSearchParams(window.location.search).get('id');
    if (!id) return setProduct('gone');
    setProduct('loading');
    try {
      const p = await catalog<Product>(`/products/${encodeURIComponent(id)}/`);
      setProduct(p);
      setSelection(initialSelection(p));
      setShown(0);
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
      <div className="wrap grid gap-s28 py-s40 motion-safe:animate-pulse md:grid-cols-detail md:gap-s40 md:py-s64 lg:gap-s64" aria-busy="true">
        <p className="sr-only" role="status">
          {t.loading}
        </p>
        <div className="overflow-hidden rounded-image aspect-landscape w-full bg-surface-muted" />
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
  const image = product.images[Math.min(shown, Math.max(0, product.images.length - 1))]?.url ?? null;
  const available = product.isAvailable;
  const missingSize = !selection.sizeId;
  const missingCut = priced.onlyMissingChoice || (product.cuttings.length > 0 && !selection.cutId);
  const canAdd = available && priced.ok;

  const missingReason = !available
    ? t.unavailable
    : missingSize
      ? t.chooseSize
      : missingCut
        ? t.chooseCut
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
    if (!canAdd || !selection.sizeId) return;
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
          notes: notes.trim(),
          quantity: selection.quantity,
        },
      });
      if (res.ok) {
        setReplacePrompt(false);
        toast({ text: t.added, link: { label: t.viewCart, href: url(lang, 'cart/') } });
      } else if (res.code === CartError.vendorMismatch) {
        setReplacePrompt(true);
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
          <Link href={`${url(lang, 'products/')}?category=${product.category.id}`} className="inline-flex items-center hover:text-primary hover:underline">
            {text(product.category.name, lang)}
          </Link>
        </nav>

        {!available && (
          <div role="status" className="mt-s20 flex items-center gap-s12 rounded-card border border-border bg-surface-muted p-s16 text-ink">
            <WarningCircleIcon aria-hidden className="shrink-0 text-danger" />
            <p className="font-medium">{t.unavailableNotice}</p>
          </div>
        )}

        <div className="mt-s16 grid items-start gap-s28 md:mt-s24 md:grid-cols-detail md:gap-s40 lg:gap-s64">
          <div className="w-full md:sticky md:top-anchor-lg">
            <div className="overflow-hidden rounded-image aspect-landscape bg-surface-muted">
              <ProductImage src={image} alt={name} eager className={available ? '' : 'opacity-60 grayscale'} />
            </div>
            {product.images.length > 1 && (
              <ul aria-label={t.gallery} className="mt-s16 flex flex-wrap gap-s12">
                {product.images.map((img, i) => (
                  <li key={img.url}>
                    <Button
                      type="button"
                      aria-label={t.image(formatNumber(i + 1))}
                      aria-current={i === shown}
                      onClick={() => setShown(i)}
                      className={`block h-s64 w-s64 overflow-hidden rounded-control border-2 bg-surface-muted p-0 ${i === shown ? 'border-primary' : 'border-transparent opacity-70 hover:opacity-100'}`}
                    >
                      <ProductImage src={img.url} alt="" />
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="space-y-s24">
            <div>
              <h1 className="display text-web-4xl text-ink md:text-web-5xl">{name}</h1>
              <div className="mt-s12 flex flex-wrap items-center gap-s12 text-ink-2">
                {vendor && (
                  <span className="inline-flex items-center gap-s6">
                    <StorefrontIcon aria-hidden />
                    <span>
                      {t.soldBy}{' '}
                      <Link
                        href={url(lang, `stores/${product.vendor.id}/`)}
                        className="font-medium text-ink hover:text-primary hover:underline"
                      >
                        <bdi>{vendor}</bdi>
                      </Link>
                    </span>
                  </span>
                )}
                {Boolean(product.ratingCount && product.ratingCount > 0 && product.ratingAvg != null) &&
                  product.ratingAvg != null &&
                  product.ratingCount != null && (
                    <span className="inline-flex items-center gap-s6 text-web-sm">
                      <StarRating
                        value={product.ratingAvg}
                        size="sm"
                        label={storesCopy[lang].ratingLabel(
                          product.ratingAvg.toFixed(1),
                          formatNumber(product.ratingCount),
                        )}
                      />
                      <span className="font-semibold text-ink">{product.ratingAvg.toFixed(1)}</span>
                      <span>({formatNumber(product.ratingCount)})</span>
                    </span>
                  )}
                {!available && <Badge>{t.unavailable}</Badge>}
              </div>
              {description && <p className="mt-s16 max-w-s62ch whitespace-pre-line text-web-lg text-ink-2">{description}</p>}
              {t.fulfilment[product.fulfilment] && (
                <p className="mt-s12 inline-flex items-center gap-s8 text-caption-web text-ink-2">
                  <TruckIcon aria-hidden size={22} className="shrink-0" />
                  <span>{t.fulfilment[product.fulfilment]}</span>
                </p>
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
                  hint={t.requiredOne}
                >
                  <div className="grid gap-s12">
                    {product.sizes.map((s) => {
                      const title = text(s.tag, lang) || name;
                      const weightHint = s.approxWeightGrams
                        ? `${weight(s.approxWeightGrams, t)} ${t.approx}`
                        : undefined;
                      return (
                        <RadioCard
                          key={s.id}
                          name="product-size"
                          value={s.id}
                          checked={selection.sizeId === s.id}
                          disabled={!available || !s.isAvailable}
                          label={title}
                          detail={weightHint}
                          trailing={
                            <span className="flex flex-wrap items-center justify-end gap-s8">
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
                  hint={missingCut && available ? t.chooseCut : t.requiredOne}
                >
                  <div className="grid gap-s12">
                    {product.cuttings.map((c) => {
                      const cName = text(c.name, lang);
                      return (
                        <RadioCard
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
                  {t.packagings}
                </h2>
                <RadioGroup
                  label={t.packagings}
                  labelHidden
                  hiddenReason="Visible section heading above"
                  disabled={!available}
                  hint={t.packagingHint}
                >
                  <div className="grid gap-s12">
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
                <div className="grid gap-s12">
                  {product.exclusions.map((ex) => {
                    const excluded = selection.exclusionIds.includes(ex.id);
                    const exName = text(ex.name, lang);
                    return (
                      <div key={ex.id} className="rounded-control border border-border bg-surface px-s12 py-s8">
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

            {/* 6. Quantity */}
            <div className="hidden md:block">
              <QuantityStepper
                label={t.quantity}
                value={selection.quantity}
                min={1}
                max={MAX_QUANTITY}
                minus={t.decrease}
                plus={t.increase}
                disabled={!available}
                onChange={(q) => setSelection(withQuantity(selection, q))}
              />
            </div>

            {/* 7. Price breakdown & desktop Add to Cart */}
            <Card>
              <h2 className="display text-web-xl text-ink">{t.breakdown}</h2>
              <dl className="mt-s12 space-y-s8 text-web-sm">
                {priced.breakdown.map((comp) => {
                  const rowLabel =
                    comp.kind === 'size'
                      ? t.basePrice
                      : comp.kind === 'cut'
                        ? t.cutExtra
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
                <div className="flex items-baseline justify-between gap-s12 border-t border-border pt-s12">
                  <dt className="font-bold text-ink">{showFromPrice ? t.from : t.total}</dt>
                  <dd className="display text-web-2xl text-ink" data-testid="product-display-price">
                    {displayPriceHalalas > 0 ? <PriceTag halalas={displayPriceHalalas} lang={lang} /> : t.unavailable}
                  </dd>
                </div>
              </dl>
              <p className="mt-s8 text-web-xs text-ink-2">{t.vatIncluded}</p>

              {missingReason && (
                <p role="status" className="mt-s12 text-web-sm font-medium text-ink-2">
                  {missingReason}
                </p>
              )}
              {addError && (
                <p role="alert" className="mt-s12 text-web-sm text-danger">
                  {addError}
                </p>
              )}

              {available && (
                <div className="mt-s16 hidden md:block">
                  <Button
                    type="button"
                    loading={adding}
                    disabled={!canAdd}
                    onClick={() => void submitAdd(false)}
                    className={`${BUTTON} w-full py-s12 text-web-lg`}
                  >
                    {canAdd ? t.addToCart : missingReason ?? t.addToCart}
                  </Button>
                </div>
              )}
            </Card>

          </div>
        </div>

        <div className="mt-s48">
          <ReviewsSection lang={lang} target="product" targetId={product.id} />
        </div>
      </div>

      {/* Mobile Sticky Action Bar — always visible at bottom of viewport, nothing may cover it */}
      <div data-sticky-bar className="fixed inset-x-0 bottom-0 z-20 md:hidden">
        <StickyActionBar>
          <div className="flex items-center justify-between gap-s12">
            <div className="min-w-0">
              <p className="text-web-xs text-ink-2">{showFromPrice ? t.from : t.total}</p>
              <p className="display text-web-xl text-ink" data-testid="sticky-display-price">
                {displayPriceHalalas > 0 ? <PriceTag halalas={displayPriceHalalas} lang={lang} /> : t.unavailable}
              </p>
              {missingReason && <p className="truncate text-web-xs text-ink-2">{missingReason}</p>}
            </div>
          </div>
          {available && (
            <div className="mt-s8 flex items-center justify-between gap-s8">
              <QuantityStepper labelHidden hiddenReason="Sticky quantity"
                label={t.quantity}
                value={selection.quantity}
                min={1}
                max={MAX_QUANTITY}
                minus={t.decrease}
                plus={t.increase}
                disabled={!available}
                onChange={(q) => setSelection(withQuantity(selection, q))}
              />
              <Button
                type="button"
                loading={adding}
                disabled={!canAdd}
                onClick={() => void submitAdd(false)}
                className={`${BUTTON} shrink-0 px-s20 py-s10`}
              >
                {t.addToCart}
              </Button>
            </div>
          )}
        </StickyActionBar>
      </div>

      {/* Different-store replace confirmation dialog */}
      {replacePrompt && (
        <Dialog
          label={ct.vendorSwitch.title}
          close={ct.vendorSwitch.cancel}
          onDismiss={() => setReplacePrompt(false)}
          action={
            <Button type="button" loading={adding} onClick={() => void submitAdd(true)} className={BUTTON}>
              {ct.vendorSwitch.confirm}
            </Button>
          }
        >
          <p className="text-ink-2">{ct.vendorSwitch.body}</p>
        </Dialog>
      )}
    </>
  );
}
