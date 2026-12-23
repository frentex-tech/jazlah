import { ApiProperty } from '@nestjs/swagger';
import { LocalizedTextResponseDto } from '@common/dto/localized-text-response.dto';
import { TimeWindowDto } from '@common/dto/time-window.dto';
import { DAY_UNAVAILABLE_REASONS } from '@modules/scheduling';
import { CheckoutSlotResponseDto } from './checkout-slot-response.dto';

/** One day of the booking horizon, and whether the cart can be fulfilled on it. */
export class CheckoutDayResponseDto {
  @ApiProperty({
    example: '2026-11-24',
    description: 'The day, Riyadh calendar `yyyy-MM-dd`.',
  })
  date!: string;

  @ApiProperty({
    example: true,
    description:
      'Whether it can be chosen; `false`: shown disabled with `reason`.',
  })
  isAvailable!: boolean;

  @ApiProperty({
    enum: DAY_UNAVAILABLE_REASONS,
    nullable: true,
    example: 'FULL',
    description:
      'Why not, when `isAvailable` is false; null otherwise. `CUT_NOT_ALLOWED` and `COOKING_NOT_ALLOWED` only for an Eid al-Adha cart (a line’s cut, or a cooked line, not allowed that day); `NOT_SEASON_DAY` only in DAY_NOT_AVAILABLE details.',
  })
  reason!: (typeof DAY_UNAVAILABLE_REASONS)[number] | null;

  @ApiProperty({
    type: TimeWindowDto,
    nullable: true,
    description:
      'The delivery window (delivery) or the store’s hours that day (pickup); null when unavailable. An Eid al-Adha day: from its first slot’s start to its last slot’s end.',
  })
  window!: TimeWindowDto | null;

  @ApiProperty({
    type: LocalizedTextResponseDto,
    nullable: true,
    description:
      'An Eid al-Adha season day’s name («يوم العيد»…); null for an ordinary day.',
  })
  label!: LocalizedTextResponseDto | null;

  @ApiProperty({
    type: 'integer',
    nullable: true,
    example: 10,
    description:
      'An Eid al-Adha season day’s day of Dhu al-Hijjah (10 to 13); null for an ordinary day.',
  })
  hijriDay!: number | null;

  @ApiProperty({
    type: [CheckoutSlotResponseDto],
    nullable: true,
    description:
      'An Eid al-Adha season day’s slots for the cart’s store, in start order, full ones too (`remaining` 0, `isAvailable` false); null for an ordinary day. The customer picks one.',
  })
  slots!: CheckoutSlotResponseDto[] | null;
}
