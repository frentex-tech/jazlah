import { ApiProperty } from '@nestjs/swagger';

/** The customer of a booking, so the vendor can call (visits.md §3.4 vendor view). */
export class VisitBookingCustomerResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '3c2b1a09-8f7e-4d6c-5b4a-392817160504',
    description: 'The customer.',
  })
  id!: string;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'محمد العتيبي',
    description: 'The account’s name; null if the customer never set one.',
  })
  name!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: '+966501234567',
    description:
      'The account’s mobile (E.164); null once the account is deleted.',
  })
  phone!: string | null;
}
