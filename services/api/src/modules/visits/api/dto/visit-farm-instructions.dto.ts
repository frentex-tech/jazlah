import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsOptional } from 'class-validator';
import { CharLength } from '@common/decorators/char-length.decorator';
import { toOptionalText } from '@common/dto/to-optional-text';

/**
 * The farm's arrival notes in a write (§3.2): each language 1 to 500 characters or null
 * (left out or blank is null), at least one set, or VALIDATION_FAILED on
 * `farm.instructions` (`atLeastOneLanguage`).
 */
export class VisitFarmInstructionsDto {
  @ApiPropertyOptional({
    type: String,
    nullable: true,
    example: 'ادخل من البوابة الشرقية، والموقف بجانب الحظيرة',
    description: 'In Arabic, 1 to 500 characters, or null.',
  })
  @Transform(toOptionalText)
  @IsOptional()
  @CharLength(1, 500)
  ar?: string | null;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    example: 'Use the east gate; parking is next to the barn.',
    description: 'In English, 1 to 500 characters, or null.',
  })
  @Transform(toOptionalText)
  @IsOptional()
  @CharLength(1, 500)
  en?: string | null;
}
