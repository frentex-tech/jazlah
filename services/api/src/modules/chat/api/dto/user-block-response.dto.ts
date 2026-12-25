import { ApiProperty } from '@nestjs/swagger';

/** A block as the caller sees it (chat.md §7). */
export class UserBlockResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '9b2e7c4a-6d1f-4e3b-a5c8-7f0d1e2a3b4c',
    description: 'The other user.',
  })
  userId!: string;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'محمد العتيبي',
    description: 'Their profile name; null: «مستخدم جزلة».',
  })
  name!: string | null;

  @ApiProperty({
    example: true,
    description: 'Whether the caller blocks them now.',
  })
  blocked!: boolean;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    example: '2026-12-27T10:00:00.000Z',
    description: 'The first block’s time; null when not blocked.',
  })
  blockedAt!: string | null;
}
