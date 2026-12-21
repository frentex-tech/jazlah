import type { Audience } from '@common/auth/audience.type';
import type { AuthSession } from '../auth-session.entity';
import type { NewAuthSession } from '../new-auth-session.type';
import type { SessionRevocationReason } from '../session-revocation-reason.type';

/** Injection token of the AuthSessionRepository. */
export const AUTH_SESSION_REPOSITORY = Symbol('AUTH_SESSION_REPOSITORY');

/** Where sessions are kept. */
export interface AuthSessionRepository {
  create(session: NewAuthSession): Promise<AuthSession>;

  /** Revokes an active session. False when it was already revoked (the first reason stays). */
  revoke(
    id: string,
    reason: SessionRevocationReason,
    now: Date,
  ): Promise<boolean>;

  /** Revokes every active session of the user for the audience; returns how many. */
  revokeAllOf(
    userId: string,
    audience: Audience,
    reason: SessionRevocationReason,
    now: Date,
  ): Promise<number>;

  /** Whether the user ever had a session for the audience, revoked ones included. */
  existsFor(userId: string, audience: Audience): Promise<boolean>;

  /** Records that the session was just used (a refresh). */
  touch(id: string, now: Date): Promise<void>;

  /** The session, active or not; null when there is none. */
  findById(id: string): Promise<AuthSession | null>;

  /**
   * Deletes every session of the user, in every audience, with their refresh tokens (an
   * account deletion): a refresh token of the user is then unknown. Returns how many.
   */
  deleteAllOf(userId: string): Promise<number>;
}
