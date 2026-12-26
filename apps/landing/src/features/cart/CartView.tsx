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
} from '@jazlah/ui';
import { formatNumber, sar, weight } from '@jazlah/ui/format';
import { useRef, useState } from 'react';
import { url, type Locale } from '@/site';
import { cartCopy } from '@/content/cart';
import { cookingCopy } from '@/content/cooking';
import { products } from '@/content/products';
import { text } from '@/catalog';
import { useCart, type ServerCart } from './useCart';
import type { GuestCartEntry, GuestCartItemInput } from './guestCart';
import { MAX_QUANTITY } from '@/features/catalog/pricing';
import { requireLogin } from '@/features/customer/session';
import { ProductImage } from '@/components/catalog/ProductImage';
import { BUTTON, BUTTON_QUIET } from '@/components/catalog/StatePanel';
import { BuySteps } from '@/features/checkout/Steps';
import { BasketIcon, PlusIcon, StorefrontIcon, TagIcon, TrashIcon, UserIcon, WarningCircleIcon } from '@jazlah/icons';
import { toast } from '@/components/toast';
import { customer } from '@/content/customer';

type UndoTarget =
  | { kind: 'guest'; entry: GuestCartEntry }
  | { kind: 'account'; line: ServerCart['lines'][number] };

type LineView = {
  id: string;
  productId: string;
  name: string;
  image: string | null;
  options: string[];
  without: string;
  notes?: string | null;
  quantity: number;
  unavailable: boolean;
  total: number;
  priceChange?: { from: number; to: number };
};

/** One cart line: photo, what was chosen, then quantity on one side and price on the other. */
function CartLine({
  line,
  lang,
  busy,
  onQuantity,
  onRemove,
}: {
  line: LineView;
  lang: Locale;
  busy: boolean;
  onQuantity: (q: number) => void;
  onRemove: () => void;
}) {
  const t = cartCopy[lang],
    pt = products[lang];
  return (
    <li className="grid grid-cols-line gap-x-s16 gap-y-s12 border-b border-border p-s16 last:border-b-0 md:gap-x-s20 md:p-s20" aria-busy={busy}>
      <Link
        href={url(lang, `products/${line.productId}/`)}
        aria-label={line.name}
        className="block aspect-square overflow-hidden rounded-image bg-surface-muted md:row-span-2"
      >
        <ProductImage src={line.image} alt="" className={line.unavailable ? 'opacity-50 grayscale' : ''} />
      </Link>
      <div className="min-w-0">
        <div className="flex items-start justify-between gap-s8">
          <h2 className="pt-s4 text-web-lg leading-heading text-ink md:text-web-xl">{line.name}</h2>
          <Button
            type="button"
            aria-label={t.remove}
            title={t.remove}
            disabled={busy}
            className="-me-s8 -mt-s4 grid shrink-0 place-items-center rounded-full text-ink-3 hover:bg-primary-soft hover:text-danger"
            onClick={onRemove}
          >
            <TrashIcon aria-hidden size={22} />
          </Button>
        </div>
        <p className="mt-s4 text-web-sm text-ink-2">{line.options.join(' · ')}</p>
        {line.without && (
          <p className="mt-s4 text-web-sm text-ink-2">
            {t.without}: {line.without}
          </p>
        )}
        {line.notes && (
          <p className="mt-s4 text-web-sm text-ink-2">
            {t.note}: {line.notes}
          </p>
        )}
        {line.unavailable && (
          <p role="alert" className="mt-s8 text-web-sm font-medium text-danger">
            {t.unavailableLine}
          </p>
        )}
        {line.priceChange && (
          <p role="status" className="mt-s8 text-web-sm font-medium text-primary">
            {t.priceChanged(sar(line.priceChange.from, lang), sar(line.priceChange.to, lang))}
          </p>
        )}
      </div>
      <div className="col-span-2 flex flex-wrap items-center justify-between gap-s12 md:col-span-1 md:self-end">
        <QuantityStepper
          label={pt.quantity}
          labelHidden
          hiddenReason="Inline cart line quantity stepper"
          value={line.quantity}
          min={1}
          max={MAX_QUANTITY}
          minus={pt.decrease}
          plus={pt.increase}
          disabled={line.unavailable || busy}
          onChange={onQuantity}
        />
        <p className="display text-web-lg sm:text-web-xl text-ink">
          {line.unavailable ? pt.unavailable : <PriceTag halalas={line.total} lang={lang} />}
        </p>
      </div>
    </li>
  );
}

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

  const undoRef = useRef<(target: UndoTarget) => Promise<void>>(async () => {});
  const [busyLineId, setBusyLineId] = useState<string | null>(null);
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

  const vendorId = isAuthenticated ? serverCart?.vendor?.id : pricedGuestCart.vendorId;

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
      const target: UndoTarget | null = removedGuest
        ? { kind: 'guest', entry: removedGuest }
        : accountLine
          ? { kind: 'account', line: accountLine }
          : null;
      if (target) {
        toast({ text: t.removed, action: { label: t.undo, run: () => void undoRef.current(target) } });
      }
    } finally {
      setBusyLineId(null);
    }
  };

  const handleUndo = async (target: UndoTarget) => {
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
      cookDishId: l.cook?.id ?? null,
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

  // The toast outlives this render, so it calls the newest undo (the one that sees the current cart).
  undoRef.current = handleUndo;

  const handleClear = async () => {
    setClearing(true);
    try {
      await clearCart();
      setClearDialog(false);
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

  const changed = (issue?: { code: string; oldUnitPriceHalalas: number | null; newUnitPriceHalalas: number | null }) =>
    issue?.code === 'PRICE_CHANGED' && issue.oldUnitPriceHalalas !== null && issue.newUnitPriceHalalas !== null
      ? { from: issue.oldUnitPriceHalalas, to: issue.newUnitPriceHalalas }
      : undefined;
  const join = lang === 'ar' ? '، ' : ', ';
  const lines: { view: LineView; account?: ServerCart['lines'][number] }[] = isAuthenticated
    ? (serverCart?.lines ?? []).map((line) => {
        const issue = issues.find((i) => i.lineId === line.id);
        return {
          account: line,
          view: {
            id: line.id,
            productId: line.productId,
            name: text(line.name, lang),
            image: line.imageUrl,
            options: [
              text(line.size.tag, lang),
              line.size.approxWeightGrams ? weight(line.size.approxWeightGrams, pt) : '',
              text(line.cutting?.name, lang),
              line.packaging ? pt.packaging[line.packaging] : '',
              line.cook ? `${cookingCopy[lang].lineLabel}: ${text(line.cook.name, lang)}` : '',
            ].filter(Boolean),
            without: line.exclusions.map((e) => text(e.name, lang)).join(join),
            notes: line.notes,
            quantity: line.quantity,
            unavailable: issue?.code === 'ITEM_UNAVAILABLE',
            total: line.totalHalalas,
            priceChange: changed(issue),
          },
        };
      })
    : pricedGuestCart.lines.map((line) => {
        const p = line.product;
        const size = p?.sizes.find((s) => s.id === line.item.sizeId);
        return {
          view: {
            id: line.id,
            productId: line.item.productId,
            name: p ? text(p.name, lang) : line.item.productId,
            image: p?.images[0]?.url ?? null,
            options: [
              text(size?.tag, lang),
              size?.approxWeightGrams ? weight(size.approxWeightGrams, pt) : '',
              text(p?.cuttings.find((c) => c.cuttingStyleId === line.item.cuttingStyleId)?.name, lang),
              line.item.packaging ? pt.packaging[line.item.packaging] : '',
              line.item.cookDishId
                ? `${cookingCopy[lang].lineLabel}: ${text(p?.cookOptions?.find((o) => o.dishId === line.item.cookDishId)?.name, lang)}`
                : '',
            ].filter(Boolean),
            without: (p?.exclusions ?? [])
              .filter((e) => line.item.exclusionItemIds.includes(e.id))
              .map((e) => text(e.name, lang))
              .join(join),
            notes: line.item.notes,
            quantity: line.item.quantity,
            unavailable: !line.available,
            total: line.totalHalalas,
            priceChange: changed(pricedGuestCart.issues.find((i) => i.lineId === line.id)),
          },
        };
      });

  return (
    <div className="wrap pb-s112 pt-s24 md:pb-s64 md:pt-s40">
      <div className="flex flex-wrap-reverse items-center justify-between gap-x-s32 gap-y-s16">
        <h1 className="display text-web-4xl text-ink">{t.title}</h1>
        {linesCount > 0 && <BuySteps lang={lang} current={1} />}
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
        <div className="mt-s32 grid items-start gap-s32 lg:grid-cols-cart">
          {/* Lines list */}
          <div className="grid gap-s16">
            <div className="overflow-hidden rounded-card border border-border bg-surface">
              <div className="flex items-center justify-between gap-s12 border-b border-border px-s16 py-s8 md:px-s20">
                <p className="flex min-w-0 items-center gap-s10 font-bold text-ink">
                  {vendorName && (
                    <>
                      <StorefrontIcon aria-hidden size={22} className="shrink-0 text-primary" />
                      <bdi className="truncate">{vendorName}</bdi>
                    </>
                  )}
                </p>
                <Button
                  type="button"
                  className="-me-s8 shrink-0 rounded-control px-s8 text-web-sm text-ink-2 hover:text-danger hover:underline"
                  onClick={() => setClearDialog(true)}
                >
                  {t.clear.button}
                </Button>
              </div>
              <ul>
                {lines.map(({ view, account }) => (
                  <CartLine
                    key={view.id}
                    line={view}
                    lang={lang}
                    busy={busyLineId === view.id}
                    onQuantity={(q) => void handleQty(view.id, q)}
                    onRemove={() => void handleRemove(view.id, account)}
                  />
                ))}
              </ul>
              {vendorId && (
                <Link
                  href={url(lang, `stores/${vendorId}/`)}
                  className="flex min-h-touch items-center justify-center gap-s8 border-t border-border p-s12 font-semibold text-primary hover:bg-primary-soft"
                >
                  <PlusIcon aria-hidden size={18} weight="bold" />
                  {t.addMore}
                </Link>
              )}
            </div>
            {!isAuthenticated && (
              <div className="flex flex-wrap items-center gap-x-s16 gap-y-s12 rounded-card border border-border bg-surface p-s16 md:px-s20">
                <UserIcon aria-hidden size={26} className="shrink-0 text-primary" />
                <p className="min-w-0 flex-1 basis-s160 text-web-sm text-ink-2">{t.guestNotice}</p>
                <Button type="button" className={BUTTON_QUIET} onClick={() => requireLogin(lang, url(lang, 'cart/'))}>
                  {customer[lang].login}
                </Button>
              </div>
            )}
          </div>

          {/* Sidebar: summary, with the coupon inside it */}
          <div className="lg:sticky lg:top-anchor-lg">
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

              <div className="mt-s16 border-t border-border pt-s16">
                {!isAuthenticated ? (
                  <p className="flex items-center gap-s8 text-web-sm text-ink-2">
                    <TagIcon aria-hidden size={18} className="shrink-0 text-primary" />
                    {t.coupon.guestPrompt}
                  </p>
                ) : activeCoupon ? (
                  <div className="flex items-center justify-between gap-s12">
                    <span className="flex items-center gap-s8">
                      <TagIcon aria-hidden size={18} className="shrink-0 text-primary" />
                      <Badge>{activeCoupon.code}</Badge>
                    </span>
                    <Button
                      type="button"
                      loading={couponBusy}
                      className="rounded-control px-s8 text-web-sm text-danger hover:underline"
                      onClick={() => void handleRemoveCoupon()}
                    >
                      {t.coupon.remove}
                    </Button>
                  </div>
                ) : (
                  <form onSubmit={(e) => void handleApplyCoupon(e)} className="flex items-start gap-s8">
                    <div className="min-w-0 flex-1">
                      <TextField
                        label={t.coupon.label}
                        labelHidden
                        hiddenReason="The placeholder and the button beside it name the field"
                        placeholder={t.coupon.placeholder}
                        value={couponInput}
                        error={couponError ?? undefined}
                        onChange={(e) => setCouponInput(e.target.value)}
                      />
                    </div>
                    <Button type="submit" loading={couponBusy} className={`${BUTTON_QUIET} h-field shrink-0`}>
                      {t.coupon.apply}
                    </Button>
                  </form>
                )}
              </div>

              {minOrderRemainingHalalas > 0 && (
                <p role="status" className="mt-s12 rounded-control bg-primary-soft p-s12 text-web-sm font-medium text-ink">
                  {t.summary.minShortfall(sar(minOrderRemainingHalalas, lang))}
                </p>
              )}
              {hasUnavailable && (
                <p role="alert" className="mt-s12 text-web-sm font-medium text-danger">
                  {t.summary.unavailableBlock}
                </p>
              )}

              <div data-sticky-bar className="pay-bar">
                <p className="shrink-0 md:hidden">
                  <span className="block text-web-xs text-ink-2">{t.summary.total}</span>
                  <span className="display text-web-xl text-ink">
                    <PriceTag halalas={totalHalalas} lang={lang} />
                  </span>
                </p>
                {isAuthenticated ? (
                  <Link
                    href={url(lang, 'checkout/')}
                    disabled={!canCheckout}
                    className={`${BUTTON} text-center md:w-full md:py-s12 md:text-web-lg ${!canCheckout ? 'pointer-events-none opacity-60' : ''}`}
                  >
                    {t.summary.checkout}
                  </Link>
                ) : (
                  <Button
                    type="button"
                    disabled={!canCheckout}
                    className={`${BUTTON} md:w-full md:py-s12 md:text-web-lg`}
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
          action={
            <Button type="button" variant="danger" loading={clearing} onClick={() => void handleClear()}>
              {t.clear.confirm}
            </Button>
          }
        >
          <p className="text-ink-2">{t.clear.body}</p>
        </Dialog>
      )}
    </div>
  );
}
