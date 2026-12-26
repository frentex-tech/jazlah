import { ApiProperty } from '@nestjs/swagger';

/** A user by id and name: a reporter, a participant, or the staff member who decided, removed, banned or acted. */
export class ModerationUserResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '3c4d5e6f-7081-4923-a4b5-c6d7e8f90a1b',
    description: 'The user (UUID).',
  })
  id!: string;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'عبدالرحمن',
    description: 'Their name; null when they have none.',
  })
  name!: string | null;
}
