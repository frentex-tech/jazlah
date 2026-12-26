'use client';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { components } from '@jazlah/api-client';
import { BffError, useBff } from '@/client';
import { catalog, type Product } from '@/catalog';
import { saveAdhaChoice } from '@/features/adha/helpers';
import { useClientSettings } from '@/features/settings/useFeatures';
import {
  addGuestCartItem,
  CartError,
  emptyGuestCart,
  loadGuestCart,
  priceGuestCart,
  removeGuestCartItem,
  saveGuestCart,
  updateGuestCartQuantity,
  type GuestCartEntry,
  type GuestCartItemInput,
  type GuestCartState,
  type PricedGuestCart,
} from './guestCart';
import { Link } from '@jazlah/ui';
import { BasketIcon } from '@jazlah/icons';
import { formatNumber } from '@jazlah/ui/format';
import { url, type Locale } from '@/site';
import { cartCopy } from '@/content/cart';

export type ServerCart = components['schemas']['CartResponseDto'];
export type MergeNotice = {
  replacedPreviousCart: boolean;
  skippedCount: number;
};

type CartContextValue = {
  isAuthenticated: boolean;
  authLoading: boolean;
  guestState: GuestCartState;
  pricedGuestCart: PricedGuestCart;
  serverCart: ServerCart | null;
  cartLoading: boolean;
  cartError: unknown;
  cartCount: number;
  mergePending: boolean;
  mergeError: unknown;
  mergeNotice: MergeNotice | null;
  dismissMergeNotice: () => void;
  retryMerge: () => Promise<void>;
  refreshCart: () => Promise<void>;
  addItem: (params: {
    product: Product;
    unitPriceSnapshot: number;
    input: GuestCartItemInput;
    replaceCart?: boolean;
  }) => Promise<{ ok: true } | { ok: false; code: string }>;
  updateQuantity: (lineId: string, quantity: number) => Promise<void>;
  removeLine: (lineId: string) => Promise<GuestCartEntry | null>;
  restoreGuestEntry: (entry: GuestCartEntry) => void;
  clearCart: () => Promise<void>;
  applyCoupon: (code: string) => Promise<{ ok: true } | { ok: false; code: string }>;
  removeCoupon: () => Promise<void>;
};

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const request = useBff();
  const queryClient = useQueryClient();
  const [guestState, setGuestState] = useState<GuestCartState>(() => emptyGuestCart());
  const [hydrated, setHydrated] = useState(false);
  const [mergePending, setMergePending] = useState(false);
  const [mergeError, setMergeError] = useState<unknown>(null);
  const [mergeNotice, setMergeNotice] = useState<MergeNotice | null>(null);
  const mergingRef = useRef(false);

  useEffect(() => {
    setGuestState(loadGuestCart());
    setHydrated(true);
    const onStorage = (e: StorageEvent) => {
      if (e.key === null || e.key.includes('guest-cart')) {
        setGuestState(loadGuestCart());
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const updateGuest = useCallback((next: GuestCartState) => {
    setGuestState(next);
    saveGuestCart(next);
  }, []);

  const meQuery = useQuery({
    queryKey: ['me'],
    queryFn: async ({ signal }) => {
      try {
        return await request('/v1/customer/me', 'get', { signal });
      } catch (e) {
        if (e instanceof BffError && e.status === 401) return null;
        throw e;
      }
    },
    staleTime: 30000,
  });

  const isAuthenticated = !!meQuery.data;

  const serverCartQuery = useQuery({
    queryKey: ['cart'],
    enabled: isAuthenticated,
    queryFn: ({ signal }) => request('/v1/customer/cart', 'get', { signal }),
    staleTime: 10000,
  });

  const guestProductIds = useMemo(
    () => Array.from(new Set(guestState.entries.map((e) => e.item.productId))).sort(),
    [guestState.entries],
  );

  const guestProductsQuery = useQuery({
    queryKey: ['public', 'guest-cart-products', guestProductIds],
    enabled: hydrated && !isAuthenticated && guestProductIds.length > 0,
    queryFn: async ({ signal }) => {
      const map: Record<string, Product | null> = {};
      await Promise.all(
        guestProductIds.map(async (id) => {
          try {
            map[id] = await catalog<Product>(`/products/${encodeURIComponent(id)}/`, signal);
          } catch {
            map[id] = null;
          }
        }),
      );
      return map;
    },
    staleTime: 30000,
  });

  const settingsQuery = useClientSettings({
    enabled: hydrated && !isAuthenticated && guestState.entries.length > 0,
  });

  const pricedGuestCart = useMemo(
    () => priceGuestCart(guestState, guestProductsQuery.data ?? {}, settingsQuery.data ?? null),
    [guestState, guestProductsQuery.data, settingsQuery.data],
  );

  const runMerge = useCallback(async () => {
    if (!isAuthenticated || guestState.entries.length === 0 || mergingRef.current) return;
    mergingRef.current = true;
    setMergePending(true);
    setMergeError(null);
    try {
      const res = await request('/v1/customer/cart/merge', 'post', {
        body: {
          mergeId: guestState.mergeId,
          items: guestState.entries.map((e) => ({
            productId: e.item.productId,
            sizeId: e.item.sizeId,
            cuttingStyleId: e.item.cuttingStyleId,
            packaging: e.item.packaging,
            exclusionItemIds: e.item.exclusionItemIds,
            cookDishId: e.item.cookDishId ?? undefined,
            notes: e.item.notes || undefined,
            quantity: e.item.quantity,
          })),
        },
      });
      // Clear guest cart ONLY after server acknowledges merge.
      updateGuest(emptyGuestCart());
      queryClient.setQueryData(['cart'], res.cart);
      if (res.replacedPreviousCart || res.skippedCount > 0) {
        setMergeNotice({
          replacedPreviousCart: res.replacedPreviousCart,
          skippedCount: res.skippedCount,
        });
      }
    } catch (e) {
      // Preserve guest cart on failure so customer can retry.
      setMergeError(e);
    } finally {
      mergingRef.current = false;
      setMergePending(false);
    }
  }, [guestState, isAuthenticated, queryClient, request, updateGuest]);

  useEffect(() => {
    if (hydrated && isAuthenticated && guestState.entries.length > 0 && !mergeError) {
      void runMerge();
    }
  }, [hydrated, isAuthenticated, guestState.entries.length, mergeError, runMerge]);

  const addItem: CartContextValue['addItem'] = useCallback(
    async ({ product, unitPriceSnapshot, input, replaceCart }) => {
      if (isAuthenticated) {
        try {
          const cart = await request('/v1/customer/cart/items', 'post', {
            body: {
              productId: input.productId,
              sizeId: input.sizeId,
              cuttingStyleId: input.cuttingStyleId,
              packaging: input.packaging,
              exclusionItemIds: input.exclusionItemIds,
              cookDishId: input.cookDishId ?? undefined,
              notes: input.notes || undefined,
              quantity: input.quantity,
              replaceCart: replaceCart ?? false,
            },
          });
          queryClient.setQueryData(['cart'], cart);
          if (replaceCart && product.orderType !== 'adha') saveAdhaChoice(null);
          window.dispatchEvent(new Event(ADDED));
          return { ok: true };
        } catch (e) {
          if (e instanceof BffError) return { ok: false, code: e.code };
          return { ok: false, code: 'UNKNOWN_ERROR' };
        }
      }
      const orderType =
        product.orderType === 'adha'
          ? 'adha'
          : product.orderType === 'cooked' || input.cookDishId
            ? 'cooked'
            : 'ready_meat';
      const res = addGuestCartItem(
        guestState,
        product.vendor.id,
        unitPriceSnapshot,
        input,
        { replaceCart, orderType },
      );
      if (!res.ok) return { ok: false, code: res.code };
      if (replaceCart && product.orderType !== 'adha') saveAdhaChoice(null);
      updateGuest(res.state);
      window.dispatchEvent(new Event(ADDED));
      return { ok: true };
    },
    [guestState, isAuthenticated, queryClient, request, updateGuest],
  );

  const updateQuantity = useCallback(
    async (lineId: string, quantity: number) => {
      if (isAuthenticated) {
        const cart = await request('/v1/customer/cart/items/{id}', 'patch', {
          id: lineId,
          body: { quantity },
        });
        queryClient.setQueryData(['cart'], cart);
        return;
      }
      updateGuest(updateGuestCartQuantity(guestState, lineId, quantity));
    },
    [guestState, isAuthenticated, queryClient, request, updateGuest],
  );

  const removeLine = useCallback(
    async (lineId: string): Promise<GuestCartEntry | null> => {
      if (isAuthenticated) {
        const cart = await request('/v1/customer/cart/items/{id}', 'delete', { id: lineId });
        queryClient.setQueryData(['cart'], cart);
        return null;
      }
      const removed = guestState.entries.find((e) => e.id === lineId) ?? null;
      updateGuest(removeGuestCartItem(guestState, lineId));
      return removed;
    },
    [guestState, isAuthenticated, queryClient, request, updateGuest],
  );

  const restoreGuestEntry = useCallback(
    (entry: GuestCartEntry) => {
      const res = addGuestCartItem(
        guestState,
        entry.vendorId,
        entry.unitPriceSnapshot,
        entry.item,
        { replaceCart: true, entryId: entry.id, orderType: entry.orderType },
      );
      if (res.ok) updateGuest(res.state);
    },
    [guestState, updateGuest],
  );

  const clearCart = useCallback(async () => {
    saveAdhaChoice(null);
    if (isAuthenticated) {
      const cart = await request('/v1/customer/cart', 'delete');
      queryClient.setQueryData(['cart'], cart);
      return;
    }
    updateGuest(emptyGuestCart());
  }, [isAuthenticated, queryClient, request, updateGuest]);

  const applyCoupon = useCallback(
    async (code: string): Promise<{ ok: true } | { ok: false; code: string }> => {
      try {
        const cart = await request('/v1/customer/cart/coupon', 'post', {
          body: { code: code.trim() },
        });
        queryClient.setQueryData(['cart'], cart);
        return { ok: true };
      } catch (e) {
        if (e instanceof BffError) return { ok: false, code: e.code };
        return { ok: false, code: 'DEFAULT' };
      }
    },
    [queryClient, request],
  );

  const removeCoupon = useCallback(async () => {
    const cart = await request('/v1/customer/cart/coupon', 'delete');
    queryClient.setQueryData(['cart'], cart);
  }, [queryClient, request]);

  const refreshCart = useCallback(async () => {
    if (isAuthenticated) {
      await serverCartQuery.refetch();
    } else {
      await Promise.all([guestProductsQuery.refetch(), settingsQuery.refetch()]);
    }
  }, [guestProductsQuery, isAuthenticated, serverCartQuery, settingsQuery]);

  const serverCount = serverCartQuery.data
    ? serverCartQuery.data.lines.reduce((n, l) => n + l.quantity, 0)
    : 0;
  const guestCount = guestState.entries.reduce((n, e) => n + e.item.quantity, 0);
  const cartCount = !hydrated ? 0 : isAuthenticated ? serverCount : guestCount;

  const value: CartContextValue = {
    isAuthenticated,
    authLoading: meQuery.isLoading,
    guestState,
    pricedGuestCart,
    serverCart: serverCartQuery.data ?? null,
    cartLoading: isAuthenticated
      ? serverCartQuery.isLoading || mergePending
      : !hydrated || (guestState.entries.length > 0 && guestProductsQuery.isLoading),
    cartError: isAuthenticated ? serverCartQuery.error : guestProductsQuery.error,
    cartCount,
    mergePending,
    mergeError,
    mergeNotice,
    dismissMergeNotice: () => setMergeNotice(null),
    retryMerge: runMerge,
    refreshCart,
    addItem,
    updateQuantity,
    removeLine,
    restoreGuestEntry,
    clearCart,
    applyCoupon,
    removeCoupon,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}

const ADDED = 'jazla:cart-added';

/** Header cart link with a count badge inside the same accessible link. */
export function CartBadgeLink({ lang }: { lang: Locale }) {
  const { cartCount } = useCart();
  const t = cartCopy[lang];
  const countText = formatNumber(cartCount);
  // The basket jumps each time something is added, not when the saved cart first loads.
  const [jumps, setJumps] = useState(0);
  useEffect(() => {
    const jump = () => setJumps((n) => n + 1);
    window.addEventListener(ADDED, jump);
    return () => window.removeEventListener(ADDED, jump);
  }, []);
  return (
    <Link
      href={url(lang, 'cart/')}
      data-cart-link
      className="header-icon"
    >
      <span key={jumps} className={jumps ? 'basket-jump' : undefined}>
        <BasketIcon aria-hidden size={22} />
      </span>
      <span className="sr-only">{t.cartWord}</span>
      <span
        data-testid="header-cart-count"
        className="header-count"
      >
        {cartCount > 0 ? countText : ''}
      </span>
      {cartCount > 0 && <span className="sr-only">{t.itemsWord(cartCount)}</span>}
    </Link>
  );
}
