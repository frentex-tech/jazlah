import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { CampaignStateMachine } from './campaign.state-machine';
import type { Campaign } from './campaign.type';
import type { CampaignStatus } from './campaign-status.type';

const AT = new Date('2026-12-19T10:00:00Z');
const campaign = (status: CampaignStatus): Campaign => ({
  id: 'c1',
  titleAr: 'ع',
  titleEn: 'T',
  bodyAr: 'ن',
  bodyEn: 'B',
  segment: { kind: 'all' },
  link: null,
  status,
  scheduledAt: null,
  sentAt: null,
  createdAt: AT,
});
function codeOf(work: () => unknown): string | undefined {
  try {
    work();
  } catch (error) {
    return error instanceof AppError ? error.code : 'not-app-error';
  }
  return undefined;
}

describe('CampaignStateMachine', () => {
  it('edits and schedules only a draft', () => {
    expect(
      CampaignStateMachine.edit(campaign('draft'), { titleEn: 'New' }).titleEn,
    ).toBe('New');
    expect(CampaignStateMachine.schedule(campaign('draft'), AT)).toMatchObject({
      status: 'scheduled',
      scheduledAt: AT,
    });
    // Each state says why: scheduled, already sent (or sending), or cancelled.
    for (const [status, code] of [
      ['scheduled', ErrorCode.CAMPAIGN_NOT_EDITABLE],
      ['sending', ErrorCode.CAMPAIGN_ALREADY_SENT],
      ['sent', ErrorCode.CAMPAIGN_ALREADY_SENT],
      ['cancelled', ErrorCode.CAMPAIGN_CANCELLED],
    ] as const) {
      expect(
        codeOf(() => CampaignStateMachine.edit(campaign(status), {})),
      ).toBe(code);
      expect(
        codeOf(() => CampaignStateMachine.schedule(campaign(status), AT)),
      ).toBe(code);
    }
  });

  it('cancels only a scheduled campaign', () => {
    expect(CampaignStateMachine.cancel(campaign('scheduled')).status).toBe(
      'cancelled',
    );
    for (const [status, code] of [
      ['draft', ErrorCode.CAMPAIGN_NOT_CANCELLABLE],
      ['sending', ErrorCode.CAMPAIGN_ALREADY_SENT],
      ['sent', ErrorCode.CAMPAIGN_ALREADY_SENT],
      ['cancelled', ErrorCode.CAMPAIGN_CANCELLED],
    ] as const) {
      expect(codeOf(() => CampaignStateMachine.cancel(campaign(status)))).toBe(
        code,
      );
    }
  });

  it('starts a scheduled campaign and finishes a sending one, nothing else', () => {
    expect(CampaignStateMachine.start(campaign('scheduled'))?.status).toBe(
      'sending',
    );
    expect(CampaignStateMachine.start(campaign('cancelled'))).toBeNull();
    expect(CampaignStateMachine.finish(campaign('sending'), AT)).toMatchObject({
      status: 'sent',
      sentAt: AT,
    });
    expect(CampaignStateMachine.finish(campaign('scheduled'), AT)).toBeNull();
  });
});
