import { changedSettingsFields } from './settings-audit-snapshot';

describe('changedSettingsFields', () => {
  it('flattens the keys asked for and keeps only the fields that changed', () => {
    expect(
      changedSettingsFields(
        ['support', 'closedDays', 'minOrderHalalas'],
        {
          support: { phone: '+966500000001', whatsapp: null },
          closedDays: [],
          minOrderHalalas: 5000,
          bookingHorizonDays: 7,
        },
        {
          support: { phone: '920000000', whatsapp: null },
          closedDays: [{ date: '2026-12-25', scope: 'all' }],
          minOrderHalalas: 5000,
          bookingHorizonDays: 9,
        },
      ),
    ).toEqual({
      before: { 'support.phone': '+966500000001', closedDays: '' },
      after: { 'support.phone': '920000000', closedDays: '2026-12-25 all' },
    });
  });
});
