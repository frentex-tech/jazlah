import type { VisitBookingParties } from '../ports/visit-booking-parties.port';
import type { VisitBookingCustomerBrief } from '../visit-booking-customer-brief.type';
import type { VisitBookingVendorBrief } from '../visit-booking-vendor-brief.type';

/** VisitBookingParties over fixed rows, for unit tests: `vendor-1` and `user-1`. */
export class FixedVisitBookingParties implements VisitBookingParties {
  vendors: VisitBookingVendorBrief[] = [
    {
      id: 'vendor-1',
      name: { ar: 'مزرعة الخير', en: 'Al Khair Farm' },
      logoUrl: null,
      isPlatform: false,
      farm: {
        latitude: 24.7,
        longitude: 46.7,
        address: 'Riyadh',
        instructions: null,
      },
      contactPhone: '+966500000001',
    },
  ];
  customers: VisitBookingCustomerBrief[] = [
    { id: 'user-1', name: 'Sara Ali', phone: '+966500000002' },
  ];

  vendorsOf(
    vendorIds: readonly string[],
  ): Promise<ReadonlyMap<string, VisitBookingVendorBrief>> {
    return Promise.resolve(
      new Map(
        this.vendors
          .filter((vendor) => vendorIds.includes(vendor.id))
          .map((vendor) => [vendor.id, vendor]),
      ),
    );
  }

  customersOf(
    userIds: readonly string[],
  ): Promise<ReadonlyMap<string, VisitBookingCustomerBrief>> {
    return Promise.resolve(
      new Map(
        this.customers
          .filter((customer) => userIds.includes(customer.id))
          .map((customer) => [customer.id, customer]),
      ),
    );
  }
}
