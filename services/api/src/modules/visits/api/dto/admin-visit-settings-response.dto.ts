import { ApiProperty } from '@nestjs/swagger';
import { VisitWeekSlotsResponseDto } from './visit-week-slots-response.dto';

/** The admin's visit settings (§5.4, §8). */
export class AdminVisitSettingsResponseDto {
  @ApiProperty({
    type: VisitWeekSlotsResponseDto,
    description: 'The default slots per weekday; a vendor can override them.',
  })
  defaultSlots!: VisitWeekSlotsResponseDto;

  @ApiProperty({
    type: 'integer',
    example: 10,
    description: 'Most visitors in one booking.',
  })
  maxVisitorsPerBooking!: number;

  @ApiProperty({
    type: 'integer',
    example: 30,
    description: 'How many days ahead customers can book.',
  })
  bookingHorizonDays!: number;

  @ApiProperty({
    type: 'integer',
    example: 60,
    description:
      'A slot starting sooner than this many minutes is not bookable.',
  })
  minLeadMinutes!: number;

  @ApiProperty({
    type: 'integer',
    example: 48,
    description: 'Hours a reserved animal’s deposit can be paid in (#167).',
  })
  depositPayHours!: number;
}
