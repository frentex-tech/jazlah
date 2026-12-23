import { Inject, Injectable } from '@nestjs/common';
import {
  OCCASION_REQUESTS,
  type OccasionRequestRepository,
} from '../domain/ports/occasion-request.repository.port';
import type { AdminOccasionCounts } from './admin-occasion-counts.type';

/** The admin counts per status, whatever the filters (contract §5.2). `balanceOverdue` is 0 until #122. */
@Injectable()
export class CountOccasionsUseCase {
  constructor(
    @Inject(OCCASION_REQUESTS)
    private readonly requests: Pick<OccasionRequestRepository, 'countByStatus'>,
  ) {}

  async execute(): Promise<AdminOccasionCounts> {
    return { ...(await this.requests.countByStatus()), balanceOverdue: 0 };
  }
}
