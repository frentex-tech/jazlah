import { ApiProperty } from '@nestjs/swagger';

/** The customer who made a request. */
export class AdminOccasionCustomerResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '2b3c4d5e-6f70-4812-9a3b-4c5d6e7f8091',
    description: 'The customer (UUID).',
  })
  id!: string;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'خالد',
    description: 'Their name; null if they gave none.',
  })
  name!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: '+966500000001',
    description: 'Their mobile (E.164); null once the account is deleted.',
  })
  phone!: string | null;
}
