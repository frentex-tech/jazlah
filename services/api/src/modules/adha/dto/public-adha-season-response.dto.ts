import { ApiProperty } from '@nestjs/swagger';
import { ADHA_PHASES } from '../adha-phases.constants';
import type { AdhaPhase } from '../adha-phase.type';
import { PublicAdhaDayResponseDto } from './public-adha-day-response.dto';

/** The active Eid al-Adha season, as customers see it (contract §3.1). */
export class PublicAdhaSeasonResponseDto {
  @ApiProperty({
    type: 'integer',
    example: 1448,
    description: 'The Hijri year.',
  })
  hijriYear!: number;

  @ApiProperty({
    enum: ADHA_PHASES,
    enumName: 'AdhaPhase',
    example: 'early',
    description:
      'Where booking stands now: `closed` (not yet open, or ended; show `bookingOpensAt`), `early` or `direct` (both bookable).',
  })
  phase!: AdhaPhase;

  @ApiProperty({
    type: Date,
    example: '2027-04-25T21:00:00.000Z',
    description: 'When booking opens, UTC.',
  })
  bookingOpensAt!: Date;

  @ApiProperty({
    type: Date,
    nullable: true,
    example: '2027-05-05T20:59:59.000Z',
    description: 'When early booking ends, UTC; null: no early phase.',
  })
  earlyBookingEndsAt!: Date | null;

  @ApiProperty({
    example: '2027-05-15',
    description: 'The last day booking is open, Riyadh `yyyy-MM-dd`.',
  })
  lastBookingDate!: string;

  @ApiProperty({
    example: '2027-05-16',
    description: 'Eid day, Riyadh `yyyy-MM-dd`.',
  })
  eidDate!: string;

  @ApiProperty({
    type: 'integer',
    example: 48,
    description:
      'Hours before its slot until which an Adha order can be cancelled.',
  })
  cancelUntilHoursBefore!: number;

  @ApiProperty({
    type: [PublicAdhaDayResponseDto],
    description: 'The season days, by date.',
  })
  days!: PublicAdhaDayResponseDto[];
}
