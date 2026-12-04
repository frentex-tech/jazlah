import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { AuditEntry } from '@infra/audit/audit-entry.type';
import type { DbContext } from '@infra/database/db-context';
import type { AfterCommitCallback } from '@infra/database/after-commit-callback.type';
import * as afterCommit from '@infra/database/run-after-commit';
import type { Order } from '@modules/orders';
import type { MediaFile } from '@modules/media';
import { FreshnessService } from './freshness.service';

const AT = new Date('2026-11-01T08:00:00Z');
const NOW = new Date('2026-12-03T10:00:00Z');
const ACTOR = { type: 'vendor', id: 'staff-1', vendorId: 'vendor-1' } as const;
const INPUT = { slaughteredAt: AT.toISOString(), mediaIds: ['proof'] };
type RecordValues = {
  slaughteredAt: Date;
  vetName: string | null;
  vetStampMediaId: string | null;
  media: { create: { mediaId: string; position: number }[] };
};
type TestRecord = {
  orderId: string;
  slaughteredAt: Date;
  vetName: string | null;
  vetStampMediaId: string | null;
  media: {
    mediaId: string;
    position: number;
    media: { detectedContentType: string };
  }[];
};

function build(overrides: Partial<Order> = {}) {
  let row: TestRecord | null = null;
  let inTransaction = false;
  const callbacks: AfterCommitCallback[] = [];
  const auditRows: AuditEntry[] = [];
  const order = {
    id: 'order-1',
    vendorId: 'vendor-1',
    userId: 'customer-1',
    status: 'preparing',
    slaughteredAt: AT,
    ...overrides,
  } as Order;
  const files: MediaFile[] = [
    {
      id: 'proof',
      purpose: 'freshness.media',
      visibility: 'private',
      status: 'ready',
      sizeBytes: 100,
      contentType: 'image/jpeg',
      ownerId: 'staff-1',
      organisationId: order.vendorId,
      originalFileName: null,
      rejectionReason: null,
      createdAt: AT,
      confirmedAt: AT,
    },
  ];
  const upsert = jest.fn(
    (input: {
      where: { orderId: string };
      create: RecordValues;
      update: RecordValues;
    }) => {
      const data = row === null ? input.create : input.update;
      row = {
        orderId: input.where.orderId,
        slaughteredAt: data.slaughteredAt,
        vetName: data.vetName,
        vetStampMediaId: data.vetStampMediaId,
        media: data.media.create.map((item) => ({
          ...item,
          media: { detectedContentType: 'image/jpeg' },
        })),
      };
      return Promise.resolve(row);
    },
  );
  const db = {
    client: {
      freshnessRecord: { upsert, findUnique: () => Promise.resolve(row) },
    },
  } as unknown as DbContext;
  const transactions = {
    async run<T>(work: () => Promise<T>): Promise<T> {
      const before = row;
      inTransaction = true;
      try {
        const result = await work();
        inTransaction = false;
        for (const callback of callbacks.splice(0)) await callback();
        return result;
      } catch (error) {
        row = before;
        callbacks.length = 0;
        auditRows.length = 0;
        throw error;
      } finally {
        inTransaction = false;
      }
    },
  };
  jest.spyOn(afterCommit, 'runAfterCommit').mockImplementation((callback) => {
    callbacks.push(callback);
  });
  const lock = jest.fn((id: string, vendorId?: string) => {
    if (id !== order.id || vendorId !== order.vendorId)
      return Promise.reject(new AppError(ErrorCode.NOT_FOUND));
    return Promise.resolve(order);
  });
  const getDownloadLink = jest.fn((id: string) => {
    expect(inTransaction).toBe(false);
    return Promise.resolve({
      url: `https://storage.example.com/${id}`,
      expiresAt: NOW,
    });
  });
  const audit = {
    write: jest.fn((entry: AuditEntry) => {
      expect(inTransaction).toBe(true);
      auditRows.push(entry);
      return Promise.resolve();
    }),
  };
  const emitTo = jest.fn<
    void,
    [room: string, event: string, payload: object]
  >();
  const useCase = new FreshnessService(
    db,
    transactions,
    { execute: lock },
    { findFiles: () => Promise.resolve(files), getDownloadLink },
    { platformVendorId: () => Promise.resolve('platform-1') },
    audit,
    { now: () => NOW },
    { emitTo },
  );
  return {
    useCase,
    upsert,
    auditRows,
    audit,
    emitTo,
    lock,
    files,
    getDownloadLink,
    row: () => row,
  };
}

afterEach(() => jest.restoreAllMocks());
describe('FreshnessService', () => {
  it('rechecks vendor scope, saves/audits proof and issues links after commit', async () => {
    const kit = build();
    expect(await kit.useCase.getForOrder('order-1')).toBeNull();
    const proof = await kit.useCase.save('order-1', INPUT, ACTOR);
    expect(kit.lock).toHaveBeenCalledWith('order-1', 'vendor-1');
    expect(kit.auditRows).toHaveLength(1);
    expect(proof).toMatchObject({
      orderId: 'order-1',
      slaughteredAt: AT,
      mediaIds: ['proof'],
      media: [{ id: 'proof', url: 'https://storage.example.com/proof' }],
      vetStampUrl: null,
    });
    expect(kit.emitTo.mock.calls.map((call) => call[0])).toEqual([
      'vendor:vendor-1',
      'admin:orders',
      'user:customer-1',
    ]);
  });
  it('restricts admins to the platform vendor', async () => {
    const rejected = build();
    await expect(
      rejected.useCase.save('order-1', INPUT, { type: 'admin', id: 'staff-1' }),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
    expect(rejected.upsert).not.toHaveBeenCalled();
    jest.restoreAllMocks();
    const platform = build({ vendorId: 'platform-1' });
    await platform.useCase.save('order-1', INPUT, {
      type: 'admin',
      id: 'staff-1',
    });
    expect(platform.lock).toHaveBeenCalledWith('order-1', 'platform-1');
  });
  it('hides cross-vendor and missing orders', async () => {
    const kit = build();
    await expect(
      kit.useCase.save('order-1', INPUT, { ...ACTOR, vendorId: 'other' }),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(
      kit.useCase.save('missing', INPUT, ACTOR),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
    expect(kit.upsert).not.toHaveBeenCalled();
  });
  it.each([
    'pending_payment',
    'new',
    'confirmed',
    'delivered',
    'cancelled',
    'returned',
  ] as const)('rejects proof while order is %s', async (status) => {
    const kit = build({ status });
    await expect(
      kit.useCase.save('order-1', INPUT, ACTOR),
    ).rejects.toMatchObject({ code: 'ORDER_TRANSITION_NOT_ALLOWED' });
    expect(kit.upsert).not.toHaveBeenCalled();
  });
  it('rejects invalid/future times and changing canonical slaughter time', async () => {
    const kit = build();
    for (const slaughteredAt of ['invalid', '2027-01-01T00:00:00Z'])
      await expect(
        kit.useCase.save('order-1', { ...INPUT, slaughteredAt }, ACTOR),
      ).rejects.toMatchObject({ code: 'SLAUGHTER_TIME_INVALID' });
    await expect(
      kit.useCase.save(
        'order-1',
        { ...INPUT, slaughteredAt: '2026-11-02T08:00:00Z' },
        ACTOR,
      ),
    ).rejects.toMatchObject({ code: 'CONFLICT' });
    expect(kit.upsert).not.toHaveBeenCalled();
  });
  it('rejects unowned media before saving or publishing', async () => {
    const kit = build();
    kit.files[0] = { ...kit.files[0], ownerId: 'other' };
    await expect(
      kit.useCase.save('order-1', INPUT, ACTOR),
    ).rejects.toMatchObject({ code: 'MEDIA_NOT_FOUND' });
    expect(kit.upsert).not.toHaveBeenCalled();
    expect(kit.emitTo).not.toHaveBeenCalled();
  });
  it('rolls back proof and realtime hint when audit fails', async () => {
    const kit = build();
    kit.audit.write.mockRejectedValueOnce(
      new AppError(ErrorCode.SERVICE_UNAVAILABLE),
    );
    await expect(
      kit.useCase.save('order-1', INPUT, ACTOR),
    ).rejects.toMatchObject({ code: 'SERVICE_UNAVAILABLE' });
    expect(kit.row()).toBeNull();
    expect(kit.emitTo).not.toHaveBeenCalled();
    expect(kit.getDownloadLink).not.toHaveBeenCalled();
  });
  it('refuses system callers', async () => {
    const kit = build();
    await expect(
      kit.useCase.save('order-1', INPUT, { type: 'system', id: null }),
    ).rejects.toMatchObject({ code: 'PERMISSION_DENIED' });
    expect(kit.lock).not.toHaveBeenCalled();
  });
});
