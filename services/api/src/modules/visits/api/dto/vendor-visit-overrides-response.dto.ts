import { ApiProperty } from '@nestjs/swagger';
import { VisitDateOverrideResponseDto } from './visit-date-override-response.dto';
import { VisitWeekSlotsResponseDto } from './visit-week-slots-response.dto';
import { VisitWeekdayOverrideResponseDto } from './visit-weekday-override-response.dto';

/** A vendor's overrides and the admin template (§3.6). */
export class VendorVisitOverridesResponseDto {
  @ApiProperty({
    type: [VisitWeekdayOverrideResponseDto],
    description: 'The weekday overrides, Sunday first.',
  })
  weekdays!: VisitWeekdayOverrideResponseDto[];

  @ApiProperty({
    type: [VisitDateOverrideResponseDto],
    description: 'The date overrides from today on, soonest first.',
  })
  dates!: VisitDateOverrideResponseDto[];

  @ApiProperty({
    type: VisitWeekSlotsResponseDto,
    description:
      'The admin template (read only), what a weekday without an override uses.',
  })
  defaults!: VisitWeekSlotsResponseDto;
}
