'use client';

import type { ColumnDef } from '@tanstack/react-table';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BackButton } from '@/components/shell/back-button';
import { PageHeader } from '@/components/shell/page-header';
import { PanelLoading } from '@/components/shell/panel-loading';
import { Button } from '@/components/ui/button';
import { DataTable } from '@/components/ui/data-table';
import { DatePicker } from '@/components/ui/date-picker';
import { FiltersBar } from '@/components/ui/filters-bar';
import { Select } from '@/components/ui/select';
import { StateCard } from '@/components/ui/state-card';
import { RowLink } from '@/components/ui/row-link';
import { dateOf } from '@/features/orders/format';
import { useRouter } from '@/i18n/navigation';
import { dayOf, timeOf } from '@/lib/date';
import { failedState, panelFetch } from '@/lib/panel-fetch';
import { AUDIT_ACTIONS, actionLabel, entityLabel } from './audit-labels';
import type { AuditEntry, AuditPage, StaffPage } from './types';
import { useCan } from '@/features/staff/me-context';


/**
 * ADM-DSH-1: «سجل التدقيق» (135:61502 and its states 135:61660 loading, 135:61822 empty, 135:62029 error, 135:62196 not
 * allowed). Agreed differences: the filters are staff member, action and date (the frame's store and payment method
 * belong to orders), and no export (no API). A row opens the change diff.
 */
export function AuditLog() {
  const t = useTranslations('audit');
  const ts = useTranslations('state');
  const locale = useLocale();
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [q, setQ] = useState('');
  const [actorId, setActorId] = useState('');
  const [action, setAction] = useState('');
  const [from, setFrom] = useState('');
  const [staff, setStaff] = useState<StaffPage['items']>([]);
  const people = useCan('staff'); // without it the staff filter is hidden, not refused (QA U-22)
  const [paging, setPaging] = useState<{ key: string; cursors: (string | undefined)[] }>({ key: '', cursors: [undefined] });
  const [data, setData] = useState<AuditPage | 'loading' | 'error' | 'denied' | 'soon'>('loading');

  useEffect(() => {
    const id = setTimeout(() => setQ(search.trim().slice(0, 64)), 300);
    return () => clearTimeout(id);
  }, [search]);
  useEffect(() => {
    if (people) panelFetch<StaffPage>('admin', '/api/admin/staff').then((p) => setStaff(p.items), () => {});
  }, [people]);
  const key = `${actorId}|${action}|${from}|${q}`;
  const cursors = paging.key === key ? paging.cursors : [undefined];
  const setCursors = (next: (string | undefined)[]) => setPaging({ key, cursors: next });
  const cursor = cursors[cursors.length - 1];
  const latest = useRef(0);
  const load = useCallback(async () => {
    const req = ++latest.current;
    setData('loading');
    const query = new URLSearchParams({ ...(actorId && { actorId }), ...(action && { action }), ...(from && { from }), ...(q && { q }), ...(cursor && { cursor }) });
    try {
      const p = await panelFetch<AuditPage>('admin', `/api/admin/audit-log?${query}`);
      if (req === latest.current) setData(p);
    } catch (e) {
      if (req === latest.current) setData(failedState(e));
    }
  }, [actorId, action, from, q, cursor]);
  useEffect(() => void load(), [load]);

  const columns = useMemo<ColumnDef<AuditEntry, unknown>[]>(
    () => [
      { id: 'at', header: t('cols.at'), meta: { width: 230, skeleton: 140 }, cell: ({ row }) => `${dayOf(row.original.at, locale)} · ${timeOf(row.original.at, locale)}` },
      { id: 'actor', header: t('cols.actor'), meta: { width: 200, skeleton: 100 }, cell: ({ row }) => row.original.actor?.name ?? t('system') },
      {
        id: 'action',
        header: t('cols.action'),
        meta: { width: 220, skeleton: 110 },
        cell: ({ row: { original: e } }) => <RowLink href={`/admin/audit-log/${e.id}`} className="text-body-m text-ember">{actionLabel(t, e.action)}</RowLink>,
      },
      { id: 'entity', header: t('cols.entity'), meta: { width: 240, skeleton: 110 }, cell: ({ row }) => row.original.entity.label ?? entityLabel(t, row.original.entity.type) },
      { id: 'ip', header: t('cols.ip'), meta: { width: 240, skeleton: 90 }, cell: ({ row }) => <bdi dir="ltr">{row.original.ip ?? '—'}</bdi> },
    ],
    [t, locale],
  );

  const actor = staff.find((s) => s.id === actorId);
  const applied = [
    ...(actorId ? [{ key: 'actor', label: t('chip.actor', { value: actor?.name ?? '' }), onRemove: () => setActorId('') }] : []),
    ...(action ? [{ key: 'action', label: t('chip.action', { value: actionLabel(t, action) }), onRemove: () => setAction('') }] : []),
    ...(from ? [{ key: 'from', label: t('chip.from', { value: dateOf(from, locale) }), onRemove: () => setFrom('') }] : []),
  ];
  const filtered = applied.length > 0 || q !== '';
  const clear = () => {
    setSearch('');
    setActorId('');
    setAction('');
    setFrom('');
  };
  const empty = typeof data === 'object' && data.items.length === 0 && cursors.length === 1 && !data.nextCursor;

  return (
    <>
      <PageHeader breadcrumb={t('breadcrumb')} title={t('title')} />
      {data === 'loading' && paging.key === '' && !filtered ? (
        <PanelLoading />
      ) : data === 'denied' ? (
        <StateCard kind="denied" title={ts('denied.title')} body={ts('denied.body')} action={<BackButton label={ts('denied.action')} panel="admin" />} />
      ) : data === 'soon' ? (
        <StateCard kind="soon" title={ts('soon.title')} body={ts('soon.body')} />
      ) : data === 'error' ? (
        <StateCard kind="error" title={t('error.title')} body={t('error.body')} action={<Button onClick={() => void load()}>{ts('error.action')}</Button>} />
      ) : (
        <>
          <FiltersBar search={search} onSearch={setSearch} searchLabel={t('search')} clearLabel={t('clear')} applied={applied}>
            {people && (
              <Select aria-label={t('actor')} value={actorId} onChange={(e) => setActorId(e.target.value)} className="flex-1">
                <option value="">{t('actor')}</option>
                {staff.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </Select>
            )}
            <Select aria-label={t('action')} value={action} onChange={(e) => setAction(e.target.value)} className="flex-1">
              <option value="">{t('action')}</option>
              {AUDIT_ACTIONS.map((a) => (
                <option key={a} value={a}>{actionLabel(t, a)}</option>
              ))}
            </Select>
            <DatePicker aria-label={t('from')} placeholder={t('from')} value={from} onChange={setFrom} className="shrink-0" />
          </FiltersBar>
          {empty ? (
            <StateCard
              kind="search"
              title={t(filtered ? 'empty.title' : 'empty.noneTitle')}
              body={t(filtered ? 'empty.body' : 'empty.noneBody')}
              action={filtered ? <Button variant="secondary" onClick={clear}>{t('empty.action')}</Button> : undefined}
            />
          ) : (
            <DataTable
              mobileLabels={['ip']}
              mobileCells={{
                action: 'max-lg:order-1 max-lg:col-span-2',
                actor: 'max-lg:order-2',
                entity: 'max-lg:order-3 max-lg:justify-end',
                at: 'max-lg:order-4 max-lg:col-span-2',
                ip: 'max-lg:order-5 max-lg:col-span-2',
              }}
              inset
              label={t('title')}
              columns={columns}
              data={typeof data === 'object' ? data.items : []}
              status={data === 'loading' ? 'loading' : 'ready'}
              loadingRows={7}
              hasPrev={cursors.length > 1}
              hasNext={typeof data === 'object' && !!data.nextCursor}
              onPrev={() => setCursors(cursors.slice(0, -1))}
              onNext={() => typeof data === 'object' && data.nextCursor && setCursors([...cursors, data.nextCursor])}
              onRowClick={(e) => router.push(`/admin/audit-log/${e.id}`)}
            />
          )}
        </>
      )}
    </>
  );
}
