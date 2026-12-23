/** The parts a request is paid in (contract §5.3): deposit + balance, or full once paid in one go (#122). */
export const OCCASION_PAYMENT_PART_KINDS = [
  'deposit',
  'balance',
  'full',
] as const;
