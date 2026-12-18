import { ApiProperty } from '@nestjs/swagger';

/** How many customers a segment reaches now. */
export class CampaignAudienceResponseDto {
  @ApiProperty({
    type: 'integer',
    example: 1240,
    description:
      'Customers in the segment who accept marketing and have a device.',
  })
  count!: number;
}
