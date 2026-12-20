'use client';

import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useRef, useState } from 'react';
import { PageHeader } from '@/components/shell/page-header';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { StateCard } from '@/components/ui/state-card';
import { toast } from '@/components/ui/toast';
import { failedState, panelFetch } from '@/lib/panel-fetch';
import { NewStoryDialog, StoryCard } from './stories-review';
import type { Story, StoryPage } from './types';

/**
 * «قصصي» (STY-MOB-1 #177; no frame: the admin review's cards, 352-34228): the store's stories in every state with their
 * views and any rejection or hiding reason, and «قصة جديدة». Behind `features.vendorStories`.
 */
export function VendorStories() {
  const t = useTranslations('stories.vendor');
  const ts = useTranslations('stories');
  const [data, setData] = useState<{ items: Story[]; next: string | null } | 'loading' | 'error' | 'denied' | 'soon'>('loading');
  const [more, setMore] = useState(false);
  const [open, setOpen] = useState(false);
  const latest = useRef(0);

  const load = useCallback(async () => {
    const req = ++latest.current;
    setData('loading');
    try {
      const p = await panelFetch<StoryPage>('vendor', '/api/vendor/stories');
      if (req === latest.current) setData({ items: p.items, next: p.nextCursor });
    } catch (e) {
      if (req === latest.current) setData(failedState(e));
    }
  }, []);
  useEffect(() => void load(), [load]);

  async function loadMore() {
    if (typeof data !== 'object' || !data.next) return;
    setMore(true);
    try {
      const p = await panelFetch<StoryPage>('vendor', `/api/vendor/stories?cursor=${encodeURIComponent(data.next)}`);
      setData((d) => (typeof d === 'object' ? { items: [...d.items, ...p.items], next: p.nextCursor } : d));
    } catch {
      toast('error', ts('failed'));
    } finally {
      setMore(false);
    }
  }

  const add = <Button onClick={() => setOpen(true)}>{ts('new.open')}</Button>;
  return (
    <>
      <PageHeader breadcrumb={t('breadcrumb')} title={t('title')} actions={typeof data === 'object' && data.items.length > 0 ? add : undefined} />
      {data === 'denied' ? (
        <StateCard kind="denied" title={t('denied.title')} body={t('denied.body')} />
      ) : data === 'soon' ? (
        <StateCard kind="soon" title={ts('error.title')} body={ts('error.body')} />
      ) : data === 'error' ? (
        <StateCard kind="error" title={ts('error.title')} body={ts('error.body')} action={<Button onClick={() => void load()}>{ts('error.action')}</Button>} />
      ) : data !== 'loading' && data.items.length === 0 ? (
        <StateCard kind="orders" title={t('empty.title')} body={t('empty.body')} action={add} />
      ) : (
        <>
          <ul className="grid grid-cols-1 gap-s16 sm:grid-cols-2 xl:grid-cols-4" aria-busy={data === 'loading'}>
            {data === 'loading'
              ? Array.from({ length: 4 }, (_, i) => (
                  <li key={i} className="flex flex-col gap-[10px] rounded-md border border-line bg-paper p-s12">
                    <Skeleton className="h-[190px] w-full" />
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-4 w-32" />
                  </li>
                ))
              : data.items.map((s) => <StoryCard key={s.id} s={s} />)}
          </ul>
          {data !== 'loading' && data.next && (
            <Button variant="secondary" className="self-center" loading={more} onClick={() => void loadMore()}>{ts('more')}</Button>
          )}
        </>
      )}
      {open && (
        <NewStoryDialog
          panel="vendor"
          onClose={() => setOpen(false)}
          onCreated={() => {
            setOpen(false);
            void load();
          }}
        />
      )}
    </>
  );
}
