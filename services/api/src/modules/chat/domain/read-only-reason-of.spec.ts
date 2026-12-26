import { readOnlyReasonOf } from './read-only-reason-of';

describe('readOnlyReasonOf', () => {
  const none = { blockedByMe: false, blockedMe: false };
  it('takes the first reason of chat.md §2.1', () => {
    expect(readOnlyReasonOf(none, false, true, false)).toBeNull();
    expect(readOnlyReasonOf(none, false, false, false)).toBe(
      'context_unavailable',
    );
    expect(readOnlyReasonOf(none, true, false, false)).toBe(
      'counterpart_deactivated',
    );
    expect(
      readOnlyReasonOf(
        { blockedByMe: false, blockedMe: true },
        true,
        false,
        false,
      ),
    ).toBe('blocked_me');
    expect(
      readOnlyReasonOf(
        { blockedByMe: true, blockedMe: true },
        true,
        false,
        false,
      ),
    ).toBe('blocked_by_me');
  });

  it('puts the caller’s feed ban after blocked_by_me and before everything else', () => {
    const mine = { blockedByMe: true, blockedMe: false };
    const theirs = { blockedByMe: false, blockedMe: true };
    expect(readOnlyReasonOf(none, false, true, true)).toBe('feed_banned');
    expect(readOnlyReasonOf(theirs, true, false, true)).toBe('feed_banned');
    expect(readOnlyReasonOf(mine, false, true, true)).toBe('blocked_by_me');
  });
});
