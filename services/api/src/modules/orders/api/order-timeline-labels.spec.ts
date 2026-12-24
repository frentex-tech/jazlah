import { orderTimelineLabel } from './order-timeline-labels';

describe('orderTimelineLabel', () => {
  it('labels each kind in both languages', () => {
    const both = (entry: Parameters<typeof orderTimelineLabel>[0]) => [
      orderTimelineLabel(entry, 'ar'),
      orderTimelineLabel(entry, 'en'),
    ];
    expect(
      both({ kind: 'status_changed', detail: 'returned', state: null }),
    ).toEqual(['الحالة: مرتجع', 'Status: Returned']);
    expect(
      both({ kind: 'payment_captured', detail: 'mada', state: null }),
    ).toEqual(['تم الدفع (بطاقة مدى)', 'Paid (mada card)']);
    expect(
      both({ kind: 'payment_failed', detail: 'card', state: null }),
    ).toEqual(['فشل الدفع (بطاقة ائتمان)', 'Payment failed (Credit card)']);
    expect(
      both({ kind: 'refund_created', detail: 'original', state: 'pending' }),
    ).toEqual([
      'استرداد إلى البطاقة (قيد التنفيذ)',
      'Refund to the card (pending)',
    ]);
    expect(
      both({ kind: 'courier_assigned', detail: 'سالم', state: null }),
    ).toEqual(['تعيين مندوب: سالم', 'Courier assigned: سالم']);
    expect(
      both({ kind: 'courier_assigned', detail: null, state: null }),
    ).toEqual(['تعيين مندوب', 'Courier assigned']);
    expect(
      both({ kind: 'delivery_rescheduled', detail: null, state: null }),
    ).toEqual(['إعادة جدولة التوصيل', 'Delivery rescheduled']);
    expect(
      both({ kind: 'delivery_rescheduled', detail: '2026-12-23', state: null }),
    ).toEqual([
      'إعادة جدولة التوصيل إلى الأربعاء 23 ديسمبر 2026',
      'Delivery rescheduled to Wednesday, 23 December 2026',
    ]);
    expect(
      both({ kind: 'delivery_rescheduled', detail: '2026-02-30', state: null }),
    ).toEqual([
      'إعادة جدولة التوصيل إلى 2026-02-30',
      'Delivery rescheduled to 2026-02-30',
    ]);
    expect(both({ kind: 'wallet_paid', detail: null, state: null })).toEqual([
      'دفع من المحفظة',
      'Paid from the wallet',
    ]);
    expect(
      both({ kind: 'wallet_restored', detail: null, state: null }),
    ).toEqual(['إرجاع إلى المحفظة', 'Given back to the wallet']);
    expect(
      both({ kind: 'complaint_opened', detail: 'C-7', state: null }),
    ).toEqual(['شكوى جديدة C-7', 'Complaint C-7 opened']);
    expect(
      both({ kind: 'complaint_resolved', detail: 'C-7', state: null }),
    ).toEqual(['حُلّت الشكوى C-7', 'Complaint C-7 resolved']);
    expect(
      both({ kind: 'complaint_rejected', detail: 'C-7', state: null }),
    ).toEqual(['رُفضت الشكوى C-7', 'Complaint C-7 rejected']);
  });

  it('names the kitchen that received the meat without saying «مطبخ» twice', () => {
    const received = (detail: string | null) =>
      orderTimelineLabel(
        { kind: 'cooking_received', detail, state: null },
        'ar',
      );
    expect(received('الريم')).toBe('استلم مطبخ الريم اللحم');
    expect(received('مطبخ الريم')).toBe('مطبخ الريم استلم اللحم');
    expect(received(null)).toBe('استلم المطبخ اللحم');
    expect(
      orderTimelineLabel(
        { kind: 'cooking_received', detail: 'Al Reem', state: null },
        'en',
      ),
    ).toBe('Meat received by Al Reem');
  });

  it('names a kitchen in English on the English line when it has an English name (QA K-4)', () => {
    const assigned = {
      kind: 'cooking_assigned',
      detail: 'مطبخ الريم',
      detailEn: 'Al Reem Kitchen',
      state: null,
    } as const;
    expect(orderTimelineLabel(assigned, 'ar')).toBe(
      'إسناد الطبخ إلى مطبخ الريم',
    );
    expect(orderTimelineLabel(assigned, 'en')).toBe(
      'Cooking assigned to Al Reem Kitchen',
    );
    expect(
      orderTimelineLabel(
        { kind: 'cooking_meat_sent', detail: 'فهد', state: null },
        'en',
      ),
    ).toBe('Meat sent to the kitchen with فهد');
  });
  it('names an occasion payment’s part on its payment and card refund lines, and keeps ordinary lines', () => {
    const both = (entry: Parameters<typeof orderTimelineLabel>[0]) => [
      orderTimelineLabel(entry, 'ar'),
      orderTimelineLabel(entry, 'en'),
    ];
    const paid = {
      kind: 'payment_captured',
      detail: 'mada',
      state: null,
    } as const;
    expect(both(paid)).toEqual(['تم الدفع (بطاقة مدى)', 'Paid (mada card)']);
    expect(both({ ...paid, occasionPart: 'deposit' })).toEqual([
      'دفع العربون (بطاقة مدى)',
      'Deposit paid (mada card)',
    ]);
    expect(both({ ...paid, occasionPart: 'balance' })).toEqual([
      'دفع المتبقي (بطاقة مدى)',
      'Balance paid (mada card)',
    ]);
    expect(both({ ...paid, occasionPart: 'full' })).toEqual([
      'دفع كامل المبلغ (بطاقة مدى)',
      'Paid in full (mada card)',
    ]);
    expect(
      both({
        kind: 'refund_created',
        detail: 'original',
        state: 'pending',
        occasionPart: 'balance',
      }),
    ).toEqual([
      'استرداد المتبقي إلى البطاقة (قيد التنفيذ)',
      'Balance refund to the card (pending)',
    ]);
    expect(
      both({
        kind: 'refund_created',
        detail: 'original',
        state: 'succeeded',
        occasionPart: 'deposit',
      }),
    ).toEqual([
      'استرداد العربون إلى البطاقة (تم)',
      'Deposit refund to the card (succeeded)',
    ]);
  });
});
