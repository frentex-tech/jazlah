/** Which accounts a balances list keeps, by the suspended stores' ids (a ledger knows no vendor status). */
export type BalanceFilter = Readonly<
  | { kind: 'all' }
  | { kind: 'only'; vendorIds: readonly string[] }
  | {
      kind: 'except';
      vendorIds: readonly string[];
      /** true: balance above zero; false: zero or less. */
      positive: boolean;
    }
>;
