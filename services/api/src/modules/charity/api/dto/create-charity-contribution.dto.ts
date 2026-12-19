import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Max,
  Min,
  ValidateIf,
} from 'class-validator';
import { trimText } from '@common/dto/trim-text';
import { PAYMENT_METHOD_NAMES } from '@modules/payments';
import { CHARITY_INTENTIONS } from '../../domain/charity-intentions.constants';

/** Buy shares of a charity sacrifice with an intention, and start paying. */
export class CreateCharityContributionDto {
  @ApiProperty({
    format: 'uuid',
    example: '4e5f6a7b-8c9d-4e0f-a1b2-c3d4e5f6a7b8',
    description:
      'The sacrifice, from GET /v1/public/charity/sacrifices?status=open.',
  })
  @IsUUID()
  sacrificeId!: string;

  @ApiProperty({
    type: 'integer',
    minimum: 1,
    maximum: 50,
    example: 1,
    description:
      'How many shares, 1 to the admin’s per-contribution maximum (at most 50). More than `remainingShares`: CHARITY_SHARES_UNAVAILABLE.',
  })
  @IsInt()
  @Min(1)
  @Max(50)
  shares!: number;

  @ApiProperty({
    enum: CHARITY_INTENTIONS,
    enumName: 'CharityIntention',
    example: 'on_behalf',
    description: '`self`, or `on_behalf` of the person in `onBehalfOf`.',
  })
  @IsIn(CHARITY_INTENTIONS)
  intention!: (typeof CHARITY_INTENTIONS)[number];

  @ApiPropertyOptional({
    example: 'والدي رحمه الله',
    description:
      'Whom it is for, 2 to 100 characters: required with `on_behalf`, refused with `self`.',
  })
  @ValidateIf(
    (dto: CreateCharityContributionDto) =>
      dto.intention === 'on_behalf' || dto.onBehalfOf !== undefined,
  )
  @Transform(trimText)
  @IsString()
  @Length(2, 100)
  onBehalfOf?: string;

  @ApiProperty({
    enum: PAYMENT_METHOD_NAMES,
    enumName: 'PaymentMethod',
    example: 'mada',
    description:
      'How to pay: `mada` or `card` online, or `wallet` (while the `wallet` flag is on) for the whole amount at once: no split with a card and no overdraft (WALLET_INSUFFICIENT, `details.balanceHalalas`, keeping nothing). `cod`, and `wallet` while its flag is off, are refused (PAYMENT_METHOD_NOT_AVAILABLE).',
  })
  @IsIn(PAYMENT_METHOD_NAMES)
  paymentMethod!: (typeof PAYMENT_METHOD_NAMES)[number];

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
