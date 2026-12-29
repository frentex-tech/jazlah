'use client';

import { SignOut } from '@phosphor-icons/react';
import { useLocale, useTranslations } from 'next-intl';
import Image from 'next/image';
import { useEffect, useState } from 'react';
import { Link, usePathname } from '@/i18n/navigation';
import type { Panel } from '@/lib/session';
import { createLatestGate } from '@/features/feed/latest-request';
import { ALL_OFF, visible, type FeatureFlags } from '@/features/flags/types';
import { useMe } from '@/features/staff/me-context';
import { allowed, can } from '@/features/staff/types';
import { cn } from '@/lib/utils';
import { activeKey, groupNavItems, NAV, reachable, type NavItem } from './nav';

const itemClass =
  'flex h-11 shrink-0 items-center gap-s12 rounded-sm px-s12 text-label-m transition-colors duration-150 motion-reduce:transition-none';

export function SideNav({
  panel,
  features = ALL_OFF,
  badges: given = {},
  className,
}: {
  panel: Panel;
  features?: FeatureFlags;
  badges?: Record<string, number | string>;
  className?: string;
}) {
  const t = useTranslations();
  const locale = useLocale();
  const pathname = usePathname();
  const current = activeKey(panel, pathname);
  const me = useMe(); // null outside the admin panel
  const review = useReviewCount(panel === 'admin' && can(me, 'catalog'));
  const feed = useFeedCount(panel === 'admin' && can(me, 'feed') && features.feed);
  const badges: Record<string, number | string> = { ...(review && { products: review }), ...(feed && { feed }), ...given };
  const store = useStore(panel, locale);
  const items = reachable(visible(NAV[panel], features), (href) => panel !== 'admin' || allowed(me, href));

  const renderItem = (item: NavItem) => {
    const active = item.key === current;
    const count = badges[item.key];
    return (
      <Link
        key={item.key}
        href={item.href}
        aria-current={active ? 'page' : undefined}
        className={cn(
          itemClass,
          active
            ? 'bg-brand-2 font-semibold text-paper'
            : 'text-sand/90 hover:bg-brand-2/60 hover:text-paper',
        )}
      >
        <item.icon
          size={20}
          weight={active ? (item.activeWeight ?? 'fill') : (item.weight ?? 'regular')}
          className={cn('shrink-0', active ? 'text-gold-light' : 'text-sand/80')}
          aria-hidden
        />
        <span className="min-w-0 flex-1 truncate">{t(`nav.${panel}.${item.key}`)}</span>
        {count ? (
          <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-sm bg-gold-light px-1.5 text-caption font-semibold tabular-nums text-brand">
            {count}
          </span>
        ) : null}
      </Link>
    );
  };

  return (
    <nav
      aria-label={t('nav.label')}
      className={cn('sticky top-0 flex h-dvh w-[260px] shrink-0 flex-col gap-s4 overflow-y-auto bg-brand p-s12', className)}
    >
      <div className="mb-s8 flex flex-col gap-s12 border-b border-brand-2 px-s12 pb-s16 pt-s12">
        <div className="flex items-center gap-s12">
          <Image src="/logo-jazla.svg" alt="JAZLA" width={40} height={39} priority />
          <span className="text-label-m text-sand">{t(`panel.${panel}`)}</span>
        </div>
        {store && (
          <div className="flex min-w-0 items-center gap-s12 rounded-sm bg-brand-2 p-s8">
            {store.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- the API's public CDN URL, shown as is
              <img src={store.logoUrl} alt="" className="size-9 shrink-0 rounded-pill object-cover" />
            ) : (
              <span aria-hidden className="flex size-9 shrink-0 items-center justify-center rounded-pill bg-gold-light text-label-m text-brand">
                {store.name.slice(0, 1)}
              </span>
            )}
            <span className="flex min-w-0 flex-col">
              <span className="text-caption text-sand/80">{t(panel === 'kitchen' ? 'panel.kitchen' : 'nav.store')}</span>
              <span className="truncate font-display text-label-m text-paper">{store.name}</span>
            </span>
          </div>
        )}
      </div>

      {panel === 'admin' ? (
        <div className="flex flex-col gap-s16">
          {groupNavItems(items).map((group) => (
            <div key={group.key} className="flex flex-col gap-s4">
              <p className="px-s12 text-caption text-sand/70">{t(`nav.groups.${group.key}`)}</p>
              {group.items.map(renderItem)}
            </div>
          ))}
        </div>
      ) : (
        <div className="flex flex-col gap-s4">{items.map(renderItem)}</div>
      )}

      <div className="flex-1" />

      <form action="/api/auth/logout" method="post" className="mt-s12 border-t border-brand-2 pt-s8">
        <input type="hidden" name="locale" value={locale} />
        <button type="submit" className={cn(itemClass, 'w-full text-sand/90 hover:bg-brand-2/60 hover:text-paper')}>
          <SignOut size={20} className="shrink-0" aria-hidden />
          <span className="flex-1 text-start">{t('nav.signOut')}</span>
        </button>
      </form>
    </nav>
  );
}

/** The last review count and when it was read, for every mount of the side nav in this tab. */
let reviewCache: { count: number; at: number } | null = null;
const REVIEW_TTL = 5 * 60_000;

/**
 * Admin: products waiting for review (new and edits, CAT-DSH-2) on «المنتجات». Read on the first mount, then kept for
 * five minutes across pages, and read again when the queue decides one (REVIEW_CHANGED in features/catalog/review-queue.tsx).
 * A plain fetch: a refused count (no permission, session over) only hides the badge; the page handles the session.
 */
function useReviewCount(enabled: boolean) {
  const [count, setCount] = useState(reviewCache?.count ?? 0);
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    const load = () =>
      fetch('/api/admin/catalog/review-queue?limit=1') // `count` is the whole queue, whatever the page size
        .then((r) => (r.ok ? (r.json() as Promise<{ count: number }>) : { count: 0 }))
        .then(({ count: shown }) => {
          reviewCache = { count: shown, at: Date.now() };
          if (live) setCount(shown);
        }, () => {});
    if (!reviewCache || Date.now() - reviewCache.at > REVIEW_TTL) void load();
    window.addEventListener('jazlah:review-changed', load);
    return () => {
      live = false;
      window.removeEventListener('jazlah:review-changed', load);
    };
  }, [enabled]);
  return count;
}

let feedCache: { count: number; at: number } | null = null;

/**
 * Admin: the feed work waiting (P4U-8) on «سوق الأعلاف»: open reports of the three kinds and pending seller applications.
 * Kept like the review count, and read again after a moderation decision (FEED_CHANGED in features/feed/types.ts).
 */
function useFeedCount(enabled: boolean) {
  const [count, setCount] = useState(feedCache?.count ?? 0);
  useEffect(() => {
    if (!enabled) return;
    const gate = createLatestGate();
    const get = <T,>(url: string) => fetch(url).then((r) => (r.ok ? (r.json() as Promise<T>) : null));
    const load = () => {
      const isLatest = gate.next();
      return Promise.all([
        get<{ conversation: { open: number }; listing: { open: number }; buy_request: { open: number } }>('/api/admin/feed/reports/counts'),
        get<{ pending: number }>('/api/admin/feed/seller-applications/counts'),
      ]).then(([r, a]) => {
        if (!isLatest()) return;
        const shown = (r ? r.conversation.open + r.listing.open + r.buy_request.open : 0) + (a?.pending ?? 0);
        feedCache = { count: shown, at: Date.now() };
        setCount(shown);
      }, () => {});
    };
    if (!feedCache || Date.now() - feedCache.at > REVIEW_TTL) void load();
    window.addEventListener('jazlah:feed-changed', load);
    return () => {
      gate.dispose();
      window.removeEventListener('jazlah:feed-changed', load);
    };
  }, [enabled]);
  return enabled ? count : 0;
}

/** The vendor's store, or the kitchen's name (KIT-DSH-1 `GET /kitchen/me`, none with the flag off), for the header, read
 * once per tab. A refused read only hides it; the page handles the session. */
type Store = { name: { ar: string; en: string }; logoUrl: string | null };
const storeCache: Partial<Record<Panel, Store>> = {};

function useStore(panel: Panel, locale: string) {
  const enabled = panel === 'vendor' || panel === 'kitchen';
  const [store, setStore] = useState(storeCache[panel]);
  useEffect(() => {
    if (!enabled || storeCache[panel]) return;
    let live = true;
    fetch(panel === 'vendor' ? '/api/vendor/profile' : '/api/kitchen/me')
      .then((r) => (r.ok ? (r.json() as Promise<Store & { kitchen?: { name: Store['name'] } | null }>) : null))
      .then((p) => {
        const s = panel === 'vendor' ? p && { name: p.name, logoUrl: p.logoUrl } : p?.kitchen && { name: p.kitchen.name, logoUrl: null };
        if (!s) return;
        storeCache[panel] = s;
        if (live) setStore(s);
      }, () => {});
    return () => {
      live = false;
    };
  }, [enabled, panel]);
  return enabled && store ? { name: locale === 'en' ? store.name.en : store.name.ar, logoUrl: store.logoUrl } : null;
}
