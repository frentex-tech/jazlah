import type { FieldError } from './field-error.type';

/** Field errors from several checks as one list: one entry per field, its constraints in order, none repeated. */
export function mergeFieldErrors(
  ...lists: readonly (readonly FieldError[])[]
): FieldError[] {
  const merged = new Map<string, string[]>();
  for (const { field, constraints } of lists.flat()) {
    const into = merged.get(field) ?? [];
    for (const constraint of constraints)
      if (!into.includes(constraint)) into.push(constraint);
    merged.set(field, into);
  }
  return [...merged].map(([field, constraints]) => ({ field, constraints }));
}
