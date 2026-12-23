import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsString, Length } from 'class-validator';
import { trimText } from '@common/dto/trim-text';
import { SaudiMobileNumber } from '@common/phone/saudi-mobile-number.decorator';

/** Inviting a kitchen user: they sign in to the kitchen panel with this mobile and a code by SMS. */
export class CreateKitchenUserDto {
  @ApiProperty({
    minLength: 2,
    maxLength: 80,
    example: 'سالم العتيبي',
    description: 'Their name, 2 to 80 characters; trimmed.',
  })
  @Transform(trimText)
  @IsString()
  @Length(2, 80)
  name!: string;

  @ApiProperty({
    example: '0551234567',
    description:
      'Their Saudi mobile, any common form; stored E.164. A user is created when none has it.',
  })
  @SaudiMobileNumber()
  phone!: string;
}
