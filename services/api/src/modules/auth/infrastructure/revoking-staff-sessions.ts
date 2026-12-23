import { Inject, Injectable } from '@nestjs/common';
import type { StaffSessions } from '@modules/staff';
import {
  AUTH_SESSION_REPOSITORY,
  type AuthSessionRepository,
} from '../domain/ports/auth-session.repository.port';

/** StaffSessions for the staff module: a deactivation revokes the admin or kitchen sessions (`access_lost`); sessions are kept, so they also tell who used the customer app. */
@Injectable()
export class RevokingStaffSessions implements StaffSessions {
  constructor(
    @Inject(AUTH_SESSION_REPOSITORY)
    private readonly sessions: Pick<
      AuthSessionRepository,
      'revokeAllOf' | 'existsFor'
    >,
  ) {}

  async endAll(
    userId: string,
    at: Date,
    audience: 'admin' | 'kitchen',
  ): Promise<void> {
    await this.sessions.revokeAllOf(userId, audience, 'access_lost', at);
  }

  hasSignedInAsCustomer(userId: string): Promise<boolean> {
    return this.sessions.existsFor(userId, 'customer');
  }
}
