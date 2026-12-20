import { Global, Module } from '@nestjs/common';
import { STAFF_SESSIONS } from '@modules/staff';
import { AUTH_SESSION_REPOSITORY } from '../domain/ports/auth-session.repository.port';
import { PrismaAuthSessionRepository } from './prisma-auth-session.repository';
import { RevokingStaffSessions } from './revoking-staff-sessions';

/**
 * Binds STAFF_SESSIONS, and only that, for the whole app: the staff module ends a
 * deactivated member's sessions, and the auth module already imports staff, so staff
 * cannot import auth. Imported by AuthModule.
 */
@Global()
@Module({
  providers: [
    { provide: AUTH_SESSION_REPOSITORY, useClass: PrismaAuthSessionRepository },
    { provide: STAFF_SESSIONS, useClass: RevokingStaffSessions },
  ],
  exports: [STAFF_SESSIONS],
})
export class StaffSessionsModule {}
