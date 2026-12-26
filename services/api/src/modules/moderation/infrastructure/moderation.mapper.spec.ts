import type {
  FeedModerationActionLog,
  FeedReport,
} from '@infra/database/generated/prisma/client';
import { ModerationMapper } from './moderation.mapper';

const AT = new Date('2026-12-26T09:00:00.000Z');

const reportRow = (over: Partial<FeedReport> = {}): FeedReport => ({
  id: 'r1',
  number: 2001,
  reporterId: 'u1',
  targetType: 'conversation',
  targetId: 'c1',
  reportedUserId: 'u2',
  reason: 'fraud',
  note: null,
  status: 'open',
  contextType: 'feed_listing',
  contextId: 'l1',
  contextTitle: 'شعير',
  closedAt: null,
  createdAt: AT,
  updatedAt: AT,
  ...over,
});

it('maps a report with its post context, and names it for the admin desk', () => {
  const report = ModerationMapper.toReport(reportRow());
  expect(report).toEqual({
    id: 'r1',
    number: 2001,
    reporterId: 'u1',
    targetType: 'conversation',
    targetId: 'c1',
    reportedUserId: 'u2',
    reason: 'fraud',
    note: null,
    status: 'open',
    context: { type: 'feed_listing', id: 'l1' },
    contextTitle: 'شعير',
    closedAt: null,
    createdAt: AT,
  });
  expect(
    ModerationMapper.toAdminReport(
      report,
      new Map([['u1', 'سارة']]),
      new Set(['u2']),
    ),
  ).toMatchObject({
    reporter: { id: 'u1', name: 'سارة' },
    reportedUser: { id: 'u2', name: null, feedBanned: true },
  });
});

it('refuses a context type the check constraint does not allow', () => {
  expect(() =>
    ModerationMapper.toReport(reportRow({ contextType: 'conversation' })),
  ).toThrow();
});

it('maps a step with its actor, and a cascade without one', () => {
  const row: FeedModerationActionLog = {
    id: 's1',
    action: 'report_warned',
    reportId: 'r1',
    subjectType: 'feed_report',
    subjectId: 'r1',
    causedById: null,
    actorId: 'a1',
    note: 'تنبيه',
    createdAt: AT,
  };
  expect(ModerationMapper.toStep(row, new Map([['a1', 'أحمد']]))).toEqual({
    id: 's1',
    kind: 'report_warned',
    reportId: 'r1',
    subjectType: 'feed_report',
    subjectId: 'r1',
    causedById: null,
    actor: { id: 'a1', name: 'أحمد' },
    note: 'تنبيه',
    createdAt: AT,
  });
  expect(
    ModerationMapper.toStep(
      { ...row, action: 'closed_by_cascade', actorId: null, causedById: 's0' },
      new Map(),
    ),
  ).toMatchObject({ kind: 'closed_by_cascade', actor: null, causedById: 's0' });
});

it('maps a ban state with the banning staff member named', () => {
  expect(
    ModerationMapper.toBanState(
      {
        id: 'u2',
        phone: '+966500000001',
        isFeedSeller: true,
        feedBanned: true,
        feedBannedAt: AT,
        feedBanReason: 'احتيال',
        feedBannedBy: 'a1',
        feedBanReportId: 'r1',
      },
      new Map([
        ['u2', 'خالد'],
        ['a1', 'أحمد'],
      ]),
    ),
  ).toEqual({
    id: 'u2',
    name: 'خالد',
    phone: '+966500000001',
    isFeedSeller: true,
    feedBanned: true,
    feedBannedAt: AT,
    feedBanReason: 'احتيال',
    bannedBy: { id: 'a1', name: 'أحمد' },
    reportId: 'r1',
  });
});
