import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';
import { PageQueryDto } from '@common/dto/page-query.dto';
import { VENDOR_BALANCE_STATUSES } from '../../domain/vendor-balance-statuses.constants';

/** The vendors' balances, one page, newest vendor account first. */
export class ListVendorBalancesQueryDto extends PageQueryDto {
  @ApiPropertyOptional({
    enum: VENDOR_BALANCE_STATUSES,
    example: 'ready',
    description: 'Only balances in this state.',
  })
  @IsOptional()
  @IsIn(VENDOR_BALANCE_STATUSES)
  status?: (typeof VENDOR_BALANCE_STATUSES)[number];
}
