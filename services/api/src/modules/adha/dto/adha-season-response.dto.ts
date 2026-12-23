import { ApiProperty } from '@nestjs/swagger';
import { ADHA_PHASES } from '../adha-phases.constants';
import type { AdhaPhase } from '../adha-phase.type';
import { AdhaDayResponseDto } from './adha-day-response.dto';
import { AdhaUpdatedByResponseDto } from './adha-updated-by-response.dto';

/** The Eid al-Adha season, as the admin manages it (contract §2.1). */
export class AdhaSeasonResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '6f1c2a8e-3b4d-4e5f-9a0b-1c2d3e4f5a6b',
    description: 'The season’s id.',
  })
  id!: string;

  @ApiProperty({
    type: 'integer',
    example: 1448,
    description: 'The Hijri year.',
  })
  hijriYear!: number;

  @ApiProperty({
    example: false,
    description: 'Whether the season is on (activate, deactivate).',
  })
  isActive!: boolean;

  @ApiProperty({
    enum: ADHA_PHASES,
    enumName: 'AdhaPhase',
    example: 'closed',
    description:
      'Where booking stands now: `closed` (inactive, not yet open, or ended), `early` or `direct`; computed on every read.',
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
    description: 'Hours before its slot until which a customer may cancel.',
  })
  cancelUntilHoursBefore!: number;

  @ApiProperty({
    type: [AdhaDayResponseDto],
    description: 'The season days, by date.',
  })
  days!: AdhaDayResponseDto[];

  @ApiProperty({
    type: Date,
    example: '2026-12-23T12:00:00.000Z',
    description: 'When it was last saved, activated or deactivated, UTC.',
  })
  updatedAt!: Date;

  @ApiProperty({
    type: AdhaUpdatedByResponseDto,
    description: 'Who did it.',
  })
  updatedBy!: AdhaUpdatedByResponseDto;
}
