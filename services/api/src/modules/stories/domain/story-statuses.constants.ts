/**
 * Where a story is in its review: `pending` until an admin approves it (it then shows in
 * the public feed until it expires) or rejects it; under post-moderation `approved` at
 * once. An admin may hide an `approved` story (`hidden`).
 */
export const STORY_STATUSES = [
  'pending',
  'approved',
  'rejected',
  'hidden',
] as const;
