import { linkedAnimal } from '../domain/fakes/linked-animal.fake';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import { adminOccasionTestKit } from './admin-occasion-test-kit.fake';
import { QuoteOccasionUseCase } from './quote-occasion.use-case';

const QUOTE = {
  carcassUnit: Money.of(118_000),
  services: Money.of(49_567),
  delivery: Money.of(5_000),
  note: 'شامل الذبح والتقطيع',
};

function setup() {
  const kit = adminOccasionTestKit();
  const useCase = new QuoteOccasionUseCase(
    kit.requests,
    kit.settings,
    kit.notices,
    kit.pickupPoints,
    kit.names,
    kit.customers,
    kit.transactions,
    kit.audit,
    kit.clock,
    kit.linkedAnimals,
  );
  return { kit, useCase };
}

async function codeOf(work: Promise<unknown>): Promise<unknown> {
  try {
    await work;
  } catch (error) {
    return error instanceof AppError ? error.code : error;
  }
  return null;
}

it('prices a request waiting for a quote (contract Ex B), audited and notified, under its lock', async () => {
  const { kit, useCase } = setup();
  const request = await kit.open(8);
  kit.clock.set(new Date('2027-01-04T11:00:00.000Z'));
  const view = await useCase.execute('admin-1', request.id, QUOTE);
  expect(view.request).toMatchObject({
    status: 'quoted',
    quoted: Money.of(998_567),
    carcassUnit: Money.of(118_000),
    quotedById: 'admin-1',
    quoteExpiresAt: new Date('2027-01-06T11:00:00.000Z'),
    depositPct: 30,
  });
  expect(view.request.lines[0]?.unit).toEqual(Money.of(118_000));
  expect(view.request.lines[0]?.estimateUnit).toEqual(Money.of(150_000));
  expect(view.customer).toEqual({
    id: 'customer-1',
    name: 'خالد',
    phone: '+966500000001',
  });
  expect(view.actorNames.get('admin-1')).toBe('سارة');
  expect(kit.requests.locks).toEqual([request.id]);
  expect(kit.notices.sent).toEqual([
    { kind: 'occasion_quoted', requestId: request.id },
  ]);
  expect(kit.audit.rows).toEqual([
    expect.objectContaining({
      actorId: 'admin-1',
      action: 'occasions.request.quoted',
      entity: 'occasion_request',
      entityId: request.id,
      entityLabel: 'OC-1001',
      metadata: expect.objectContaining({
        from: 'needs_quote',
        quotedHalalas: 998_567,
      }) as unknown,
    }),
  ]);
});

it('refuses a request already quoted with QUOTE_NOT_ALLOWED, and an unknown one with NOT_FOUND', async () => {
  const { kit, useCase } = setup();
  const request = await kit.open(2);
  expect(await codeOf(useCase.execute('admin-1', request.id, QUOTE))).toBe(
    ErrorCode.QUOTE_NOT_ALLOWED,
  );
  expect(await codeOf(useCase.execute('admin-1', 'none', QUOTE))).toBe(
    ErrorCode.NOT_FOUND,
  );
  expect(kit.notices.sent).toEqual([]);
  expect(kit.audit.rows).toEqual([]);
});

it('expires a quote that ran out before quoting it again', async () => {
  const { kit, useCase } = setup();
  const request = await kit.open(2);
  kit.clock.set(new Date('2027-01-06T09:00:00.000Z'));
  const view = await useCase.execute('admin-1', request.id, QUOTE);
  expect(view.request.status).toBe('quoted');
  expect(view.request.events.map((e) => e.kind)).toEqual([
    'created',
    'quoted',
    'expired',
    'quoted',
  ]);
  expect(kit.notices.sent).toEqual([
    { kind: 'occasion_expired', requestId: request.id },
    { kind: 'occasion_quoted', requestId: request.id },
  ]);
});

describe('a request with a linked animal (animals.md §4.4, A2)', () => {
  async function linked(quantity: number) {
    const { kit, useCase } = setup();
    const opened = await kit.open(8);
    const request = {
      ...opened,
      lines: opened.lines.map((line) => ({ ...line, quantity })),
    };
    kit.requests.requests = kit.requests.requests.map((r) =>
      r.id === request.id ? request : r,
    );
    kit.linkedAnimals.animals.set(
      request.id,
      linkedAnimal(50_000, 5_000, { agreedPrice: Money.of(118_000) }),
    );
    return { kit, useCase, request };
  }

  it('adds the animal as a line of its own at its agreed price, the carcass price pricing only the customer’s lines (P5U2-1)', async () => {
    const { useCase, request } = await linked(8);
    const view = await useCase.execute('admin-1', request.id, QUOTE);
    expect(view.request.status).toBe('quoted');
    expect(view.request.lines).toHaveLength(request.lines.length + 1);
    expect(view.request.lines.at(-1)).toMatchObject({
      productId: 'product-1',
      sizeId: 'size-1',
      quantity: 1,
      cookDishId: null,
      unit: Money.of(118_000),
      names: { reservedAnimalId: 'animal-1', cookDish: null },
    });
    // 8 × 118,000 + the animal's 118,000 + 49,567 + 5,000.
    expect(view.request.quoted).toEqual(
      Money.of(8 * 118_000 + 118_000 + 54_567),
    );
    expect(
      view.request.lines
        .slice(0, -1)
        .every((line) => line.unit.equals(QUOTE.carcassUnit)),
    ).toBe(true);
  });

  it('keeps one animal line over a re-quote, and drops it once the animal is no longer linked', async () => {
    const { kit, useCase, request } = await linked(2);
    await useCase.execute('admin-1', request.id, QUOTE);
    const reopen = () => {
      kit.requests.requests = kit.requests.requests.map((r) =>
        r.id === request.id ? { ...r, status: 'expired' } : r,
      );
    };
    reopen();
    const again = await useCase.execute('admin-1', request.id, {
      ...QUOTE,
      carcassUnit: Money.of(100_000),
    });
    expect(
      again.request.lines.filter((l) => l.names.reservedAnimalId !== undefined),
    ).toHaveLength(1);
    expect(again.request.quoted).toEqual(
      Money.of(2 * 100_000 + 118_000 + 54_567),
    );
    reopen();
    kit.linkedAnimals.animals.delete(request.id);
    const released = await useCase.execute('admin-1', request.id, QUOTE);
    expect(released.request.lines).toHaveLength(request.lines.length);
    expect(released.request.quoted).toEqual(Money.of(2 * 118_000 + 54_567));
  });

  it('quotes a cooked request with a linked animal: the raw animal line is left out of OCCASION_COOKING_MIXED (P5U2-1)', async () => {
    const { kit, useCase, request } = await linked(4);
    const cooked = {
      ...request,
      lines: request.lines.map((line) => ({
        ...line,
        cookDishId: 'dish-1',
        cookExtraPerUnit: Money.of(20_000),
        names: {
          ...line.names,
          cookDish: { id: 'dish-1', name: { ar: 'مندي', en: 'Mandi' } },
        },
      })),
    };
    kit.requests.requests = kit.requests.requests.map((r) =>
      r.id === request.id ? cooked : r,
    );
    const view = await useCase.execute('admin-1', request.id, QUOTE);
    expect(view.request.status).toBe('quoted');
    expect(view.request.lines.at(-1)).toMatchObject({
      cookDishId: null,
      names: { reservedAnimalId: 'animal-1' },
    });
    // 4 × (118,000 + 20,000) + the animal's 118,000 + 49,567 + 5,000.
    expect(view.request.quoted).toEqual(
      Money.of(4 * 138_000 + 118_000 + 54_567),
    );
  });

  it('refuses OCCASION_QUOTE_COVERED_BY_ANIMAL when the animal already paid the whole quote, saving nothing (#1068)', async () => {
    const { kit, useCase, request } = await linked(1);
    kit.linkedAnimals.animals.set(
      request.id,
      linkedAnimal(113_000, 5_000, { agreedPrice: Money.of(118_000) }),
    );
    // Only the animal is priced: the customer's line at 0.
    const bare = {
      ...QUOTE,
      carcassUnit: Money.zero(),
      services: Money.zero(),
      delivery: Money.zero(),
    };
    await expect(
      useCase.execute('admin-1', request.id, bare),
    ).rejects.toMatchObject({
      code: ErrorCode.OCCASION_QUOTE_COVERED_BY_ANIMAL,
      details: { prepaidHalalas: 118_000 },
    });
    expect(kit.notices.sent).toEqual([]);
    expect((await kit.requests.findForAdmin(request.id))?.status).toBe(
      'needs_quote',
    );
    // One halala left to pay is a quote.
    const view = await useCase.execute('admin-1', request.id, {
      ...bare,
      delivery: Money.of(1),
    });
    expect(view.request.quoted).toEqual(Money.of(118_001));
  });
});
