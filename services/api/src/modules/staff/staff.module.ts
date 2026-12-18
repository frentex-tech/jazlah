import { Module } from '@nestjs/common';
import { AdminStaffController } from './controllers/admin.controller';

/**
 * Staff accounts, roles with permissions, and the audit log (ADM-API-1). Until its task lands, the controller carries the contract and answers NOT_IMPLEMENTED.
 */
@Module({
  controllers: [AdminStaffController],
})
export class StaffModule {}
