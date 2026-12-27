'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { DateTimeInput } from '@/components/ui/date-picker';
import { FormField, InputField } from '@/components/ui/form-field';
import { toast } from '@/components/ui/toast';
import { uploadImage } from '@/features/catalog/client';
import { ApiError, panelFetch } from '@/lib/panel-fetch';
import type { OrdersPanel } from './backend';
import { validateSlaughterTime } from './slaughter-time';
import type { Order } from './types';

export function FreshnessForm({ panel, order }: { panel: OrdersPanel; order: Order }) {
  const t = useTranslations('orderDetail');
  const locale = useLocale();
  const dateFields = useRef<HTMLDivElement>(null);
  const [timeError, setTimeError] = useState<string>();
  const [local, setLocal] = useState('');
  const [file, setFile] = useState<File>();
  const [uploaded, setUploaded] = useState<string>();
  const [savedAt, setSavedAt] = useState<string>();
  const [confirmedTime, setConfirmedTime] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const fixedTime = order.slaughteredAt ?? savedAt ?? order.freshness?.slaughteredAt;

  function confirmSave() {
    const time = fixedTime ? { slaughteredAt: fixedTime } : validateSlaughterTime(local);
    if (time.error) {
      setTimeError(t(time.error));
      dateFields.current?.querySelector<HTMLElement>(local.split('T')[0] ? 'input[type=time]' : 'button')?.focus();
      return;
    }
    setError(undefined);
    setConfirmedTime(time.slaughteredAt);
  }

  async function save() {
    if (!file || busy || !confirmedTime) return;
    const slaughteredAt = confirmedTime;
    setConfirmedTime(undefined);
    setBusy(true);
    setError(undefined);
    try {
      const mediaId = uploaded ?? await uploadImage(panel, 'freshness.media', file);
      setUploaded(mediaId);
      await panelFetch(panel, `/api/${panel}/orders/${order.id}/freshness`, {
        method: 'PUT',
        body: JSON.stringify({ slaughteredAt, mediaIds: [mediaId] }),
      });
      setSavedAt(slaughteredAt);
      toast('success', t('freshness.saved'));
    } catch (err) {
      const code = err instanceof ApiError ? err.code : '';
      if (code === 'MEDIA_NOT_FOUND' || code === 'MEDIA_NOT_READY') setUploaded(undefined);
      setError(t(code === 'SLAUGHTER_TIME_INVALID' ? 'slaughter.invalid' :
        code === 'CONFLICT' ? 'freshness.timeConflict' : code === 'ORDER_TRANSITION_NOT_ALLOWED' ? 'toast.conflict' :
          code === 'PERMISSION_DENIED' ? 'freshness.denied' : 'freshness.failed'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <h2 className="text-h3 text-ink">{t('freshness.title')}</h2>
      {fixedTime ? (
        <p className="text-body-m text-ink">
          {t('freshness.recorded', { time: new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Riyadh' }).format(new Date(fixedTime)) })}
        </p>
      ) : (
        <div ref={dateFields}>
          <FormField label={t('slaughter.date')} hint={t('slaughter.hint')} error={timeError}>
            {({ id, describedBy, invalid }) => <DateTimeInput id={id} invalid={invalid} value={local} aria-describedby={describedBy} timeLabel={t('slaughter.time')} defaultTime="" onChange={(value) => { setLocal(value); setTimeError(undefined); }} />}
          </FormField>
        </div>
      )}
      <InputField type="file" label={t('freshness.media')} hint={t('freshness.limits')} accept="image/jpeg,image/png,image/webp,video/mp4,video/quicktime"
        disabled={busy} onChange={(event) => {
          const next = event.target.files?.[0];
          setUploaded(undefined);
          const oversized = !!next && next.size > 30 * 1024 * 1024;
          setFile(oversized ? undefined : next);
          setError(oversized ? t('freshness.limits') : undefined);
        }} />
      {error && <p role="alert" className="text-body-m text-danger">{error}</p>}
      <Button size="S" className="min-h-11" disabled={!file || busy} loading={busy} onClick={confirmSave}>{t('freshness.save')}</Button>
      <ConfirmDialog open={!!confirmedTime} onOpenChange={(open) => !open && setConfirmedTime(undefined)}
        title={t('freshness.confirmTitle', { number: order.number })} body={t('freshness.replaces')} confirmLabel={t('freshness.save')}
        onConfirm={() => void save()} />
    </>
  );
}
