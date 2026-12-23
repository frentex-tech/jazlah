import type { OccasionDraftCommand } from './occasion-draft-command.type';

/** `POST /customer/occasions` with its `Idempotency-Key`. */
export type CreateOccasionRequestCommand = OccasionDraftCommand &
  Readonly<{ idempotencyKey: string }>;
