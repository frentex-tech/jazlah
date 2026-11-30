/** Where a story is in its review: `pending` until an admin approves it (it then shows in the public feed) or rejects it. */
export const STORY_STATUSES = ['pending', 'approved', 'rejected'] as const;
