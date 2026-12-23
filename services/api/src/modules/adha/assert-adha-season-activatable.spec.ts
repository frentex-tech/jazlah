import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { dayRow, seasonRow } from './adha-season-test-data.fake';
import { assertAdhaSeasonActivatable } from './assert-adha-season-activatable';

const codeOf = (run: () => void) => {
  try {
    run();
    return null;
  } catch (error) {
    return error instanceof AppError ? error.code : 'other';
  }
};

describe('assertAdhaSeasonActivatable', () => {
  const slot = { id: 's', startMinute: 420, endMinute: 660, capacity: 1 };
  const twoDays = seasonRow({
    days: [dayRow('2027-05-17', [slot]), dayRow('2027-05-16', [slot])],
  });

  it('activates up to the last day itself', () => {
    expect(
      codeOf(() => assertAdhaSeasonActivatable(twoDays, '2027-05-17')),
    ).toBeNull();
  });

  it('refuses after the last day (ADHA_SEASON_ENDED)', () => {
    expect(
      codeOf(() => assertAdhaSeasonActivatable(twoDays, '2027-05-18')),
    ).toBe(ErrorCode.ADHA_SEASON_ENDED);
  });

  it('refuses no day, or a day without a slot (ADHA_SEASON_NO_DAYS)', () => {
    expect(
      codeOf(() =>
        assertAdhaSeasonActivatable(seasonRow({ days: [] }), '2027-04-01'),
      ),
    ).toBe(ErrorCode.ADHA_SEASON_NO_DAYS);
    expect(
      codeOf(() =>
        assertAdhaSeasonActivatable(
          seasonRow({ days: [dayRow('2027-05-16', [])] }),
          '2027-04-01',
        ),
      ),
    ).toBe(ErrorCode.ADHA_SEASON_NO_DAYS);
  });
});
