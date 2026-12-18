const QUIET_FROM_MINUTE = 23 * 60;
const QUIET_UNTIL_MINUTE = 9 * 60;
const DAY_MINUTES = 24 * 60;

/**
 * Minutes to wait before a campaign may push, from the Riyadh minute of the day: none
 * from 09:00 to 22:59, otherwise until 09:00 (quiet hours 23:00–09:00, a default).
 */
export function campaignQuietWaitMinutes(riyadhMinuteOfDay: number): number {
  if (riyadhMinuteOfDay >= QUIET_FROM_MINUTE)
    return DAY_MINUTES - riyadhMinuteOfDay + QUIET_UNTIL_MINUTE;
  if (riyadhMinuteOfDay < QUIET_UNTIL_MINUTE)
    return QUIET_UNTIL_MINUTE - riyadhMinuteOfDay;
  return 0;
}
