import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';
import { PageQueryDto } from '@common/dto/page-query.dto';
import { KITCHEN_STATUSES } from '../kitchen-statuses.constants';
import type { KitchenStatus } from '../kitchen-status.type';

/** The admin's kitchens list: one page, optionally of one status. */
export class ListKitchensQueryDto extends PageQueryDto {
  @ApiPropertyOptional({
    enum: KITCHEN_STATUSES,
    enumName: 'KitchenStatus',
    description: 'Only kitchens in this status; left out: every kitchen.',
    example: 'active',
  })
  @IsOptional()
  @IsIn(KITCHEN_STATUSES)
  status?: KitchenStatus;
}
