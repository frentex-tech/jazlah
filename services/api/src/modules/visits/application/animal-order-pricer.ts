import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import { PricingService } from '@modules/catalog';
import { CustomerAddressesService } from '@modules/customers';
import { priceOrder, type OrderAddressSnapshot } from '@modules/orders';
import { OperationsSettingsService } from '@modules/settings';
import type { ReservedAnimal } from '../domain/reserved-animal.type';
import type { AnimalFulfilment } from './animal-fulfilment.type';
import type { PricedAnimalOrder } from './priced-animal-order.type';
import type { QuoteAnimalOrderCommand } from './quote-animal-order-command.type';

/**
 * Prices an animal's schedule order (animals.md §4.3, D1, D3, D4), the one arithmetic the
 * quote and the schedule share. Reads only.
 *
 * - The cut, packaging and "without" items are checked by the catalog as the cart checks
 *   them (`PricingService.quoteLines`), the first refusal thrown as its code
 *   (PRODUCT_UNAVAILABLE, OPTION_NOT_IN_PRODUCT, SIZE_UNAVAILABLE,
 *   INCOMPATIBLE_CUTTING_PACKAGING, OPTION_REQUIRED); FULFILMENT_NOT_SUPPORTED when the
 *   product isn't offered for the method. The product's and size's switch is ignored: the
 *   animal is already set aside (#1061); a product no longer for sale is PRODUCT_UNAVAILABLE.
 * - The line is the agreed price plus the packaging's (D1: the agreed price includes
 *   slaughter and cutting, so the cut's extra is not added), quantity 1.
 * - Delivery: the address must be the customer's (NOT_FOUND, `details.resource =
 *   address`) and covered (ADDRESS_NOT_COVERED); the fee is the operations settings' one,
 *   as the cart's. Pickup: no fee.
 * - `priceOrder` with the deposit and the visit-fee credit: the total and the VAT on
 *   the whole sale.
 */
@Injectable()
export class AnimalOrderPricer {
  constructor(
    @Inject(PricingService)
    private readonly catalog: Pick<PricingService, 'quoteLines'>,
    @Inject(CustomerAddressesService)
    private readonly addresses: Pick<CustomerAddressesService, 'get'>,
    @Inject(OperationsSettingsService)
    private readonly settings: Readonly<{
      current(): Promise<Readonly<{ deliveryFeeHalalas: number }>>;
    }>,
  ) {}

  async price(
    animal: ReservedAnimal,
    choice: QuoteAnimalOrderCommand,
  ): Promise<PricedAnimalOrder> {
    const [quote] = await this.catalog.quoteLines(
      [
        {
          productId: animal.productId,
          sizeId: animal.sizeId,
          cuttingStyleId: choice.cuttingStyleId,
          packaging: choice.packaging,
          exclusionItemIds: choice.exclusionItemIds,
          cookDishId: null,
          quantity: 1,
        },
      ],
      { ignoreAvailability: true },
    );
    const refusal = quote?.priced.errors[0];
    if (refusal !== undefined) throw new AppError(ErrorCode[refusal]);
    const product = quote?.product;
    if (product === undefined || product === null || product.size === null) {
      throw new AppError(ErrorCode.PRODUCT_UNAVAILABLE);
    }
    const { method } = choice.fulfilment;
    if (product.fulfilment !== 'both' && product.fulfilment !== method) {
      throw new AppError(ErrorCode.FULFILMENT_NOT_SUPPORTED);
    }
    const packaging =
      quote?.priced.breakdown.find((part) => part.kind === 'packaging')
        ?.amount ?? Money.zero();
    const [address, settings] = await Promise.all([
      this.addressOf(animal.userId, choice.fulfilment),
      this.settings.current(),
    ]);
    const line = {
      productId: animal.productId,
      sizeId: animal.sizeId,
      quantity: 1,
      unitPrice: animal.agreedPrice.add(packaging),
      packaging: choice.packaging,
      notes: choice.notes,
      cookDishId: null,
      imageUrl: product.imageUrl,
      names: {
        name: product.name,
        size: product.size,
        cutting: product.cutting,
        exclusions: product.exclusions,
        cook: null,
        dish: null,
      },
    };
    return {
      line,
      packaging,
      address,
      pricing: priceOrder(
        [line],
        method === 'delivery'
          ? Money.of(settings.deliveryFeeHalalas)
          : Money.zero(),
        Money.zero(),
        Money.zero(),
        Money.zero(),
        animal.deposit,
        animal.visitFeeCredit,
      ),
    };
  }

  private async addressOf(
    userId: string,
    fulfilment: AnimalFulfilment,
  ): Promise<OrderAddressSnapshot | null> {
    if (fulfilment.method !== 'delivery') return null;
    const address =
      fulfilment.addressId === null
        ? null
        : await this.addresses
            .get(userId, fulfilment.addressId)
            .catch((error: unknown) => {
              if (
                error instanceof AppError &&
                error.code === ErrorCode.NOT_FOUND
              )
                return null;
              throw error;
            });
    if (address === null) {
      throw new AppError(ErrorCode.NOT_FOUND, {
        details: { resource: 'address' },
      });
    }
    if (!address.isCovered) throw new AppError(ErrorCode.ADDRESS_NOT_COVERED);
    return {
      label: address.label,
      location: address.location,
      city: address.city,
      district: address.district,
      street: address.street,
      building: address.building,
      shortNationalAddress: address.shortNationalAddress,
      driverInstructions: address.driverInstructions,
    };
  }
}
