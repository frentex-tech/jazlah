import { ApiProperty } from '@nestjs/swagger';
import { ValidateIf } from 'class-validator';
import { SaudiMobileNumber } from '@common/phone/saudi-mobile-number.decorator';

/** The support contacts the apps show; each a Saudi mobile, saved in E.164, or null to hide it. */
export class SupportContactsDto {
  @ApiProperty({
    type: String,
    nullable: true,
    example: '+966500000004',
    description:
      'The WhatsApp number: a Saudi mobile in any usual form, saved as E.164 (`+9665XXXXXXXX`); null: not offered.',
  })
  @ValidateIf((_dto, value) => value !== null)
  @SaudiMobileNumber()
  whatsapp!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: '+966500000005',
    description:
      'The number to call: a Saudi mobile in any usual form, saved as E.164 (`+9665XXXXXXXX`); null: not offered.',
  })
  @ValidateIf((_dto, value) => value !== null)
  @SaudiMobileNumber()
  phone!: string | null;
}
