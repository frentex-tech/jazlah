import { Inject, Injectable } from '@nestjs/common';
import type { OccasionRequestLock } from '@modules/payments';
import {
  OCCASION_REQUESTS,
  type OccasionRequestRepository,
} from '../domain/ports/occasion-request.repository.port';

/** `OCCASION_REQUEST_LOCK` (payments' port) on the request repository: the order's request row locked (`lockForOrder`). */
@Injectable()
export class RepositoryOccasionRequestLock implements OccasionRequestLock {
  constructor(
    @Inject(OCCASION_REQUESTS)
    private readonly requests: Pick<OccasionRequestRepository, 'lockForOrder'>,
  ) {}

  async lockOf(orderId: string): Promise<void> {
    await this.requests.lockForOrder(orderId);
  }
}
