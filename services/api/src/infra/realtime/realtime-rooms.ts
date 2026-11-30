import type { AuthenticatedUser } from '@common/auth/authenticated-user.type';

/**
 * The room a signed-in connection belongs to, derived from the verified access token —
 * never chosen by the client, so a connection can only ever receive the notifications
 * of the identity it proved (sprint-1's room conventions, `DECISIONS.md` "Realtime"):
 *
 * - a customer: `user:{userId}` — their own orders only;
 * - a vendor user: `vendor:{organisationId}` — the one store they act for;
 * - a kitchen user: `kitchen:{organisationId}` (nothing emits there yet; the room is
 *   named now so a later kitchen screen joins without a new convention);
 * - an admin: `admin:orders` — every order, as the admin routes already see all.
 *
 * A vendor or kitchen token without an organisation is a broken token: null, and the
 * gateway refuses the connection rather than putting it in a shared room.
 */
export function roomOf(user: AuthenticatedUser): string | null {
  switch (user.audience) {
    case 'customer':
      return `user:${user.userId}`;
    case 'vendor':
    case 'kitchen':
      return user.organisationId === null
        ? null
        : `${user.audience}:${user.organisationId}`;
    case 'admin':
      return 'admin:orders';
  }
}
