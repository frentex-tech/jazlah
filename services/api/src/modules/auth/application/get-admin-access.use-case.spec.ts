import type { AdminAccess } from '@common/auth/admin-access.type';
import { ErrorCode } from '@common/errors/error-code.enum';
import { GetAdminAccessUseCase } from './get-admin-access.use-case';

const useCase = (access: AdminAccess | null): GetAdminAccessUseCase =>
  new GetAdminAccessUseCase(
    { accessOf: () => Promise.resolve(access) },
    { platformVendorId: () => Promise.resolve('vendor-platform') },
  );

describe('GetAdminAccessUseCase', () => {
  it('answers what the staff member may open, and the platform store without the vendors area', async () => {
    const access: AdminAccess = { isOwner: false, permissions: ['orders'] };

    await expect(useCase(access).execute('admin-1')).resolves.toEqual({
      ...access,
      platformVendorId: 'vendor-platform',
    });
  });

  it('is PERMISSION_DENIED for a user who is not an active staff member', async () => {
    await expect(useCase(null).execute('admin-1')).rejects.toMatchObject({
      code: ErrorCode.PERMISSION_DENIED,
    });
  });
});
