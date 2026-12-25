import { readOnlyReasonOf } from './read-only-reason-of';

describe('readOnlyReasonOf', () => {
  const none = { blockedByMe: false, blockedMe: false };
  it('takes the first reason of chat.md §2.1', () => {
    expect(readOnlyReasonOf(none, false, true)).toBeNull();
    expect(readOnlyReasonOf(none, false, false)).toBe('context_unavailable');
    expect(readOnlyReasonOf(none, true, false)).toBe('counterpart_deactivated');
    expect(
      readOnlyReasonOf({ blockedByMe: false, blockedMe: true }, true, false),
    ).toBe('blocked_me');
    expect(
      readOnlyReasonOf({ blockedByMe: true, blockedMe: true }, true, false),
    ).toBe('blocked_by_me');
  });
});
