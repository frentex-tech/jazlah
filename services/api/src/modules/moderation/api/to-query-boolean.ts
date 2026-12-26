/** A `@Transform` for a boolean query flag: `true` and `false` become booleans; anything else stays for `@IsBoolean` to refuse. */
export function toQueryBoolean({ value }: { value: unknown }): unknown {
  if (value === 'true') return true;
  return value === 'false' ? false : value;
}
