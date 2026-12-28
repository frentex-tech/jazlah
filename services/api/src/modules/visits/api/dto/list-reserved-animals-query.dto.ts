import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';
import { PageQueryDto } from '@common/dto/page-query.dto';
import { RESERVED_ANIMAL_STATUSES } from '../../domain/reserved-animal-statuses.constants';

/** Reserved animals, newest registered first, optionally of one status. */
export class ListReservedAnimalsQueryDto extends PageQueryDto {
  @ApiPropertyOptional({
    enum: RESERVED_ANIMAL_STATUSES,
    enumName: 'ReservedAnimalStatus',
    example: 'deposit_paid',
    description: 'Only animals in this status; omit for all.',
  })
  @IsOptional()
  @IsIn(RESERVED_ANIMAL_STATUSES)
  status?: (typeof RESERVED_ANIMAL_STATUSES)[number];
}
