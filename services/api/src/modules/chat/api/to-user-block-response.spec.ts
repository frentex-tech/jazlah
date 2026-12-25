import { toUserBlockResponse } from './to-user-block-response';

describe('toUserBlockResponse', () => {
  it('writes blockedAt as ISO, or null', () => {
    const at = new Date('2026-12-27T10:00:00.000Z');
    expect(
      toUserBlockResponse({
        userId: 'u',
        name: null,
        blocked: true,
        blockedAt: at,
      }),
    ).toEqual({
      userId: 'u',
      name: null,
      blocked: true,
      blockedAt: '2026-12-27T10:00:00.000Z',
    });
    expect(
      toUserBlockResponse({
        userId: 'u',
        name: null,
        blocked: false,
        blockedAt: null,
      }).blockedAt,
    ).toBeNull();
  });
});
