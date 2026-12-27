'use client';

import { PencilSimple, Plus, Trash } from '@phosphor-icons/react';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useState } from 'react';
import { BackButton } from '@/components/shell/back-button';
import { PageHeader } from '@/components/shell/page-header';
import { PanelLoading } from '@/components/shell/panel-loading';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { FormField, InputField, fieldClass } from '@/components/ui/form-field';
import { Select } from '@/components/ui/select';
import { StateCard } from '@/components/ui/state-card';
import { Switch } from '@/components/ui/switch';
import { toast } from '@/components/ui/toast';
import { MarketingTabs } from '@/features/campaigns/marketing-tabs';
import { fieldErrors } from '@/features/catalog/client';
import { ApiError, failedState, panelFetch } from '@/lib/panel-fetch';
import { cn } from '@/lib/utils';
import { ImageField, instantOrNull, LinkField, LinkText, useLinkNames, localOrEmpty, StatusBadge, WindowFields, WindowText } from './parts';
import { AUDIENCES, BODY_MAX, FREQUENCIES, linkDraftOf, linkError, linkOf, TITLE_MAX, windowOk, type LinkDraft, type Popup, type PopupList } from './types';

/**
 * CMS-DSH-1: «النوافذ المنبثقة» (no Figma frame: built from the design system in the marketing pages' pattern). The
 * pop-ups shown when the app opens, newest first: text in both languages, an optional image and button link, how often and
 * to whom, and when. Behind `features.content`.
 */
export function Popups() {
  const t = useTranslations('content.popups');
  const ts = useTranslations('state');
  const locale = useLocale();
  const [data, setData] = useState<Popup[] | 'loading' | 'error' | 'denied' | 'soon'>('loading');
  const names = useLinkNames(Array.isArray(data) ? data.map((x) => x.link) : []);
  const [editing, setEditing] = useState<Popup | 'new' | null>(null);
  const [deleting, setDeleting] = useState<Popup | null>(null);
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    setData('loading');
    try {
      setData((await panelFetch<PopupList>('admin', '/api/admin/content/popups')).items);
    } catch (e) {
      setData(failedState(e));
    }
  }, []);
  useEffect(() => void load(), [load]);

  async function toggle(p: Popup) {
    try {
      const r = await panelFetch<Popup>('admin', `/api/admin/content/popups/${p.id}`, { method: 'PATCH', body: JSON.stringify({ isActive: !p.isActive }) });
      setData((d) => (Array.isArray(d) ? d.map((x) => (x.id === r.id ? r : x)) : d));
    } catch {
      toast('error', t('failed'));
    }
  }
  async function remove(p: Popup) {
    setBusy(true);
    try {
      await panelFetch('admin', `/api/admin/content/popups/${p.id}`, { method: 'DELETE' });
      toast('success', t('deleted'));
      setDeleting(null);
      void load();
    } catch {
      toast('error', t('failed'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader breadcrumb={t('breadcrumb')} title={t('title')} actions={Array.isArray(data) && <Button onClick={() => setEditing('new')}><Plus size={18} aria-hidden />{t('new')}</Button>} />
      <MarketingTabs current="popups" />
      {data === 'loading' ? (
        <PanelLoading />
      ) : data === 'denied' ? (
        <StateCard kind="denied" title={ts('denied.title')} body={ts('denied.body')} action={<BackButton label={ts('denied.action')} panel="admin" />} />
      ) : data === 'soon' ? (
        <StateCard kind="soon" title={ts('soon.title')} body={ts('soon.body')} />
      ) : data === 'error' ? (
        <StateCard kind="error" title={t('error')} body={ts('error.body')} action={<Button onClick={() => void load()}>{ts('error.action')}</Button>} />
      ) : data.length === 0 ? (
        <StateCard kind="search" title={t('empty.title')} body={t('empty.body')} action={<Button onClick={() => setEditing('new')}>{t('new')}</Button>} />
      ) : (
        <ul aria-label={t('title')} className="flex flex-col gap-s12">
          {data.map((p) => {
            const title = locale === 'en' ? p.titleEn : p.titleAr;
            return (
              <li key={p.id} aria-label={title} className="flex flex-wrap items-center gap-s16 rounded-md border border-line bg-paper p-s16">
                {/* eslint-disable-next-line @next/next/no-img-element -- the API's public CDN URL, shown as is */}
                {p.imageUrl ? <img src={p.imageUrl} alt="" className="size-16 shrink-0 rounded-sm border border-line object-cover" /> : null}
                <div className="flex min-w-0 flex-1 flex-col gap-s4 break-words max-md:basis-full">
                  <span className="flex flex-wrap items-center gap-s8"><StatusBadge x={p} /><span className="text-label-l text-ink">{title}</span></span>
                  <span className="text-body-m text-ink-2">{locale === 'en' ? p.bodyEn : p.bodyAr}</span>
                  <span className="text-caption text-ink-2">
                    {t(`frequency.${p.frequency}`)} · {t(`audience.${p.audience}`)} · <LinkText link={p.link} names={names} /> · <WindowText x={p} />
                  </span>
                </div>
                <Switch label={t('active')} hideLabel="mobile" checked={p.isActive} onChange={() => void toggle(p)} />
                <div className="ms-auto flex gap-s4">
                  <Button size="S" className="min-h-11 min-w-11" variant="secondary" aria-label={t('editFor', { title })} onClick={() => setEditing(p)}><PencilSimple size={18} aria-hidden /></Button>
                  <Button size="S" className="min-h-11 min-w-11" variant="secondary" aria-label={t('deleteFor', { title })} onClick={() => setDeleting(p)}><Trash size={18} aria-hidden /></Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {editing && <PopupDialog names={names} popup={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSaved={() => (setEditing(null), void load())} />}
      {deleting && <ConfirmDialog open destructive onOpenChange={(o) => !o && !busy && setDeleting(null)} title={t('deleteTitle')} body={t('deleteBody', { title: locale === 'en' ? deleting.titleEn : deleting.titleAr })} loading={busy} onConfirm={() => void remove(deleting)} />}
    </>
  );
}

type Draft = {
  titleAr: string; titleEn: string; bodyAr: string; bodyEn: string; imageId: string | null; link: LinkDraft;
  frequency: Popup['frequency']; audience: Popup['audience']; startsAt: string; endsAt: string; isActive: boolean;
};

function PopupDialog({ popup, names, onClose, onSaved }: { popup: Popup | null; names: Record<string, string>; onClose: () => void; onSaved: () => void }) {
  const t = useTranslations('content.popups');
  const tl = useTranslations('content');
  const [d, setD] = useState<Draft>(() => ({
    titleAr: popup?.titleAr ?? '', titleEn: popup?.titleEn ?? '', bodyAr: popup?.bodyAr ?? '', bodyEn: popup?.bodyEn ?? '', imageId: popup?.imageId ?? null,
    link: linkDraftOf(popup?.link ?? null), frequency: popup?.frequency ?? 'once', audience: popup?.audience ?? 'all',
    startsAt: localOrEmpty(popup?.startsAt ?? null), endsAt: localOrEmpty(popup?.endsAt ?? null), isActive: popup?.isActive ?? true,
  }));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const edit = <K extends keyof Draft>(k: K, v: Draft[K]) => (setD((x) => ({ ...x, [k]: v })), setErrors(({ [k]: _, ...rest }) => rest));

  async function save() {
    const e: Record<string, string> = {};
    for (const k of ['titleAr', 'titleEn'] as const) if (!d[k].trim()) e[k] = t('required');
    for (const k of ['bodyAr', 'bodyEn'] as const) if (!d[k].trim()) e[k] = t('required');
    const le = linkError(d.link);
    if (le) e.link = tl(`link.${le}Required`);
    if (!windowOk(d.startsAt, d.endsAt)) e.endsAt = tl('window.order');
    setErrors(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    const body = {
      titleAr: d.titleAr.trim(), titleEn: d.titleEn.trim(), bodyAr: d.bodyAr.trim(), bodyEn: d.bodyEn.trim(), imageId: d.imageId, link: linkOf(d.link),
      frequency: d.frequency, audience: d.audience, startsAt: instantOrNull(d.startsAt), endsAt: instantOrNull(d.endsAt), isActive: d.isActive,
    };
    try {
      await panelFetch<Popup>('admin', popup ? `/api/admin/content/popups/${popup.id}` : '/api/admin/content/popups', { method: popup ? 'PATCH' : 'POST', body: JSON.stringify(body) });
      toast('success', t(popup ? 'saved' : 'created'));
      onSaved();
    } catch (err) {
      const f = fieldErrors(err);
      const code = err instanceof ApiError ? err.code : '';
      if (f?.['link.id'] || f?.['link.url'] || f?.link) setErrors({ link: tl(f['link.id'] === 'notFound' ? 'link.unavailable' : 'link.invalid') });
      else if (f?.endsAt) setErrors({ endsAt: tl('window.order') });
      else if (code === 'MEDIA_NOT_FOUND' || code === 'MEDIA_NOT_READY') setErrors({ imageId: t('imageFailed') });
      else toast('error', t('failed'));
    } finally {
      setBusy(false);
    }
  }

  const area = (k: 'bodyAr' | 'bodyEn', dir: 'rtl' | 'ltr') => (
    <FormField label={t(k)} hint={t('bodyHint', { max: BODY_MAX })} error={errors[k]}>
      {({ id, describedBy, invalid }) => (
        <textarea id={id} dir={dir} rows={3} maxLength={BODY_MAX} aria-describedby={describedBy} aria-invalid={invalid || undefined} value={d[k]} onChange={(e) => edit(k, e.target.value)} className={cn(fieldClass(invalid), 'h-auto py-s12')} />
      )}
    </FormField>
  );
  return (
    <ConfirmDialog open wide onOpenChange={(o) => !o && !busy && onClose()} title={t(popup ? 'editTitle' : 'newTitle')} body={t('dialogBody')} confirmLabel={t(popup ? 'save' : 'create')} loading={busy} onConfirm={() => void save()}>
      <InputField label={t('titleAr')} maxLength={TITLE_MAX} value={d.titleAr} error={errors.titleAr} onChange={(e) => edit('titleAr', e.target.value)} />
      <InputField label={t('titleEn')} dir="ltr" maxLength={TITLE_MAX} value={d.titleEn} error={errors.titleEn} onChange={(e) => edit('titleEn', e.target.value)} />
      {area('bodyAr', 'rtl')}
      {area('bodyEn', 'ltr')}
      <ImageField label={t('image')} url={popup && d.imageId === popup.imageId ? popup.imageUrl : null} error={errors.imageId} onUploaded={(id) => edit('imageId', id)} onRemove={() => edit('imageId', null)} />
      {d.imageId && <Button variant="ghost" size="S" className="self-start" onClick={() => edit('imageId', null)}>{t('removeImage')}</Button>}
      <LinkField value={d.link} error={errors.link} names={names} onChange={(v) => edit('link', v)} />
      <div className="grid gap-s16 sm:grid-cols-2">
        <FormField label={t('frequency.label')}>
          {({ id }) => (
            <Select id={id} field value={d.frequency} onChange={(e) => edit('frequency', e.target.value as Draft['frequency'])}>
              {FREQUENCIES.map((f) => <option key={f} value={f}>{t(`frequency.${f}`)}</option>)}
            </Select>
          )}
        </FormField>
        <FormField label={t('audience.label')}>
          {({ id }) => (
            <Select id={id} field value={d.audience} onChange={(e) => edit('audience', e.target.value as Draft['audience'])}>
              {AUDIENCES.map((a) => <option key={a} value={a}>{t(`audience.${a}`)}</option>)}
            </Select>
          )}
        </FormField>
      </div>
      <WindowFields startsAt={d.startsAt} endsAt={d.endsAt} error={errors.endsAt} onChange={(k, v) => edit(k, v)} />
      <Switch label={t('active')} checked={d.isActive} onChange={(v) => edit('isActive', v)} />
    </ConfirmDialog>
  );
}
