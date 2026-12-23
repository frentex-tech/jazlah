/**
 * What can be done to a request, by who (contract §3). `customer` and `admin` are the
 * values of the detail's `allowedActions`, in the order they are listed there (the
 * customer list's `nextAction` is the first); `system` is the quote-expiry job's.
 */
export const OCCASION_ACTIONS = {
  customer: [
    'accept',
    'request_change',
    'pay_deposit',
    'pay_full',
    'pay_balance',
    'choose_cod_balance',
    'cancel',
  ],
  admin: ['quote', 'reject'],
  system: ['expire'],
} as const;
