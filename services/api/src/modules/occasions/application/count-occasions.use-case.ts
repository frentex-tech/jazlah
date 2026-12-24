import { Inject, Injectable } from '@nestjs/common';
import {
  OCCASION_REQUESTS,
  type OccasionRequestRepository,
} from '../domain/ports/occasion-request.repository.port';
import type { AdminOccasionCounts } from './admin-occasion-counts.type';

/** The admin counts per status, whatever the filters (contract §5.2). `balanceOverdue`: the balances still due that the balance-due job marked overdue. */
@Injectable()
export class CountOccasionsUseCase {
  constructor(
    @Inject(OCCASION_REQUESTS)
    private readonly requests: Pick<
      OccasionRequestRepository,
      'countByStatus' | 'countBalanceOverdue'
    >,
  ) {}

  async execute(): Promise<AdminOccasionCounts> {
    const [counts, balanceOverdue] = await Promise.all([
      this.requests.countByStatus(),
      this.requests.countBalanceOverdue(),
    ]);
    return { ...counts, balanceOverdue };
  }
}
