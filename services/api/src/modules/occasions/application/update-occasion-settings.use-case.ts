import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { FieldError } from '@common/errors/field-error.type';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { ReadCatalogNamesUseCase } from '@modules/catalog';
import { PlatformVendorIdentity } from '@modules/vendors';
import { OCCASION_AUDIT_ACTIONS } from '../domain/occasion-audit-actions.constants';
import type { OccasionSettings } from '../domain/occasion-settings.type';
import { occasionWindowsProblem } from '../domain/occasion-windows-problem';
import {
  OCCASION_SETTINGS,
  type OccasionSettingsRepository,
} from '../domain/ports/occasion-settings.repository.port';

/**
 * An admin replaces the occasion rules whole (contract §9; the ranges are the DTO's),
 * audited with the old and new values. VALIDATION_FAILED on `arrivalWindows`
 * (`endBeforeStart`, `overlap`) and on `productIds` (`platformVendorProduct`) unless every
 * product is the platform vendor's.
 */
@Injectable()
export class UpdateOccasionSettingsUseCase {
  constructor(
    @Inject(OCCASION_SETTINGS)
    private readonly settings: OccasionSettingsRepository,
    @Inject(ReadCatalogNamesUseCase)
    private readonly catalog: Pick<ReadCatalogNamesUseCase, 'execute'>,
    @Inject(PlatformVendorIdentity)
    private readonly platform: Pick<PlatformVendorIdentity, 'platformVendorId'>,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(AuditLogWriter)
    private readonly audit: Pick<AuditLogWriter, 'write'>,
  ) {}

  async execute(
    actorId: string,
    next: OccasionSettings,
  ): Promise<OccasionSettings> {
    const windows = occasionWindowsProblem(next.arrivalWindows);
    if (windows !== null) refuse('arrivalWindows', windows);
    if (next.productIds.length > 0) {
      const [platformId, products] = await Promise.all([
        this.platform.platformVendorId(),
        this.catalog.execute('product', next.productIds),
      ]);
      const owners = new Map(products.map((p) => [p.id, p.vendorId]));
      if (
        platformId === null ||
        next.productIds.some((id) => owners.get(id) !== platformId)
      )
        refuse('productIds', 'platformVendorProduct');
    }
    return this.transactions.run(async () => {
      const before = await this.settings.get();
      const id = await this.settings.replace(next);
      await this.audit.write({
        actorId,
        action: OCCASION_AUDIT_ACTIONS.settingsUpdated,
        entity: 'occasion_settings',
        entityId: id,
        metadata: { ...flat('before', before), ...flat('after', next) },
      });
      return next;
    });
  }
}

/** `{ depositPct: 30 }` as `{ "before.depositPct": 30 }`, lists as JSON text: audit metadata is flat. */
function flat(
  prefix: string,
  settings: OccasionSettings,
): Record<string, string | number> {
  return Object.fromEntries(
    Object.entries(settings).map(([key, value]: [string, unknown]) => [
      `${prefix}.${key}`,
      typeof value === 'number' ? value : JSON.stringify(value),
    ]),
  );
}

function refuse(field: string, constraint: string): never {
  const details: FieldError[] = [{ field, constraints: [constraint] }];
  throw new AppError(ErrorCode.VALIDATION_FAILED, { details });
}
