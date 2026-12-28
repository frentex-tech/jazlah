import type { VisitBookingVendorBrief } from '../domain/visit-booking-vendor-brief.type';
import type { VisitBookingVendorResponseDto } from './dto/visit-booking-vendor-response.dto';

/** The vendor of a booking; an unknown one (never: bookings restrict its deletion) shows its id only. */
export function toVisitBookingVendorResponse(
  vendorId: string,
  vendor: VisitBookingVendorBrief | null,
): VisitBookingVendorResponseDto {
  return {
    id: vendorId,
    name: vendor === null ? { ar: '', en: '' } : { ...vendor.name },
    logoUrl: vendor?.logoUrl ?? null,
    isPlatform: vendor?.isPlatform ?? false,
  };
}
