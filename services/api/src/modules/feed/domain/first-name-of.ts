/** D-4: the first word of a full name, or null when there is none. */
export function firstNameOf(fullName: string | null): string | null {
  const first = fullName?.trim().split(/\s+/)[0];
  return first === undefined || first === '' ? null : first;
}
