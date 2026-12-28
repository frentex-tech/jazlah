/** A farm's arrival notes (§3.2): either language may be missing, never both. */
export type VisitFarmInstructions = Readonly<{
  ar: string | null;
  en: string | null;
}>;
