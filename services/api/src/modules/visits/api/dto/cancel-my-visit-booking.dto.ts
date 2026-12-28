import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsOptional, IsString, MaxLength } from 'class-validator';
import { trimText } from '@common/dto/trim-text';

/** The customer cancels a booking (visits.md §5.2), with an optional reason. */
export class CancelMyVisitBookingDto {
  @ApiPropertyOptional({
    maxLength: 300,
    example: 'ظرف طارئ',
    description: 'Why, up to 300 characters; trimmed.',
  })
  @IsOptional()
  @Transform(trimText)
  @IsString()
  @MaxLength(300)
  reason?: string;
}
