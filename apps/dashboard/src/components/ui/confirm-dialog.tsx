'use client';

import * as Dialog from '@radix-ui/react-dialog';
import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { cn } from '@/lib/utils';
import { Button } from './button';

// Figma DS «Dialog» (16:579): default and destructive. `children` (a form field) go between the text and the buttons;
// `wide` makes it 520, as in the review dialogs with a field (131:19351); the category dialog (131:21038) has no body.
/** Centred from 640px; below that a sheet along the bottom edge, full width, scrolling when its form is taller than the screen. */
export const sheet =
  'max-sm:inset-x-0 max-sm:bottom-0 max-sm:max-h-[92dvh] max-sm:overflow-y-auto max-sm:rounded-t-lg sm:start-1/2 sm:top-1/2 sm:-translate-y-1/2 sm:rounded-lg sm:ltr:-translate-x-1/2 sm:rtl:translate-x-1/2';

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  body,
  confirmLabel,
  cancelLabel,
  destructive,
  loading,
  disabled,
  onConfirm,
  children,
  wide,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  body?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  loading?: boolean;
  /** The confirm waits for a choice in `children` (a slot, say). */
  disabled?: boolean;
  onConfirm: () => void;
  children?: React.ReactNode;
  wide?: boolean;
}) {
  const t = useTranslations('dialog');
  const content = useRef<HTMLDivElement>(null);
  const [attempt, setAttempt] = useState(0);
  // Wait for React to commit field errors, including a response from an async save.
  useEffect(() => {
    if (open && attempt && !loading) {
      content.current?.querySelector<HTMLElement>(':is([aria-invalid="true"], [data-invalid="true"]):not(:disabled)')?.focus();
    }
  }, [attempt, loading, open]);
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-scrim/55" />
        <Dialog.Content ref={content} {...(!body && { 'aria-describedby': undefined })} className={cn('fixed z-50 flex flex-col gap-s16 border border-line bg-paper p-s16 sm:p-s24 overscroll-contain [overflow-wrap:anywhere] [&>*]:shrink-0 shadow-float sm:max-h-[90dvh] sm:overflow-y-auto', sheet, wide ? 'sm:w-[520px]' : 'sm:w-[360px]')}>
          <Dialog.Title aria-label={title} className="font-display text-h2 text-ink">
            {title.split(/(JZ-\d{6}-\d{4})/g).map((part, index) =>
              index % 2 ? <bdi key={index} dir="ltr" className="whitespace-nowrap">{part}</bdi> : part,
            )}
          </Dialog.Title>
          {body && <Dialog.Description className="text-body-m text-ink-2">{body}</Dialog.Description>}
          {children}
          <div className="sticky -bottom-s16 flex gap-s12 bg-paper py-s8 sm:-bottom-s24">
            <Button variant={destructive ? 'danger' : 'primary'} className="h-auto min-h-11 min-w-0 flex-1 whitespace-normal px-s12 py-s8" loading={loading} disabled={disabled} onClick={() => {
                setAttempt((previous) => previous + 1);
                onConfirm();
              }}>
              {confirmLabel ?? (destructive ? t('delete') : t('confirm'))}
            </Button>
            <Dialog.Close asChild>
              <Button variant="secondary" className="h-auto min-h-11 min-w-0 flex-1 whitespace-normal px-s12 py-s8">
                {cancelLabel ?? t('cancel')}
              </Button>
            </Dialog.Close>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
