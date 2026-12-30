import { Inject, Injectable } from '@nestjs/common';
import { ListLinkableOccasionRequestsUseCase } from '@modules/occasions';
import { FeatureFlagsService } from '@modules/settings';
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
import type { ReservedAnimalVendor } from '../domain/reserved-animal-vendor.type';
import { ReleaseExpiredAnimalOrdersUseCase } from './release-expired-animal-orders.use-case';
import type { ReservedAnimalView } from './reserved-animal-view.type';

/**
 * Builds the views of animals the caller already owns (found by customer or vendor):
 * names, photo link, deposit payment and order, and for the customer the deposit's
 * methods and `allowedActions` (`link_occasion` read from the `occasions` flag and the
 * customer's open requests, only for a paid platform-vendor animal), for the vendor the
 * customer. A scheduled animal whose order's payment window has passed is released first
 * (`ReleaseExpiredAnimalOrdersUseCase`, #1089). One read per source for a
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
    @Inject(FeatureFlagsService)
    private readonly flags: Pick<FeatureFlagsService, 'isEnabled'>,
    @Inject(ListLinkableOccasionRequestsUseCase)
    private readonly linkable: Pick<
      ListLinkableOccasionRequestsUseCase,
      'execute'
    >,
    @Inject(ReleaseExpiredAnimalOrdersUseCase)
    private readonly release: Pick<
      ReleaseExpiredAnimalOrdersUseCase,
      'execute'
    >,
  ) {}

  async load(
    loaded: readonly ReservedAnimal[],
    audience: 'customer' | 'vendor',
  ): Promise<ReservedAnimalView[]> {
    const animals = await this.release.execute(loaded);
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
    const link =
      audience === 'customer'
        ? await this.linkContext(animals, vendors)
        : { occasionsFlagOn: false, linkableUsers: new Set<string>() };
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
        // A wallet deposit has no Payment row: an abandoned card attempt is not it (P5A5-1).
        depositPayment:
          animal.depositPaidWith === 'wallet'
            ? null
            : (deposits.get(animal.id) ?? null),
        order:
          animal.orderId === null ? null : (orders.get(animal.orderId) ?? null),
        paymentMethods: methods?.[index] ?? null,
        allowedActions:
          audience === 'customer'
            ? reservedAnimalAllowedActions(animal.status, {
                vendorIsPlatform: vendor.isPlatform,
                occasionsFlagOn: link.occasionsFlagOn,
                hasLinkableOccasionRequest: link.linkableUsers.has(
                  animal.userId,
                ),
              })
            : [],
        customer: customers?.get(animal.userId) ?? null,
      };
    });
  }

  /**
   * The `occasions` flag and the owners with a linkable request, read only when an animal
   * could offer `link_occasion` (paid, of the platform vendor, D7).
   */
  private async linkContext(
    animals: readonly ReservedAnimal[],
    vendors: ReadonlyMap<string, ReservedAnimalVendor>,
  ): Promise<{ occasionsFlagOn: boolean; linkableUsers: Set<string> }> {
    const users = [
      ...new Set(
        animals
          .filter(
            (a) =>
              a.status === 'deposit_paid' &&
              vendors.get(a.vendorId)?.isPlatform === true,
          )
          .map((a) => a.userId),
      ),
    ];
    const none = { occasionsFlagOn: false, linkableUsers: new Set<string>() };
    if (users.length === 0 || !(await this.flags.isEnabled('occasions')))
      return none;
    const open = await Promise.all(users.map((u) => this.linkable.execute(u)));
    return {
      occasionsFlagOn: true,
      linkableUsers: new Set(
        users.filter((_, i) => (open[i] ?? []).length > 0),
      ),
    };
  }
}
