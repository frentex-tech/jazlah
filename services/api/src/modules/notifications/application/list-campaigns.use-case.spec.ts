import { InMemoryCampaignRepository } from '../domain/fakes/in-memory-campaign.repository.fake';
import { CAMPAIGN_TEST_CONTENT } from './campaign-test-content.fake';
import { ListCampaignsUseCase } from './list-campaigns.use-case';

describe('ListCampaignsUseCase', () => {
  it('answers each campaign with its reach', async () => {
    const campaigns = new InMemoryCampaignRepository();
    const campaign = await campaigns.create(CAMPAIGN_TEST_CONTENT);
    await campaigns.addRecipients(campaign.id, ['u1', 'u2']);
    const page = await new ListCampaignsUseCase(campaigns).execute({
      cursor: null,
      limit: 20,
    });
    expect(page).toEqual({
      items: [
        {
          campaign,
          stats: {
            targeted: 2,
            sent: 0,
            failed: 0,
            readCount: 0,
            skipped: { dailyCap: 0, noConsent: 0, unreachable: 0 },
          },
        },
      ],
      nextCursor: null,
    });
  });
});
