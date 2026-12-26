import type { AdminFeedReport } from '../domain/admin-feed-report.type';

/** Conversation report #2041 as contract §5.4 shows it, in review (unit tests only). */
export const CONVERSATION_REPORT_2041: AdminFeedReport = {
  id: 'c2d3e4f5-a6b7-4c8d-9e0f-1a2b3c4d5e6f',
  number: 2041,
  reporterId: '4d5e6f70-8192-4a3b-b4c5-d6e7f8091a2b',
  targetType: 'conversation',
  targetId: '5f1c2d3e-4a5b-4c6d-8e7f-9a0b1c2d3e4f',
  reportedUserId: '2b3c4d5e-6f70-4812-9a3b-4c5d6e7f8091',
  reason: 'fraud',
  note: null,
  status: 'in_review',
  context: { type: 'feed_listing', id: '9e0f1a2b-3c4d-4e5f-8a6b-7c8d9e0f1a2b' },
  contextTitle: 'علف ماشية حلّاب',
  closedAt: null,
  createdAt: new Date('2026-11-11T06:18:00.000Z'),
  reporter: {
    id: '4d5e6f70-8192-4a3b-b4c5-d6e7f8091a2b',
    name: 'سلطان القحطاني',
  },
  reportedUser: {
    id: '2b3c4d5e-6f70-4812-9a3b-4c5d6e7f8091',
    name: 'مؤسسة السهل للأعلاف',
    feedBanned: false,
  },
};
