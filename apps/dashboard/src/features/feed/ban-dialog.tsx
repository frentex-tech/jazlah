'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { FormField, fieldClass } from '@/components/ui/form-field';
import { cn } from '@/lib/utils';
import { NOTE_MAX } from './types';

/** «حظر {name}» (53-FED-DES-1, report detail «Block dialog»): a required reason, 1–500 characters (moderation.md §5.5). */
export function BanDialog({ open, name, busy, onConfirm, onClose }: {
  open: boolean;
  name: string;
  busy?: boolean;
  onConfirm: (reason: string) => void;
  onClose: () => void;
}) {
  const t = useTranslations('feed.dialogs.ban');
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string>();
  useEffect(() => {
    if (!open) return;
    setReason('');
    setError(undefined);
  }, [open]);

  const confirm = () => {
    const r = reason.trim();
    if (!r || r.length > NOTE_MAX) return setError(t('required'));
    if (!busy) onConfirm(r);
  };

  return (
    <ConfirmDialog wide destructive open={open} onOpenChange={(v) => !v && !busy && onClose()} title={t('title', { name })} body={t('body')}
      confirmLabel={t('confirm')} cancelLabel={t('cancel')} loading={busy} onConfirm={confirm}>
      <FormField label={t('reason')} hint={t('hint')} error={error}>
        {({ id, describedBy, invalid }) => (
          <textarea id={id} rows={3} maxLength={NOTE_MAX} aria-describedby={describedBy} aria-invalid={invalid || undefined} value={reason}
            onChange={(e) => { setReason(e.target.value); setError(undefined); }} className={cn(fieldClass(invalid), 'h-auto py-s12')} />
        )}
      </FormField>
    </ConfirmDialog>
  );
}
