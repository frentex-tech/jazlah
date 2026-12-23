import { ApiProperty } from '@nestjs/swagger';
import { IsLatitude, IsLongitude, IsNumber } from 'class-validator';
import { SAUDI_ARABIA_BOUNDS } from '@common/decorators/saudi-arabia-bounds.constants';

/** The kitchen's place on the map, the courier pickup point: a JSON number each. */
export class KitchenLocationDto {
  @ApiProperty({
    minimum: SAUDI_ARABIA_BOUNDS.lat.min,
    maximum: SAUDI_ARABIA_BOUNDS.lat.max,
    description: 'Latitude in decimal degrees (WGS 84).',
    example: 24.7136,
  })
  @IsNumber({ allowNaN: false, allowInfinity: false })
  @IsLatitude()
  lat!: number;

  @ApiProperty({
    minimum: SAUDI_ARABIA_BOUNDS.lng.min,
    maximum: SAUDI_ARABIA_BOUNDS.lng.max,
    description: 'Longitude in decimal degrees (WGS 84).',
    example: 46.6753,
  })
  @IsNumber({ allowNaN: false, allowInfinity: false })
  @IsLongitude()
  lng!: number;
}
