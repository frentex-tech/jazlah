import { ApiProperty } from '@nestjs/swagger';

/** The customer an animal is reserved for, as its vendor sees them. */
export class ReservedAnimalCustomerResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '0c1d2e3f-4a5b-4c6d-8e7f-9a0b1c2d3e4f',
    description: 'The customer (UUID).',
  })
  id!: string;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'عبدالله الحربي',
    description: 'The profile’s full name; null when not set.',
  })
  name!: string | null;

  @ApiProperty({
    example: '+966500000001',
    description: 'The customer’s mobile, in full for the booking’s vendor.',
  })
  phone!: string;
}
