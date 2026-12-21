'use client';

import { usePathname } from 'next/navigation';
import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { can, type Area, type Me } from './types';

const REFRESH = 60_000;
const Ctx = createContext<Me | null>(null);

/**
 * The signed-in admin's permissions, from the layout, then read again on navigation (at most once a minute) and every
 * minute, so a changed role shows in the menu and the pages without a reload (QA U-23). A failed read keeps the last one.
 */
export function MeProvider({ initial, children }: { initial: Me | null; children: React.ReactNode }) {
  const [me, setMe] = useState(initial);
  const at = useRef(Date.now());
  const pathname = usePathname();
  useEffect(() => {
    const load = () => {
      at.current = Date.now();
      fetch('/api/admin/me')
        .then((r) => (r.ok ? (r.json() as Promise<Me>) : null))
        .then((m) => m && setMe((old) => (JSON.stringify(old) === JSON.stringify(m) ? old : m)), () => {});
    };
    if (Date.now() - at.current >= REFRESH) load();
    const id = setInterval(load, REFRESH);
    return () => clearInterval(id);
  }, [pathname]);
  return <Ctx.Provider value={me}>{children}</Ctx.Provider>;
}

export const useMe = () => useContext(Ctx);
/** Whether the admin may use an area; true while the permissions are unknown (the API refuses what is not allowed). */
export const useCan = (area: Area) => can(useContext(Ctx), area);
/** JAZLA's own store, for every admin whatever their areas (U-21); undefined until /admin/me is read. */
export const usePlatformVendorId = () => useContext(Ctx)?.platformVendorId ?? undefined;
