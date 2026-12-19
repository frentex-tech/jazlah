import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsUUID } from 'class-validator';
import { PageQueryDto } from '@common/dto/page-query.dto';
import { PAYOUT_STATUSES } from '../../domain/payout-statuses.constants';

/** The payouts, one page, newest first, filtered. */
export class ListPayoutsQueryDto extends PageQueryDto {
  @ApiPropertyOptional({
    enum: PAYOUT_STATUSES,
    example: 'scheduled',
    description: 'Only payouts in this status.',
  })
  @IsOptional()
  @IsIn(PAYOUT_STATUSES)
  status?: (typeof PAYOUT_STATUSES)[number];

  @ApiPropertyOptional({
    format: 'uuid',
    example: '6b7c8d9e-0000-4000-8000-00000000000a',
    description: 'Only this store’s payouts (UUID).',
  })
  @IsOptional()
  @IsUUID()
  vendorId?: string;
}
