import { Inject, Injectable } from '@nestjs/common';
import {
  REFUND_REPOSITORY,
  type RefundRepository,
} from '../domain/ports/refund.repository.port';

/** The refunds made in [from, to), pending or done (not failed), for KPIs net of refunds. */
@Injectable()
export class SumRefundsUseCase {
  constructor(
    @Inject(REFUND_REPOSITORY)
    private readonly refunds: Pick<RefundRepository, 'sumBetween'>,
  ) {}

  async execute(range: { from: Date; to: Date }): Promise<{
    totalHalalas: number;
  }> {
    const total = await this.refunds.sumBetween(range.from, range.to);
    return { totalHalalas: total.halalas };
  }
}
