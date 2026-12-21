import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { assertCanGrant } from './assert-can-grant';

const manager = { isOwner: false, permissions: ['staff', 'orders'] } as const;
const role = (...permissions: ('staff' | 'orders' | 'finance')[]) => ({
  isOwner: false,
  permissions,
});

describe('assertCanGrant', () => {
  it('lets an owner give anything, the owner role included', () => {
    const owner = { isOwner: true, permissions: [] };
    expect(() => assertCanGrant(owner, role('finance'))).not.toThrow();
    expect(() =>
      assertCanGrant(owner, { isOwner: true, permissions: [] }),
    ).not.toThrow();
  });

  it('lets anyone else give what they hold, or less', () => {
    expect(() =>
      assertCanGrant(manager, role('staff', 'orders')),
    ).not.toThrow();
    expect(() => assertCanGrant(manager, role())).not.toThrow();
  });

  it('refuses an area they lack, the owner role, and an unknown actor', () => {
    for (const [actor, granted] of [
      [manager, role('staff', 'finance')],
      [manager, { isOwner: true, permissions: [] }],
      [null, role('staff')],
    ] as const) {
      expect(() => assertCanGrant(actor, granted)).toThrow(
        new AppError(ErrorCode.PERMISSION_NOT_HELD),
      );
    }
  });

  it('answers TARGET_ABOVE_YOU when asked to, for the person or role being changed', () => {
    expect(() =>
      assertCanGrant(manager, role('finance'), ErrorCode.TARGET_ABOVE_YOU),
    ).toThrow(new AppError(ErrorCode.TARGET_ABOVE_YOU));
  });
});
