import { Inject, Injectable } from '@nestjs/common';
import type { OccasionType } from '../domain/occasion-type.type';
import {
  OCCASION_TYPES,
  type OccasionTypeRepository,
} from '../domain/ports/occasion-type.repository.port';

/** The occasion kinds a request can be for, in their display order (contract §5.1); empty is valid. */
@Injectable()
export class ListOccasionTypesUseCase {
  constructor(
    @Inject(OCCASION_TYPES)
    private readonly types: Pick<OccasionTypeRepository, 'list'>,
  ) {}

  execute(): Promise<readonly OccasionType[]> {
    return this.types.list();
  }
}
