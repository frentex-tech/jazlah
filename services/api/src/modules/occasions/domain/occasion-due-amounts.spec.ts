import { Money } from '@common/money/money';
import type { OccasionLinkedAnimal } from './occasion-linked-animal.type';
import { occasionDueAmounts } from './occasion-due-amounts';
import { occasionPrepaid } from './occasion-prepaid';

function animal(deposit: number, credit: number): OccasionLinkedAnimal {
  return {
    id: 'animal-1',
    number: 'AN-000001',
    product: { id: 'p', name: { ar: 'نعيمي', en: 'Naimi' }, imageUrl: null },
    size: {
      id: 's',
      name: { ar: 'جذع', en: 'Jadha' },
      approxWeightGrams: 12_000,
      tag: null,
    },
    tagNumber: 'SA-1',
    agreedPrice: Money.of(210_000),
    deposit: Money.of(deposit),
    visitFeeCredit: Money.of(credit),
  };
}

function due(quote: number, pct: number, linked: OccasionLinkedAnimal | null) {
  const a = occasionDueAmounts(Money.of(quote), pct, occasionPrepaid(linked));
  return {
    deposit: a.deposit.halalas,
    balance: a.balance.halalas,
    prepaid: a.prepaid.halalas,
    depositDue: a.depositDue.halalas,
    balanceDue: a.balanceDue.halalas,
  };
}

describe('occasionDueAmounts', () => {
  it('takes the prepaid amount off the deposit (the §4.4 worked example)', () => {
    expect(due(400_000, 30, animal(50_000, 5_000))).toEqual({
      deposit: 120_000,
      balance: 280_000,
      prepaid: 55_000,
      depositDue: 65_000,
      balanceDue: 280_000,
    });
  });

  it('takes what the deposit cannot hold off the balance', () => {
    expect(due(400_000, 30, animal(145_000, 5_000))).toMatchObject({
      prepaid: 150_000,
      depositDue: 0,
      balanceDue: 250_000,
    });
  });

  it('owes the split without an animal, or with nothing prepaid', () => {
    const split = { depositDue: 120_000, balanceDue: 280_000 };
    expect(due(400_000, 30, null)).toMatchObject({ prepaid: 0, ...split });
    expect(due(400_000, 30, animal(0, 0))).toMatchObject({
      prepaid: 0,
      ...split,
    });
  });

  it('counts one halala', () => {
    expect(due(400_000, 30, animal(1, 0))).toMatchObject({
      depositDue: 119_999,
      balanceDue: 280_000,
    });
    expect(due(400_000, 30, animal(120_000, 1))).toMatchObject({
      depositDue: 0,
      balanceDue: 279_999,
    });
  });

  it('never goes below 0', () => {
    expect(due(100_000, 100, animal(150_000, 0))).toMatchObject({
      depositDue: 0,
      balanceDue: 0,
    });
  });
});
