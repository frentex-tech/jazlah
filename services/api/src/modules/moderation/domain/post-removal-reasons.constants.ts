/** Why a listing or buy request is removed (`removedReasonCode`, contract §3.5). */
export const POST_REMOVAL_REASONS = [
  'prohibited_item',
  'misleading',
  'offensive_content',
  'fraud',
  'duplicate',
  'other',
] as const;
