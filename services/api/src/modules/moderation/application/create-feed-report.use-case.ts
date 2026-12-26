import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { checkDecisionReason } from '../domain/check-decision-reason';
import type { FeedPostRef } from '../domain/feed-post-ref.type';
import {
  CHAT_CONVERSATIONS,
  type ChatConversations,
} from '../domain/ports/chat-conversations.port';
import { FEED_POSTS, type FeedPosts } from '../domain/ports/feed-posts.port';
import {
  FEED_REPORTS,
  type FeedReportRepository,
} from '../domain/ports/feed-report.repository.port';
import type { ReportReason } from '../domain/report-reason.type';
import { REPORT_TARGET_CONTEXTS } from '../domain/report-target-contexts.constants';
import type { ReportTargetType } from '../domain/report-target-type.type';
import { toModerationNote } from '../domain/to-moderation-note';
import type { CreatedFeedReport } from './created-feed-report.type';

/**
 * A customer reports a listing, a buy request or a conversation (contract §5.1).
 * NOT_FOUND for a post the caller can't see or a conversation they aren't in;
 * REPORT_OWN_CONTENT for their own post. The reported user (§4) and the context snapshot
 * are fixed now. A second report while the first is open answers that one (`created:
 * false`). A banned reporter can still report. The flags are the controller's.
 */
@Injectable()
export class CreateFeedReportUseCase {
  constructor(
    @Inject(FEED_REPORTS)
    private readonly reports: Pick<FeedReportRepository, 'createOrFindOpen'>,
    @Inject(FEED_POSTS)
    private readonly posts: Pick<FeedPosts, 'find' | 'isVisibleTo'>,
    @Inject(CHAT_CONVERSATIONS)
    private readonly chat: Pick<ChatConversations, 'find'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(
    command: Readonly<{
      reporterId: string;
      targetType: ReportTargetType;
      targetId: string;
      reason: ReportReason;
      note: string | null;
    }>,
  ): Promise<CreatedFeedReport> {
    const details = checkDecisionReason({
      reasonCode: null,
      note: command.note,
    });
    if (details.length > 0)
      throw new AppError(ErrorCode.VALIDATION_FAILED, { details });
    const { reporterId, targetType, targetId } = command;
    const about =
      targetType === 'conversation'
        ? await this.conversationTarget(reporterId, targetId)
        : await this.postTarget(reporterId, {
            type: REPORT_TARGET_CONTEXTS[targetType],
            id: targetId,
          });
    return this.reports.createOrFindOpen({
      reporterId,
      targetType,
      targetId,
      reportedUserId: about.reportedUserId,
      reason: command.reason,
      note: toModerationNote(command.note),
      context: about.context,
      contextTitle: about.title,
      createdAt: this.clock.now(),
    });
  }

  private async postTarget(reporterId: string, ref: FeedPostRef) {
    const post = await this.posts.find(ref);
    if (post === null) throw new AppError(ErrorCode.NOT_FOUND);
    if (post.ownerId === reporterId)
      throw new AppError(ErrorCode.REPORT_OWN_CONTENT);
    if (!(await this.posts.isVisibleTo(ref, reporterId)))
      throw new AppError(ErrorCode.NOT_FOUND);
    return { reportedUserId: post.ownerId, context: ref, title: post.title };
  }

  private async conversationTarget(reporterId: string, conversationId: string) {
    const conversation = await this.chat.find(conversationId);
    const other = conversation?.participants.find((p) => p.id !== reporterId);
    if (
      conversation === null ||
      other === undefined ||
      !conversation.participants.some((p) => p.id === reporterId)
    )
      throw new AppError(ErrorCode.NOT_FOUND);
    // ASSUMPTION: a conversation whose post row is gone can't be reported (the snapshot needs its title).
    const post = await this.posts.find(conversation.context);
    if (post === null) throw new AppError(ErrorCode.NOT_FOUND);
    return {
      reportedUserId: other.id,
      context: conversation.context,
      title: post.title,
    };
  }
}
