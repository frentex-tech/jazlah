/** Where a campaign stands: `draft` (editable), `scheduled`, `sending` (in batches), `sent`, `cancelled`. */
export const CAMPAIGN_STATUSES = [
  'draft',
  'scheduled',
  'sending',
  'sent',
  'cancelled',
] as const;
