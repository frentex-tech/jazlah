import { ApiProperty } from '@nestjs/swagger';
import {
  ArrayUnique,
  IsArray,
  IsInt,
  Max,
  Min,
  ValidateIf,
} from 'class-validator';

/** The week a vendor sets for itself. */
export class SetVendorScheduleDto {
  @ApiProperty({
    type: 'array',
    items: { type: 'integer', minimum: 0, maximum: 6 },
    example: [5],
    description:
      'The weekdays the store does not work, 0 Sunday to 6 Saturday, each once; empty: it works every day.',
  })
  @IsArray()
  @ArrayUnique()
  @IsInt({ each: true })
  @Min(0, { each: true })
  @Max(6, { each: true })
  closedWeekdays!: number[];

  @ApiProperty({
    type: 'integer',
    nullable: true,
    minimum: 1,
    maximum: 100_000,
    example: 20,
    description:
      'The most orders the store takes a day, from 1 to `maxOrdersPerDay`; null: up to `maxOrdersPerDay`.',
  })
  @ValidateIf((_dto, value) => value !== null)
  @IsInt()
  @Min(1)
  @Max(100_000)
  ordersPerDay!: number | null;
}
