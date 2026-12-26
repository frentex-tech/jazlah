/** What an admin does on a report (contract §5.4), in the order `allowedActions` lists them. */
export const REPORT_ACTIONS = [
  'remove_content',
  'warn',
  'ban',
  'close',
  'dismiss',
] as const;
