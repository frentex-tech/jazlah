import { mergeFieldErrors } from './merge-field-errors';

describe('mergeFieldErrors', () => {
  it('joins the lists into one entry per field, without repeating a constraint', () => {
    expect(
      mergeFieldErrors(
        [
          { field: 'a', constraints: ['min'] },
          { field: 'b', constraints: ['isInt'] },
        ],
        [
          { field: 'a', constraints: ['min', 'overlaps'] },
          { field: 'c', constraints: ['notPast'] },
        ],
      ),
    ).toEqual([
      { field: 'a', constraints: ['min', 'overlaps'] },
      { field: 'b', constraints: ['isInt'] },
      { field: 'c', constraints: ['notPast'] },
    ]);
    expect(mergeFieldErrors([], [])).toEqual([]);
  });
});
