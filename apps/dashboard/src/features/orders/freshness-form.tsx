'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { DateTimeInput } from '@/components/ui/date-picker';
import { FormField, InputField } from '@/components/ui/form-field';
import { toast } from '@/components/ui/toast';
import { uploadImage } from '@/features/catalog/client';
import { ApiError, panelFetch } from '@/lib/panel-fetch';
import type { OrdersPanel } from './backend';
import { slaughterInstant } from './slaughter-time';
import type { Order } from './types';

export function FreshnessForm({ panel, order }: { panel: OrdersPanel; order: Order }) {
  const t = useTranslations('orderDetail');
  const locale = useLocale();
  const [local, setLocal] = useState('');
  const [file, setFile] = useState<File>();
  const [uploaded, setUploaded] = useState<string>();
  const [savedAt, setSavedAt] = useState<string>();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const fixedTime = order.slaughteredAt ?? savedAt ?? order.freshness?.slaughteredAt;

  function confirmSave() {
    if (!(fixedTime ?? slaughterInstant(local))) {
      setError(t(local ? 'slaughter.invalid' : 'slaughter.required'));
      return;
    }
    setError(undefined);
    setConfirming(true);
  }

  async function save() {
    if (!file || busy) return;
    const slaughteredAt = fixedTime ?? slaughterInstant(local);
    if (!slaughteredAt) {
      setError(t(local ? 'slaughter.invalid' : 'slaughter.required'));
      return;
    }
    setConfirming(false);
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
        <FormField label={t('slaughter.date')} hint={t('slaughter.hint')}>
          {({ id, describedBy }) => <DateTimeInput id={id} value={local} aria-describedby={describedBy} timeLabel={t('slaughter.time')} defaultTime="" onChange={setLocal} />}
        </FormField>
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
      <Button size="S" disabled={!file || busy} loading={busy} onClick={confirmSave}>{t('freshness.save')}</Button>
      <ConfirmDialog open={confirming} onOpenChange={setConfirming}
        title={t('freshness.save')} body={t('freshness.replaces')} confirmLabel={t('freshness.save')}
        onConfirm={() => void save()} />
    </>
  );
}
