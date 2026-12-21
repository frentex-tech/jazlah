import { FixedClock } from '@common/time/fixed-clock.fake';
import { InMemoryAuditLog } from '@infra/audit/in-memory-audit-log.fake';
import { InMemoryCampaignRepository } from '../domain/fakes/in-memory-campaign.repository.fake';
import { CAMPAIGN_TEST_CONTENT } from './campaign-test-content.fake';
import { SendCampaignUseCase } from './send-campaign.use-case';

// 13:00 in Riyadh.
const NOW = new Date('2026-12-19T10:00:00Z');

async function setup(now = NOW) {
  const campaigns = new InMemoryCampaignRepository();
  const audit = new InMemoryAuditLog();
  const draft = await campaigns.create(CAMPAIGN_TEST_CONTENT);
  const useCase = new SendCampaignUseCase(
    campaigns,
    { run: (work) => work() },
    audit,
    new FixedClock(now),
  );
  return { campaigns, audit, draft, useCase };
}

describe('SendCampaignUseCase', () => {
  it('schedules a draft now and audits it', async () => {
    const { audit, draft, useCase } = await setup();
    await expect(
      useCase.execute('admin-1', draft.id, null, '10.0.0.1'),
    ).resolves.toMatchObject({ status: 'scheduled', scheduledAt: NOW });
    expect(audit.rows).toMatchObject([
      {
        action: 'campaign.scheduled',
        before: { status: 'draft', scheduledAt: null },
        after: { status: 'scheduled', scheduledAt: NOW.toISOString() },
        ip: '10.0.0.1',
      },
    ]);
  });

  it('keeps a later time outside the quiet hours', async () => {
    const { draft, useCase } = await setup();
    const at = new Date('2026-12-19T15:00:00Z');
    expect(
      (await useCase.execute('admin-1', draft.id, at, '10.0.0.1')).scheduledAt,
    ).toEqual(at);
  });

  it('moves a time in the quiet hours to 09:00 Riyadh', async () => {
    const { draft, useCase } = await setup();
    // 23:30 Riyadh on the 19th → 09:00 on the 20th (06:00 UTC).
    const campaign = await useCase.execute(
      'admin-1',
      draft.id,
      new Date('2026-12-19T20:30:00Z'),
      '10.0.0.1',
    );
    expect(campaign.scheduledAt).toEqual(new Date('2026-12-20T06:00:00Z'));
  });

  it('moves a time with seconds in the quiet hours to exactly 09:00:00', async () => {
    const { draft, useCase } = await setup();
    // 08:59:59.500 Riyadh on the 20th → 09:00:00.000, not 09:00:59.
    const campaign = await useCase.execute(
      'admin-1',
      draft.id,
      new Date('2026-12-20T05:59:59.500Z'),
      '10.0.0.1',
    );
    expect(campaign.scheduledAt).toEqual(new Date('2026-12-20T06:00:00Z'));
  });

  it('moves "now" at 02:00 Riyadh to 09:00', async () => {
    const { draft, useCase } = await setup(new Date('2026-12-18T23:00:00Z'));
    expect(
      (await useCase.execute('admin-1', draft.id, null, '10.0.0.1'))
        .scheduledAt,
    ).toEqual(new Date('2026-12-19T06:00:00Z'));
  });

  it('refuses a time not in the future, a missing campaign and a non-draft', async () => {
    const { campaigns, draft, useCase } = await setup();
    await expect(
      useCase.execute('admin-1', draft.id, NOW, '10.0.0.1'),
    ).rejects.toMatchObject({
      code: 'VALIDATION_FAILED',
      details: [{ field: 'scheduledAt', constraints: ['inFuture'] }],
    });
    await expect(
      useCase.execute('admin-1', 'nope', null, '10.0.0.1'),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await campaigns.save({ ...draft, status: 'scheduled' });
    await expect(
      useCase.execute('admin-1', draft.id, null, '10.0.0.1'),
    ).rejects.toMatchObject({ code: 'CAMPAIGN_NOT_EDITABLE' });
  });
});
