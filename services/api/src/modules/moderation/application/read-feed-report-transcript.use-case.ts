import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { encodePageCursor } from '@common/pagination/encode-page-cursor';
import type { PageRequest } from '@common/pagination/page-request.type';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { formatReportNumber } from '../domain/format-report-number';
import { MODERATION_AUDIT } from '../domain/moderation-audit-actions.constants';
import {
  CHAT_CONVERSATIONS,
  type ChatConversations,
} from '../domain/ports/chat-conversations.port';
import {
  FEED_REPORTS,
  type FeedReportRepository,
} from '../domain/ports/feed-report.repository.port';
import type { TranscriptView } from './transcript-view.type';

/**
 * A reported conversation's messages up to the report's time, oldest first (contract
 * §5.4), whatever the report's status: NOT_FOUND for a report of a listing or buy request.
 * Every page writes its audit row first (`feed.conversation.transcript_viewed`, with the
 * cursor asked for). The `chat` flag is the controller's.
 */
@Injectable()
export class ReadFeedReportTranscriptUseCase {
  constructor(
    @Inject(FEED_REPORTS)
    private readonly reports: Pick<FeedReportRepository, 'find'>,
    @Inject(CHAT_CONVERSATIONS) private readonly chat: ChatConversations,
    @Inject(AuditLogWriter)
    private readonly audit: Pick<AuditLogWriter, 'write'>,
  ) {}

  async execute(
    adminId: string,
    ip: string | null,
    reportId: string,
    page: PageRequest,
  ): Promise<TranscriptView> {
    const report = await this.reports.find(reportId);
    const conversation =
      report?.targetType === 'conversation'
        ? await this.chat.find(report.targetId)
        : null;
    if (report === null || conversation === null)
      throw new AppError(ErrorCode.NOT_FOUND);
    await this.audit.write({
      actorId: adminId,
      action: MODERATION_AUDIT.transcriptViewed.action,
      entity: MODERATION_AUDIT.transcriptViewed.entity,
      entityId: conversation.id,
      entityLabel: formatReportNumber(report.number),
      metadata: {
        reportId: report.id,
        reportNumber: report.number,
        cursor: page.cursor === null ? null : encodePageCursor(page.cursor),
      },
      ip,
      after: { reportNumber: formatReportNumber(report.number) },
    });
    return {
      conversationId: conversation.id,
      participants: conversation.participants,
      page: await this.chat.transcript({
        conversationId: conversation.id,
        until: report.createdAt,
        page,
      }),
    };
  }
}
