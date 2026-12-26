/** A note as stored: trimmed, and null when empty (contract §3.3, §3.5). */
export function toModerationNote(
  note: string | null | undefined,
): string | null {
  const trimmed = note?.trim() ?? '';
  return trimmed === '' ? null : trimmed;
}
