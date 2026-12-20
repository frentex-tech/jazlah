import { ApiProperty } from '@nestjs/swagger';
import { BannerResponseDto } from './banner-response.dto';

/** Every banner, by position. */
export class BannerListResponseDto {
  @ApiProperty({
    type: [BannerResponseDto],
    description: 'The banners, lowest `sortOrder` first.',
  })
  items!: BannerResponseDto[];
}
