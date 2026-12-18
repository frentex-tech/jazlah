import { Module } from '@nestjs/common';
import { AdminComplaintsController } from './controllers/admin.controller';
import { CustomerComplaintsController } from './controllers/customer.controller';

/**
 * Complaints about received orders and their resolution (CAN-API-1). Until its task lands, the controllers carry the contract and answer NOT_IMPLEMENTED.
 */
@Module({
  controllers: [CustomerComplaintsController, AdminComplaintsController],
})
export class ComplaintsModule {}
