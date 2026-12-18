import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';
import { PageQueryDto } from '@common/dto/page-query.dto';
import { CHARITY_SACRIFICE_STATUSES } from '../../domain/charity-sacrifice-statuses.constants';

/** Charity sacrifices, newest first, optionally of one status. */
export class ListCharitySacrificesQueryDto extends PageQueryDto {
  @ApiPropertyOptional({
    enum: CHARITY_SACRIFICE_STATUSES,
    example: 'open',
    description: 'Only sacrifices in this status; omit for all.',
  })
  @IsOptional()
  @IsIn(CHARITY_SACRIFICE_STATUSES)
  status?: (typeof CHARITY_SACRIFICE_STATUSES)[number];
}
