import { ApiProperty } from '@nestjs/swagger';
import { LocalizedTextResponseDto } from '@common/dto/localized-text-response.dto';

/** Where a pickup request is collected: the platform vendor’s pickup point («نقطة الاستلام»). */
export class OccasionPickupPointResponseDto {
  @ApiProperty({
    type: LocalizedTextResponseDto,
    description: 'The store’s name, e.g. «جزلة».',
  })
  name!: LocalizedTextResponseDto;

  @ApiProperty({
    type: LocalizedTextResponseDto,
    nullable: true,
    description: 'The address text; null when the store has none.',
  })
  address!: LocalizedTextResponseDto | null;

  @ApiProperty({
    type: Number,
    nullable: true,
    example: 24.7,
    description: 'Latitude for the map; null when the store has no map point.',
  })
  latitude!: number | null;

  @ApiProperty({
    type: Number,
    nullable: true,
    example: 46.68,
    description: 'Longitude for the map; null when the store has no map point.',
  })
  longitude!: number | null;
}
