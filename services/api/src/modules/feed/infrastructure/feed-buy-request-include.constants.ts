/** What a buy request row is read with: its type, whether the requester's account is live (O-6), and how many sellers responded. */
export const FEED_BUY_REQUEST_INCLUDE = {
  type: true,
  requester: {
    select: { disabledAt: true, deletedAt: true, feedBanned: true },
  },
  _count: { select: { responses: true } },
} as const;
