import { Inject, Injectable } from '@nestjs/common';
import type { Page } from '@common/pagination/page.type';
import {
  RESERVED_ANIMALS,
  type ReservedAnimalRepository,
} from '../domain/ports/reserved-animal-repository.port';
import {
  VISIT_SCHEDULE,
  type VisitSchedule,
} from '../domain/ports/visit-schedule.port';
import { assertVisitsEnabled } from './assert-visits-enabled';
import type { ListVendorReservedAnimalsQuery } from './list-vendor-reserved-animals-query.type';
import { ReservedAnimalViewLoader } from './reserved-animal-view-loader';
import type { ReservedAnimalView } from './reserved-animal-view.type';

/** One page of the vendor's animals, newest registered first, by status or booking (animals.md §4.1). */
@Injectable()
export class ListVendorReservedAnimalsUseCase {
  constructor(
    @Inject(RESERVED_ANIMALS)
    private readonly animals: Pick<ReservedAnimalRepository, 'listForVendor'>,
    @Inject(ReservedAnimalViewLoader)
    private readonly views: Pick<ReservedAnimalViewLoader, 'load'>,
    @Inject(VISIT_SCHEDULE)
    private readonly schedule: Pick<VisitSchedule, 'vendor'>,
  ) {}

  async execute(
    input: ListVendorReservedAnimalsQuery,
  ): Promise<Page<ReservedAnimalView>> {
    await assertVisitsEnabled(this.schedule, input.vendorId);
    const page = await this.animals.listForVendor(
      input.vendorId,
      {
        ...(input.status === null ? {} : { status: input.status }),
        ...(input.bookingId === null ? {} : { bookingId: input.bookingId }),
      },
      input.page,
    );
    return {
      items: await this.views.load(page.items, 'vendor'),
      nextCursor: page.nextCursor,
    };
  }
}
