import { ApiProperty } from '@nestjs/swagger';

/** The other participant (chat.md §3.1 `counterpart`). */
export class FeedConversationCounterpartResponseDto {
  @ApiProperty({
    format: 'uuid',
    description: 'The other user.',
    example: '9b2e7c4a-6d1f-4e3b-a5c8-7f0d1e2a3b4c',
  })
  userId!: string;

  @ApiProperty({
    type: String,
    nullable: true,
    description:
      'Their profile name; null shows «مستخدم جزلة» / "Jazlah user".',
    example: 'منصور العتيبي',
  })
  name!: string | null;
}
