import type { FieldError } from '@common/errors/field-error.type';
import { MODERATION_NOTE_MAX_LENGTH } from './moderation-note-max-length.constants';
import { toModerationNote } from './to-moderation-note';
import type { DecisionReason } from './decision-reason.type';

/**
 * The rules of a seller rejection or a post removal beyond its DTO (contract §3.5), as
 * VALIDATION_FAILED details; empty when it passes. The note, once trimmed, is required with
 * `other` (`isNotEmpty`) and at most 500 characters (`maxLength`).
 */
export function checkDecisionReason(reason: DecisionReason): FieldError[] {
  const note = toModerationNote(reason.note);
  if (note === null)
    return reason.reasonCode === 'other'
      ? [{ field: 'note', constraints: ['isNotEmpty'] }]
      : [];
  return note.length > MODERATION_NOTE_MAX_LENGTH
    ? [{ field: 'note', constraints: ['maxLength'] }]
    : [];
}
