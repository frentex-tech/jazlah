'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';

export function VendorAdjustmentForm({
  vendorId,
}: {
  vendorId: string;
}) {
  const t = useTranslations('finance');
  const router = useRouter();
  const [type, setType] = useState<'credit' | 'debit'>('credit');
  const [amountSar, setAmountSar] = useState('');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  // Keep one Idempotency-Key per attempt; renew only on success or when inputs change (#749).
  const idempotencyKeyRef = useRef<string>(crypto.randomUUID());

  const renewKey = () => {
    idempotencyKeyRef.current = crypto.randomUUID();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number(amountSar);
    if (!Number.isFinite(parsed) || parsed <= 0 || reason.trim().length < 3) {
      setStatus(t('adjustmentInvalid'));
      return;
    }
    const amountHalalas = Math.round(parsed * 100);
    const typeLabel =
      type === 'credit' ? t('adjustmentCredit') : t('adjustmentDebit');
    if (
      !window.confirm(
        t('adjustmentConfirm', { type: typeLabel, amount: parsed.toFixed(2) }),
      )
    ) {
      return;
    }

    setSubmitting(true);
    setStatus(null);
    try {
      const res = await fetch(`/api/admin/finance/vendors/${vendorId}/adjustments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': idempotencyKeyRef.current,
        },
        body: JSON.stringify({ type, amountHalalas, reason: reason.trim() }),
      });
      if (!res.ok) throw new Error('failed');
      renewKey();
      setAmountSar('');
      setReason('');
      setStatus(t('adjustmentSaved'));
      router.refresh();
    } catch {
      setStatus(t('adjustmentFailed'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="mb-6 rounded-lg border bg-card p-4 space-y-3"
    >
      <h2 className="text-base font-semibold">{t('adjustmentTitle')}</h2>
      <div className="grid gap-3 sm:grid-cols-4">
        <select
          value={type}
          onChange={(e) => {
            setType(e.target.value as 'credit' | 'debit');
            renewKey();
          }}
          className="rounded-md border bg-background px-3 py-2 text-sm"
        >
          <option value="credit">{t('adjustmentCredit')}</option>
          <option value="debit">{t('adjustmentDebit')}</option>
        </select>
        <input
          type="number"
          step="0.01"
          min="0.01"
          required
          value={amountSar}
          onChange={(e) => {
            setAmountSar(e.target.value);
            renewKey();
          }}
          placeholder={t('adjustmentAmount')}
          className="rounded-md border bg-background px-3 py-2 text-sm"
        />
        <input
          type="text"
          required
          minLength={3}
          maxLength={300}
          value={reason}
          onChange={(e) => {
            setReason(e.target.value);
            renewKey();
          }}
          placeholder={t('adjustmentReason')}
          className="rounded-md border bg-background px-3 py-2 text-sm sm:col-span-2"
        />
      </div>
      <div className="flex items-center justify-between gap-3">
        {status ? (
          <p className="text-xs text-muted-foreground">{status}</p>
        ) : (
          <span />
        )}
        <button
          type="submit"
          disabled={submitting}
          className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50"
        >
          {submitting ? t('adjustmentSaving') : t('adjustmentSubmit')}
        </button>
      </div>
    </form>
  );
}
