import { KITCHENS_AUDIT } from './kitchen-audit-actions.constants';
import { kitchenChangeActions } from './kitchen-change-actions';

describe('kitchenChangeActions', () => {
  it('is updated for a field change that keeps the status', () => {
    expect(kitchenChangeActions(['city'], 'active', 'active')).toEqual([
      KITCHENS_AUDIT.kitchenUpdated,
    ]);
  });

  it('is paused or resumed for a status change alone', () => {
    expect(kitchenChangeActions(['status'], 'active', 'paused')).toEqual([
      KITCHENS_AUDIT.kitchenPaused,
    ]);
    expect(kitchenChangeActions(['status'], 'paused', 'active')).toEqual([
      KITCHENS_AUDIT.kitchenResumed,
    ]);
  });

  it('is both for fields and a status change, and nothing for the status sent unchanged', () => {
    expect(
      kitchenChangeActions(['name', 'status'], 'active', 'paused'),
    ).toEqual([KITCHENS_AUDIT.kitchenUpdated, KITCHENS_AUDIT.kitchenPaused]);
    expect(kitchenChangeActions(['status'], 'paused', 'paused')).toEqual([]);
  });
});
