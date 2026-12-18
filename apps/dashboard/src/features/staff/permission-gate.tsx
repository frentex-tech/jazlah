'use client';

import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { BackButton } from '@/components/shell/back-button';
import { StateCard } from '@/components/ui/state-card';
import { allowed, type Me } from './types';

/**
 * The admin route guard (ADM-DSH-1): a page outside the user's permissions shows the denied state (135:63396) instead.
 * The menu hides those items already; this covers a typed or old link. The API refuses the data either way.
 */
export function PermissionGate({ me, children }: { me: Me | null; children: React.ReactNode }) {
  const t = useTranslations('state.denied');
  if (allowed(me, usePathname())) return children;
  return <StateCard kind="denied" title={t('title')} body={t('body')} action={<BackButton label={t('action')} panel="admin" />} />;
}
