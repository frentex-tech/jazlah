import { InMemoryCampaignRepository } from '../domain/fakes/in-memory-campaign.repository.fake';
import { CAMPAIGN_TEST_CONTENT } from './campaign-test-content.fake';
import { GetCampaignUseCase } from './get-campaign.use-case';

describe('GetCampaignUseCase', () => {
  it('answers the campaign with its reach, NOT_FOUND for none', async () => {
    const campaigns = new InMemoryCampaignRepository();
    const campaign = await campaigns.create(CAMPAIGN_TEST_CONTENT);
    const useCase = new GetCampaignUseCase(campaigns);
    expect(await useCase.execute(campaign.id)).toEqual({
      campaign,
      stats: {
        targeted: 0,
        sent: 0,
        failed: 0,
        readCount: 0,
        skipped: { dailyCap: 0, noConsent: 0, unreachable: 0 },
      },
    });
    await expect(useCase.execute('nope')).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
  });
});
