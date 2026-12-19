import { FixedClock } from '@common/time/fixed-clock.fake';
import { InMemoryCampaignAudience } from '../domain/fakes/in-memory-campaign-audience.fake';
import { PreviewCampaignAudienceUseCase } from './preview-campaign-audience.use-case';

describe('PreviewCampaignAudienceUseCase', () => {
  it('counts the reachable customers with a device in the segment', async () => {
    const useCase = new PreviewCampaignAudienceUseCase(
      new InMemoryCampaignAudience([
        { id: 'a', reachable: true, device: true, city: 'Riyadh' },
        { id: 'b', reachable: true, device: true, city: 'Jeddah' },
        { id: 'c', reachable: false, device: true, city: 'Riyadh' },
      ]),
      new FixedClock(new Date('2026-12-19T10:00:00Z')),
    );
    expect(await useCase.execute({ kind: 'all' })).toBe(2);
    expect(await useCase.execute({ kind: 'city', city: 'Riyadh' })).toBe(1);
  });
});
