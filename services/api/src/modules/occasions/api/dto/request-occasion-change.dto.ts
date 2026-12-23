import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsString, Length } from 'class-validator';
import { trimText } from '@common/dto/trim-text';

/** What the customer wants changed («طلب تعديل»). */
export class RequestOccasionChangeDto {
  @ApiProperty({
    minLength: 1,
    maxLength: 500,
    example: 'نبيها 3 بدل 2',
    description:
      'The change, in the customer’s words, 1 to 500 characters; trimmed. The admin reads it to quote again.',
  })
  @Transform(trimText)
  @IsString()
  @Length(1, 500)
  note!: string;
}
