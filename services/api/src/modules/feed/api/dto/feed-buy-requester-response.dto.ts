import { ApiProperty } from '@nestjs/swagger';

/** Who posted a buy request, as the board shows it (D-4). */
export class FeedBuyRequesterResponseDto {
  @ApiProperty({
    type: String,
    nullable: true,
    description:
      'The first word of the requester’s profile name; null without one (the client shows «عميل جزلة» / "Jazlah customer").',
    example: 'منصور',
  })
  firstName!: string | null;
}
