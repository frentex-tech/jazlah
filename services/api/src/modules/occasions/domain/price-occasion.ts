import { Money } from '@common/money/money';
import { VAT_IN_GROSS } from '@common/money/vat.constants';
import { OCCASION_BREAKDOWN_LABELS } from './occasion-breakdown-labels.constants';
import type { OccasionBreakdownEntry } from './occasion-breakdown-entry.type';
import type { OccasionPricing } from './occasion-pricing.type';
import type { OccasionPricingInput } from './occasion-pricing-input.type';

/**
 * The price of a request and its breakdown (contract §4): each line's `unit` × quantity
 * (`line`), then its cook extra × quantity when it has a dish (`cook`), then `services`
 * and `delivery` when not zero, then the VAT inside the total (`vat`, 15/115 half up,
 * informational). The estimate passes services 0 and lines at their estimate price; an
 * admin quote lines at `carcassUnitHalalas`, with its services and delivery.
 */
export function priceOccasion(input: OccasionPricingInput): OccasionPricing {
  const breakdown: OccasionBreakdownEntry[] = [];
  const lines = input.lines.map((line) => {
    const price = {
      line: line.unit.multiply(line.quantity),
      cook: line.cookExtraPerUnit.multiply(line.quantity),
    };
    const { name, cookDish } = line.names;
    breakdown.push({
      kind: 'line',
      label: {
        ar: `${line.quantity} × ${name.ar}`,
        en: `${line.quantity} × ${name.en}`,
      },
      amount: price.line,
    });
    if (cookDish !== null) {
      const prefix = OCCASION_BREAKDOWN_LABELS.cookPrefix;
      breakdown.push({
        kind: 'cook',
        label: {
          ar: `${line.quantity} × ${prefixed(prefix.ar, cookDish.name.ar)}`,
          en: `${line.quantity} × ${prefixed(prefix.en, cookDish.name.en)}`,
        },
        amount: price.cook,
      });
    }
    return price;
  });
  if (!input.services.equals(Money.zero())) {
    breakdown.push({
      kind: 'services',
      label: OCCASION_BREAKDOWN_LABELS.services,
      amount: input.services,
    });
  }
  if (!input.delivery.equals(Money.zero())) {
    breakdown.push({
      kind: 'delivery',
      label: OCCASION_BREAKDOWN_LABELS.delivery,
      amount: input.delivery,
    });
  }
  const total = Money.sum(breakdown.map((entry) => entry.amount));
  const vat = total.multiplyByFraction(
    VAT_IN_GROSS.numerator,
    VAT_IN_GROSS.denominator,
  );
  breakdown.push({
    kind: 'vat',
    label: OCCASION_BREAKDOWN_LABELS.vat,
    amount: vat,
  });
  return { lines, breakdown, total, vat };
}

/** The dish name after the prefix, unless the name already starts with it (#959: «طبخ طبخ …»). */
function prefixed(prefix: string, name: string): string {
  const trimmed = name.trim();
  const head = trimmed.toLowerCase();
  const word = prefix.toLowerCase();
  return head === word || head.startsWith(`${word} `)
    ? trimmed
    : `${prefix} ${trimmed}`;
}
