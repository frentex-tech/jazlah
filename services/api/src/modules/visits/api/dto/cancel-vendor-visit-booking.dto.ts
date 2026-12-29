import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsString, MaxLength, MinLength } from 'class-validator';
import { trimText } from '@common/dto/trim-text';

/** The vendor cancels a booking (visits.md §5.3); the reason is shown to the customer. */
export class CancelVendorVisitBookingDto {
  @ApiProperty({
    minLength: 2,
    maxLength: 300,
    example: 'المزرعة مغلقة لظرف طارئ',
    description: 'Why, 2 to 300 characters; trimmed. The customer sees it.',
  })
  @Transform(trimText)
  @IsString()
  @MinLength(2)
  @MaxLength(300)
  reason!: string;
}
