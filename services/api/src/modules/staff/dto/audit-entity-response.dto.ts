import { ApiProperty } from '@nestjs/swagger';

/** What an audited action was done to. */
export class AuditEntityResponseDto {
  @ApiProperty({ example: 'order', description: 'The kind of thing.' })
  type!: string;

  @ApiProperty({
    format: 'uuid',
    example: '7f3a2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6b',
    description: 'Which one (UUID).',
  })
  id!: string;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'JZ-261122',
    description:
      'A readable name for it (an order number, a store name); null when it no longer exists.',
  })
  label!: string | null;
}
