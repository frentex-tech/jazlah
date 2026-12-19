import { FixedClock } from '@common/time/fixed-clock.fake';
import type { CharityReport } from '../domain/charity-report.type';
import { GetCharityStatsUseCase } from './get-charity-stats.use-case';

function setup(now: string) {
  const asked: [Date, Date][] = [];
  const report = { sharesSold: 9 } as CharityReport;
  const useCase = new GetCharityStatsUseCase(
    {
      report: (from, to) => {
        asked.push([from, to]);
        return Promise.resolve(report);
      },
    },
    new FixedClock(new Date(now)),
  );
  return { useCase, asked, report };
}

describe('GetCharityStatsUseCase', () => {
  it('covers the Riyadh month whole, from its first midnight to the next month', async () => {
    const { useCase, asked, report } = setup('2026-12-18T10:00:00Z');
    await expect(useCase.execute()).resolves.toEqual({
      month: '2026-12',
      report,
    });
    expect(asked).toEqual([
      [new Date('2026-11-30T21:00:00Z'), new Date('2026-12-31T21:00:00Z')],
    ]);
  });

  it('is already the new month after midnight in Riyadh, while UTC is still in the old one', async () => {
    const { useCase, asked } = setup('2026-11-30T21:30:00Z');
    await expect(useCase.execute()).resolves.toMatchObject({
      month: '2026-12',
    });
    expect(asked[0]?.[0]).toEqual(new Date('2026-11-30T21:00:00Z'));
  });

  it('rolls December into January of the next year', async () => {
    const { useCase, asked } = setup('2026-12-31T20:59:00Z');
    await useCase.execute();
    expect(asked[0]?.[1]).toEqual(new Date('2026-12-31T21:00:00Z'));
    const january = setup('2027-01-15T09:00:00Z');
    await expect(january.useCase.execute()).resolves.toMatchObject({
      month: '2027-01',
    });
    expect(january.asked[0]).toEqual([
      new Date('2026-12-31T21:00:00Z'),
      new Date('2027-01-31T21:00:00Z'),
    ]);
  });
});
