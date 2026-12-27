'use client';

import { ArrowDown, ArrowUp, DotsSixVertical, PencilSimple, Plus, Trash } from '@phosphor-icons/react';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useState } from 'react';
import { BackButton } from '@/components/shell/back-button';
import { PageHeader } from '@/components/shell/page-header';
import { PanelLoading } from '@/components/shell/panel-loading';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { StateCard } from '@/components/ui/state-card';
import { Switch } from '@/components/ui/switch';
import { toast } from '@/components/ui/toast';
import { MarketingTabs } from '@/features/campaigns/marketing-tabs';
import { fieldErrors } from '@/features/catalog/client';
import { cn } from '@/lib/utils';
import { ApiError, failedState, panelFetch } from '@/lib/panel-fetch';
import { ImageField, instantOrNull, LinkField, LinkText, useLinkNames, localOrEmpty, StatusBadge, WindowFields, WindowText } from './parts';
import { linkDraftOf, linkError, linkOf, moved, windowOk, type Banner, type BannerList, type BannerPatch, type LinkDraft } from './types';

/**
 * CMS-DSH-1: «البانرات» (no Figma frame: built from the design system in the marketing pages' pattern). The home banners
 * in display order: drag a card (or use the arrows) to reorder, each saved as its `sortOrder`; schedule, link and switch
 * off. Behind `features.content`.
 */
export function Banners() {
  const t = useTranslations('content.banners');
  const ts = useTranslations('state');
  const [data, setData] = useState<Banner[] | 'loading' | 'error' | 'denied' | 'soon'>('loading');
  const names = useLinkNames(Array.isArray(data) ? data.map((x) => x.link) : []);
  const [editing, setEditing] = useState<Banner | 'new' | null>(null);
  const [deleting, setDeleting] = useState<{ banner: Banner; position: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [dragged, setDragged] = useState<string | null>(null);
  const load = useCallback(async () => {
    setData('loading');
    try {
      setData((await panelFetch<BannerList>('admin', '/api/admin/content/banners')).items);
    } catch (e) {
      setData(failedState(e));
    }
  }, []);
  useEffect(() => void load(), [load]);

  /** Saves the new order: only the banners whose position changed are sent. */
  async function reorder(id: string, to: number) {
    if (!Array.isArray(data)) return;
    const order = moved(data.map((b) => b.id), id, to);
    const byId = new Map(data.map((b) => [b.id, b]));
    const next = order.map((x, i) => ({ ...byId.get(x)!, sortOrder: i }));
    if (next.every((b, i) => b.id === data[i]!.id)) return;
    setData(next);
    setBusy(true);
    try {
      await Promise.all(next.filter((b) => byId.get(b.id)!.sortOrder !== b.sortOrder).map((b) => patch(b.id, { sortOrder: b.sortOrder, isActive: b.isActive })));
      toast('success', t('reordered'));
    } catch {
      toast('error', t('failed'));
      void load();
    } finally {
      setBusy(false);
    }
  }
  const patch = (id: string, body: BannerPatch) => panelFetch<Banner>('admin', `/api/admin/content/banners/${id}`, { method: 'PATCH', body: JSON.stringify(body) });
  async function toggle(b: Banner) {
    try {
      const r = await patch(b.id, { sortOrder: b.sortOrder, isActive: !b.isActive });
      setData((d) => (Array.isArray(d) ? d.map((x) => (x.id === r.id ? r : x)) : d));
    } catch {
      toast('error', t('failed'));
    }
  }
  async function remove(b: Banner) {
    setBusy(true);
    try {
      await panelFetch('admin', `/api/admin/content/banners/${b.id}`, { method: 'DELETE' });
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
      <MarketingTabs current="banners" />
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
        <ol aria-label={t('title')} aria-busy={busy} className="flex flex-col gap-s12">
          {data.map((b, i) => (
            <li
              key={b.id}
              draggable={!busy}
              onDragStart={() => setDragged(b.id)}
              onDragEnd={() => setDragged(null)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => dragged && void reorder(dragged, i)}
              className={cn('flex flex-wrap items-center gap-s16 rounded-md border border-line bg-paper p-s16', dragged === b.id && 'opacity-50')}
              aria-label={t('item', { position: i + 1 })}
            >
              <DotsSixVertical size={20} className="cursor-grab text-ink-2 max-md:hidden" aria-hidden />
              <div className="grid shrink-0 grid-cols-2 gap-s8 max-md:w-full">
                {/* eslint-disable-next-line @next/next/no-img-element -- the API's public CDN URL, shown as is */}
                {[b.imageArUrl, b.imageEnUrl].map((u, k) => (u ? <img key={k} src={u} alt={k ? t('imageEn') : t('imageAr')} className="h-16 w-28 rounded-sm max-md:h-auto max-md:aspect-video max-md:w-full border border-line object-cover" /> : <span key={k} className="h-16 w-28 rounded-sm max-md:h-auto max-md:aspect-video max-md:w-full bg-sand" />))}
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-s4 break-words max-md:basis-full">
                <span className="flex flex-wrap items-center gap-s8"><StatusBadge x={b} /><span className="text-body-m text-ink"><LinkText link={b.link} names={names} /></span></span>
                <span className="text-caption text-ink-2"><WindowText x={b} /></span>
              </div>
              <Switch label={t('active')} hideLabel="mobile" checked={b.isActive} onChange={() => void toggle(b)} />
              <div className="ms-auto flex gap-s4">
                <Button size="S" className="min-h-11 min-w-11" variant="ghost" aria-label={t('up', { position: i + 1 })} disabled={busy || i === 0} onClick={() => void reorder(b.id, i - 1)}><ArrowUp size={18} aria-hidden /></Button>
                <Button size="S" className="min-h-11 min-w-11" variant="ghost" aria-label={t('down', { position: i + 1 })} disabled={busy || i === data.length - 1} onClick={() => void reorder(b.id, i + 1)}><ArrowDown size={18} aria-hidden /></Button>
                <Button size="S" className="min-h-11 min-w-11" variant="secondary" aria-label={t('editFor', { position: i + 1 })} onClick={() => setEditing(b)}><PencilSimple size={18} aria-hidden /></Button>
                <Button size="S" className="min-h-11 min-w-11" variant="secondary" aria-label={t('deleteFor', { position: i + 1 })} onClick={() => setDeleting({ banner: b, position: i + 1 })}><Trash size={18} aria-hidden /></Button>
              </div>
            </li>
          ))}
        </ol>
      )}
      {editing && <BannerDialog names={names} banner={editing === 'new' ? null : editing} nextOrder={Array.isArray(data) ? data.length : 0} onClose={() => setEditing(null)} onSaved={() => (setEditing(null), void load())} />}
      {deleting && (
        <ConfirmDialog open destructive onOpenChange={(o) => !o && !busy && setDeleting(null)} title={t('deleteTitle')} body={t('deleteBody', { position: deleting.position })} loading={busy} onConfirm={() => void remove(deleting.banner)} />
      )}
    </>
  );
}

type Draft = { imageArId: string; imageEnId: string; phoneImageArId: string | null; phoneImageEnId: string | null; link: LinkDraft; startsAt: string; endsAt: string; isActive: boolean };

/** «بانر جديد / تعديل البانر»: both images (Arabic and English), what it opens, when it shows, on or off. */
function BannerDialog({ banner, names, nextOrder, onClose, onSaved }: { banner: Banner | null; names: Record<string, string>; nextOrder: number; onClose: () => void; onSaved: () => void }) {
  const t = useTranslations('content.banners');
  const tl = useTranslations('content');
  const [d, setD] = useState<Draft>(() => ({
    imageArId: banner?.imageArId ?? '', imageEnId: banner?.imageEnId ?? '', phoneImageArId: banner?.phoneImageArId ?? null, phoneImageEnId: banner?.phoneImageEnId ?? null, link: linkDraftOf(banner?.link ?? null),
    startsAt: localOrEmpty(banner?.startsAt ?? null), endsAt: localOrEmpty(banner?.endsAt ?? null), isActive: banner?.isActive ?? true,
  }));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const edit = <K extends keyof Draft>(k: K, v: Draft[K]) => (setD((x) => ({ ...x, [k]: v })), setErrors(({ [k]: _, ...rest }) => rest));

  async function save() {
    const e: Record<string, string> = {};
    if (!d.imageArId) e.imageArId = t('imageRequired');
    if (!d.imageEnId) e.imageEnId = t('imageRequired');
    const le = linkError(d.link);
    if (le) e.link = tl(`link.${le}Required`);
    if (!windowOk(d.startsAt, d.endsAt)) e.endsAt = tl('window.order');
    setErrors(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    const body = { imageArId: d.imageArId, imageEnId: d.imageEnId, phoneImageArId: d.phoneImageArId, phoneImageEnId: d.phoneImageEnId, link: linkOf(d.link), startsAt: instantOrNull(d.startsAt), endsAt: instantOrNull(d.endsAt), isActive: d.isActive, sortOrder: banner?.sortOrder ?? nextOrder };
    try {
      await panelFetch<Banner>('admin', banner ? `/api/admin/content/banners/${banner.id}` : '/api/admin/content/banners', { method: banner ? 'PATCH' : 'POST', body: JSON.stringify(body) });
      toast('success', t(banner ? 'saved' : 'created'));
      onSaved();
    } catch (err) {
      const f = fieldErrors(err);
      const code = err instanceof ApiError ? err.code : '';
      const media = err instanceof ApiError ? (err.details as { mediaId?: string } | undefined)?.mediaId : undefined;
      if (f?.['link.id'] || f?.['link.url'] || f?.link) setErrors({ link: tl(f['link.id'] === 'notFound' ? 'link.unavailable' : 'link.invalid') });
      else if (f?.endsAt) setErrors({ endsAt: tl('window.order') });
      else if (code === 'MEDIA_NOT_FOUND' || code === 'MEDIA_NOT_READY') setErrors({ [(['imageEnId', 'phoneImageArId', 'phoneImageEnId'] as const).find((k) => media && media === d[k]) ?? 'imageArId']: t('imageFailed') });
      else toast('error', t('failed'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <ConfirmDialog open wide onOpenChange={(o) => !o && !busy && onClose()} title={t(banner ? 'editTitle' : 'newTitle')} body={t('dialogBody')} confirmLabel={t(banner ? 'save' : 'create')} loading={busy} onConfirm={() => void save()}>
      <div className="grid gap-s16 sm:grid-cols-2">
        <ImageField label={t('imageAr')} url={banner && d.imageArId === banner.imageArId ? banner.imageArUrl : null} error={errors.imageArId} onUploaded={(id) => edit('imageArId', id)} onRemove={() => edit('imageArId', banner?.imageArId ?? '')} />
        <ImageField label={t('imageEn')} url={banner && d.imageEnId === banner.imageEnId ? banner.imageEnUrl : null} error={errors.imageEnId} onUploaded={(id) => edit('imageEnId', id)} onRemove={() => edit('imageEnId', banner?.imageEnId ?? '')} />
      </div>
      <p className="text-caption text-ink-2">{t('imageSize')} {tl('imageHint')}</p>
      <div className="grid gap-s16 sm:grid-cols-2">
        {(['phoneImageArId', 'phoneImageEnId'] as const).map((key) => (
          <div key={key} className="flex flex-col gap-s8">
            <ImageField label={t(key)} url={banner && d[key] && d[key] === banner[key] ? banner[key === 'phoneImageArId' ? 'phoneImageArUrl' : 'phoneImageEnUrl'] : null} error={errors[key]} onUploaded={(id) => edit(key, id)} onRemove={() => edit(key, banner?.[key] ?? null)} />
            {banner?.[key] && d[key] === banner[key] && <Button variant="ghost" size="S" className="self-start" onClick={() => edit(key, null)}>{t('removePhoneImage')}</Button>}
          </div>
        ))}
      </div>
      <p className="text-caption text-ink-2">{t('phoneImageHint')}</p>
      <LinkField value={d.link} error={errors.link} names={names} onChange={(v) => edit('link', v)} />
      <WindowFields startsAt={d.startsAt} endsAt={d.endsAt} error={errors.endsAt} onChange={(k, v) => edit(k, v)} />
      <Switch label={t('active')} checked={d.isActive} onChange={(v) => edit('isActive', v)} />
    </ConfirmDialog>
  );
}
