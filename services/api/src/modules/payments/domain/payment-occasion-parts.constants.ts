/** Which part of an occasion request a payment pays (`payments.occasion_part`, contract §6.1): the deposit, the balance, or all at once. */
export const PAYMENT_OCCASION_PARTS = ['deposit', 'balance', 'full'] as const;
