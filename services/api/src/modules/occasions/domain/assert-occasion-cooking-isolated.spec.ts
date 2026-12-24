import { AppError } from '@common/errors/app-error';
import { assertOccasionCookingIsolated } from './assert-occasion-cooking-isolated';

describe('assertOccasionCookingIsolated', () => {
  it.each([
    [[]],
    [[{ cookDishId: null }, { cookDishId: null }]],
    [[{ cookDishId: 'a' }, { cookDishId: 'b' }]],
  ])('passes lines all cooked or all raw', (lines) => {
    expect(() => assertOccasionCookingIsolated(lines)).not.toThrow();
  });

  it.each([
    [[{ cookDishId: 'a' }, { cookDishId: null }], 1],
    [[{ cookDishId: null }, { cookDishId: null }, { cookDishId: 'a' }], 2],
  ])('refuses a mix at the first line unlike the first', (lines, lineIndex) => {
    let thrown: unknown;
    try {
      assertOccasionCookingIsolated(lines);
    } catch (error) {
      thrown = error;
    }
    expect(thrown).toBeInstanceOf(AppError);
    expect(thrown).toMatchObject({
      code: 'OCCASION_COOKING_MIXED',
      details: { lineIndex },
    });
  });
});
