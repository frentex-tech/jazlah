import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';
import { ANIMAL_DEPOSIT_METHODS } from '../../domain/animal-deposit-methods.constants';

/** How the customer pays an animal's deposit (animals.md §4.2). */
export class PayAnimalDepositDto {
  @ApiProperty({
    enum: ANIMAL_DEPOSIT_METHODS,
    enumName: 'AnimalDepositMethod',
    example: 'mada',
    description:
      '`mada` or `card` online, or `wallet` for the whole deposit (no split; WALLET_INSUFFICIENT below it, FEATURE_DISABLED while the `wallet` flag is off). Never cash.',
  })
  @IsIn(ANIMAL_DEPOSIT_METHODS)
  method!: (typeof ANIMAL_DEPOSIT_METHODS)[number];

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
