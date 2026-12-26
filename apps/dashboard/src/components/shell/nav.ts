import {
  Bank, CalendarCheck, Grains, CalendarStar, ChatCircleText, ClipboardText, IdentificationBadge, Camera, ChartLineUp, CookingPot, Gear, ListChecks, Package, PawPrint, Receipt, Star, Storefront, Ticket, Truck, Users, Wallet,
} from '@phosphor-icons/react/dist/ssr';
import type { Icon, IconWeight } from '@phosphor-icons/react';
import type { FeatureName } from '@/features/flags/types';
import type { Panel } from '@/lib/session';

export type NavItem = {
  key: string;
  href: string;
  icon: Icon;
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
// shortcut: vendor «الزيارات» (/vendor/visits, PawPrint) and «الإعدادات» (/vendor/settings, Gear) are left out until their pages are built (QA U-5b).
export const NAV: Record<Panel, NavItem[]> = {
  admin: [
    { key: 'overview', href: '/admin', icon: ChartLineUp, activeWeight: 'regular' },
    { key: 'orders', href: '/admin/orders', icon: Receipt, weight: 'fill' },
    // The kitchens list (131:77292) marks «المتاجر».
    { key: 'stores', href: '/admin/vendors', icon: Storefront, also: ['/admin/kitchens'] },
    { key: 'products', href: '/admin/catalog', icon: Package },
    { key: 'customers', href: '/admin/customers', icon: Users },
    { key: 'delivery', href: '/admin/delivery', icon: Truck },
    // No complaints item in the shell frame (135:46622; the queue 135:52918 marks «العملاء»): added so the queue can be reached.
    { key: 'complaints', href: '/admin/complaints', icon: ChatCircleText, flag: 'complaints' },
    { key: 'finance', href: '/admin/finance', icon: Bank, flag: 'finance' },
    { key: 'stories', href: '/admin/stories', icon: Camera },
    // No ratings item in the shell frame (135:46622): added for the ratings moderation (RAT-DSH-1).
    { key: 'ratings', href: '/admin/ratings', icon: ChatCircleText, flag: 'ratings' },
    { key: 'loyalty', href: '/admin/loyalty', icon: Star, weight: 'fill', flag: 'loyalty' },
    { key: 'charity', href: '/admin/charity', icon: PawPrint, flag: 'charity' },
    { key: 'cooking', href: '/admin/cooking', icon: Package, flag: 'kitchens' },
    // No marketing item in the shell frame (135:46622): added for the coupons (CRT-DSH-1), signoff.md.
    { key: 'marketing', href: '/admin/marketing', icon: Ticket },
    // No staff or audit items in the shell frame (135:46622; their pages 135:59822, 135:61502): added with ADM-DSH-1.
    { key: 'staff', href: '/admin/staff', icon: IdentificationBadge, flag: 'staffRoles' },
    { key: 'audit', href: '/admin/audit-log', icon: ClipboardText, flag: 'staffRoles' },
    // No occasions item in the shell frame (135:46622): added with OCC-DSH-1 (#123).
    { key: 'occasions', href: '/admin/occasions', icon: CalendarCheck, flag: 'occasions' },
    // No Adha item in the shell frame (135:46622): added with ADH-DSH-1 (#132). The season is under settings, its board
    // under orders, so a role with orders only goes to the board.
    { key: 'adha', href: '/admin/adha', orHref: '/admin/adha/board', icon: CalendarStar, flag: 'adha' },
    // No feed item in the shell frame (135:46622; 53-FED-DES-1 marks «المنتجات» / «العملاء»): added with FED-DSH-1 (#151).
    // Not flagged: the feed types stay open before launch (feed.md §1); /admin/feed opens them while `feed` is off.
    { key: 'feed', href: '/admin/feed', icon: Grains },
    { key: 'settings', href: '/admin/settings', icon: Gear },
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
  ],
  kitchen: [{ key: 'orders', href: '/kitchen', icon: CookingPot }],
};

/** The items a role may open, each with the page it goes to (`href`, else `orHref`); `ok` says whether a path may open. */
export const reachable = (items: NavItem[], ok: (href: string) => boolean) =>
  items.flatMap((i) => {
    const href = ok(i.href) ? i.href : i.orHref && ok(i.orHref) ? i.orHref : null;
    return href ? [{ ...i, href }] : [];
  });

/** The item with the longest prefix (href or `also`) of the path. The panel root ("/admin") is active on itself only. */
export function activeKey(panel: Panel, pathname: string): string | undefined {
  const hit = (h: string) => pathname === h || (h !== `/${panel}` && pathname.startsWith(`${h}/`));
  return NAV[panel]
    .map((i) => ({ key: i.key, len: Math.max(-1, ...[i.href, ...(i.also ?? [])].filter(hit).map((h) => h.length)) }))
    .filter((m) => m.len >= 0)
    .sort((a, b) => b.len - a.len)[0]?.key;
}
