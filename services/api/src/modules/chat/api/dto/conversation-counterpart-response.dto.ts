import { ApiProperty } from '@nestjs/swagger';

/** The other participant. */
export class ConversationCounterpartResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '9b2e7c4a-6d1f-4e3b-a5c8-7f0d1e2a3b4c',
    description: 'Their user id (block and unblock take it).',
  })
  userId!: string;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'محمد العتيبي',
    description:
      'Their profile name; null: show «مستخدم جزلة» / "Jazlah user".',
  })
  name!: string | null;
}
