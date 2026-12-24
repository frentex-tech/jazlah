import { Inject, Injectable } from '@nestjs/common';
import type { OrderOccasionWindows } from '@modules/orders';
import type { OccasionWindow } from '../domain/occasion-window.type';
import {
  OCCASION_REQUESTS,
  type OccasionRequestRepository,
} from '../domain/ports/occasion-request.repository.port';

/** `ORDER_OCCASION_WINDOWS` (orders' port) on the request repository: the request's event window. */
@Injectable()
export class RepositoryOrderOccasionWindows implements OrderOccasionWindows {
  constructor(
    @Inject(OCCASION_REQUESTS)
    private readonly requests: Pick<OccasionRequestRepository, 'findForAdmin'>,
  ) {}

  async windowOf(requestId: string): Promise<OccasionWindow | null> {
    return (await this.requests.findForAdmin(requestId))?.window ?? null;
  }
}
