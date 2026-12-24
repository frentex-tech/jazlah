import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsString, Length } from 'class-validator';
import { trimText } from '@common/dto/trim-text';
import { SaudiMobileNumber } from '@common/phone/saudi-mobile-number.decorator';

/** Jazlah's driver taking the meat to the kitchen (contract kitchens.md D-3). */
export class MarkMeatSentDto {
  @ApiProperty({
    minLength: 2,
    maxLength: 80,
    example: 'فهد',
    description: 'The driver’s name, 2 to 80 characters; trimmed.',
  })
  @Transform(trimText)
  @IsString()
  @Length(2, 80)
  courierName!: string;

  @ApiProperty({
    example: '0500000000',
    description:
      'The driver’s Saudi mobile, any common form; stored E.164 (`+9665XXXXXXXX`).',
  })
  @SaudiMobileNumber()
  courierPhone!: string;
}
