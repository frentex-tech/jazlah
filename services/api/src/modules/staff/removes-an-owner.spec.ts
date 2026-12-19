import { removesAnOwner } from './removes-an-owner';

const owner = { isOwner: true, active: true };

describe('removesAnOwner', () => {
  it('is true when an active owner is demoted or deactivated', () => {
    expect(removesAnOwner(owner, { isOwner: false, active: true })).toBe(true);
    expect(removesAnOwner(owner, { isOwner: true, active: false })).toBe(true);
  });

  it('is false when the owner stays an active owner', () => {
    expect(removesAnOwner(owner, owner)).toBe(false);
  });

  it('is false for staff who are not active owners', () => {
    expect(
      removesAnOwner(
        { isOwner: false, active: true },
        { isOwner: false, active: false },
      ),
    ).toBe(false);
    expect(
      removesAnOwner(
        { isOwner: true, active: false },
        { isOwner: false, active: false },
      ),
    ).toBe(false);
  });
});
