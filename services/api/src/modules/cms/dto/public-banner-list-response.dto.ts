import { ApiProperty } from '@nestjs/swagger';
import { PublicBannerResponseDto } from './public-banner-response.dto';

/** The banners showing now, in order. */
export class PublicBannerListResponseDto {
  @ApiProperty({
    type: [PublicBannerResponseDto],
    description: 'In display order; empty: hide the banner row.',
  })
  items!: PublicBannerResponseDto[];
}
