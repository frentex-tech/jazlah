import type { FieldError } from '@common/errors/field-error.type';
import { mergeFieldErrors } from '@common/errors/merge-field-errors';
import { checkDecisionReason } from './check-decision-reason';
import { POST_REMOVAL_REASONS } from './post-removal-reasons.constants';
import { toModerationNote } from './to-moderation-note';
import type { ReportActionInput } from './report-action-input.type';

/**
 * The rules of a report action's body beyond its DTO (contract §5.4), as VALIDATION_FAILED
 * details; empty when it passes. `reasonCode` is required for `remove_content`
 * (`isDefined`), one of §3.5's codes (`isIn`), and refused with any other action (`isEmpty`). The note follows §3.5 for
 * `remove_content`, is required for `ban` (it is the reason the user is told), and is at
 * most 500 characters everywhere.
 */
export function checkReportActionInput(input: ReportActionInput): FieldError[] {
  const { action, reasonCode, note } = input;
  if (action === 'remove_content') {
    const missing: FieldError[] =
      reasonCode === null
        ? [{ field: 'reasonCode', constraints: ['isDefined'] }]
        : POST_REMOVAL_REASONS.some((code) => code === reasonCode)
          ? []
          : [{ field: 'reasonCode', constraints: ['isIn'] }];
    return mergeFieldErrors(missing, checkDecisionReason({ reasonCode, note }));
  }
  const refused: FieldError[] =
    reasonCode === null
      ? []
      : [{ field: 'reasonCode', constraints: ['isEmpty'] }];
  const noteErrors: FieldError[] =
    action === 'ban' && toModerationNote(note) === null
      ? [{ field: 'note', constraints: ['isNotEmpty'] }]
      : checkDecisionReason({ reasonCode: null, note });
  return mergeFieldErrors(refused, noteErrors);
}
