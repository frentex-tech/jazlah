import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { CustomerAddressesService } from '@modules/customers';
import { SchedulingService, type CheckoutDay } from '@modules/scheduling';
import {
  RESERVED_ANIMALS,
  type ReservedAnimalRepository,
} from '../domain/ports/reserved-animal-repository.port';
import { customerAnimalIn } from './customer-animal-in';
import type { ListAnimalDaysQuery } from './list-animal-days-query.type';

/**
 * The carcass days of the animal's vendor (animals.md §4.3, D8, C14), while `reserved`
 * or `deposit_paid` (B6): the scheduling engine's days for `orderTypes = [carcass]` and
 * one carcass, so a day without a carcass left is FULL. Carcass days have no slots
 * (`slots` empty). For delivery the address must be the customer's (NOT_FOUND,
 * `details.resource = address`); its zone is not weighed here, as checkout's days.
 * Reads only.
 */
@Injectable()
export class ListAnimalDaysUseCase {
  constructor(
    @Inject(RESERVED_ANIMALS)
    private readonly animals: Pick<ReservedAnimalRepository, 'findForUser'>,
    @Inject(CustomerAddressesService)
    private readonly addresses: Pick<CustomerAddressesService, 'get'>,
    @Inject(SchedulingService)
    private readonly scheduling: Pick<SchedulingService, 'availableDays'>,
  ) {}

  async execute(input: ListAnimalDaysQuery): Promise<CheckoutDay[]> {
    const animal = customerAnimalIn(
      await this.animals.findForUser(input.animalId, input.userId),
      input.userId,
      ['reserved', 'deposit_paid'],
    );
    if (input.method === 'delivery') {
      await this.assertOwnAddress(input.userId, input.deliveryAddressId);
    }
    const days = await this.scheduling.availableDays({
      vendorId: animal.vendorId,
      method: input.method,
      orderTypes: ['carcass'],
      carcasses: 1,
    });
    return days.map((day) => ({ ...day, slots: [] }));
  }

  private async assertOwnAddress(
    userId: string,
    addressId: string | null,
  ): Promise<void> {
    try {
      if (addressId !== null) {
        await this.addresses.get(userId, addressId);
        return;
      }
    } catch (error) {
      if (!(error instanceof AppError && error.code === ErrorCode.NOT_FOUND))
        throw error;
    }
    throw new AppError(ErrorCode.NOT_FOUND, {
      details: { resource: 'address' },
    });
  }
}
