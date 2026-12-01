import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { AuthenticatedUser } from './authenticated-user.type';
import { organisationOf } from './organisation-of';

const user = (organisationId: string | null): AuthenticatedUser =>
  ({ userId: 'u', audience: 'vendor', organisationId }) as AuthenticatedUser;

describe('organisationOf', () => {
  it('is the token’s organisation', () => {
    expect(organisationOf(user('vendor-1'))).toBe('vendor-1');
  });

  it('refuses a vendor token without one with PERMISSION_DENIED (403), not a plain Error', () => {
    let thrown: unknown;
    try {
      organisationOf(user(null));
    } catch (error) {
      thrown = error;
    }
    expect(thrown).toBeInstanceOf(AppError);
    expect(thrown).toMatchObject({ code: ErrorCode.PERMISSION_DENIED });
  });
});
