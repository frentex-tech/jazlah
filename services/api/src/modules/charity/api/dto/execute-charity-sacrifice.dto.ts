import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsISO8601,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { LocalizedNameDto } from '@common/dto/localized-name.dto';

/** Record that a full sacrifice was slaughtered, with its proof. */
export class ExecuteCharitySacrificeDto {
  @ApiProperty({
    type: [String],
    format: 'uuid',
    minItems: 1,
    maxItems: 10,
    example: ['9d8c7b6a-5f4e-4d3c-b2a1-0f9e8d7c6b5a'],
    description:
      'The proof photos and videos, 1 to 10, shown in this order: confirmed uploads with purpose `charity.proof` (POST /v1/admin/media/uploads). Another file: VALIDATION_FAILED on `proofMediaIds` (`charityProof`).',
  })
  @ArrayMinSize(1)
  @ArrayMaxSize(10)
  @ArrayUnique()
  @IsUUID('all', { each: true })
  proofMediaIds!: string[];

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    example: '2026-12-20',
    description:
      'The day of the slaughter, Riyadh calendar `yyyy-MM-dd`; after today: VALIDATION_FAILED `notInFuture`. Left out or null: not shown.',
  })
  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'isCalendarDate' })
  @IsISO8601({ strict: true })
  slaughteredAt?: string | null;

  @ApiPropertyOptional({
    type: LocalizedNameDto,
    nullable: true,
    description:
      'Where the meat was distributed, in Arabic and English (both, 2 to 100 characters each). Left out or null: not shown.',
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => LocalizedNameDto)
  distributionArea?: LocalizedNameDto | null;

  @ApiPropertyOptional({
    type: 'integer',
    nullable: true,
    minimum: 1,
    maximum: 100_000,
    example: 12,
    description:
      'How many families received the meat. Left out or null: not shown.',
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100_000)
  familiesServed?: number | null;
}
