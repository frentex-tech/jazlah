import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';

/** A customer pays a pending booking again (visits.md §5.2 `pay`). */
export class PayVisitBookingDto {
  @ApiProperty({
    enum: ['mada', 'card', 'wallet', 'applepay'],
    enumName: 'VisitPaymentMethod',
    example: 'card',
    description:
      'With an online attempt open, the same method answers it again and another (`wallet` too) is PAYMENT_IN_PROGRESS. `wallet` with none open pays at once and books.',
  })
  @IsIn(['mada', 'card', 'wallet', 'applepay'])
  method!: 'mada' | 'card' | 'wallet' | 'applepay';

  @ApiPropertyOptional({
    enum: ['app', 'web'],
    example: 'app',
    description: 'Hosted payment return channel. Omit for the app WebView.',
  })
  @IsOptional()
  @IsIn(['app', 'web'])
  channel?: 'app' | 'web';

  @ApiPropertyOptional({
    enum: ['ar', 'en'],
    example: 'ar',
    description: 'Payment page language. Defaults to Arabic.',
  })
  @IsOptional()
  @IsIn(['ar', 'en'])
  locale?: 'ar' | 'en';
}
