import type { AdminSellerApplicationView } from '../application/admin-seller-application-view.type';
import type { AdminSellerApplicationResponseDto } from './dto/admin-seller-application-response.dto';
import { toSignedFileResponse } from './to-signed-file-response';

/** A seller application on the admin desk (contract §5.2), list item and detail alike. */
export function toAdminSellerApplicationResponse(
  view: AdminSellerApplicationView,
): AdminSellerApplicationResponseDto {
  const { application: a } = view;
  return {
    id: a.id,
    status: a.status,
    applicant: { ...a.applicant },
    businessName: a.businessName,
    crNumber: a.crNumber,
    city: a.city,
    types: a.types.map(({ id, code, name }) => ({
      id,
      code,
      name: { ...name },
    })),
    notes: a.notes,
    document: toSignedFileResponse(a.document),
    createdAt: a.createdAt.toISOString(),
    decidedAt: a.decidedAt?.toISOString() ?? null,
    decidedBy: a.decidedBy === null ? null : { ...a.decidedBy },
    rejectionReasonCode: a.rejectionReasonCode,
    rejectionNote: a.rejectionNote,
    allowedActions: [...view.allowedActions],
  };
}
