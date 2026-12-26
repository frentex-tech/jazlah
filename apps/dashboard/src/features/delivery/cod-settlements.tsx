'use client';

import type { ColumnDef } from '@tanstack/react-table';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { BackButton } from '@/components/shell/back-button';
import { PageHeader } from '@/components/shell/page-header';
import { PanelLoading } from '@/components/shell/panel-loading';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { DataTable } from '@/components/ui/data-table';
import { InputField } from '@/components/ui/form-field';
import { StateCard } from '@/components/ui/state-card';
import { toast } from '@/components/ui/toast';
import { Kpi } from '@/features/finance/parts';
import { Link } from '@/i18n/navigation';
import { riyadhToday } from '@/lib/date';
import { sar } from '@/lib/money';
import { failedState, panelFetch } from '@/lib/panel-fetch';
import { DeliveryTabs } from './shipments-list';
import { pendingBatches, shortRef, type CodItem, type CodOutstanding, type CodSettlement } from './types';

/**
 * DLV-DSH-1 «تسويات الدفع عند الاستلام» (135:57024): the delivered cash not settled yet, a batch of it once the courier
 * hands it in («إنشاء تسوية», the API works out its total), and «تأكيد الاستلام» when the money is received. Agreed
 * differences: rows per shipment, not per driver, and no expected/difference columns (the API has no courier totals).
 */
export function CodSettlements() {
  const t = useTranslations('delivery.cod');
  const ts = useTranslations('state');
  const locale = useLocale();
  const [data, setData] = useState<CodOutstanding | 'loading' | 'error' | 'denied' | 'soon'>('loading');
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [creating, setCreating] = useState(false);
  const [settling, setSettling] = useState<string | null>(null);
  const load = useCallback(async () => {
    try {
      setData(await panelFetch<CodOutstanding>('admin', '/api/admin/delivery/cod'));
      setPicked(new Set());
    } catch (e) {
      setData(failedState(e));
    }
  }, []);
  useEffect(() => void load(), [load]);

  const items = typeof data === 'object' ? data.items : [];
  const toggle = (id: string, on: boolean) => setPicked((p) => { const n = new Set(p); if (on) n.add(id); else n.delete(id); return n; });
  const columns = useMemo<ColumnDef<CodItem, unknown>[]>(
    () => [
      {
        id: 'pick',
        header: t('cols.pick'),
        meta: { width: 70, skeleton: 24 },
        cell: ({ row: { original: i } }) => (i.settlementId ? null : <Checkbox hideLabel label={t('pickFor', { ref: shortRef(i.shipmentId) })} checked={picked.has(i.shipmentId)} onChange={(v) => toggle(i.shipmentId, v)} />),
      },
      { id: 'ref', header: t('cols.ref'), meta: { width: 120, skeleton: 80 }, cell: ({ row }) => <bdi dir="ltr">#{shortRef(row.original.shipmentId)}</bdi> },
      { id: 'order', header: t('cols.order'), meta: { width: 120, skeleton: 80 }, cell: ({ row }) => <Link href={`/admin/orders/${row.original.orderId}`} className="text-ember underline-offset-2 hover:underline">{t('openOrder')}</Link> },
      { id: 'amount', header: t('cols.amount'), meta: { width: 140, skeleton: 80 }, cell: ({ row }) => <bdi dir="ltr">{sar(row.original.amountHalalas, locale)}</bdi> },
      { id: 'state', header: t('cols.state'), meta: { width: 170, skeleton: 90 }, cell: ({ row }) => (row.original.settlementId ? <Badge type="warning">{t('pending')}</Badge> : <Badge type="info">{t('held')}</Badge>) },
    ],
    [t, locale, picked],
  );

  const chosen = items.filter((i) => picked.has(i.shipmentId));
  const batches = pendingBatches(items);
  const pendingTotal = batches.reduce((n, b) => n + b.totalHalalas, 0);
  async function settle(id: string) {
    setSettling(id);
    try {
      await panelFetch<CodSettlement>('admin', `/api/admin/delivery/cod/settlements/${id}/settle`, { method: 'POST' });
      toast('success', t('settled'));
      await load();
    } catch {
      toast('error', t('failed'));
    } finally {
      setSettling(null);
    }
  }

  return (
    <>
      <PageHeader breadcrumb={t('breadcrumb')} title={t('title')} actions={typeof data === 'object' && <Button disabled={chosen.length === 0} onClick={() => setCreating(true)}>{t('create')}</Button>} />
      <DeliveryTabs current="cod" />
      {data === 'loading' ? (
        <PanelLoading />
      ) : data === 'denied' ? (
        <StateCard kind="denied" title={ts('denied.title')} body={ts('denied.body')} action={<BackButton label={ts('denied.action')} panel="admin" />} />
      ) : data === 'soon' ? (
        <StateCard kind="soon" title={ts('soon.title')} body={ts('soon.body')} />
      ) : data === 'error' ? (
        <StateCard kind="error" title={ts('error.title')} body={ts('error.body')} action={<Button onClick={() => void load()}>{ts('error.action')}</Button>} />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-s12 tabular-nums max-sm:[&>section:first-child]:col-span-2 sm:grid-cols-3">
            <Kpi label={t('kpi.outstanding')} value={sar(data.totalHalalas, locale)} />
            <Kpi label={t('kpi.pending')} value={sar(pendingTotal, locale)} />
            <Kpi label={t('kpi.held')} value={sar(data.totalHalalas - pendingTotal, locale)} />
          </div>
          {batches.length > 0 && (
            <section aria-labelledby="cod-batches" className="flex flex-col gap-s12 rounded-md border border-line bg-paper p-s20">
              <h2 id="cod-batches" className="text-h3 text-ink">{t('batches')}</h2>
              <ul className="flex flex-col divide-y divide-line">
                {batches.map((b) => (
                  <li key={b.id} aria-label={t('batch', { ref: shortRef(b.id) })} className="flex flex-wrap items-center justify-between gap-s12 py-s12">
                    <span className="text-body-m text-ink"><bdi dir="ltr">#{shortRef(b.id)}</bdi> · <bdi dir="ltr">{sar(b.totalHalalas, locale)}</bdi></span>
                    <Button size="S" variant="secondary" loading={settling === b.id} disabled={!!settling} onClick={() => void settle(b.id)}>{t('settle')}</Button>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {items.length === 0 ? (
            <StateCard kind="orders" title={t('empty.title')} body={t('empty.body')} />
          ) : (
            <DataTable inset mobileCells={{ pick: 'max-lg:order-1', state: 'max-lg:order-2 max-lg:justify-end', ref: 'max-lg:order-3', amount: 'max-lg:order-4 max-lg:justify-end max-lg:font-bold', order: 'max-lg:order-5' }} label={t('title')} columns={columns} data={items} status="ready" hasPrev={false} hasNext={false} onPrev={() => {}} onNext={() => {}} />
          )}
        </>
      )}
      {creating && <CreateDialog items={chosen} onClose={() => setCreating(false)} onDone={() => (setCreating(false), void load())} />}
    </>
  );
}

/** «إنشاء تسوية»: the provider's reference for the handed-in cash and its period; one provider per batch. */
function CreateDialog({ items, onClose, onDone }: { items: CodItem[]; onClose: () => void; onDone: () => void }) {
  const t = useTranslations('delivery.cod');
  const locale = useLocale();
  const [reference, setReference] = useState('');
  const [period, setPeriod] = useState(riyadhToday().slice(0, 7));
  const [shown, setShown] = useState(false);
  const [busy, setBusy] = useState(false);
  const providers = [...new Set(items.map((i) => i.provider))];
  const errors = { reference: reference.trim() ? undefined : t('dialog.required'), period: period.trim() ? undefined : t('dialog.periodRequired') };
  async function save() {
    setShown(true);
    if (errors.reference || errors.period || providers.length !== 1) return;
    setBusy(true);
    try {
      const b = await panelFetch<CodSettlement>('admin', '/api/admin/delivery/cod/settlements', {
        method: 'POST',
        body: JSON.stringify({ provider: providers[0], reference: reference.trim(), period: period.trim(), shipmentIds: items.map((i) => i.shipmentId) }),
      });
      toast('success', t('created', { total: sar(b.totalHalalas, locale) }));
      onDone();
    } catch {
      toast('error', t('createFailed'));
      setBusy(false);
    }
  }
  return (
    <ConfirmDialog
      open
      onOpenChange={(o) => !o && !busy && onClose()}
      title={t('dialog.title')}
      body={providers.length === 1 ? t('dialog.body', { count: items.length, total: sar(items.reduce((n, i) => n + i.amountHalalas, 0), locale) }) : t('dialog.mixed')}
      confirmLabel={t('create')}
      loading={busy}
      onConfirm={() => void save()}
    >
      <InputField label={t('dialog.reference')} hint={t('dialog.referenceHint')} maxLength={100} value={reference} error={shown ? errors.reference : undefined} onChange={(e) => setReference(e.target.value)} autoFocus />
      <InputField label={t('dialog.period')} maxLength={50} dir="ltr" value={period} error={shown ? errors.period : undefined} onChange={(e) => setPeriod(e.target.value)} />
    </ConfirmDialog>
  );
}
