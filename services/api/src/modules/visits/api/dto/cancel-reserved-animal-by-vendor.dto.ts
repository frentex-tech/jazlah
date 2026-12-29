import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsString } from 'class-validator';
import { CharLength } from '@common/decorators/char-length.decorator';
import { trimText } from '@common/dto/trim-text';

/** Why the vendor cancels an animal, shown to the customer (animals.md §4.1). */
export class CancelReservedAnimalByVendorDto {
  @ApiProperty({
    minLength: 3,
    maxLength: 300,
    example: 'الحيوان مرض',
    description:
      'The reason, 3 to 300 characters after trimming; the customer sees it as `cancelNote`.',
  })
  @Transform(trimText)
  @IsString()
  @CharLength(3, 300)
  note!: string;
}
