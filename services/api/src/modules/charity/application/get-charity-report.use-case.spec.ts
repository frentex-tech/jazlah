import type { CharityReport } from '../domain/charity-report.type';
import { GetCharityReportUseCase } from './get-charity-report.use-case';

describe('GetCharityReportUseCase', () => {
  const asked: [Date, Date][] = [];
  const useCase = new GetCharityReportUseCase({
    report: (from, to) => {
      asked.push([from, to]);
      return Promise.resolve({} as CharityReport);
    },
  });

  it('covers both days whole in Riyadh time', async () => {
    await useCase.execute('2026-12-01', '2026-12-01');
    expect(asked).toEqual([
      [new Date('2026-11-30T21:00:00Z'), new Date('2026-12-01T21:00:00Z')],
    ]);
  });

  it('refuses a period that ends before it starts', async () => {
    await expect(
      useCase.execute('2026-12-02', '2026-12-01'),
    ).rejects.toMatchObject({
      code: 'VALIDATION_FAILED',
      details: [{ field: 'to', constraints: ['afterFrom'] }],
    });
  });

  it('refuses a period longer than 366 days', async () => {
    await expect(
      useCase.execute('2026-01-01', '2027-01-02'),
    ).resolves.toBeDefined();
    await expect(
      useCase.execute('2026-01-01', '2027-01-03'),
    ).rejects.toMatchObject({
      details: [{ field: 'to', constraints: ['maxRange'] }],
    });
  });
});
