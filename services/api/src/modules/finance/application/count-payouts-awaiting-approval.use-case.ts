import { Inject, Injectable } from '@nestjs/common';
import {
  VENDOR_PAYOUTS,
  type VendorPayoutsRepository,
} from '../domain/ports/vendor-payouts.repository.port';

/** How many payouts await approval: every store's `scheduled` payouts (held ones wait on the store, not an admin). */
@Injectable()
export class CountPayoutsAwaitingApprovalUseCase {
  constructor(
    @Inject(VENDOR_PAYOUTS) private readonly payouts: VendorPayoutsRepository,
  ) {}

  execute(): Promise<number> {
    return this.payouts.countScheduled();
  }
}
