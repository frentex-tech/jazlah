'use client';

import { useTranslations } from 'next-intl';
import { useEffect } from 'react';
import { BackButton } from '@/components/shell/back-button';
import { NAV, reachable } from '@/components/shell/nav';
import { StateCard } from '@/components/ui/state-card';
import { useFeatures } from '@/features/flags/context';
import { visible } from '@/features/flags/types';
import { usePathname, useRouter } from '@/i18n/navigation';
import { useMe } from './me-context';
import { allowed, areaOf } from './types';

/**
 * The admin route guard (ADM-DSH-1): a page outside the user's permissions shows the denied state (135:63396) instead.
 * The menu hides those items already; this covers a typed or old link. The API refuses the data either way.
 * The home page (where sign-in lands) without `overview` moves on to the first page of the menu the role can open (QA R-U-2).
 */
export function PermissionGate({ children }: { children: React.ReactNode }) {
  const t = useTranslations('state.denied');
  const me = useMe();
  const pathname = usePathname();
  const router = useRouter();
  const features = useFeatures();
  const ok = allowed(me, pathname);
  const first = !ok && areaOf(pathname) === 'overview' ? reachable(visible(NAV.admin, features), (href) => allowed(me, href))[0]?.href : undefined;
  useEffect(() => {
    if (first) router.replace(first);
  }, [first, router]);
  if (ok) return children;
  if (first) return null;
  return <StateCard kind="denied" title={t('title')} body={t('body')} action={<BackButton label={t('action')} panel="admin" />} />;
}
