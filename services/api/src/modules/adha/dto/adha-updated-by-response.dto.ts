import { ApiProperty } from '@nestjs/swagger';

/** The admin who last changed the season. */
export class AdhaUpdatedByResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: 'c0ffee00-1111-4222-8333-444455556666',
    description: 'The admin’s user id.',
  })
  id!: string;

  @ApiProperty({
    example: 'سارة',
    description: 'Their staff name, else their phone number.',
  })
  name!: string;
}
