import { ApiProperty } from '@nestjs/swagger';
import { ADHA_PHASES } from '../adha-phases.constants';
import type { AdhaPhase } from '../adha-phase.type';
import { PublicAdhaVendorDayResponseDto } from './public-adha-vendor-day-response.dto';

/** The season days for one vendor (contract §3.2): the product page's day picker. */
export class PublicAdhaVendorDaysResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '7e1f2a3b-4c5d-4e6f-8a9b-0c1d2e3f4a5b',
    description: 'The vendor (UUID).',
  })
  vendorId!: string;

  @ApiProperty({
    enum: ADHA_PHASES,
    example: 'direct',
    description:
      'Where booking stands now: `closed` (every day unavailable), `early` or `direct`.',
  })
  phase!: AdhaPhase;

  @ApiProperty({
    type: [PublicAdhaVendorDayResponseDto],
    description: 'The season days, by date.',
  })
  days!: PublicAdhaVendorDayResponseDto[];
}
