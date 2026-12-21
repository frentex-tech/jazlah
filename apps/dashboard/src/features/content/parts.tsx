'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { DateTimeInput } from '@/components/ui/date-picker';
import { FileUpload, type UploadTicket } from '@/components/ui/file-upload';
import { FormField, InputField } from '@/components/ui/form-field';
import { Select } from '@/components/ui/select';
import { instantOf, localOf } from '@/features/coupons/schema';
import { dayOf, timeOf } from '@/lib/date';
import { panelFetch } from '@/lib/panel-fetch';
import { LINK_KINDS, TARGET_KINDS, CMS_IMAGES, type LinkDraft, type LinkTarget, type LinkTargetList } from './types';

type TargetKind = (typeof TARGET_KINDS)[number];
const TARGETS = '/api/admin/content/link-targets';

/** What a link can point at (marketing permission): up to 20 a customer can open, by name when `q` is given. */
export const targets = (type: TargetKind, q = '') =>
  panelFetch<LinkTargetList>('admin', `${TARGETS}?type=${type}${q.trim() ? `&q=${encodeURIComponent(q.trim())}` : ''}`).then((r) => r.items);

/** The saved ones by id, whatever their state now (QA G-1): 50 ids per read. */
export async function targetsByIds(type: TargetKind, ids: string[]): Promise<LinkTarget[]> {
  const reads = [];
  for (let i = 0; i < ids.length; i += 50) reads.push(panelFetch<LinkTargetList>('admin', `${TARGETS}?type=${type}&ids=${ids.slice(i, i + 50).join(',')}`).then((r) => r.items));
  return (await Promise.all(reads)).flat();
}

/** The first targets of a kind, or those matching `query` a moment after it changes; empty when unreadable. */
export function useTargetSearch(type: TargetKind | null, query: string) {
  const [found, setFound] = useState<LinkTarget[]>([]);
  useEffect(() => {
    if (!type) return setFound([]);
    let live = true;
    const timer = setTimeout(() => targets(type, query).then((l) => live && setFound(l), () => live && setFound([])), query ? 250 : 0);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [type, query]);
  return found;
}

/** «يظهر الآن / مجدول / انتهى / متوقف»: where a banner or pop-up stands now. */
export function StatusBadge({ x }: { x: { isActive: boolean; isLive: boolean; startsAt: string | null; endsAt: string | null } }) {
  const t = useTranslations('content.status');
  if (x.isLive) return <Badge type="success">{t('live')}</Badge>;
  if (!x.isActive) return <Badge type="neutral">{t('off')}</Badge>;
  if (x.endsAt && Date.parse(x.endsAt) <= Date.now()) return <Badge type="neutral">{t('ended')}</Badge>;
  return <Badge type="info">{t('scheduled')}</Badge>;
}

/** «من … إلى …» in Riyadh time, or «دائمًا». */
export function WindowText({ x }: { x: { startsAt: string | null; endsAt: string | null } }) {
  const t = useTranslations('content.window');
  const locale = useLocale();
  const at = (iso: string) => `${dayOf(iso, locale)} ${timeOf(iso, locale)}`;
  if (!x.startsAt && !x.endsAt) return <>{t('always')}</>;
  return <>{[x.startsAt && t('from', { at: at(x.startsAt) }), x.endsAt && t('to', { at: at(x.endsAt) })].filter(Boolean).join(' · ')}</>;
}

/** «يفتح: …»: what a tap opens, as the list shows it. */
export function LinkText({ link, names }: { link: { kind: string; id: string | null; url: string | null } | null; names?: Record<string, string> }) {
  const t = useTranslations('content.link');
  if (!link) return <>{t('none')}</>;
  const target = link.url ? <bdi dir="ltr">{link.url}</bdi> : link.id ? (names?.[link.id] ?? '') : null;
  return <>{t(`kinds.${link.kind}`)}{target ? <>: {target}</> : null}</>;
}

/** A target as the picker and the lists name it: a product with its store, since names repeat across stores (QA U-1). */
const targetLabel = (o: LinkTarget, locale: string) => {
  const tr = (n: { ar: string; en: string }) => (locale === 'en' ? n.en : n.ar);
  return o.vendorName ? `${tr(o.name)} · ${tr(o.vendorName)}` : tr(o.name);
};

/** The names of the products, categories and stores the links point to, by id, in the page's language: one read per kind used (QA G-1). */
export function useLinkNames(links: ({ kind: string; id: string | null } | null)[]) {
  const locale = useLocale();
  const [names, setNames] = useState<Record<string, string>>({});
  // `kind:id` of every target link, as one stable key.
  const key = [...new Set(links.flatMap((l) => (l?.id && (TARGET_KINDS as readonly string[]).includes(l.kind) ? [`${l.kind}:${l.id}`] : [])))].sort().join(',');
  useEffect(() => {
    if (!key) return;
    const ids = (k: TargetKind) => key.split(',').filter((x) => x.startsWith(`${k}:`)).map((x) => x.slice(k.length + 1));
    Promise.all(TARGET_KINDS.map((k) => (ids(k).length ? targetsByIds(k, ids(k)).catch(() => [] as LinkTarget[]) : []))).then((lists) =>
      setNames(Object.fromEntries(lists.flat().map((n) => [n.id, targetLabel(n, locale)]))),
    );
  }, [key, locale]);
  return names;
}

/** A product, category or store, searched on the server; the chosen one stays listed (and named) when a search no longer returns it. */
export function TargetSelect({ id, invalid, type, value, onChange, names, pickLabel }: {
  id: string; invalid?: boolean; type: TargetKind; value: string; onChange: (id: string) => void; names?: Record<string, string>; pickLabel: string;
}) {
  const t = useTranslations('content.link');
  const locale = useLocale();
  const [query, setQuery] = useState('');
  const found = useTargetSearch(type, query);
  const seen = useRef<Record<string, string>>({});
  const [saved, setSaved] = useState<string>();
  const label = (o: LinkTarget) => targetLabel(o, locale);
  for (const o of found) seen.current[o.id] = label(o);
  const chosen = value && !found.some((o) => o.id === value) ? value : null;
  const known = chosen ? (seen.current[chosen] ?? names?.[chosen]) : undefined;
  useEffect(() => {
    // A saved one nobody has named yet (opened for editing): its name by id.
    if (chosen && !known) targetsByIds(type, [chosen]).then(([o]) => o && setSaved(label(o)), () => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `label` follows the locale already in `known`
  }, [chosen, known, type]);
  return (
    <Select id={id} field invalid={invalid} value={value} onSearch={setQuery} onChange={(e) => onChange(e.target.value)}>
      <option value="">{pickLabel}</option>
      {chosen && <option value={chosen}>{known ?? saved ?? t('current')}</option>}
      {found.map((o) => <option key={o.id} value={o.id}>{label(o)}</option>)}
    </Select>
  );
}

/** The link picker: a kind, then the product, category or store (searched on the server), or an https address. */
export function LinkField({ value, onChange, error, names }: { value: LinkDraft; onChange: (v: LinkDraft) => void; error?: string; names?: Record<string, string> }) {
  const t = useTranslations('content.link');
  const kind = value.kind;
  const listKind = (TARGET_KINDS as readonly string[]).includes(kind) ? (kind as TargetKind) : null;
  return (
    <>
      <FormField label={t('label')} error={listKind || kind === 'url' ? undefined : error}>
        {({ id, invalid }) => (
          <Select id={id} field invalid={invalid} value={kind} onChange={(e) => onChange({ kind: e.target.value as LinkDraft['kind'], target: '' })}>
            <option value="">{t('none')}</option>
            {LINK_KINDS.map((k) => <option key={k} value={k}>{t(`kinds.${k}`)}</option>)}
          </Select>
        )}
      </FormField>
      {listKind && (
        <FormField label={t(`kinds.${listKind}`)} error={error}>
          {({ id, invalid }) => <TargetSelect key={listKind} id={id} invalid={invalid} type={listKind} value={value.target} names={names} pickLabel={t('pick')} onChange={(target) => onChange({ kind, target })} />}
        </FormField>
      )}
      {kind === 'url' && <InputField label={t('url')} hint={t('urlHint')} dir="ltr" inputMode="url" maxLength={2000} value={value.target} error={error} onChange={(e) => onChange({ kind, target: e.target.value })} />}
    </>
  );
}

/** «يبدأ في / ينتهي في» in Riyadh time; empty: now / until switched off. */
export function WindowFields({ startsAt, endsAt, onChange, error }: { startsAt: string; endsAt: string; onChange: (k: 'startsAt' | 'endsAt', v: string) => void; error?: string }) {
  const t = useTranslations('content.window');
  const tp = useTranslations('datePicker');
  return (
    <div className="grid gap-s16 sm:grid-cols-2">
      <FormField label={t('startsAt')} hint={t('startsHint')}>
        {({ id, describedBy }) => <DateTimeInput id={id} aria-describedby={describedBy} timeLabel={tp('time', { label: t('startsAt') })} value={startsAt} onChange={(v) => onChange('startsAt', v)} />}
      </FormField>
      <FormField label={t('endsAt')} hint={t('endsHint')} error={error}>
        {({ id, describedBy, invalid }) => <DateTimeInput id={id} aria-describedby={describedBy} invalid={invalid} timeLabel={tp('time', { label: t('endsAt') })} value={endsAt} onChange={(v) => onChange('endsAt', v)} />}
      </FormField>
    </div>
  );
}
/** Riyadh `YYYY-MM-DDTHH:mm` ('' for none) to the API's instant (null for none), and back. */
export const instantOrNull = (local: string) => (local ? instantOf(local) : null);
export const localOrEmpty = (iso: string | null) => (iso ? localOf(iso) : '');

/** One `cms.image` (jpeg, png, webp, up to 2 MiB): the current picture, and an upload that replaces it. */
export function ImageField({ label, url, error, onUploaded, onRemove }: { label: string; url: string | null; error?: string; onUploaded: (id: string) => void; onRemove?: () => void }) {
  return (
    <div className="flex flex-col gap-s8">
      {/* eslint-disable-next-line @next/next/no-img-element -- the API's public CDN URL, shown as is */}
      {url && <img src={url} alt="" className="h-24 w-full rounded-sm border border-line object-cover" />}
      <FileUpload
        label={label}
        accept={CMS_IMAGES.join(',')}
        requestTicket={(file) => panelFetch<UploadTicket>('admin', '/api/admin/media/uploads', { method: 'POST', body: JSON.stringify({ purpose: 'cms.image', contentType: file.type, fileName: file.name.slice(0, 255) }) })}
        confirm={(id) => panelFetch('admin', `/api/admin/media/${id}/confirm`, { method: 'POST' }).then(() => {})}
        onUploaded={onUploaded}
        onRemove={onRemove}
      />
      {error && <p role="alert" className="text-caption text-danger">{error}</p>}
    </div>
  );
}
