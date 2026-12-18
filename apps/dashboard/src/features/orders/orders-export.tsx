'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { DatePicker } from '@/components/ui/date-picker';
import { toast } from '@/components/ui/toast';
import { addDays, riyadhToday } from '@/lib/date';
import { ApiError, NOT_IMPLEMENTED, panelFetch, PERMISSION_DENIED } from '@/lib/panel-fetch';
import { EXPORT_MAX_DAYS, exportRangeError, type OrderStatus, withBom } from './types';

/** Saves text as a file through a temporary link (the browser's download). */
function save(fileName: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: fileName });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * «تصدير» of the admin orders (ADM-DSH-2; no frame for the dialog): the orders placed on a range of Riyadh days (at most
 * 31), with the list's status and store filters, saved as the API's CSV (UTF-8 BOM, so Excel shows Arabic).
 */
export function ExportDialog({ open, onOpenChange, status, vendorId }: { open: boolean; onOpenChange: (o: boolean) => void; status: OrderStatus | ''; vendorId: string }) {
  const t = useTranslations('orders.exportDialog');
  const ts = useTranslations('state');
  const [from, setFrom] = useState(() => addDays(riyadhToday(), -6));
  const [to, setTo] = useState(() => riyadhToday());
  const [busy, setBusy] = useState(false);
  const range = exportRangeError(from, to);

  async function run() {
    if (range || busy) return;
    setBusy(true);
    try {
      const q = new URLSearchParams({ from, to, ...(status && { status }), ...(vendorId && { vendorId }) });
      const r = await panelFetch<{ fileName: string; content: string }>('admin', `/api/admin/orders/export?${q}`);
      save(r.fileName, withBom(r.content));
      onOpenChange(false);
      toast('success', t('done'));
    } catch (e) {
      const code = e instanceof ApiError ? e.code : '';
      toast('error', code === NOT_IMPLEMENTED ? ts('soon.toast') : code === PERMISSION_DENIED ? ts('denied.title') : t(code === 'VALIDATION_FAILED' ? 'errors.maxRange' : 'failed', { max: EXPORT_MAX_DAYS }));
    } finally {
      setBusy(false);
    }
  }

  return (
    <ConfirmDialog open={open} onOpenChange={(o) => !busy && onOpenChange(o)} title={t('title')} body={t('body', { max: EXPORT_MAX_DAYS })} confirmLabel={t('confirm')} loading={busy} onConfirm={() => void run()}>
      <div className="grid grid-cols-2 gap-s12 max-md:grid-cols-1">
        <div className="flex flex-col gap-s8">
          <span className="text-label-m text-ink-2">{t('from')}</span>
          <DatePicker aria-label={t('from')} value={from} onChange={setFrom} className="w-full" />
        </div>
        <div className="flex flex-col gap-s8">
          <span className="text-label-m text-ink-2">{t('to')}</span>
          <DatePicker aria-label={t('to')} value={to} onChange={setTo} min={from} invalid={!!range} className="w-full" />
        </div>
      </div>
      {range && <p role="alert" className="text-body-m text-danger">{t(`errors.${range}`, { max: EXPORT_MAX_DAYS })}</p>}
    </ConfirmDialog>
  );
}
