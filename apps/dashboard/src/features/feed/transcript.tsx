'use client';

import { Info } from '@phosphor-icons/react';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Notice } from '@/components/ui/notice';
import { Skeleton } from '@/components/ui/skeleton';
import { StateCard } from '@/components/ui/state-card';
import { dayOf, riyadhToday, timeOf } from '@/lib/date';
import { ApiError, panelFetch } from '@/lib/panel-fetch';
import { FEATURE_DISABLED, isMediaUrl, type Person, type Transcript as Data, type TranscriptMessage } from './types';

/**
 * «نص المحادثة» (131-48056): a reported conversation's messages up to the report, oldest first (moderation.md §5.4).
 * Every call writes an audit row, so it loads once per mount and on «عرض المزيد» only. No reported-message mark (§12).
 */
export function Transcript({ reportId }: { reportId: string }) {
  const t = useTranslations('feed.report.transcript');
  const tf = useTranslations('feed');
  const locale = useLocale();
  const [items, setItems] = useState<TranscriptMessage[]>([]);
  const [people, setPeople] = useState<Person[]>([]);
  const [next, setNext] = useState<string | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'more' | 'error' | 'disabled'>('loading');
  const started = useRef(false);

  const fetchPage = useCallback(async (cursor?: string) => {
    setState(cursor ? 'more' : 'loading');
    try {
      const p = await panelFetch<Data>('admin', `/api/admin/feed/reports/${reportId}/transcript${cursor ? `?${new URLSearchParams({ cursor })}` : ''}`);
      setPeople(p.participants);
      setItems((old) => (cursor ? [...old, ...p.items] : p.items));
      setNext(p.nextCursor);
      setState('ready');
    } catch (e) {
      setState(e instanceof ApiError && e.code === FEATURE_DISABLED ? 'disabled' : 'error');
    }
  }, [reportId]);
  useEffect(() => {
    // Once per mount, also under React's dev double effect: each read is an audit row.
    if (started.current) return;
    started.current = true;
    void fetchPage();
  }, [fetchPage]);

  const nameOf = (id: string) => people.find((p) => p.id === id)?.name ?? t('someone');

  return (
    <section aria-labelledby="report-transcript" className="flex w-full flex-col gap-s16 rounded-md border border-line bg-paper p-s24 max-md:p-s16">
      <h2 id="report-transcript" className="text-h2 text-ink">{t('title')}</h2>
      {state === 'disabled' ? (
        <Notice tone="sand" role="status" icon={Info} text={t('disabled')} />
      ) : state === 'loading' ? (
        <Skeleton className="h-[320px] w-full" />
      ) : state === 'error' && items.length === 0 ? (
        <StateCard kind="error" title={t('errorTitle')} body={t('errorBody')} action={<Button onClick={() => void fetchPage()}>{tf('retry')}</Button>} />
      ) : (
        <>
          <Notice tone="sand" icon={Info} text={t('audit')} />
          {items.length === 0 && <p className="text-body-m text-ink-2">{t('empty')}</p>}
          <ol className="flex flex-col gap-s16">
            {items.map((m, i) => {
              const who = nameOf(m.senderId);
              const day = dayOf(m.createdAt, locale);
              // A Riyadh-day divider before the first message and wherever the day changes.
              const divider = (i === 0 || dayOf(items[i - 1]!.createdAt, locale) !== day) && (
                <li key={`day-${m.id}`} className="flex items-center gap-s12 text-caption text-ink-2">
                  <span aria-hidden className="h-px flex-1 bg-line" />
                  <time dateTime={riyadhToday(new Date(m.createdAt))}>{day}</time>
                  <span aria-hidden className="h-px flex-1 bg-line" />
                </li>
              );
              return [divider,
                <li key={m.id} className="flex flex-col items-start gap-s4">
                  <div className="flex items-center gap-s8">
                    <span className="text-label-m text-ink">{who}</span>
                    <time dateTime={m.createdAt} className="text-caption text-ink-2">{timeOf(m.createdAt, locale)}</time>
                  </div>
                  {m.type === 'image' && m.image && isMediaUrl(m.image.url) ? (
                    <div className="flex max-w-full flex-col gap-s8 rounded-md bg-sand p-s4">
                      {/* A short-lived signed URL from a private bucket: next/image would cache it past its expiry. */}
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={m.image.url} alt={t('imageAlt', { name: who })} width={280} height={190} className="h-[190px] w-[280px] max-w-full rounded-sm object-cover" />
                      {m.body && <p className="w-[280px] max-w-full px-s8 pb-s4 text-body-m text-ink">{m.body}</p>}
                    </div>
                  ) : (
                    <p className="max-w-[640px] whitespace-pre-line rounded-md bg-sand p-s12 text-body-m text-ink">{m.body}</p>
                  )}
                </li>,
              ];
            })}
          </ol>
          {state === 'error' && <Notice tone="warning" role="alert" text={t('errorBody')} />}
          {next && (
            <Button variant="secondary" size="S" className="self-center" loading={state === 'more'} onClick={() => void fetchPage(next)}>
              {t('more')}
            </Button>
          )}
        </>
      )}
    </section>
  );
}
