import type { OccasionWindow } from './occasion-window.type';

/**
 * What is wrong with the settings' arrival windows (contract §9), or null: `endBeforeStart`
 * when a window does not end after it starts, `overlap` when two share a minute (one may
 * start when another ends). `HH:mm` strings compare as times.
 */
export function occasionWindowsProblem(
  windows: readonly OccasionWindow[],
): 'endBeforeStart' | 'overlap' | null {
  if (windows.some((w) => w.start >= w.end)) return 'endBeforeStart';
  const sorted = [...windows].sort((a, b) => (a.start < b.start ? -1 : 1));
  return sorted.some((w, i) => i > 0 && w.start < (sorted[i - 1]?.end ?? ''))
    ? 'overlap'
    : null;
}
