import { DEFAULT_VISIT_SETTINGS } from '../domain/default-visit-settings.constants';
import { GetAdminVisitSettingsUseCase } from './get-admin-visit-settings.use-case';
import { UpdateAdminVisitSettingsUseCase } from './update-admin-visit-settings.use-case';
import {
  visitErrorOf,
  visitScheduleTestKit,
} from './visit-schedule-test-kit.fake';

const NEXT = {
  ...DEFAULT_VISIT_SETTINGS,
  minLeadMinutes: 120,
  defaultSlots: {
    ...DEFAULT_VISIT_SETTINGS.defaultSlots,
    fri: [],
  },
};

function setup() {
  const kit = visitScheduleTestKit();
  return {
    ...kit,
    get: new GetAdminVisitSettingsUseCase(kit.schedule),
    update: new UpdateAdminVisitSettingsUseCase(
      kit.schedule,
      kit.schedule,
      kit.transactions,
      kit.audit,
    ),
  };
}

it('replaces the settings whole, audited, and answers the next GET', async () => {
  const { update, get, audit } = setup();
  expect(await update.execute('admin-1', NEXT)).toEqual(await get.execute());
  expect(await get.execute()).toEqual(NEXT);
  expect(audit.rows).toEqual([
    expect.objectContaining({
      actorId: 'admin-1',
      action: 'visits.settings.updated',
      entity: 'visit_settings',
      metadata: expect.objectContaining({
        'before.minLeadMinutes': 60,
        'after.minLeadMinutes': 120,
      }) as unknown,
    }),
  ]);
});

it('refuses a weekday list breaking the slot rules, one entry per weekday', async () => {
  const { update, audit } = setup();
  const bad = { startMinute: 540, endMinute: 610, capacity: 20 };
  expect(
    await visitErrorOf(
      update.execute('admin-1', {
        ...NEXT,
        defaultSlots: { ...NEXT.defaultSlots, sun: [bad], sat: [bad] },
      }),
    ),
  ).toEqual([
    'VALIDATION_FAILED',
    [
      { field: 'defaultSlots.sun', constraints: ['quarterHour'] },
      { field: 'defaultSlots.sat', constraints: ['quarterHour'] },
    ],
  ]);
  expect(audit.rows).toEqual([]);
});
