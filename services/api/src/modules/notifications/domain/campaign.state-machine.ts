import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { Campaign } from './campaign.type';
import type { CampaignContent } from './campaign-content.type';

/**
 * The only place a campaign's status changes: draft → scheduled → sending → sent, and
 * scheduled → cancelled. Only a draft is edited, deleted or sent; once a batch has gone
 * out (`sending`) it can no longer be cancelled.
 */
export class CampaignStateMachine {
  /** Each state answers with its own reason: cancelled, already sent (or sending), or scheduled. */
  static assertDraft(campaign: Campaign): void {
    if (campaign.status === 'draft') return;
    throw new AppError(
      campaign.status === 'cancelled'
        ? ErrorCode.CAMPAIGN_CANCELLED
        : campaign.status === 'scheduled'
          ? ErrorCode.CAMPAIGN_NOT_EDITABLE
          : ErrorCode.CAMPAIGN_ALREADY_SENT,
    );
  }

  static edit(campaign: Campaign, changes: Partial<CampaignContent>): Campaign {
    CampaignStateMachine.assertDraft(campaign);
    return { ...campaign, ...changes };
  }

  static schedule(campaign: Campaign, at: Date): Campaign {
    CampaignStateMachine.assertDraft(campaign);
    return { ...campaign, status: 'scheduled', scheduledAt: at };
  }

  static cancel(campaign: Campaign): Campaign {
    if (campaign.status === 'cancelled')
      throw new AppError(ErrorCode.CAMPAIGN_CANCELLED);
    if (campaign.status !== 'scheduled')
      throw new AppError(
        campaign.status === 'draft'
          ? ErrorCode.CAMPAIGN_NOT_CANCELLABLE
          : ErrorCode.CAMPAIGN_ALREADY_SENT,
      );
    return { ...campaign, status: 'cancelled' };
  }

  /** Null when the campaign is not due to start (cancelled meanwhile, already started). */
  static start(campaign: Campaign): Campaign | null {
    return campaign.status === 'scheduled'
      ? { ...campaign, status: 'sending' }
      : null;
  }

  static finish(campaign: Campaign, at: Date): Campaign | null {
    return campaign.status === 'sending'
      ? { ...campaign, status: 'sent', sentAt: at }
      : null;
  }
}
