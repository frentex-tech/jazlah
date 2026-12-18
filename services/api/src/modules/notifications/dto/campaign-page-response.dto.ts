import { ApiProperty } from '@nestjs/swagger';
import { CampaignResponseDto } from './campaign-response.dto';

/** One page of campaigns, newest first. */
export class CampaignPageResponseDto {
  @ApiProperty({
    type: [CampaignResponseDto],
    description: 'The items on this page.',
  })
  items!: CampaignResponseDto[];

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'eyJjIjoiMjAyNi0xMi0xOFQwOTowMDowMC4wMDBaIn0',
    description: 'Send as `cursor` for the next page; null on the last.',
  })
  nextCursor!: string | null;
}
