import { ApiProperty } from '@nestjs/swagger';
import { ValidateIf } from 'class-validator';
import { SaudiMobileNumber } from '@common/phone/saudi-mobile-number.decorator';
import { SaudiPhoneNumber } from '@common/phone/saudi-phone-number.decorator';

/** The support contacts the apps show, or null to hide one: WhatsApp a Saudi mobile, the phone also a landline or unified number. */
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
    example: '920000000',
    description:
      'The number to call: a Saudi mobile or landline in any usual form, saved as E.164 (`+9665XXXXXXXX`, `+9661XXXXXXXX`), or a unified or toll-free number saved as its digits (`920XXXXXX`, `800XXXXXXX`); null: not offered. VALIDATION_FAILED (`isSaudiPhoneNumber`) otherwise.',
  })
  @ValidateIf((_dto, value) => value !== null)
  @SaudiPhoneNumber({ unified: true })
  phone!: string | null;
}
