import type {
  VendorApplication as VendorApplicationRow,
  VendorApplicationDocument as VendorApplicationDocumentRow,
} from '@infra/database/generated/prisma/client';
import { VendorApplication } from '../domain/vendor-application.entity';
import type { VendorBusinessType } from '../domain/vendor-business-type.type';

/**
 * A row of `vendor_applications` with its documents as the domain's entity; the
 * encrypted IBAN stays behind.
 */
export function toVendorApplication(
  row: VendorApplicationRow & { documents: VendorApplicationDocumentRow[] },
): VendorApplication {
  return new VendorApplication(
    row.id,
    row.number,
    row.applicantId,
    {
      name: { ar: row.nameAr, en: row.nameEn },
      description: { ar: row.descriptionAr, en: row.descriptionEn },
      commercialRegistrationNumber: row.commercialRegistrationNumber,
      vatNumber: row.vatNumber,
      city: row.city,
      accountHolderName: row.accountHolderName,
      contactEmail: row.contactEmail,
      // The check constraint vendor_applications_business_type_check keeps it to VENDOR_BUSINESS_TYPES.
      businessType: row.businessType as VendorBusinessType | null,
      bankName: row.bankName,
      location: { latitude: row.latitude, longitude: row.longitude },
    },
    row.ibanLast4,
    row.status,
    row.rejectionReason,
    row.reviewedById,
    row.reviewedAt,
    [...row.documents]
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
      .map((document) => ({ kind: document.kind, mediaId: document.mediaId })),
    row.createdAt,
  );
}
