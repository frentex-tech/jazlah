import { Inject, Injectable } from '@nestjs/common';
import type { ReservedAnimal } from '../domain/reserved-animal.type';
import { reservedAnimalAllowedActions } from '../domain/reserved-animal-allowed-actions';
import {
  RESERVED_ANIMAL_CATALOG,
  type ReservedAnimalCatalog,
} from '../domain/ports/reserved-animal-catalog.port';
import {
  RESERVED_ANIMAL_CUSTOMERS,
  type ReservedAnimalCustomers,
} from '../domain/ports/reserved-animal-customers.port';
import {
  RESERVED_ANIMAL_ORDERS,
  type ReservedAnimalOrders,
} from '../domain/ports/reserved-animal-orders.port';
import {
  RESERVED_ANIMAL_PAYMENT_VIEWS,
  type ReservedAnimalPaymentViews,
} from '../domain/ports/reserved-animal-payment-views.port';
import {
  RESERVED_ANIMAL_PHOTOS,
  type ReservedAnimalPhotos,
} from '../domain/ports/reserved-animal-photos.port';
import {
  RESERVED_ANIMAL_VENDORS,
  type ReservedAnimalVendors,
} from '../domain/ports/reserved-animal-vendors.port';
import type { ReservedAnimalView } from './reserved-animal-view.type';

/**
 * Builds the views of animals the caller already owns (found by customer or vendor):
 * names, photo link, deposit payment and order, and for the customer the deposit's
 * methods and `allowedActions`, for the vendor the customer. One read per source for a
 * whole page. A vendor, product or size an animal refers to always exists (foreign keys):
 * a missing one is a programming error.
 */
@Injectable()
export class ReservedAnimalViewLoader {
  constructor(
    @Inject(RESERVED_ANIMAL_CATALOG)
    private readonly catalog: Pick<ReservedAnimalCatalog, 'productsOf'>,
    @Inject(RESERVED_ANIMAL_VENDORS)
    private readonly vendors: ReservedAnimalVendors,
    @Inject(RESERVED_ANIMAL_CUSTOMERS)
    private readonly customers: ReservedAnimalCustomers,
    @Inject(RESERVED_ANIMAL_PHOTOS)
    private readonly photos: Pick<ReservedAnimalPhotos, 'linksOf'>,
    @Inject(RESERVED_ANIMAL_ORDERS)
    private readonly orders: ReservedAnimalOrders,
    @Inject(RESERVED_ANIMAL_PAYMENT_VIEWS)
    private readonly payments: ReservedAnimalPaymentViews,
  ) {}

  async load(
    animals: readonly ReservedAnimal[],
    audience: 'customer' | 'vendor',
  ): Promise<ReservedAnimalView[]> {
    const ids = (pick: (a: ReservedAnimal) => string | null): string[] => [
      ...new Set(animals.flatMap((a) => pick(a) ?? [])),
    ];
    const [products, vendors, photos, orders, deposits, customers, methods] =
      await Promise.all([
        this.catalog.productsOf(ids((a) => a.productId)),
        this.vendors.vendorsOf(ids((a) => a.vendorId)),
        this.photos.linksOf(ids((a) => a.photoMediaId)),
        this.orders.ordersOf(ids((a) => a.orderId)),
        this.payments.latestDepositsOf(animals.map((a) => a.id)),
        audience === 'vendor'
          ? this.customers.customersOf(ids((a) => a.userId))
          : Promise.resolve(null),
        audience === 'customer'
          ? Promise.all(
              animals.map((a) =>
                a.status === 'reserved'
                  ? this.payments.depositMethodsFor(a.userId, a.deposit)
                  : Promise.resolve(null),
              ),
            )
          : Promise.resolve(null),
      ]);
    return animals.map((animal, index) => {
      const product = products.get(animal.productId);
      const vendor = vendors.get(animal.vendorId);
      const size = product?.sizes.find((s) => s.id === animal.sizeId);
      if (product === undefined || vendor === undefined || size === undefined) {
        throw new RangeError(
          `Animal ${animal.id} refers to a missing vendor, product or size`,
        );
      }
      const photoUrl =
        animal.photoMediaId === null
          ? undefined
          : photos.get(animal.photoMediaId);
      return {
        animal,
        vendor,
        product,
        size,
        photo:
          animal.photoMediaId === null || photoUrl === undefined
            ? null
            : { id: animal.photoMediaId, url: photoUrl },
        depositPayment: deposits.get(animal.id) ?? null,
        order:
          animal.orderId === null ? null : (orders.get(animal.orderId) ?? null),
        paymentMethods: methods?.[index] ?? null,
        allowedActions:
          audience === 'customer'
            ? reservedAnimalAllowedActions(animal.status, {
                vendorIsPlatform: vendor.isPlatform,
                // TODO(#167): read the `occasions` flag and the customer's open `needs_quote`
                // request through the occasions module (no export yet); until then
                // `link_occasion` is never offered.
                occasionsFlagOn: false,
                hasLinkableOccasionRequest: false,
              })
            : [],
        customer: customers?.get(animal.userId) ?? null,
      };
    });
  }
}
