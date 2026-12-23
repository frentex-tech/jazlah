import { Inject, Injectable } from '@nestjs/common';
import {
  OCCASION_REQUESTS,
  type OccasionRequestRepository,
} from '../domain/ports/occasion-request.repository.port';
import { countOverdueOccasionBalances } from '../domain/count-overdue-occasion-balances';
import type { AdminOccasionCounts } from './admin-occasion-counts.type';

/** The admin counts per status, whatever the filters (contract §5.2). `balanceOverdue` by `countOverdueOccasionBalances`. */
@Injectable()
export class CountOccasionsUseCase {
  constructor(
    @Inject(OCCASION_REQUESTS)
    private readonly requests: Pick<OccasionRequestRepository, 'countByStatus'>,
  ) {}

  async execute(): Promise<AdminOccasionCounts> {
    const counts = await this.requests.countByStatus();
    return { ...counts, balanceOverdue: countOverdueOccasionBalances(counts) };
  }
}
