import type { CampaignContent } from './campaign-content.type';
import type { CampaignStatus } from './campaign-status.type';
/** A marketing push campaign; its status changes only through `CampaignStateMachine`. */
export type Campaign = CampaignContent &
  Readonly<{
    id: string;
    status: CampaignStatus;
    /** Null while a draft. */
    scheduledAt: Date | null;
    /** Null until every recipient is processed. */
    sentAt: Date | null;
    createdAt: Date;
  }>;
