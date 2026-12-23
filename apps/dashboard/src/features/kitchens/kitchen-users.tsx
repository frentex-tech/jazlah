'use client';

import type { ColumnDef } from '@tanstack/react-table';
import { notFound } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { DataTable } from '@/components/ui/data-table';
import { InputField } from '@/components/ui/form-field';
import { PhoneInput } from '@/components/ui/phone-input';
import { StateCard } from '@/components/ui/state-card';
import { toast } from '@/components/ui/toast';
import { fieldErrors } from '@/features/catalog/client';
import { lastSeen } from '@/features/staff/staff-list';
import { dayOf } from '@/lib/date';
import { panelFetch } from '@/lib/panel-fetch';
import { toE164 } from '@/lib/phone';
import { codeOf, failedOf } from './client';
import type { KitchenUser, KitchenUserList } from './contract.tmp';

/**
 * KIT-DSH-1: a kitchen's users (contract §5.3), on its edit page. No Figma frame: built from the DS, as the staff list.
 * «إضافة مستخدم» by name and phone (they sign in with a code); deactivating ends their kitchen sessions. Every action
 * re-reads the list, and `onChanged` the kitchen (its supervisor and users count).
 */
export function KitchenUsers({ kitchenId, onChanged }: { kitchenId: string; onChanged: () => void }) {
  const t = useTranslations('kitchens.form.users');
  const ts = useTranslations('state');
  const locale = useLocale();
  const [data, setData] = useState<KitchenUser[] | 'loading' | 'error' | 'denied' | 'soon' | 'off'>('loading');
  const [adding, setAdding] = useState<{ name: string; phone: string } | null>(null);
  const [errors, setErrors] = useState<{ name?: string; phone?: string }>({});
  const [toggling, setToggling] = useState<KitchenUser | null>(null);
  const [busy, setBusy] = useState(false);

  const base = `/api/admin/kitchens/${kitchenId}/users`;
  const load = useCallback(async () => {
    setData('loading');
    try {
      setData((await panelFetch<KitchenUserList>('admin', base)).items);
    } catch (e) {
      setData(failedOf(e));
    }
  }, [base]);
  useEffect(() => void load(), [load]);

  const today = dayOf(new Date().toISOString(), locale);
  const columns = useMemo<ColumnDef<KitchenUser, unknown>[]>(
    () => [
      { id: 'name', header: t('cols.name'), meta: { width: 200, skeleton: 100 }, cell: ({ row }) => row.original.name },
      { id: 'phone', header: t('cols.phone'), meta: { width: 170, skeleton: 100 }, cell: ({ row }) => <bdi dir="ltr">{row.original.phone}</bdi> },
      { id: 'status', header: t('cols.status'), meta: { width: 120, skeleton: 60 }, cell: ({ row }) => <Badge type={row.original.isActive ? 'success' : 'neutral'}>{t(row.original.isActive ? 'active' : 'inactive')}</Badge> },
      { id: 'last', header: t('cols.lastSignIn'), meta: { width: 220, skeleton: 100 }, cell: ({ row }) => (row.original.lastSignInAt ? lastSeen(row.original.lastSignInAt, locale, today, t) : t('never')) },
      { id: 'invited', header: t('cols.invitedAt'), meta: { width: 160, skeleton: 80 }, cell: ({ row }) => dayOf(row.original.invitedAt, locale) },
      {
        id: 'actions',
        header: () => <span className="sr-only">{t('cols.actions')}</span>,
        meta: { width: 120, skeleton: 60 },
        cell: ({ row: { original: u } }) => (
          <Button size="S" variant="secondary" onClick={() => setToggling(u)}>{t(u.isActive ? 'deactivate' : 'activate')}</Button>
        ),
      },
    ],
    [t, locale, today],
  );

  if (data === 'off') notFound();

  function failed(e: unknown) {
    const code = codeOf(e);
    if (code === 'FEATURE_DISABLED') return setData('off');
    if (code === 'PERMISSION_DENIED') {
      setAdding(null);
      setToggling(null);
      return setData('denied');
    }
    toast('error', code === 'NOT_IMPLEMENTED' ? ts('soon.toast') : t('failed'));
  }

  async function add() {
    if (!adding || busy) return;
    const name = adding.name.trim();
    const phone = toE164(adding.phone);
    const local = { name: name.length < 2 || name.length > 80 ? t('errors.name') : undefined, phone: phone ? undefined : t('errors.phone') };
    setErrors(local);
    if (local.name || local.phone) return;
    setBusy(true);
    try {
      const u = await panelFetch<KitchenUser>('admin', base, { method: 'POST', body: JSON.stringify({ name, phone }) });
      toast('success', t('added', { name: u.name }));
      setAdding(null);
      void load();
      onChanged();
    } catch (e) {
      const code = codeOf(e);
      const fields = fieldErrors(e);
      if (code === 'KITCHEN_ACCESS_ALREADY_HELD') setErrors({ phone: t('errors.heldElsewhere') });
      else if (code === 'STAFF_ALREADY_EXISTS') setErrors({ phone: t('errors.alreadyHere') });
      else if (fields) setErrors({ name: fields.name && t('errors.name'), phone: fields.phone && t('errors.phone') });
      else failed(e);
    } finally {
      setBusy(false);
    }
  }

  async function toggle() {
    if (!toggling || busy) return;
    setBusy(true);
    try {
      const u = await panelFetch<KitchenUser>('admin', `${base}/${toggling.id}`, { method: 'PATCH', body: JSON.stringify({ isActive: !toggling.isActive }) });
      toast('success', t(u.isActive ? 'activated' : 'deactivated', { name: u.name }));
      setToggling(null);
      void load();
      onChanged();
    } catch (e) {
      // Reactivating a phone now active in another kitchen.
      if (codeOf(e) === 'KITCHEN_ACCESS_ALREADY_HELD') toast('error', t('errors.heldElsewhere'));
      else failed(e);
    } finally {
      setBusy(false);
    }
  }

  const open = () => {
    setErrors({});
    setAdding({ name: '', phone: '' });
  };
  return (
    <div className="flex w-full flex-col gap-s16">
      {data === 'denied' ? (
        <StateCard kind="denied" title={ts('denied.title')} body={ts('denied.body')} />
      ) : data === 'soon' ? (
        <StateCard kind="soon" title={ts('soon.title')} body={ts('soon.body')} />
      ) : data === 'error' ? (
        <StateCard kind="error" title={t('loadFailed')} body={ts('error.body')} action={<Button onClick={() => void load()}>{ts('error.action')}</Button>} />
      ) : Array.isArray(data) && !data.length ? (
        <StateCard kind="search" title={t('empty.title')} body={t('empty.body')} action={<Button onClick={open}>{t('add')}</Button>} />
      ) : (
        <>
          <div className="flex justify-end">
            <Button variant="secondary" onClick={open}>{t('add')}</Button>
          </div>
          <DataTable
            inset
            label={t('title')}
            columns={columns}
            data={Array.isArray(data) ? data : []}
            status={data === 'loading' ? 'loading' : 'ready'}
            loadingRows={2}
            hasPrev={false}
            hasNext={false}
            onPrev={() => {}}
            onNext={() => {}}
          />
        </>
      )}

      <ConfirmDialog wide open={!!adding} onOpenChange={(o) => !o && !busy && setAdding(null)} title={t('addTitle')} body={t('addBody')} confirmLabel={t('add')} loading={busy} onConfirm={() => void add()}>
        {adding && (
          <>
            <InputField label={t('name')} maxLength={80} value={adding.name} error={errors.name} onChange={(e) => setAdding({ ...adding, name: e.target.value })} />
            <PhoneInput label={t('phone')} placeholder="5X XXX XXXX" value={adding.phone} error={errors.phone} onChange={(phone) => setAdding({ ...adding, phone })} />
          </>
        )}
      </ConfirmDialog>

      <ConfirmDialog
        open={!!toggling}
        onOpenChange={(o) => !o && !busy && setToggling(null)}
        destructive={toggling?.isActive}
        title={t(toggling?.isActive ? 'deactivateTitle' : 'activateTitle', { name: toggling?.name ?? '' })}
        body={t(toggling?.isActive ? 'deactivateBody' : 'activateBody')}
        confirmLabel={t(toggling?.isActive ? 'deactivate' : 'activate')}
        loading={busy}
        onConfirm={() => void toggle()}
      />
    </div>
  );
}
