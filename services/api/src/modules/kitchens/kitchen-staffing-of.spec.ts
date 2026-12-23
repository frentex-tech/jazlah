import type { KitchenAccess } from '@modules/users';
import { kitchenStaffingOf } from './kitchen-staffing-of';

function access(
  name: string,
  invitedAt: string,
  isActive: boolean,
): KitchenAccess {
  return {
    userId: name,
    kitchenId: 'k',
    name,
    phone: '+966512345678',
    isActive,
    lastSignInAt: null,
    invitedAt: new Date(invitedAt),
  };
}

describe('kitchenStaffingOf', () => {
  it('names the earliest-invited active user and counts the active ones', () => {
    expect(
      kitchenStaffingOf([
        access('فهد', '2026-12-23T10:00:00.000Z', true),
        access('سالم', '2026-12-23T08:00:00.000Z', false),
        access('خالد', '2026-12-23T09:00:00.000Z', true),
      ]),
    ).toEqual({ supervisor: { name: 'خالد' }, usersCount: 2 });
  });

  it('has no supervisor without an active user', () => {
    expect(
      kitchenStaffingOf([access('سالم', '2026-12-23T08:00:00.000Z', false)]),
    ).toEqual({ supervisor: null, usersCount: 0 });
  });
});
