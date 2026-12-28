import { Module } from '@nestjs/common';
import { CustomerAnimalsController } from './api/controllers/customer-animals.controller';
import { VendorAnimalsController } from './api/controllers/vendor-animals.controller';
import { CancelMyReservedAnimalUseCase } from './application/cancel-my-reserved-animal.use-case';
import { CancelReservedAnimalByVendorUseCase } from './application/cancel-reserved-animal-by-vendor.use-case';
import { GetAnimalOptionsUseCase } from './application/get-animal-options.use-case';
import { GetMyReservedAnimalUseCase } from './application/get-my-reserved-animal.use-case';
import { GetVendorReservedAnimalUseCase } from './application/get-vendor-reserved-animal.use-case';
import { LinkAnimalOccasionUseCase } from './application/link-animal-occasion.use-case';
import { ListAnimalDaysUseCase } from './application/list-animal-days.use-case';
import { ListMyReservedAnimalsUseCase } from './application/list-my-reserved-animals.use-case';
import { ListVendorAnimalProductsUseCase } from './application/list-vendor-animal-products.use-case';
import { ListVendorReservedAnimalsUseCase } from './application/list-vendor-reserved-animals.use-case';
import { PayAnimalDepositUseCase } from './application/pay-animal-deposit.use-case';
import { QuoteAnimalOrderUseCase } from './application/quote-animal-order.use-case';
import { RegisterReservedAnimalUseCase } from './application/register-reserved-animal.use-case';
import { ScheduleAnimalUseCase } from './application/schedule-animal.use-case';

/**
 * Reserved animals (VIS-API-2 #167, animals.md): the customer and vendor routes behind the
 * `visits` flag. For now every use case answers NOT_IMPLEMENTED, so the contract is in the
 * OpenAPI document before the logic lands; it joins the visits module once that exists.
 */
@Module({
  controllers: [CustomerAnimalsController, VendorAnimalsController],
  providers: [
    RegisterReservedAnimalUseCase,
    ListVendorAnimalProductsUseCase,
    ListVendorReservedAnimalsUseCase,
    GetVendorReservedAnimalUseCase,
    CancelReservedAnimalByVendorUseCase,
    ListMyReservedAnimalsUseCase,
    GetMyReservedAnimalUseCase,
    PayAnimalDepositUseCase,
    CancelMyReservedAnimalUseCase,
    ListAnimalDaysUseCase,
    GetAnimalOptionsUseCase,
    QuoteAnimalOrderUseCase,
    ScheduleAnimalUseCase,
    LinkAnimalOccasionUseCase,
  ],
})
export class VisitsAnimalsModule {}
