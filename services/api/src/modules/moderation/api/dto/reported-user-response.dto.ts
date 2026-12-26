import { ApiProperty } from '@nestjs/swagger';

/** Who a report is about (contract §4), and whether they are banned now. */
export class ReportedUserResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '2b3c4d5e-6f70-4812-9a3b-4c5d6e7f8091',
    description: 'The reported user (UUID).',
  })
  id!: string;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'مؤسسة السهل للأعلاف',
    description: 'Their name; null when they have none.',
  })
  name!: string | null;

  @ApiProperty({
    example: false,
    description: 'Whether they are banned from the feed now.',
  })
  feedBanned!: boolean;
}
