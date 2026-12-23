import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { FixedClock } from '@common/time/fixed-clock.fake';
import type { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { InMemoryAuditLog } from '@infra/audit/in-memory-audit-log.fake';
import type { DbContext } from '@infra/database/db-context';
import { OperationsSettingsService } from './operations-settings.service';

/** The rules that refuse before anything is read or written; the rest is in `test/operations-settings.e2e-spec.ts`. */
describe('OperationsSettingsService', () => {
  it('never offers cash on delivery for adha orders (adhaNeverCod)', async () => {
    let transactions = 0;
    const audit = new InMemoryAuditLog();
    const service = new OperationsSettingsService(
      {} as DbContext,
      {
        run: () => {
          transactions += 1;
          return Promise.reject(new Error('not reached'));
        },
      },
      audit as unknown as AuditLogWriter,
      new FixedClock(new Date('2026-12-23T09:00:00Z')),
    );
    const error = await service
      .update(
        {
          cod: {
            enabled: true,
            maxOrderHalalas: null,
            allowedOrderTypes: ['ready_meat', 'adha'],
            confirmation: 'review',
          },
        },
        'admin',
      )
      .catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(AppError);
    expect(error).toMatchObject({
      code: ErrorCode.VALIDATION_FAILED,
      details: [
        { field: 'cod.allowedOrderTypes', constraints: ['adhaNeverCod'] },
      ],
    });
    expect(transactions).toBe(0);
    expect(audit.rows).toEqual([]);
  });
});
