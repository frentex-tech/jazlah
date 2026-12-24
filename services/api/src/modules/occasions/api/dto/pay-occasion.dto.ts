import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';

/** The customer pays a part of a request («ادفع العربون», «ادفع كامل المبلغ», «ادفع الباقي»). */
export class PayOccasionDto {
  @ApiProperty({
    enum: ['deposit', 'full', 'balance'],
    enumName: 'OccasionPayPart',
    example: 'deposit',
    description:
      '`deposit` or `full` for the first payment (from `accepted`, before `quoteExpiresAt`); `balance` after the deposit.',
  })
  @IsIn(['deposit', 'full', 'balance'])
  part!: 'deposit' | 'full' | 'balance';

  @ApiProperty({
    enum: ['mada', 'card'],
    enumName: 'OccasionOnlineMethod',
    example: 'mada',
    description: 'How it is paid online.',
  })
  @IsIn(['mada', 'card'])
  method!: 'mada' | 'card';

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
