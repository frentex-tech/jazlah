import { Inject, Injectable } from '@nestjs/common';
import type { Page } from '@common/pagination/page.type';
import {
  RESERVED_ANIMALS,
  type ReservedAnimalRepository,
} from '../domain/ports/reserved-animal-repository.port';
import type { ListMyReservedAnimalsQuery } from './list-my-reserved-animals-query.type';
import { ReservedAnimalViewLoader } from './reserved-animal-view-loader';
import type { ReservedAnimalView } from './reserved-animal-view.type';

/** One page of the customer's animals, «مواشيّ», newest registered first (animals.md §4.2). */
@Injectable()
export class ListMyReservedAnimalsUseCase {
  constructor(
    @Inject(RESERVED_ANIMALS)
    private readonly animals: Pick<ReservedAnimalRepository, 'listForUser'>,
    @Inject(ReservedAnimalViewLoader)
    private readonly views: Pick<ReservedAnimalViewLoader, 'load'>,
  ) {}

  async execute(
    input: ListMyReservedAnimalsQuery,
  ): Promise<Page<ReservedAnimalView>> {
    const page = await this.animals.listForUser(
      input.userId,
      input.status === null ? {} : { status: input.status },
      input.page,
    );
    return {
      items: await this.views.load(page.items, 'customer'),
      nextCursor: page.nextCursor,
    };
  }
}
