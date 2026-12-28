import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsNumber,
  IsOptional,
  Max,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { CharLength } from '@common/decorators/char-length.decorator';
import { toOptionalText } from '@common/dto/to-optional-text';
import { VisitFarmInstructionsDto } from './visit-farm-instructions.dto';

/** The farm pin in a write (§3.2, §5.3): inside Saudi Arabia. */
export class VisitFarmDto {
  @ApiProperty({
    minimum: 16,
    maximum: 33,
    example: 24.7136,
    description: 'Latitude in degrees, 16 to 33; a JSON number.',
  })
  @IsNumber({ allowNaN: false, allowInfinity: false })
  @Min(16)
  @Max(33)
  latitude!: number;

  @ApiProperty({
    minimum: 34,
    maximum: 56,
    example: 46.6753,
    description: 'Longitude in degrees, 34 to 56; a JSON number.',
  })
  @IsNumber({ allowNaN: false, allowInfinity: false })
  @Min(34)
  @Max(56)
  longitude!: number;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'مزرعة الخير، طريق الثمامة، الرياض',
    description: 'Free text, 2 to 200 characters, or null (blank is null).',
  })
  @Transform(toOptionalText)
  @ValidateIf((_object, value) => value !== null)
  @CharLength(2, 200)
  address!: string | null;

  @ApiPropertyOptional({
    type: VisitFarmInstructionsDto,
    nullable: true,
    description:
      'The arrival notes, at least one language; null clears them; left out, they stay. The phone is not sent: it is the store’s contact phone.',
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => VisitFarmInstructionsDto)
  instructions?: VisitFarmInstructionsDto | null;
}
