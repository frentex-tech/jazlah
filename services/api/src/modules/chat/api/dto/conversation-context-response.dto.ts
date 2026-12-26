import { ApiProperty } from '@nestjs/swagger';
import { LocalizedTypeNameResponseDto } from './localized-type-name-response.dto';

/**
 * The context card (chat.md §3.1), read fresh from feed on every read. A context feed can't
 * find any more has `status: "removed"`, `available: false` and every other field null.
 */
export class ConversationContextResponseDto {
  @ApiProperty({
    enum: ['feed_listing', 'feed_buy_request'],
    enumName: 'ConversationContextType',
    example: 'feed_listing',
    description: 'A listing or a buy request.',
  })
  type!: 'feed_listing' | 'feed_buy_request';

  @ApiProperty({
    format: 'uuid',
    example: '2a7d4b8e-1f3c-4a9b-8e2d-5c6f7a8b9c0d',
    description: 'The listing’s or request’s id.',
  })
  id!: string;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'برسيم حجازي درجة أولى',
    description:
      'The listing title as the seller wrote it (not translated); null for a buy request (the client builds «مطلوب 5 طن برسيم» from quantity, unit and typeName) and for a removed context.',
  })
  title!: string | null;

  @ApiProperty({
    type: LocalizedTypeNameResponseDto,
    nullable: true,
    description: 'The feed type’s name; null when removed.',
  })
  typeName!: LocalizedTypeNameResponseDto | null;

  @ApiProperty({
    type: Number,
    nullable: true,
    example: 40,
    description: 'The quantity in `unit`; null when removed.',
  })
  quantity!: number | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'https://files.jazla-sa.com/feed/listings/2a7d4b8e/1.webp',
    description:
      'The first listing photo; null for a buy request and when removed.',
  })
  imageUrl!: string | null;

  @ApiProperty({
    example: 'active',
    description: 'Feed’s raw status (feed.md), or `removed`.',
  })
  status!: string;

  @ApiProperty({
    example: true,
    description: 'True only for an active listing or an open request.',
  })
  available!: boolean;

  @ApiProperty({
    type: Number,
    nullable: true,
    example: 3500,
    description: 'Integer halalas per unit; null without a price.',
  })
  priceHalalasPerUnit!: number | null;

  @ApiProperty({
    type: String,
    // feed's FEED_UNITS, written out: chat does not import feed.
    enum: ['bale', 'ton', 'kg', 'bag'],
    nullable: true,
    example: 'bale',
    description: 'Feed’s unit (feed.md D-2), or null.',
  })
  unit!: string | null;

  @ApiProperty({
    type: Number,
    nullable: true,
    example: 20,
    description: 'One bale or bag in kg, or null.',
  })
  unitWeightKg!: number | null;
}
