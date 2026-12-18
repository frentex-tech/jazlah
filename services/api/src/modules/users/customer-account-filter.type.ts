/** Which customers `UsersService.listCustomers` answers. */
export type CustomerAccountFilter = Readonly<{
  /** True: only blocked ones; false: only active ones; undefined: both. */
  blocked?: boolean;
  /**
   * A search: a customer matches when their phone contains one of `phoneParts` (digits,
   * taken literally) or their id is one of `ids`. Undefined: no search.
   */
  search?: Readonly<{
    phoneParts: readonly string[];
    ids: readonly string[];
  }>;
}>;
