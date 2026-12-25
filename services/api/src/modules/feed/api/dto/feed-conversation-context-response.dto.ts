import { ApiProperty } from '@nestjs/swagger';
import { LocalizedTextResponseDto } from '@common/dto/localized-text-response.dto';

/** Chat's context card (chat.md §3.1 `context`), read fresh from feed. */
export class FeedConversationContextResponseDto {
  @ApiProperty({
    enum: ['feed_listing', 'feed_buy_request'],
    description: 'What the conversation is about.',
    example: 'feed_buy_request',
  })
  type!: 'feed_listing' | 'feed_buy_request';

  @ApiProperty({
    format: 'uuid',
    description: 'The listing or buy request id.',
    example: 'b7c8d9e0-f1a2-4b3c-8d4e-5f6a7b8c9d01',
  })
  id!: string;

  @ApiProperty({
    type: String,
    nullable: true,
    description:
      'The listing title; null for a buy request (the client builds its line).',
    example: null,
  })
  title!: string | null;

  @ApiProperty({
    type: LocalizedTextResponseDto,
    nullable: true,
    description:
      'The feed type’s name; null when the context no longer exists.',
  })
  typeName!: LocalizedTextResponseDto | null;

  @ApiProperty({
    type: Number,
    nullable: true,
    description:
      'The quantity in `unit`; null when the context no longer exists.',
    example: 5,
  })
  quantity!: number | null;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'The listing cover; null for a buy request.',
    example: null,
  })
  imageUrl!: string | null;

  @ApiProperty({
    description: 'Feed’s raw status of the listing or request.',
    example: 'open',
  })
  status!: string;

  @ApiProperty({
    description: 'True only for an active listing or an open request.',
    example: true,
  })
  available!: boolean;

  @ApiProperty({
    type: Number,
    nullable: true,
    description:
      'The listing price or the request budget per unit, in halalas.',
    example: 185000,
  })
  priceHalalasPerUnit!: number | null;

  @ApiProperty({
    type: String,
    nullable: true,
    enum: ['bale', 'ton', 'kg', 'bag'],
    description: 'The unit code.',
    example: 'ton',
  })
  unit!: string | null;

  @ApiProperty({
    type: Number,
    nullable: true,
    description: 'One bale or bag in kg; null otherwise.',
    example: null,
  })
  unitWeightKg!: number | null;
}
