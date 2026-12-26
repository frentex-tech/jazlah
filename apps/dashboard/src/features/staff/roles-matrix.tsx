'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useState } from 'react';
import { BackButton } from '@/components/shell/back-button';
import { PageHeader } from '@/components/shell/page-header';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { InputField } from '@/components/ui/form-field';
import { Skeleton } from '@/components/ui/skeleton';
import { StateCard } from '@/components/ui/state-card';
import { toast } from '@/components/ui/toast';
import { nameOf } from '@/features/orders/format';
import { ApiError, failedState, NOT_IMPLEMENTED, panelFetch, PERMISSION_DENIED } from '@/lib/panel-fetch';
import { StaffTabs } from './staff-tabs';
import { AREAS, changedRoles, type Area, type Role, type RolePage } from './types';

/**
 * ADM-DSH-1: «مصفوفة الصلاحيات» (135:60566 and its states 135:60875 loading, 135:61066 error, 135:61302 not allowed):
 * one row per area, one column per role. «حفظ التغييرات» sends each changed role; «تراجع» restores the saved matrix. The
 * owner role has every area and cannot change (its column is shown checked and disabled).
 */
export function RolesMatrix() {
  const t = useTranslations('roles');
  const ts = useTranslations('state');
  const locale = useLocale();
  const [roles, setRoles] = useState<Role[] | 'loading' | 'error' | 'denied' | 'soon'>('loading');
  const [draft, setDraft] = useState<Record<string, Area[]>>({});
  const [saving, setSaving] = useState(false);
  const [adding, setAdding] = useState<{ ar: string; en: string } | null>(null);
  const [shown, setShown] = useState(false);

  const load = useCallback(async () => {
    setRoles('loading');
    try {
      const r = (await panelFetch<RolePage>('admin', '/api/admin/roles')).items;
      setRoles(r);
      setDraft(Object.fromEntries(r.map((x) => [x.id, x.permissions])));
    } catch (e) {
      setRoles(failedState(e));
    }
  }, []);
  useEffect(() => void load(), [load]);

  const fail = (e: unknown) => {
    const code = e instanceof ApiError ? e.code : '';
    toast('error', code === NOT_IMPLEMENTED ? ts('soon.toast') : code === PERMISSION_DENIED ? t('denied') : code === 'PERMISSION_NOT_HELD' ? t('notHeld') : code === 'ROLE_SELF_CHANGE' ? t('selfRole') : code === 'TARGET_ABOVE_YOU' ? t('aboveYou') : t('failed'));
  };
  const changes = typeof roles === 'object' ? changedRoles(roles, draft) : [];

  async function save() {
    setSaving(true);
    try {
      for (const c of changes) await panelFetch<Role>('admin', `/api/admin/roles/${c.id}`, { method: 'PATCH', body: JSON.stringify({ permissions: c.permissions }) });
      toast('success', t('saved'));
      await load();
    } catch (e) {
      fail(e);
      void load(); // the roles saved before the failure stay saved: show what the server has
    } finally {
      setSaving(false);
    }
  }
  const nameErrors = adding && { ar: adding.ar.trim().length < 2, en: adding.en.trim().length < 2 };
  async function addRole() {
    setShown(true);
    if (!adding || nameErrors!.ar || nameErrors!.en) return;
    setSaving(true);
    try {
      await panelFetch<Role>('admin', '/api/admin/roles', { method: 'POST', body: JSON.stringify({ name: { ar: adding.ar.trim(), en: adding.en.trim() }, permissions: [] }) });
      toast('success', t('added'));
      setAdding(null);
      setShown(false);
      await load();
    } catch (e) {
      fail(e);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <PageHeader breadcrumb={t('breadcrumb')} title={t('title')} actions={typeof roles === 'object' && <Button onClick={() => setAdding({ ar: '', en: '' })}>{t('new')}</Button>} />
      <StaffTabs current="roles" />
      {roles === 'loading' && (
        <div role="status" aria-label={t('loading')} className="w-full">
          <Skeleton className="h-[480px] w-full" />
        </div>
      )}
      {roles === 'error' && <StateCard kind="error" title={t('error.title')} body={t('error.body')} action={<Button onClick={() => void load()}>{ts('error.action')}</Button>} />}
      {roles === 'denied' && <StateCard kind="denied" title={ts('denied.title')} body={ts('denied.body')} action={<BackButton label={ts('denied.action')} panel="admin" />} />}
      {roles === 'soon' && <StateCard kind="soon" title={ts('soon.title')} body={ts('soon.body')} />}
      {typeof roles === 'object' && (
        <>
          <div className="w-full overflow-x-auto rounded-md border border-line bg-paper">
            <table className="w-full xl:min-w-max max-xl:block border-collapse text-body-m text-ink">
              <caption className="sr-only">{t('title')}</caption>
              <thead className="max-xl:sr-only">
                <tr className="h-12 bg-sand text-label-m">
                  <th scope="col" className="sticky start-0 bg-sand px-s24 text-start">{t('area')}</th>
                  {roles.map((r) => (
                    <th key={r.id} scope="col" className="px-s16 text-center">{nameOf(r.name, locale)}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="max-xl:block">
                {AREAS.map((a) => (
                  <tr key={a} className="border-t border-line xl:h-14 max-xl:grid max-xl:grid-cols-2 max-xl:gap-x-s12 max-xl:p-s12">
                    <th scope="row" className="bg-paper text-start xl:sticky xl:start-0 xl:px-s24 xl:font-normal max-xl:col-span-2">{t(`areas.${a}`)}</th>
                    {roles.map((r) => {
                      const on = r.isOwner || (draft[r.id] ?? []).includes(a);
                      return (
                        <td key={r.id} className="relative xl:px-s16 xl:text-center max-xl:flex max-xl:items-center max-xl:[&>label]:absolute max-xl:[&>label]:inset-0 max-xl:[&>label]:justify-start">
                          <span aria-hidden className="pointer-events-none flex min-h-11 items-center ps-s32 text-label-m xl:hidden">{nameOf(r.name, locale)}</span>
                          <Checkbox
                            hideLabel
                            label={t('cell', { role: nameOf(r.name, locale), area: t(`areas.${a}`) })}
                            checked={on}
                            disabled={r.isOwner || saving}
                            onChange={(v) => setDraft((d) => ({ ...d, [r.id]: v ? [...(d[r.id] ?? []), a] : (d[r.id] ?? []).filter((x) => x !== a) }))}
                          />
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="sticky bottom-0 z-10 flex w-full flex-wrap items-center gap-s12 border-t border-line bg-paper py-s12">
            <Button size="S" loading={saving} disabled={!changes.length} onClick={() => void save()}>{t('save')}</Button>
            <Button size="S" variant="ghost" disabled={!changes.length || saving} onClick={() => setDraft(Object.fromEntries(roles.map((x) => [x.id, x.permissions])))}>{t('revert')}</Button>
            {changes.length > 0 && <span className="text-body-m text-ink-2">{t('pending', { count: changes.length })}</span>}
          </div>
        </>
      )}
      <ConfirmDialog wide open={!!adding} onOpenChange={(o) => !o && !saving && (setAdding(null), setShown(false))} title={t('newTitle')} body={t('newBody')} confirmLabel={t('add')} loading={saving} onConfirm={() => void addRole()}>
        {adding && (
          <>
            <InputField label={t('nameAr')} maxLength={40} value={adding.ar} error={shown && nameErrors!.ar ? t('nameError') : undefined} onChange={(e) => setAdding({ ...adding, ar: e.target.value })} />
            <InputField label={t('nameEn')} maxLength={40} dir="ltr" value={adding.en} error={shown && nameErrors!.en ? t('nameError') : undefined} onChange={(e) => setAdding({ ...adding, en: e.target.value })} />
          </>
        )}
      </ConfirmDialog>
    </>
  );
}
