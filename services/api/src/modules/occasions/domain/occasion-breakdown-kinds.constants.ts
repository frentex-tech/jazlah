/** The kinds of a breakdown row (contract §5.1): `vat` is informational, the total is the sum of the others. */
export const OCCASION_BREAKDOWN_KINDS = [
  'line',
  'cook',
  'services',
  'delivery',
  'vat',
] as const;
