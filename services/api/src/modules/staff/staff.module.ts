import { Global, Module } from '@nestjs/common';
import { ADMIN_ACCESS_READER } from '@common/auth/admin-access-reader.constants';
import { CLOCK } from '@common/time/clock.port';
import { SystemClock } from '@common/time/system-clock';
import { AuditModule } from '@infra/audit/audit.module';
import { ORDER_ACTOR_NAMES, ORDER_AUDIT_TRAIL } from '@modules/orders';
import { SettingsModule } from '@modules/settings';
import { UsersModule } from '@modules/users';
import { AuditLogService } from './audit-log.service';
import { AdminStaffController } from './controllers/admin.controller';
import { StaffMembersService } from './staff-members.service';
import { StaffRolesService } from './staff-roles.service';

/**
 * Staff accounts, roles with the admin areas they allow, and the audit log query
 * (ADM-API-1). Binds ADMIN_ACCESS_READER (exported), which AdminPermissionGuard and the
 * admin `me` read; the auth module imports this module for it. Global only to bind the
 * orders module's `ORDER_ACTOR_NAMES` and `ORDER_AUDIT_TRAIL` (the order timeline's staff names and reschedule dates) without a
 * circular import.
 */
@Global()
@Module({
  imports: [AuditModule, SettingsModule, UsersModule],
  controllers: [AdminStaffController],
  providers: [
    StaffMembersService,
    StaffRolesService,
    AuditLogService,
    { provide: ADMIN_ACCESS_READER, useExisting: StaffMembersService },
    { provide: ORDER_ACTOR_NAMES, useExisting: StaffMembersService },
    { provide: ORDER_AUDIT_TRAIL, useExisting: AuditLogService },
    { provide: CLOCK, useClass: SystemClock },
  ],
  exports: [
    ADMIN_ACCESS_READER,
    ORDER_ACTOR_NAMES,
    ORDER_AUDIT_TRAIL,
    StaffMembersService,
  ],
})
export class StaffModule {}
