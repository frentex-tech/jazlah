import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsOptional, Max, Min } from 'class-validator';
import { CancelOrderDto } from './cancel-order.dto';

/** An admin cancelling an order at any stage, with a full or partial refund (audited). */
export class AdminCancelOrderDto extends CancelOrderDto {
  @ApiPropertyOptional({
    type: 'integer',
    minimum: 0,
    maximum: 100_000_000,
    example: 5000,
    description:
      'How much to refund, in halalas, 0 to what was paid; left out: everything paid. More than paid: REFUND_EXCEEDS_PAID.',
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100_000_000)
  refundHalalas?: number;
}
