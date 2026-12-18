import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsIn, IsInt, IsString, Length, Max, Min } from 'class-validator';
import { trimText } from '@common/dto/trim-text';
import { POINTS_ADJUSTMENT_TYPES } from '../../domain/points-adjustment-types.constants';

/** An admin credit or debit of a customer’s points, with the reason (audited). */
export class AdjustPointsDto {
  @ApiProperty({
    enum: POINTS_ADJUSTMENT_TYPES,
    example: 'credit',
    description:
      '`credit` adds, `debit` takes (POINTS_INSUFFICIENT beyond the balance).',
  })
  @IsIn(POINTS_ADJUSTMENT_TYPES)
  type!: (typeof POINTS_ADJUSTMENT_TYPES)[number];

  @ApiProperty({
    type: 'integer',
    minimum: 1,
    maximum: 1_000_000,
    example: 200,
    description: 'How many points, 1 to 1000000.',
  })
  @IsInt()
  @Min(1)
  @Max(1_000_000)
  points!: number;

  @ApiProperty({
    example: 'تعويض عن تأخير',
    description:
      'Why, kept in the audit log and shown in the history; 3 to 500 characters.',
  })
  @Transform(trimText)
  @IsString()
  @Length(3, 500)
  reason!: string;
}
