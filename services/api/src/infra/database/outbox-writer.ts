import { Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { DbContext } from './db-context';
import { transactionScopeStorage } from './transaction-scope.storage';

/** Database-only durable publication. Never uses Redis, the event bus or a provider. */
@Injectable()
export class OutboxWriter {
  constructor(private readonly db: DbContext) {}
  async write(
    sourceKey: string,
    topic: string,
    payload: Readonly<Record<string, string>>,
  ): Promise<void> {
    if (transactionScopeStorage.getStore()?.state !== 'open')
      throw new AppError(ErrorCode.INTERNAL_ERROR);
    await this.db.client.outboxEvent.createMany({
      data: { sourceKey, topic, payload: { ...payload } },
      skipDuplicates: true,
    });
  }
}
