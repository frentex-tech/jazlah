'use client';

import { DotsThree } from '@phosphor-icons/react';
import type { ColumnDef } from '@tanstack/react-table';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { BackButton } from '@/components/shell/back-button';
import { PageHeader } from '@/components/shell/page-header';
import { PanelLoading } from '@/components/shell/panel-loading';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { DataTable } from '@/components/ui/data-table';
import { FormField, InputField } from '@/components/ui/form-field';
import { PhoneInput } from '@/components/ui/phone-input';
import { Select } from '@/components/ui/select';
import { StateCard } from '@/components/ui/state-card';
import { Switch } from '@/components/ui/switch';
import { toast } from '@/components/ui/toast';
import { nameOf } from '@/features/orders/format';
import { dayOf, timeOf } from '@/lib/date';
import { ApiError, failedState, NOT_IMPLEMENTED, panelFetch, PERMISSION_DENIED } from '@/lib/panel-fetch';
import { toE164 } from '@/lib/phone';
import { StaffTabs } from './staff-tabs';
import type { Role, RolePage, StaffMember, StaffPage } from './types';

type Invite = { name: string; phone: string; roleId: string };
const EMPTY: Invite = { name: '', phone: '', roleId: '' };

/** «اليوم 9:12 ص», or the date and time; «—» for never. */
export function lastSeen(iso: string | null, locale: string, today: string, t: (k: string, v: Record<string, string>) => string) {
  if (!iso) return '—';
  return dayOf(iso, locale) === today ? t('today', { time: timeOf(iso, locale) }) : `${dayOf(iso, locale)} · ${timeOf(iso, locale)}`;
}

/**
 * ADM-DSH-1: «الموظفون» (135:59822 and its states 135:59963 loading, 135:60100 empty, 135:60282 error, 135:60424 not
 * allowed). «دعوة موظف» adds one by phone (they sign in with a code); a row opens its role and the active switch.
 * Agreed difference: no export (no API).
 */
export function StaffList() {
  const t = useTranslations('staff');
  const ts = useTranslations('state');
  const locale = useLocale();
  const [cursors, setCursors] = useState<(string | undefined)[]>([undefined]);
  const [data, setData] = useState<StaffPage | 'loading' | 'error' | 'denied' | 'soon'>('loading');
  const [roles, setRoles] = useState<Role[]>([]);
  const [invite, setInvite] = useState<Invite | null>(null);
  const [edit, setEdit] = useState<{ member: StaffMember; roleId: string; isActive: boolean } | null>(null);
  const [shown, setShown] = useState(false);
  const [busy, setBusy] = useState(false);

  const cursor = cursors[cursors.length - 1];
  const load = useCallback(async () => {
    setData('loading');
    try {
      setData(await panelFetch<StaffPage>('admin', `/api/admin/staff${cursor ? `?cursor=${encodeURIComponent(cursor)}` : ''}`));
    } catch (e) {
      setData(failedState(e));
    }
  }, [cursor]);
  useEffect(() => void load(), [load]);
  useEffect(() => {
    panelFetch<RolePage>('admin', '/api/admin/roles').then((p) => setRoles(p.items), () => {});
  }, []);

  const today = dayOf(new Date().toISOString(), locale);
  const columns = useMemo<ColumnDef<StaffMember, unknown>[]>(
    () => [
      { id: 'name', header: t('cols.name'), meta: { width: 270, skeleton: 120 }, cell: ({ row }) => row.original.name },
      { id: 'phone', header: t('cols.phone'), meta: { width: 200, skeleton: 110 }, cell: ({ row }) => <bdi dir="ltr">{row.original.phone}</bdi> },
      { id: 'role', header: t('cols.role'), meta: { width: 200, skeleton: 90 }, cell: ({ row }) => nameOf(row.original.role.name, locale) },
      { id: 'last', header: t('cols.lastSignIn'), meta: { width: 230, skeleton: 100 }, cell: ({ row }) => lastSeen(row.original.lastSignInAt, locale, today, t) },
      { id: 'status', header: t('cols.status'), meta: { width: 130, skeleton: 60 }, cell: ({ row }) => <Badge type={row.original.isActive ? 'success' : 'neutral'}>{t(row.original.isActive ? 'active' : 'inactive')}</Badge> },
    ],
    [t, locale, today],
  );

  function failed(e: unknown, conflict: string) {
    const code = e instanceof ApiError ? e.code : '';
    toast('error', code === NOT_IMPLEMENTED ? ts('soon.toast') : code === PERMISSION_DENIED ? t('denied') : code === 'STAFF_ALREADY_EXISTS' ? t('taken') : code === 'STAFF_PHONE_IS_CUSTOMER' ? t('customerPhone') : code === 'STAFF_SELF_CHANGE' ? t('self') : code === 'STAFF_SELF_ROLE_CHANGE' ? t('selfRole') : code === 'TARGET_ABOVE_YOU' ? t('aboveYou') : code === 'ROLE_LOCKED' ? t('lastOwner') : code === 'PERMISSION_NOT_HELD' ? t('notHeld') : t(conflict));
  }

  const inviteErrors = invite && {
    name: invite.name.trim().length < 2 ? t('errors.name') : undefined,
    phone: !toE164(invite.phone) ? t('errors.phone') : undefined,
    roleId: !invite.roleId ? t('errors.role') : undefined,
  };
  async function sendInvite() {
    setShown(true);
    if (!invite || Object.values(inviteErrors!).some(Boolean)) return;
    setBusy(true);
    try {
      await panelFetch<StaffMember>('admin', '/api/admin/staff', { method: 'POST', body: JSON.stringify({ name: invite.name.trim(), phone: toE164(invite.phone), roleId: invite.roleId }) });
      toast('success', t('invited', { name: invite.name.trim() }));
      setInvite(null);
      setShown(false);
      void load();
    } catch (e) {
      failed(e, 'failed');
    } finally {
      setBusy(false);
    }
  }
  async function saveEdit() {
    if (!edit) return;
    const patch = { ...(edit.roleId !== edit.member.role.id && { roleId: edit.roleId }), ...(edit.isActive !== edit.member.isActive && { isActive: edit.isActive }) };
    if (!Object.keys(patch).length) return setEdit(null);
    setBusy(true);
    try {
      await panelFetch<StaffMember>('admin', `/api/admin/staff/${edit.member.id}`, { method: 'PATCH', body: JSON.stringify(patch) });
      toast('success', t('saved'));
      setEdit(null);
      void load();
    } catch (e) {
      failed(e, 'failed');
    } finally {
      setBusy(false);
    }
  }

  const header = (
    <>
      <PageHeader breadcrumb={t('breadcrumb')} title={t('title')} actions={typeof data === 'object' && <Button onClick={() => setInvite(EMPTY)}>{t('invite')}</Button>} />
      <StaffTabs current="staff" />
    </>
  );
  return (
    <>
      {header}
      {data === 'loading' && cursors.length === 1 ? (
        <PanelLoading />
      ) : data === 'denied' ? (
        <StateCard kind="denied" title={ts('denied.title')} body={ts('denied.body')} action={<BackButton label={ts('denied.action')} panel="admin" />} />
      ) : data === 'soon' ? (
        <StateCard kind="soon" title={ts('soon.title')} body={ts('soon.body')} />
      ) : data === 'error' ? (
        <StateCard kind="error" title={t('error.title')} body={t('error.body')} action={<Button onClick={() => void load()}>{ts('error.action')}</Button>} />
      ) : data !== 'loading' && data.items.length === 0 && cursors.length === 1 ? (
        <StateCard kind="search" title={t('empty.title')} body={t('empty.body')} action={<Button onClick={() => setInvite(EMPTY)}>{t('invite')}</Button>} />
      ) : (
        <DataTable
          mobileLabels={['last']}
          mobileCells={{
            name: 'max-lg:order-1 max-lg:col-span-2',
            status: 'max-lg:order-2',
            role: 'max-lg:order-3 max-lg:justify-end',
            phone: 'max-lg:order-4 max-lg:col-span-2',
            last: 'max-lg:order-5 max-lg:col-span-2',
          }}
          inset
          label={t('title')}
          columns={columns}
          data={typeof data === 'object' ? data.items : []}
          status={data === 'loading' ? 'loading' : 'ready'}
          loadingRows={6}
          hasPrev={cursors.length > 1}
          hasNext={typeof data === 'object' && !!data.nextCursor}
          onPrev={() => setCursors(cursors.slice(0, -1))}
          onNext={() => typeof data === 'object' && data.nextCursor && setCursors([...cursors, data.nextCursor])}
          onRowClick={(m) => setEdit({ member: m, roleId: m.role.id, isActive: m.isActive })}
          rowActions={(m) => (
            <button type="button" aria-label={t('edit', { name: m.name })} onClick={() => setEdit({ member: m, roleId: m.role.id, isActive: m.isActive })} className="-m-s8 flex size-11 shrink-0 items-center justify-center rounded-sm text-ink-2">
              <DotsThree size={22} aria-hidden />
            </button>
          )}
        />
      )}

      <ConfirmDialog wide open={!!invite} onOpenChange={(o) => !o && !busy && (setInvite(null), setShown(false))} title={t('inviteTitle')} body={t('inviteBody')} confirmLabel={t('send')} loading={busy} onConfirm={() => void sendInvite()}>
        {invite && (
          <>
            <InputField label={t('name')} maxLength={80} value={invite.name} error={shown ? inviteErrors!.name : undefined} onChange={(e) => setInvite({ ...invite, name: e.target.value })} />
            <PhoneInput label={t('phone')} placeholder="5X XXX XXXX" value={invite.phone} error={shown ? inviteErrors!.phone : undefined} onChange={(phone) => setInvite({ ...invite, phone })} />
            <RoleSelect label={t('role')} roles={roles} value={invite.roleId} error={shown ? inviteErrors!.roleId : undefined} onChange={(roleId) => setInvite({ ...invite, roleId })} />
          </>
        )}
      </ConfirmDialog>

      <ConfirmDialog wide open={!!edit} onOpenChange={(o) => !o && !busy && setEdit(null)} title={edit ? t('edit', { name: edit.member.name }) : ''} body={edit ? `${edit.member.phone}` : undefined} confirmLabel={t('save')} loading={busy} onConfirm={() => void saveEdit()}>
        {edit && (
          <>
            <RoleSelect label={t('role')} roles={roles} value={edit.roleId} onChange={(roleId) => setEdit({ ...edit, roleId })} />
            <Switch label={t('activeSwitch')} checked={edit.isActive} onChange={(isActive) => setEdit({ ...edit, isActive })} />
            {!edit.isActive && edit.member.isActive && <p className="text-body-m text-danger">{t('deactivateNote')}</p>}
          </>
        )}
      </ConfirmDialog>
    </>
  );
}

function RoleSelect({ label, roles, value, error, onChange }: { label: string; roles: Role[]; value: string; error?: string; onChange: (id: string) => void }) {
  const locale = useLocale();
  // A visible label and the dialog's full width, as the other fields (QA U-26).
  return (
    <FormField label={label} error={error}>
      {({ id, describedBy, invalid }) => (
        <Select id={id} field aria-describedby={describedBy} value={value} invalid={invalid} onChange={(e) => onChange(e.target.value)} className="w-full">
          <option value="">{label}</option>
          {roles.map((r) => (
            <option key={r.id} value={r.id}>{nameOf(r.name, locale)}</option>
          ))}
        </Select>
      )}
    </FormField>
  );
}
