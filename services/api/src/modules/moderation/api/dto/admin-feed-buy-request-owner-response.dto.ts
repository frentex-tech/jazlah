import { ApiProperty } from '@nestjs/swagger';

/** A buy request's owner on the admin desk (contract §5.3 `owner`). */
export class AdminFeedBuyRequestOwnerResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '4d5e6f70-8192-4a3b-b4c5-d6e7f8091a2b',
    description: 'The customer (UUID).',
  })
  id!: string;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'منصور الحربي',
    description: 'Their full name; null when they have none.',
  })
  name!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: '+966500000002',
    description:
      'Their mobile number, E.164. Null when the account has none (deleted).',
  })
  phone!: string | null;

  @ApiProperty({
    example: false,
    description: 'Whether they are banned from the feed now.',
  })
  feedBanned!: boolean;
}
