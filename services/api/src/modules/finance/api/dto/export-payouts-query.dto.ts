import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsUUID } from 'class-validator';
import { PAYOUT_STATUSES } from '../../domain/payout-statuses.constants';
import { ExportFinanceRangeQueryDto } from './export-finance-range-query.dto';

/** Which payouts to export: their week ends in the range of Riyadh days, filtered. */
export class ExportPayoutsQueryDto extends ExportFinanceRangeQueryDto {
  @ApiPropertyOptional({
    enum: PAYOUT_STATUSES,
    example: 'paid',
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
