import { ApiProperty } from '@nestjs/swagger';
import { TimeWindowDto } from '@common/dto/time-window.dto';
import { OccasionDayResponseDto } from './occasion-day-response.dto';
import { OccasionPickupPointResponseDto } from './occasion-pickup-point-response.dto';

/** The event days and arrival windows a request can choose («الموعد»). */
export class OccasionAvailabilityResponseDto {
  @ApiProperty({
    example: true,
    description:
      'Whether we deliver to the address; false: «العنوان خارج نطاق التوصيل» and no days. Always true for pickup.',
  })
  covered!: boolean;

  @ApiProperty({
    type: String,
    nullable: true,
    example: '2027-01-11',
    description:
      'The first day that can be chosen (today + the lead days, one more once today’s cut-off has passed); null when it falls past the booking horizon.',
  })
  earliestDate!: string | null;

  @ApiProperty({
    type: [OccasionDayResponseDto],
    description:
      'Each day from `earliestDate` to the end of the booking horizon; empty when not covered.',
  })
  days!: OccasionDayResponseDto[];

  @ApiProperty({
    type: [TimeWindowDto],
    description: 'The arrival windows to choose from («وقت الوصول»).',
  })
  arrivalWindows!: TimeWindowDto[];

  @ApiProperty({
    type: OccasionPickupPointResponseDto,
    nullable: true,
    description: 'For pickup, where to collect; null for delivery.',
  })
  pickupPoint!: OccasionPickupPointResponseDto | null;
}
