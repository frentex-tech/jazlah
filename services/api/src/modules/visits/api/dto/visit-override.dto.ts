import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsArray, IsBoolean, IsDefined, ValidateNested } from 'class-validator';
import { VisitSlotDto } from './visit-slot.dto';

/** A weekday's or a date's override (§3.6). */
export class VisitOverrideDto {
  @ApiProperty({
    example: false,
    description:
      'True: no visits that day, with `slots: []`. False needs at least one slot.',
  })
  @IsBoolean()
  closed!: boolean;

  @ApiProperty({
    type: [VisitSlotDto],
    description:
      'The day’s slots, in time order: at most 8, on 15-minute steps, not overlapping, capacity 1 to 500; otherwise VALIDATION_FAILED on `slots`.',
  })
  @IsDefined()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => VisitSlotDto)
  slots!: VisitSlotDto[];
}
