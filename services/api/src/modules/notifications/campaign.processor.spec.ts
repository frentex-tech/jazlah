import type { Job } from 'bullmq';
import { FixedClock } from '@common/time/fixed-clock.fake';
import { RunDueCampaignsUseCase } from './application/run-due-campaigns.use-case';
import { CAMPAIGN_TEST_CONTENT } from './application/campaign-test-content.fake';
import { CampaignProcessor } from './campaign.processor';
import { FixedCampaignFeature } from './domain/fakes/fixed-campaign-feature.fake';
import { InMemoryCampaignAudience } from './domain/fakes/in-memory-campaign-audience.fake';
import { InMemoryCampaignRepository } from './domain/fakes/in-memory-campaign.repository.fake';

it('runs the due campaigns, and a second run sends nothing again', async () => {
  // 13:00 in Riyadh.
  const now = new Date('2026-12-19T10:00:00Z');
  const campaigns = new InMemoryCampaignRepository();
  const draft = await campaigns.create(CAMPAIGN_TEST_CONTENT);
  await campaigns.save({ ...draft, status: 'scheduled', scheduledAt: now });
  const add = jest.fn().mockResolvedValue(undefined);
  const processor = new CampaignProcessor(
    new RunDueCampaignsUseCase(
      campaigns,
      new InMemoryCampaignAudience([
        { id: 'u1', reachable: true, device: true },
      ]),
      new FixedCampaignFeature(),
      { run: (work) => work() },
      new FixedClock(now),
      { add },
    ),
  );
  await processor.process({ name: 'run' } as Job);
  await processor.process({ name: 'run' } as Job);
  expect(add).toHaveBeenCalledTimes(1);
  expect((await campaigns.find(draft.id))?.status).toBe('sent');
});
