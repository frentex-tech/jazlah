'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export function VendorAdjustmentForm({
  vendorId,
  locale,
}: {
  vendorId: string;
  locale: string;
}) {
  const isAr = locale === 'ar';
  const router = useRouter();
  const [type, setType] = useState<'credit' | 'debit'>('credit');
  const [amountSar, setAmountSar] = useState('');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number(amountSar);
    if (!Number.isFinite(parsed) || parsed <= 0 || reason.trim().length < 3) {
      setStatus(
        isAr
          ? 'يرجى إدخال مبلغ صحيح وسبب لا يقل عن 3 أحرف'
          : 'Enter a valid amount and a reason (min 3 chars)',
      );
      return;
    }
    const amountHalalas = Math.round(parsed * 100);
    const confirmMsg = isAr
      ? `تأكيد تسجيل تسوية يدوية (${type === 'credit' ? 'إضافة' : 'خصم'} ${parsed.toFixed(2)} ر.س)؟`
      : `Confirm manual ${type} adjustment of ${parsed.toFixed(2)} SAR?`;
    if (!window.confirm(confirmMsg)) return;

    setSubmitting(true);
    setStatus(null);
    try {
      const res = await fetch(`/api/admin/finance/vendors/${vendorId}/adjustments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': crypto.randomUUID(),
        },
        body: JSON.stringify({ type, amountHalalas, reason: reason.trim() }),
      });
      if (!res.ok) throw new Error('failed');
      setAmountSar('');
      setReason('');
      setStatus(isAr ? 'تم تسجيل التسوية بنجاح' : 'Adjustment recorded');
      router.refresh();
    } catch {
      setStatus(isAr ? 'تعذر تسجيل التسوية' : 'Failed to record adjustment');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="mb-6 rounded-lg border bg-card p-4 space-y-3"
    >
      <h2 className="text-base font-semibold">
        {isAr ? 'تسوية يدوية لحساب التاجر' : 'Manual Vendor Ledger Adjustment'}
      </h2>
      <div className="grid gap-3 sm:grid-cols-4">
        <select
          value={type}
          onChange={(e) => setType(e.target.value as 'credit' | 'debit')}
          className="rounded-md border bg-background px-3 py-2 text-sm"
        >
          <option value="credit">{isAr ? 'إضافة (+)' : 'Credit (+)'}</option>
          <option value="debit">{isAr ? 'خصم (-)' : 'Debit (-)'}</option>
        </select>
        <input
          type="number"
          step="0.01"
          min="0.01"
          required
          value={amountSar}
          onChange={(e) => setAmountSar(e.target.value)}
          placeholder={isAr ? 'المبلغ (ر.س)' : 'Amount (SAR)'}
          className="rounded-md border bg-background px-3 py-2 text-sm"
        />
        <input
          type="text"
          required
          minLength={3}
          maxLength={300}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder={isAr ? 'السبب (مطلوب)' : 'Reason (required)'}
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
          {submitting
            ? isAr ? 'جاري الحفظ...' : 'Saving...'
            : isAr ? 'تسجيل التسوية' : 'Record Adjustment'}
        </button>
      </div>
    </form>
  );
}
