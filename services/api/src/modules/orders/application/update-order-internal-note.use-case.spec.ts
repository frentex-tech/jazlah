import { ErrorCode } from '@common/errors/error-code.enum';
import { InMemoryAuditLog } from '@infra/audit/in-memory-audit-log.fake';
import { InMemoryOrderRepository } from '../domain/fakes/in-memory-order.repository.fake';
import { placeTestOrder } from '../domain/fakes/place-test-order.fake';
import { LockOrderUseCase } from './lock-order.use-case';
import { UpdateOrderInternalNoteUseCase } from './update-order-internal-note.use-case';

async function setUp() {
  const orders = new InMemoryOrderRepository();
  const audit = new InMemoryAuditLog();
  const order = await placeTestOrder(orders, {
    number: 'JZ-261221-0001',
    vendorId: 'vendor-1',
    status: 'confirmed',
    paymentMethod: 'cod',
    at: new Date('2026-12-21T09:00:00Z'),
  });
  const useCase = new UpdateOrderInternalNoteUseCase(
    { run: (work) => work() },
    new LockOrderUseCase(orders),
    orders,
    audit,
  );
  return { orders, audit, order, useCase };
}

const ADMIN = { id: 'admin-1', ip: '10.0.0.1' };

describe('UpdateOrderInternalNoteUseCase', () => {
  it('sets the note trimmed, then clears it when blank, auditing each change', async () => {
    const { orders, audit, order, useCase } = await setUp();

    const noted = await useCase.execute(order.id, '  اتصلنا بالعميل  ', ADMIN);
    expect(noted.internalNote).toBe('اتصلنا بالعميل');
    // The same note again, or clearing it twice, writes nothing (QA H-5).
    await useCase.execute(order.id, 'اتصلنا بالعميل ', ADMIN);
    const cleared = await useCase.execute(order.id, '   ', ADMIN);
    expect(cleared.internalNote).toBeNull();
    await useCase.execute(order.id, '', ADMIN);
    expect(orders.saved[0].internalNote).toBeNull();

    expect(audit.rows).toEqual([
      expect.objectContaining({
        actorId: 'admin-1',
        action: 'orders.order.internal_note_changed',
        entityId: order.id,
        entityLabel: 'JZ-261221-0001',
        before: { internalNote: null },
        after: { internalNote: 'اتصلنا بالعميل' },
        ip: '10.0.0.1',
      }),
      expect.objectContaining({
        before: { internalNote: 'اتصلنا بالعميل' },
        after: { internalNote: null },
      }),
    ]);
  });

  it('refuses an unknown order, writing nothing', async () => {
    const { audit, useCase } = await setUp();
    await expect(
      useCase.execute('missing', 'note', ADMIN),
    ).rejects.toMatchObject({ code: ErrorCode.NOT_FOUND });
    expect(audit.rows).toEqual([]);
  });
});
