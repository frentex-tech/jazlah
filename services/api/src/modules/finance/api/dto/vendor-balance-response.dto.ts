import { ApiProperty } from '@nestjs/swagger';
import { LocalizedTextResponseDto } from '@common/dto/localized-text-response.dto';
import { VENDOR_BALANCE_STATUSES } from '../../domain/vendor-balance-statuses.constants';

/** One store's balance with Jazlah. Halalas. */
export class VendorBalanceResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '6b7c8d9e-0000-4000-8000-00000000000a',
    description: 'The store.',
  })
  vendorId!: string;

  @ApiProperty({
    type: LocalizedTextResponseDto,
    description: 'The store’s name.',
  })
  vendorName!: LocalizedTextResponseDto;

  @ApiProperty({
    type: 'integer',
    example: 7432000,
    description:
      'All its sales so far, net of VAT, minus refunds after delivery.',
  })
  salesHalalas!: number;

  @ApiProperty({
    type: 'integer',
    example: 743200,
    description: 'All Jazlah’s commission on them so far.',
  })
  commissionHalalas!: number;

  @ApiProperty({
    type: 'integer',
    example: 5288000,
    description:
      'What Jazlah owes it now: every ledger entry summed (sales minus commission, refunds and payouts).',
  })
  balanceHalalas!: number;

  @ApiProperty({
    enum: VENDOR_BALANCE_STATUSES,
    example: 'ready',
    description:
      '`ready`: a positive balance of an active store; `on_hold`: the store is suspended; `nothing_due`: zero or less.',
  })
  status!: (typeof VENDOR_BALANCE_STATUSES)[number];
}
