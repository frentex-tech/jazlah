import { ApiProperty } from '@nestjs/swagger';
import { VisitDaySlotResponseDto } from './visit-day-slot-response.dto';

/** A day of a vendor's visit slots (§3.1, `VisitSlotDayDto`). */
export class VisitSlotDayResponseDto {
  @ApiProperty({
    example: '2027-01-07',
    description: 'The Riyadh day, `yyyy-MM-dd`.',
  })
  date!: string;

  @ApiProperty({
    example: false,
    description:
      'True: the vendor is closed that day (no slots). Open with every slot unavailable: «اليوم مكتمل».',
  })
  closed!: boolean;

  @ApiProperty({
    type: [VisitDaySlotResponseDto],
    description:
      'The slots in time order; those starting within the lead time are left out.',
  })
  slots!: VisitDaySlotResponseDto[];
}
