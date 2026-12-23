import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { OccasionRequestDraft } from '../domain/occasion-request-draft.type';
import type { OccasionDraftCommand } from './occasion-draft-command.type';
import type { PreparedOccasionDraft } from './prepared-occasion-draft.type';

/**
 * A `POST` body checked and priced, as the request to open. A delivery needs its address
 * (the DTO requires `addressId`; VALIDATION_FAILED here too, so none is stored without one).
 */
export function toOccasionRequestDraft(
  command: OccasionDraftCommand,
  prepared: PreparedOccasionDraft,
): OccasionRequestDraft {
  if (command.fulfilment === 'delivery' && prepared.address === null) {
    throw new AppError(ErrorCode.VALIDATION_FAILED, {
      details: [{ field: 'addressId', constraints: ['isUuid'] }],
    });
  }
  return {
    userId: command.userId,
    typeId: command.typeId,
    hostName: command.hostName,
    guestCount: command.guestCount,
    eventDate: command.eventDate,
    window: { start: command.window.start, end: command.window.end },
    fulfilment: command.fulfilment,
    address: prepared.address,
    savedAddressId: prepared.address === null ? null : command.addressId,
    locationNote: command.locationNote,
    notes: command.notes,
    lines: prepared.lines,
    delivery: prepared.delivery,
  };
}
