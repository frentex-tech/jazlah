import { ApiProperty } from '@nestjs/swagger';
import { ADHA_PHASES } from '../adha-phases.constants';
import type { AdhaPhase } from '../adha-phase.type';
import { AdhaBoardDayResponseDto } from './adha-board-day-response.dto';
import { AdhaBoardThresholdsResponseDto } from './adha-board-thresholds-response.dto';

/** The season's daily board (contract §5.1): what is booked of each day and slot. */
export class AdhaBoardResponseDto {
  @ApiProperty({
    type: 'integer',
    example: 1448,
    description: 'The Hijri year of the season.',
  })
  hijriYear!: number;

  @ApiProperty({
    enum: ADHA_PHASES,
    example: 'direct',
    description: 'Where booking stands now: `closed`, `early` or `direct`.',
  })
  phase!: AdhaPhase;

  @ApiProperty({
    type: AdhaBoardThresholdsResponseDto,
    description: 'The thresholds of `status`.',
  })
  thresholds!: AdhaBoardThresholdsResponseDto;

  @ApiProperty({
    type: 'integer',
    example: 2,
    description:
      'The vendors counted: active vendors with at least one published Adha product; 1 with `vendorId`.',
  })
  vendorCount!: number;

  @ApiProperty({
    type: [AdhaBoardDayResponseDto],
    description: 'The season days, by date.',
  })
  days!: AdhaBoardDayResponseDto[];
}
