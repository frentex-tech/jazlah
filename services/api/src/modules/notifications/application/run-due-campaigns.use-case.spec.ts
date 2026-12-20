import { FixedClock } from '@common/time/fixed-clock.fake';
import { InMemoryCampaignAudience } from '../domain/fakes/in-memory-campaign-audience.fake';
import { InMemoryCampaignRepository } from '../domain/fakes/in-memory-campaign.repository.fake';
import { FixedCampaignFeature } from '../domain/fakes/fixed-campaign-feature.fake';
import { CAMPAIGN_TEST_CONTENT } from './campaign-test-content.fake';
import { RunDueCampaignsUseCase } from './run-due-campaigns.use-case';

// 13:00 in Riyadh.
const NOW = new Date('2026-12-19T10:00:00Z');
const customers = Array.from({ length: 501 }, (_, index) => ({
  id: `u${index}`,
  reachable: index !== 0,
  device: true,
}));

function setup(now = NOW) {
  const campaigns = new InMemoryCampaignRepository();
  const clock = new FixedClock(now);
  const added: string[] = [];
  const feature = new FixedCampaignFeature();
  const audience = new InMemoryCampaignAudience(customers);
  const useCase = new RunDueCampaignsUseCase(
    campaigns,
    audience,
    feature,
    { run: (work) => work() },
    clock,
    {
      add: (_name: string, data: unknown) => {
        added.push(JSON.stringify(data));
        return Promise.resolve(Object.create(null) as never);
      },
    },
  );
  return { campaigns, clock, added, feature, audience, useCase };
}

async function scheduled(campaigns: InMemoryCampaignRepository, at = NOW) {
  const draft = await campaigns.create(CAMPAIGN_TEST_CONTENT);
  return campaigns.save({ ...draft, status: 'scheduled', scheduledAt: at });
}

describe('RunDueCampaignsUseCase', () => {
  it('snapshots the audience, sends it in batches of 500 and marks it sent', async () => {
    const { campaigns, added, useCase } = setup();
    const campaign = await scheduled(campaigns);
    await useCase.execute(new AbortController().signal);
    expect(campaigns.recipients).toHaveLength(500);
    expect(added).toHaveLength(500);
    expect(added[0]).toBe(JSON.stringify({ id: `${campaign.id}:u1` }));
    expect(await campaigns.find(campaign.id)).toMatchObject({
      status: 'sent',
      sentAt: NOW,
    });
  });

  it('runs twice without sending twice', async () => {
    const { campaigns, added, useCase } = setup();
    await scheduled(campaigns);
    await useCase.execute(new AbortController().signal);
    await useCase.execute(new AbortController().signal);
    expect(added).toHaveLength(500);
  });

  it('skips customers who already had a campaign that Riyadh day', async () => {
    const { campaigns, added, useCase } = setup();
    await scheduled(campaigns);
    await useCase.execute(new AbortController().signal);
    const second = await scheduled(campaigns);
    await useCase.execute(new AbortController().signal);
    expect(added).toHaveLength(500);
    expect(
      campaigns.recipients.filter(
        (row) => row.campaignId === second.id && row.status === 'skipped',
      ),
    ).toHaveLength(500);
    expect((await campaigns.find(second.id))?.status).toBe('sent');
  });

  it('counts the capped recipients as skipped (daily cap) and still completes the job', async () => {
    const { campaigns, useCase } = setup();
    await scheduled(campaigns);
    await useCase.execute(new AbortController().signal);
    const second = await scheduled(campaigns);
    await expect(
      useCase.execute(new AbortController().signal),
    ).resolves.toBeUndefined();
    expect((await campaigns.statsOf([second.id])).get(second.id)).toMatchObject(
      {
        targeted: 500,
        sent: 0,
        skipped: { dailyCap: 500, noConsent: 0, unreachable: 0 },
      },
    );
  });

  it('skips a customer who withdrew consent after the snapshot (no consent)', async () => {
    const { campaigns, added, audience, useCase } = setup();
    const draft = await scheduled(campaigns);
    // Snapshotted while u1 and u2 consented, then u1 withdrew before the batch.
    await campaigns.save({ ...draft, status: 'sending' });
    await campaigns.addRecipients(draft.id, ['u1', 'u2']);
    audience.withdraw('u1');
    await useCase.execute(new AbortController().signal);
    expect(added).toEqual([JSON.stringify({ id: `${draft.id}:u2` })]);
    expect((await campaigns.statsOf([draft.id])).get(draft.id)).toMatchObject({
      targeted: 2,
      sent: 1,
      skipped: { dailyCap: 0, noConsent: 1, unreachable: 0 },
    });
    expect((await campaigns.find(draft.id))?.status).toBe('sent');
  });

  it('skips a customer no longer reachable after the snapshot, apart from consent (unreachable)', async () => {
    const { campaigns, added, audience, useCase } = setup();
    const draft = await scheduled(campaigns);
    await campaigns.save({ ...draft, status: 'sending' });
    await campaigns.addRecipients(draft.id, ['u1', 'u2']);
    audience.unreach('u1');
    await useCase.execute(new AbortController().signal);
    expect(added).toEqual([JSON.stringify({ id: `${draft.id}:u2` })]);
    expect((await campaigns.statsOf([draft.id])).get(draft.id)).toMatchObject({
      skipped: { dailyCap: 0, noConsent: 0, unreachable: 1 },
    });
  });

  it('waits for 09:00 in the quiet hours and leaves a cancelled or future campaign alone', async () => {
    const quiet = setup(new Date('2026-12-19T21:00:00Z'));
    await scheduled(quiet.campaigns, new Date('2026-12-19T20:00:00Z'));
    await quiet.useCase.execute(new AbortController().signal);
    expect(quiet.added).toHaveLength(0);

    const { campaigns, added, useCase } = setup();
    const cancelled = await scheduled(campaigns);
    await campaigns.save({ ...cancelled, status: 'cancelled' });
    await scheduled(campaigns, new Date('2026-12-19T11:00:00Z'));
    await useCase.execute(new AbortController().signal);
    expect(added).toHaveLength(0);
    expect(campaigns.recipients).toHaveLength(0);
  });

  it('does nothing while the campaigns flag is off, and resumes when it is back on', async () => {
    const { campaigns, added, feature, useCase } = setup();
    const waiting = await scheduled(campaigns);
    feature.enabled = false;
    await useCase.execute(new AbortController().signal);
    expect((await campaigns.find(waiting.id))?.status).toBe('scheduled');
    expect(campaigns.recipients).toHaveLength(0);

    // A campaign already sending pauses too.
    await campaigns.save({ ...waiting, status: 'sending' });
    await campaigns.addRecipients(waiting.id, ['u1', 'u2']);
    await useCase.execute(new AbortController().signal);
    expect(added).toHaveLength(0);

    feature.enabled = true;
    await useCase.execute(new AbortController().signal);
    expect(added).toHaveLength(2);
    expect((await campaigns.find(waiting.id))?.status).toBe('sent');
  });

  it('stops between batches on shutdown and resumes on the next run', async () => {
    const { campaigns, added, useCase } = setup();
    const campaign = await scheduled(campaigns);
    const controller = new AbortController();
    controller.abort();
    await useCase.execute(controller.signal);
    expect((await campaigns.find(campaign.id))?.status).toBe('sending');
    expect(added).toHaveLength(0);
    await useCase.execute(new AbortController().signal);
    expect(added).toHaveLength(500);
  });
});
