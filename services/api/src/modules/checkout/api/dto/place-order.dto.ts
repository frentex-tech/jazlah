import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Length,
  Max,
  Min,
} from 'class-validator';
import { trimText } from '@common/dto/trim-text';
import { PAYMENT_METHOD_NAMES } from '@modules/payments';

/** Places the cart as an order: how to pay; the lines, coupon, address and day come from the cart. */
export class PlaceOrderDto {
  @ApiPropertyOptional({
    enum: ['app', 'web'],
    example: 'web',
    description: 'Hosted payment return channel. Omit for the app WebView.',
  })
  @IsOptional()
  @IsIn(['app', 'web'])
  channel?: 'app' | 'web';

  @ApiPropertyOptional({
    enum: ['ar', 'en'],
    example: 'en',
    description: 'Web result language. Defaults to Arabic.',
  })
  @IsOptional()
  @IsIn(['ar', 'en'])
  locale?: 'ar' | 'en';

  @ApiProperty({
    enum: PAYMENT_METHOD_NAMES,
    enumName: 'PaymentMethod',
    example: 'mada',
    description: 'The method, from GET /v1/customer/checkout/payment-methods.',
  })
  @IsIn(PAYMENT_METHOD_NAMES)
  paymentMethod!: (typeof PAYMENT_METHOD_NAMES)[number];

  @ApiPropertyOptional({
    type: 'integer',
    minimum: 0,
    example: 5000,
    description:
      'Part of the total to take from the wallet with another method, in halalas, 0 to less than the total; left out: 0. With `wallet` leave it out: the whole total is taken. More than the balance: WALLET_INSUFFICIENT.',
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  walletAmountHalalas?: number;

  @ApiPropertyOptional({
    type: 'integer',
    minimum: 0,
    example: 500,
    description:
      'Loyalty points to redeem on this order; left out or 0: none. Taken after the coupon, worth at most `maxRedeemPercent` of the items after the coupon (never the delivery fee), at least `minimumRedeemPoints` (both from GET /v1/customer/points); the order shows them as `pointsDiscountHalalas`. Outside that range: POINTS_REDEMPTION_OUT_OF_RANGE (`details.minimumPoints`, `details.maximumPoints`); beyond the balance: POINTS_INSUFFICIENT; while the `loyalty` flag is off: FEATURE_DISABLED. Given back when the order is cancelled or returned.',
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(1_000_000_000)
  pointsToRedeem?: number;

  @ApiPropertyOptional({
    example: 'اتصل قبل الوصول',
    description: 'A note on the order for the store, up to 500 characters.',
  })
  @IsOptional()
  @Transform(trimText)
  @IsString()
  @Length(1, 500)
  notes?: string;
}
