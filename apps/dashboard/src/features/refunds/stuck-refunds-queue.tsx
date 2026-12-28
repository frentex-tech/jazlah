'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';

export interface StuckRefundItem {
  id: string;
  orderId: string;
  userId: string;
  amountHalalas: number;
  status: 'pending' | 'failed';
  overdue: boolean;
  reason: string;
  createdAt: string;
}

export function StuckRefundsQueue({ locale }: { locale: string }) {
  const isAr = locale === 'ar';
  const [items, setItems] = useState<StuckRefundItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [retrying, setRetrying] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/refunds/stuck', { cache: 'no-store' });
      if (!res.ok) throw new Error('failed');
      const data = (await res.json()) as StuckRefundItem[];
      setItems(Array.isArray(data) ? data : []);
    } catch {
      setMessage(isAr ? 'تعذر تحميل قائمة الاستردادات العالقة' : 'Failed to load stuck refunds');
    } finally {
      setLoading(false);
    }
  }, [isAr]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleRetryAll = async () => {
    setRetrying(true);
    setMessage(null);
    try {
      const res = await fetch('/api/admin/refunds/retry-pending', { method: 'POST' });
      if (!res.ok) throw new Error('failed');
      setMessage(isAr ? 'تمت إعادة محاولة الاستردادات المعلقة' : 'Retried pending card refunds');
      await load();
    } catch {
      setMessage(isAr ? 'تعذر إعادة المحاولة' : 'Retry failed');
    } finally {
      setRetrying(false);
    }
  };

  const handleToWallet = async (id: string) => {
    if (!window.confirm(isAr ? 'تأكيد تحويل الاسترداد إلى محفظة العميل؟' : 'Redirect this refund to the customer wallet?')) {
      return;
    }
    setBusyId(id);
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/refunds/${id}/to-wallet`, { method: 'POST' });
      if (!res.ok) throw new Error('failed');
      setMessage(isAr ? 'تم تحويل الاسترداد إلى المحفظة' : 'Refund redirected to wallet');
      await load();
    } catch {
      setMessage(isAr ? 'تعذر التحويل إلى المحفظة' : 'Failed to redirect to wallet');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold">
            {isAr ? 'الاستردادات العالقة والمتعثرة' : 'Stuck & Failed Card Refunds'}
          </h1>
          <p className="text-sm text-muted-foreground">
            {isAr
              ? 'استردادات البطاقة الفاشلة أو المعلقة لأكثر من 24 ساعة'
              : 'Card refunds that failed or have been pending for more than 24 hours'}
          </p>
        </div>
        <button
          type="button"
          onClick={handleRetryAll}
          disabled={retrying || loading}
          className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50"
        >
          {retrying
            ? isAr ? 'جاري الإعادة...' : 'Retrying...'
            : isAr ? 'إعادة محاولة المعلق' : 'Retry Pending'}
        </button>
      </div>

      {message && (
        <div className="rounded-md border bg-muted/40 px-4 py-2 text-sm">{message}</div>
      )}

      <div className="overflow-x-auto rounded-lg border bg-card">
        <table className="w-full text-sm">
          <thead className="border-b bg-muted/50 text-start">
            <tr>
              <th className="px-4 py-3 text-start">{isAr ? 'الطلب' : 'Order'}</th>
              <th className="px-4 py-3 text-start">{isAr ? 'المبلغ (ر.س)' : 'Amount (SAR)'}</th>
              <th className="px-4 py-3 text-start">{isAr ? 'الحالة' : 'Status'}</th>
              <th className="px-4 py-3 text-start">{isAr ? 'السبب' : 'Reason'}</th>
              <th className="px-4 py-3 text-start">{isAr ? 'التاريخ' : 'Created'}</th>
              <th className="px-4 py-3 text-end">{isAr ? 'الإجراء' : 'Action'}</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-center text-muted-foreground">
                  {isAr ? 'جاري التحميل...' : 'Loading...'}
                </td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-center text-muted-foreground">
                  {isAr ? 'لا توجد استردادات عالقة' : 'No stuck refunds'}
                </td>
              </tr>
            ) : (
              items.map((item) => (
                <tr key={item.id} className="border-b last:border-0">
                  <td className="px-4 py-3">
                    <Link
                      href={`/${locale}/admin/orders/${item.orderId}`}
                      className="font-mono text-xs underline"
                    >
                      {item.orderId.slice(0, 8)}
                    </Link>
                  </td>
                  <td className="px-4 py-3 font-medium">
                    {(item.amountHalalas / 100).toFixed(2)}
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded-full bg-destructive/10 px-2 py-0.5 text-xs font-medium text-destructive">
                      {item.status === 'failed'
                        ? isAr ? 'فشل' : 'Failed'
                        : isAr ? 'متأخر (+24س)' : 'Overdue (>24h)'}
                    </span>
                  </td>
                  <td className="px-4 py-3">{item.reason}</td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">
                    {new Date(item.createdAt).toLocaleString(isAr ? 'ar-SA' : 'en-US')}
                  </td>
                  <td className="px-4 py-3 text-end">
                    <button
                      type="button"
                      disabled={busyId === item.id}
                      onClick={() => handleToWallet(item.id)}
                      className="rounded-md border px-3 py-1 text-xs font-medium hover:bg-muted disabled:opacity-50"
                    >
                      {isAr ? 'حوّل للمحفظة' : 'Send to Wallet'}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
