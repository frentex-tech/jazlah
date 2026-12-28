import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsInt, IsOptional, Min } from 'class-validator';
import { PAYMENT_METHOD_NAMES } from '@modules/payments';
import { AnimalQuoteRequestDto } from './animal-quote-request.dto';

/** The quote's choices plus how the order is paid, as on place-order; no coupon or points (animals.md §4.3). */
export class ScheduleAnimalDto extends AnimalQuoteRequestDto {
  @ApiProperty({
    enum: PAYMENT_METHOD_NAMES,
    enumName: 'PaymentMethod',
    example: 'mada',
    description:
      'The method, from the quote’s `paymentMethods`, by checkout’s rules. Still required and kept when the total is 0.',
  })
  @IsIn(PAYMENT_METHOD_NAMES)
  paymentMethod!: (typeof PAYMENT_METHOD_NAMES)[number];

  @ApiPropertyOptional({
    type: 'integer',
    minimum: 0,
    example: 0,
    description:
      'Part of the total to take from the wallet with another method, in halalas; left out: 0. With `wallet` leave it out: the whole total is taken. More than the balance: WALLET_INSUFFICIENT.',
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  walletAmountHalalas?: number;

  @ApiPropertyOptional({
    enum: ['app', 'web'],
    enumName: 'PaymentChannel',
    example: 'app',
    description: 'Hosted payment return channel. Omit for the app WebView.',
  })
  @IsOptional()
  @IsIn(['app', 'web'])
  channel?: 'app' | 'web';

  @ApiPropertyOptional({
    enum: ['ar', 'en'],
    enumName: 'PaymentLocale',
    example: 'ar',
    description: 'Payment page language. Defaults to Arabic.',
  })
  @IsOptional()
  @IsIn(['ar', 'en'])
  locale?: 'ar' | 'en';
}
