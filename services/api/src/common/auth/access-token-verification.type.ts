import type { AuthenticatedUser } from './authenticated-user.type';

/**
 * What verifying an access token found. `expired` is a token that was ours and valid
 * until its time ran out: the client refreshes. `invalid` is anything else.
 * JWT verification supplies expiresAt in UTC epoch milliseconds for live connection cleanup.
 */
export type AccessTokenVerification =
  | Readonly<{ status: 'valid'; user: AuthenticatedUser; expiresAt?: number }>
  | Readonly<{ status: 'expired' }>
  | Readonly<{ status: 'invalid' }>;
