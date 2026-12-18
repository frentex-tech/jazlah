import { Module } from '@nestjs/common';
import { AdminLoyaltyController } from './api/controllers/admin.controller';
import { CustomerLoyaltyController } from './api/controllers/customer.controller';

/**
 * Loyalty points (LOY-API-1): an append-only points ledger, earning on delivered orders and bonus actions, redemption at checkout, expiry, admin settings and adjustments. Behind the `loyalty` feature flag. Until its tasks land, the controllers carry the contract and answer NOT_IMPLEMENTED.
 */
@Module({
  controllers: [CustomerLoyaltyController, AdminLoyaltyController],
})
export class LoyaltyModule {}
