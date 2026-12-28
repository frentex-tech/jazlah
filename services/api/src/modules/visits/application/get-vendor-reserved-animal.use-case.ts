import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import {
  RESERVED_ANIMALS,
  type ReservedAnimalRepository,
} from '../domain/ports/reserved-animal-repository.port';
import {
  VISIT_SCHEDULE,
  type VisitSchedule,
} from '../domain/ports/visit-schedule.port';
import { assertVisitsEnabled } from './assert-visits-enabled';
import { loadOneAnimalView } from './load-one-animal-view';
import { ReservedAnimalViewLoader } from './reserved-animal-view-loader';
import type { ReservedAnimalView } from './reserved-animal-view.type';
import type { VendorAnimalRef } from './vendor-animal-ref.type';

/** One of the vendor's animals (animals.md §4.1); NOT_FOUND for another vendor's. */
@Injectable()
export class GetVendorReservedAnimalUseCase {
  constructor(
    @Inject(RESERVED_ANIMALS)
    private readonly animals: Pick<ReservedAnimalRepository, 'findForVendor'>,
    @Inject(ReservedAnimalViewLoader)
    private readonly views: Pick<ReservedAnimalViewLoader, 'load'>,
    @Inject(VISIT_SCHEDULE)
    private readonly schedule: Pick<VisitSchedule, 'vendor'>,
  ) {}

  async execute(input: VendorAnimalRef): Promise<ReservedAnimalView> {
    await assertVisitsEnabled(this.schedule, input.vendorId);
    const animal = await this.animals.findForVendor(
      input.animalId,
      input.vendorId,
    );
    if (animal === null) throw new AppError(ErrorCode.NOT_FOUND);
    return loadOneAnimalView(this.views, animal, 'vendor');
  }
}
