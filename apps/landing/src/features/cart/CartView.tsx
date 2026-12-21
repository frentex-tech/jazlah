'use client';
import {
  Badge,
  Button,
  Card,
  Dialog,
  EmptyState,
  ErrorState,
  Link,
  PriceTag,
  QuantityStepper,
  Skeleton,
  TextField,
  Toast,
} from '@jazlah/ui';
import { formatNumber, sar, weight } from '@jazlah/ui/format';
import { useState } from 'react';
import { url, type Locale } from '@/site';
import { cartCopy } from '@/content/cart';
import { products } from '@/content/products';
import { text } from '@/catalog';
import { useCart, type ServerCart } from './useCart';
import type { GuestCartEntry, GuestCartItemInput } from './guestCart';
import { MAX_QUANTITY } from '@/features/catalog/pricing';
import { requireLogin } from '@/features/customer/session';
import { ProductImage } from '@/components/catalog/ProductImage';
import { BUTTON, BUTTON_QUIET } from '@/components/catalog/StatePanel';
import { BasketIcon, TagIcon, TrashIcon, WarningCircleIcon } from '@jazlah/icons';

type UndoTarget =
  | { kind: 'guest'; entry: GuestCartEntry }
  | { kind: 'account'; line: ServerCart['lines'][number] };

export function CartView({ lang }: { lang: Locale }) {
  const t = cartCopy[lang];
  const pt = products[lang];
  const {
    isAuthenticated,
    pricedGuestCart,
    serverCart,
    cartLoading,
    cartError,
    mergePending,
    mergeError,
    mergeNotice,
    dismissMergeNotice,
    retryMerge,
    refreshCart,
    addItem,
    updateQuantity,
    removeLine,
    restoreGuestEntry,
    clearCart,
    applyCoupon,
    removeCoupon,
  } = useCart();

  const [busyLineId, setBusyLineId] = useState<string | null>(null);
  const [undoTarget, setUndoTarget] = useState<UndoTarget | null>(null);
  const [clearDialog, setClearDialog] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [couponInput, setCouponInput] = useState('');
  const [couponBusy, setCouponBusy] = useState(false);
  const [couponError, setCouponError] = useState<string | null>(null);

  if (cartLoading) {
    return (
      <div className="wrap py-s40 md:py-s64" aria-busy="true">
        <h1 className="display text-web-4xl text-ink">{t.title}</h1>
        <div className="mt-s24 grid gap-s24 lg:grid-cols-detail">
          <div className="space-y-s16">
            <Skeleton />
            <Skeleton />
          </div>
          <Skeleton />
        </div>
      </div>
    );
  }

  if (cartError) {
    return (
      <div className="wrap py-s40 md:py-s64">
        <ErrorState
          heading="h1"
          icon={<WarningCircleIcon aria-hidden size={40} />}
          title={t.error.title}
          description={t.error.body}
          action={
            <Button type="button" className={BUTTON} onClick={() => void refreshCart()}>
              {t.error.retry}
            </Button>
          }
        />
      </div>
    );
  }

  const linesCount = isAuthenticated ? (serverCart?.lines.length ?? 0) : pricedGuestCart.lines.length;
  const vendorName = isAuthenticated
    ? text(serverCart?.vendor?.name, lang)
    : text(pricedGuestCart.vendorName, lang);

  const subtotalHalalas = isAuthenticated
    ? (serverCart?.subtotalHalalas ?? 0)
    : pricedGuestCart.subtotalHalalas;
  const discountHalalas = isAuthenticated
    ? (serverCart?.discountHalalas ?? 0)
    : pricedGuestCart.discountHalalas;
  const deliveryFeeHalalas = isAuthenticated
    ? (serverCart?.deliveryFeeHalalas ?? 0)
    : pricedGuestCart.deliveryFeeHalalas;
  const totalHalalas = isAuthenticated
    ? (serverCart?.totalHalalas ?? 0)
    : pricedGuestCart.totalHalalas;
  const minOrderRemainingHalalas = isAuthenticated
    ? (serverCart?.minOrderRemainingHalalas ?? 0)
    : pricedGuestCart.minOrderRemainingHalalas;
  const issues = isAuthenticated ? (serverCart?.issues ?? []) : pricedGuestCart.issues;
  const canCheckout = isAuthenticated
    ? (serverCart?.canCheckout ?? false)
    : pricedGuestCart.canCheckout;
  const hasUnavailable = issues.some((i) => i.code === 'ITEM_UNAVAILABLE');
  const activeCoupon = isAuthenticated ? serverCart?.coupon ?? null : null;

  const handleQty = async (lineId: string, quantity: number) => {
    setBusyLineId(lineId);
    try {
      await updateQuantity(lineId, quantity);
    } finally {
      setBusyLineId(null);
    }
  };

  const handleRemove = async (lineId: string, accountLine?: ServerCart['lines'][number]) => {
    setBusyLineId(lineId);
    try {
      const removedGuest = await removeLine(lineId);
      if (removedGuest) {
        setUndoTarget({ kind: 'guest', entry: removedGuest });
      } else if (accountLine) {
        setUndoTarget({ kind: 'account', line: accountLine });
      }
    } finally {
      setBusyLineId(null);
    }
  };

  const handleUndo = async () => {
    if (!undoTarget) return;
    const target = undoTarget;
    setUndoTarget(null);
    if (target.kind === 'guest') {
      restoreGuestEntry(target.entry);
      return;
    }
    const l = target.line;
    const input: GuestCartItemInput = {
      productId: l.productId,
      sizeId: l.size.id,
      cuttingStyleId: l.cutting?.id ?? null,
      packaging: l.packaging,
      exclusionItemIds: l.exclusions.map((e) => e.id),
      notes: l.notes ?? '',
      quantity: l.quantity,
    };
    await addItem({
      product: {
        id: l.productId,
        vendor: { id: serverCart?.vendor?.id ?? '', name: serverCart?.vendor?.name ?? { ar: '', en: '' } },
      } as never,
      unitPriceSnapshot: l.unitPriceHalalas,
      input,
    });
  };

  const handleClear = async () => {
    setClearing(true);
    try {
      await clearCart();
      setClearDialog(false);
      setUndoTarget(null);
    } finally {
      setClearing(false);
    }
  };

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    setCouponBusy(true);
    setCouponError(null);
    try {
      const res = await applyCoupon(couponInput);
      if (res.ok) {
        setCouponInput('');
      } else {
        const errors = t.coupon.errors as Record<string, string>;
        setCouponError(errors[res.code] ?? errors.DEFAULT);
      }
    } finally {
      setCouponBusy(false);
    }
  };

  const handleRemoveCoupon = async () => {
    setCouponBusy(true);
    setCouponError(null);
    try {
      await removeCoupon();
    } finally {
      setCouponBusy(false);
    }
  };

  return (
    <div className="wrap py-s40 md:py-s64">
      <div className="flex flex-wrap items-center justify-between gap-s16">
        <div>
          <h1 className="display text-web-4xl text-ink">{t.title}</h1>
          {vendorName && <p className="mt-s6 text-ink-2">{vendorName}</p>}
        </div>
        {linesCount > 0 && (
          <Button
            type="button"
            className={BUTTON_QUIET}
            onClick={() => setClearDialog(true)}
          >
            {t.clear.button}
          </Button>
        )}
      </div>

      {/* Merge error banner (keeps guest cart intact) */}
      {mergeError ? (
        <div role="alert" className="mt-s20 flex flex-wrap items-center justify-between gap-s12 rounded-card border border-danger bg-white p-s16">
          <p className="text-danger">{t.merge.failed}</p>
          <Button type="button" loading={mergePending} className={BUTTON} onClick={() => void retryMerge()}>
            {t.merge.retry}
          </Button>
        </div>
      ) : null}

      {/* Merge reconciliation notice */}
      {mergeNotice && (
        <div role="status" className="mt-s20 flex flex-wrap items-center justify-between gap-s12 rounded-card border border-border bg-surface-muted p-s16">
          <div className="space-y-s4 text-ink">
            {mergeNotice.replacedPreviousCart && <p>{t.merge.replaced}</p>}
            {mergeNotice.skippedCount > 0 && <p>{t.merge.skipped(formatNumber(mergeNotice.skippedCount))}</p>}
          </div>
          <Button type="button" className={BUTTON_QUIET} onClick={dismissMergeNotice}>
            {t.clear.cancel}
          </Button>
        </div>
      )}

      {/* Undo toast */}
      {undoTarget && (
        <div className="mt-s20">
          <Toast>
            <div className="flex items-center justify-between gap-s16">
              <span>{t.removed}</span>
              <Button
                type="button"
                className="rounded-control bg-white px-s12 py-s4 text-web-sm font-medium text-ink"
                onClick={() => void handleUndo()}
              >
                {t.undo}
              </Button>
            </div>
          </Toast>
        </div>
      )}

      {linesCount === 0 ? (
        <div className="mt-s32">
          <EmptyState
            icon={<BasketIcon aria-hidden size={40} />}
            title={t.empty.title}
            description={t.empty.body}
            action={
              <Link href={url(lang, 'products/')} className={BUTTON}>
                {t.empty.browse}
              </Link>
            }
          />
        </div>
      ) : (
        <div className="mt-s32 grid items-start gap-s32 lg:grid-cols-detail">
          {/* Lines list */}
          <div className="space-y-s16">
            {!isAuthenticated && (
              <p className="rounded-card bg-surface-muted px-s16 py-s12 text-web-sm text-ink-2">{t.guestNotice}</p>
            )}

            <ul className="space-y-s16">
              {isAuthenticated && serverCart
                ? serverCart.lines.map((line) => {
                    const lineIssue = serverCart.issues.find((i) => i.lineId === line.id);
                    const unavailable = lineIssue?.code === 'ITEM_UNAVAILABLE';
                    const priceChanged = lineIssue?.code === 'PRICE_CHANGED';
                    const name = text(line.name, lang);
                    const sizeText = [
                      text(line.size.tag, lang),
                      line.size.approxWeightGrams ? weight(line.size.approxWeightGrams, pt) : '',
                    ]
                      .filter(Boolean)
                      .join(' · ');
                    const cutText = line.cutting ? text(line.cutting.name, lang) : null;
                    const packText = line.packaging ? pt.packaging[line.packaging] : null;
                    const exclText = line.exclusions.map((e) => text(e.name, lang)).join('، ');
                    return (
                      <li key={line.id}>
                        <Card>
                          <div className="flex gap-s16">
                            <div className="h-s80 w-s80 shrink-0 overflow-hidden rounded-control bg-surface-muted">
                              <ProductImage src={line.imageUrl} alt={name} className={unavailable ? 'opacity-50 grayscale' : ''} />
                            </div>
                            <div className="min-w-0 flex-1 space-y-s6">
                              <div className="flex flex-wrap items-start justify-between gap-s8">
                                <h2 className="font-bold text-ink">{name}</h2>
                                {unavailable && <Badge>{pt.unavailable}</Badge>}
                              </div>
                              <p className="text-web-sm text-ink-2">
                                {[sizeText, cutText, packText].filter(Boolean).join(' · ')}
                              </p>
                              {exclText && (
                                <p className="text-web-xs text-ink-2">
                                  {t.without}: {exclText}
                                </p>
                              )}
                              {line.notes && (
                                <p className="text-web-xs text-ink-2">
                                  {t.note}: {line.notes}
                                </p>
                              )}
                              {unavailable && (
                                <p role="alert" className="text-web-xs font-medium text-danger">
                                  {t.unavailableLine}
                                </p>
                              )}
                              {priceChanged && lineIssue.oldUnitPriceHalalas !== null && lineIssue.newUnitPriceHalalas !== null && (
                                <p role="status" className="text-web-xs font-medium text-primary">
                                  {t.priceChanged(
                                    sar(lineIssue.oldUnitPriceHalalas, lang),
                                    sar(lineIssue.newUnitPriceHalalas, lang),
                                  )}
                                </p>
                              )}
                              <div className="flex flex-wrap items-center justify-between gap-s12 pt-s8">
                                <p className="display text-web-xl text-ink">
                                  <PriceTag halalas={line.totalHalalas} lang={lang} />
                                </p>
                                <div className="flex items-center gap-s12">
                                  <QuantityStepper
                                    label={pt.quantity}
                                    labelHidden
                                    hiddenReason="Inline cart line quantity stepper"
                                    value={line.quantity}
                                    min={1}
                                    max={MAX_QUANTITY}
                                    minus={pt.decrease}
                                    plus={pt.increase}
                                    disabled={unavailable || busyLineId === line.id}
                                    onChange={(q) => void handleQty(line.id, q)}
                                  />
                                  <Button
                                    type="button"
                                    disabled={busyLineId === line.id}
                                    className="inline-flex items-center gap-s4 rounded-control border border-border px-s12 py-s8 text-web-sm text-danger hover:border-danger"
                                    onClick={() => void handleRemove(line.id, line)}
                                  >
                                    <TrashIcon aria-hidden />
                                    <span>{t.remove}</span>
                                  </Button>
                                </div>
                              </div>
                            </div>
                          </div>
                        </Card>
                      </li>
                    );
                  })
                : pricedGuestCart.lines.map((line) => {
                    const lineIssue = pricedGuestCart.issues.find((i) => i.lineId === line.id);
                    const unavailable = !line.available;
                    const p = line.product;
                    const name = p ? text(p.name, lang) : line.item.productId;
                    const sizeObj = p?.sizes.find((s) => s.id === line.item.sizeId);
                    const sizeText = sizeObj
                      ? [
                          text(sizeObj.tag, lang),
                          sizeObj.approxWeightGrams ? weight(sizeObj.approxWeightGrams, pt) : '',
                        ]
                          .filter(Boolean)
                          .join(' · ')
                      : '';
                    const cutObj = p?.cuttings.find((c) => c.cuttingStyleId === line.item.cuttingStyleId);
                    const cutText = cutObj ? text(cutObj.name, lang) : null;
                    const packText = line.item.packaging ? pt.packaging[line.item.packaging] : null;
                    const exclText = (p?.exclusions ?? [])
                      .filter((e) => line.item.exclusionItemIds.includes(e.id))
                      .map((e) => text(e.name, lang))
                      .join('، ');
                    return (
                      <li key={line.id}>
                        <Card>
                          <div className="flex gap-s16">
                            <div className="h-s80 w-s80 shrink-0 overflow-hidden rounded-control bg-surface-muted">
                              <ProductImage
                                src={p?.images[0]?.url ?? null}
                                alt={name}
                                className={unavailable ? 'opacity-50 grayscale' : ''}
                              />
                            </div>
                            <div className="min-w-0 flex-1 space-y-s6">
                              <div className="flex flex-wrap items-start justify-between gap-s8">
                                <h2 className="font-bold text-ink">{name}</h2>
                                {unavailable && <Badge>{pt.unavailable}</Badge>}
                              </div>
                              <p className="text-web-sm text-ink-2">
                                {[sizeText, cutText, packText].filter(Boolean).join(' · ')}
                              </p>
                              {exclText && (
                                <p className="text-web-xs text-ink-2">
                                  {t.without}: {exclText}
                                </p>
                              )}
                              {line.item.notes && (
                                <p className="text-web-xs text-ink-2">
                                  {t.note}: {line.item.notes}
                                </p>
                              )}
                              {unavailable && (
                                <p role="alert" className="text-web-xs font-medium text-danger">
                                  {t.unavailableLine}
                                </p>
                              )}
                              {lineIssue?.code === 'PRICE_CHANGED' &&
                                lineIssue.oldUnitPriceHalalas !== null &&
                                lineIssue.newUnitPriceHalalas !== null && (
                                  <p role="status" className="text-web-xs font-medium text-primary">
                                    {t.priceChanged(
                                      sar(lineIssue.oldUnitPriceHalalas, lang),
                                      sar(lineIssue.newUnitPriceHalalas, lang),
                                    )}
                                  </p>
                                )}
                              <div className="flex flex-wrap items-center justify-between gap-s12 pt-s8">
                                <p className="display text-web-xl text-ink">
                                  {line.available ? (
                                    <PriceTag halalas={line.totalHalalas} lang={lang} />
                                  ) : (
                                    pt.unavailable
                                  )}
                                </p>
                                <div className="flex items-center gap-s12">
                                  <QuantityStepper
                                    label={pt.quantity}
                                    labelHidden
                                    hiddenReason="Inline cart line quantity stepper"
                                    value={line.item.quantity}
                                    min={1}
                                    max={MAX_QUANTITY}
                                    minus={pt.decrease}
                                    plus={pt.increase}
                                    disabled={unavailable || busyLineId === line.id}
                                    onChange={(q) => void handleQty(line.id, q)}
                                  />
                                  <Button
                                    type="button"
                                    disabled={busyLineId === line.id}
                                    className="inline-flex items-center gap-s4 rounded-control border border-border px-s12 py-s8 text-web-sm text-danger hover:border-danger"
                                    onClick={() => void handleRemove(line.id)}
                                  >
                                    <TrashIcon aria-hidden />
                                    <span>{t.remove}</span>
                                  </Button>
                                </div>
                              </div>
                            </div>
                          </div>
                        </Card>
                      </li>
                    );
                  })}
            </ul>
          </div>

          {/* Sidebar: Coupon + Summary */}
          <div className="space-y-s20">
            <Card>
              <h2 className="display flex items-center gap-s8 text-web-xl text-ink">
                <TagIcon aria-hidden />
                <span>{t.coupon.title}</span>
              </h2>
              {!isAuthenticated ? (
                <div className="mt-s12 space-y-s12">
                  <p className="text-web-sm text-ink-2">{t.coupon.guestPrompt}</p>
                  <Button
                    type="button"
                    className={BUTTON_QUIET}
                    onClick={() => requireLogin(lang, url(lang, 'cart/'))}
                  >
                    {t.coupon.login}
                  </Button>
                </div>
              ) : activeCoupon ? (
                <div className="mt-s12 flex items-center justify-between gap-s12">
                  <Badge>{activeCoupon.code}</Badge>
                  <Button
                    type="button"
                    loading={couponBusy}
                    className="rounded-control border border-border px-s12 py-s6 text-web-sm text-danger"
                    onClick={() => void handleRemoveCoupon()}
                  >
                    {t.coupon.remove}
                  </Button>
                </div>
              ) : (
                <form onSubmit={(e) => void handleApplyCoupon(e)} className="mt-s12 space-y-s12">
                  <TextField
                    label={t.coupon.label}
                    placeholder={t.coupon.placeholder}
                    value={couponInput}
                    error={couponError ?? undefined}
                    onChange={(e) => setCouponInput(e.target.value)}
                  />
                  <Button type="submit" loading={couponBusy} className={`${BUTTON_QUIET} w-full`}>
                    {t.coupon.apply}
                  </Button>
                </form>
              )}
            </Card>

            <Card>
              <h2 className="display text-web-xl text-ink">{t.summary.title}</h2>
              <dl className="mt-s16 space-y-s10 text-web-sm">
                <div className="flex items-center justify-between gap-s12">
                  <dt className="text-ink-2">{t.summary.subtotal}</dt>
                  <dd className="font-medium text-ink" data-testid="cart-subtotal">
                    <PriceTag halalas={subtotalHalalas} lang={lang} />
                  </dd>
                </div>
                {discountHalalas > 0 && (
                  <div className="flex items-center justify-between gap-s12 text-ink">
                    <dt>{t.summary.discount}</dt>
                    <dd className="font-medium">
                      − <PriceTag halalas={discountHalalas} lang={lang} />
                    </dd>
                  </div>
                )}
                {deliveryFeeHalalas > 0 && (
                  <div className="flex items-center justify-between gap-s12">
                    <dt className="text-ink-2">{t.summary.deliveryFee}</dt>
                    <dd className="font-medium text-ink">
                      <PriceTag halalas={deliveryFeeHalalas} lang={lang} />
                    </dd>
                  </div>
                )}
                <div className="flex items-baseline justify-between gap-s12 border-t border-border pt-s12">
                  <dt className="font-bold text-ink">{t.summary.total}</dt>
                  <dd className="display text-web-2xl text-ink" data-testid="cart-total">
                    <PriceTag halalas={totalHalalas} lang={lang} />
                  </dd>
                </div>
              </dl>
              <p className="mt-s8 text-web-xs text-ink-2">{t.summary.vatNote}</p>

              {minOrderRemainingHalalas > 0 && (
                <p role="status" className="mt-s12 rounded-control bg-surface-muted p-s12 text-web-sm font-medium text-ink">
                  {t.summary.minShortfall(sar(minOrderRemainingHalalas, lang))}
                </p>
              )}
              {hasUnavailable && (
                <p role="alert" className="mt-s12 text-web-sm font-medium text-danger">
                  {t.summary.unavailableBlock}
                </p>
              )}

              <div className="mt-s20">
                {isAuthenticated ? (
                  <Link
                    href={url(lang, 'checkout/')}
                    disabled={!canCheckout}
                    className={`${BUTTON} block w-full py-s12 text-center text-web-lg ${!canCheckout ? 'pointer-events-none opacity-60' : ''}`}
                  >
                    {t.summary.checkout}
                  </Link>
                ) : (
                  <Button
                    type="button"
                    disabled={!canCheckout}
                    className={`${BUTTON} w-full py-s12 text-web-lg`}
                    onClick={() => requireLogin(lang, url(lang, 'checkout/'))}
                  >
                    {t.summary.loginToCheckout}
                  </Button>
                )}
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* Empty cart confirmation dialog */}
      {clearDialog && (
        <Dialog
          label={t.clear.title}
          close={t.clear.cancel}
          onDismiss={() => setClearDialog(false)}
        >
          <p className="text-ink-2">{t.clear.body}</p>
          <div className="mt-s16 flex justify-end">
            <Button
              type="button"
              loading={clearing}
              className={BUTTON}
              onClick={() => void handleClear()}
            >
              {t.clear.confirm}
            </Button>
          </div>
        </Dialog>
      )}
    </div>
  );
}
