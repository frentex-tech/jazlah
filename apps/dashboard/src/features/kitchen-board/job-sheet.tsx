'use client';

import * as Dialog from '@radix-ui/react-dialog';
import { Hourglass, X } from '@phosphor-icons/react';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Notice } from '@/components/ui/notice';
import { StatusTimeline } from '@/components/ui/status-timeline';
import { riyadhToday } from '@/lib/date';
import { ACTION_OF, clock, dayWord, dishOf, meatOf, STATUS_PILL, stepsOf, weekday, type KitchenAction, type KitchenJob } from './types';

/** An LTR run inside Arabic text (order numbers keep their order). */
export const ltr = (s: string) => `\u2066${s}\u2069`;

/** A Riyadh time with its day word: «اليوم 12:30 ظهرًا», «أمس 1:20 م», «الخميس 7:40 م»; `bareToday` drops «اليوم». */
export function useWhen() {
  const t = useTranslations('kitchen');
  const locale = useLocale();
  return useCallback(
    (iso: string, { long = true, bareToday = false } = {}) => {
      const w = dayWord(iso, riyadhToday());
      const time = clock(iso, locale, long);
      return w === 'today' && bareToday ? time : t('when', { day: w === 'other' ? weekday(iso, locale) : t(`day.${w}`), time });
    },
    [t, locale],
  );
}

/** The card's two lines: «مندي لحم × 4 +1» and «#JZ-… · عقيقة» (the occasion only when present). */
export function useJobLines() {
  const t = useTranslations('kitchen.card');
  const locale = useLocale();
  return useCallback(
    (j: KitchenJob) => {
      const d = dishOf(j, locale);
      const occasion = j.occasionTypeName?.[locale === 'en' ? 'en' : 'ar'];
      return {
        title: `${t('dish', { dish: d.dish, count: d.count })}${d.more ? ` ${t('more', { count: d.more })}` : ''}`,
        order: occasion ? t('orderOccasion', { number: ltr(j.orderNumber), occasion }) : t('order', { number: ltr(j.orderNumber) }),
      };
    },
    [t, locale],
  );
}

const ACTION_KEY: Record<KitchenAction, 'start' | 'cooking' | 'ready' | 'requestCourier' | null> = { start: 'start', cooking: 'cooking', ready: 'ready', 'request-courier': 'requestCourier', received: null };

/**
 * «تفاصيل المهمة» (410:39291): a side sheet over the board. The kitchen never sees the customer's name, phone or address
 * (none is in the shape). The main action follows the status (§3); `busy` disables it while the call runs.
 */
export function JobSheet({ job, busy, onClose, onAct, onPrint }: { job: KitchenJob | null; busy: boolean; onClose: () => void; onAct: (j: KitchenJob, a: KitchenAction) => void; onPrint: (j: KitchenJob) => void }) {
  return (
    <Dialog.Root open={job !== null} onOpenChange={(o) => !o && !busy && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-scrim/55" />
        <Dialog.Content aria-describedby={undefined} className="fixed inset-y-0 end-0 z-50 flex w-full flex-col gap-s16 overflow-y-auto bg-paper p-s24 shadow-card sm:w-[440px]">
          {job && <SheetBody job={job} busy={busy} onAct={onAct} onPrint={onPrint} />}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function SheetBody({ job: j, busy, onAct, onPrint }: { job: KitchenJob; busy: boolean; onAct: (j: KitchenJob, a: KitchenAction) => void; onPrint: (j: KitchenJob) => void }) {
  const t = useTranslations('kitchen');
  const l = useLocale() === 'en' ? 'en' : 'ar';
  const when = useWhen();
  const lines = useJobLines()(j);
  const meat = meatOf(j);
  const notes = [j.customerNotes, ...j.items.filter((i) => i.notes).map((i) => t('details.itemNotes', { dish: i.dish.name[l], notes: i.notes! }))].filter(Boolean) as string[];
  const action = ACTION_OF[j.status];
  const label = action && ACTION_KEY[action];
  return (
    <>
      <div className="flex items-start justify-between gap-s12">
        <div className="flex min-w-0 flex-col gap-s4">
          <Dialog.Title className="text-h2 text-ink">{lines.title}</Dialog.Title>
          <p className="text-body-m text-ink-2">{lines.order}</p>
        </div>
        <Dialog.Close asChild>
          <Button variant="ghost" size="S" disabled={busy}>
            {t('details.close')}
            <X size={16} aria-hidden />
          </Button>
        </Dialog.Close>
      </div>
      <Badge type={STATUS_PILL[j.status]} size="M" className="self-start">{t(`status.${j.status}`)}</Badge>
      <dl className="flex flex-col gap-s12">
        <Row label={t('details.people')} value={t('details.peopleCount', { count: j.servings })} />
        <Row label={t('details.due')} value={when(j.dueAt)} />
        <Row
          label={t('details.meat')}
          value={meat.key === 'arrived' ? t('details.meatArrived', { time: when(meat.at, { bareToday: true }) }) : meat.key === 'onTheWay' ? (meat.name ? t('details.meatOnTheWay', { name: meat.name }) : t('details.meatOnTheWayAnon')) : t('details.meatPreparing')}
          tone={meat.key === 'arrived' ? 'text-success-text' : undefined}
        />
        <Row label={t('details.store')} value={j.vendorName[l]} />
        {j.courier && <Row label={t('details.courier')} value={<>{j.courier.name} · <bdi dir="ltr">{j.courier.phone}</bdi></>} />}
      </dl>
      {notes.length > 0 && (
        <section aria-label={t('details.notes')} className="flex flex-col gap-s4 rounded-md bg-sand p-s12">
          <h3 className="text-label-m text-ink">{t('details.notes')}</h3>
          {notes.map((n, i) => <p key={i} className="text-body-m text-ink-2">{n}</p>)}
        </section>
      )}
      <section className="flex flex-col gap-s8">
        <h3 className="text-label-m text-ink">{t('details.timeline')}</h3>
        <StatusTimeline
          label={t('details.timeline')}
          steps={stepsOf(j).map((s) => ({ key: s.key, label: t(`details.steps.${s.key}`), time: s.at ? clock(s.at, l, false) : '—', state: s.at ? 'done' : 'todo' }))}
        />
      </section>
      {!action && (j.status === 'assigned' || j.status === 'meat_preparing') && <Notice tone="info" icon={Hourglass} text={t('details.waitingMeat')} />}
      <div className="mt-auto flex flex-col gap-s12">
        {action && label && (
          <Button variant={action === 'request-courier' ? 'secondary' : 'primary'} loading={busy} disabled={busy} onClick={() => onAct(j, action)}>
            {t(`details.${label}`)}
          </Button>
        )}
        <Button variant="secondary" disabled={busy} onClick={() => onPrint(j)}>{t('details.printCard')}</Button>
      </div>
    </>
  );
}

function Row({ label, value, tone }: { label: string; value: React.ReactNode; tone?: string }) {
  return (
    <div className="flex items-center justify-between gap-s12">
      <dt className="text-body-m text-ink-2">{label}</dt>
      <dd className={tone ?? 'text-label-m text-ink'}>{value}</dd>
    </div>
  );
}

/** One prep card for printing (A6 per card): the dishes, order, people, due time, store and the notes. */
export function PrepCard({ job: j }: { job: KitchenJob }) {
  const t = useTranslations('kitchen');
  const locale = useLocale();
  const when = useWhen();
  const lines = useJobLines()(j);
  const l = locale === 'en' ? 'en' : 'ar';
  return (
    <article className="flex break-after-page flex-col gap-s8 p-s16 text-ink">
      <p className="text-caption text-ink-2">{t('printTitle')}</p>
      <h2 className="text-h2">{lines.order}</h2>
      {j.items.map((i) => (
        <p key={i.dish.id} className="text-label-m">{t('card.dish', { dish: i.dish.name[l], count: i.quantity })}{i.notes ? ` — ${i.notes}` : ''}</p>
      ))}
      <p className="text-body-m">{t('details.people')}: {t('details.peopleCount', { count: j.servings })}</p>
      <p className="text-body-m">{t('details.due')}: {when(j.dueAt)}</p>
      <p className="text-body-m">{t('details.store')}: {j.vendorName[l]}</p>
      {j.customerNotes && <p className="text-body-m">{t('details.notes')}: {j.customerNotes}</p>}
    </article>
  );
}
