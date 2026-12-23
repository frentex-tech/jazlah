import type { OccasionRequestDraft } from '../domain/occasion-request-draft.type';
import type { OccasionSettings } from '../domain/occasion-settings.type';

/** A validated, priced request and the settings it was judged by (`PrepareOccasionDraftUseCase`). */
export type PreparedOccasionDraft = Readonly<{
  draft: OccasionRequestDraft;
  settings: OccasionSettings;
}>;
