import { ApiProperty } from '@nestjs/swagger';

/** The admin who quoted a request. */
export class AdminOccasionStaffResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '3c4d5e6f-7081-4923-a4b5-c6d7e8f90a1b',
    description: 'The admin (UUID).',
  })
  id!: string;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'سارة',
    description:
      'Their staff name, else their mobile; null when neither is known.',
  })
  name!: string | null;
}
