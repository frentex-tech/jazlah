import type { AuthenticatedUser } from '@common/auth/authenticated-user.type';
import { ErrorCode } from '@common/errors/error-code.enum';
import { InMemoryKitchenDirectory } from '../domain/fakes/in-memory-kitchen-directory.fake';
import { InMemoryUserAccounts } from '../domain/fakes/in-memory-user-accounts.fake';
import { GetCurrentUserUseCase } from './get-current-user.use-case';
import { GetKitchenMeUseCase } from './get-kitchen-me.use-case';

const PHONE = '+966512345678';
const KITCHEN = {
  id: '00000000-0000-4000-8000-0000000000ca',
  name: { ar: 'مطبخ الريان', en: 'Al Rayyan Kitchen' },
  status: 'active',
} as const;

function principalOf(
  userId: string,
  organisationId: string | null,
): AuthenticatedUser {
  return {
    userId,
    sessionId: 'session-1',
    audience: 'kitchen',
    organisationId,
  };
}

function build(bound = true) {
  const users = new InMemoryUserAccounts();
  const kitchens = new InMemoryKitchenDirectory();
  kitchens.add(KITCHEN);
  const useCase = new GetKitchenMeUseCase(
    new GetCurrentUserUseCase(users),
    bound ? kitchens : undefined,
  );
  return { users, useCase };
}

describe('GetKitchenMeUseCase', () => {
  it('returns the principal, the phone and the kitchen of the session', async () => {
    const { users, useCase } = build();
    const user = users.grant(PHONE, 'kitchen', KITCHEN.id);

    await expect(
      useCase.execute(principalOf(user.id, KITCHEN.id)),
    ).resolves.toEqual({
      ...principalOf(user.id, KITCHEN.id),
      phone: PHONE,
      kitchen: KITCHEN,
    });
  });

  it('answers kitchen null for an unknown kitchen (or the flag off), a session without one, or no kitchens module', async () => {
    const { users, useCase } = build();
    const user = users.grant(PHONE, 'kitchen', KITCHEN.id);
    const other = '00000000-0000-4000-8000-0000000000cb';

    expect(
      (await useCase.execute(principalOf(user.id, other))).kitchen,
    ).toBeNull();
    expect(
      (await useCase.execute(principalOf(user.id, null))).kitchen,
    ).toBeNull();
    const unbound = build(false);
    const again = unbound.users.grant(PHONE, 'kitchen', KITCHEN.id);
    expect(
      (await unbound.useCase.execute(principalOf(again.id, KITCHEN.id)))
        .kitchen,
    ).toBeNull();
  });

  it('refuses a disabled user with ACCOUNT_DISABLED', async () => {
    const { users, useCase } = build();
    const user = users.grant(PHONE, 'kitchen', KITCHEN.id);
    users.disable(user.id, new Date('2026-12-23T09:00:00.000Z'));

    await expect(
      useCase.execute(principalOf(user.id, KITCHEN.id)),
    ).rejects.toMatchObject({ code: ErrorCode.ACCOUNT_DISABLED });
  });
});
