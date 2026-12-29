import { ApiProperty } from '@nestjs/swagger';
import { VisitSlotResponseDto } from './visit-slot-response.dto';

/** The admin template: each weekday's slots, Sunday first; an empty list is closed (§5.4). */
export class VisitWeekSlotsResponseDto {
  @ApiProperty({
    type: [VisitSlotResponseDto],
    description: "Sunday's slots, in time order; empty: closed.",
  })
  sun!: VisitSlotResponseDto[];

  @ApiProperty({
    type: [VisitSlotResponseDto],
    description: "Monday's slots, in time order; empty: closed.",
  })
  mon!: VisitSlotResponseDto[];

  @ApiProperty({
    type: [VisitSlotResponseDto],
    description: "Tuesday's slots, in time order; empty: closed.",
  })
  tue!: VisitSlotResponseDto[];

  @ApiProperty({
    type: [VisitSlotResponseDto],
    description: "Wednesday's slots, in time order; empty: closed.",
  })
  wed!: VisitSlotResponseDto[];

  @ApiProperty({
    type: [VisitSlotResponseDto],
    description: "Thursday's slots, in time order; empty: closed.",
  })
  thu!: VisitSlotResponseDto[];

  @ApiProperty({
    type: [VisitSlotResponseDto],
    description: "Friday's slots, in time order; empty: closed.",
  })
  fri!: VisitSlotResponseDto[];

  @ApiProperty({
    type: [VisitSlotResponseDto],
    description: "Saturday's slots, in time order; empty: closed.",
  })
  sat!: VisitSlotResponseDto[];
}
