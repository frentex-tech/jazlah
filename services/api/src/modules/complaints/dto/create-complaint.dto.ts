import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsIn,
  IsString,
  IsUUID,
  Length,
} from 'class-validator';
import { COMPLAINT_REASONS } from '../complaint-reasons.constants';
import { trimText } from '@common/dto/trim-text';

/** A complaint about a received order, with photos. */
export class CreateComplaintDto {
  @ApiProperty({
    enum: COMPLAINT_REASONS,
    example: 'product_quality',
    description: 'What it is about.',
  })
  @IsIn(COMPLAINT_REASONS)
  type!: (typeof COMPLAINT_REASONS)[number];

  @ApiProperty({
    minLength: 10,
    maxLength: 1000,
    example: 'اللحم وصل وفيه ريحة غير طبيعية',
    description: 'What happened, 10 to 1000 characters; trimmed.',
  })
  @Transform(trimText)
  @IsString()
  @Length(10, 1000)
  description!: string;

  @ApiPropertyOptional({
    type: [String],
    format: 'uuid',
    example: ['3c1f8e2a-5b7d-4c9e-a1f0-6d2b8c4e7a90'],
    default: [],
    description:
      'Up to 5 confirmed photos (upload purpose `complaint.photo`); left out, null or empty: none.',
  })
  // Left out keeps the initializer; null becomes none too.
  @Transform(({ value }: { value: unknown }) => value ?? [])
  @IsArray()
  @ArrayMaxSize(5)
  @ArrayUnique()
  @IsUUID(undefined, { each: true })
  mediaIds: string[] = [];
}
