import { FixedClock } from '@common/time/fixed-clock.fake';
import { InMemoryAuditLog } from '@infra/audit/in-memory-audit-log.fake';
import { FixedChatConversations } from '../domain/fakes/fixed-chat-conversations.fake';
import { FixedFeedPostAdminQueries } from '../domain/fakes/fixed-feed-post-admin-queries.fake';
import { InMemoryFeedBans } from '../domain/fakes/in-memory-feed-bans.fake';
import { InMemoryFeedPosts } from '../domain/fakes/in-memory-feed-posts.fake';
import { InMemoryFeedReports } from '../domain/fakes/in-memory-feed-reports.fake';
import { InMemoryFeedSellerApplications } from '../domain/fakes/in-memory-feed-seller-applications.fake';
import { InMemoryModerationActionLog } from '../domain/fakes/in-memory-moderation-action-log.fake';
import { RecordedModerationNotices } from '../domain/fakes/recorded-moderation-notices.fake';
import type { AdminFeedBuyRequest } from '../domain/admin-feed-buy-request.type';
import type { AdminFeedListing } from '../domain/admin-feed-listing.type';
import type { FeedReport } from '../domain/feed-report.type';
import type { ReportTargetType } from '../domain/report-target-type.type';

/** 2026-12-27 06:18 UTC, when the kit's clock starts. */
export const MODERATION_KIT_NOW = new Date('2026-12-27T06:18:00.000Z');

/**
 * The moderation use cases' collaborators in memory (unit tests only): buyer-1 (سلطان),
 * seller-1 (مؤسسة السهل) and buyer-2 (منصور) as customers, admin-1 (عبدالرحمن); listing-1
 * (seller-1's, active) and request-1 (buyer-2's, open); conversation-1 between buyer-1 and
 * seller-1 about listing-1. `report` stores a report as `POST` would.
 */
export function moderationTestKit() {
  const names = new Map([
    ['buyer-1', 'سلطان القحطاني'],
    ['seller-1', 'مؤسسة السهل للأعلاف'],
    ['buyer-2', 'منصور الحربي'],
    ['admin-1', 'عبدالرحمن'],
  ]);
  const clock = new FixedClock(MODERATION_KIT_NOW);
  const bans = new InMemoryFeedBans(names);
  for (const id of ['buyer-1', 'seller-1', 'buyer-2']) bans.add(id);
  const reports = new InMemoryFeedReports(names, bans.isBanned);
  const posts = new InMemoryFeedPosts();
  posts.add({
    type: 'feed_listing',
    id: 'listing-1',
    ownerId: 'seller-1',
    title: 'علف ماشية حلّاب',
    status: 'active',
  });
  posts.add({
    type: 'feed_buy_request',
    id: 'request-1',
    ownerId: 'buyer-2',
    title: 'مطلوب 5 طن برسيم',
    status: 'open',
  });
  const chat = new FixedChatConversations();
  chat.conversations.push({
    id: 'conversation-1',
    participants: [
      { id: 'buyer-1', name: 'سلطان القحطاني' },
      { id: 'seller-1', name: 'مؤسسة السهل للأعلاف' },
    ],
    context: { type: 'feed_listing', id: 'listing-1' },
  });
  const report = async (
    reporterId: string,
    targetType: ReportTargetType,
    targetId: string,
    over: Partial<Pick<FeedReport, 'reportedUserId' | 'createdAt'>> = {},
  ): Promise<FeedReport> => {
    const context =
      targetType === 'buy_request'
        ? { type: 'feed_buy_request' as const, id: targetId }
        : {
            type: 'feed_listing' as const,
            id: targetType === 'listing' ? targetId : 'listing-1',
          };
    const owner = (await posts.find(context))?.ownerId ?? 'seller-1';
    return (
      await reports.createOrFindOpen({
        reporterId,
        targetType,
        targetId,
        reportedUserId: over.reportedUserId ?? owner,
        reason: 'fraud',
        note: null,
        context,
        contextTitle: 'علف ماشية حلّاب',
        createdAt: over.createdAt ?? clock.now(),
      })
    ).report;
  };
  const queries = new FixedFeedPostAdminQueries();
  const type = {
    id: 'type-1',
    code: 'alfalfa',
    name: { ar: 'برسيم', en: 'Alfalfa' },
  };
  /** Stores feed's admin row of a listing (`queries.listings`). */
  const listing = (
    id: string,
    status: AdminFeedListing['status'],
    createdAt = clock.now(),
  ) => {
    const row: AdminFeedListing = {
      id,
      type,
      title: 'علف ماشية حلّاب',
      description: null,
      quantity: 120,
      minOrderQuantity: null,
      unit: 'bale',
      unitWeightKg: 20,
      priceHalalasPerUnit: 3800,
      pricePerKgHalalas: 190,
      city: 'الخرج',
      images: [],
      deliveryAvailable: false,
      deliveryNotes: null,
      status,
      expiresAt: new Date('2027-01-24T09:00:00.000Z'),
      seller: {
        id: 'seller-1',
        name: 'مؤسسة السهل للأعلاف',
        city: 'الخرج',
        sellerSince: null,
        feedBanned: false,
        phone: '+966501234567',
      },
      removedAt: null,
      removedReasonCode: null,
      removedNote: null,
      removedBy: null,
      createdAt,
      updatedAt: createdAt,
    };
    queries.listings.push(row);
    return row;
  };
  /** Stores feed's admin row of a buy request (`queries.buyRequests`). */
  const buyRequest = (
    id: string,
    status: AdminFeedBuyRequest['status'],
    createdAt = clock.now(),
  ) => {
    const row: AdminFeedBuyRequest = {
      id,
      type,
      quantity: 5,
      unit: 'ton',
      unitWeightKg: null,
      budgetHalalasPerUnit: null,
      city: 'الرياض',
      neededBy: null,
      notes: null,
      status,
      expiresAt: new Date('2027-01-08T07:00:00.000Z'),
      responsesCount: 0,
      owner: {
        id: 'buyer-2',
        name: 'منصور الحربي',
        phone: '+966500000002',
        feedBanned: false,
      },
      removedAt: null,
      removedReasonCode: null,
      removedNote: null,
      removedBy: null,
      createdAt,
    };
    queries.buyRequests.push(row);
    return row;
  };
  return {
    clock,
    listing,
    buyRequest,
    bans,
    reports,
    posts,
    chat,
    report,
    log: new InMemoryModerationActionLog(names),
    audit: new InMemoryAuditLog(),
    notices: new RecordedModerationNotices(),
    applications: new InMemoryFeedSellerApplications(),
    queries,
    transactions: { run: <T>(work: () => Promise<T>) => work() },
  };
}

export type ModerationTestKit = ReturnType<typeof moderationTestKit>;
