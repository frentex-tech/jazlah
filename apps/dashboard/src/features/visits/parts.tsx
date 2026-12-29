'use client';

import { useTranslations } from 'next-intl';
import { Badge, type BadgeType } from '@/components/ui/badge';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { fieldClass, FormField } from '@/components/ui/form-field';
import { tabBar, tabClass } from '@/components/ui/tab-styles';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/utils';
import { formatNational } from '@/lib/phone';
import type { AnimalStatus, VisitStatus } from './types';

export const VISITS_URL = '/vendor/visits';
/** visits.md §5.3: the admin hasn't turned visits on for this store (settings write, overrides, calendar, animals). */
export const VISITS_NOT_ENABLED = 'VISITS_NOT_ENABLED';

const PAGES = { calendar: VISITS_URL, slots: `${VISITS_URL}/slots`, settings: `${VISITS_URL}/settings` } as const;

/** The visits pages' tab bar (no Figma frame; the settings tabs of DS «Tabs» 16:471, as FeedTabs). */
export function VisitsTabs({ current }: { current: keyof typeof PAGES }) {
  const t = useTranslations('visits.tabs');
  return (
    <nav aria-label={t('label')} className={tabBar}>
      {(Object.keys(PAGES) as (keyof typeof PAGES)[]).map((k) => (
        <Link key={k} href={PAGES[k]} aria-current={k === current ? 'page' : undefined} className={tabClass(k === current)}>
          {t(k)}
        </Link>
      ))}
    </nav>
  );
}

const VISIT_BADGE: Record<VisitStatus, BadgeType> = { pending_payment: 'warning', booked: 'info', checked_in: 'success', completed: 'neutral', cancelled: 'danger', no_show: 'warning', expired: 'neutral' };
const ANIMAL_BADGE: Record<AnimalStatus, BadgeType> = { reserved: 'warning', deposit_paid: 'info', scheduled: 'info', linked_occasion: 'info', slaughtered: 'success', cancelled: 'danger' };

export function VisitBadge({ status }: { status: VisitStatus }) {
  const t = useTranslations('visits.status');
  return <Badge type={VISIT_BADGE[status]}>{t(status)}</Badge>;
}

export function AnimalBadge({ status }: { status: AnimalStatus }) {
  const t = useTranslations('visits.animalStatus');
  return <Badge type={ANIMAL_BADGE[status]}>{t(status)}</Badge>;
}

/** «0555 123 456» as the frame writes it (the wire is E.164). */
export const phoneText = (p: string | null) => (!p ? '' : p.startsWith('+966') ? `0${formatNational(p.slice(4))}` : p);

/** The customer's phone, LTR inside Arabic text, dialable. */
export function PhoneLink({ phone }: { phone: string | null }) {
  if (!phone) return '—';
  return (
    <a href={`tel:${phone}`} className="text-ember">
      <bdi dir="ltr">{phoneText(phone)}</bdi>
    </a>
  );
}

/** A destructive dialog with one required reason (the visit's cancel, 2–300; the animal's cancel note, 3–300). */
export function ReasonDialog({ title, body, label, hint, error, confirmLabel, value, onChange, loading, onConfirm, onClose }: {
  title: string; body: string; label: string; hint: string; error?: string; confirmLabel: string; value: string;
  onChange: (v: string) => void; loading: boolean; onConfirm: () => void; onClose: () => void;
}) {
  const t = useTranslations('visits.detail');
  return (
    <ConfirmDialog open wide destructive onOpenChange={(o) => !o && !loading && onClose()} title={title} body={body} confirmLabel={confirmLabel} cancelLabel={t('keep')} loading={loading} onConfirm={onConfirm}>
      <FormField label={label} hint={hint} error={error}>
        {({ id, describedBy, invalid }) => (
          <textarea id={id} rows={3} maxLength={300} aria-describedby={describedBy} aria-invalid={invalid || undefined} value={value} onChange={(e) => onChange(e.target.value)} className={cn(fieldClass(invalid), 'h-auto py-s12')} />
        )}
      </FormField>
    </ConfirmDialog>
  );
}

/** A detail card of the visits pages: paper, line border, r18, H3 title. */
export function Card({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn('flex w-full flex-col gap-s16 rounded-md border border-line bg-paper p-s24 max-md:p-s16', className)}>
      <h2 className="text-h3 text-ink">{title}</h2>
      {children}
    </section>
  );
}
