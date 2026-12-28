import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsArray, IsDefined, ValidateNested } from 'class-validator';
import { VisitSlotDto } from './visit-slot.dto';

/** The admin template in a write: each weekday's slots, an empty list closed by default (§5.4). */
export class VisitWeekSlotsDto {
  @ApiProperty({
    type: [VisitSlotDto],
    description: "Sunday's slots, in time order; empty: closed by default.",
  })
  @IsDefined()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => VisitSlotDto)
  sun!: VisitSlotDto[];

  @ApiProperty({
    type: [VisitSlotDto],
    description: "Monday's slots, in time order; empty: closed by default.",
  })
  @IsDefined()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => VisitSlotDto)
  mon!: VisitSlotDto[];

  @ApiProperty({
    type: [VisitSlotDto],
    description: "Tuesday's slots, in time order; empty: closed by default.",
  })
  @IsDefined()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => VisitSlotDto)
  tue!: VisitSlotDto[];

  @ApiProperty({
    type: [VisitSlotDto],
    description: "Wednesday's slots, in time order; empty: closed by default.",
  })
  @IsDefined()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => VisitSlotDto)
  wed!: VisitSlotDto[];

  @ApiProperty({
    type: [VisitSlotDto],
    description: "Thursday's slots, in time order; empty: closed by default.",
  })
  @IsDefined()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => VisitSlotDto)
  thu!: VisitSlotDto[];

  @ApiProperty({
    type: [VisitSlotDto],
    description: "Friday's slots, in time order; empty: closed by default.",
  })
  @IsDefined()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => VisitSlotDto)
  fri!: VisitSlotDto[];

  @ApiProperty({
    type: [VisitSlotDto],
    description: "Saturday's slots, in time order; empty: closed by default.",
  })
  @IsDefined()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => VisitSlotDto)
  sat!: VisitSlotDto[];
}
