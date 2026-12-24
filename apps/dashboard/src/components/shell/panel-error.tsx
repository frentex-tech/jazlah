'use client';

import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { startTransition, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { StateCard } from '@/components/ui/state-card';

/** Error frame (135:47170), the panels' error boundary: the shell stays, «retry» re-renders the page. */
export function PanelError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = useTranslations('state.error');
  const router = useRouter();
  useEffect(() => console.error(error), [error]);
  // A server page's error (flags unreadable, say) needs the server asked again, not only the client re-rendered.
  const retry = () => startTransition(() => (router.refresh(), reset()));
  return <StateCard kind="error" title={t('title')} body={t('body')} action={<Button onClick={retry}>{t('action')}</Button>} />;
}
