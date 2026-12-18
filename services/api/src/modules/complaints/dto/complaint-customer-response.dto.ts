import { ApiProperty } from '@nestjs/swagger';

/** The customer who complained. */
export class ComplaintCustomerResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '1b2c3d4e-0000-4000-8000-000000000002',
    description: 'The customer (UUID).',
  })
  id!: string;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'محمد العتيبي',
    description: 'Their name; null if not set.',
  })
  name!: string | null;

  @ApiProperty({
    example: '+966500000002',
    description: 'Their mobile, E.164.',
  })
  phone!: string;
}
