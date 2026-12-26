'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { Chip } from '@/components/ui/chip';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { FormField, fieldClass } from '@/components/ui/form-field';
import { cn } from '@/lib/utils';
import { NOTE_MAX, REMOVAL_CODES, type RemovalCode, type RemoveBody, noteFor } from './types';

/**
 * «إزالة إعلان «…»» (53-FED-DES-1, listings «Remove dialog»): a reason chip and a note for the owner. The chips are the
 * contract's six removal codes (moderation.md §3.5), not the frame's three samples; the note is required with `other`.
 */
export function RemoveDialog({ open, kind, title, owner, busy, onConfirm, onClose }: {
  open: boolean;
  kind: 'listing' | 'request';
  title: string;
  /** Left out when the owner's name isn't known (a conversation report, or no name): the body then says «صاحب الإعلان». */
  owner?: string;
  busy?: boolean;
  onConfirm: (body: RemoveBody) => void;
  onClose: () => void;
}) {
  const t = useTranslations('feed.dialogs.remove');
  const tr = useTranslations('feed.removal');
  const tf = useTranslations('feed');
  const [code, setCode] = useState<RemovalCode | null>(null);
  const [note, setNote] = useState('');
  const [error, setError] = useState<string>();
  useEffect(() => {
    if (!open) return;
    setCode(null);
    setNote('');
    setError(undefined);
  }, [open]);

  const confirm = () => {
    if (!code || busy) return;
    const n = noteFor(code, note);
    if (n.missing) return setError(tf('noteRequired'));
    onConfirm({ reasonCode: code, note: n.note });
  };

  return (
    <ConfirmDialog wide destructive open={open} onOpenChange={(v) => !v && !busy && onClose()} title={t('title', { kind, title })} body={owner ? t('body', { kind, owner }) : t('bodyNoOwner', { kind })}
      confirmLabel={t('confirm', { kind })} cancelLabel={t('cancel')} loading={busy} disabled={!code} onConfirm={confirm}>
      <div role="group" aria-label={t('reasons')} className="flex flex-wrap gap-s8">
        {REMOVAL_CODES.map((c) => (
          <Chip key={c} selected={code === c} onClick={() => { setCode(c); setError(undefined); }}>{tr(c)}</Chip>
        ))}
      </div>
      <FormField label={t('note', { kind })} hint={t('noteHint', { kind })} error={error}>
        {({ id, describedBy, invalid }) => (
          <textarea id={id} rows={3} maxLength={NOTE_MAX} aria-describedby={describedBy} aria-invalid={invalid || undefined} value={note}
            onChange={(e) => { setNote(e.target.value); setError(undefined); }} className={cn(fieldClass(invalid), 'h-auto py-s12')} />
        )}
      </FormField>
    </ConfirmDialog>
  );
}
