import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { toOptionalText } from '@common/dto/to-optional-text';
import { trimText } from '@common/dto/trim-text';

/** A customer's application to sell feed (feed.md §4.3). */
export class ApplyFeedSellerDto {
  @ApiProperty({
    minLength: 2,
    maxLength: 100,
    example: 'مؤسسة الواحة للأعلاف',
    description:
      'The business name, 2 to 100 characters; trimmed. Shown as the seller name on listings.',
  })
  @Transform(trimText)
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  businessName!: string;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    pattern: '^[0-9]{10}$',
    example: '1010123456',
    description:
      'The commercial registration number, exactly 10 digits; optional (null or left out: none).',
  })
  @IsOptional()
  @Transform(toOptionalText)
  @IsString()
  @Matches(/^[0-9]{10}$/)
  crNumber?: string | null;

  @ApiProperty({
    minLength: 2,
    maxLength: 50,
    example: 'الخرج',
    description: 'The seller’s city, free text, 2 to 50 characters; trimmed.',
  })
  @Transform(trimText)
  @IsString()
  @MinLength(2)
  @MaxLength(50)
  city!: string;

  @ApiProperty({
    type: [String],
    format: 'uuid',
    minItems: 1,
    maxItems: 10,
    example: ['0b8f6a3e-2c1d-4e5f-9a7b-1c2d3e4f5a61'],
    description:
      'The feed types sold, 1 to 10, no repeats. An unknown id is VALIDATION_FAILED `isFeedType`; a hidden one FEED_TYPE_HIDDEN.',
  })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(10)
  @ArrayUnique()
  @IsUUID('all', { each: true })
  typeIds!: string[];

  @ApiPropertyOptional({
    type: String,
    format: 'uuid',
    nullable: true,
    example: '4b5c6d7e-8f9a-4b1c-9d2e-3f4a5b6c7d81',
    description:
      'The CR document: a `feed.seller-document` image the caller uploaded and confirmed (MEDIA_NOT_FOUND, MEDIA_NOT_READY otherwise). Optional.',
  })
  @IsOptional()
  @IsUUID()
  documentMediaId?: string | null;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    maxLength: 500,
    example: null,
    description:
      'A note for the reviewer, up to 500 characters; blank is none.',
  })
  @IsOptional()
  @Transform(toOptionalText)
  @IsString()
  @MaxLength(500)
  notes?: string | null;
}
