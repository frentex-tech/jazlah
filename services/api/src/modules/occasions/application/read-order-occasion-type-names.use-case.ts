import { Inject, Injectable } from '@nestjs/common';
import type { LocalizedText } from '@common/i18n/localized-text.type';
import {
  OCCASION_TYPES,
  type OccasionTypeRepository,
} from '../domain/ports/occasion-type.repository.port';

/**
 * The occasion type name of each order placed from an occasion request, in one read
 * (cooking's `occasionTypeName`, contract kitchens.md §5.7); orders of no request are
 * left out. Reads only.
 */
@Injectable()
export class ReadOrderOccasionTypeNamesUseCase {
  constructor(
    @Inject(OCCASION_TYPES)
    private readonly types: Pick<OccasionTypeRepository, 'namesOfOrders'>,
  ) {}

  execute(
    orderIds: readonly string[],
  ): Promise<ReadonlyMap<string, LocalizedText>> {
    return this.types.namesOfOrders([...new Set(orderIds)]);
  }
}
