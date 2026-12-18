import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsString, IsUUID, Length } from 'class-validator';
import { SaudiMobileNumber } from '@common/phone/saudi-mobile-number.decorator';
import { trimText } from '@common/dto/trim-text';

/** Adding a staff member: they sign in to the admin dashboard with this mobile and a code by SMS. */
export class CreateStaffDto {
  @ApiProperty({
    minLength: 2,
    maxLength: 80,
    example: 'سارة',
    description: 'Their name, 2 to 80 characters; trimmed.',
  })
  @Transform(trimText)
  @IsString()
  @Length(2, 80)
  name!: string;

  @ApiProperty({
    example: '0500000001',
    description:
      'Their Saudi mobile, any common form; stored E.164. Already staff: STAFF_ALREADY_EXISTS.',
  })
  @SaudiMobileNumber()
  phone!: string;

  @ApiProperty({
    format: 'uuid',
    example: '5a6b7c8d-0000-4000-8000-000000000001',
    description: 'The role to give them (UUID); unknown: NOT_FOUND.',
  })
  @IsUUID()
  roleId!: string;
}
