import { Inject, Injectable } from '@nestjs/common';
import {
  REFUND_REPOSITORY,
  type RefundRepository,
} from '../domain/ports/refund.repository.port';

/**
 * The refunds made in [from, to), pending or done (not failed), oldest first: finance's
 * VAT report takes the VAT they give back on the day each was made (QA M-8). Reads only.
 */
@Injectable()
export class ListRefundsBetweenUseCase {
  constructor(
    @Inject(REFUND_REPOSITORY)
    private readonly refunds: Pick<RefundRepository, 'listBetween'>,
  ) {}

  async execute(range: {
    from: Date;
    to: Date;
  }): Promise<{ orderId: string; amountHalalas: number; createdAt: Date }[]> {
    return (await this.refunds.listBetween(range.from, range.to)).map(
      (refund) => ({
        orderId: refund.orderId,
        amountHalalas: refund.amount.halalas,
        createdAt: refund.createdAt,
      }),
    );
  }
}
