import type { OccasionEstimateCommand } from './occasion-estimate-command.type';
import { OCCASION_KIT, occasionTestKit } from './occasion-test-kit.fake';
import { toOccasionRequestDraft } from './to-occasion-request-draft';

const k = OCCASION_KIT;

/** An `/estimate` body with lines only. */
const LINES_ONLY = (
  lines: OccasionEstimateCommand['lines'],
): OccasionEstimateCommand => ({
  userId: k.userId,
  typeId: null,
  eventDate: null,
  window: null,
  fulfilment: 'delivery',
  addressId: null,
  notes: null,
  lines,
});

function setUp() {
  const kit = occasionTestKit();
  // A `POST` body: every field sent, then opened as `CreateOccasionRequestUseCase` does.
  const run = async (changes: Partial<typeof kit.command> = {}) => {
    const command = { ...kit.command, ...changes };
    const prepared = await kit.prepare.execute(command, kit.clock.now());
    return {
      draft: toOccasionRequestDraft(command, prepared),
      settings: prepared.settings,
    };
  };
  const estimate = (changes: Partial<OccasionEstimateCommand> = {}) =>
    kit.prepare.execute(
      { ...LINES_ONLY(kit.command.lines), ...changes },
      kit.clock.now(),
    );
  const line = kit.command.lines[0];
  return { ...kit, run, estimate, line };
}

describe('PrepareOccasionDraftUseCase', () => {
  it('prices the lines at the estimate with the product’s first cut and packaging, the delivery fee and the address snapshot', async () => {
    const { run } = setUp();
    const { draft, settings } = await run();
    expect(settings.productIds).toEqual([k.naemiId]);
    expect(draft.lines).toHaveLength(1);
    expect(draft.lines[0]).toMatchObject({
      quantity: 2,
      cuttingStyleId: k.cutId,
      packaging: 'vacuum',
      cookDishId: null,
    });
    expect(draft.lines[0]?.estimateUnit.halalas).toBe(150_000);
    expect(draft.lines[0]?.unit.halalas).toBe(150_000);
    expect(draft.delivery.halalas).toBe(2_500);
    expect(draft.address?.text).toBe('الرياض، الياسمين، شارع 12');
    expect(draft.savedAddressId).toBe(k.homeId);
  });

  it('takes no address and no delivery fee for pickup', async () => {
    const { run } = setUp();
    const { draft } = await run({ fulfilment: 'pickup', addressId: null });
    expect(draft.address).toBeNull();
    expect(draft.savedAddressId).toBeNull();
    expect(draft.delivery.halalas).toBe(0);
  });

  it('refuses while ordering is paused', async () => {
    const { run, operations } = setUp();
    operations.operations = { ...operations.operations, isPaused: true };
    await expect(run()).rejects.toMatchObject({ code: 'ORDERING_PAUSED' });
  });

  it('refuses an unknown type and a window not offered as validation errors', async () => {
    const { run } = setUp();
    await expect(
      run({
        typeId: '00000000-0000-4000-8000-000000000000',
        window: { start: '13:00', end: '15:00' },
      }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_FAILED',
      details: [
        { field: 'typeId', constraints: ['exists'] },
        { field: 'window', constraints: ['isArrivalWindow'] },
      ],
    });
  });

  it('refuses a product not offered for occasions', async () => {
    const { run, line } = setUp();
    const productId = '9e0f1a2b-3c4d-4e5f-8a6b-7c8d9e0f1a2b';
    await expect(
      run({ lines: [{ ...line, productId }] }),
    ).rejects.toMatchObject({
      code: 'OCCASION_PRODUCT_NOT_OFFERED',
      details: { productId },
    });
  });

  it('refuses a cook dish on a pickup before refusing the dish itself', async () => {
    const { run, line } = setUp();
    const cooked = { ...line, cookDishId: 'dish-1' };
    const lines = [cooked, cooked];
    await expect(
      run({ fulfilment: 'pickup', addressId: null, lines }),
    ).rejects.toMatchObject({
      code: 'FULFILMENT_NOT_SUPPORTED',
      details: { lineIndex: 0 },
    });
    await expect(run({ lines })).rejects.toMatchObject({
      code: 'COOK_OPTION_INVALID',
      details: { lineIndex: 0 },
    });
  });

  it('refuses cooked and raw lines in one request (K-2, the cart rule)', async () => {
    const { run, line } = setUp();
    const cooked = { ...line, cookDishId: 'dish-1' };
    for (const lines of [
      [cooked, line],
      [line, cooked],
    ]) {
      await expect(run({ lines })).rejects.toMatchObject({
        code: 'OCCASION_COOKING_MIXED',
        details: { lineIndex: 1 },
      });
    }
  });

  it('prices a cook dish of the product: its extra per animal and its name on the line (§4.1)', async () => {
    const { run, line, catalog } = setUp();
    const naemi = catalog.products[k.naemiId];
    if (naemi === undefined) throw new Error('missing');
    catalog.products[k.naemiId] = {
      ...naemi,
      cookOptions: {
        'dish-1': { name: { ar: 'مندي', en: 'Mandi' }, extraHalalas: 6_000 },
      },
    };
    const { draft } = await run({ lines: [{ ...line, cookDishId: 'dish-1' }] });
    expect(draft.lines[0]?.cookDishId).toBe('dish-1');
    expect(draft.lines[0]?.cookExtraPerUnit.halalas).toBe(6_000);
    expect(draft.lines[0]?.names.cookDish).toEqual({
      id: 'dish-1',
      name: { ar: 'مندي', en: 'Mandi' },
    });
    expect(catalog.calls.at(-1)?.[0]?.cookDishId).toBe('dish-1');
  });

  it('refuses another customer’s address and one outside every zone', async () => {
    const { run } = setUp();
    await expect(run({ addressId: k.otherHomeId })).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
    await expect(run({ addressId: k.farId })).rejects.toMatchObject({
      code: 'ADDRESS_NOT_COVERED',
    });
  });

  it('refuses a line the catalog refuses, by its code and index', async () => {
    const { run, catalog, line } = setUp();
    const product = catalog.products[k.naemiId];
    catalog.products[k.naemiId] = { ...product, refusal: 'SIZE_UNAVAILABLE' };
    await expect(run({ lines: [line] })).rejects.toMatchObject({
      code: 'SIZE_UNAVAILABLE',
      details: { lineIndex: 0 },
    });
  });

  it.each([
    ['2027-01-06', 'PAST_CUTOFF'],
    ['2027-03-01', 'OUTSIDE_HORIZON'],
  ])('refuses %s as DAY_NOT_AVAILABLE %s', async (eventDate, reason) => {
    const { run } = setUp();
    await expect(run({ eventDate })).rejects.toMatchObject({
      code: 'DAY_NOT_AVAILABLE',
      details: { reason },
    });
  });

  it('refuses a closed day and a day without room for the carcasses', async () => {
    const { run, operations, bookings } = setUp();
    operations.operations = {
      ...operations.operations,
      closedDays: [{ date: '2027-01-14', scope: 'delivery' }],
    };
    await expect(run()).rejects.toMatchObject({
      code: 'DAY_NOT_AVAILABLE',
      details: { reason: 'CLOSED' },
    });
    bookings.booked.set('2027-01-15', 19);
    await expect(run({ eventDate: '2027-01-15' })).rejects.toMatchObject({
      code: 'DAY_FULL',
    });
  });

  it('prices an estimate with lines only: the delivery fee, no address, no day or window check', async () => {
    const { estimate, operations, bookings } = setUp();
    operations.operations = {
      ...operations.operations,
      closedDays: [{ date: '2027-01-14', scope: 'both' }],
    };
    bookings.booked.set('2027-01-14', 20);
    const prepared = await estimate();
    expect(prepared.address).toBeNull();
    expect(prepared.delivery.halalas).toBe(2_500);
    expect(prepared.lines[0]?.unit.halalas).toBe(150_000);
  });

  it('checks an estimate’s address, day and window when they are sent', async () => {
    const { estimate } = setUp();
    await expect(estimate({ addressId: k.otherHomeId })).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
    await expect(estimate({ addressId: k.farId })).rejects.toMatchObject({
      code: 'ADDRESS_NOT_COVERED',
    });
    await expect(estimate({ eventDate: '2027-01-06' })).rejects.toMatchObject({
      code: 'DAY_NOT_AVAILABLE',
      details: { reason: 'PAST_CUTOFF' },
    });
    await expect(
      estimate({ window: { start: '13:00', end: '15:00' } }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_FAILED',
      details: [{ field: 'window', constraints: ['isArrivalWindow'] }],
    });
    expect((await estimate({ addressId: k.homeId })).address?.text).toBe(
      'الرياض، الياسمين، شارع 12',
    );
  });

  it('opens no delivery POST without an address', async () => {
    const { run } = setUp();
    await expect(run({ addressId: null })).rejects.toMatchObject({
      code: 'VALIDATION_FAILED',
      details: [{ field: 'addressId', constraints: ['isUuid'] }],
    });
  });
});
