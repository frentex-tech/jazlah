/** A `@Transform` for a comma-separated query list (`active,paused`): split and trimmed; anything else unchanged. */
export function toQueryList({ value }: { value: unknown }): unknown {
  return typeof value === 'string'
    ? value.split(',').map((part) => part.trim())
    : value;
}
