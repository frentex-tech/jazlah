import type { AdhaCalendarDay } from './adha-calendar-day.type';
import type { AdhaDemandLine } from './adha-demand-line.type';

/** The lines a season day refuses (#131): those whose cut it does not allow, and the cooked ones on a day without cooking. */
export function adhaLineRefusalsOf(
  day: Pick<AdhaCalendarDay, 'allowedCutIds' | 'cookingAllowed'>,
  lines: readonly AdhaDemandLine[],
): Readonly<{ cutLineIds: string[]; cookedLineIds: string[] }> {
  return {
    cutLineIds: lines
      .filter(
        (line) =>
          line.cuttingStyleId !== null &&
          !day.allowedCutIds.includes(line.cuttingStyleId),
      )
      .map((line) => line.lineId),
    cookedLineIds: day.cookingAllowed
      ? []
      : lines.filter((line) => line.cooked).map((line) => line.lineId),
  };
}
