import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, Max, Min } from 'class-validator';
import { SAUDI_ARABIA_BOUNDS } from '@common/decorators/saudi-arabia-bounds.constants';

const { lat, lng } = SAUDI_ARABIA_BOUNDS;

/** A point inside Saudi Arabia (feed.md §4.4, §4.5), a JSON number each. */
export class FeedLocationDto {
  @ApiProperty({
    minimum: lat.min,
    maximum: lat.max,
    description: `Latitude in decimal degrees (WGS 84), ${lat.min} to ${lat.max}.`,
    example: 24.7136,
  })
  @IsNumber({ allowNaN: false, allowInfinity: false })
  @Min(lat.min)
  @Max(lat.max)
  latitude!: number;

  @ApiProperty({
    minimum: lng.min,
    maximum: lng.max,
    description: `Longitude in decimal degrees (WGS 84), ${lng.min} to ${lng.max}.`,
    example: 46.6753,
  })
  @IsNumber({ allowNaN: false, allowInfinity: false })
  @Min(lng.min)
  @Max(lng.max)
  longitude!: number;
}
