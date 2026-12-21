import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsString } from 'class-validator';
import { CharLength } from '@common/decorators/char-length.decorator';
import { trimText } from '@common/dto/trim-text';

/** The admin team's internal note on an order. */
export class UpdateOrderInternalNoteDto {
  @ApiProperty({
    example: 'العميل طلب التوصيل بعد العصر',
    description:
      'Up to 1000 characters, trimmed; an empty one clears the note. Seen only in the admin dashboard, never by the customer or the store.',
  })
  @Transform(trimText)
  @IsString()
  @CharLength(0, 1000)
  note!: string;
}
