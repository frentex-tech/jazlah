import { ApiProperty } from '@nestjs/swagger';
import { LocalizedTextResponseDto } from '@common/dto/localized-text-response.dto';

/** Where a pickup request is collected: the platform vendor’s pickup point. */
export class AdminOccasionPickupPointResponseDto {
  @ApiProperty({
    type: LocalizedTextResponseDto,
    description: 'The store’s name.',
  })
  name!: LocalizedTextResponseDto;

  @ApiProperty({
    type: LocalizedTextResponseDto,
    nullable: true,
    description: 'The store’s address; null when it has none.',
  })
  address!: LocalizedTextResponseDto | null;

  @ApiProperty({
    type: Number,
    nullable: true,
    example: 24.7,
    description: 'Latitude; null when the store has no map point.',
  })
  latitude!: number | null;

  @ApiProperty({
    type: Number,
    nullable: true,
    example: 46.68,
    description: 'Longitude; null when the store has no map point.',
  })
  longitude!: number | null;
}
