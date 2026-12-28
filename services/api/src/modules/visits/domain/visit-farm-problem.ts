import type { VisitFarmChange } from './visit-farm-change.type';

/** What breaks a farm write (§3.2), as a constraint on `farm.instructions`, or null: notes set with neither language. */
export function visitFarmProblem(
  farm: VisitFarmChange | null | undefined,
): string | null {
  const instructions = farm?.instructions;
  return instructions !== undefined &&
    instructions !== null &&
    instructions.ar === null &&
    instructions.en === null
    ? 'atLeastOneLanguage'
    : null;
}
