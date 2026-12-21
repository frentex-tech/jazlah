import { ApiProperty } from '@nestjs/swagger';

/** How customers reach Jazlah support. */
export class SupportContactsResponseDto {
  @ApiProperty({
    type: String,
    nullable: true,
    example: '+966500000004',
    description: 'The WhatsApp number, E.164; null when not offered.',
  })
  whatsapp!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: '+966500000005',
    description:
      'The number to call: E.164 (a mobile or landline) or a unified or toll-free number as its digits (`920XXXXXX`, `800XXXXXXX`); call it as given. Null when not offered.',
  })
  phone!: string | null;
}
