'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { DateTimeInput } from '@/components/ui/date-picker';
import { FileUpload, type UploadTicket } from '@/components/ui/file-upload';
import { FormField, InputField } from '@/components/ui/form-field';
import { Select } from '@/components/ui/select';
import { loadAll } from '@/features/catalog/client';
import { instantOf, localOf } from '@/features/coupons/schema';
import { dayOf, timeOf } from '@/lib/date';
import { panelFetch } from '@/lib/panel-fetch';
import { LINK_KINDS, TARGET_KINDS, CMS_IMAGES, type LinkDraft } from './types';

type Named = { id: string; name: { ar: string; en: string } };
type Product = Named & { vendor: { id: string; name: { ar: string; en: string } | null } };
const LISTS = { product: '/api/admin/catalog/products?status=published', category: '/api/admin/catalog/lists/categories', store: '/api/admin/vendors?status=active' } as const;

/**
 * What the picker offers: only what a customer can open (the API refuses the rest with `link.id` notFound), so active
 * categories, active stores, and published products of active stores. GET /v1/admin/products has no store-status filter:
 * the products are matched against the active stores, or all kept when the stores cannot be read (no vendors permission).
 */
async function pickable(kind: (typeof TARGET_KINDS)[number]): Promise<Named[]> {
  if (kind === 'category') return loadAll<Named>('admin', `${LISTS.category}?isActive=true`);
  if (kind === 'store') return loadAll<Named>('admin', LISTS.store);
  const [products, stores] = await Promise.all([loadAll<Product>('admin', LISTS.product), loadAll<Named>('admin', LISTS.store).catch(() => null)]);
  const active = stores && new Set(stores.map((v) => v.id));
  return products.filter((x) => !active || active.has(x.vendor.id));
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

/** The names of the products, categories and stores the links point to, by id, in the page's language: one list read per kind used. */
export function useLinkNames(links: ({ kind: string; id: string | null } | null)[]) {
  const locale = useLocale();
  const [names, setNames] = useState<Record<string, string>>({});
  const kinds = [...new Set(links.flatMap((l) => (l?.id && (TARGET_KINDS as readonly string[]).includes(l.kind) ? [l.kind as (typeof TARGET_KINDS)[number]] : [])))].sort().join(',');
  useEffect(() => {
    if (!kinds) return;
    Promise.all(kinds.split(',').map((k) => loadAll<Named>('admin', LISTS[k as (typeof TARGET_KINDS)[number]]).catch(() => [] as Named[]))).then((lists) =>
      setNames(Object.fromEntries(lists.flat().map((n) => [n.id, locale === 'en' ? n.name.en : n.name.ar]))),
    );
  }, [kinds, locale]);
  return names;
}

/** The link picker: a kind, then the product, category or store, or an https address. */
export function LinkField({ value, onChange, error }: { value: LinkDraft; onChange: (v: LinkDraft) => void; error?: string }) {
  const t = useTranslations('content.link');
  const locale = useLocale();
  const [options, setOptions] = useState<Partial<Record<(typeof TARGET_KINDS)[number], Named[]>>>({});
  const kind = value.kind;
  const tr = (n: { ar: string; en: string }) => (locale === 'en' ? n.en : n.ar);
  // A product with its store: names repeat across stores.
  const label = (o: Named | Product) => ('vendor' in o && o.vendor.name ? `${tr(o.name)} · ${tr(o.vendor.name)}` : tr(o.name));
  const listKind = (TARGET_KINDS as readonly string[]).includes(kind) ? (kind as (typeof TARGET_KINDS)[number]) : null;
  useEffect(() => {
    // shortcut: the picker lists every published product, category and active store (fine for this catalog); add a search when it grows.
    if (listKind && !options[listKind]) pickable(listKind).then((l) => setOptions((o) => ({ ...o, [listKind]: l })), () => {});
  }, [listKind, options]);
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
          {({ id, invalid }) => (
            <Select id={id} field invalid={invalid} value={value.target} onChange={(e) => onChange({ kind, target: e.target.value })}>
              <option value="">{t('pick')}</option>
              {(options[listKind] ?? []).map((o) => <option key={o.id} value={o.id}>{label(o)}</option>)}
            </Select>
          )}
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
