import {
  Bank, Barn, CalendarCheck, Grains, CalendarStar, ChatCircleText, ClipboardText, IdentificationBadge, Camera, ChartLineUp, CookingPot, Gear, ListChecks, Package, PawPrint, Receipt, Star, Storefront, Ticket, Truck, Users, Wallet,
} from '@phosphor-icons/react/dist/ssr';
import type { Icon, IconWeight } from '@phosphor-icons/react';
import type { FeatureName } from '@/features/flags/types';
import type { Panel } from '@/lib/session';

export type NavGroupKey = 'overview' | 'operations' | 'catalog' | 'customers' | 'finance' | 'system';

export const ADMIN_NAV_GROUPS: readonly NavGroupKey[] = [
  'overview',
  'operations',
  'catalog',
  'customers',
  'finance',
  'system',
];

export type NavItem = {
  key: string;
  href: string;
  icon: Icon;
  /** Admin side-nav section heading; omitted on partner and kitchen panels. */
  group?: NavGroupKey;
  /** Weight when not active; active items use `activeWeight` (default fill), as in Figma «Nav item» (16:1140). */
  weight?: IconWeight;
  activeWeight?: IconWeight;
  /** Shown only while this feature flag is on. */
  flag?: FeatureName;
  /** Other path prefixes that mark this item active (a page the shell frame places under it). */
  also?: string[];
  /** Where the item goes for an admin role that can't open `href` but can open this (another area's page of the same section). */
  orHref?: string;
};

// Items, order and icons from the shells: admin 135:46622, vendor 135:39184, kitchen 131:79506.
// shortcut: vendor «الإعدادات» (/vendor/settings, Gear) is left out until its page is built (QA U-5b).
export const NAV: Record<Panel, NavItem[]> = {
  admin: [
    { key: 'overview', group: 'overview', href: '/admin', icon: ChartLineUp, activeWeight: 'regular' },
    { key: 'orders', group: 'operations', href: '/admin/orders', icon: Receipt, weight: 'fill' },
    { key: 'delivery', group: 'operations', href: '/admin/delivery', icon: Truck },
    { key: 'cooking', group: 'operations', href: '/admin/cooking', icon: Package, flag: 'kitchens' },
    { key: 'occasions', group: 'operations', href: '/admin/occasions', icon: CalendarCheck, flag: 'occasions' },
    { key: 'visits', group: 'operations', href: '/admin/visits', icon: Barn, flag: 'visits' },
    // The season is under settings, its board under orders, so a role with orders only goes to the board.
    { key: 'adha', group: 'operations', href: '/admin/adha', orHref: '/admin/adha/board', icon: CalendarStar, flag: 'adha' },
    { key: 'complaints', group: 'operations', href: '/admin/complaints', icon: ChatCircleText, flag: 'complaints' },
    // The kitchens list (131:77292) marks «المتاجر».
    { key: 'stores', group: 'catalog', href: '/admin/vendors', icon: Storefront, also: ['/admin/kitchens'] },
    { key: 'products', group: 'catalog', href: '/admin/catalog', icon: Package },
    // Not flagged: the feed types stay open before launch (feed.md §1); /admin/feed opens them while `feed` is off.
    { key: 'feed', group: 'catalog', href: '/admin/feed', icon: Grains },
    { key: 'stories', group: 'catalog', href: '/admin/stories', icon: Camera },
    { key: 'ratings', group: 'catalog', href: '/admin/ratings', icon: ChatCircleText, flag: 'ratings' },
    { key: 'customers', group: 'customers', href: '/admin/customers', icon: Users },
    { key: 'loyalty', group: 'customers', href: '/admin/loyalty', icon: Star, weight: 'fill', flag: 'loyalty' },
    { key: 'charity', group: 'customers', href: '/admin/charity', icon: PawPrint, flag: 'charity' },
    { key: 'marketing', group: 'customers', href: '/admin/marketing', icon: Ticket },
    { key: 'finance', group: 'finance', href: '/admin/finance', icon: Bank, flag: 'finance' },
    { key: 'staff', group: 'system', href: '/admin/staff', icon: IdentificationBadge, flag: 'staffRoles' },
    { key: 'audit', group: 'system', href: '/admin/audit-log', icon: ClipboardText, flag: 'staffRoles' },
    { key: 'settings', group: 'system', href: '/admin/settings', icon: Gear },
  ],
  vendor: [
    // No home item in the vendor shell frame (135:39184): added with the store's overview (#371).
    { key: 'home', href: '/vendor', icon: ChartLineUp, activeWeight: 'regular' },
    { key: 'orders', href: '/vendor/orders', icon: ListChecks },
    { key: 'products', href: '/vendor/products', icon: Package, weight: 'fill' },
    // No schedule item in the vendor shell frame (135:39184): added with the store's own working days (#859).
    { key: 'schedule', href: '/vendor/schedule', icon: CalendarCheck },
    { key: 'earnings', href: '/vendor/earnings', icon: Wallet, flag: 'finance' },
    // No stories item in the vendor shell frame (135:39184): added with the store's stories (STY-MOB-1 #177).
    { key: 'stories', href: '/vendor/stories', icon: Camera, flag: 'vendorStories' },
    { key: 'store', href: '/vendor/store', icon: Storefront },
    { key: 'visits', href: '/vendor/visits', icon: PawPrint, flag: 'visits' },
  ],
  kitchen: [{ key: 'orders', href: '/kitchen', icon: CookingPot }],
};

/** The items a role may open, each with the page it goes to (`href`, else `orHref`); `ok` says whether a path may open. */
export const reachable = (items: NavItem[], ok: (href: string) => boolean) =>
  items.flatMap((i) => {
    const href = ok(i.href) ? i.href : i.orHref && ok(i.orHref) ? i.orHref : null;
    return href ? [{ ...i, href }] : [];
  });

/** Group visible admin items in the canonical section order; empty groups are omitted. */
export function groupNavItems(items: NavItem[]): { key: NavGroupKey; items: NavItem[] }[] {
  return ADMIN_NAV_GROUPS.map((key) => ({
    key,
    items: items.filter((i) => i.group === key),
  })).filter((g) => g.items.length > 0);
}

/** The item with the longest prefix (href or `also`) of the path. The panel root ("/admin") is active on itself only. */
export function activeKey(panel: Panel, pathname: string): string | undefined {
  const hit = (h: string) => pathname === h || (h !== `/${panel}` && pathname.startsWith(`${h}/`));
  return NAV[panel]
    .map((i) => ({ key: i.key, len: Math.max(-1, ...[i.href, ...(i.also ?? [])].filter(hit).map((h) => h.length)) }))
    .filter((m) => m.len >= 0)
    .sort((a, b) => b.len - a.len)[0]?.key;
}
