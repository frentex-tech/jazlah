import { ApiProperty } from '@nestjs/swagger';
import { PaymentMethodListResponseDto } from '@modules/checkout';
import { DAY_UNAVAILABLE_REASONS } from '@modules/scheduling';

/** What scheduling an animal would cost now; nothing is held or created (animals.md §4.3). */
export class AnimalQuoteResponseDto {
  @ApiProperty({
    type: 'integer',
    example: 210_000,
    description:
      'The agreed price in halalas (includes slaughter and cutting).',
  })
  agreedPriceHalalas!: number;

  @ApiProperty({
    type: 'integer',
    example: 1_500,
    description: 'The chosen packaging’s price in halalas; 0 without one.',
  })
  packagingHalalas!: number;

  @ApiProperty({
    type: 'integer',
    example: 2_500,
    description:
      'The delivery fee in halalas, by the normal rule; 0 for pickup.',
  })
  deliveryFeeHalalas!: number;

  @ApiProperty({
    type: 'integer',
    example: 50_000,
    description:
      'The deposit already paid, in halalas, subtracted from the total.',
  })
  depositHalalas!: number;

  @ApiProperty({
    type: 'integer',
    example: 5_000,
    description: 'The visit-fee credit in halalas, subtracted from the total.',
  })
  visitFeeCreditHalalas!: number;

  @ApiProperty({
    type: 'integer',
    example: 159_000,
    description:
      'What is paid now, in halalas: agreed + packaging + delivery − deposit − credit.',
  })
  totalHalalas!: number;

  @ApiProperty({
    type: 'integer',
    example: 27_913,
    description:
      'The VAT inside the whole sale (total + deposit + credit), in halalas.',
  })
  vatHalalas!: number;

  @ApiProperty({
    example: true,
    description:
      'Whether the chosen day can be taken now; false with `reason`.',
  })
  isAvailable!: boolean;

  @ApiProperty({
    enum: DAY_UNAVAILABLE_REASONS,
    enumName: 'DayUnavailableReason',
    nullable: true,
    example: null,
    description:
      'Why the day can’t be taken (the checkout days’ codes); null when available.',
  })
  reason!: (typeof DAY_UNAVAILABLE_REASONS)[number] | null;

  @ApiProperty({
    type: PaymentMethodListResponseDto,
    description:
      'The methods for the total, in the checkout shape and by checkout’s rules.',
  })
  paymentMethods!: PaymentMethodListResponseDto;
}
